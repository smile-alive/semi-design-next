import { type JSX, For, Show, createMemo, createUniqueId, onMount, splitProps, untrack } from 'solid-js';
import clsx from 'clsx';
import { isEqual } from 'es-toolkit';
import { cssClasses, type SliderPart } from '@fibrae/semi-foundation/components/slider/constants';
import SliderFoundation, { type SliderAdapter, type SliderProps as BasicSliderProps, type SliderState } from '@fibrae/semi-foundation/components/slider/foundation';
import { isAriaKey } from '@fibrae/semi-foundation/utils';
import '@fibrae/semi-foundation/components/slider/slider.scss';
import { type ElementProps, useDefaultProps, useFoundation } from '../../base/index';
import { autofocus, callHandler, omitFormInjected, forwardFocus, mergeRefs, mergeStyles, splitControlAttrs } from '../../utils/index';
import useConfig from '../config-provider/use-config';
import { useLocale } from '../locale';
import Tooltip from '../tooltip';
import { useSpecialTrigger } from '../tooltip/context';

const prefixCls = cssClasses.PREFIX;

export interface SliderProps extends Omit<BasicSliderProps, 'className' | 'style' | 'marks' | 'onMouseUp'>, ElementProps<'div', 'defaultValue' | 'onChange' | 'onMouseUp' | 'onFocus' | 'onBlur' | 'onKeyDown' | 'children'> {
    marks?: Record<number, string | number>;
    /** A mark's label next to the mark and, with `tooltipOnMark`, in its tooltip; called once for each place. Defaults to the label */
    renderMark?: (value: number, label: string | number) => JSX.Element;
    classNames?: Partial<Record<SliderPart, string>>;
    styles?: Partial<Record<SliderPart, JSX.CSSProperties | string>>;
    autofocus?: boolean;
    onMouseUp?: (event: PointerEvent | KeyboardEvent) => void;
    /** Attached to the `.semi-slider-wrapper` div; fires for focus on either handle */
    onFocus?: JSX.EventHandlerUnion<HTMLDivElement, FocusEvent>;
    /** Attached to the `.semi-slider-wrapper` div; fires when focus leaves both handles */
    onBlur?: JSX.EventHandlerUnion<HTMLDivElement, FocusEvent>;
    /** Attached to the handle inputs, which are the only focusable parts */
    onKeyDown?: JSX.EventHandlerUnion<HTMLInputElement, KeyboardEvent>;
}

export type { SliderState };

// the foundation types `style` as an object; here it may also be a string
type FoundationProps = Omit<SliderProps, 'style'>;
type Handle = 'min' | 'max';

const defaultProps = {
    disabled: false,
    showMarkLabel: true,
    tooltipOnMark: false,
    included: true,
    max: 100,
    min: 0,
    range: false,
    showArrow: true,
    step: 1,
    tipFormatter: (value: number) => value,
    vertical: false,
    showBoundary: false,
    verticalReverse: false,
} satisfies Partial<SliderProps>;

