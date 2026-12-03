# @fibrae/semi-ai-solid

## 0.13.1

### Patch Changes

- @fibrae/semi-icons-solid@0.13.1
    - @fibrae/semi-ui-solid@0.13.1
    - @fibrae/semi-ai-foundation@0.13.1
    - @fibrae/semi-foundation@0.13.1

## 0.13.0

### Patch Changes

- Updated dependencies [697f130]
- Updated dependencies [4c1698c]
- Updated dependencies [1766c70]
    - @fibrae/semi-icons-solid@0.13.0
    - @fibrae/semi-foundation@0.13.0
    - @fibrae/semi-ui-solid@0.13.0
    - @fibrae/semi-ai-foundation@0.13.0

## 0.12.0

### Minor Changes

- 054f85c: 所有带内部元素的组件都支持 `classNames`、`styles`，按部位名设置内部元素的类名与内联样式，便于配合 Tailwind 等工具类定制，部位清单见各组件 API 文档中 `classNames` 的说明。复合组件的父组件用 `item` 开头的键作用到全部子项（如 Steps 的 `itemTitle`、`itemDescription`），子项组件自己的 `classNames` 用不带前缀的键，写在父级之后。

    破坏性：

    - Radio 的 `addon` 部位改名为 `label`，TreeSelect 的 `optionList` 部位改名为 `list`。
    - DatePicker 的 `triggerRender`、Tabs 的 `renderTabBar` 收到的参数改为传完整的 `classNames`、`styles`；Upload 不再经 `className`、`style` 把文件项样式传给自定义 `renderFileItem`。

### Patch Changes

- Updated dependencies [054f85c]
- Updated dependencies [42da4aa]
- Updated dependencies [b00b90d]
    - @fibrae/semi-foundation@0.12.0
    - @fibrae/semi-ai-foundation@0.12.0
    - @fibrae/semi-ui-solid@0.12.0
    - @fibrae/semi-icons-solid@0.12.0

## 0.11.0

### Patch Changes

- Updated dependencies [acfdbbb]
- Updated dependencies [4522a5f]
- Updated dependencies [6252d87]
    - @fibrae/semi-foundation@0.11.0
    - @fibrae/semi-ui-solid@0.11.0
    - @fibrae/semi-ai-foundation@0.11.0
    - @fibrae/semi-icons-solid@0.11.0

## 0.10.0

### Minor Changes

- 888a114: UI、AI、图标包附带给编码 agent 读的文档，内容与安装的版本一致。

    - 包内新增 `docs/`，入口为 `docs/llms.txt`：先列使用规则与相对 Semi Design 的高频差异，再按分类列出每个组件一页的 Markdown（本框架的属性、事件、方法表与可运行示例，页末附该组件相对 Semi Design 的变化）。图标包另有全部图标与插画的导出名清单。
    - 类型声明里的组件属性带上英文 JSDoc 说明，IDE 悬停即可看到。
    - 文档站提供同一份内容：`https://semi-design-next.pages.dev/llms.txt` 按框架索引，每页另有 `.md` 版本。

### Patch Changes

- Updated dependencies [888a114]
    - @fibrae/semi-ui-solid@0.10.0
    - @fibrae/semi-icons-solid@0.10.0
    - @fibrae/semi-ai-foundation@0.10.0
    - @fibrae/semi-foundation@0.10.0

## 0.9.1

### Patch Changes

- Updated dependencies [1eeeff1]
- Updated dependencies [f1ee9e6]
- Updated dependencies [c4f3117]
    - @fibrae/semi-foundation@0.9.1
    - @fibrae/semi-ui-solid@0.9.1
    - @fibrae/semi-ai-foundation@0.9.1
    - @fibrae/semi-icons-solid@0.9.1

## 0.9.0

### Patch Changes

- Updated dependencies [36ec5f1]
- Updated dependencies [4f80c8f]
- Updated dependencies [82c9852]
- Updated dependencies [82c9852]
    - @fibrae/semi-foundation@0.9.0
    - @fibrae/semi-ui-solid@0.9.0
    - @fibrae/semi-ai-foundation@0.9.0
    - @fibrae/semi-icons-solid@0.9.0

## 0.8.0

### Patch Changes

- Updated dependencies [c80770d]
- Updated dependencies [d55c0a1]
- Updated dependencies [01b534c]
    - @fibrae/semi-foundation@0.8.0
    - @fibrae/semi-ui-solid@0.8.0
    - @fibrae/semi-ai-foundation@0.8.0
    - @fibrae/semi-icons-solid@0.8.0

## 0.7.0

### Minor Changes

