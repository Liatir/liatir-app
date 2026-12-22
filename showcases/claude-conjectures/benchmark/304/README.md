# 304 · replaying the artificial diagnostic

21 December 2026 UTC · [Results and interpretation](../../report/304-engineering.md) · [Prospective rules](../../validation/304-engineering/lock.md) · [Execution evidence](../../validation/304-engineering/README.md)

The [graph](pipeline.json) runs a single [Node Plugin](plugin/package.json) in the released Liatir application. Its [entry point](plugin/src/index.js) accepts only the nine binary inputs from the earlier **artificial** structural fixture and a mode string. Each length and digest must match [the earlier positive control](../../validation/304-structure/positive.json). The whole previous report must reproduce before the panel starts. Never supply study data. All panel generation, assignment, comparisons and numerical checks run in the Plugin.

## What is compared

1. [Generation](plugin/src/generate.js) uses seeds 304202611 for the small controls and 304202612 for the full panel, with a deterministic 32-bit generator and shuffle. Each template has a 160-letter central comparator, two outer sections and varying flanks. In the paired classes the two 160-letter repeats are exact reverse complements. Full and partial copies differ in retained sections. One arm is targeted. Two substitutions per affected letter class correspond to 2/40. The central reciprocal mutations have complementary three-letter contexts at nearby, distinct positions. The two boundary targets fall inside 16 positions of the join. The small gap is independent of whether the whole copy is represented as an insertion or deletion.
2. [Verification](plugin/src/verify.js) checks the constructed strings, key, orientation, represented allele, change types, contexts, positions, competitors, arm counts and available letters. It computes the designed counts separately from the detector. The detector receives the event, parent candidates, genomic competitor, block and flanks. It receives no answer key, condition, changed sites, class or template ID. Separation is logical within one process.
3. [Assignment](plugin/src/detect.js) fits the whole query in each direction with free overhangs in each target and unit substitution or gap costs. A matching block with compatible flanks or a genomic explanation at least as good takes priority. Equal best transcript fits cause abstention. The best remaining fit must have at most 6% divergence. The tie rule compares parent and orientation candidates. Within one alignment, tracing prefers a diagonal step and the earliest best endpoint. Alternative equal paths within a parent are unresolved.
4. The strict branch uses the frozen [junction search](../../structure/304/plugin/src/review.js) and [arm rules](../../structure/304/plugin/src/pairing.js). It needs a 16+16 unchanged junction and two distinct exact 12-letter matches spanning at least 35 positions within the allowed offset window of ±25. The tolerant branch requires at least 12 mapped positions on each adjacent 16-letter side, at most three local errors and at least 90% of a retained arm aligned. A third combination keeps strict junctions and uses mapped arms. Both main branches use the same final alignment for counting.
5. [Scoring](plugin/src/score.js) checks paired forward and reverse results, removes the redundant orientation and reports known, retained and measured contrasts. Direct averages and a calculation grouped by denominator must agree within 1e-10 percentage points. Gaps contribute only to detection. Integer checks include assigned copies even if a later junction rule excludes them. The Plugin exports aggregate counts and resources only.

## Reproduction on a local machine

Use existing Node 22.14.0, Liatir API and CLI 2.0.1 and released Linux Liatir 1.2.0 with a working display. Use an isolated application profile and an empty private build directory. Compare against the [environment record](../../validation/304-engineering/environment.json). The original build used precompiled Windows CLI and API packages. No dependency installation or network service is required with those prerequisites present.

From this directory, copy the Plugin source to a private working directory. Supply the pre-existing API package under its node_modules and use the compiled CLI entry point. The following shell equivalent assumes absolute paths in work, api and cli. Use the same Node environment for the old fixture because its compressed bytes are pinned. The recorded execution reused the original nine files.

```bash
mkdir -p "$work/plugin/node_modules/@liatir/api/dist"
cp -R plugin/src plugin/package.json "$work/plugin/"
cp "$api/package.json" "$work/plugin/node_modules/@liatir/api/"
cp "$api/dist/index.js" "$work/plugin/node_modules/@liatir/api/dist/"
node stage.mjs "$work/plugin"
(cd "$work/plugin" && node "$cli" build)
node ../../structure/304/fixture.mjs "$work/fixtures"
cp pipeline.json "$work/pipeline.json"
```

[Staging](stage.mjs) verifies six frozen source digests and the aggregate control. It adds an export of the original junction function to the private build copy. Compare manifest and payload hashes, allowing for build paths or archive timestamps only after investigation. Keep the unsigned bundle local.

Use Linux paths for the run, including the path to the released executable in app. The recorded run used WSLg X11 with software rendering, a private profile and four logical CPUs. After import, bind only the step ID in the private graph copy to the local Plugin ID. The import summary gives the name. The local Plugin catalog gives the ID. Do not edit the recorded graph.

```bash
bundle="$work/plugin/.liatir/liatir-304-engineering.lia"
"$app" plugins import "$bundle" --json
# Bind the private graph copy here before importing it.
function prepareDiagnostic {
  "$app" pipelines import "$work/pipeline.json" --workspace "$1" --json
  "$app" help '304 Engineering' --workspace "$1" --json
}
function runDiagnostic {
  local key
  local args=(--input mode="$2")
  for key in annotations models transcripts repeats sizes forward reverse blocks groups; do
    args+=(--input "$key=$work/fixtures/$key.bin")
  done
  timeout 210 taskset -c 0-3 "$app" run '304 Engineering' --workspace "$1" --json "${args[@]}"
}
controls="304 Engineering Controls"
prepareDiagnostic "$controls"
runDiagnostic "$controls" smoke
```

Check the ten inputs, positive control, counts and measurements before continuing. Run each negative control separately. Both must exit 1 with the exact error in [runs.json](../../validation/304-engineering/runs.json) and no outputs. Stop on any other failure, marker leak or resource breach.

```bash
runDiagnostic "$controls" broken-key
runDiagnostic "$controls" broken-input
```

Only after verifying both failures, run the same full mode in two separate empty workspaces. Check the first result before the second.

```bash
prepareDiagnostic "304 Engineering panel"
runDiagnostic "304 Engineering panel" full
prepareDiagnostic "304 Engineering replay"
runDiagnostic "304 Engineering replay" full
```

Compare the two Masked counts files byte for byte with the [recorded panel](../../validation/304-engineering/panel.json). Retain separate Local measurement outputs. Inspect the saved parent, step, workspace and result associations and verify the absence of artificial markers in logs and persistent outputs. Replaying a known panel cannot count as new qualification evidence.
