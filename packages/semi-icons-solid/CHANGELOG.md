# @fibrae/semi-icons-solid

## 0.13.1

### Patch Changes

- @fibrae/semi-icons-core@0.13.1

## 0.13.0

### Minor Changes

- 697f130: 新增图标 `IconPin`、`IconPinStroked`、`IconPinOff`、`IconPinOffStroked`、`IconHardDrive`、`IconHardDriveStroked`。

### Patch Changes

- Updated dependencies [697f130]
    - @fibrae/semi-icons-core@0.13.0

## 0.12.0

### Patch Changes

- @fibrae/semi-icons-core@0.12.0

## 0.11.0

### Patch Changes

- @fibrae/semi-icons-core@0.11.0

## 0.10.0

### Minor Changes

- 888a114: UI、AI、图标包附带给编码 agent 读的文档，内容与安装的版本一致。

    - 包内新增 `docs/`，入口为 `docs/llms.txt`：先列使用规则与相对 Semi Design 的高频差异，再按分类列出每个组件一页的 Markdown（本框架的属性、事件、方法表与可运行示例，页末附该组件相对 Semi Design 的变化）。图标包另有全部图标与插画的导出名清单。
    - 类型声明里的组件属性带上英文 JSDoc 说明，IDE 悬停即可看到。
    - 文档站提供同一份内容：`https://semi-design-next.pages.dev/llms.txt` 按框架索引，每页另有 `.md` 版本。

### Patch Changes

- @fibrae/semi-icons-core@0.10.0

## 0.9.1

### Patch Changes

- @fibrae/semi-icons-core@0.9.1

## 0.9.0

### Patch Changes

- @fibrae/semi-icons-core@0.9.0

## 0.8.0

### Patch Changes

- @fibrae/semi-icons-core@0.8.0

## 0.7.0

### Patch Changes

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
    - @fibrae/semi-icons-core@0.6.0

## 0.5.0

### Minor Changes

- 26c215d: 插画并入图标包，不再发布 `@fibrae/semi-illustrations-*`：`@fibrae/semi-illustrations-<框架>` 改为 `@fibrae/semi-icons-<框架>/illustrations`，单个插画为 `@fibrae/semi-icons-<框架>/illustrations/illustration-<name>`，导出名不变。主题编译核心并入 `@fibrae/semi-scss-compile/core`。

### Patch Changes

- @fibrae/semi-icons-core@0.5.0

## 0.4.0

### Minor Changes

- 58996a3: 深路径调整（破坏性），包入口的导出不变。foundation 的组件目录移入 `components/`，如 `@fibrae/semi-foundation/button/button.scss` 改为 `@fibrae/semi-foundation/components/button/button.scss`；UI 与 AI 包的组件深路径不变，`_base/*`、`_utils/*` 等子路径改为 `base/*`、`utils/*` 与各框架的 hook 目录，AI 组件的子组件移入 `widgets/`；单个图标与插画的深路径改为导出名的 kebab-case，如 `@fibrae/semi-icons-react/icons/IconHome` 改为 `@fibrae/semi-icons-react/icons/icon-home`、`@fibrae/semi-illustrations-react/IllustrationNoContent` 改为 `@fibrae/semi-illustrations-react/illustration-no-content`；`@fibrae/semi-animation/styles/viewTransition.css` 改为 `@fibrae/semi-animation/styles/view-transition.css`。完整列表见 `docs/release-notes.md`。

### Patch Changes

- Updated dependencies [58996a3]
    - @fibrae/semi-icons-core@0.4.0

## 0.3.1

### Patch Changes

- @fibrae/semi-icons-core@0.3.1

## 0.3.0

### Patch Changes

- @fibrae/semi-icons-core@0.3.0

## 0.2.0

### Patch Changes

- @fibrae/semi-icons-core@0.2.0

## 0.1.1

### Patch Changes

- 65273a5: 补充 Solid 各包的 README；npm 发布附带 provenance。
- @fibrae/semi-icons-core@0.1.1
