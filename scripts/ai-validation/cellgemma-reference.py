"""Stage the pinned CellGemma assets or test against Google's reference.

Run in the candidate Pixi environment. Pass a cache directory for official
assets and a report destination. Existing cache bytes are always rehashed.
"""

import argparse
import ast
import csv
import gc
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import urllib.request

import anndata
import numpy as np
import pandas as pd
from scipy import sparse
from safetensors.torch import load_file
import torch
from torch import nn
from transformers import AutoModelForCausalLM, AutoTokenizer

ROOT = Path(__file__).resolve().parents[2]
RUNNER = ROOT / "runtime-boxes/scrolls/cellgemma-e4b/runner.py"
spec = importlib.util.spec_from_file_location("cellgemma_runner", RUNNER)
runner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(runner)

REFERENCE_SEEDS = (0, 17, 42)
CONTROL_POSITIONS = {"first": 0, "last": -1}


def fetch(cache, base, name, size, digest):
    dest = cache / name
    if dest.exists():
        if dest.stat().st_size != size or runner.sha256(dest) != digest:
            raise RuntimeError(f"Cached asset did not match the inventory: {name}")
        return dest

    dest.parent.mkdir(parents=True, exist_ok=True)
    print(f"Downloading official asset: {name}", flush=True)
    with tempfile.NamedTemporaryFile(dir=dest.parent, prefix=f".{dest.name}-", delete=False) as staged:
        temporary = Path(staged.name)
        try:
            checksum = hashlib.sha256()
            bytes_seen = 0
            with urllib.request.urlopen(f"{base}/{name}", timeout=90) as response:
                while chunk := response.read(1024 * 1024):
                    bytes_seen += len(chunk)
                    if bytes_seen > size:
                        raise RuntimeError(f"Official asset exceeded its pinned size: {name}")
                    checksum.update(chunk)
                    staged.write(chunk)
            if bytes_seen != size or checksum.hexdigest() != digest:
                raise RuntimeError(f"Official asset did not match the inventory: {name}")
            staged.close()
            temporary.replace(dest)
        finally:
            staged.close()
            temporary.unlink(missing_ok=True)
    return dest


class Tokenized(Exception):
    pass


def oracle_from_card(card, tokenizer, model=None):
    wanted = {"ExpressionDecoder", "top_genes", "build_prompt", "parse_genes", "reconstruct", "generate"}
    # This pinned card indents the first line of the class docstring by three spaces.
    # Fix the syntax without changing any executable lines in the reference.
    card = card.replace('class ExpressionDecoder(nn.Module):\n   """',
                        'class ExpressionDecoder(nn.Module):\n    """', 1)
    blocks = card.split("```python\n")[1:]
    snippets = [ast.parse(block.split("```", 1)[0]) for block in blocks]
    nodes = []
    for snippet in snippets:
        for node in snippet.body:
            if isinstance(node, (ast.ClassDef, ast.FunctionDef)) and node.name in wanted:
                nodes.append(node)
            if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "PREAMBLE" for t in node.targets):
                nodes.append(node)
    assert len(nodes) == len(wanted) + 1
    captured = {}

    def capture(prompt, **kwargs):
        captured["tokens"] = tokenizer(prompt, **kwargs)["input_ids"][0].tolist()
        raise Tokenized

    namespace = {"torch": torch, "nn": nn, "np": np, "tokenizer": capture if model is None else tokenizer,
                 "model": model}
    exec(compile(ast.Module(body=nodes, type_ignores=[]), "google-cellgemma-model-card", "exec"), namespace)
    return namespace, captured