- d95d891: 内部元素的样式统一经 `classNames`、`styles` 设置（含破坏性变化），便于配合 Tailwind 工具类。

    - 破坏性：删除各组件的 `xxxClassName`、`xxxCls`、`xxxStyle` 部位属性（如 Card 的 `bodyStyle`、Select 的 `dropdownClassName`、Modal 的 `maskStyle`、Tabs 的 `tabBarClassName`），改用按部位名分键的 `classNames`、`styles`，部位名见各组件的 API 表格；部位类名追加在组件自带类名之后，根元素仍用 `className`（Vue、Solid、Svelte 为 `class`）与 `style`。
    - 破坏性：Spin 删除 `wrapperClassName`（与根元素的 `className` 重复）；Radio 的 `options` 项、Descriptions 的 `data` 项、Navigation 的 `items` 配置同样改用 `classNames`、`styles`。
    - 全局 `overrideDefaultProps` 里的 `classNames`、`styles` 是默认值，组件传入时整体替换；InputNumber 内部的 Input 不再读取 Input 的全局默认值。
    - Upload 的 `Upload.FileCard` 与 `renderFileItem` 参数新增类名，来自 `classNames.item`。
    - Select 开启 `ellipsisTrigger` 的多选可搜索时，打开后搜索框留在标签所在行。

- d95d891: 键盘与弹层的共用逻辑收进 foundation，四个框架的行为对齐（含破坏性变化）。

    - 弹层：Select、AutoComplete、Cascader、TreeSelect 与 AIChatDialogue「更多」菜单的点击外部改由弹层判断，mousedown 监听从 `document` 移到 `window`；打开回调执行前就被关闭的弹层成对报告 `onVisibleChange(true)`、`(false)`；出场动画期间重新打开时立即调用一次 `afterClose`。
    - 键盘：下拉打开时按 Tab 统一为关闭并前进到下一个元素（Select、DatePicker、TimePicker 的行为变化）；Select、AutoComplete、Cascader、TreeSelect、DatePicker、TimePicker 的触发器不再处理带 Ctrl、Meta 的按键，以及 Alt 加 ArrowDown、ArrowUp、Tab 以外的按键；Slider 的 Home、End 由组件处理；Cascader、TreeSelect 的方向键不再把焦点送进下拉里的输入框；焦点在 Cascader 插槽输入框里按 Esc 后回到触发器。
    - ARIA：Select、AutoComplete、DatePicker、TimePicker 的触发器只在面板打开时设置 `aria-controls`；Vue、Svelte 中显式传 `undefined` 的 `aria-label`、`aria-labelledby`、`aria-modal`、`aria-describedby` 按未传处理。
    - foundation（破坏性）：`TooltipAdapter` 新增必需的 `getNestedPopups()`、`batch(fn)`，Tree、TreeSelect 的 adapter 新增必需的 `revealRow(index, key)`；`ModalContentFoundation.show`、`hide` 改名为 `beforeShow`、`afterHide`；`@fibrae/semi-ai-foundation/utils/upload-status` 删除，改从 `@fibrae/semi-foundation/components/upload/utils` 导入。
    - 焦点与时机：ColorPicker 弹层打开时焦点进入面板；SideSheet 等离场动画结束才释放 inert、Tab 陷阱与滚动锁，`afterVisibleChange(true)` 改在进场动画结束后调用。
    - Pagination（破坏性）：根元素改为带名称的 `nav`，`class`、`style`、`ref` 与未声明属性落在 `nav` 上，原有类名留在内层 `ul`。
    - Form：字段组件标注纯调用，单独导入时可被摇掉。

    完整列表见 `docs/release-notes.md`。

### Patch Changes

- Updated dependencies [d95d891]
- Updated dependencies [d95d891]
    - @fibrae/semi-foundation@0.7.0
    - @fibrae/semi-ai-foundation@0.7.0
    - @fibrae/semi-ui-solid@0.7.0
    - @fibrae/semi-icons-solid@0.7.0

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
    - @fibrae/semi-ai-foundation@0.6.0
    - @fibrae/semi-foundation@0.6.0
    - @fibrae/semi-icons-solid@0.6.0
    - @fibrae/semi-ui-solid@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [26c215d]
    - @fibrae/semi-icons-solid@0.5.0
    - @fibrae/semi-ui-solid@0.5.0
    - @fibrae/semi-ai-foundation@0.5.0
    - @fibrae/semi-foundation@0.5.0

## 0.4.0

### Minor Changes

