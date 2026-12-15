"""Local adaptation of Google DeepMind's Apache-2.0 CellGemma model-card example.

Upstream revision: 6212145e0131d3744171739ea5232afc6aaa7c76.
Liatir adds checked inputs, local CUDA loading, seeded execution and file outputs.
"""

import csv
import hashlib
import importlib.metadata
import json
import math
import os
from pathlib import Path
import re
import resource
import socket
import sys
import tempfile
import time

import numpy as np

PREAMBLE = (
    "Examine how the single-cell sample, captured in 'Source:', responds "
    "transcriptionally to the perturbation under the stated experimental "
    "conditions. You are given the dataset-wide average prediction in 'Mean "
    "Global prediction:' and you need to predict the residual from that mean "
    "to the true final expression."
)
MAX_NEW_TOKENS = 8192
CONTEXT = 16384
TEMPERATURE = 0.7
RANK_HEADER = ("control_id", "condition_id", "position", "sign", "rank_in_sign", "gene_symbol")
EXPRESSION_HEADER = (
    "control_id", "condition_id", "gene_symbol", "control_expression", "expected_expression",
    "predicted_residual", "predicted_expression", "change_from_control", "generated",
)


def progress(message):
    print(message, file=sys.stderr, flush=True)


def sha256(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def load_json(path):
    return parse_json(path.read_bytes(), path.name)


def parse_json(raw, name):
    def unique_keys(items):
        result = dict(items)
        if len(result) != len(items):
            raise ValueError(f"{name} contains duplicate keys.")
        return result

    return json.loads(raw, object_pairs_hook=unique_keys)


def text(value, field):
    if not isinstance(value, str) or not value.strip() or len(value) > 1024:
        raise ValueError(f"Enter a valid {field}.")
    if any(ord(char) < 32 for char in value) or re.search(r"<[^>]*>|Source:|Target:|Mean Global prediction:", value):
        raise ValueError(f"The {field} contains a reserved delimiter.")
    return value.strip()


def descriptor(condition, profile, cache):
    if condition["kind"] != profile["conditionKind"]:
        raise ValueError("This published condition does not belong to the selected reference dataset.")
    if condition["kind"] == "drug":
        name = text(condition["name"], "compound name")
        smiles = text(condition["smiles"], "chemical structure")
        dose = condition["dose"]
        unit = condition["unit"]
        if type(dose) not in (int, float) or not math.isfinite(dose) or dose <= 0 or unit not in ("nM", "uM", "mM"):
            raise ValueError("The published concentration must be positive and use nM, uM or mM.")
        return f"Drug name: {name}\nDrug SMILES: {smiles}\nConcentration: {dose} {unit}"
    gene = text(condition["gene"], "target gene").upper()
    knowledge = load_json(cache / "kg_sentences.json").get(gene)
    if not knowledge:
        raise ValueError("The official K562 reference has no description for that target gene.")
    return f"Gene knockdown: {knowledge.strip()}"


def ordered_symbols(values):
    names = [str(gene).upper() for gene in values]
    if any(not name or name.strip() != name for name in names) or len(set(names)) != len(names):
        raise ValueError("Gene symbols must be present and unique after uppercasing.")
    return names


def top_genes(vector, genes):
    return " ".join([genes[i] for i in np.argsort(vector)[::-1] if vector[i] > 0][:1000])


def build_prompt(perturbation, genes, control, baseline):
    body = (
        f"{PREAMBLE}\n\n{perturbation}\n\n"
        f"Source: {top_genes(control, genes)}\n\n"
        f"Mean Global prediction: {top_genes(baseline, genes)}\nTarget: "
    )
    return f"<bos><|turn>user\n{body}<turn|>\n<|turn>model\n"


def load_reference(cache, profile):
    dataset = profile["dataset"]
    record = load_json(cache / "controls_sample.json")[dataset]
    genes = ordered_symbols(record["genes"])
    gene_hash = hashlib.sha256("\n".join(genes).encode()).hexdigest()
    if gene_hash != profile["geneOrderSha256"] or record["cell_line"] != profile["cellContext"]:
        raise ValueError("Installed control reference does not match the selected profile.")
    deltas = load_json(cache / "decoders" / dataset / "mean_delta_global.json")
    if set(ordered_symbols(deltas)) != set(genes):
        raise ValueError("The official reference average does not cover the selected genes.")
    by_gene = {gene.upper(): value for gene, value in deltas.items()}
    mean = np.array([by_gene[gene] for gene in genes], dtype=np.float32)
    if not np.all(np.isfinite(mean)):
        raise ValueError("The installed reference average contains invalid values.")
    return record["cells"], genes, mean


def prepared_controls(path, settings, profile, genes):
    import anndata
    from scipy import sparse

    if sha256(path) != settings["sha256"]:
        raise ValueError("The AnnData file does not match the study record.")
    if settings["preparation"] != "profile-log1p":
        raise ValueError("Select controls already prepared on the reference log1p scale.")
    if (settings["taxonId"], settings["assay"], settings["cellContext"], settings["targetDepth"]) != (
        "9606", "single-cell-rna", profile["cellContext"], profile["targetDepth"]
    ):
        raise ValueError("The control organism, assay, cell context or scale does not match the reference.")
    data = anndata.read_h5ad(path, backed="r")
    try:
        if not data.obs_names.is_unique or not data.var_names.is_unique:
            raise ValueError("AnnData contains duplicate control or feature identifiers.")
        selector = settings["matrix"]
        if selector == "X":
            matrix, features = data.X, data.var
        elif selector == "raw.X" and data.raw is not None:
            matrix, features = data.raw.X, data.raw.var
        elif selector.startswith("layers/") and selector[7:] in data.layers:
            matrix, features = data.layers[selector[7:]], data.var
        else:
            raise ValueError("The declared AnnData matrix was not found.")
        feature_column = settings["featureIdColumn"]
        if feature_column != "index" and feature_column not in features:
            raise ValueError("The declared feature ID column is missing from AnnData.")
        labels = ordered_symbols(features.index if feature_column == "index" else features[feature_column])
        if settings["featureNamespace"] != "gene-symbol" or set(labels) != set(genes):
            raise ValueError("Use the complete human gene-symbol set for the selected reference.")
        index = {name: i for i, name in enumerate(labels)}
        order = [index[gene] for gene in genes]
        where = settings["selector"]
        if not isinstance(where, dict) or not where or not all(isinstance(value, str) and value for value in where.values()):
            raise ValueError("Select an explicit control population in the study record.")
        context_column = settings["contextColumn"]
        if any(column not in data.obs for column in [*where, context_column]):
            raise ValueError("The declared control or cell context column is missing from AnnData.")
        mask = np.ones(data.n_obs, dtype=bool)
        for column, value in where.items():
            mask &= np.asarray(data.obs[column].astype(str) == value)
        rows = np.flatnonzero(mask)
        if not len(rows) or not np.all(data.obs.iloc[rows][context_column].astype(str) == profile["cellContext"]):
            raise ValueError("The selected control population is empty or mixes cell contexts.")
        for row in rows:
            vector = matrix[int(row)]
            if sparse.issparse(vector):
                vector = vector.toarray()
            yield text(str(data.obs_names[row]), "control ID"), np.asarray(vector, dtype=np.float32).reshape(-1)[order]
    finally:
        data.file.close()


def checked_control(control, genes, profile):
    control = np.asarray(control, dtype=np.float32)
    if control.shape != (len(genes),) or not np.all(np.isfinite(control)) or np.any(control < 0):
        raise ValueError("The control must have a finite, non-negative value for every reference gene.")
    with np.errstate(over="ignore"):
        depth = np.expm1(control.astype(np.float64)).sum()
    # The released example vectors are rounded to six decimal places.
    if not math.isclose(depth, profile["targetDepth"], rel_tol=1e-5):
        raise ValueError("The control uses a different expression scale from the selected reference.")
    return control


def parse_response(response, gene_index):
    sign_ranks = {"+": 0, "-": 0}
    seen = set()
    retained = []
    discarded = duplicates = 0
    for position, token in enumerate(response.split(), 1):
        sign, gene = token[0], token[1:].upper()
        if sign not in sign_ranks or gene not in gene_index:
            discarded += 1
            continue
        duplicates += gene in seen
        seen.add(gene)
        sign_ranks[sign] += 1
        retained.append((position, sign, sign_ranks[sign], gene))
    return retained, sign_ranks, discarded, duplicates


def load_decoder(cache, dataset, device):
    import torch
    from safetensors.torch import load_file
    from torch import nn

    class ExpressionDecoder(nn.Module):
        def __init__(self):
            super().__init__()
            self.bn0 = nn.BatchNorm1d(13)
            self.mlp = nn.Sequential(
                self.bn0, nn.Linear(13, 32), nn.ReLU(), nn.Linear(32, 32),
                nn.ReLU(), nn.Linear(32, 32), nn.ReLU(), nn.Linear(32, 1),
            )

        def forward(self, features, baseline):
            baseline = baseline.reshape(-1, 1)
            result = self.mlp(torch.cat([features, baseline], dim=1))
            epsilon = 1e-6
            bounded = baseline - torch.where(result >= 0, epsilon, -epsilon)
            negative = bounded * (torch.exp((result / bounded).clamp(max=88.0)) - 1.0)
            return torch.where(result > 0, result, negative) + epsilon

    root = cache / "decoders" / dataset
    if load_json(root / "config.json") != {"input_dim": 12, "hidden_dims": [32, 32, 32]}:
        raise ValueError("The installed decoder configuration is incompatible.")
    decoder = ExpressionDecoder()
    decoder.load_state_dict(load_file(root / "model.safetensors"), strict=True)
    return decoder.to(device=device, dtype=torch.float32).eval()


def reconstruct(decoder, device, ranks, sign_ranks, index, baseline):
    import torch

    features, indices = [], []
    for sign in ("+", "-"):
        for _, observed_sign, rank, gene in ranks:
            if observed_sign == sign:
                indices.append(index[gene])
                features.append([float(sign == "+"), rank - 1, sign_ranks["+"], sign_ranks["-"], *([0] * 7), 1])
    with torch.inference_mode():
        delta = decoder(
            torch.tensor(features, dtype=torch.float32, device=device),
            torch.tensor(baseline[indices], dtype=torch.float32, device=device),
        ).flatten().cpu().numpy()
    residual = np.zeros_like(baseline)
    # The reference visits up ranks first and down ranks second, including repeated genes.
    for gene_i, value in zip(indices, delta):
        residual[gene_i] = value
    predicted = baseline + residual
    if not np.isfinite(predicted).all() or np.any(predicted < -1e-6):
        raise ValueError("The reference decoder returned invalid expression values.")
    return residual, predicted


def choose_device(torch, required_bytes):
    if not torch.cuda.is_available():
        raise ValueError("CellGemma needs an NVIDIA GPU visible to CUDA.")
    eligible = []
    for index in range(torch.cuda.device_count()):
        with torch.cuda.device(index):
            if torch.cuda.is_bf16_supported(including_emulation=False):
                free, total = torch.cuda.mem_get_info()
                eligible.append((free, total, index))
    if not eligible:
        raise ValueError("CellGemma needs an NVIDIA GPU with native BF16 support.")
    free, total, index = max(eligible)
    if free < required_bytes:
        raise ValueError(f"CUDA has {free / 1e9:.2f} GB free. The official BF16 weights alone require "
                         f"{required_bytes / 1e9:.2f} GB before generation.")
    return torch.device("cuda", index), free, total


def write_json(path, value):
    path.write_text(json.dumps(value, allow_nan=False, ensure_ascii=False) + "\n", encoding="utf-8")


def study_record(payload, inventory, profile):
    if payload["studyFile"]:
        path = Path(payload["studyFile"])
        raw = path.read_bytes()
        return parse_json(raw, path.name), hashlib.sha256(raw).hexdigest()
    if payload["controlSource"] != "example":
        raise ValueError("Select a published study record for imported AnnData controls.")
    study = {
        "schemaVersion": 1,
        "referenceProfileId": payload["referenceProfileId"],
        "source": {"accession": "google/cellgemma-e4b model card", "revision": inventory["revision"],
                   "conditionTableSha256": inventory["modelCardSha256"]},
        "control": {"sampleId": payload["sampleId"], "sha256": inventory["assets"]["controls_sample.json"]["sha256"]},
        "condition": profile["exampleCondition"],
    }
    return study, hashlib.sha256(json.dumps(study, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def block_network(event, args):
    if event == "socket.connect" and args[0].family in (socket.AF_INET, socket.AF_INET6):
        raise RuntimeError("CellGemma prediction must run offline.")


def run(payload):
    os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1")
    sys.addaudithook(block_network)
    import torch
    from transformers import AutoModelForCausalLM, AutoTokenizer

    if payload["mode"] not in ("ranked", "expression"):
        raise ValueError("Choose Ranked gene changes or Predicted expression.")
    if payload["controlSource"] not in ("example", "anndata"):
        raise ValueError("Choose an official example or prepared AnnData controls.")
    if type(payload["seed"]) is not int or not 0 <= payload["seed"] <= 0xffffffff:
        raise ValueError("The random seed must be a whole number from 0 to 4,294,967,295.")
    cache = Path(payload["modelCacheDir"])
    output = Path(payload["outputDir"])
    inventory = load_json(Path(__file__).with_name("inventory.json"))
    profile = inventory["profiles"][payload["referenceProfileId"]]
    study, study_digest = study_record(payload, inventory, profile)
    source = study["source"]
    for key in ("accession", "revision"):
        text(source[key], f"published source {key}")
    if not re.fullmatch(r"[a-f0-9]{64}", source.get("conditionTableSha256", "")):
        raise ValueError("The study record must identify the published condition table by its SHA-256.")
    if type(study["schemaVersion"]) is not int or study["schemaVersion"] != 1 or study["referenceProfileId"] != payload["referenceProfileId"]:
        raise ValueError("The study record does not match the selected reference dataset.")
    if payload["controlSource"] == "anndata" and (
        source["accession"] != profile["sourceAccession"] or source["revision"] != profile["sourceRevision"]
    ):
        raise ValueError("The published study and revision do not match the selected reference dataset.")
    condition = study["condition"]
    condition_id = text(condition["id"], "published condition ID")
    asset_digests = {}
    for relative, asset in inventory["assets"].items():
        if relative.startswith("decoders/") and relative.split("/")[1] != profile["dataset"]:
            continue
        if relative.endswith("model.safetensors") and relative.startswith("decoders/") and payload["mode"] == "ranked":
            continue
        local = cache / relative
        if not local.is_file() or local.stat().st_size != asset["sizeBytes"]:
            raise ValueError(f"Installed CellGemma asset is missing or incomplete: {relative}.")
        asset_digests[relative] = asset["sha256"]
        # Scrollcase verified the large shards during signed installation. Recheck smaller
        # scientific inputs before matching a control, prior or decoder.
        if not relative.startswith("model-") and sha256(local) != asset["sha256"]:
            raise ValueError(f"Installed CellGemma asset failed its checksum: {relative}.")
    progress("Checking the published condition and control population.")
    intervention = descriptor(condition, profile, cache)
    cells, genes, mean = load_reference(cache, profile)
    indices = {gene: idx for idx, gene in enumerate(genes)}
    settings = study["control"]
    if payload["controlSource"] == "example":
        if settings["sampleId"] != payload["sampleId"] or settings["sha256"] != asset_digests["controls_sample.json"]:
            raise ValueError("The study record does not match the selected official control.")
        controls = ((x["cell_id"], x["expression"]) for x in cells if x["cell_id"] == payload["sampleId"])
    else:
        input_path = Path(payload["inputFile"])
        controls = prepared_controls(input_path, settings, profile, genes)

    seed = payload["seed"]
    mode = payload["mode"]
    weights = sum(n["sizeBytes"] for name, n in inventory["assets"].items() if name.startswith("model-"))
    tokenizer = AutoTokenizer.from_pretrained(cache, local_files_only=True, trust_remote_code=False)
    stops = [tokenizer.eos_token_id, tokenizer.convert_tokens_to_ids("<turn|>")]
    if any(stop is None or stop == tokenizer.unk_token_id for stop in stops):
        raise ValueError("The official tokenizer's stop markers are unavailable.")
    model = decoder = None
    preview, comparison = [], []
    predictions = controls_count = discarded = duplicates = at_limit = 0
    started = time.monotonic()
    with tempfile.TemporaryDirectory(prefix=".cellgemma-", dir=output) as temp:
        stage = Path(temp)
        ranked_file = stage / "ranked-genes.tsv"
        expr_file = stage / "predicted-expression.tsv"
        names = [ranked_file.name, "generation.jsonl", "summary.json"]
        if mode == "expression":
            names.append(expr_file.name)
        from contextlib import ExitStack
        with ExitStack() as stack:
            def open_output(path):
                return stack.enter_context(path.open("w", encoding="utf-8", newline=""))

            ranked = csv.writer(open_output(ranked_file), delimiter="\t", lineterminator="\n")
            ranked.writerow(RANK_HEADER)
            generation = open_output(stage / "generation.jsonl")
            expression = None
            if mode == "expression":
                expression = csv.writer(open_output(expr_file), delimiter="\t", lineterminator="\n")
                expression.writerow(EXPRESSION_HEADER)
            for control_id, control in controls:
                control = checked_control(control, genes, profile)
                baseline = np.maximum(0.0, control + mean)
                prompt = build_prompt(intervention, genes, control, baseline)
                inputs = tokenizer(prompt, return_tensors="pt", add_special_tokens=False)
                n_input = inputs["input_ids"].shape[1]
                if n_input + MAX_NEW_TOKENS > CONTEXT:
                    raise ValueError("The control and condition exceed the documented CellGemma context.")
                if model is None:
                    device, free, total = choose_device(torch, weights)
                    torch.empty(1, device=device, dtype=torch.bfloat16).fill_(1)
                    torch.cuda.reset_peak_memory_stats(device)
                    if expression:
                        decoder = load_decoder(cache, profile["dataset"], device)
                    progress("Loading the official CellGemma weights on the NVIDIA GPU.")
                    model = AutoModelForCausalLM.from_pretrained(
                        cache, local_files_only=True, trust_remote_code=False, use_safetensors=True,
                        dtype=torch.bfloat16, device_map={"": device},
                    ).eval()
                    if any(p.device != device or (p.is_floating_point() and p.dtype != torch.bfloat16) for p in model.parameters()):
                        raise ValueError("CellGemma could not keep the full model on CUDA in BF16.")
                sub_seed = int.from_bytes(hashlib.sha256(
                    json.dumps([1, seed, control_id, condition_id], ensure_ascii=False, separators=(",", ":")).encode()
                ).digest()[:4], "big")
                torch.manual_seed(sub_seed)
                controls_count += 1
                progress(f"Predicting the response for control {controls_count}.")
                with torch.inference_mode():
                    generated = model.generate(
                        **inputs.to(device), max_new_tokens=MAX_NEW_TOKENS, do_sample=True,
                        temperature=TEMPERATURE, pad_token_id=tokenizer.pad_token_id, eos_token_id=stops,
                    )[0, n_input:].tolist()
                response = tokenizer.decode(generated, skip_special_tokens=True).strip()
                ended = bool(generated and generated[-1] in stops)
                trace = {
                    "controlId": control_id, "seed": sub_seed, "prompt": prompt,
                    "inputTokenIds": inputs["input_ids"][0].tolist(), "tokenIds": generated,
                    "response": response, "stop": "eos" if ended else "length",
                }
                generation.write(json.dumps(trace, ensure_ascii=False) + "\n")
                # Google's reference reconstructs from whatever was listed when the limit is reached, and
                # its card gives this limit as the evaluation setting. Genes are listed from the largest
                # change down, so only the smallest changes are missing. The summary records each case.
                if not ended:
                    at_limit += 1
                    progress(f"Control {controls_count} reached the {MAX_NEW_TOKENS:,}-token limit. "
                             "Using the genes listed so far, as Google's reference does.")
                ranks, counts, dropped, repeated = parse_response(response, indices)
                if not ranks:
                    write_json(output / "incomplete-generation.json", trace)
                    raise ValueError("CellGemma returned no usable ranked genes.")
                discarded += dropped
                duplicates += repeated
                predictions += len(ranks)
                ranked.writerows((control_id, condition_id, *row) for row in ranks)
                if len(preview) < 40:
                    preview.extend([control_id, *row] for row in ranks[:40 - len(preview)])
                if expression:
                    residual, predicted = reconstruct(decoder, device, ranks, counts, indices, baseline)
                    change = predicted - control
                    present = {row[3] for row in ranks}
                    for j, gene in enumerate(genes):
                        expression.writerow((control_id, condition_id, gene, control[j], baseline[j],
                                             residual[j], predicted[j], change[j], str(gene in present).lower()))
                    if not comparison:
                        for gene in list(dict.fromkeys(row[3] for row in ranks))[:12]:
                            j = indices[gene]
                            comparison.append([gene, float(control[j]), float(baseline[j]), float(predicted[j])])
        if not controls_count:
            raise ValueError("No matching official control was found.")
        if payload["controlSource"] == "anndata" and sha256(input_path) != settings["sha256"]:
            raise ValueError("The AnnData file changed while CellGemma was running.")
        summary = {
            "schemaVersion": 1, "profile": payload["referenceProfileId"], "conditionId": condition_id,
            "controlCount": controls_count, "geneCount": len(genes), "rankCount": predictions,
            "discarded": discarded, "duplicates": duplicates, "seed": seed, "mode": mode,
            "units": "log1p library-size-normalized expression", "study": study,
            "studySha256": study_digest,
            "controlSha256": settings["sha256"], "modelRevision": inventory["revision"],
            "adapterVersion": "1.1.0", "controlsAtTokenLimit": at_limit,
            "assetDigests": asset_digests, "geneOrderSha256": profile["geneOrderSha256"],
            "prior": "mean-global", "decoder": profile["dataset"] if expression else None,
            "device": torch.cuda.get_device_name(device), "capability": torch.cuda.get_device_capability(device),
            "driver": payload.get("hostDriver"),
            "cuda": torch.version.cuda, "modelPrecision": "bfloat16", "decoderPrecision": "float32" if expression else None,
            "freeGpuBytesAtStart": free, "totalGpuBytes": total,
            "peakAllocatedGpuBytes": torch.cuda.max_memory_allocated(device),
            "peakReservedGpuBytes": torch.cuda.max_memory_reserved(device),
            "peakResidentBytes": resource.getrusage(resource.RUSAGE_SELF).ru_maxrss * 1024,
            "elapsedSeconds": time.monotonic() - started,
            "sampling": {"temperature": TEMPERATURE, "maxNewTokens": MAX_NEW_TOKENS, "sample": True,
                         "topK": model.generation_config.top_k, "topP": model.generation_config.top_p,
                         "stopTokenIds": stops, "seedDerivation": 1},
            "versions": {package: importlib.metadata.version(package)
                         for package in ("torch", "transformers", "numpy", "anndata", "safetensors")},
        }
        write_json(stage / "summary.json", summary)
        digests = {name: sha256(stage / name) for name in names}
        progress("Verifying and saving CellGemma result files.")
        for name in names:
            (stage / name).replace(output / name)
        print(json.dumps({"summary": summary, "sha256": digests, "preview": preview, "comparison": comparison}),
              flush=True)


def main():
    import torch

    try:
        run(json.load(sys.stdin))
    except torch.cuda.OutOfMemoryError as error:
        raise SystemExit("CellGemma ran out of CUDA memory. Free GPU memory or use a larger NVIDIA GPU.") from error
    except (ValueError, KeyError, TypeError, OSError, RuntimeError) as error:
        raise SystemExit(f"CellGemma: {error}") from error


if __name__ == "__main__":
    main()