def check_prepared_input(path, profile, genes, cell_id, vector):
    # Reverse the actual complete gene universe to exercise scientific reordering.
    table = anndata.AnnData(
        X=sparse.csr_matrix(np.stack([vector[::-1], vector[::-1]])),
        var=pd.DataFrame(index=genes[::-1]),
        obs=pd.DataFrame({"context": [profile["cellContext"], "mismatch"], "treatment": ["vehicle", "treated"]},
                         index=[cell_id, "excluded-row"]),
    )
    table.write_h5ad(path)
    settings = {
        "sha256": runner.sha256(path), "preparation": "profile-log1p", "taxonId": "9606",
        "assay": "single-cell-rna", "cellContext": profile["cellContext"], "targetDepth": profile["targetDepth"],
        "matrix": "X", "featureIdColumn": "index", "featureNamespace": "gene-symbol",
        "selector": {"treatment": "vehicle"}, "contextColumn": "context",
    }
    rows = list(runner.prepared_controls(path, settings, profile, genes))
    assert len(rows) == 1 and rows[0][0] == cell_id
    np.testing.assert_array_equal(rows[0][1], vector)
    for override, message in (
        ({"sha256": "0" * 64}, "does not match"),
        ({"selector": {"treatment": "treated"}}, "mixes cell contexts"),
        ({"preparation": "raw-counts"}, "already prepared"),
        ({"targetDepth": 10000}, "scale does not match"),
    ):
        try:
            list(runner.prepared_controls(path, {**settings, **override}, profile, genes))
        except ValueError as exc:
            assert message in str(exc), exc
        else:
            raise AssertionError(f"Accepted incompatible control metadata: {override}")
    return 4


def registered_cases(profiles, selected):
    choices = {
        f"{profile}:{position}:{seed}": (profile, position, seed)
        for profile in profiles for position in CONTROL_POSITIONS for seed in REFERENCE_SEEDS
    }
    if not selected:
        return list(choices.values())
    if len(set(selected)) != len(selected) or any(case not in choices for case in selected):
        raise ValueError(f"Each --case must select a different registered fixture: {', '.join(choices)}")
    return [choices[case] for case in selected]


def run_candidate_case(cache, profile_id, cell_id, seed, output):
    output.mkdir()
    request = {
        "modelCacheDir": str(cache), "outputDir": str(output), "referenceProfileId": profile_id,
        "studyFile": "", "controlSource": "example", "sampleId": cell_id, "mode": "expression", "seed": seed,
    }
    start = time.monotonic()
    with (output / "runner.log").open("w", encoding="utf-8") as log:
        result = subprocess.run([sys.executable, "-B", str(RUNNER)], input=json.dumps(request),
                                encoding="utf-8", stdout=log, stderr=subprocess.STDOUT, check=False)
    trace_path = output / ("incomplete-generation.json" if result.returncode else "generation.jsonl")
    if not trace_path.is_file():
        raise RuntimeError(f"Candidate exited with {result.returncode} without a trace. See {output / 'runner.log'}.")
    return result.returncode, runner.load_json(trace_path), time.monotonic() - start


def run_official_case(cache, device, tokenizer, card, prompt_args, seed, output):
    torch.cuda.reset_peak_memory_stats(device)
    start = time.monotonic()
    model = AutoModelForCausalLM.from_pretrained(cache, dtype=torch.bfloat16, device_map={"": device},
                                                 local_files_only=True, trust_remote_code=False).eval()
    load_seconds = time.monotonic() - start
    oracle, _ = oracle_from_card(card, tokenizer, model)
    original_generate = model.generate
    trace = {}

    def generate(*args, **kwargs):
        inputs = kwargs["input_ids"]
        outputs = original_generate(*args, **kwargs)
        tokens = outputs[0, inputs.shape[1]:].tolist()
        trace.update(inputTokenIds=inputs[0].tolist(), tokenIds=tokens, stopTokenIds=kwargs["eos_token_id"],
                     maxNewTokens=kwargs["max_new_tokens"], temperature=kwargs["temperature"],
                     topK=model.generation_config.top_k, topP=model.generation_config.top_p)
        return outputs

    model.generate = generate
    torch.manual_seed(seed)
    start = time.monotonic()
    try:
        trace["response"] = oracle["generate"](oracle["build_prompt"](*prompt_args))
    finally:
        model.generate = original_generate
    tokens = trace["tokenIds"]
    if tokens and tokens[-1] in trace["stopTokenIds"]:
        trace["stop"] = "eos"
    elif len(tokens) == trace["maxNewTokens"]:
        trace["stop"] = "length"
    else:
        trace["stop"] = "unknown"
    trace.update(seed=seed, loadSeconds=load_seconds, generationSeconds=time.monotonic() - start,
                 peakAllocatedGpuBytes=torch.cuda.max_memory_allocated(device),
                 peakReservedGpuBytes=torch.cuda.max_memory_reserved(device))
    runner.write_json(output / "official.json", trace)
    return trace


