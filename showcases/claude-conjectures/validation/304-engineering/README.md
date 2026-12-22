# 304 · artificial diagnostic evidence

21 December 2026 UTC · [Findings](../../report/304-engineering.md) · [Prospective rules](lock.md) · [Source and reproduction](../../benchmark/304/README.md) · [Checklist](../../../../.context/history/claude-304-2026-12-22/claude-304-engineering.md)

## Provenance

[Environment](environment.json) records the release, signing identity from the previous package verification, app digest, build entry points, graph, source hashes and Plugin payload. [Manifest](plugin-manifest.json) records the two output labels and ten inputs. The build reuses the [earlier artificial fixture](../../structure/304/fixture.mjs), [frozen source hashes](../304-structure/environment.json) and [expected counts and input digests](../304-structure/positive.json). The only new cases were generated inside Liatir. No human sequences, accessions, substitution results, downloads or external compute entered this experiment. No core or integration change.

The [rules](lock.md) were written before the first generated test. Their LF-normalized SHA-256 is `35ed577828f25dc6774fbcb107256972f4bcd7b294fc8d40cf4e157a05f08e37`. This is a local record with no independent registration or attested timestamp. All five runs used version 1.0.0 of 304 Artificial diagnostic. No rule was changed after reviewing outcomes.

## Run evidence

[Saved associations and measurements](runs.json) include UTC start time, pipeline, workspace, job, parent result, child step, output labels and command status. Job labels can repeat between runs. Identify them through the workspace and run. The two full workspaces used the same private Liatir profile and environment.

| Case | Expected and observed | Wall seconds | Plugin milliseconds | Peak Plugin KiB |
| --- | --- | ---: | ---: | ---: |
| [Smoke](smoke.json) | 6 templates, 96 presentations, 48 pairs | 32.83 | 1,734 | 164,004 |
| Broken key | Rejected, no result files | 1.00 | — | — |
| Malformed allele | Rejected, no result files | 1.10 | — | — |
| [Panel](panel.json) | 48 templates, 768 presentations, 384 pairs | 44.14 | 12,994 | 163,648 |
| [Replay](replay.json) | Same counts in another workspace | 44.05 | 12,950 | 163,804 |

Both full exports have SHA-256 `4f22d7057cf0d52a0201b366b068f31f92211393c327fdc5f83fc1842f26b47f`. The two deliberate faults replace the answer's parent index with 5 or the first event's alternate field with an invalid marker. Each stopped during the artificial panel stage, reporting only `[liatir] Artificial panel rejected`. This checks rejection by the combined harness. It does not isolate a particular validator. No successful parent or child log entries and no successful command error output. A scan of command logs and the private saved application store found no test markers or runs of 35 uppercase nucleotide letters. This limited check cannot guarantee absence of every possible representation.

For each result, the CLI status agreed with saved metadata, parent and child status. The step's root and parent matched the result and the result appeared in the workspace analysis index. Each successful count file belonged to its recorded step. During export the import summary supplied only a name. The first metadata draft contained an undefined Plugin ID. The installed catalog entry, local bundle digest, pipeline step ID and all five saved child identities were reconciled before correcting the metadata. No rerun or aggregate edits were needed. The checker rejected an undefined ID and differing replay bytes in separate in-memory tests.

Four logical CPUs were available to each run. External compute cost was €0. Elapsed time covers the command and differs from the app's internal duration. The private working directory occupied 992 KiB after execution. The reused private Linux profile occupied about 1.5 GiB including earlier work. These are final sizes, not peak storage observations. The Plugin checks its own peak resident memory against 8 GiB. Whole-application peak memory was not measured or independently capped. Full command time was below the 210-second timeout. The time envelope concerns execution, excluding development and review.

## Reading the exports

- `templates` at the root counts distinct base templates. Below `overall` it counts template-condition pairs after collapsing orientation. The condition tables contain counts for the six classes and the two paired classes combined.
- `rawExact` precedes attribution. `assigned` precedes the junction and arm gates. `correct` includes correct exclusions and abstentions. Report assigned positives and negative classes separately. `strictWithMappedArms` changes the arm check alone.
- `lost` and `gained` compare correctness against the same unchanged templates. `stress` uses that condition alone. `mixture` adds the same templates in their unchanged state. Truth, subset, measured, selection and scoring are expressed in percentage points. Opportunity totals describe selected rows. The primary metric weights copies equally.
- `callDigest` fingerprints normalized calls in generated order. `assignedCountChecks` includes both orientations and checks exact integer counts against the constructed truth before downstream filtering. `frozenControl` requires deep equality with the complete earlier artificial output.

Run `python -X utf8 showcases/claude-conjectures/validation/304-engineering/check.py` from the repository root without Python optimization. The [offline checker](check.py) reads exported records, source files and previous control metadata only. It never runs the generator or detector. Run the [previous checker](../304-structure/check.py) as well to verify the frozen dependencies. Source hashes normalize line endings to LF. The count files are also compared directly. This checks the recorded evidence independently of a live application profile. It offers no independent replication of the biology.
