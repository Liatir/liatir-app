# 60 · the same few nuclei, and the same places in other species

**Plan of 26 December 2026** · [Living report](claude-conjectures.md) · [Decisions](../../decisions/conjecture-evidence.md) · [Plan of the two tests before](../../history/claude-60-next-tests.md)

## Progress

Update this table, commit and push after each finished step. Mark a step done only with proof: a commit, a file or a check. For test 9 write the state, never the numbers or the direction, until the owner has seen the result.

| Step | State | Date | Proof | Spent |
| --- | --- | --- | --- | ---: |
| Plan written | Done | 26 December 2026 | This document | $0 |
| Test 8, nuclei: Plugin, artificial data, trial without the segments | Done. About 19 meetings are expected if all segments share their nuclei, 1.4 by chance | 26 December 2026 | [Checks](../../../showcases/claude-conjectures/pilot/60/nuclei/README.md#checks-before-the-data) and [trial](../../../showcases/claude-conjectures/pilot/60/nuclei/README.md#trial-without-the-segments) | |
| Test 8: rules published | Done, before the segments were looked up in the library | 26 December 2026 | [Rules](../../../showcases/claude-conjectures/pilot/60/nuclei/README.md#rules), in the commit that adds them. Bundle SHA-256 `8b860ac5…bfbfe` | |
| Test 8: run, separate recount, published | Done. Unresolved by the rules: 9.5 meetings predicted where 10 were required. 15 found against 0.7 by chance | 26 December 2026 | [Result](../../../showcases/claude-conjectures/pilot/60/nuclei/README.md#result) and [log](../../../showcases/claude-conjectures/pilot/60/nuclei/results/run.txt), in the commit that adds them. The full records are in `E:/liatir-60/nuclei/records` with checked hashes | |
| Test 9, species: Plugin, artificial data, how related the genomes are | Done | 26 December 2026 | [Three artificial pairs called right in Liatir, the same counts from separate code](../../../showcases/claude-conjectures/pilot/60/species/README.md#checks-before-the-data) | |
| Test 9: rules published | Done | 26 December 2026 | [Rules](../../../showcases/claude-conjectures/pilot/60/species/README.md#rules), in the commit that adds them | |
| Test 9: run, separate recount, shown to the owner, published | Done. Positive. The owner agreed on 30 December | 30 December 2026 | [Result](../../../showcases/claude-conjectures/pilot/60/species/README.md#result) and [log](../../../showcases/claude-conjectures/pilot/60/species/results/run.txt), in the commit that adds them. The full records stay in `E:/liatir-60/private/species` with checked hashes | |
| Servers and temporary key deleted | Done. Only the seven stopped CellGemma Pods and no network disk are left | 26 December 2026 | Fresh lists from RunPod | $1.60 for tests 8 and 9 together |
| Draft of the scientific article, for the owner to read | Done. Given to the owner on 26 December | 26 December 2026 | `E:/liatir-60/private/article/draft.pdf`, not public | |
| Draft updated at the owner's request | Done. Small RNA test, identical shared segments, 2.2% instead of 2.5%, what the public egg data can and cannot tell, and the three trials that stopped at their controls | 30 December 2026 | Same file. The version of 26 December is kept beside it as `draft-2026-12-26.pdf` | $0 |
| Email to the authors of the 2013 study, asking which files came from eggs | Sent by the owner personally. No reply yet | 31 December 2026 | The owner said so in chat. The text prepared for it is `E:/liatir-60/private/email-2013-eggs.txt`, not public | $0 |
| Two earlier reports added to the draft at the owner's request | Done. The free segments that Anthropic reports, with its doubts, and the [2003 measurement](https://doi.org/10.1046/j.1095-8312.2003.00180.x) that found no significant loss of DNA from body cells. Only the abstract of the 2003 study was read. Neither report was repeated | 31 December 2026 | `E:/liatir-60/private/article/draft.pdf`, not public. The version of 30 December is kept beside it as `draft-2026-12-30.pdf` | $0 |

- **Servers on now:** none. `liatir-60-hic` (`qsbm2ykwu1nl7r`, 16 processors, $0.736 an hour, from 14:23 UTC) and `liatir-60-parts` (`1obdaoob5zf9wc`, 4 processors, $0.184 an hour, for the side numbers of test 8) are deleted.
- **Balance before the first server:** $26.84.
- **Next action:** wait for the reply to the email. Meanwhile the owner reads the updated draft, which still lacks the author names, and decides about the article. If the authors of the 2013 study say which files came from eggs, decide about that comparison first, because the draft names it as the main open question. The genomes, the letters of the segments and the places in the other genome stay private.

## Start here

1. Work in `C:\Users\loren\Documents\GitHub\liatir-conjectures`, branch `research/claude-conjectures`. Publish with `git push origin HEAD:main`. Leave the `liatir-stack` and `liatir-60` checkouts alone, and the seven stopped CellGemma Pods.
2. Read *Resume here* in the living report, then this plan.
3. Answer the owner in short, plain Italian.

**Approved by the owner on 26 December**

- **Both tests, with no ceiling on spending.** All of the RunPod credit may be used, and they will add more if it is needed. Say the hourly price in chat before creating a server.
- **Everything runs in Liatir and can be repeated there.** What Liatir cannot do yet becomes a Plugin, or goes through an API Connector or MCP. That includes side numbers and figures, which earlier tests made with loose scripts.
- **All computing runs on RunPod, even small jobs.** Only editing, commits and repository checks run on the owner's computer.
- **Results that use the Sanger animals (test 9) stay off `main` until the owner has seen them.** Test 8 uses public data and can be published as before.
- **Do not contact researchers.** Rules are public before the data that decide are opened, and do not change afterwards. A negative or unresolved result is reported as plainly as a positive one.

## Test 8 · do the segments sit in the same few nuclei?

**Why it matters.** About 5–7% of the molecules carry a segment. If some cells keep the whole genome and the others remove the segments, all segments sit in the same few nuclei. If each segment comes and goes alone, they do not. No test so far separates these two.

**Data.** One public Hi-C library of the founding clone (SRR13348925, 55,464,776 pairs of 68 letters). Each pair joins two stretches of DNA that lay together in one nucleus.

**Idea.** Take contacts between two places on **different chromosomes**. If one end falls in a segment, how often does the other end fall in a segment too?

- Independent segments: as often as at any other contact of the same two places.
- Segments in the same 5% of nuclei: about 20 times more often.
- Ordinary inherited insertions are in every nucleus, so they must show no excess. They check the method.

**The weak point is the small number of contacts.** The 543 known places add up to about 34,000 letters in 200 million. By a rough estimate that gives about 5 segment-to-segment contacts if all sit together and fewer than 1 if not. Two things raise it, and both must be settled before the segments are read in this library:

1. **A wider list of segments.** The count grows with the square of their length. Earlier tests needed two readable junctions and markers beside each segment. This one only needs words that no other place has.
2. **The whole genome as partner**, not only the surroundings of the known places.

**Order of work.** Write the Plugin and check it on artificial nuclei with known answers. Then a trial that leaves the segments out of the word list, so that it cannot see them. It measures how many contacts there are and whether ordinary insertions behave. Fix the rules from that and publish them. Only then read the segments.

## Test 9 · removed, or inserted?

**Why it matters.** Both forms on one chromosome copy could also mean that segments are inserted again and again. A segment as old as the split between two species cannot be a recent insertion. If it is rare in each of them, most copies must lose it again in every generation.

**Data.** The genomes and site lists of test 6, in `E:/liatir-60/private/single-animals`: *Adineta* NORD6, AUS7 and *A. vaga*, *Macrotrachela* LONGA1 and AUS9. They use Sanger data.

**Idea.** Find the same place in two species by the letters beside it. Ask whether both species have a rare segment there, and whether the two segments resemble each other. Compare with ordinary insertions, and with chance.

**Before the rules:** how related the genomes are, from the letters beside the places only. If two species are too distant to compare such places at all, the test cannot decide, and the page says so before the run.

**Also:** do the ends of the segments in the wild animals look like those of *A. vaga*? The pattern is learned in *A. vaga* and tested in the others.

**The 11 wild clones L1 to L11 cannot serve here.** Only 12–15% of their short reads match our reference.
