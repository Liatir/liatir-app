# 304 · possible physical controls and source requirements

22 December 2026 UTC · [Assessment](../../report/304-sources.md) · [Evidence and queries](../../validation/304-sources/README.md)

[Control leads](controls.csv) records eleven studies by publication identifier and the role each could play. Use published positive examples for development only. No row is an independently qualified truth label. Individual donors and carriers were not linked. [CICP12 locations](cic-locations.csv) compares six descriptions of one research lead. Keep their distinct coordinate conventions. A shared gene name or overlapping annotation cannot prove that two calls describe the same insertion.

## Minimum source fields

For a future comparison of the two published analyses, first seek an existing public non-sequence supplement with the fields below. No message or file request has been sent.

| Required information | Why it matters |
| --- | --- |
| Source version, stable event identifier, genome release, chromosome accession, both insertion boundaries, coordinate convention and strand | Resolve exact physical identity and ambiguous mappings. |
| Evidence on each flank, assembly quality, candidate duplicated block and group of events sharing one inferred origin | Separate independent RNA insertions from secondary copying of DNA. |
| All plausible parent and transcript IDs with versions, confidence and reasons for abstaining | Retain uncertainty when multiple parents explain the sequence. |
| Arm coordinates, evidence for pairing, alternative transcripts and retained-arm class | Separate biological definitions from missing coverage. |
| Inclusion and exclusion reasons per stage, eligible site masks and weighting rule | Determine which locations can contribute to each estimate. |
| Integer numerator and denominator for each direction by event and control region | Reconstruct the rate only after the eligibility rules and validation design are fixed. Keep these outcome columns sealed during matching. |

**Proposed first comparison if authorized.** Start with the SKA3 example across the published family, DDX10 insertion and phased-assembly reports. Require both boundaries and comparable flanking context. Use the SMAD4 example to challenge repeated counting, then test whether the same logic abstains on ambiguous CIC-family and legacy duplicated-block examples. A changed or unmappable flank is an unresolved case. Cases chosen after reading these reports cannot serve as unseen controls. Obtain independent labels and define error limits before scaling.

No processed-gene count can be inferred from a generic mobile element table. All future case-level joins, controls and biological analyses belong inside Liatir. A successful reconstruction of a different reference population would address a different claim.
