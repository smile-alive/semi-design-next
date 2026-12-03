# @fibrae/semi-ui-react

## 0.13.1

### Patch Changes

- c236eef: React 表单字段不再随无关的表单状态变化重渲染，大表单输入更快。`withField` 的 `shouldMemo: false` 不再随每次表单状态变化重渲染控件，这类控件要读其他字段时用 `useFieldState` 或 `useFormState` 订阅。
- @fibrae/semi-icons-react@0.13.1
    - @fibrae/semi-foundation@0.13.1

## 0.13.0

### Patch Changes

- Updated dependencies [697f130]
- Updated dependencies [4c1698c]
- Updated dependencies [1766c70]
    - @fibrae/semi-icons-react@0.13.0
    - @fibrae/semi-foundation@0.13.0

## 0.12.0

### Minor Changes

- 054f85c: 所有带内部元素的组件都支持 `classNames`、`styles`，按部位名设置内部元素的类名与内联样式，便于配合 Tailwind 等工具类定制，部位清单见各组件 API 文档中 `classNames` 的说明。复合组件的父组件用 `item` 开头的键作用到全部子项（如 Steps 的 `itemTitle`、`itemDescription`），子项组件自己的 `classNames` 用不带前缀的键，写在父级之后。

    破坏性：

    - Radio 的 `addon` 部位改名为 `label`，TreeSelect 的 `optionList` 部位改名为 `list`。
    - DatePicker 的 `triggerRender`、Tabs 的 `renderTabBar` 收到的参数改为传完整的 `classNames`、`styles`；Upload 不再经 `className`、`style` 把文件项样式传给自定义 `renderFileItem`。

- 42da4aa: 同名部位跨组件同义：`dropdown` 落在弹出内容的根元素，选项列表用 `list`；`input` 只指原生 `<input>`。

    破坏性：

    - AutoComplete 的弹出内容在列表外新增一层 `semi-autocomplete-option-list-wrapper`，`dropdown` 改为落在这层上，列表改用新增的 `list` 部位。
    - Select、Cascader、TreeSelect、TagInput、PinCode、TimePicker、DatePicker、ColorPicker 的 `input` 改为落在原生输入框上（原为输入框组件的根元素）。

- b00b90d: 破坏性：Steps 删除旧版 `type="fill"`，默认类型改为 `basic`。

### Patch Changes

- Updated dependencies [054f85c]
- Updated dependencies [42da4aa]
- Updated dependencies [b00b90d]
    - @fibrae/semi-foundation@0.12.0
    - @fibrae/semi-icons-react@0.12.0

## 0.11.0

### Minor Changes

- acfdbbb: 四个框架的 hook 入口新增公共 hook，用法见文档站的 Hooks 页：

    - `useThemeMode`：读写 `html` 元素的 `theme-mode`，可跟随系统主题。
    - `useBreakpoint`：按 Grid 断点返回各断点是否命中，不依赖 ConfigProvider 的 `responsiveObserve`。
    - `useAnnouncer`：经整页共用的隐藏 live region 让屏幕阅读器播报。
    - `useScrollLock`：锁定页面滚动，与 Modal、SideSheet 共用计数。
    - `useHotKeys`：监听组合键，规则同 HotKeys 组件。
    - `useControllableState`（React、Solid）：`value` / `defaultValue` / `onChange` 受控模式。

- 4522a5f: Spin 新增 `minDuration`：加载效果显示后至少保持的毫秒数，避免刚显示就消失的闪烁。

    四个框架的 hook 入口新增 `useSpinDelay`，把任意加载状态转换成“是否显示加载效果”：加载超过 `delay`（默认 500ms）才显示，显示后至少保持 `minDuration`（默认 200ms）。初始渲染时已在加载则立即显示，`ssr: false` 时每次挂载都等待 `delay`。

- 6252d87: 破坏性：`theme-mode` 属性由 `body` 改到 `html` 元素。`useThemeMode` 和 Empty 的 `darkModeImage` 都读写 `html` 上的属性；写在 `body` 上的暗色样式仍生效，但 Empty 不再跟随。在 `<head>` 内用脚本设置 `html` 上的属性，首帧就以暗色绘制，不会闪白。

### Patch Changes

