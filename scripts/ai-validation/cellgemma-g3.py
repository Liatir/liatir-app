"""CellGemma G3 for K562: compare Liatir's predictions with the published Replogle 2022 measurements.

The cohort, pseudobulks, control draws and train-only mean shift come from the pinned public
reconstruction of the paper's held-out K562 genes, so its preparation is reused rather than
re-implemented. Liatir's unmodified product runner then predicts every condition, and the scorer
compares those predictions and the registered baselines with the measurements.

  prepare  CPU. Build the cohort and the product's inputs, and freeze them in manifest.json.
  predict  GPU. Run the product runner once per condition. A rerun resumes where it stopped.
  score    CPU. Write the report and the per-condition table.

The study, its metrics and its decision rule are registered in
.context/state/roadmap/cellgemma/G3_K562_STUDY.md.
"""

import argparse
import csv
import hashlib
import importlib.util
import json
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import subprocess
import sys
import time

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
RUNNER = ROOT / "runtime-boxes/scrolls/cellgemma-e4b/runner.py"
spec = importlib.util.spec_from_file_location("cellgemma_runner", RUNNER)
runner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(runner)

PROFILE_ID = "replogle-k562@1"
RECONSTRUCTION = {"repository": "ingenix/cellgemma-reproduction",
                  "revision": "78083b1141a4c755b004719743bd5495bda8b6f6"}
# The reconstruction's own defaults, so its cohort and control draws are reproduced exactly.
SAMPLES = 16
BUILD_SEED = 20261201
RUN_SEED = 0
BOOTSTRAP_REPLICATES = 2000
BOOTSTRAP_SEED = 20261211
RANK_DEPTHS = (20, 50)
OUTPUTS = ("summary.json", "generation.jsonl", "ranked-genes.tsv", "predicted-expression.tsv")
COHORT_FIELDS = ("condition_id", "target", "description_symbol", "ensembl", "cells", "pseudobulks",
                 "nd37", "in_global_quarantine", "ub_sh")


def md5(path):
    # Figshare publishes MD5 checksums, so the manifest records one beside the SHA-256.
    digest = hashlib.md5()
    with path.open("rb") as stream:
        while chunk := stream.read(1 << 20):
            digest.update(chunk)
    return digest.hexdigest()


def write_tsv(path, header, rows):
    with path.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, delimiter="\t", lineterminator="\n")
        writer.writerow(header)
        writer.writerows(rows)


def read_tsv(path):
    with path.open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream, delimiter="\t"))


def description_symbol(target, descriptions, aliases):
    """The symbol under which Google's file describes the target, as the product looks it up."""
    for name in (target, aliases.get(target)):
        if name and descriptions.get(name.upper()):
            return name.upper()
    return None


def write_product_inputs(out, profile, cohort, genes, controls, source):
    """Write one AnnData of every condition's control draws and one study record per condition."""
    import anndata
    import pandas as pd

    rows = [(c["condition_id"], f"{c['target']}/{m:02d}") for c in cohort for m in range(controls.shape[1])]
    table = anndata.AnnData(
        X=controls.reshape(-1, controls.shape[2]).astype(np.float32),
        obs=pd.DataFrame({"condition": [r[0] for r in rows], "cell_line": profile["cellContext"]},
                         index=[r[1] for r in rows]),
        var=pd.DataFrame(index=list(genes)),
    )
    path = out / "controls.h5ad"
    table.write_h5ad(path)
    control = {
        "sha256": runner.sha256(path), "preparation": "profile-log1p", "taxonId": "9606",
        "assay": "single-cell-rna", "cellContext": profile["cellContext"], "targetDepth": profile["targetDepth"],
        "matrix": "X", "featureIdColumn": "index", "featureNamespace": "gene-symbol",
        "contextColumn": "cell_line",
    }
    studies = out / "studies"
    studies.mkdir()
    for condition in cohort:
        runner.write_json(studies / f"{condition['target']}.json", {
            "schemaVersion": 1, "referenceProfileId": PROFILE_ID, "source": source,
            "control": {**control, "selector": {"condition": condition["condition_id"]}},
            "condition": {"id": condition["condition_id"], "kind": "knockdown",
                          "gene": condition["description_symbol"]},
        })
    return path, control


