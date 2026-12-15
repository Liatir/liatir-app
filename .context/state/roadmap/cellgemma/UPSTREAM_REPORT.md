# CellGemma BF16 reaches the generation limit on the bundled Tahoe example

Draft for the Google CellGemma model discussion. The following observations came from CUDA runs of the pinned official Transformers reference and paired runs of the Liatir candidate.

Optional since 2026-12-11. It does not block anything: the card's own code reconstructs from output that reaches the limit, and Liatir now does the same ([decision](../../../decisions/cellgemma-token-limit-follows-reference.md)). If it is sent, ask only how often the published evaluation reached the limit. Get the owner's authorization before posting.

## Observed behavior

On the first bundled Tahoe A549 control (`95_006_105-lib_1873`) with the card's Panobinostat example, the official model reached the 8,192 new-token limit without an end marker for two fixed random seeds. The Liatir runs used the same inputs and reproduced the official input and output token IDs and decoded response for both cases. Both cases were incomplete. The observed behavior concerns these cases and environment.

| CUDA driver | Seed passed to `torch.manual_seed` | New tokens | Final token ID | Stop reason |
|---|---:|---:|---:|---|
| 595.112.07 | 3489679319 | 8,192 | 278645 | Length |
| 595.112.13 | 2444407282 | 8,192 | 278643 | Length |

## Reproduce with the Google reference

1. Use `google/cellgemma-e4b` revision `6212145e0131d3744171739ea5232afc6aaa7c76`. Load the tokenizer, official BF16 weights and the first Tahoe control from that revision. We used Linux x86_64, an NVIDIA RTX 4090, PyTorch 2.8.0 built for CUDA 12.9 and Transformers 5.20.0. [Pinned model card and reference](https://huggingface.co/google/cellgemma-e4b/blob/6212145e0131d3744171739ea5232afc6aaa7c76/README.md)
2. Use the card's exact Tahoe example with control index zero and the shipped Tahoe global reference. Set one of the recorded Torch seeds immediately before the card's `generate` call. Retain the card's temperature `0.7`, sampling, maximum of `8192` new tokens and stop IDs `1` and `106`. The released generation config supplies top-k `64` and top-p `0.95`.
3. Capture the output IDs before decoding. Remove the prompt prefix and record the length and final ID. On both runs the length was `8192` and the final ID was outside the two stop IDs.

The prompts matched between the reference and the candidate on each host. The serialized prompts differed between these two hosts in the Source list because equal expression values appeared in different gene orders. The prompt SHA-256 was `5cb1de4c2b35f8cabef09cd5ca4ad1a730c981d4c3f9739ad567a3e8e3a79b97` with driver `595.112.07` and `ef2f120640350f3cf5e92111f697235480bcfcd52e16ff5b51b694c017afba75` with driver `595.112.13`. These hashes identify the two recorded inputs.

How did the published evaluation handle generations that reach the token limit without an end marker? Is there a reference rule for deciding whether such a sequence is eligible for expression reconstruction?