- Updated dependencies [acfdbbb]
- Updated dependencies [4522a5f]
- Updated dependencies [6252d87]
    - @fibrae/semi-foundation@0.11.0
    - @fibrae/semi-icons-react@0.11.0

## 0.10.0

### Minor Changes

- 888a114: UI、AI、图标包附带给编码 agent 读的文档，内容与安装的版本一致。

    - 包内新增 `docs/`，入口为 `docs/llms.txt`：先列使用规则与相对 Semi Design 的高频差异，再按分类列出每个组件一页的 Markdown（本框架的属性、事件、方法表与可运行示例，页末附该组件相对 Semi Design 的变化）。图标包另有全部图标与插画的导出名清单。
    - 类型声明里的组件属性带上英文 JSDoc 说明，IDE 悬停即可看到。
    - 文档站提供同一份内容：`https://semi-design-next.pages.dev/llms.txt` 按框架索引，每页另有 `.md` 版本。

### Patch Changes

- Updated dependencies [888a114]
    - @fibrae/semi-icons-react@0.10.0
    - @fibrae/semi-foundation@0.10.0

## 0.9.1

### Patch Changes

- 1eeeff1: hover 弹层与 Cascader 的悬停展开加入指针宽限。

    - Tooltip、Popover、Dropdown（含嵌套子菜单）、Navigation 弹出的子菜单：鼠标离开触发器后朝弹层一侧移动、且在离开点与弹层近侧两角围成的三角区内时，弹层保持打开，途经的其他 hover 触发器不打开，最长 300ms；离开三角区、反向移动或超时后照常按 `mouseLeaveDelay` 关闭，指针停留的触发器再打开。
    - Cascader `showNext="hover"`：鼠标斜着移向已展开的下一列、途经同列其他选项时不切换，停留超过 300ms 或离开三角区后才切换到指针所在的选项。

- c4f3117: Tooltip 不再同时显示多个提示。

    - hover、focus 触发的提示（`role="tooltip"`）同一时间只显示一组：一个打开时关闭其他已打开的，几个在延迟内先后请求显示时只显示最后一个，嵌套在其触发器或弹层中的除外。例如鼠标停在相邻按钮上时按 Esc 关闭 Modal，焦点还回的按钮与指针下的按钮不再各显示一个提示。
    - hover 触发的弹层只在触发器 `:focus-visible` 时随聚焦打开，鼠标点击关闭 Modal 后还回的焦点不再弹出提示。
    - React：指针从触发器直接移入紧挨着的 hover 弹层（含 Dropdown 菜单）时，弹层不再偶发自动关闭。
    - Form 标签的提示按钮改用描边问号图标，视觉上比实心图标轻，颜色与对比度不变。

- Updated dependencies [1eeeff1]
- Updated dependencies [f1ee9e6]
- Updated dependencies [c4f3117]
    - @fibrae/semi-foundation@0.9.1
    - @fibrae/semi-icons-react@0.9.1

## 0.9.0

### Minor Changes

- 82c9852: Select 的选项 value 支持布尔值，泛型改为按选项值推断（含破坏性类型变化）；Form 导出 `controlProps`、`singleItemName`。

    - 破坏性（类型）：React、Vue、Solid 的 `Select`、`SelectProps`、`FormSelect`、`FormSelectProps` 的泛型改为 `<V, Multiple, WithObject>`。`V` 是选项 value 的类型（`string | number | boolean`），优先从 `optionList` 推断，内联选项推断为字面量联合；`WithObject` 跟随 `onChangeWithObject`（Vue 为 `changeWithObject`），对象模式下 `onChange` 收到 `OptionProps<V>`。原来的 `SelectProps<Item>` 改为 `SelectProps<string, undefined, true>`；删除 `BasicSelectValue`，新增导出 `SelectRawValue`、`SelectChangeValue`。
    - 选项 value 可以是 `true`、`false`，`onChange`、`onSelect` 收到原始布尔值。
    - Vue：`changeWithObject` 不再读全局默认值。
    - Form：导出 `controlProps(node)`（`semiRenderers` 交给叶子控件的约束）与 `singleItemName(node, locale)`（单值数组行的名称），自写的 SchemaField 渲染器可以直接复用。

### Patch Changes

