---
status: draft
contributors:
  - name: Aldino Rizaldy
    role: Researcher (HZDR, Germany)
---

## Opening

Forest monitoring with AI depends on labelled examples, such as hand-segmented trees and species tags, which are slow and costly to make and unevenly spread across the world. Unlabelled LiDAR, by contrast, is abundant. This chapter follows one approach through the lifecycle: pretraining models on unlabelled forest point clouds so they can be fine-tuned with very few labels, in less time and with less energy, and it shows where responsible-AI questions come up along the way.

## Why it matters in this domain

- **Decisions with real stakes.** Forest maps inform carbon accounting, deforestation regulation and conservation, so errors can shift money and land-use decisions.
- **Labels are the bottleneck.** Delineating single trees in 3D point clouds takes experts hours per plot, while unlabelled LiDAR is collected at national scale.
- **Labels are unevenly spread.** Most labelled benchmarks come from European and temperate forests, so the forests most at risk are often the ones models know least.
- **Sensors and forests vary.** Point density and forest structure change a lot between sites, so a model that works on one site can fail quietly on the next.

## Walk through the lifecycle

- **Plan & Design:** Decide who uses the output (forester, carbon verifier, ecologist), what error they can tolerate and which forests the model must work in.
- **Collect & Process Data:** Document the unlabelled pretraining data (region, forest type, sensor, density, licence) as carefully as labelled data, because it shapes what the model learns.
- **Build & Use Model:** Pretrain an encoder on unlabelled point clouds with self-supervised learning, then fine-tune it on a small labelled set for each task.
- **Verify & Validate:** Test on sites and sensors the model was not tuned on, and report results per site rather than only averages.
- **Deploy & Use:** Release pretrained weights with documentation so others can fine-tune for their own forest with only a few labelled trees.
- **Operate & Monitor:** Re-validate as forests and sensors change, and use cheap few-label fine-tuning to adapt to new regions.
- **People & Planet:** Measure and report the energy and carbon cost of both pretraining and fine-tuning.

## Principles most at stake

- **Sustainability:** Pretrained models can cut fine-tuning energy and emissions, but the pretraining cost should be reported too.
- **Fairness:** Labels and evaluation skew toward European forests, so report results per region, forest type and sensor.
- **Uncertainty & robustness:** Shifts in point density and domain cause silent failures, so report per-site results and variation across runs.

## Cases

Rizaldy et al. pretrain a model with contrastive self-supervised learning on unlabelled drone and airborne LiDAR, then fine-tune it for tree instance segmentation, semantic segmentation and species classification. Self-supervised pretraining with domain adaptation improves instance segmentation AP50 by 16.98%, and segmentation still works with about 0.01% of points labelled (around 4 to 5 points per tree), where training from scratch fails. Hierarchical transfer improves species classification by 6.07% mean Jaccard, and starting from a pretrained model cuts energy and CO₂ by about 21%. The authors note that instance segmentation still needs domain adaptation, that the method merges neighbouring trees in dense stands, and that energy figures depend on hardware and the local grid.

## References

Rizaldy, A., Fassnacht, F. E., Afifi, A. J., Jiang, H., Gloaguen, R., & Ghamisi, P. (2026). Label-efficient 3D forest mapping: Self-supervised and transfer learning for instance segmentation, semantic segmentation, and species classification. *Remote Sensing of Environment.* https://doi.org/10.1016/j.rse.2026.115564