def compare_expression(output, genes, expected, expected_change):
    first = output / "candidate-1"
    second = output / "candidate-2"
    for name in ("ranked-genes.tsv", "predicted-expression.tsv"):
        assert (first / name).read_bytes() == (second / name).read_bytes(), f"Repeated predictions differ in {name}."
    with (first / "predicted-expression.tsv").open(encoding="utf-8", newline="") as handle:
        rows = list(csv.DictReader(handle, delimiter="\t"))
    assert [row["gene_symbol"] for row in rows] == genes, "Candidate expression table uses a different gene order."
    expression = np.array([float(row["predicted_expression"]) for row in rows], dtype=np.float32)
    change = np.array([float(row["change_from_control"]) for row in rows], dtype=np.float32)
    assert np.isfinite(expression).all() and np.isfinite(change).all() and np.min(expression) >= -1e-6
    np.testing.assert_allclose(expression, expected, atol=1e-5, rtol=1e-5)
    np.testing.assert_allclose(change, expected_change, atol=1e-5, rtol=1e-5)
    return float(np.max(np.abs(expression - expected))), float(np.max(np.abs(change - expected_change)))


def compare_case(cache, device, tokenizer, card, profile, prompt_args, output, record):
    profile_id, cell_id, requested_seed = (record[key] for key in ("profile", "control", "seed"))
    # Derive the seed from the registered inputs so the oracle cannot inherit a wrong seed from the adapter.
    condition = profile["exampleCondition"]["id"]
    encoded = json.dumps([1, requested_seed, cell_id, condition], ensure_ascii=False, separators=(",", ":")).encode()
    seed = int.from_bytes(hashlib.sha256(encoded).digest()[:4], "big")
    record.update(condition=condition, derivedSeed=seed)
    print(f"{profile_id} {cell_id} seed {requested_seed}: candidate", flush=True)
    first_code, first, first_seconds = run_candidate_case(cache, profile_id, cell_id, requested_seed,
                                                         output / "candidate-1")
    print(f"{profile_id} {cell_id} seed {requested_seed}: candidate repeat", flush=True)
    second_code, second, second_seconds = run_candidate_case(cache, profile_id, cell_id, requested_seed,
                                                             output / "candidate-2")
    print(f"{profile_id} {cell_id} seed {requested_seed}: Google reference", flush=True)
    try:
        official = run_official_case(cache, device, tokenizer, card, prompt_args, seed, output)
    finally:
        # Compiled card functions keep the model in a shared globals cycle. Release it before the next process uses CUDA.
        gc.collect()
        torch.cuda.empty_cache()
    record["freeGpuBytesAfterReference"] = torch.cuda.mem_get_info(device)[0]
    identical = first["tokenIds"] == official["tokenIds"]
    difference = None
    if not identical:
        difference = next((i for i, (a, b) in enumerate(zip(first["tokenIds"], official["tokenIds"])) if a != b),
                          min(len(first["tokenIds"]), len(official["tokenIds"])))
    record.update(candidateExitCodes=[first_code, second_code], candidateSeconds=[first_seconds, second_seconds],
                  candidateStops=[first["stop"], second["stop"]],
                  officialStop=official["stop"], generatedTokens=len(first["tokenIds"]),
                  officialTokens=len(official["tokenIds"]), inputTokensIdentical=first["inputTokenIds"] == official["inputTokenIds"],
                  generatedTokensIdentical=identical, firstDifferingTokenIndex=difference,
                  decodedTextIdentical=first["response"] == official["response"],
                  candidateRepeatedExactly=first_code == second_code and first == second, decoderCompared=False)
    assert record["candidateRepeatedExactly"], "Repeated candidate traces or exit statuses differ."
    assert first["seed"] == seed, "The candidate used a different derived seed."
    assert record["inputTokensIdentical"], "The official and candidate input tokens differ."
    assert identical and record["decodedTextIdentical"], "The official and candidate generations differ."
    assert first["stop"] == official["stop"], "The official and candidate stop reasons differ."
    # Google's card reconstructs from a generation that reached the limit like any other, so both are compared.
    assert official["stop"] in ("eos", "length"), "The official generation used an unrecognized stop reason."
    if first_code != 0:
        record["status"] = "prediction-failed"
        return
    summary = runner.load_json(output / "candidate-1" / "summary.json")
    assert summary["controlsAtTokenLimit"] == int(official["stop"] == "length"), \
        "The candidate summary misreports the token limit."
    _, genes, control, baseline = prompt_args
    reference, _ = oracle_from_card(card, tokenizer)
    decoder = reference["ExpressionDecoder"](12, [32, 32, 32])
    decoder.load_state_dict(load_file(cache / "decoders" / profile["dataset"] / "model.safetensors"))
    expected, expected_change = reference["reconstruct"](official["response"], genes, control, baseline, decoder.eval())
    record["decoderCompared"] = True
    expression_error, change_error = compare_expression(output, genes, expected, expected_change)
    record.update(status="passed", maxAbsoluteExpressionDifference=expression_error, maxAbsoluteChangeDifference=change_error)