- 36ec5f1: Form 标签的 `tooltip` 问号图标调整：

    - 与标签文字的中线对齐，不再低 2px；顶部与左侧标签位置都已修正，不带 tooltip 的标签间距不变。
    - 默认尺寸由 16px 改为 14px，与标签文字同大。主题变量 `$width-form_label_tooltip-icon` 现在真正控制图标尺寸（默认值改为 `$font-size-regular`），此前被图标自身的默认尺寸覆盖。

- 4f80c8f: Radio 传 `aria-invalid="false"` 时不再把 `aria-errormessage` 并进 `aria-describedby`。
- 82c9852: 补记 0.8.0 中已发布的两项 Table 修复。

    - `onCell` 或 `render` 返回 `rowSpan: 0`、`colSpan: 0` 时不再多渲染单元格。
    - 没有数值宽度的列随窗口缩放后，固定列的偏移随之更新，不再出现空白间隙。

- Updated dependencies [36ec5f1]
- Updated dependencies [4f80c8f]
- Updated dependencies [82c9852]
    - @fibrae/semi-foundation@0.9.0
    - @fibrae/semi-icons-react@0.9.0

## 0.8.0

### Minor Changes

- c80770d: SchemaField 与 SchemaForm 改为无头渲染器，Form 支持按任意路径定位（含破坏性变化）。

    - 破坏性：SchemaField、SchemaForm 自身不再渲染界面，节点交给 `renderers: { object, array, field }` 渲染；要保留原来的界面，传 `renderers={semiRenderers}`。删除 `widgets`，改为展开 `semiRenderers` 后替换 `field`；`renderField` 的参数改为对应种类的渲染上下文，删除 `renderSection`、`renderItem` 与类型 `SchemaFieldRenderContext`、`SchemaFieldRenderer`。
    - 渲染上下文交出节点的 `title`、`description`、`required`、`depth` 与数组行的 `item: { index, arrayTitle, arrayKey }`；数组另交出 `items`（含行的 `value`）、`add`（默认按 schema 生成新行）、`move`、条数与上下限、数组自身的 `error` 和 `fieldProps`。项在 schema 里的 `title`、`description` 原样交出，数组的说明不再合并项的说明。
    - 新增导出 `semiRenderers`、`blankRow(jsonSchema, arrayField)`。由 Form `schema` 导出的 JSON Schema 按 schema 缓存，每行一个 SchemaField 时不再重复转换。
    - 新增 `formApi.focusField` 与 Form 的 `onRevealField`；`formApi.scrollToField` 支持数组、对象节点等任意路径，改为返回 Promise，路径未渲染时先请调用方展开折叠容器。
    - 新增 FormLabel 的 `tooltip`（字段 `label` 配置同名），说明以标签旁的问号按钮加 Tooltip 显示；新增 FormSection 的 `extraText`。
    - 必填星号移到标签文字之前。

- 01b534c: Table 横向滚动时表头与表体在同一帧移动（含破坏性变化）。

    - 破坏性：设置 `scroll.y` 时表头改为表体滚动容器里吸顶的 `thead`，`scroll.y` 改为表头与表体合计的最大高度，同样的值表格矮一个表头高度；表头与表体合为一张原生表格，不再有 `.semi-table-header` 容器，也不再使用 `components.header.outer`（`virtualized`、`sticky` 的表头仍使用）。
    - `virtualized` 的表头放进虚拟列表的滚动容器，`scrollToItem` 的目标行停在表头下方。
    - `sticky` 表头在支持滚动驱动动画的浏览器中由 CSS 跟随表体，其余浏览器仍在滚动事件里同步。
    - Table `bordered` 的底边改由表体绘制，横向滚动条下方的外框闭合。
    - Toast 相邻条目的间距由 24px 改为 12px，与第一条距顶部的距离相同。

### Patch Changes

- Updated dependencies [c80770d]
- Updated dependencies [d55c0a1]
- Updated dependencies [01b534c]
    - @fibrae/semi-foundation@0.8.0
    - @fibrae/semi-icons-react@0.8.0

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
    - @fibrae/semi-icons-react@0.7.0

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
    - @fibrae/semi-icons-react@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [26c215d]
    - @fibrae/semi-icons-react@0.5.0
    - @fibrae/semi-foundation@0.5.0

## 0.4.0

### Minor Changes

