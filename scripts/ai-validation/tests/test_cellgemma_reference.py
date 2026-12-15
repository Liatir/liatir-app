"""Exercise the full parity harness without a model download or GPU."""

import gc
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
import weakref
from unittest.mock import Mock, patch

spec = importlib.util.spec_from_file_location(
    "cellgemma_reference", Path(__file__).resolve().parents[1] / "cellgemma-reference.py"
)
reference = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reference)


class FullParityReportTest(unittest.TestCase):
    def test_failed_case_is_saved_and_later_token_limited_case_is_compared(self):
        profiles = {name: {"dataset": name, "exampleCondition": {"id": "example"}} for name in ("one", "two")}
        genes = ["GENE"]
        control = reference.np.array([0.5], dtype=reference.np.float32)
        cells = [{"cell_id": "control", "expression": control}]
        report = {"fullInference": []}
        model_reference = None
        if gc.isenabled():
            self.addCleanup(gc.enable)
        gc.disable()

        class ReferenceModel:
            pass

        def candidate(command, **kwargs):
            request = json.loads(kwargs["input"])
            output = Path(request["outputDir"])
            failed = request["seed"] == 0
            data = f'[1,{request["seed"]},"control","example"]'.encode()
            seed = int.from_bytes(hashlib.sha256(data).digest()[:4], "big")
            name = "incomplete-generation.json" if failed else "generation.jsonl"
            reference.runner.write_json(output / name, {
                "seed": seed, "inputTokenIds": [1], "tokenIds": [2] if failed else [3],
                "response": "+GENE", "stop": "eos" if failed else "length",
            })
            if not failed:
                reference.runner.write_json(output / "summary.json", {"controlsAtTokenLimit": 1})
                (output / "ranked-genes.tsv").write_text("+GENE\n", encoding="utf-8")
                (output / "predicted-expression.tsv").write_text(
                    "gene_symbol\tpredicted_expression\tchange_from_control\nGENE\t0.75\t0.25\n", encoding="utf-8"
                )
            return subprocess.CompletedProcess(command, int(failed))

        def official(_cache, _device, _tokenizer, _card, _prompt_args, _seed, output):
            nonlocal model_reference
            model = ReferenceModel()
            model.cycle = model
            model_reference = weakref.ref(model)
            failed = output.name == "01"
            if not failed:
                checkpoint = reference.runner.load_json(report_path)
                self.assertEqual([case["status"] for case in checkpoint["fullInference"]],
                                 ["prediction-failed", "running"])
                self.assertFalse(checkpoint["passed"])
            trace = {"inputTokenIds": [1], "tokenIds": [2] if failed else [3],
                     "response": "+GENE", "stop": "eos" if failed else "length"}
            reference.runner.write_json(output / "official.json", trace)
            return trace

        def verify_model_released():
            self.assertIsNone(model_reference(), "The reference model was still resident before CUDA cache eviction.")

        decoder = {"ExpressionDecoder": Mock(), "reconstruct": Mock(return_value=(control + 0.25, control - 0.25))}
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            index = root / "model.safetensors.index.json"
            index.write_text("{}", encoding="utf-8")
            report_path = root / "report.json"
            inv = {"profiles": profiles, "assets": {index.name: {"sizeBytes": 2, "sha256": reference.runner.sha256(index)}}}
            cases = reference.registered_cases(profiles, ["one:first:0", "two:first:17"])
            with (
                patch.object(reference.runner, "choose_device", return_value=("cuda:0", 0, 0)),
                patch.object(reference.runner, "load_reference", return_value=(cells, genes, control)),
                patch.object(reference.runner, "checked_control", return_value=control),
                patch.object(reference.runner, "descriptor", return_value="published example"),
                patch.object(subprocess, "run", side_effect=candidate) as candidate_runs,
                patch.object(reference, "run_official_case", side_effect=official),
                patch.object(reference, "oracle_from_card", return_value=(decoder, {})),
                patch.object(reference, "load_file"),
                patch.object(reference.torch.cuda, "empty_cache", side_effect=verify_model_released),
                patch.object(reference.torch.cuda, "mem_get_info", return_value=(99, 100)),
            ):
                self.assertFalse(reference.full_parity(root, inv, None, "", cases, report_path, report))
            saved = reference.runner.load_json(report_path)
            failed, limited = saved["fullInference"]
            self.assertEqual(candidate_runs.call_count, 4)
            self.assertFalse(saved["passed"])
            self.assertEqual(failed["status"], "prediction-failed")
            self.assertTrue(failed["generatedTokensIdentical"])
            self.assertFalse(failed["decoderCompared"])
            self.assertEqual(failed["freeGpuBytesAfterReference"], 99)
            self.assertEqual(limited["officialStop"], "length")
            self.assertTrue(limited["decoderCompared"])
            self.assertEqual(limited["status"], "passed")
            self.assertEqual(limited["maxAbsoluteExpressionDifference"], 0)
            self.assertEqual(limited["maxAbsoluteChangeDifference"], 0)
            evidence = root / saved["evidenceDirectory"]
            self.assertTrue((evidence / "01" / "candidate-1" / "incomplete-generation.json").is_file())
            self.assertFalse((evidence / "01" / "candidate-1" / "predicted-expression.tsv").exists())
            self.assertTrue((evidence / "01" / "official.json").is_file())
            decoder["reconstruct"].assert_called_once()

    def test_case_selection_cannot_change_seeds_or_repeat_a_case(self):
        profiles = {"one": {}, "two": {}}
        self.assertEqual(len(reference.registered_cases(profiles, None)), 12)
        with self.assertRaises(ValueError):
            reference.registered_cases(profiles, ["one:first:1"])
        with self.assertRaises(ValueError):
            reference.registered_cases(profiles, ["one:first:0", "one:first:0"])


if __name__ == "__main__":
    unittest.main()
