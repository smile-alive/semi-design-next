import React, { Fragment, useDeferredValue, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react';
import clsx from 'clsx';
import type { ValidateStatus } from '@fibrae/semi-foundation/base';
import { comboboxName } from '@fibrae/semi-foundation/components/select/combobox-name';
import { cssClasses, strings, type TreeSelectPart } from '@fibrae/semi-foundation/components/tree-select/constants';
import TreeSelectFoundation, { type Size, type BasicTriggerRenderProps, type BasicTreeSelectProps, type BasicTreeSelectInnerData, type TreeSelectAdapter } from '@fibrae/semi-foundation/components/tree-select/foundation';
import { buildRowProps, getNodeData as getTreeNodeData, nodeId } from '@fibrae/semi-foundation/components/tree/shared';
import { getValueOrKey } from '@fibrae/semi-foundation/components/tree/tree-util';
import { isInnerControlKey, isTextEditor, joinIds, stopButtonActivationKeys, noop } from '@fibrae/semi-foundation/utils';
import '@fibrae/semi-foundation/components/tree/tree.scss';
import '@fibrae/semi-foundation/components/tree-select/tree-select.scss';
import { IconChevronDown, IconClear, IconSearch } from '@fibrae/semi-icons-react';
import { type Bivariant, type ByMultiple, type ElementProps, useDefaultProps, useFoundation } from '../../base/index';
import { useClickOutside, useFocusHandover, useUnwrappedLazy } from '../../hooks/index';
import { VirtualList, type VirtualListHandle } from '../../internal/index';
import Trigger from '../../internal/trigger';
import { hasContent, renderTriggerPrefix, renderTriggerSuffix } from '../../utils/index';
import { useConfigContext } from '../config-provider/context';
import { InputGroupContext, useInputGroupInScope, withInputGroup } from '../input/context';
import Input, { type InputProps, type InputHandle } from '../input/index';
import useLocale from '../locale/use-locale';
import Popover, { type PopoverProps } from '../popover/index';
import VirtualRow from '../select/virtual-row';
import TagInput, { type TagInputHandle } from '../tag-input';
import TagGroup from '../tag/group';
import Tag, { type TagProps } from '../tag/index';
import AutoSizer from '../tree/auto-sizer';
import { TreeContext, type TreeContextValue } from '../tree/context';
import type { TreeProps, TreeState, FlattenNode, TreeNodeData, TreeNodeProps } from '../tree/interface';
import NodeList from '../tree/node-list';
import TreeNode from '../tree/tree-node';

type Foundation = TreeSelectFoundation<TreeSelectBodyProps, TreeSelectState, React.MouseEvent | React.KeyboardEvent>;
type Adapter = TreeSelectAdapter<TreeSelectBodyProps, TreeSelectState, React.MouseEvent | React.KeyboardEvent>;

export type SearchInputElement = InputHandle | HTMLInputElement | HTMLTextAreaElement;

export type ExpandAction = false | 'click' | 'doubleClick';

export interface TriggerRenderProps extends Omit<BasicTriggerRenderProps, 'componentProps'> {
    componentProps: TreeSelectProps<TreeSelectNodeValue, boolean, boolean>;
    value: TreeNodeData[];
    onClear: (e: React.MouseEvent) => void;
}

export type TreeSelectNodeValue = string | number;

type ChangeEvent = React.MouseEvent | React.KeyboardEvent | null;

/**
 * The arguments of `onChange`: `onChangeWithObject` drops the value argument, `multiple` makes each one an array.
 * Clearing a single selection passes `undefined`.
 */
export type OnChangeArgs<T, Multiple, WithObject> = WithObject extends unknown
    ? true extends WithObject
        ? [node: ByMultiple<Multiple, TreeNodeData | undefined, TreeNodeData[]>, e: ChangeEvent]
        : [value: ByMultiple<Multiple, T | undefined, T[]>, node: ByMultiple<Multiple, TreeNodeData | undefined, TreeNodeData[]>, e: ChangeEvent]
    : never;

export type RenderSelectedItemInSingle = (treeNode: TreeNodeData) => React.ReactNode;

export type RenderSelectedItemInMultiple = (
    treeNode: TreeNodeData,
    otherProps: {
        index: number | string;
        onClose: (tagContent: any, e: React.MouseEvent | React.KeyboardEvent) => void;
    }
) => {
    isRenderInTag: boolean;
    content: React.ReactNode;
};

export type RenderSelectedItem = RenderSelectedItemInSingle | RenderSelectedItemInMultiple;

export type OverrideCommonProps = 'renderFullLabel' | 'renderLabel' | 'emptyContent' | 'filterTreeNode' | 'style' | 'treeData' | 'onExpand' | 'keyMaps' | 'showLine';

export interface TreeSelectHandle {
    /** Searches as if `value` were typed, opening the dropdown first; needs `filterTreeNode` */
    search: (value: string) => void;
    close: () => void;
}

type ModeValue<T, Multiple> = ByMultiple<Multiple, T | TreeNodeData, T | TreeNodeData | Array<T | TreeNodeData>>;

/**
 * `T` is the type of the node values the caller stores. `Multiple` follows the `multiple` prop and `WithObject` the
 * `onChangeWithObject` prop, so that `value`, `onChange` and `renderSelectedItem` take the shapes of the mode in use
 */
export interface TreeSelectProps<T extends TreeSelectNodeValue = TreeSelectNodeValue, Multiple extends boolean | undefined = undefined, WithObject extends boolean | undefined = undefined>
    extends
        Omit<BasicTreeSelectProps, OverrideCommonProps | 'validateStatus' | 'searchRender' | 'multiple' | 'onChangeWithObject' | 'value' | 'defaultValue' | 'onChange' | 'renderSelectedItem'>,
        Pick<TreeProps, OverrideCommonProps>,
        ElementProps<'div', 'prefix' | 'defaultValue' | 'onChange' | 'onSelect' | 'onLoad' | 'onBlur' | 'onFocus'> {
    multiple?: Multiple;
    onChangeWithObject?: WithObject;
    value?: ModeValue<T, Multiple>;
    defaultValue?: ModeValue<T, Multiple>;
    motion?: boolean;
    arrowIcon?: React.ReactNode;
    autoAdjustOverflow?: boolean;
    clickToHide?: boolean;
    clearIcon?: React.ReactNode;
    defaultOpen?: boolean;
    classNames?: Partial<Record<TreeSelectPart, string>>;
    dropdownMatchSelectWidth?: boolean;
    styles?: Partial<Record<TreeSelectPart, React.CSSProperties>>;
    insetLabel?: React.ReactNode;
    insetLabelId?: string;
    maxTagCount?: number;
    motionExpand?: boolean;
    outerBottomSlot?: React.ReactNode;
    outerTopSlot?: React.ReactNode;
    placeholder?: string;
    prefix?: React.ReactNode;
    position?: PopoverProps['position'];
    searchAutoFocus?: boolean;
    searchPlaceholder?: string;
    showSearchClear?: boolean;
    size?: Size;
    suffix?: React.ReactNode;
    treeNodeLabelProp?: string;
    validateStatus?: ValidateStatus;
    searchPosition?: typeof strings.SEARCH_POSITION_DROPDOWN | typeof strings.SEARCH_POSITION_TRIGGER;
    stopPropagation?: boolean | string;
    restTagsPopoverProps?: PopoverProps;
    expandIcon?: React.ReactNode | ((props: { onClick: (e: React.MouseEvent) => void; className: string; expanded: boolean }) => React.ReactNode);
    searchRender?: boolean | ((inputProps: InputProps & { ref: (el: SearchInputElement | null) => void }) => React.ReactNode);
    onSelect?: (selectedKey: string, selected: boolean, selectedNode: TreeNodeData) => void;
    renderSelectedItem?: ByMultiple<Multiple, RenderSelectedItemInSingle, RenderSelectedItemInMultiple>;
    triggerRender?: (props: TriggerRenderProps) => React.ReactNode;
    /**
     * Once per onFocus: the mousedown outside (native), the click or key that selects and closes, or the native
     * focusout that leaves the trigger and the dropdown
     */
    onBlur?: (e: React.MouseEvent | React.KeyboardEvent | globalThis.MouseEvent | globalThis.FocusEvent) => void;
    onChange?: (...args: OnChangeArgs<T, Multiple, WithObject>) => void;
    /**
     * Focus entering the trigger or the dropdown from outside (native focusin); moving within them does not report
     * again. A click or key that reopens after a pick closed it, and `searchAutoFocus` on mount (`null`), report it too
     */
    onFocus?: (e: React.MouseEvent | React.KeyboardEvent | globalThis.FocusEvent | null) => void;
    /** Called when the dropdown opens or closes; Select, Cascader and AutoComplete call it `onDropdownVisibleChange` */
    onVisibleChange?: (isVisible: boolean) => void;
    onClear?: (e: React.MouseEvent) => void;
    /** Only with multiple + searchPosition="trigger" */
    triggerTagWrap?: boolean;
    ref?: React.Ref<TreeSelectHandle>;
}

interface TreeSelectBodyProps extends Omit<TreeSelectProps<TreeSelectNodeValue, boolean, boolean>, 'onChange'> {
    onChange?: Bivariant<OnChangeArgs<TreeSelectNodeValue, boolean, boolean>>;
}

export type OverrideCommonState = 'keyEntities' | 'treeData' | 'disabledKeys' | 'flattenNodes';

export interface TreeSelectState extends Omit<BasicTreeSelectInnerData, OverrideCommonState | 'prevProps'>, Pick<TreeState, OverrideCommonState> {
    prevProps: TreeSelectBodyProps;
}

const prefixcls = cssClasses.PREFIX;
const prefixTree = cssClasses.PREFIX_TREE;

const defaultProps = {
    borderless: false,
    searchPosition: strings.SEARCH_POSITION_DROPDOWN,
    arrowIcon: <IconChevronDown />,
    autoExpandParent: false,
    autoAdjustOverflow: true,
    stopPropagation: true,
    motion: true,
    motionExpand: true,
    expandAll: false,
    disableStrictly: false,
    multiple: false,
    remote: false,
    filterTreeNode: false,
    size: 'default',
    treeNodeFilterProp: 'label',
    onChangeWithObject: false,
    treeNodeLabelProp: 'label',
    dropdownMatchSelectWidth: true,
    defaultOpen: false,
    showSearchClear: true,
    showClear: false,
    expandAction: false,
    clickToHide: true,
    searchAutoFocus: false,
    checkRelation: 'related',
    showRestTagsPopover: false,
    restTagsPopoverProps: {},
    clickTriggerToHide: true,
    autoMergeValue: true,
    triggerTagWrap: false,
} satisfies Partial<TreeSelectBodyProps>;

function getVirtualItemKey(index: number, data: Record<string, any>) {
    return data.visibleOptions[index].key;
}

export default function TreeSelect<T extends TreeSelectNodeValue = TreeSelectNodeValue, Multiple extends boolean | undefined = undefined, WithObject extends boolean | undefined = undefined>(rawProps: TreeSelectProps<T, Multiple, WithObject>) {
    const bodyProps: TreeSelectBodyProps = rawProps;
    const props = useDefaultProps('TreeSelect', withInputGroup(bodyProps, useInputGroupInScope()), defaultProps);

    const {
        ref,
        'aria-describedby': ariaDescribedby,
        'aria-errormessage': ariaErrormessage,
        'aria-invalid': ariaInvalid,
        'aria-labelledby': ariaLabelledby,
        'aria-required': ariaRequired,
        'aria-label': ariaLabel,
        motion,
        arrowIcon,
        autoAdjustOverflow,
        clickToHide,
        clearIcon,
        defaultOpen,
        classNames,
        dropdownMatchSelectWidth,
        styles,
        insetLabel,
        insetLabelId,
        maxTagCount,
        motionExpand,
        outerBottomSlot,
        outerTopSlot,
        placeholder,
        prefix,
        position,
        searchAutoFocus,
        searchPlaceholder,
        showSearchClear,
        size,
        suffix,
        treeNodeLabelProp,
        validateStatus,
        searchPosition,
        stopPropagation,
        restTagsPopoverProps,
        expandIcon,
        searchRender,
        onSelect,
        renderSelectedItem: propRenderSelectedItem,
        triggerRender,
        onBlur,
        onChange,
        onFocus,
        onVisibleChange,
        onClear,
        autoMergeValue,
        triggerTagWrap,
        renderFullLabel,
        renderLabel,
        defaultValue,
        emptyContent,
        filterTreeNode,
        style,
        treeData,
        value,
        onExpand,
        keyMaps,
        showLine,
        virtualize,
        autoExpandParent,
        className,
        defaultExpandAll,
        defaultExpandedKeys,
        disabled,
        expandAction,
        expandedKeys,
        labelEllipsis,
        leafOnly,
        multiple,
        onChangeWithObject,
        showClear,
        showFilteredOnly,
        treeNodeFilterProp,
        expandAll,
        disableStrictly,
        checkRelation,
        preventScroll,
        borderless,
        remote,
        loadedKeys,
        showRestTagsPopover,
        clickTriggerToHide,
        loadData,
        onSearch,
        onLoad,
        ...rest
    } = props;

    const { direction } = useConfigContext();
    const { locale } = useLocale('TreeSelect');
    const { locale: treeLocale } = useLocale('Tree');
    const prefixNode = useUnwrappedLazy(prefix);
    const insetLabelNode = useUnwrappedLazy(insetLabel);
    const suffixNode = useUnwrappedLazy(suffix);

    const triggerRef = useRef<HTMLDivElement>(null);
    const optionContainerEl = useRef<HTMLDivElement>(null);
    const inputRef = useRef<SearchInputElement | null>(null);
    const tagInputRef = useRef<TagInputHandle>(null);
    const listRef = useRef<VirtualListHandle>(null);
    const renderedRows = useRef<FlattenNode[]>([]);
    const treeId = useId();
    const singleSearchTextId = useId();

    const [foundation, state] = useFoundation<Foundation, Adapter, TreeSelectBodyProps, TreeSelectState>(
        TreeSelectFoundation,
        props,
        () => TreeSelectFoundation.getInitialState(props) as TreeSelectState,
        (base) => ({
            notifySelect: (selectKey, bool, node) => base.getProps().onSelect?.(selectKey, bool, node),
            notifySearch: (input, filteredExpandedKeys, filteredNodes) => base.getProps().onSearch?.(input, filteredExpandedKeys, filteredNodes),
            notifyLoad: (newLoadedKeys, data) => base.getProps().onLoad?.(newLoadedKeys, data),
            notifyClear: (e) => base.getProps().onClear?.(e),
            notifyVisibleChange: (visible) => base.getProps().onVisibleChange?.(visible),
            notifyChange: (value, node, e) => base.getProps().onChange?.(value, node, e),
            notifyChangeWithObject: (node, e) => base.getProps().onChange?.(node, e),
            notifyExpand: (expandedKeys, { expanded, node }) => base.getProps().onExpand?.(expandedKeys, { expanded, node }),
            notifyFocus: (e) => base.getProps().onFocus?.(e),
            notifyBlur: (e) => base.getProps().onBlur?.(e),
            focusInput: () => {
                inputRef.current?.focus({ preventScroll: base.getProps().preventScroll });
                tagInputRef.current?.focus();
            },
            focusTrigger: () => {
                if (triggerRef.current?.getAttribute('role') === 'combobox') {
                    triggerRef.current.focus();
                } else {
                    (inputRef.current ?? tagInputRef.current)?.focus();
                }
            },
            isInTrigger: (node) => node instanceof Node && Boolean(triggerRef.current?.contains(node)),
            revealRow: (_index, key) => {
                if (listRef.current) {
                    // a deferred keyword renders the row at another index; shortcut: a row not rendered yet is not
                    // scrolled to, revisit if virtual-list arrow keys get lost
                    const rendered = renderedRows.current.findIndex((node) => node.key === key);
                    if (rendered !== -1) {
                        listRef.current.scrollToItem(rendered);
                    }
                } else {
                    // inside the dropdown, not the document: one in a ShadowRoot is out of document.getElementById's reach
                    optionContainerEl.current?.querySelector(`#${CSS.escape(nodeId(treeId, key))}`)?.scrollIntoView({ block: 'nearest' });
                }
            },
        }),
        { direction }
    );

    // derived in render so new props reach the DOM in one commit; written back for the handlers, which settles
    const derived = TreeSelectFoundation.deriveState(props, state);
    const view = derived ? { ...state, ...derived } : state;

    // only a keyword change is deferred; clicks, expansion and arrow keys paint with the live state
    const deferredView = useDeferredValue(view);
    const listView = deferredView.inputValue === view.inputValue ? view : deferredView;
    const { isOpen, isFocus } = view;

    // blur comes from a click outside, so it is listened to while focused; while open the Popover reports it
    const markPressInside = useClickOutside([triggerRef, optionContainerEl], foundation.handleClickOutside, isFocus && !isOpen);

    const { inputValue, inputTriggerFocus, keyEntities } = view;
    const { flattenNodes, filteredKeys, motionKeys, motionType, inputValue: listInputValue } = listView;
    const isTriggerPositionSearch = Boolean(filterTreeNode) && searchPosition === strings.SEARCH_POSITION_TRIGGER;
    const isDropdownPositionSearch = searchPosition === strings.SEARCH_POSITION_DROPDOWN;

    // keys act on the live rows, so Enter never picks a row the keyword already filtered out; the deferred list may
    // not render the active row yet
    const activeKey = view.flattenNodes[TreeSelectFoundation.getActiveIndex(view)]?.key;
    const activeRendered = activeKey !== undefined && (listView === view || flattenNodes.some((node) => node.key === activeKey));
    const activeDescendant = activeRendered ? nodeId(treeId, activeKey) : undefined;

    // ARIA 1.2: a search input on the trigger is the combobox (`searchRender={false}` leaves single mode without
    // one, and a triggerRender replaces it); otherwise the trigger is a select-only combobox
    const inputIsCombobox = isTriggerPositionSearch && typeof triggerRender !== 'function' && (multiple || searchRender !== false);

    // the owner may clear the value while the clear button holds focus; the combobox takes it back
    const clearHandover = useFocusHandover<HTMLButtonElement>(() => (inputIsCombobox ? triggerRef.current?.querySelector('input') : triggerRef.current));

    const hasPrefix = hasContent(prefix) || hasContent(insetLabel);
    const insetLabelShown = hasContent(insetLabel) && !hasContent(prefix) && typeof triggerRender !== 'function';
    const prefixId = insetLabelId ?? (insetLabelShown ? `${treeId}-inset-label` : undefined);
    const nameProps = comboboxName(ariaLabelledby, ariaLabel, insetLabelShown ? prefixId : undefined, locale.label);

    const comboboxProps = {
        role: 'combobox',
        'aria-activedescendant': activeDescendant,
        'aria-controls': treeId,
        'aria-describedby': ariaDescribedby,
        'aria-errormessage': ariaErrormessage,
        'aria-expanded': isOpen,
        'aria-haspopup': 'tree',
        'aria-invalid': ariaInvalid,
        ...nameProps,
        'aria-required': ariaRequired,
    } as const;

    const triggerAriaProps = inputIsCombobox ? {} : { ...comboboxProps, 'aria-disabled': disabled };

    const renderSelectedItem =
        typeof propRenderSelectedItem === 'function'
            ? propRenderSelectedItem
            : (item: TreeNodeData) => ({
                  isRenderInTag: true,
                  content: TreeSelectFoundation.getNodeLabel(item, props) as React.ReactNode,
              });

    const hasValue = TreeSelectFoundation.hasValue(props, view);
    const clearable = TreeSelectFoundation.isClearable(props, view);
    const virtualized = Boolean(virtualize && Object.keys(virtualize).length);

    const contextValue: TreeContextValue = useMemo(
        () => ({
            loadData,
            treeDisabled: disabled,
            expandAction,
            onNodeRightClick: noop,
            onNodeExpand: foundation.handleNodeExpand,
            onNodeSelect: foundation.handleNodeSelect,
            onNodeCheck: foundation.handleNodeSelect,
            multiple,
            renderLabel,
            renderFullLabel,
            labelEllipsis: labelEllipsis ?? virtualized,
            classNames: { empty: classNames?.empty, item: classNames?.item, itemTitle: classNames?.itemTitle, itemSwitcher: classNames?.itemSwitcher },
            styles: { empty: styles?.empty, item: styles?.item, itemTitle: styles?.itemTitle, itemSwitcher: styles?.itemSwitcher },
        }),
        [loadData, disabled, expandAction, foundation, multiple, renderLabel, renderFullLabel, labelEllipsis, virtualized, classNames, styles]
    );

    // a callback, so passing it to a user searchRender is not a ref access during render
    const setInputRef = (el: SearchInputElement | null) => {
        inputRef.current = el;
    };

    const getNodeProps = (treeNode: FlattenNode): TreeNodeProps | null => {
        const rowProps = buildRowProps(treeNode, listView, props);
        // Node data may carry "empty", which TreeNode renders as the empty-content row
        return rowProps && ({ ...rowProps, empty: false } as TreeNodeProps);
    };

    const getNodeData = (key: string) => getTreeNodeData(key, keyEntities, props);

    const getRenderTextInSingle = () => TreeSelectFoundation.getRenderTextInSingle(props, view);

    const isShownText = (text: React.ReactNode) => Boolean(text) || text === 0;

    // focus enters the dropdown through its search input or a field in a slot, and the dropdown is not a DOM
    // descendant of the trigger, so containment is checked against its popup layer
    const handleFocusLeave = (e: React.FocusEvent) => {
        const target = e.relatedTarget;
        const inside = target instanceof Node && (Boolean(triggerRef.current?.contains(target)) || Boolean(optionContainerEl.current?.closest('[popover]')?.contains(target)));
        if (!inside) {
            foundation.handleFocusLeave(e.nativeEvent);
        }
    };

    const removeTag = (removedKey: TreeNodeData['key']) => foundation.removeTag(removedKey);

    const search = (input: string) => foundation.search(input);

    const handleClear = (e: React.MouseEvent) => {
        e?.stopPropagation();
        foundation.handleClear(e);
    };

    const renderInput = () => {
        const inputcls = clsx({
            [`${prefixTree}-input`]: isDropdownPositionSearch,
            [`${prefixcls}-inputTrigger`]: !isDropdownPositionSearch,
        });
        const baseInputProps = {
            value: inputValue,
            className: inputcls,
            preventScroll,
            onChange: (input: string) => search(input),
        };
        const inputDropdownProps = {
            showClear: showSearchClear,
            prefix: <IconSearch />,
        };
        const inputTriggerProps = {
            autoFocus: searchAutoFocus,
            onFocus: (e?: React.FocusEvent) => foundation.handleInputTriggerFocus(e),
            onBlur: (e?: React.FocusEvent) => foundation.handleInputTriggerBlur(e),
            disabled,
            size,
        };
        const realInputProps = isDropdownPositionSearch ? inputDropdownProps : inputTriggerProps;
        const describedby = joinIds(ariaDescribedby, inputValue ? undefined : singleSearchTextId);
        const inputA11yProps = isDropdownPositionSearch
            ? // a search field over the trigger's tree, not a second combobox (React Aria Autocomplete pattern)
              ({
                  'aria-activedescendant': activeDescendant,
                  'aria-autocomplete': 'list',
                  'aria-controls': treeId,
                  'aria-label': locale.filter,
              } as const)
            : ({
                  ...comboboxProps,
                  'aria-autocomplete': 'list',
                  // the input is empty until typing, so the selected text is exposed as the description
                  'aria-describedby': describedby,
              } as const);
        const wrapperCls = clsx(
            {
                [`${prefixTree}-search-wrapper`]: isDropdownPositionSearch,
                [`${prefixcls}-triggerSingleSearch-wrapper`]: !isDropdownPositionSearch && !multiple,
                [`${prefixcls}-triggerSingleSearch-upper`]: !isDropdownPositionSearch && inputTriggerFocus,
            },
            isDropdownPositionSearch && classNames?.search
        );
        if (searchRender === false) {
            return null;
        }
        const inputPlaceholder = isDropdownPositionSearch ? searchPlaceholder || locale.searchPlaceholder : '';
        return (
            <div className={wrapperCls} style={isDropdownPositionSearch ? styles?.search : undefined}>
                {typeof searchRender === 'function' ? (
                    searchRender({
                        ...inputA11yProps,
                        ...realInputProps,
                        ...baseInputProps,
                        placeholder: inputPlaceholder,
                        ref: setInputRef,
                    })
                ) : (
                    // global Input defaults must not add a clear button or adornments; realInputProps sets the dropdown's own
                    <Input
                        ref={setInputRef}
                        {...inputA11yProps}
                        classNames={{ input: isDropdownPositionSearch ? undefined : classNames?.input }}
                        styles={{ input: isDropdownPositionSearch ? undefined : styles?.input }}
                        placeholder={inputPlaceholder}
                        addonAfter={null}
                        addonBefore={null}
                        insetLabel={null}
                        showClear={false}
                        prefix={null}
                        suffix={null}
                        {...baseInputProps}
                        {...realInputProps}
                    />
                )}
            </div>
        );
    };

    const renderSingleTriggerSearchItem = () => {
        const renderText = getRenderTextInSingle();
        const shown = isShownText(renderText);
        const spanCls = clsx(
            `${prefixcls}-selection-TriggerSearchItem`,
            {
                [`${prefixcls}-selection-TriggerSearchItem-placeholder`]: (inputTriggerFocus || !shown) && !disabled,
                [`${prefixcls}-selection-TriggerSearchItem-disabled`]: disabled,
            },
            !shown && classNames?.placeholder
        );
        return (
            <span id={singleSearchTextId} className={spanCls} style={shown ? undefined : styles?.placeholder} onClick={foundation.onClickSingleTriggerSearchItem}>
                {shown ? renderText : placeholder}
            </span>
        );
    };

    const renderArrow = () => {
        if (!arrowIcon) {
            return null;
        }
        return (
            <div className={clsx(`${prefixcls}-arrow`, classNames?.arrow)} style={styles?.arrow} x-semi-prop="arrowIcon">
                {arrowIcon}
            </div>
        );
    };

    const renderTreeNode = (treeNode: FlattenNode, _ind?: number, nodeStyle?: React.CSSProperties) => {
        const nodeProps = getNodeProps(treeNode);
        if (!nodeProps) {
            return null;
        }
        // the jsx runtime wants key outside spread props
        const { key: nodeKey, ...restNodeProps } = nodeProps;
        return <TreeNode key={nodeKey} {...restNodeProps} id={nodeId(treeId, nodeKey)} style={nodeStyle} expandIcon={expandIcon} focused={nodeKey === activeKey} showLine={showLine} />;
    };

    const renderNodeList = () => {
        if (!virtualize || Object.keys(virtualize).length === 0) {
            return (
                <NodeList
                    flattenList={listView.cachedFlattenNodes}
                    flattenNodes={flattenNodes}
                    motionKeys={motionKeys}
                    motionType={motionType}
                    // a search hit has empty motionKeys but non-empty filteredKeys; tell it from ordinary motionKeys
                    searchTargetIsDeep={props.expandedKeys !== undefined && motionExpand && motionKeys.size === 0 && filteredKeys.size > 0}
                    renderTreeNode={renderTreeNode}
                />
            );
        }
        return (
            <AutoSizer defaultHeight={virtualize.height} defaultWidth={virtualize.width}>
                {({ height, width }) => (
                    <VirtualList
                        ref={listRef}
                        className={`${prefixTree}-virtual-list`}
                        style={{ direction }}
                        tabIndex={-1}
                        height={height as number}
                        itemCount={flattenNodes.length}
                        itemData={{ visibleOptions: flattenNodes, renderOption: renderTreeNode }}
                        itemKey={getVirtualItemKey}
                        itemSize={virtualize.itemSize}
                        width={width}
                    >
                        {VirtualRow}
                    </VirtualList>
                )}
            </AutoSizer>
        );
    };

    const renderEmpty = () => {
        if (emptyContent === null) {
            return null;
        }
        return <TreeNode empty emptyContent={emptyContent || treeLocale.emptyText} />;
    };

    const renderTree = () => {
        const searchNoRes = Boolean(listInputValue) && !filteredKeys.size;
        const noData = flattenNodes.length === 0 || (showFilteredOnly && searchNoRes);
        const listCls = clsx(`${prefixTree}-option-list ${prefixTree}-option-list-block`, {
            [`${prefixTree}-option-list-hidden`]: emptyContent === null && noData,
        });
        return (
            <TreeContext value={contextValue}>
                <div className={clsx(`${prefixTree}-wrapper`)}>
                    {outerTopSlot}
                    {!outerTopSlot && filterTreeNode && isDropdownPositionSearch && renderInput()}
                    {noData ? (
                        // the combobox's aria-controls needs an element while there is no tree
                        <div id={treeId} className={clsx(listCls, classNames?.list)} style={styles?.list} role="none">
                            {renderEmpty()}
                        </div>
                    ) : (
                        <div
                            id={treeId}
                            className={clsx(listCls, classNames?.list)}
                            style={styles?.list}
                            // the combobox's name source, never the combobox itself: accname would read its value
                            {...nameProps}
                            aria-multiselectable={Boolean(multiple)}
                            role="tree"
                        >
                            {renderNodeList()}
                        </div>
                    )}
                    {outerBottomSlot}
                </div>
            </TreeContext>
        );
    };

    const content = (
        <div
            ref={optionContainerEl}
            className={clsx(`${prefixcls}-popover`, classNames?.dropdown)}
            style={styles?.dropdown}
            onBlur={handleFocusLeave}
            onFocus={(e) => foundation.handleTriggerFocus(e.nativeEvent)}
            onKeyDown={(e) => {
                foundation.handleRowKeyDown(e);
                foundation.handleKeyDown(e);
            }}
            // a press would focus the popup, which is hidden on close and drops the focus to body; the focus stays on
            // the trigger or the search input. A text field in a slot still takes the focus.
            onMouseDown={(e) => {
                if (!isTextEditor(e.target)) {
                    e.preventDefault();
                }
            }}
        >
            {renderTree()}
        </div>
    );

    const renderTagList = (triggerRenderKeys: string[]) => {
        const tagList: Array<React.ReactNode> = [];
        triggerRenderKeys.forEach((key: TreeNodeData['key'], index) => {
            const item = getNodeData(key);
            if (!item) {
                return;
            }
            const onClose = (_tagContent: any, e: React.MouseEvent | React.KeyboardEvent) => {
                if (e && typeof e.preventDefault === 'function') {
                    e.preventDefault();
                }
                removeTag(key);
            };
            const { content, isRenderInTag } = (renderSelectedItem as RenderSelectedItemInMultiple)(item, {
                index,
                onClose,
            });
            if (content == null) {
                return;
            }
            const tag: Partial<TagProps> = {
                closable: TreeSelectFoundation.isTagClosable(key, props, view),
                color: 'white',
                visible: true,
                onClose,
                size: size === 'small' ? 'small' : 'large',
                className: classNames?.tag,
                style: styles?.tag,
            };
            if (isRenderInTag) {
                tagList.push(
                    <Tag key={`tag-${key}-${index}`} {...tag}>
                        {content}
                    </Tag>
                );
            } else {
                tagList.push(content);
            }
        });
        return tagList;
    };

    const renderTagItem = (key: string, idx: number) => {
        const item = getNodeData(key);
        if (!item) {
            return null;
        }
        const tagCls = clsx(
            `${prefixcls}-selection-tag`,
            {
                [`${prefixcls}-selection-tag-disabled`]: disabled,
            },
            classNames?.tag
        );
        const onClose = (_tagChildren: React.ReactNode, e: React.MouseEvent | React.KeyboardEvent) => {
            e.preventDefault();
            removeTag(key);
        };
        const tagProps: Partial<TagProps> = {
            size: size === 'small' ? 'small' : 'large',
            color: 'white',
            className: tagCls,
            style: styles?.tag,
            closable: TreeSelectFoundation.isTagClosable(key, props, view),
            onClose,
        };
        const { content, isRenderInTag } = (renderSelectedItem as RenderSelectedItemInMultiple)(item, {
            index: idx,
            onClose,
        });
        if (isRenderInTag) {
            return (
                <Tag key={`tag-${getValueOrKey(item, keyMaps)}-${idx}`} {...tagProps}>
                    {content}
                </Tag>
            );
        }
        return content;
    };

    const renderTagInput = (triggerRenderKeys: string[]) => (
        // dropdown search is focused on open instead: autofocus in the off-screen popup scrolls the page to top
        <TagInput
            ref={tagInputRef}
            {...comboboxProps}
            classNames={{ input: classNames?.input }}
            styles={{ input: styles?.input }}
            aria-autocomplete="list"
            autoFocus={isTriggerPositionSearch ? searchAutoFocus : undefined}
            disabled={disabled}
            placeholder={placeholder}
            value={triggerRenderKeys}
            // the trigger draws its own clear button and adornments, and its search text only becomes a search: global
            // TagInput defaults must not add them, drag handles or add-on-blur tags
            addOnBlur={false}
            draggable={false}
            expandRestTagsOnClick={false}
            inputValue={inputValue}
            insetLabel={null}
            maxTagCount={maxTagCount}
            preventScroll={preventScroll}
            restTagsPopoverProps={restTagsPopoverProps}
            showClear={false}
            showRestTagsPopover={showRestTagsPopover}
            size={size}
            prefix={null}
            renderTagItem={(itemKey, index) => renderTagItem(itemKey, index)}
            suffix={null}
            onInputChange={(v) => search(v)}
            onRemove={(itemKey) => removeTag(itemKey)}
        />
    );

    const renderSelectContent = (triggerRenderKeys: string[]) => {
        if (isTriggerPositionSearch) {
            return multiple ? (
                renderTagInput(triggerRenderKeys)
            ) : (
                <>
                    {renderInput()}
                    {!inputValue && renderSingleTriggerSearchItem()}
                </>
            );
        }
        if (!multiple || !hasValue) {
            const renderText = getRenderTextInSingle();
            const shown = isShownText(renderText);
            const spanCls = clsx(
                `${prefixcls}-selection-content`,
                {
                    [`${prefixcls}-selection-placeholder`]: !shown,
                },
                !shown && classNames?.placeholder
            );
            return (
                <span className={spanCls} style={shown ? undefined : styles?.placeholder}>
                    {shown ? renderText : placeholder}
                </span>
            );
        }
        return <TagGroup maxTagCount={maxTagCount} mode="custom" popoverProps={restTagsPopoverProps} showPopover={showRestTagsPopover} size={size === 'small' ? 'small' : 'large'} tagList={renderTagList(triggerRenderKeys)} />;
    };

    const renderClearBtn = () => {
        if (!clearable) {
            return null;
        }
        return (
            <button
                ref={clearHandover}
                type="button"
                className={clsx(`${prefixcls}-clearbtn`, classNames?.clear)}
                style={styles?.clear}
                aria-label={locale.clear}
                onClick={(e) => {
                    handleClear(e);
                    if (inputIsCombobox) {
                        (inputRef.current ?? tagInputRef.current)?.focus();
                    } else {
                        triggerRef.current?.focus();
                    }
                }}
                onKeyDown={stopButtonActivationKeys}
            >
                {clearIcon || <IconClear />}
            </button>
        );
    };

    const renderSelection = () => {
        const useCustomTrigger = typeof triggerRender === 'function';
        const isEmptyTriggerSearch = isTriggerPositionSearch && !hasValue;
        const isValueTriggerSearch = isTriggerPositionSearch && hasValue;
        const triggerCls = useCustomTrigger
            ? clsx(className)
            : clsx(
                  prefixcls,
                  {
                      [`${prefixcls}-borderless`]: borderless,
                      [`${prefixcls}-focus`]: isFocus,
                      [`${prefixcls}-disabled`]: disabled,
                      [`${prefixcls}-single`]: !multiple,
                      [`${prefixcls}-multiple`]: multiple,
                      [`${prefixcls}-multiple-tagInput-empty`]: multiple && isEmptyTriggerSearch,
                      [`${prefixcls}-multiple-tagInput-notEmpty`]: multiple && isValueTriggerSearch,
                      [`${prefixcls}-filterable`]: filterTreeNode,
                      [`${prefixcls}-error`]: validateStatus === 'error',
                      [`${prefixcls}-warning`]: validateStatus === 'warning',
                      [`${prefixcls}-small`]: size === 'small',
                      [`${prefixcls}-large`]: size === 'large',
                      [`${prefixcls}-with-prefix`]: hasPrefix,
                      [`${prefixcls}-with-suffix`]: hasContent(suffix),
                      [`${prefixcls}-triggerTagWrap`]: triggerTagWrap && multiple && isTriggerPositionSearch,
                  },
                  className
              );
        const triggerRenderKeys = TreeSelectFoundation.getTriggerKeys(props, view);
        let inner: React.ReactNode;
        if (useCustomTrigger) {
            // class props never carried ref; a triggerRender that spreads componentProps must not grab the handle
            const componentProps = { ...props };
            delete componentProps.ref;
            inner = <Trigger disabled={disabled} placeholder={placeholder} value={triggerRenderKeys.map(getNodeData).filter(Boolean)} componentProps={componentProps} inputValue={inputValue} triggerRender={triggerRender} onClear={handleClear} onRemove={removeTag} onSearch={search} />;
        } else {
            inner = [
                <Fragment key="prefix">{hasPrefix && renderTriggerPrefix(prefixcls, prefixNode, insetLabelNode, prefixId, classNames?.prefix, styles?.prefix)}</Fragment>,
                <Fragment key="selection">
                    <div className={clsx(`${prefixcls}-selection`, classNames?.content)} style={styles?.content}>
                        {renderSelectContent(triggerRenderKeys)}
                    </div>
                </Fragment>,
                <Fragment key="suffix">{hasContent(suffix) && renderTriggerSuffix(prefixcls, suffixNode, classNames?.suffix, styles?.suffix)}</Fragment>,
                <Fragment key="clearBtn">{renderClearBtn()}</Fragment>,
                <Fragment key="arrow">{renderArrow()}</Fragment>,
            ];
        }
        return (
            <div
                {...rest}
                ref={triggerRef}
                className={triggerCls}
                style={style}
                {...triggerAriaProps}
                tabIndex={disabled || inputIsCombobox ? -1 : 0}
                onBlur={handleFocusLeave}
                onClick={(e) => {
                    rest.onClick?.(e);
                    foundation.handleClick(e);
                }}
                onFocus={(e) => foundation.handleTriggerFocus(e.nativeEvent)}
                onKeyDown={(e) => {
                    rest.onKeyDown?.(e);
                    if (!isInnerControlKey(e) && !foundation.handleRowKeyDown(e)) {
                        foundation.handleSelectionKeyDown(e);
                    }
                    foundation.handleKeyDown(e);
                }}
                onMouseDown={(e) => {
                    rest.onMouseDown?.(e);
                    // refocusing the search input clears its text, so a press elsewhere keeps focus in it
                    if (inputIsCombobox && !isTextEditor(e.target)) {
                        e.preventDefault();
                    }
                }}
                onMouseDownCapture={(e) => {
                    rest.onMouseDownCapture?.(e);
                    markPressInside(e);
                }}
            >
                {inner}
            </div>
        );
    };

    useLayoutEffect(() => {
        if (derived) {
            foundation.syncDerivedState(derived);
        }
    }, [derived, foundation]);

    useLayoutEffect(() => {
        renderedRows.current = flattenNodes;
    });

    useImperativeHandle(
        props.ref,
        () => ({
            search: (value: string) => foundation.search(value),
            close: foundation.close,
        }),
        [foundation]
    );

    return (
        <InputGroupContext value={undefined}>
            <Popover
                style={dropdownMatchSelectWidth ? { minWidth: 'var(--semi-tooltip-trigger-width)' } : undefined}
                role="presentation"
                afterClose={foundation.handleAfterClose}
                autoAdjustOverflow={autoAdjustOverflow}
                content={content}
                disableArrowKeyDown
                motion={motion}
                position={position ?? (direction === 'rtl' ? 'bottomRight' : 'bottomLeft')}
                stopPropagation={stopPropagation}
                trigger="custom"
                visible={isOpen}
                onClickOutSide={foundation.handleClickOutside}
                onEscKeyDown={foundation.close}
                onOpen={foundation.handlePopoverOpen}
            >
                {renderSelection()}
            </Popover>
        </InputGroupContext>
    );
}
