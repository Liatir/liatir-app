# CellGemma E4B

CellGemma estimates how human cells respond in published research studies. It uses gene activity before the intervention and a reference response from the same dataset. The model predicts which genes will change more or less than the reference expects.

## Candidate availability

CellGemma is under validation. The candidate uses one signed Runtime Box, a package containing the model and the software that runs it. It runs locally on Linux x86_64 or from the Windows desktop through WSL2. WSL2 is the Linux environment built into Windows. CUDA must see a compatible NVIDIA graphics card inside that environment.

The official weights use BF16, Google's 16-bit number format. They occupy about 15.46 GB before the model produces any output. Google estimates about 18 GB of graphics memory for inference. Actual use depends on the computer and the size of the prediction. The candidate checks the available memory and native BF16 support before loading. [Google inference guide](https://gemma.ai/models/cellgemma/inference/)

After installation the model reads the packaged files locally. The candidate profiles are **Tahoe A549** and **Replogle K562**. The first is a published small-molecule study. The second is a published study of reduced gene activity in K562 cells.

Use the [Cellular Perturbation Prediction](../tools/cellular-perturbation-prediction.md) tool to select controls and read the results. [Official model card](https://gemma.ai/models/cellgemma/model-card/)