- 58996a3: 深路径调整（破坏性），包入口的导出不变。foundation 的组件目录移入 `components/`，如 `@fibrae/semi-foundation/button/button.scss` 改为 `@fibrae/semi-foundation/components/button/button.scss`；UI 与 AI 包的组件深路径不变，`_base/*`、`_utils/*` 等子路径改为 `base/*`、`utils/*` 与各框架的 hook 目录，AI 组件的子组件移入 `widgets/`；单个图标与插画的深路径改为导出名的 kebab-case，如 `@fibrae/semi-icons-react/icons/IconHome` 改为 `@fibrae/semi-icons-react/icons/icon-home`、`@fibrae/semi-illustrations-react/IllustrationNoContent` 改为 `@fibrae/semi-illustrations-react/illustration-no-content`；`@fibrae/semi-animation/styles/viewTransition.css` 改为 `@fibrae/semi-animation/styles/view-transition.css`。完整列表见 `docs/release-notes.md`。

### Patch Changes

- Updated dependencies [cc2514e]
- Updated dependencies [7cd2518]
- Updated dependencies [d1cdb20]
- Updated dependencies [58996a3]
    - @fibrae/semi-ui-solid@0.4.0
    - @fibrae/semi-foundation@0.4.0
    - @fibrae/semi-ai-foundation@0.4.0
    - @fibrae/semi-icons-solid@0.4.0
    - @fibrae/semi-illustrations-solid@0.4.0

## 0.3.1

### Patch Changes

- b2c7260: 修复 AIChatInput 的配置项在服务端渲染释放时误触发 `onConfigureChange`
- Updated dependencies [b2c7260]
    - @fibrae/semi-ui-solid@0.3.1
    - @fibrae/semi-ai-foundation@0.3.1
    - @fibrae/semi-foundation@0.3.1
    - @fibrae/semi-icons-solid@0.3.1
    - @fibrae/semi-illustrations-solid@0.3.1

## 0.3.0

### Patch Changes

- Updated dependencies [b132487]
- Updated dependencies [22fcbb6]
    - @fibrae/semi-ui-solid@0.3.0
    - @fibrae/semi-foundation@0.3.0
    - @fibrae/semi-ai-foundation@0.3.0
    - @fibrae/semi-icons-solid@0.3.0
    - @fibrae/semi-illustrations-solid@0.3.0

## 0.2.0

### Minor Changes

- 8e29d26: 修复多框架组件缺陷，含两项破坏性变化。

    破坏性变化

    - Solid Carousel：每张幻灯片外包一层组件自己的元素，不再改写使用方元素；幻灯片要撑满轮播区域需自己设置 `height: 100%`。
    - Feedback（四个框架）：`textAreaProps`、`radioGroupProps`、`checkboxGroupProps` 的类型去掉 `value`（Vue 为 `modelValue`），传入的值不再覆盖 Feedback 的值。

    修复与新增

    - Table：传 `groupBy` 时服务端首帧已含分组行；Vue 子列的 `defaultSortOrder`、`defaultFilteredValue` 在服务端首帧生效。
    - ResizeGroup（React、Vue、Svelte）：中途插入的项按 DOM 顺序登记。
    - Transfer（四个框架）：根元素不再带 `aria-required`，必填的 Form.Transfer 不再违反 ARIA。
    - React：Form.InputGroup、Carousel、Layout 展开 Fragment 子元素；Popconfirm 切换 `disabled` 不再重新挂载触发器。
    - Vue：Select 模板里不带值的 `multiple` 按多选渲染；插槽不在 render 外调用。
    - Solid：Select、TreeSelect、Cascader、TagInput、AutoComplete 插槽内的控件不再继承 InputGroup 的尺寸与禁用；Sidebar 只在挂载时创建 header 与 detail。
    - Svelte：IconButton 继承 InputGroup；Nav、Tree 的绑定值改回 `undefined` 时清空；多个组件组合使用方事件；Form 字段组件新增 `getControl()`；Chat 代码块高亮。

### Patch Changes

- Updated dependencies [8e29d26]
    - @fibrae/semi-foundation@0.2.0
    - @fibrae/semi-ui-solid@0.2.0
    - @fibrae/semi-ai-foundation@0.2.0
    - @fibrae/semi-icons-solid@0.2.0
    - @fibrae/semi-illustrations-solid@0.2.0

## 0.1.1

### Patch Changes

- 65273a5: 补充 Solid 各包的 README；npm 发布附带 provenance。
- Updated dependencies [65273a5]
    - @fibrae/semi-ui-solid@0.1.1
    - @fibrae/semi-icons-solid@0.1.1
    - @fibrae/semi-illustrations-solid@0.1.1
    - @fibrae/semi-ai-foundation@0.1.1
    - @fibrae/semi-foundation@0.1.1
