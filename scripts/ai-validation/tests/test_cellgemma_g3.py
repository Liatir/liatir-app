"""Exercise the G3 study's product inputs, resumable predictions and scoring without a GPU or real data."""

import argparse
import importlib.util
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import numpy as np

spec = importlib.util.spec_from_file_location("cellgemma_g3", Path(__file__).resolve().parents[1] / "cellgemma-g3.py")
g3 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g3)
runner = g3.runner

GENES = ["AAA", "BBB", "CCC", "DDD"]
MEASURED = np.array([True, True, True, False])
PROFILE = {"cellContext": "K562", "targetDepth": 10}
# Every control sums to the profile depth on the linear scale, as the product requires.
DRAWS = np.log1p(np.array([[[4, 3, 2, 1], [1, 2, 3, 4]], [[2, 2, 3, 3], [5, 1, 1, 3]]], dtype=np.float32))
GLOBAL = np.array([0.5, -0.2, 0.1, 0.3], dtype=np.float32)
TRAIN = np.array([0.2, 0.1, -0.1, 0.0], dtype=np.float32)
CONTROL_MEAN = DRAWS.mean(axis=1)
TREATED = CONTROL_MEAN + np.array([[1.0, -0.5, 0.2, 0.0], [0.3, 0.6, -0.4, 0.0]], dtype=np.float32)
COHORT = [{"condition_id": f"k562|K562|T{i}", "target": f"T{i}", "description_symbol": f"T{i}", "ensembl": "",
           "cells": 9, "pseudobulks": 3, "nd37": 300, "in_global_quarantine": False, "ub_sh": 0.5} for i in (1, 2)]


def make_prepared(root):
    g3.write_tsv(root / "conditions.tsv", g3.COHORT_FIELDS, [[c[k] for k in g3.COHORT_FIELDS] for c in COHORT])
    source = {"accession": "test", "revision": "1", "conditionTableSha256": runner.sha256(root / "conditions.tsv")}
    path, settings = g3.write_product_inputs(root, PROFILE, COHORT, GENES, DRAWS, source)
    np.savez_compressed(root / "cohort.npz", genes=np.array(GENES), measured=MEASURED, global_delta=GLOBAL,
                        controls=DRAWS, train_shift=np.maximum(0.0, DRAWS + TRAIN), treated_mean=TREATED,
                        control_mean=CONTROL_MEAN, top20=np.array([[0, 1, 2], [0, 1, 2]]))
    g3.freeze(root, {"study": "test", "evaluationClass": "test", "excluded": [], "runSeed": 0})
    return path, settings


def write_outputs(folder, i, control_override=None):
    """Write what the product runner writes, predicting each condition's measured mean exactly."""
    condition, draws = COHORT[i], DRAWS[i]
    folder.mkdir(parents=True, exist_ok=True)
    expected = np.maximum(0.0, draws + GLOBAL)
    residual = np.where(MEASURED, TREATED[i] - expected.mean(axis=0), 0.0)
    top_up = GENES[int(np.argmax(residual))]
    expression, ranked = [runner.EXPRESSION_HEADER], [runner.RANK_HEADER]
    for m, control in enumerate(draws):
        control_id = f"{condition['target']}/{m:02d}"
        ranked.append((control_id, condition["condition_id"], 1, "+", 1, top_up))
        for j, gene in enumerate(GENES):
            value = control_override if control_override is not None and (m, j) == (0, 0) else control[j]
            expression.append((control_id, condition["condition_id"], gene, value, expected[m, j],
                               TREATED[i][j] - expected[m, j], TREATED[i][j], TREATED[i][j] - control[j], "true"))
    for name, rows in (("predicted-expression.tsv", expression), ("ranked-genes.tsv", ranked)):
        g3.write_tsv(folder / name, rows[0], rows[1:])
    (folder / "generation.jsonl").write_text("{}\n", encoding="utf-8")
    runner.write_json(folder / "summary.json", {
        "conditionId": condition["condition_id"], "controlCount": len(draws), "controlsAtTokenLimit": i,
        "discarded": 0, "duplicates": 0,
    })