def prepare(args):
    sys.path.insert(0, str(args.reconstruction.resolve()))
    import anndata
    from cellgemma_benchmark.bundle import load_eval_bundle
    from cellgemma_benchmark.data.builders import genetic
    from cellgemma_benchmark.data.builders.common import align_genes_to_vocab
    from cellgemma_benchmark.router import CellGemmaSplitRouter

    out = args.out
    out.mkdir(parents=True)
    inventory = runner.load_json(RUNNER.with_name("inventory.json"))
    profile = inventory["profiles"][PROFILE_ID]
    reference = args.reference.resolve()
    official = ["kg_sentences.json", "controls_sample.json", f"decoders/{profile['dataset']}/mean_delta_global.json"]
    for name in official:
        if runner.sha256(reference / name) != inventory["assets"][name]["sha256"]:
            raise ValueError(f"{name} does not match the pinned CellGemma revision.")
    _, product_genes, global_delta = runner.load_reference(reference, profile)

    print("Building the reconstruction's K562 held-out cohort.", flush=True)
    splits = args.reconstruction / "splits/cellgemma_splits.json"
    bundle_dir = genetic._build_single_nadig_cell_line(
        "k562", args.screen, out / "bundle", router=CellGemmaSplitRouter(splits), model_id_or_dir=reference,
        m_samples=SAMPLES, seed=BUILD_SEED, num_workers=args.workers,
    )
    bundle = load_eval_bundle(bundle_dir, m_samples=None)
    genes = runner.ordered_symbols(bundle.genes)
    if set(genes) != set(product_genes):
        raise ValueError("The reconstruction and the product use different K562 gene sets.")
    position = {gene: i for i, gene in enumerate(product_genes)}
    global_delta = global_delta[[position[gene] for gene in genes]]

    screen = anndata.read_h5ad(args.screen, backed="r")
    try:
        _, measured = align_genes_to_vocab(genetic._extract_var_symbols(screen), genes)
        targets, _ = genetic._extract_nadig_obs_targets(screen.obs)
    finally:
        screen.file.close()
    cells = dict(zip(*np.unique(np.char.upper(np.char.strip(targets)), return_counts=True)))
    measured_mask = np.zeros(len(genes), dtype=bool)
    measured_mask[measured] = True

    descriptions = runner.load_json(reference / "kg_sentences.json")
    built = {row["pert_id"]: (i, row) for i, row in enumerate(bundle.conditions.to_dict("records"))}
    held_out = CellGemmaSplitRouter(splits).nadig_hc_unseen
    cohort, keep, excluded = [], [], []
    minimum = bundle.metadata["pseudobulk_k"] * bundle.metadata["source_info"]["min_pseudobulks"]
    for target in sorted(held_out):
        if target not in built:
            count = int(cells.get(target, 0))
            reason = ("not in the screen" if not count else f"{count} cells, fewer than {minimum}"
                      if count < minimum else "fewer than 200 genes changed (reconstruction QC)")
            excluded.append({"target": target, "reason": reason})
            continue
        i, row = built[target]
        symbol = description_symbol(target, descriptions, genetic.NADIG_KG_ALIASES)
        if not symbol:
            excluded.append({"target": target, "reason": "Google's file has no description for it"})
            continue
        keep.append(i)
        cohort.append({
            "condition_id": row["condition_id"], "target": target, "description_symbol": symbol,
            "ensembl": row["pert_ensembl"], "cells": int(row["n_cells_pert"]), "pseudobulks": int(row["n_pb_pert"]),
            "nd37": int(row["nd37_500"]), "in_global_quarantine": bool(row["in_global_quarantine"]),
            "ub_sh": float(row["ub_sh"]),
        })
    if len(cohort) + len(excluded) != len(held_out):
        raise RuntimeError("Every held-out target must be either included or excluded with a reason.")

    write_tsv(out / "conditions.tsv", COHORT_FIELDS, [[c[k] for k in COHORT_FIELDS] for c in cohort])
    source = {"accession": profile["sourceAccession"], "revision": profile["sourceRevision"],
              "conditionTableSha256": runner.sha256(out / "conditions.tsv")}
    controls = bundle.sampled_ctrls[keep]
    controls_path, settings = write_product_inputs(out, profile, cohort, genes, controls, source)
    # Read every draw back through the product's own import and checks before any GPU time is spent.
    bundle_position = {gene: i for i, gene in enumerate(genes)}
    product_order = [bundle_position[gene] for gene in product_genes]
    for condition, draws in zip(cohort, controls):
        rows = list(runner.prepared_controls(controls_path, {**settings, "selector": {"condition": condition["condition_id"]}},
                                             profile, product_genes))
        if len(rows) != len(draws):
            raise RuntimeError(f"The product did not select every control draw for {condition['target']}.")
        for (_, vector), expected in zip(rows, draws):
            runner.checked_control(vector, product_genes, profile)
            np.testing.assert_array_equal(vector, expected[product_order])
    np.savez_compressed(
        out / "cohort.npz", genes=np.array(genes), measured=measured_mask, global_delta=global_delta,
        controls=controls, train_shift=bundle.sampled_baselines[keep],
        treated_mean=bundle.true_treated_mean[keep], control_mean=bundle.true_ctrl_mean[keep],
        top20=bundle.top20_deg_idx[keep],
    )
    digest = freeze(out, {
        "schemaVersion": 1, "study": "cellgemma-g3-k562-held-out-genes", "profile": PROFILE_ID,
        "modelRevision": inventory["revision"], "evaluationClass": "published-data reanalysis",
        "screen": {**{k: profile[k] for k in ("sourceAccession", "sourceRevision")}, "file": args.screen.name,
                   "md5": md5(args.screen), "sha256": runner.sha256(args.screen), "bytes": args.screen.stat().st_size},
        "reconstruction": RECONSTRUCTION, "samplesPerCondition": SAMPLES, "buildSeed": BUILD_SEED,
        "runSeed": RUN_SEED, "bootstrap": {"replicates": BOOTSTRAP_REPLICATES, "seed": BOOTSTRAP_SEED},
        "heldOutTargets": len(held_out), "included": len(cohort), "excluded": excluded,
        "decoderGenes": len(genes), "measuredGenes": int(measured_mask.sum()),
        "official": {name: inventory["assets"][name]["sha256"] for name in official},
    })
    print(f"Included {len(cohort)} of {len(held_out)} held-out targets; manifest {digest}.", flush=True)


