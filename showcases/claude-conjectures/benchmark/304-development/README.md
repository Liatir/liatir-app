# 304 · selection development in Liatir

22 December 2026 UTC · [Findings](../../report/304-development.md) · [Frozen design](../../validation/304-development/lock.md) · [Evidence](../../validation/304-development/README.md)

## Implementation

[Pipeline](pipeline.json) · [Plugin metadata](plugin/package.json) · [Staging](stage.mjs) · [Public calculations](plugin/src/public.js) · [New generator](plugin/src/families.js) · [Construction checks](plugin/src/verify.js) · [Scoring](plugin/src/score.js).

This one-step pipeline uses a private version 1.0.0 Node Plugin, 304 Selection development. Staging verifies the [earlier build helper](../304/stage.mjs) and reuses the [entry point](../304/plugin/src/index.js) and [detector](../304/plugin/src/detect.js) without changing them. The original structural sources and artificial baseline are checked by the earlier helper. No extra software or core change. The new [public module](plugin/src/public.js) contains only transcribed aggregate numbers. It enumerates rounding interval corners for the reported comparisons inside the Plugin.

Each synthetic family has a balanced target of 112, 128 or 144 letters, its reverse complement in the other outer section, variable tails and a balanced central segment. The generator uses a 32-bit xorshift stream. Even family indices target the left repeat and odd indices the right. Two full-panel families per length and side. The insertion and deletion representations alternate in blocks of two. Each direction has two unchanged cases and 15 combinations of burden and location. Each combination has a partial copy and three full alternatives. The 124 comparisons plus eight challenges give 132 cases per family before reversing each display. The strict and tolerant rules are applied to each same case. The detector sees event representations and reference candidates only. Keys, call validation and generation share a process. This arrangement cannot provide independent custody.

- Partial copies keep the complete target and the center. The fixed alternative retains both arms with changes on the target alone. Equal adds the same number on the other arm starting at position 86 and second starts them at position 3. Positions count outwards from each junction starting at one. Fixed layouts have three-letter spacing. The random layout permutes the eligible positions on the constructed target and uses nested prefixes for burdens one, two and four. Fixed positions were planted before shuffling the remaining letters. These draws are conditional on construction.
- The mirrored T→C set complements all letters at the same indices. The two display orientations use reversal and complementation independently of this directional comparison. Calls must agree after normalizing strand. Empty denominators are excluded from interpretation. Scoring checks the assigned count vector against a direct scan of the expected strings, including cases lost at the junction gate.
- The extra challenges compare a full and a truncated intron-containing genomic segment, a carried block and its changed flank, tied parents, a rival differing at one central position, a copy carrying that rival's base and a single annotated repeat with an unrelated opposite segment. The wrong-parent challenge has deliberately indistinguishable histories. A one-letter difference is sufficient to defeat the exact block-context check. Both are development failures.

## Reproduction

Use the [previous local prerequisites and private profile setup](../304/README.md#reproduction-on-a-local-machine) with Node 22.14.0, precompiled API and CLI 2.0.1 and released Linux Liatir 1.2.0. Use a fresh private build directory and absolute paths. Start in this directory. The recorded build used pre-existing Windows packages and the application ran on WSL2 with WSLg X11 and software rendering. The earlier nine synthetic files were reused. The shell equivalent below recreates them if necessary. No reference or study files are accepted.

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

Check the [environment](../../validation/304-development/environment.json), inherited sources and [manifest](../../validation/304-development/plugin-manifest.json). Packaging timestamps may change a bundle digest. Investigate payload differences. Keep the bundle local. Use the private Linux profile and Linux paths for the following commands. Bind only the working graph's step ID to the local Plugin ID returned by the installed catalog after import.

```bash
"$app" plugins import "$work/plugin/.liatir/liatir-304-development.lia" --json
# Bind the private graph copy before importing it.
function prepareSelection {
  timeout 150 taskset -c 0-3 "$app" pipelines import "$work/pipeline.json" --workspace "$1" --json
  timeout 150 taskset -c 0-3 "$app" help '304 Development' --workspace "$1" --json
}
function runSelection {
  local key
  local args=(--input mode="$2")
  for key in annotations models transcripts repeats sizes forward reverse blocks groups; do
    args+=(--input "$key=$work/fixtures/$key.bin")
  done
  timeout 210 taskset -c 0-3 "$app" run '304 Development' --workspace "$1" --json "${args[@]}"
}
controls="304 Development Controls"
prepareSelection "$controls"
runSelection "$controls" smoke
```

Check that all ten inputs map to 304 Selection development. Compare the smoke counts to the [recorded file](../../validation/304-development/smoke.json). Run the following separately and require exit 1, an artificial panel rejection and no outputs for each.

```bash
runSelection "$controls" broken-key
runSelection "$controls" broken-input
```

Proceed only after verifying the controls and resource limits. Check the first result before running the second.

```bash
prepareSelection "304 Development panel"
runSelection "304 Development panel" full
prepareSelection "304 Development replay"
runSelection "304 Development replay" full
```

Compare the two Masked counts exports byte for byte with the [recorded panel](../../validation/304-development/panel.json). Retain separate Local measurement outputs. Verify step ownership, saved result IDs and absence of markers in logs or outputs. No scientific calculation requires an external program. Replaying a known development set cannot qualify a detector.
