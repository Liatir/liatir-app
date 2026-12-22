# 304 · selection development evidence

22 December 2026 UTC · [Findings](../../report/304-development.md) · [Source checks](sources.md) · [Local replay instructions](../../benchmark/304-development/README.md) · [Checklist](../../../../.context/history/claude-304-2026-12-22/claude-304-development.md).

## Provenance and checks

The [design](lock.md) was fixed before generation with LF-normalized SHA-256 `10687d8e07fa63ac664cab1665a34c3f20ae7e8729f8fc1df88639b3177c9c12`. This is a local record without an external timestamp. [Environment](environment.json) lists build, release and source hashes, including inherited dependencies. The [manifest](plugin-manifest.json) and graph refer to a separate local Plugin. All inputs were pinned artificial files. The prior fixture's entire [expected report](../304-structure/positive.json) had to reproduce before generation. The [source checks](sources.md) concern public text, graphics, literature and metadata only.

[Run records](runs.json) preserve UTC times, command durations, job labels, parent and child identities, workspaces, result labels, exit codes, resource measurements and count digests. The saved CLI result, pipeline metadata, child and parent statuses agreed. The installed catalog, bundle digest, all five child entity IDs, pipeline IDs and workspace analysis indexes were reconciled with the exported results. Each successful counts file came from its recorded child step. Job labels alone are not unique.

| Mode | Observed | Wall seconds | Plugin milliseconds | Peak Plugin KiB |
| --- | --- | ---: | ---: | ---: |
| [Smoke](smoke.json) | 2 families, 528 presentations | 38.44 | 6,703 | 163,936 |
| Invalid parent index | Rejected, no result files | 1.10 | — | — |
| Malformed allele | Rejected, no result files | 1.10 | — | — |
| [Full](panel.json) | 12 families, 3,168 presentations | 67.59 | 36,592 | 164,140 |
| [Full replay](replay.json) | Identical aggregate export | 65.10 | 34,029 | 169,588 |

The full exports have SHA-256 `cf0213d9742b6591fd27a8f76ed202f86130d6ed1f7be2ea8f8165869add7d47`. Both faults returned exit 1 and only the expected panel rejection. The successful cases had empty parent and step logs and empty command error streams. Searches for the artificial test markers and 35 consecutive uppercase nucleotide letters in command logs and the private saved application store returned no matches after the controls and each full run. This is a limited leak check. Exact reproducibility in two workspaces under one profile does not test external validity.

Four logical CPUs, zero external compute charges and no biological transfer. Profile size was about 2.8 GiB after execution versus about 1.5 GiB at the preceding phase's last measurement. The bundled native-tools directory accounts for almost all of the final size. The private application store measured 3.3 MiB and the development working directory 2.8 MiB. Final sizes cannot establish peak incremental disk use. The Plugin enforces its own 8 GiB check. Peak memory of the entire application was unmeasured.

## Reading the aggregate exports

- `publicConstraints` contains the reported inputs, rounding envelopes, implied weights, mixture ceilings and hypothetical nesting calculations. The same arithmetic ran inside every successful Liatir invocation. No human outcome access.
- `orientationPairs` counts presentations after checking and collapsing orientations. `countChecks` includes both orientations of study cases only, giving 2,976 in each full run. `callDigest` fingerprints normalized calls in presentation order.
- `matrix` gives 2 directions × 3 loads × 5 offsets × 3 full-copy variants. Each entry reuses the matched partial group. Read `truth` across the full cell, `retained` as known truth among selected rows and `measured` as the observed estimate after selection. Each reports integer opportunities and changes, equal-copy averages and pooled contrasts. Empty selections yield null. `effects` separates selection and scoring. `nulls` recombines existing modeled cases. Never sum their counts as new observations.
- `controls` records outcomes for the eight challenges, including the two failed groups. A successful command means that the diagnostic executed and its internal checks passed. Both detection methods failed the difficult origin and parent challenges. No detector changes or reruns to improve performance.

Run `python -X utf8 showcases/claude-conjectures/validation/304-development/check.py` from the research root without Python optimization. This [offline check](check.py) verifies the recorded digests, matrix coverage, control counts, directional symmetry, missing values, headline numbers and source ledgers without running a detector or reading study inputs. Check the [prior engineering](../304-engineering/check.py) and [structural](../304-structure/check.py) evidence as well. In-memory changes to the Plugin ID, replay bytes and public ceiling were each rejected. No stored evidence was changed by those tests.
