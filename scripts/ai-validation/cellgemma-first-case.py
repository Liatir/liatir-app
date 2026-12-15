"""Reproduce the first pinned CellGemma parity case and preserve both traces."""

import hashlib
import importlib.util
import json
from pathlib import Path
import resource
import subprocess
import sys
import time

root = Path.cwd()
cache = root / "model-cache"
evidence = root / "evidence"
spec = importlib.util.spec_from_file_location(
    "reference", root / "scripts/ai-validation/cellgemma-reference.py"
)
reference = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reference)
runner, torch = reference.runner, reference.torch

inventory = runner.load_json(reference.RUNNER.with_name("inventory.json"))
profile_id = next(iter(inventory["profiles"]))
profile = inventory["profiles"][profile_id]
cells, genes, mean = runner.load_reference(cache, profile)
cell = cells[0]
control = runner.checked_control(cell["expression"], genes, profile)
baseline = reference.np.maximum(0.0, control + mean)
condition = profile["exampleCondition"]
descriptor = runner.descriptor(condition, profile, cache)
seed = 0
sub_seed = int.from_bytes(hashlib.sha256(json.dumps(
    [1, seed, cell["cell_id"], condition["id"]], ensure_ascii=False, separators=(",", ":")
).encode()).digest()[:4], "big")
request = {
    "modelCacheDir": str(cache), "referenceProfileId": profile_id, "studyFile": "",
    "controlSource": "example", "sampleId": cell["cell_id"], "mode": "expression", "seed": seed,
}


def summarize(tokens, stops):
    return {
        "tokenCount": len(tokens),
        "termination": "eos" if tokens and tokens[-1] in stops else "length",
        "terminalToken": tokens[-1] if tokens else None,
        "stopTokenIds": stops,
    }


def run_official():
    print(f"Running official first case {profile_id} {cell['cell_id']} seed {seed}", flush=True)
    tokenizer = reference.AutoTokenizer.from_pretrained(cache, local_files_only=True, trust_remote_code=False)
    weights = sum(x["sizeBytes"] for name, x in inventory["assets"].items() if name.startswith("model-"))
    device, _, _ = runner.choose_device(torch, weights)
    load_start = time.monotonic()
    model = reference.AutoModelForCausalLM.from_pretrained(
        cache, dtype=torch.bfloat16, device_map={"": device}, local_files_only=True, trust_remote_code=False
    ).eval()
    load_seconds = time.monotonic() - load_start
    oracle, _ = reference.oracle_from_card((cache / "README.md").read_text(encoding="utf-8"), tokenizer, model)
    original_generate = model.generate
    trace = {}

    def record(*args, **kwargs):
        trace["inputTokenIds"] = kwargs["input_ids"][0].tolist()
        results = original_generate(*args, **kwargs)
        trace["tokenIds"] = results[0, kwargs["input_ids"].shape[1]:].tolist()
        return results

    model.generate = record
    torch.manual_seed(sub_seed)
    start = time.monotonic()
    trace["response"] = oracle["generate"](oracle["build_prompt"](descriptor, genes, control, baseline))
    stops = [tokenizer.eos_token_id, tokenizer.convert_tokens_to_ids("<turn|>")]
    trace.update(summarize(trace["tokenIds"], stops))
    trace.update({
        "profile": profile_id, "control": cell["cell_id"], "condition": condition["id"],
        "requestedSeed": seed, "seed": sub_seed, "generationSeconds": time.monotonic() - start,
        "loadSeconds": load_seconds, "processPeakRssKiB": resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
        "peakAllocatedBytes": torch.cuda.max_memory_allocated(device),
        "peakReservedBytes": torch.cuda.max_memory_reserved(device),
        "torch": torch.__version__, "torchCuda": torch.version.cuda,
        "revision": inventory["revision"],
    })
    runner.write_json(evidence / "first-case-official.json", trace)
    print(json.dumps({key: value for key, value in trace.items()
                      if key not in ("response", "tokenIds", "inputTokenIds")}), flush=True)


def run_candidate():
    print(f"Repeating candidate first case {profile_id} {cell['cell_id']} seed {seed}", flush=True)
    output = root / "first-case-candidate"
    output.mkdir(exist_ok=True)
    started = time.monotonic()
    result = subprocess.run(
        [sys.executable, "-B", str(reference.RUNNER)],
        input=json.dumps({**request, "outputDir": str(output)}), text=True, check=False,
    )
    trace_path = output / ("generation.jsonl" if result.returncode == 0 else "incomplete-generation.json")
    official = runner.load_json(evidence / "first-case-official.json")
    trace = runner.load_json(trace_path)
    actual, expected = trace["tokenIds"], official["tokenIds"]
    differing = next((index for index, pair in enumerate(zip(actual, expected)) if pair[0] != pair[1]), None)
    if differing is None and len(actual) != len(expected):
        differing = min(len(actual), len(expected))
    metrics = {
        "profile": profile_id, "control": cell["cell_id"], "condition": condition["id"],
        "requestedSeed": seed, "seed": sub_seed, "candidateExitCode": result.returncode,
        "candidateSeconds": time.monotonic() - started,
        "candidatePeakRssKiB": resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss,
        "candidateTokens": len(actual), "officialTokens": len(expected),
        "candidateTermination": trace["stop"], "officialTermination": official["termination"],
        "inputTokensIdentical": trace["inputTokenIds"] == official["inputTokenIds"],
        "generatedTokensIdentical": actual == expected, "firstDifferingTokenIndex": differing,
        "decodedTextIdentical": trace["response"] == official["response"],
    }
    runner.write_json(evidence / "first-case-candidate.json", trace)
    runner.write_json(evidence / "first-case-comparison.json", metrics)
    print(json.dumps(metrics), flush=True)


if __name__ == "__main__":
    {"official": run_official, "candidate": run_candidate}[sys.argv[1]]()