def write_report(path, report):
    # A terminated process must leave the previous checkpoint readable.
    with tempfile.NamedTemporaryFile(dir=path.parent, encoding="utf-8", mode="w", delete=False) as handle:
        temporary = Path(handle.name)
        try:
            json.dump(report, handle, ensure_ascii=False, allow_nan=False)
            handle.write("\n")
            handle.close()
            temporary.replace(path)
        finally:
            handle.close()
            temporary.unlink(missing_ok=True)


def full_parity(cache, inv, tokenizer, card, cases, report_path, report):
    assets = [(name, asset) for name, asset in inv["assets"].items() if name.startswith("model-")]
    device, _, _ = runner.choose_device(torch, sum(asset["sizeBytes"] for _, asset in assets))
    for name in [name for name, _ in assets] + ["model.safetensors.index.json"]:
        path, pin = cache / name, inv["assets"][name]
        if not path.is_file() or path.stat().st_size != pin["sizeBytes"] or runner.sha256(path) != pin["sha256"]:
            raise RuntimeError(f"Place the verified official file {name} in the cache before full parity.")
    evidence = Path(tempfile.mkdtemp(prefix=f"{report_path.stem}-cases-", dir=report_path.parent))
    report.update(evidenceDirectory=evidence.name, expectedCases=len(cases), passed=False)
    references = {}
    for index, (profile_id, position, seed) in enumerate(cases, start=1):
        profile = inv["profiles"][profile_id]
        if profile_id not in references:
            references[profile_id] = runner.load_reference(cache, profile)
        cells, genes, mean = references[profile_id]
        cell = cells[CONTROL_POSITIONS[position]]
        control = runner.checked_control(cell["expression"], genes, profile)
        baseline = np.maximum(0.0, control + mean)
        descriptor = runner.descriptor(profile["exampleCondition"], profile, cache)
        output = evidence / f"{index:02}"
        output.mkdir()
        record = {"profile": profile_id, "control": cell["cell_id"], "position": position,
                  "seed": seed, "directory": output.name, "status": "running"}
        report["fullInference"].append(record)
        write_report(report_path, report)
        try:
            compare_case(cache, device, tokenizer, card, profile, (descriptor, genes, control, baseline), output, record)
        except AssertionError as exc:
            record.update(status="mismatch", error=str(exc))
        except Exception as exc:
            record.update(status="error", error=str(exc))
            raise
        finally:
            write_report(report_path, report)
        print(f"{profile_id} {cell['cell_id']} seed {seed}: {record['status']}", flush=True)
    report["passed"] = all(record["status"] == "passed" for record in report["fullInference"])
    write_report(report_path, report)
    return report["passed"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", required=True, type=Path)
    parser.add_argument("--report", required=True, type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--full", action="store_true", help="Run the real BF16 reference and candidate using cached official shards.")
    mode.add_argument("--stage-full", action="store_true", help="Download and verify the full official snapshot without inference.")
    parser.add_argument("--case", action="append", metavar="PROFILE:first|last:SEED",
                        help="Select a registered full-parity case. Repeat to select more than one case.")
    args = parser.parse_args()
    os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1")
    inv = runner.load_json(RUNNER.with_name("inventory.json"))
    if args.case and not args.full:
        parser.error("--case requires --full.")
    try:
        cases = registered_cases(inv["profiles"], args.case) if args.full else None
    except ValueError as exc:
        parser.error(str(exc))
    base = f"https://huggingface.co/google/cellgemma-e4b/resolve/{inv['revision']}"
    cache = args.cache.resolve()
    for name, metadata in inv["assets"].items():
        if args.stage_full or (not name.startswith("model-") and name != "model.safetensors.index.json"):
            fetch(cache, base, name, metadata["sizeBytes"], metadata["sha256"])
    card_file = fetch(cache, base, "README.md", 28148,
                      "e78ea820377cfb6546257212ff3fbdad346fdb17fe35ede575d5e2573e489663")
    if args.stage_full:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        runner.write_json(args.report, {
            "schemaVersion": 1, "revision": inv["revision"], "scope": "official snapshot staging",
            "assets": inv["assets"], "modelCardSha256": runner.sha256(card_file),
        })
        return
    tokenizer = AutoTokenizer.from_pretrained(cache, local_files_only=True, trust_remote_code=False)
    card = card_file.read_text(encoding="utf-8")
    oracle, tokenized = oracle_from_card(card, tokenizer)
    measurements = []
    for profile_id, profile in inv["profiles"].items():
        dataset = profile["dataset"]
        cells, genes, mean = runner.load_reference(cache, profile)
        index = {name: i for i, name in enumerate(genes)}
        decoder = runner.load_decoder(cache, dataset, "cpu")
        reference = oracle["ExpressionDecoder"](12, [32, 32, 32])
        reference.load_state_dict(load_file(cache / "decoders" / dataset / "model.safetensors"))
        reference.eval()
        for cell in (cells[0], cells[-1]):
            control = runner.checked_control(cell["expression"], genes, profile)
            baseline = np.maximum(0.0, control + mean)
            # Compare the exact input tokenizer call without generating an output token.
            condition = runner.descriptor(profile["exampleCondition"], profile, cache)
            body = oracle["build_prompt"](condition, genes, control, baseline)
            try:
                oracle["generate"](body)
            except Tokenized:
                pass
            actual = runner.build_prompt(condition, genes, control, baseline)
            assert actual == f"<bos><|turn>user\n{body}<turn|>\n<|turn>model\n"
            tokens = tokenizer(actual, return_tensors="pt", add_special_tokens=False)["input_ids"][0].tolist()
            assert tokens == tokenized["tokens"]
            # Fixed parser/decoder stimulus, including repeats and both signs. The numerical
            # arrays below are computed by the genuine official decoder parameters.
            response = f"+{genes[0]} -{genes[1]} +{genes[2]} -{genes[0]} +UNMEASURED_CELLGEMMA_FIXTURE"
            ranks, counts, discarded, duplicates = runner.parse_response(response, index)
            assert discarded == 1 and duplicates == 1
            _, calculated = runner.reconstruct(decoder, "cpu", ranks, counts, index, baseline)
            expected, expected_change = oracle["reconstruct"](response, genes, control, baseline, reference)
            np.testing.assert_allclose(calculated, expected, atol=1e-5, rtol=1e-5)
            np.testing.assert_allclose(calculated - control, expected_change, atol=1e-5, rtol=1e-5)
            assert np.min(calculated) >= -1e-6
            with tempfile.TemporaryDirectory() as temp:
                negatives = check_prepared_input(Path(temp) / "prepared.h5ad", profile, genes, cell["cell_id"], control)
            measurements.append({
                "profile": profile_id, "control": cell["cell_id"], "genes": len(genes), "promptTokens": len(tokens),
                "promptSha256": hashlib.sha256(actual.encode()).hexdigest(),
                "maxAbsoluteExpressionDifference": float(np.max(np.abs(calculated - expected))),
                "preparedImportRejections": negatives,
            })
    device = {"cuda": torch.version.cuda, "available": torch.cuda.is_available()}
    if device["available"]:
        device["name"] = torch.cuda.get_device_name(0)
        device["freeBytes"], device["totalBytes"] = torch.cuda.mem_get_info()
        device["bf16"] = torch.cuda.is_bf16_supported(including_emulation=False)
        try:
            runner.choose_device(torch, sum(x["sizeBytes"] for name, x in inv["assets"].items() if name.startswith("model-")))
        except ValueError as exc:
            device["rejection"] = str(exc)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    report = {
        "schemaVersion": 1, "revision": inv["revision"], "device": device, "measurements": measurements,
        "torch": torch.__version__, "numpy": np.__version__,
        "scope": "BF16 comparison and repeated runs" if args.full else "input and official CPU FP32 decoder only",
        "fullInference": [] if args.full else None,
    }
    if args.full:
        passed = full_parity(cache, inv, tokenizer, card, cases, args.report, report)
    else:
        write_report(args.report, report)
        passed = True
    print(json.dumps(measurements, indent=2))
    if not passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
