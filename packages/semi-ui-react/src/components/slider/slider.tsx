import type React from 'react';
import { useId, useRef } from 'react';
import clsx from 'clsx';
import { omitBy, pickBy } from 'es-toolkit';
import { type SliderPart, cssClasses } from '@fibrae/semi-foundation/components/slider/constants';
import SliderFoundation, { type SliderAdapter, type SliderProps as BasicSliderProps, type SliderState } from '@fibrae/semi-foundation/components/slider/foundation';
import { isAriaKey } from '@fibrae/semi-foundation/utils';
import '@fibrae/semi-foundation/components/slider/slider.scss';
import { type ElementProps, useDefaultProps, useFoundation } from '../../base/index';
import { useMergedRef } from '../../hooks/index';
import { useConfigContext } from '../config-provider/context';
import useLocale from '../locale/use-locale';
import Tooltip from '../tooltip/index';

type Foundation = SliderFoundation<BasicSliderProps>;
type Adapter = SliderAdapter<BasicSliderProps>;

const prefixCls = cssClasses.PREFIX;

// the root has no role, so aria-* only reaches assistive technology on the handle inputs that carry the slider role
const isAria = (_: unknown, key: string) => isAriaKey(key);

export interface SliderProps extends BasicSliderProps, ElementProps<'div', 'defaultValue' | 'onChange' | 'onMouseUp' | 'onKeyDown'> {
    /** A mark's label; any node, rendered next to the mark and in its tooltip */
    marks?: Record<number, React.ReactNode>;
    /** Names the first handle's input, so a `<label htmlFor>` focuses the slider */
    id?: string;
    /** Attached to the `.semi-slider-wrapper` div */
    title?: string;
    /** Attached to the `.semi-slider-wrapper` div; fires for focus on either handle */
    onFocus?: React.FocusEventHandler<HTMLDivElement>;
    /** Attached to each handle's native input */
    onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
    style?: React.CSSProperties;
    classNames?: Partial<Record<SliderPart, string>>;
    styles?: Partial<Record<SliderPart, React.CSSProperties>>;
    /** Attached to the `.semi-slider-wrapper` div */
    ref?: React.Ref<HTMLDivElement>;
}

