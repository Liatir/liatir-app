# Cellular Perturbation Prediction

Open the CellGemma E4B model in **AI Models**, or select **Cellular Perturbation Prediction** when building a pipeline in the candidate app.

1. Select the reference dataset. The candidate offers Tahoe A549 and Replogle K562.
2. Select official example controls or prepared AnnData. AnnData is an HDF5 file ending in `.h5ad` that stores a gene-expression matrix and its labels. To use the official example condition, leave the study record empty.
3. For imported controls, select the prepared AnnData file and the matching published study record. The study record specifies the control population and intervention. CellGemma checks the selected genes, cell context and expression scale against the reference.
4. Choose **Ranked gene changes** for an ordered list of deviations from the expected response, or **Predicted expression** for numerical estimates using the reference dataset's decoder.

The ranking shows genes predicted higher or lower than the **expected response**. **Change from control** in the numerical table compares predicted expression to the original control. Those two comparisons may differ for the same gene. The numerical table uses `log1p`, the natural logarithm of one plus the normalized expression. These are research estimates. Compare them with experimental measurements before drawing conclusions. [Google model card](https://gemma.ai/models/cellgemma/model-card/)

CellGemma lists genes from the largest predicted change to the smallest, and stops after 8,192 tokens, about 4,000 genes. For an intervention that changes many genes, it can reach that limit before finishing its list. As in Google's reference code, the genes it listed are still used, and genes it did not reach keep the expected response. The result then says so under **Generation notes**.

The result includes a ranked table, a summary with provenance and, in expression mode, a table covering every reference gene. Numerical mode also shows a comparison of the control, expected response and predicted expression for the first control. Use Jobs to follow or cancel an active prediction. Use Results to reopen the run or export the full tables. In a saved pipeline, connect the **Predicted expression** output only when the node is configured for that mode.

## Published study record

The study record is a local JSON file with `schemaVersion` set to 1. Its `referenceProfileId` is `tahoe-a549@1` or `replogle-k562@1`. Its `source` has the published `accession`, `revision`, and `conditionTableSha256`. SHA-256 is a checksum that identifies the exact file bytes.

For prepared AnnData, the source is `tahoebio/Tahoe-100M` at revision `349e2a55f5538a3e73b32a06c6bdd8e9e87011e8` or `10.25452/figshare.plus.20029387.v1` at revision `1`. Add the following values in `control`.

| Field | Value |
|---|---|
| `sha256` | Checksum of the imported AnnData file |
| `taxonId`, `assay`, `featureNamespace` | `9606`, `single-cell-rna`, `gene-symbol` |
| `cellContext`, `targetDepth` | `A549`, 1543 for Tahoe or `K562`, 12142 for Replogle |
| `matrix`, `featureIdColumn` | `X`, `raw.X` or `layers/<layer>` and the gene symbol column or `index` |
| `preparation` | `profile-log1p` for controls prepared on the reference scale |
| `contextColumn`, `selector` | Cell-context column and an object mapping control annotation columns to their exact values |

For a bundled control paired with a custom published condition, use `sampleId` and the bundled control file checksum `3b8508d709bff931693c7b917a8bee043f42a37cd3e4fe1d0d99ded6516dd935` in `control`.

The `condition` has the published row `id`. Tahoe uses `kind: "drug"` with `name`, `smiles` (the published chemical structure), numeric `dose` and `unit` (`nM`, `uM` or `mM`). Replogle uses `kind: "knockdown"` and the `gene` symbol. Raw-count preparation is pending scientific validation. [Tahoe data](https://huggingface.co/datasets/tahoebio/Tahoe-100M) · [K562 data](https://doi.org/10.25452/figshare.plus.20029387.v1)