def freeze(out, record):
    """Write manifest.json with the checksum of every prepared file, and return its own checksum."""
    files = sorted(p for p in out.rglob("*") if p.is_file() and p.name != "manifest.json")
    runner.write_json(out / "manifest.json", {**record, "files": {
        p.relative_to(out).as_posix(): runner.sha256(p) for p in files}})
    return runner.sha256(out / "manifest.json")


def verified_manifest(prepared):
    manifest = runner.load_json(prepared / "manifest.json")
    for name, digest in manifest["files"].items():
        if runner.sha256(prepared / name) != digest:
            raise ValueError(f"{name} changed after the study was frozen.")
    return manifest


def predict(args):
    prepared = args.prepared.resolve()
    manifest = verified_manifest(prepared)
    cohort = read_tsv(prepared / "conditions.tsv")[: args.limit]
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)

    def run_one(condition):
        target = condition["target"]
        folder = out / target
        if all((folder / name).is_file() for name in OUTPUTS):
            return target, "kept", 0.0
        if folder.exists():
            # Keep an interrupted or failed attempt as evidence instead of mixing it with the rerun.
            attempt = 1
            while folder.with_name(f"{target}.attempt-{attempt}").exists():
                attempt += 1
            folder.rename(folder.with_name(f"{target}.attempt-{attempt}"))
        folder.mkdir()
        request = {
            "modelCacheDir": str(args.cache.resolve()), "outputDir": str(folder), "referenceProfileId": PROFILE_ID,
            "studyFile": str(prepared / "studies" / f"{target}.json"), "controlSource": "anndata",
            "inputFile": str(prepared / "controls.h5ad"), "sampleId": "", "mode": "expression",
            "seed": manifest["runSeed"],
        }
        start = time.monotonic()
        with (folder / "runner.log").open("w", encoding="utf-8") as log:
            code = subprocess.run([sys.executable, "-B", str(RUNNER)], input=json.dumps(request), encoding="utf-8",
                                  stdout=log, stderr=subprocess.STDOUT, check=False).returncode
        return target, "passed" if code == 0 else f"failed with exit {code}", time.monotonic() - start

    failed = []
    with ThreadPoolExecutor(max_workers=args.workers) as pool, (out / "predict-log.jsonl").open("a") as log:
        for done, future in enumerate(as_completed([pool.submit(run_one, c) for c in cohort]), 1):
            target, status, seconds = future.result()
            log.write(json.dumps({"target": target, "status": status, "seconds": round(seconds, 1),
                                  "finished": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}) + "\n")
            log.flush()
            print(f"{done}/{len(cohort)} {target}: {status} ({seconds:.0f} s)", flush=True)
            if status not in ("passed", "kept"):
                failed.append(target)
    if failed:
        raise RuntimeError(f"Prediction failed for {', '.join(failed)}. See each target's runner.log.")


