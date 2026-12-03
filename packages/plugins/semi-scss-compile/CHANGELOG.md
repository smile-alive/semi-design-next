# @fibrae/semi-scss-compile

## 0.13.1

### Patch Changes

- @fibrae/semi-foundation@0.13.1
    - @fibrae/semi-icons-core@0.13.1

## 0.13.0

### Patch Changes

- Updated dependencies [697f130]
- Updated dependencies [4c1698c]
- Updated dependencies [1766c70]
    - @fibrae/semi-icons-core@0.13.0
    - @fibrae/semi-foundation@0.13.0

## 0.12.0

### Patch Changes

- Updated dependencies [054f85c]
- Updated dependencies [42da4aa]
- Updated dependencies [b00b90d]
    - @fibrae/semi-foundation@0.12.0
    - @fibrae/semi-icons-core@0.12.0

## 0.11.0

### Patch Changes

- Updated dependencies [acfdbbb]
- Updated dependencies [4522a5f]
- Updated dependencies [6252d87]
    - @fibrae/semi-foundation@0.11.0
    - @fibrae/semi-icons-core@0.11.0

## 0.10.0

### Patch Changes

- @fibrae/semi-foundation@0.10.0
    - @fibrae/semi-icons-core@0.10.0

## 0.9.1

### Patch Changes

- Updated dependencies [1eeeff1]
- Updated dependencies [f1ee9e6]
- Updated dependencies [c4f3117]
    - @fibrae/semi-foundation@0.9.1
    - @fibrae/semi-icons-core@0.9.1

## 0.9.0

### Patch Changes

- Updated dependencies [36ec5f1]
- Updated dependencies [4f80c8f]
- Updated dependencies [82c9852]
    - @fibrae/semi-foundation@0.9.0
    - @fibrae/semi-icons-core@0.9.0

## 0.8.0

### Patch Changes

- Updated dependencies [c80770d]
- Updated dependencies [d55c0a1]
- Updated dependencies [01b534c]
    - @fibrae/semi-foundation@0.8.0
    - @fibrae/semi-icons-core@0.8.0

## 0.7.0

### Patch Changes

- Updated dependencies [d95d891]
- Updated dependencies [d95d891]
    - @fibrae/semi-foundation@0.7.0
    - @fibrae/semi-icons-core@0.7.0

## 0.6.0

### Minor Changes

- 0639926: 组件逻辑继续收进 foundation，修复已确认的组件问题并清理公开 Props；完整的破坏性变化与行为变化见仓库的 `docs/release-notes.md`。

    - 破坏性：四个框架的 UI 包与 AI 包按 D18 整理组件目录，深路径随之变化；基础目录新增 `index` 入口。
    - 破坏性：语言包只内置 `zh_CN`、`en_US`，经 `/locale` 入口导出；语言包删除 `dateFnsLocale`，日期组件按 `code` 取 date-fns 语言。
    - 破坏性：DatePicker 设置 `timeZone` 时 `Date` 按时刻、字符串按该时区钟点处理；`onChange` 按 `type` 与 `multiple` 判别参数类型。
    - 破坏性：Icon 的公开 Props 删除 `prefixCls`；React 的 UI、AI、图标包 `dist` 模块（入口除外）带 `'use client'`，`createSvgComponent` 只能在 `'use client'` 文件中调用。
    - 破坏性：Grid 的 Row 一律 flex，Col 改用 CSS 变量；样式中的物理写法改为逻辑属性。
    - Lottie 默认 SVG 渲染器改用 lottie-web light 构建；`@fibrae/semi-vite-plugin` 为 Solid dev 预构建补上该深路径。
    - React：Server Component 传入的节点在 dev 下以 lazy 形态到达时先解开再使用；React、Solid 的 Tooltip 弹层支持 `aria-describedby`。
    - Cropper 在 RTL 下按左上角定位；修复首帧、hydration、输入法与弹层相关问题。

### Patch Changes

- Updated dependencies [0639926]
    - @fibrae/semi-foundation@0.6.0
    - @fibrae/semi-icons-core@0.6.0

## 0.5.0

### Minor Changes

- 26c215d: 插画并入图标包，不再发布 `@fibrae/semi-illustrations-*`：`@fibrae/semi-illustrations-<框架>` 改为 `@fibrae/semi-icons-<框架>/illustrations`，单个插画为 `@fibrae/semi-icons-<框架>/illustrations/illustration-<name>`，导出名不变。主题编译核心并入 `@fibrae/semi-scss-compile/core`。

### Patch Changes

- @fibrae/semi-foundation@0.5.0
    - @fibrae/semi-icons-core@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies [7cd2518]
- Updated dependencies [d1cdb20]
- Updated dependencies [58996a3]
    - @fibrae/semi-foundation@0.4.0
    - @fibrae/semi-icons-core@0.4.0

## 0.3.1

### Patch Changes

- @fibrae/semi-foundation@0.3.1
    - @fibrae/semi-icons-core@0.3.1

## 0.3.0

### Patch Changes

- Updated dependencies [22fcbb6]
    - @fibrae/semi-foundation@0.3.0
    - @fibrae/semi-icons-core@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [8e29d26]
    - @fibrae/semi-foundation@0.2.0
    - @fibrae/semi-icons-core@0.2.0

## 0.1.1

### Patch Changes

- @fibrae/semi-foundation@0.1.1
    - @fibrae/semi-icons-core@0.1.1
