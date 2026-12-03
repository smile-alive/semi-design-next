---
'@fibrae/semi-ui-react': patch
---

React 表单字段不再随无关的表单状态变化重渲染，大表单输入更快。`withField` 的 `shouldMemo: false` 不再随每次表单状态变化重渲染控件，这类控件要读其他字段时用 `useFieldState` 或 `useFormState` 订阅。
