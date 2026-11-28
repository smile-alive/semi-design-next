<script lang="ts">
    import { onDestroy, untrack } from 'svelte';
    import { cssClasses, strings } from '@fibrae/semi-foundation/components/progress/constants';
    import { generateColor } from '@fibrae/semi-foundation/components/progress/generates';
    import { calcCircleGeometry, calcPercent, createPercentAnimation } from '@fibrae/semi-foundation/components/progress/utils';
    import '@fibrae/semi-foundation/components/progress/progress.scss';
    import { useDefaultProps } from '../../base/index.js';
    import { watch } from '../../hooks/index.js';
    import type { ProgressProps } from './interface.js';

    const defaults = useDefaultProps('Progress');

    let {
        classNames = defaults('classNames'),
        direction = defaults('direction', 'horizontal'),
        indeterminate = defaults('indeterminate', false),
        motion = defaults('motion', true),
        orbitStroke = defaults('orbitStroke'),
        percent = defaults('percent', 0),
        showInfo = defaults('showInfo', false),
        size = defaults('size', 'default'),
        stroke = defaults('stroke'),
        strokeGradient = defaults('strokeGradient', false),
        strokeLinecap = defaults('strokeLinecap', 'round'),
        strokeWidth = defaults('strokeWidth', 4),
        styles = defaults('styles'),
        type = defaults('type', 'line'),
        width = defaults('width'),
        format,
        ...rest
    }: ProgressProps = $props();

    // The number shown in the text, animated towards `percent`; aria-valuenow and the fill read the target
    let shown = $state(percent);

    // The watch below skips mount, so the percent it compares against must be kept for the NaN check to cover the initial value
    let previous = untrack(() => percent);

    const prefixCls = cssClasses.PREFIX;

    const animation = createPercentAnimation((value) => {
        shown = value;
    });

    const perc = $derived(calcPercent(percent));
    const percNumber = $derived(calcPercent(shown));
    const strokeColor = $derived(Array.isArray(stroke) ? generateColor(stroke, perc, strokeGradient) : stroke);
    const horizontal = $derived(direction === strings.DEFAULT_DIRECTION);

    // The indeterminate block is moved by a CSS animation, so no width or height is written and percent is ignored.
    const innerStyle = $derived.by(() => {
        if (indeterminate) return `background: ${strokeColor}; ${styles?.track ?? ''}`;
        return `background: ${strokeColor}; ${horizontal ? 'width' : 'height'}: ${perc}%; ${styles?.track ?? ''}`;
    });

    // Written after the component's own declarations so the caller's value wins; a `style:` directive would beat `styles`
    const lineRailStyle = $derived(`${orbitStroke ? `background-color: ${orbitStroke};` : ''} ${styles?.rail ?? ''}`);
    const circleRailStyle = $derived(`${orbitStroke ? `stroke: ${orbitStroke};` : ''} ${styles?.rail ?? ''}`);
    const circleTrackStyle = $derived(`${strokeColor ? `stroke: ${strokeColor};` : ''} ${styles?.track ?? ''}`);
    const diameter = $derived(width || (size === 'small' ? 24 : 72));
    const geometry = $derived(calcCircleGeometry(diameter, strokeWidth, perc, indeterminate));

    watch(
        () => percent,
        (next) => {
            animation.update(next, previous, shown, motion);
            previous = next;
        }
    );

    onDestroy(animation.stop);
</script>

{#snippet text()}
    {#if format}{@render format({ percent: percNumber })}{:else}{percNumber}%{/if}
{/snippet}

{#if type === 'line'}
    <div
        {...rest}
        aria-valuemax="100"
        aria-valuemin="0"
        aria-valuenow={indeterminate ? undefined : perc}
        class={[
            prefixCls,
            rest.class,
            horizontal ? `${prefixCls}-horizontal` : `${prefixCls}-vertical`,
            {
                [`${prefixCls}-large`]: size === 'large',
                [`${prefixCls}-indeterminate`]: indeterminate,
            },
        ]}
        role="progressbar"
    >
        <div aria-hidden="true" class={[`${prefixCls}-track`, classNames?.rail]} style={lineRailStyle}>
            <div aria-hidden="true" class={[`${prefixCls}-track-inner`, classNames?.track, { [`${prefixCls}-track-inner-indeterminate`]: indeterminate }]} style={innerStyle}></div>
        </div>
        {#if showInfo && !indeterminate}
            <div class={[`${prefixCls}-line-text`, classNames?.text]} style={styles?.text}>{@render text()}</div>
        {/if}
    </div>
{:else}
    <div {...rest} aria-valuemax="100" aria-valuemin="0" aria-valuenow={indeterminate ? undefined : perc} class={[`${prefixCls}-circle`, rest.class]} role="progressbar">
        {#key size}
            <svg aria-hidden="true" class={`${prefixCls}-circle-ring`} height={diameter} width={diameter}>
                <circle
                    aria-hidden="true"
                    class={[`${prefixCls}-circle-ring-track`, classNames?.rail]}
                    cx={geometry.center}
                    cy={geometry.center}
                    fill="transparent"
                    r={geometry.radius}
                    stroke-dasharray={`${geometry.circumference} ${geometry.circumference}`}
                    stroke-dashoffset="0"
                    stroke-linecap={strokeLinecap}
                    stroke-width={strokeWidth}
                    style={circleRailStyle}
                />
                <circle
                    aria-hidden="true"
                    class={[`${prefixCls}-circle-ring-inner`, classNames?.track, { [`${prefixCls}-circle-ring-inner-indeterminate`]: indeterminate }]}
                    cx={geometry.center}
                    cy={geometry.center}
                    fill="transparent"
                    r={geometry.radius}
                    stroke-dasharray={geometry.strokeDasharray}
                    stroke-dashoffset={geometry.strokeDashoffset}
                    stroke-linecap={strokeLinecap}
                    stroke-width={strokeWidth}
                    style={circleTrackStyle}
                />
            </svg>
        {/key}
        {#if showInfo && size !== 'small' && !indeterminate}
            <span class={[`${prefixCls}-circle-text`, classNames?.text]} style={styles?.text}>{@render text()}</span>
        {/if}
    </div>
{/if}