export default function Slider(rawProps: SliderProps) {
    const props = useDefaultProps('Slider', rawProps, defaultProps);

    const [local, others] = splitProps(omitFormInjected(props), [
        'class',
        'ref',
        'defaultValue',
        'disabled',
        'showMarkLabel',
        'included',
        'marks',
        'renderMark',
        'max',
        'min',
        'name',
        'range',
        'step',
        'tipFormatter',
        'value',
        'vertical',
        'onAfterChange',
        'onChange',
        'onMouseUp',
        'tooltipOnMark',
        'tooltipVisible',
        'showArrow',
        'showBoundary',
        'classNames',
        'styles',
        'verticalReverse',
        'aria-label',
        'aria-labelledby',
        'aria-valuetext',
        'getAriaValueText',
        'handleDot',
        'aria-describedby',
        'aria-errormessage',
        'aria-invalid',
        // the slider role supports no aria-required
        'aria-required',
        // Tooltip's tabIndex is indistinguishable from a caller's; the handle inputs are the Tab stops
        'tabIndex',
        'id',
        'autofocus',
        'onFocus',
        'onBlur',
        'onKeyDown',
        'onFocusIn',
        'onFocusOut',
        'onMouseEnter',
        'onMouseLeave',
    ]);

    // the handle inputs carry the slider role, so the remaining aria-* belong on them
    const [inputAria, rest] = splitControlAttrs(others, isAriaKey);
    const foundationProps: FoundationProps = props;

    const config = useConfig();
    const locale = useLocale('Slider');

    const generatedId = createUniqueId();
    let slider: HTMLDivElement | undefined;
    let minInput!: HTMLInputElement;
    let maxInput: HTMLInputElement | undefined;

    const registerTrigger = useSpecialTrigger(
        () => ({ disabled: local.disabled }),
        () => local.ref
    );

    const { foundation, state } = useFoundation<SliderFoundation<FoundationProps>, SliderAdapter<FoundationProps>, FoundationProps, SliderState>(
        SliderFoundation,
        props,
        (view) => SliderFoundation.getInitialState(view),
        () => ({
            getSliderNode: () => slider,
            getHandleInput: (pos) => (pos === 'min' ? minInput : maxInput),
            notifyBlur: (event) => callHandler(local.onBlur, event),
            notifyChange: (value) => props.onChange?.(value),
            notifyAfterChange: (value) => props.onAfterChange?.(value),
            notifyMouseUp: (event) => props.onMouseUp?.(event),
        }),
        { context: config }
    );

    const currentValue = createMemo(() => SliderFoundation.deriveValue(foundationProps, state()), undefined, { equals: isEqual });
    const layout = createMemo(() => SliderFoundation.getLayout(foundationProps, currentValue(), state(), config().direction), undefined, { equals: isEqual });
    const tips = createMemo(() => SliderFoundation.computeHandleVisibleVal(foundationProps, { ...state(), currentValue: currentValue() }));

    const markKeys = () => (props.marks ? Object.keys(props.marks) : []);

    const markPercent = (mark: string) => SliderFoundation.getMarkPercent(props, Number(mark));

    const markActive = (mark: string) => SliderFoundation.isMarkActive(foundationProps, currentValue(), Number(mark));

    // each call builds its own node, so the label and the tooltip never share one
    const markLabel = (mark: string) => {
        const label = local.marks?.[Number(mark)] ?? '';
        return local.renderMark ? local.renderMark(Number(mark), label) : label;
    };

    const trackStyle = (): JSX.CSSProperties | undefined => {
        const { track, startProp } = layout();
        return track && { [track.sizeProp]: track.size, [startProp]: track.start };
    };

    const renderHandle = (pos: Handle) => {
        const index = pos === 'min' ? 0 : 1;
        const handleValue = () => (props.range ? (currentValue() as number[])[index] : (currentValue() as number));
        const dot = () => (Array.isArray(local.handleDot) ? local.handleDot[index] : local.handleDot);
        const handle = () => layout().handles[pos];
        const a11y = createMemo(() =>
            SliderFoundation.getHandleA11y({
                range: props.range,
                pos,
                id: local.id,
                ariaLabel: local['aria-label'],
                ariaLabelledby: local['aria-labelledby'],
                generatedId,
                endName: pos === 'min' ? locale().locale.rangeStart : locale().locale.rangeEnd,
            })
        );
        // the native range keeps its own value after an input the slider did not apply
        const syncInput = (input: HTMLInputElement) => (input.value = String(handleValue()));

        return (
            // closeOnEsc off: the slider drives this tip, which Escape cannot hide, so the key goes on to the layer below
            <Tooltip
                class={clsx(`${cssClasses.HANDLE}-tooltip`, local.classNames?.dropdown)}
                closeOnEsc={false}
                content={tips().tipChildren[pos]}
                position="top"
                showArrow={local.showArrow}
                style={local.styles?.dropdown}
                trigger="custom"
                visible={state().isInRenderTree && (tips().tipVisible[pos] || state().focusVisibleHandle === pos)}
            >
                {(getTriggerProps) => (
                    <span
                        {...getTriggerProps({
                            // the input is the control: the wrapping Tooltip would otherwise make this span a Tab stop
                            tabIndex: -1,
                            // the tip repeats the value the input already announces
                            'aria-describedby': null,
                        })}
                        class={clsx(cssClasses.HANDLE, { [`${cssClasses.HANDLE}-clicked`]: state().chooseMovePos === pos && state().isDrag }, local.classNames?.handle)}
                        style={mergeStyles({ [layout().startProp]: handle().start, 'z-index': handle().zIndex }, local.styles?.handle)}
                        onFocusIn={props.range ? undefined : foundation.syncIsInRenderTree}
                        // keeps focus on the input rather than moving it to this span
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => foundation.onHandleEnter(pos)}
                        onMouseLeave={foundation.onHandleLeave}
                        // a single slider re-checks for a hidden container whenever its tooltip would show
                        onMouseOver={props.range ? undefined : foundation.syncIsInRenderTree}
                        onPointerDown={(event) => foundation.onHandleDown(event, pos)}
                    >
                        <input
                            ref={(node) => (pos === 'min' ? (minInput = node) : (maxInput = node))}
                            id={a11y().id}
                            name={local.name}
                            type="range"
                            class={`${cssClasses.HANDLE}-input`}
                            style={props.vertical ? { 'writing-mode': 'vertical-lr' } : undefined}
                            aria-describedby={local['aria-describedby']}
                            aria-errormessage={local['aria-errormessage']}
                            aria-invalid={local['aria-invalid']}
                            aria-label={a11y().ariaLabel}
                            aria-labelledby={a11y().ariaLabelledby}
                            aria-orientation={props.vertical ? 'vertical' : undefined}
                            aria-valuetext={local.getAriaValueText ? local.getAriaValueText(handleValue(), index) : local['aria-valuetext']}
                            // matches where the handle moves; arrows are stepped by the foundation since engines map them differently
                            dir={layout().inputDir}
                            disabled={local.disabled}
                            max={local.max}
                            min={local.min}
                            step={local.step}
                            value={handleValue()}
                            onBlur={() => foundation.onBlur(pos)}
                            onInput={(event) => {
                                foundation.handleInputChange(Number(event.currentTarget.value), pos);
                                syncInput(event.currentTarget);
                            }}
                            onFocus={(event) => foundation.onFocus(event, pos)}
                            // the handle input is the only focusable part: it hosts the consumer's handler so that it
                            // sees value keys too, and can prevent them
                            onKeyDown={(event) => {
                                callHandler(local.onKeyDown, event);
                                foundation.handleKeyDown(event, pos);
                            }}
                            onKeyUp={foundation.handleKeyUp}
                            {...inputAria}
                        />
                        <Show when={dot()}>{(handleDot) => <div class={cssClasses.HANDLE_DOT} style={{ width: handleDot().size, height: handleDot().size, 'background-color': handleDot().color }} />}</Show>
                    </span>
                )}
            </Tooltip>
        );
    };

    const markDot = (mark: string, trigger?: object) => (
        <span {...trigger} class={clsx(`${prefixCls}-dot`, { [`${prefixCls}-dot-active`]: markActive(mark) === 'active' }, local.classNames?.dot)} style={mergeStyles({ [layout().startProp]: `calc(${markPercent(mark)}% - 2px)` }, local.styles?.dot)} onClick={foundation.handleWrapClick} />
    );

    const renderSlider = () => (
        <div
            {...rest}
            // both Show branches call this inside a tracked memo; a spread props signal would recreate the whole slider
            ref={untrack(() =>
                mergeRefs(local.ref, (node: HTMLDivElement) => {
                    slider = node;
                    forwardFocus(node, () => minInput);
                    registerTrigger(node);
                })
            )}
            class={clsx(
                `${prefixCls}-wrapper`,
                {
                    [`${prefixCls}-disabled`]: local.disabled,
                    [`${cssClasses.VERTICAL}-wrapper`]: local.vertical,
                    [`${prefixCls}-reverse`]: local.vertical && local.verticalReverse,
                },
                local.class
            )}
            onFocusIn={(event) => {
                callHandler(local.onFocusIn, event);
                callHandler(local.onFocus, event);
            }}
            onFocusOut={(event) => {
                callHandler(local.onFocusOut, event);
                foundation.handleBlur(event);
            }}
            onMouseEnter={(event) => {
                callHandler(local.onMouseEnter, event);
                foundation.handleWrapperEnter();
            }}
            onMouseLeave={(event) => {
                callHandler(local.onMouseLeave, event);
                foundation.handleWrapperLeave();
            }}
        >
            <div class={clsx(`${prefixCls}-rail`, local.classNames?.rail)} style={local.styles?.rail} onClick={foundation.handleWrapClick} />
            <div class={clsx(cssClasses.TRACK, local.classNames?.track)} style={mergeStyles(trackStyle(), local.styles?.track)} onClick={foundation.handleWrapClick} />
            <Show when={markKeys().length > 0}>
                <div class={cssClasses.DOTS}>
                    <For each={markKeys()}>
                        {(mark) => (
                            <Show when={markActive(mark)}>
                                <Show when={local.tooltipOnMark} fallback={markDot(mark)}>
                                    {/* the mark tip is for the pointer only: Tooltip would otherwise make the dot a Tab stop */}
                                    <Tooltip content={markLabel(mark)}>{(getTriggerProps) => markDot(mark, getTriggerProps({ tabIndex: -1 }))}</Tooltip>
                                </Show>
                            </Show>
                        )}
                    </For>
                </div>
            </Show>
            <div>
                {renderHandle('min')}
                <Show when={props.range}>{renderHandle('max')}</Show>
            </div>
            <Show when={local.showMarkLabel && markKeys().length > 0}>
                <div class={cssClasses.MARKS + layout().reverse}>
                    <For each={markKeys()}>
                        {(mark) => (
                            <Show when={markActive(mark)}>
                                <span class={clsx(`${prefixCls}-mark${layout().reverse}`, local.classNames?.mark)} style={mergeStyles({ [layout().startProp]: `${markPercent(mark)}%` }, local.styles?.mark)} onClick={() => foundation.handleMarkClick(Number(mark))}>
                                    {markLabel(mark)}
                                </span>
                            </Show>
                        )}
                    </For>
                </div>
            </Show>
            <div class={clsx(`${prefixCls}-boundary`, { [`${prefixCls}-boundary-show`]: local.showBoundary && state().showBoundary })}>
                <span class={`${prefixCls}-boundary-min`}>{local.min}</span>
                <span class={`${prefixCls}-boundary-max`}>{local.max}</span>
            </div>
        </div>
    );

    onMount(() => autofocus(local.autofocus, minInput));

    return (
        <Show
            when={local.vertical}
            fallback={
                <div
                    class={prefixCls}
                    // an enclosing Tooltip may take this outer div as its single child
                    ref={registerTrigger}
                >
                    {renderSlider()}
                </div>
            }
        >
            {renderSlider()}
        </Show>
    );
}