def pearson(x, y):
    x = np.asarray(x, dtype=np.float64) - np.mean(x)
    y = np.asarray(y, dtype=np.float64) - np.mean(y)
    scale = np.sqrt((x @ x) * (y @ y))
    return float(x @ y / scale) if scale > 1e-12 else None


def coefficient_of_determination(predicted, measured):
    total = np.sum((measured - measured.mean()) ** 2)
    return float(1.0 - np.sum((measured - predicted) ** 2) / total) if total > 1e-12 else None


def signed_precision(lists, residual, sign, depth):
    """Mean share of each control's first `depth` generated genes of one sign found among the
    `depth` largest observed residuals of that sign. Missing positions count as misses."""
    order = np.argsort(-sign * residual, kind="stable")[:depth]
    observed = {int(i) for i in order if sign * residual[i] > 0}
    hits = [len(set(genes[:depth]) & observed) / depth for genes in lists]
    return float(np.mean(hits)), len(observed)


def read_condition(folder, condition, genes, draws):
    """Load one condition's product outputs in cohort gene order, checking they match its inputs."""
    summary = runner.load_json(folder / "summary.json")
    if summary["conditionId"] != condition["condition_id"] or summary["controlCount"] != len(draws):
        raise ValueError(f"{folder.name}: the product summary does not match the registered condition.")
    index = {gene: i for i, gene in enumerate(genes)}
    shape = (len(draws), len(genes))
    control, expected, predicted = np.full(shape, np.nan), np.full(shape, np.nan), np.full(shape, np.nan)
    rows = {f"{condition['target']}/{m:02d}": m for m in range(len(draws))}
    for row in read_tsv(folder / "predicted-expression.tsv"):
        m, j = rows[row["control_id"]], index[row["gene_symbol"]]
        control[m, j] = float(row["control_expression"])
        expected[m, j] = float(row["expected_expression"])
        predicted[m, j] = float(row["predicted_expression"])
    if np.isnan(predicted).any() or not np.allclose(control, draws, rtol=0, atol=1e-6):
        raise ValueError(f"{folder.name}: the product outputs do not cover the registered control draws.")
    ranked = {name: {"+": [], "-": []} for name in rows}
    for row in read_tsv(folder / "ranked-genes.tsv"):
        ranked[row["control_id"]][row["sign"]].append(index[row["gene_symbol"]])
    return summary, expected, predicted, [ranked[name] for name in rows]


def condition_metrics(predictors, treated, control_mean, measured, top20):
    change = treated - control_mean
    metrics = {}
    for name, draws in predictors.items():
        mean = draws.mean(axis=0)
        for universe, mask in (("measured", measured), ("all", slice(None))):
            metrics[f"{name}.pearson.{universe}"] = pearson(mean[mask] - control_mean[mask], change[mask])
        metrics[f"{name}.pairedPearson.measured"] = pearson((draws - predictors["control"]).mean(axis=0)[measured],
                                                            change[measured])
        metrics[f"{name}.meanAbsoluteError"] = float(np.mean(np.abs(mean - treated)[measured]))
        metrics[f"{name}.signedBias"] = float(np.mean((mean - treated)[measured]))
        metrics[f"{name}.top20R2"] = coefficient_of_determination(mean[top20], treated[top20])
        top = np.argsort(-np.abs(change[measured]), kind="stable")[:100]
        shift, actual = (mean - control_mean)[measured][top], change[measured][top]
        metrics[f"{name}.direction100"] = float(np.mean(np.sign(shift) == np.sign(actual)))
    return metrics


def interval(values, rng_seed):
    values = np.asarray(values, dtype=np.float64)
    draws = np.random.default_rng(rng_seed).integers(0, len(values), size=(BOOTSTRAP_REPLICATES, len(values)))
    means = values[draws].mean(axis=1)
    return {"mean": float(values.mean()), "n": len(values),
            "low": float(np.percentile(means, 2.5)), "high": float(np.percentile(means, 97.5))}


