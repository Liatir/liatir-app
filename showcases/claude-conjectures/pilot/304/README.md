# Replaying the 304 inventory in Liatir

21 December 2026 UTC · [Findings](../../report/304-pilot.md) · [Measured environment](../../validation/304-pilot/environment.json) · [Execution evidence](../../validation/304-pilot/README.md). Local workflow. The only step that reads the annotation table or its index is a Liatir Plugin. The other scripts generate invented input, download unmodified files or check exported aggregate evidence.

## Package and pipeline

- [Entry point](plugin/src/index.js) declares two binary file inputs, one mode and two JSON file outputs using @liatir/api. [Reader](plugin/src/inventory.js) enforces the published sizes and MD5 values for real data before decompression. No logs, network calls or child commands in the Plugin. No standalone scientific runner. [Metadata](plugin/package.json) pins version 1.0.1. The source is reviewable and the local bundle is unsigned.
- [Pipeline](pipeline.json) is the exact one-step import graph used in the three workspaces. The app assigns a Plugin ID at import. On another installation select the newly imported Plugin in the editor or replace just the UUID after `plugin:` with the ID from that profile's Plugins catalog in a working copy. Verify the name and version. Do not edit the profile catalog. Pipeline ID, workspace ID and run IDs are assigned separately by Liatir.
- Tested with Linux Liatir 1.2.0 and Node 22.14.0. Build from a working copy of the Plugin directory using @liatir/cli 2.0.1 and @liatir/api 2.0.1 with `lia build`. This study used a copy of the existing compiled API package and an existing compiled CLI on Windows. The same unsigned .lia bundle was imported into a private Linux app profile. SHA-256 values for the payload and build inputs are in the environment record. ZIP metadata and build paths can change artifact digests. Check source, schema and payload before trusting a rebuild. No production profile is required.

## Rehearsal

Use a dedicated local Liatir profile with a working display. The CLI runs the desktop engine with a hidden window. Keep raw inputs in a private local directory outside version control. The following example assumes the current directory is this package, `liatir` points to the installed Linux application, and the shell variables `bundle`, `graph` and `work` point to an absolute .lia path, the bound pipeline JSON and a private working directory.

```sh
mkdir -p "$work/fixtures"
node fixture.mjs "$work/fixtures"
liatir plugins import "$bundle" --json
# Resolve the local Plugin ID in the working graph before importing.
liatir pipelines import "$graph" --workspace "304 Masking" --json
liatir help "304 Eligibility" --workspace "304 Masking" --json
liatir run "304 Eligibility" --workspace "304 Masking" --json \
  --input mode=fixture --input "annotations=$work/fixtures/fixture.bin" \
  --input "index=$work/fixtures/testindex.bin"
```

[Fixture generator](fixture.mjs) creates artificial text and minimal compressed index metadata. This fixture is for sequential parser and masking tests only. Repeat with malformed.bin in fixture mode and with fixture.bin in vienna mode. Both must fail with status 1 and no output files. Confirm the valid case returns eight total records, seven classified at six distinct positions, three parent labels, one unavailable hit count and one distinct position after the strict filter. No PRIVATE_TEST, SYNTHETIC or GROUP_TEST markers may appear in logs, exported files or persisted result metadata. Stop on any unexpected output.

## Real inputs and replay

Retrieve only the two exact [transport URLs](../../validation/304-pilot/transfer.csv) as opaque annotations.bin and index.bin. Retain the compressed bytes unchanged. The generic extension avoids the variant viewer. Do not open the inputs in previews. Limit access to the profile because the app records paths by reference. Run the same pipeline in two clean workspaces.

```sh
for workspace in "304 Inventory" "304 Replay"; do
  liatir pipelines import "$graph" --workspace "$workspace" --json
  liatir help "304 Eligibility" --workspace "$workspace" --json
  liatir run "304 Eligibility" --workspace "$workspace" --json \
    --input mode=vienna --input "annotations=$work/inputs/annotations.bin" \
    --input "index=$work/inputs/index.bin"
done
```

Each successful run must return masked-counts.json and measurement.json. The two count files must agree byte for byte. Timings and memory vary. Verify the index counts and build flags in each report before interpretation. This workflow does not approve any additional download, analysis, remote service or expenditure.
