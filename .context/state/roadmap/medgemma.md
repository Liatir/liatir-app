# MedGemma research roadmap

The owner added this to the roadmap on 2026-12-09 for after the current CellGemma work. No implementation or release date has been assigned.

Start with **MedGemma 2 E4B** as an installable AI Model and **Extract Lab Report Values** as an AI Tool. The first input is an example lab-report PDF with selectable text. Export a reviewable table with test name, value, unit, source page and the supporting passage. Keep missing fields empty. A reviewer can compare each row with the original before passing it to a pipeline.

Evaluate the official compact build first. Check that the isolated Runtime Box can run it offline and measure its memory use on the intended machines. Use public or synthetic example reports with known answers. Measure exact extraction, preservation of units and correct source-page attribution. The initial evaluation is document extraction for research workflows. Google requires separate adaptation and validation for clinical use. [MedGemma documentation](https://developers.google.com/health-ai-developer-foundations/medgemma) · [MedGemma 2 model card](https://developers.google.com/health-ai-developer-foundations/medgemma/model-card)

The next active model task is [CellGemma validation](./cellgemma/PLAN.md).
