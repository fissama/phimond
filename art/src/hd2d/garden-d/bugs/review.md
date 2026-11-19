# Bugs atlas — review

Visual review: opened `bugs-review-4x-dark.png` on (30,30,35). All six silhouettes remain distinct and readable: leafhopper, ladybug, snail, moth, firefly, golden cicada. Feet sit close to a common baseline. Idle/crawl read at native 64px; caught frames communicate water wash-away. Residual magenta edge count after the shared G2 defringe pass is recorded in `qa.json`; isolated fringe pixels remain visible at 4× around several outlines and should receive human review rather than being hidden in code.

| Species | Attempts | Idle min IoU | Crawl min IoU | Pivot max error |
|---|---:|---:|---:|---:|
| bug-sau-xanh | 3 | 0.9323 | 0.9301 | 1.065px |
| bug-bo-rua | 2 | 0.9537 | 0.8622 | 0.597px |
| bug-oc-sen | 3 | 0.9394 | 0.9186 | 1.000px |
| bug-buom-dem | 1 | 0.8786 | 0.9088 | 0.667px |
| bug-dom-dom | 1 | 0.9621 | 0.9841 | 0.796px |
| bug-ve-linh | 4 | 0.8989 | 0.9747 | 0.460px |

Overall: dimensions [256, 1152]; 72/72 populated; palette 60/60; minimum loop IoU 0.8622; alpha values [0, 255]; hidden RGB pixels 0.