class ProductInputsTest(unittest.TestCase):
    def test_product_selects_each_conditions_draws_in_its_own_gene_order(self):
        with tempfile.TemporaryDirectory() as temp:
            path, settings = make_prepared(Path(temp))
            order = GENES[::-1]
            rows = list(runner.prepared_controls(
                path, {**settings, "selector": {"condition": COHORT[1]["condition_id"]}}, PROFILE, order))
            self.assertEqual([name for name, _ in rows], ["T2/00", "T2/01"])
            for (_, vector), expected in zip(rows, DRAWS[1]):
                runner.checked_control(vector, order, PROFILE)
                np.testing.assert_array_equal(vector, expected[::-1])
            study = runner.load_json(Path(temp) / "studies" / "T2.json")
            self.assertEqual(study["control"]["sha256"], runner.sha256(path))
            self.assertEqual(study["condition"], {"id": "k562|K562|T2", "kind": "knockdown", "gene": "T2"})

    def test_a_prepared_file_changed_after_freezing_is_refused(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            make_prepared(root)
            g3.verified_manifest(root)
            with (root / "conditions.tsv").open("a", encoding="utf-8") as stream:
                stream.write("extra\n")
            with self.assertRaisesRegex(ValueError, "changed after the study was frozen"):
                g3.verified_manifest(root)


class ScoreTest(unittest.TestCase):
    def score(self, root):
        report = root / "report.json"
        g3.score(argparse.Namespace(prepared=root / "prepared", predictions=root / "predictions", report=report))
        return runner.load_json(report)

    def test_exact_predictions_beat_both_shifts_and_missing_ones_block_the_claim(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "prepared").mkdir()
            make_prepared(root / "prepared")
            write_outputs(root / "predictions" / "T1", 0)
            partial = self.score(root)
            self.assertEqual(partial["missing"], ["T2"])
            self.assertFalse(partial["primary"]["benefitSupported"])

            write_outputs(root / "predictions" / "T2", 1)
            report = self.score(root)
            metrics = report["metrics"]
            self.assertAlmostEqual(metrics["cellgemma.pearson.measured"]["mean"], 1.0, places=6)
            self.assertAlmostEqual(metrics["cellgemma.meanAbsoluteError"]["mean"], 0.0, places=6)
            self.assertAlmostEqual(metrics["cellgemma.precision20.up"]["mean"], 1 / 20)
            self.assertEqual(metrics["cellgemma.pairedPearson.measured"]["n"], 2)
            self.assertEqual(metrics["control.pairedPearson.measured"]["undefined"], 2)
            self.assertEqual(report["generation"], {"controls": 4, "atTokenLimit": 1, "discarded": 0, "duplicates": 0})
            self.assertTrue(report["primary"]["benefitSupported"])
            self.assertGreater(report["primary"]["low"], 0)
            self.assertEqual(len((root / "report.tsv").read_text(encoding="utf-8").splitlines()), 3)

    def test_outputs_for_other_control_values_are_refused(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "prepared").mkdir()
            make_prepared(root / "prepared")
            write_outputs(root / "predictions" / "T1", 0, control_override=9.0)
            with self.assertRaisesRegex(ValueError, "do not cover the registered control draws"):
                self.score(root)

    def test_undefined_correlation_contributes_zero_paired_gain(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "prepared").mkdir()
            make_prepared(root / "prepared")
            for i, condition in enumerate(COHORT):
                write_outputs(root / "predictions" / condition["target"], i)
            def metrics(*args):
                return {"cellgemma.pearson.measured": None, "globalShift.pearson.measured": -0.5,
                        "trainShift.pearson.measured": -0.2}
            with patch.object(g3, "condition_metrics", side_effect=metrics):
                primary = self.score(root)["primary"]
            self.assertEqual(primary["mean"], 0)
            self.assertFalse(primary["benefitSupported"])


class PredictTest(unittest.TestCase):
    def test_rerun_keeps_finished_conditions_and_sets_aside_a_failed_attempt(self):
        calls = []

        def product(command, **kwargs):
            request = json.loads(kwargs["input"])
            folder = Path(request["outputDir"])
            calls.append(folder.name)
            if folder.name == "T1" and calls.count("T1") == 1:
                return subprocess.CompletedProcess(command, 1)
            write_outputs(folder, int(folder.name[1]) - 1)
            return subprocess.CompletedProcess(command, 0)

        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "prepared").mkdir()
            make_prepared(root / "prepared")
            args = argparse.Namespace(prepared=root / "prepared", cache=root, out=root / "predictions",
                                      workers=2, limit=None)
            with patch.object(g3.subprocess, "run", side_effect=product):
                with self.assertRaisesRegex(RuntimeError, "T1"):
                    g3.predict(args)
                g3.predict(args)
            self.assertEqual(sorted(calls), ["T1", "T1", "T2"])
            self.assertTrue((root / "predictions" / "T1.attempt-1" / "runner.log").is_file())
            log = [json.loads(line) for line in (root / "predictions" / "predict-log.jsonl").read_text().splitlines()]
            self.assertEqual(sorted((e["target"], e["status"]) for e in log), [
                ("T1", "failed with exit 1"), ("T1", "passed"), ("T2", "kept"), ("T2", "passed")])


if __name__ == "__main__":
    unittest.main()
