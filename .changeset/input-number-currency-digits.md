---
'@fibrae/semi-foundation': patch
---

InputNumber 货币模式下 `precision` 只补齐没传的 `minimumFractionDigits`、`maximumFractionDigits`，与显式传入的一侧冲突时让位，不再抛 RangeError。