- cc2514e: Form 改为只提供具名导出（破坏性），`Form` 不再挂静态成员：`Form.Input` 等字段改为 `FormInput` 至 `FormPinCode`，`Form.Section`、`Form.Label`、`Form.ErrorMessage`、`Form.Slot`、`Form.InputGroup` 改为 `FormSection`、`FormLabel`、`FormErrorMessage`、`FormSlot`、`FormInputGroup`，`Form.useForm`、`Form.SchemaField` 改为 `useForm`、`SchemaField`。新增类型导出 `FormErrorMessageProps`。
- 7cd2518: Form 新增 `schema` 属性，接受 Zod、Valibot、ArkType 等实现了 Standard Schema 的校验对象，与字段的 `validator`、`rules` 及 Form 的 `validator` 互斥；字段首次挂载时显示已有的错误，整表 `reset()` 清空全部错误
- d1cdb20: Form 校验升级（破坏性）：错误一律为 `string[]`；删除 async-validator，`rules` 由自带规则引擎执行，默认文案来自语言包；字段 `rules` 与 `validator` 互斥，`validator` 可传 Standard Schema；`keepState` 默认开启并支持 ArrayField；有 `schema` 时必填星号只看 `label.required`；`FormApi` 区分输入与输出类型。新增 `schemaDebounce`、ArrayField 的 `move`、SchemaField 与 SchemaForm
- 58996a3: 深路径调整（破坏性），包入口的导出不变。foundation 的组件目录移入 `components/`，如 `@fibrae/semi-foundation/button/button.scss` 改为 `@fibrae/semi-foundation/components/button/button.scss`；UI 与 AI 包的组件深路径不变，`_base/*`、`_utils/*` 等子路径改为 `base/*`、`utils/*` 与各框架的 hook 目录，AI 组件的子组件移入 `widgets/`；单个图标与插画的深路径改为导出名的 kebab-case，如 `@fibrae/semi-icons-react/icons/IconHome` 改为 `@fibrae/semi-icons-react/icons/icon-home`、`@fibrae/semi-illustrations-react/IllustrationNoContent` 改为 `@fibrae/semi-illustrations-react/illustration-no-content`；`@fibrae/semi-animation/styles/viewTransition.css` 改为 `@fibrae/semi-animation/styles/view-transition.css`。完整列表见 `docs/release-notes.md`。

### Patch Changes

- Updated dependencies [7cd2518]
- Updated dependencies [d1cdb20]
- Updated dependencies [58996a3]
    - @fibrae/semi-foundation@0.4.0
    - @fibrae/semi-icons-react@0.4.0
    - @fibrae/semi-illustrations-react@0.4.0

## 0.3.1

### Patch Changes

- @fibrae/semi-foundation@0.3.1
    - @fibrae/semi-icons-react@0.3.1
    - @fibrae/semi-illustrations-react@0.3.1

## 0.3.0

### Minor Changes

- b132487: Banner（破坏性）：根元素不再固定 `role="alert"`，默认不设 `role`，传入的 `role` 落在根元素上。依赖读屏立即播报的场景要自己传 `role="alert"`。
- 22fcbb6: React Checkbox：`onChange` 事件的 `nativeEvent` 改为原生点击事件 `MouseEvent`（空格切换也是点击事件），可读 `shiftKey` 等修饰键，与其他框架一致。
- 22fcbb6: Table 行选择支持 Shift 范围选择：按住 Shift 点击选择框（`clickRow` 时也可点击行，或在选择框上按 Shift+Space），把锚点到当前行之间的当前页可见行设成锚点的选中状态，跳过禁用行。范围选择只调用一次 `onChange`，不调用 `onSelect`；`checkRelation` 为 `'related'` 时按普通点击处理。

### Patch Changes

- Updated dependencies [22fcbb6]
    - @fibrae/semi-foundation@0.3.0
    - @fibrae/semi-icons-react@0.3.0
    - @fibrae/semi-illustrations-react@0.3.0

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
    - @fibrae/semi-icons-react@0.2.0
    - @fibrae/semi-illustrations-react@0.2.0

## 0.1.1

### Patch Changes

- @fibrae/semi-foundation@0.1.1
    - @fibrae/semi-icons-react@0.1.1
    - @fibrae/semi-illustrations-react@0.1.1