def score(args):
    prepared = args.prepared.resolve()
    manifest = verified_manifest(prepared)
    cohort = read_tsv(prepared / "conditions.tsv")
    data = np.load(prepared / "cohort.npz")
    genes, measured = [str(g) for g in data["genes"]], data["measured"]
    rows, missing, generation = [], [], {"controls": 0, "atTokenLimit": 0, "discarded": 0, "duplicates": 0}
    for i, condition in enumerate(cohort):
        folder = args.predictions / condition["target"]
        if not all((folder / name).is_file() for name in OUTPUTS):
            missing.append(condition["target"])
            continue
        draws = data["controls"][i]
        summary, expected, predicted, ranked = read_condition(folder, condition, genes, draws)
        if not np.allclose(expected, np.maximum(0.0, draws + data["global_delta"]), rtol=0, atol=1e-5):
            raise ValueError(f"{condition['target']}: the product used a different expected response.")
        for key, field in (("controls", "controlCount"), ("atTokenLimit", "controlsAtTokenLimit"),
                           ("discarded", "discarded"), ("duplicates", "duplicates")):
            generation[key] += summary[field]
        treated, control_mean = data["treated_mean"][i], data["control_mean"][i]
        predictors = {"cellgemma": predicted, "globalShift": expected, "trainShift": data["train_shift"][i],
                      "control": draws}
        row = {"target": condition["target"], "upperBound": float(condition["ub_sh"]),
               "controlsAtTokenLimit": summary["controlsAtTokenLimit"],
               **condition_metrics(predictors, treated, control_mean, measured, data["top20"][i])}
        residual = np.where(measured, treated - expected.mean(axis=0), 0.0)
        for depth in RANK_DEPTHS:
            for sign, label in ((1, "up"), (-1, "down")):
                lists = [entry["+" if sign > 0 else "-"] for entry in ranked]
                row[f"cellgemma.precision{depth}.{label}"], row[f"observed{depth}.{label}"] = \
                    signed_precision(lists, residual, sign, depth)
        rows.append(row)

    def summarize(key):
        values = [r[key] for r in rows if r[key] is not None]
        return {**(interval(values, BOOTSTRAP_SEED) if values else {"n": 0}), "undefined": len(rows) - len(values)}

    keys = [k for k in rows[0] if k != "target"] if rows else []
    report = {
        "schemaVersion": 1, "study": manifest["study"], "manifestSha256": runner.sha256(prepared / "manifest.json"),
        "evaluationClass": manifest["evaluationClass"], "registered": len(cohort), "scored": len(rows),
        "missing": missing, "excludedBeforeScoring": manifest["excluded"], "generation": generation,
        "measuredGenes": int(measured.sum()), "decoderGenes": len(genes),
        "randomPrecision": {str(depth): depth / int(measured.sum()) for depth in RANK_DEPTHS},
        "metrics": {key: summarize(key) for key in keys},
    }
    if rows and not missing:
        shifts = ("globalShift", "trainShift")
        strongest = max(shifts, key=lambda s: report["metrics"][f"{s}.pearson.measured"].get("mean", -1.0))
        # Pearson is undefined only for a constant vector; such a condition counts as no benefit.
        gain = []
        for row in rows:
            model, baseline = row["cellgemma.pearson.measured"], row[f"{strongest}.pearson.measured"]
            gain.append(0.0 if model is None or baseline is None else model - baseline)
        primary = interval(gain, BOOTSTRAP_SEED)
        report["primary"] = {"comparison": f"cellgemma - {strongest}", "metric": "pearson.measured", **primary,
                             "benefitSupported": primary["low"] > 0}
    else:
        report["primary"] = {"benefitSupported": False, "reason": "Not every registered condition has predictions."}
    args.report.parent.mkdir(parents=True, exist_ok=True)
    runner.write_json(args.report, report)
    write_tsv(args.report.with_suffix(".tsv"), ["target", *keys], [[r["target"], *[r[k] for k in keys]] for r in rows])
    print(json.dumps(report["primary"], indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    step = commands.add_parser("prepare")
    step.add_argument("--reconstruction", required=True, type=Path, help="Checkout of the pinned reconstruction.")
    step.add_argument("--reference", required=True, type=Path, help="Folder with the pinned official CellGemma files.")
    step.add_argument("--screen", required=True, type=Path,
                      help="The published K562_essential_raw_singlecell_01.h5ad. The manifest records its checksums.")
    step.add_argument("--out", required=True, type=Path)
    step.add_argument("--workers", type=int, default=4)
    step = commands.add_parser("predict")
    step.add_argument("--prepared", required=True, type=Path)
    step.add_argument("--cache", required=True, type=Path, help="Staged official CellGemma snapshot.")
    step.add_argument("--out", required=True, type=Path)
    step.add_argument("--workers", type=int, default=1, help="Product runs sharing the GPU at once.")
    step.add_argument("--limit", type=int, help="Run only the first N registered conditions.")
    step = commands.add_parser("score")
    step.add_argument("--prepared", required=True, type=Path)
    step.add_argument("--predictions", required=True, type=Path)
    step.add_argument("--report", required=True, type=Path)
    args = parser.parse_args()
    {"prepare": prepare, "predict": predict, "score": score}[args.command](args)


if __name__ == "__main__":
    main()