export type { SliderState };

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

    const {
        ref,
        defaultValue,
        disabled,
        showMarkLabel,
        included,
        marks,
        max,
        min,
        range,
        step,
        tipFormatter,
        value,
        vertical,
        onAfterChange,
        onChange,
        onMouseUp,
        tooltipOnMark,
        tooltipVisible,
        style,
        showArrow,
        className,
        showBoundary,
        classNames,
        styles,
        verticalReverse,
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledby,
        'aria-valuetext': ariaValueText,
        getAriaValueText,
        handleDot,
        'aria-describedby': ariaDescribedby,
        'aria-errormessage': ariaErrormessage,
        'aria-invalid': ariaInvalid,
        name,
        // the slider role supports no aria-required
        'aria-required': ariaRequired,
        tabIndex,
        id,
        autoFocus,
        validateStatus,
        insetLabel,
        insetLabelId,
        onKeyDown,
        ...others
    } = props as SliderProps &
        React.AriaAttributes & {
            tabIndex?: number;
            validateStatus?: unknown;
            insetLabel?: unknown;
            insetLabelId?: unknown;
        };

    const { locale } = useLocale('Slider');
    const context = useConfigContext();

    const generatedId = useId();
    const sliderRef = useRef<HTMLDivElement>(null);
    const minInputRef = useRef<HTMLInputElement>(null);
    const maxInputRef = useRef<HTMLInputElement>(null);

    const [foundation, state] = useFoundation<Foundation, Adapter, BasicSliderProps, SliderState>(
        SliderFoundation,
        props,
        () => SliderFoundation.getInitialState(props),
        (base) => ({
            getSliderNode: () => sliderRef.current,
            getHandleInput: (pos) => (pos === 'min' ? minInputRef.current : maxInputRef.current),
            notifyBlur: (e) => (base.getProps() as SliderProps).onBlur?.(e),
            notifyChange: (value) => base.getProps().onChange?.(value),
            notifyAfterChange: (value) => base.getProps().onAfterChange?.(value),
            notifyMouseUp: (e) => base.getProps().onMouseUp?.(e),
        }),
        context
    );

    const mergedRef = useMergedRef(ref, sliderRef);
    const { chooseMovePos, isDrag, isInRenderTree, focusVisibleHandle } = state;
    const currentValue = SliderFoundation.deriveValue(props, state);
    const layout = SliderFoundation.getLayout(props, currentValue, state, context.direction);
    const { tipVisible, tipChildren } = SliderFoundation.computeHandleVisibleVal(props, { ...state, currentValue });
    const markKeys = marks ? Object.keys(marks) : [];
    const trackStyle: React.CSSProperties = layout.track ? { [layout.track.sizeProp]: layout.track.size, [layout.startProp]: layout.track.start } : {};
    const handleAria = pickBy(others, isAria);
    const rest = omitBy(others, isAria);

    const renderHandle = (pos: 'min' | 'max') => {
        const index = pos === 'min' ? 0 : 1;
        const handleValue = range ? currentValue[index] : (currentValue as number);
        const dot = Array.isArray(handleDot) ? handleDot[index] : handleDot;
        const inputRef = pos === 'min' ? minInputRef : maxInputRef;
        const a11y = SliderFoundation.getHandleA11y({ range, pos, id, ariaLabel, ariaLabelledby, generatedId, endName: pos === 'min' ? locale.rangeStart : locale.rangeEnd });
        return (
            // closeOnEsc off: the slider drives this tip, which Escape cannot hide, so the key goes on to the layer below
            <Tooltip className={clsx(`${cssClasses.HANDLE}-tooltip`, classNames?.dropdown)} style={styles?.dropdown} closeOnEsc={false} content={tipChildren[pos]} position="top" showArrow={showArrow} trigger="custom" visible={isInRenderTree && (tipVisible[pos] || focusVisibleHandle === pos)}>
                <span
                    className={clsx(
                        cssClasses.HANDLE,
                        {
                            [`${cssClasses.HANDLE}-clicked`]: chooseMovePos === pos && isDrag,
                        },
                        classNames?.handle
                    )}
                    style={{ [layout.startProp]: layout.handles[pos].start, zIndex: layout.handles[pos].zIndex, ...styles?.handle }}
                    aria-describedby={undefined}
                    // the input is the control: the wrapping Tooltip would otherwise make this span a Tab stop
                    tabIndex={-1}
                    onFocus={range ? undefined : foundation.syncIsInRenderTree}
                    // keeps focus on the input rather than moving it to this span
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => foundation.onHandleEnter(pos)}
                    onMouseLeave={foundation.onHandleLeave}
                    // a single slider re-checks for a hidden container whenever its tooltip would show
                    onMouseOver={range ? undefined : foundation.syncIsInRenderTree}
                    onPointerDown={(e) => foundation.onHandleDown(e, pos)}
                >
                    <input
                        ref={inputRef}
                        id={a11y.id}
                        name={name}
                        type="range"
                        className={`${cssClasses.HANDLE}-input`}
                        {...handleAria}
                        style={vertical ? { writingMode: 'vertical-lr' } : undefined}
                        aria-describedby={ariaDescribedby}
                        aria-errormessage={ariaErrormessage}
                        aria-invalid={ariaInvalid}
                        aria-label={a11y.ariaLabel}
                        aria-labelledby={a11y.ariaLabelledby}
                        aria-orientation={vertical ? 'vertical' : undefined}
                        aria-valuetext={getAriaValueText ? getAriaValueText(handleValue, index) : ariaValueText}
                        // one Tab stop lands first: the start handle
                        autoFocus={pos === 'min' ? autoFocus : undefined}
                        // matches where the handle moves; arrows are stepped by the foundation since engines map them differently
                        dir={layout.inputDir}
                        disabled={disabled}
                        max={max}
                        min={min}
                        step={step}
                        value={handleValue}
                        onBlur={() => foundation.onBlur(pos)}
                        onChange={(e) => foundation.handleInputChange(Number(e.target.value), pos)}
                        onFocus={(e) => foundation.onFocus(e, pos)}
                        // the handle input is the only focusable part: it hosts the consumer's handler so that it
                        // sees value keys too, and can prevent them
                        onKeyDown={(e) => {
                            onKeyDown?.(e);
                            foundation.handleKeyDown(e, pos);
                        }}
                        onKeyUp={foundation.handleKeyUp}
                    />
                    {dot && (
                        <div
                            className={cssClasses.HANDLE_DOT}
                            style={{
                                ...(dot.size ? { width: dot.size, height: dot.size } : {}),
                                ...(dot.color ? { backgroundColor: dot.color } : {}),
                            }}
                        />
                    )}
                </span>
            </Tooltip>
        );
    };

    const slider = (
        <div
            {...rest}
            ref={mergedRef}
            className={clsx(
                `${prefixCls}-wrapper`,
                {
                    [`${prefixCls}-disabled`]: disabled,
                    [`${cssClasses.VERTICAL}-wrapper`]: vertical,
                    [`${prefixCls}-reverse`]: vertical && verticalReverse,
                },
                className
            )}
            style={style}
            onBlur={foundation.handleBlur}
            onMouseEnter={foundation.handleWrapperEnter}
            onMouseLeave={foundation.handleWrapperLeave}
        >
            <div className={clsx(`${prefixCls}-rail`, classNames?.rail)} style={styles?.rail} onClick={foundation.handleWrapClick} />
            <div className={clsx(cssClasses.TRACK, classNames?.track)} style={{ ...trackStyle, ...styles?.track }} onClick={foundation.handleWrapClick} />
            {markKeys.length > 0 && (
                <div className={cssClasses.DOTS}>
                    {markKeys.map((mark) => {
                        const activeResult = SliderFoundation.isMarkActive(props, currentValue, Number(mark));
                        if (!activeResult) {
                            return null;
                        }
                        const dotDOM = (
                            <span
                                key={mark}
                                className={clsx(
                                    `${prefixCls}-dot`,
                                    {
                                        [`${prefixCls}-dot-active`]: activeResult === 'active',
                                    },
                                    classNames?.dot
                                )}
                                style={{ [layout.startProp]: `calc(${SliderFoundation.getMarkPercent(props, Number(mark))}% - 2px)`, ...styles?.dot }}
                                // Tooltip would otherwise inject tabIndex 0
                                tabIndex={-1}
                                onClick={foundation.handleWrapClick}
                            />
                        );
                        return tooltipOnMark ? (
                            <Tooltip key={mark} content={marks[mark]}>
                                {dotDOM}
                            </Tooltip>
                        ) : (
                            dotDOM
                        );
                    })}
                </div>
            )}
            <div>
                {renderHandle('min')}
                {range && renderHandle('max')}
            </div>
            {showMarkLabel && markKeys.length > 0 && (
                <div className={cssClasses.MARKS + layout.reverse}>
                    {markKeys.map((mark) =>
                        SliderFoundation.isMarkActive(props, currentValue, Number(mark)) ? (
                            <span key={mark} className={clsx(`${prefixCls}-mark${layout.reverse}`, classNames?.mark)} style={{ [layout.startProp]: `${SliderFoundation.getMarkPercent(props, Number(mark))}%`, ...styles?.mark }} onClick={() => foundation.handleMarkClick(Number(mark))}>
                                {marks[mark]}
                            </span>
                        ) : null
                    )}
                </div>
            )}
            <div
                className={clsx(`${prefixCls}-boundary`, {
                    [`${prefixCls}-boundary-show`]: showBoundary && state.showBoundary,
                })}
            >
                <span className={`${prefixCls}-boundary-min`}>{min}</span>
                <span className={`${prefixCls}-boundary-max`}>{max}</span>
            </div>
        </div>
    );

    return vertical ? slider : <div className={prefixCls}>{slider}</div>;
}
