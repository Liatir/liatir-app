# Replaying the 304 structural screen

21 December 2026 UTC · [Findings](../../report/304-structure.md) · [Frozen screen](../../validation/304-structure/lock.md) · [Run record](../../validation/304-structure/README.md).

The [graph](pipeline.json) has one step, a study-specific Node .lia Plugin. All processing of biological input runs inside Liatir. File transport preserves the original bytes. The external fixture generator only invents data and the offline checker only examines aggregate exports and source files.

## Implementation

- [Entry point](plugin/src/index.js) and [package](plugin/package.json) provide nine generic binary files, an input mode and two JSON results. [Input guard](plugin/src/read.js) verifies the production [SHA-256 values](plugin/src/pins.js) before decompressing. The generic extension keeps variant viewers out of the workflow. Reject sample columns, unexpected counts, incompatible sizes or a missing artificial marker in test mode. Store only aggregates and digests. No network, child command, alignment output, individual genotype, position, parent name, base changes or allele sequence in Results.
- [Maps](plugin/src/maps.js) operate on half-open intervals. Use the first 100 bases on each side after excluding the variable segment and retaining the shared anchor in the left window. Accept exactly one covering block per window and direction, including reverse-strand recovery of its original location. Require consistent target chromosome, order and strand. Separate chains are allowed. The map screen discards repeated site keys, gaps outside ±25 bases, and overlap of the projected span with genomicSuperDups or a processed pseudogene. These conservative checks cannot compare flanking sequences.
- [Models](plugin/src/models.js) use exact gene symbols, versioned gene and transcript IDs, exon lengths and strand to project individual RepeatMasker SINE/Alu fragments. Each retained fragment has at least 50 bases in one exon. Split fragments are not merged. The input is a GRCh38 coordinate annotation. Candidate sequences are supplied by the Vienna release. No current carrier allele is reconstructed. HGNC group sharing is with a different label anywhere among all 292 records.
- [Review](plugin/src/review.js) checks adjacent exons in both copy orientations. For two junctions require distinct ordered positions in the copy and in one transcript with offsets differing by at most 25 bases. The alternative-gene scan includes internal exon matches, both strands and the complete transcript file. It requires recovery of the original word. Any pseudogene match outside the same gene triggers a conservative exposure flag. A specific junction record requires one model gene identity, no incomplete transcript models, no second orientation and no other non-pseudogene gene match across supported models. Pseudogene matches are excluded separately. An alternative exon in the same gene can still explain a word.
- [Pairing](plugin/src/pairing.js) applies a local alignment to the two parent fragments and uses the aligned ranges. The loop criterion applies to the projected fragments before alignment. The broader screen checks ungapped windows only on junction-supported transcripts. For either screen two distinct 12-base words per arm must span at least 35 bases in parent and copy. Both arms use the same predicted offset from a strict junction. The search takes the best arm count across supported models. It does not require full arm coverage, globally unique anchors, a full collinear alignment or a free-energy prediction. The cases in which every supported model retains two Alu arms are counted separately. Convergent screens on the same strings are correlated.

## Local reproduction

Use a private working copy of the [Plugin](plugin/package.json) with @liatir/api 2.0.1 and @liatir/cli 2.0.1. Run `lia build` there. The recorded build used pre-existing compiled packages on Windows and Node 22.14.0. Compare sources, [manifest](../../validation/304-structure/plugin-manifest.json) and payload with the [environment](../../validation/304-structure/environment.json). Archive timestamps and build paths can affect bundle identity. Keep the unsigned bundle in ignored local storage. Use a separate Linux Liatir 1.2.0 profile. The desktop engine needs a working display. Assign the bundle path to `bundle`, an absolute working copy of the graph to `graph` and an absolute private working directory to `work`. Start in this directory.

```bash
node fixture.mjs "$work/fixtures"
liatir plugins import "$bundle" --json
# Bind the graph step to the installed Plugin ID in this profile.
# Use the editor or update only the plugin UUID in the working graph.
function prepareStructure {
  liatir pipelines import "$graph" --workspace "$1" --json
  liatir help "304 Structure" --workspace "$1" --json
}
function runStructure {
  local workspace="$1" mode="$2" src="$3" table="$4" key
  local args=(--input mode="$mode" --input annotations="$table")
  for key in models transcripts repeats sizes forward reverse blocks groups; do
    args+=(--input "$key=$src/$key.bin")
  done
  liatir run "304 Structure" --workspace "$workspace" --json "${args[@]}"
}
prepareStructure "304 Structure Controls"
runStructure "304 Structure Controls" fixture "$work/fixtures" "$work/fixtures/annotations.bin"
runStructure "304 Structure Controls" fixture "$work/fixtures" "$work/fixtures/invalid.bin"
runStructure "304 Structure Controls" vienna "$work/fixtures" "$work/fixtures/annotations.bin"
```

Check the [artificial report](../../validation/304-structure/positive.json) and two expected failures in [runs](../../validation/304-structure/runs.json). Stop on any count difference, missing failure, unexpected output or marker leak. [Artificial data](fixture.mjs) include a reverse orientation, single exon, retained introns, short-only match, competing gene, pseudogene, partial copy, mapped duplication and reference event.

Place the unchanged [eight references](../../validation/304-structure/references.csv) at `$work/inputs/KEY.bin` using the key column. Set `table` to the existing compressed Vienna file from the [pilot](../../pilot/304/README.md). Never open previews. Use the pinned versions only. A changed HGNC snapshot requires recovering the recorded bytes before replay. Do not silently substitute newer reference data.

```bash
for workspace in "304 Structure Survey" "304 Structure Replay"; do
  prepareStructure "$workspace"
  runStructure "$workspace" vienna "$work/inputs" "$table"
done
```

Expect structure.json and measurement.json for each successful run. Compare the count files byte for byte and check workspace, pipeline, step, job and result links. Resource measurements may differ. The successful production runs used four logical CPUs on local WSL2. No core modification or system installation was needed.
