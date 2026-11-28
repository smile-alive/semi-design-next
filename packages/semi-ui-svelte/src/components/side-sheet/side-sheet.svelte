<script lang="ts">
    import { onMount, tick, untrack } from 'svelte';
    import { isNil, omitBy } from 'es-toolkit';
    import { cssClasses } from '@fibrae/semi-foundation/components/side-sheet/constants';
    import SideSheetFoundation, { type SideSheetAdapter, type SideSheetProps as SideSheetBaseProps, type SideSheetState } from '@fibrae/semi-foundation/components/side-sheet/side-sheet-foundation';
    import { toCssLength } from '@fibrae/semi-foundation/utils';
    import '@fibrae/semi-foundation/components/side-sheet/side-sheet.scss';
    import { IconClose } from '@fibrae/semi-icons-svelte';
    import { useDefaultProps, useFoundation } from '../../base/index.js';
    import { useOverlayResources, watch } from '../../hooks/index.js';
    import { Portal } from '../../internal/index.js';
    import { isAriaKey, splitControlAttrs } from '../../utils/index.js';
    import { getConfigContext } from '../config-provider/context.js';
    import IconButton from '../icon-button/icon-button.svelte';
    import useLocale from '../locale/use-locale.svelte.js';
    import type { SideSheetProps } from './interface.js';

    type Foundation = SideSheetFoundation<SideSheetBaseProps>;
    type Adapter = SideSheetAdapter<SideSheetBaseProps>;

    const defaults = useDefaultProps('SideSheet');

    // No fallback on `visible`: a bound `undefined` would throw with one, and undefined means closed
    let {
        afterVisibleChange,
        canVerticalSetWidth = defaults('canVerticalSetWidth'),
        classNames = defaults('classNames'),
        closable = defaults('closable', true),
        closeIcon = defaults('closeIcon'),
        closeOnEsc = defaults('closeOnEsc', false),
        disableScroll = defaults('disableScroll', true),
        footer = defaults('footer'),
        getPopupContainer = defaults('getPopupContainer'),
        height = defaults('height'),
        keepDOM = defaults('keepDOM', false),
        mask = defaults('mask', true),
        maskClosable = defaults('maskClosable', true),
        motion = defaults('motion', true),
        onCancel,
        placement = defaults('placement', 'right'),
        size = defaults('size', 'small'),
        style = defaults('style'),
        styles = defaults('styles'),
        title = defaults('title'),
        visible = $bindable(),
        width = defaults('width'),
        zIndex = defaults('zIndex', 1000),
        children: body,
        ...rest
    }: SideSheetProps = $props();

    const config = getConfigContext();
    const locale = useLocale('SideSheet');

    const uid = $props.id();
    let rootEl = $state.raw<HTMLDivElement | null>(null);
    let dialogEl = $state.raw<HTMLDivElement | null>(null);
    let displayNone = $state(true);
    let animating = $state<'show' | 'hide'>();
    let started = false;

    const prefix = cssClasses.PREFIX;
    const hidden = $derived(visible ? false : !motion || displayNone);
    const shouldRender = $derived(Boolean(visible) || keepDOM || (motion && !hidden));
    const hasTitle = $derived(typeof title === 'string' ? title !== '' : Boolean(title));
    const sheetSize = $derived(SideSheetFoundation.getSheetSize({ placement, canVerticalSetWidth, width, height, mask }));
    const attrs = $derived(splitControlAttrs(omitBy(rest, isNil), isAriaKey));
    const horizontal = $derived(placement === 'top' || placement === 'bottom');
    const maskAnimation = $derived(animating ? `${prefix}-animation-mask_${animating}` : undefined);
    const dialogAnimation = $derived(animating ? `${prefix}-animation-content_${animating}_${placement}` : undefined);

    const foundationProps: SideSheetBaseProps = {
        get closeOnEsc() {
            return closeOnEsc;
        },
        get disableScroll() {
            return disableScroll;
        },
        get visible() {
            return visible;
        },
        get mask() {
            return mask;
        },
        get getPopupContainer() {
            return getPopupContainer ?? config.getPopupContainer;
        },
    };

    const { foundation } = useFoundation<Foundation, Adapter, SideSheetBaseProps, SideSheetState>(
        SideSheetFoundation,
        foundationProps,
        () => SideSheetFoundation.getInitialState(),
        () => ({
            notifyCancel: (event) => {
                visible = false;
                onCancel?.(event);
            },
            notifyAfterVisibleChange: (isVisible) => afterVisibleChange?.(isVisible),
            getRoot: () => rootEl,
            getDialog: () => dialogEl,
        })
    );

    // aria-* go to the dialog (F12); the title names it unless the caller does, since a generated reference would
    // shadow aria-label. `attrs` drops attributes bound to undefined, which count as unset and keep these defaults.
    const dialogAttrs = (inBody: boolean) => ({
        'aria-labelledby': !attrs.control['aria-label'] && hasTitle ? `${uid}-title` : undefined,
        'aria-modal': SideSheetFoundation.isModal({ mask, inBody }) ? true : undefined,
        ...attrs.control,
    });

    const onMaskClick = (event: MouseEvent) => {
        if (maskClosable) {
            foundation.handleCancel(event);
        }
    };

    const onClose = (event: MouseEvent) => foundation.handleCancel(event);

    // animation events bubble; a descendant's animation is not the sheet's. A multi-part exit animation fires one event per part, so the sheet waits for the last
    const onAnimationEnd = (event: AnimationEvent & { currentTarget: HTMLElement }) => {
        if (event.target === event.currentTarget && !event.currentTarget.getAnimations().some((animation) => 'animationName' in animation && animation.playState === 'running')) {
            endAnimation();
        }
    };

    const endAnimation = () => {
        if (animating === 'hide') {
            displayNone = true;
        }
        animating = undefined;
        foundation.handleAnimationEnd();
    };

    // Before the DOM updates, so the classes of the new run are in the first render. The initial run is the mount: shown
    // with an enter animation, or hidden without a leave one.
    $effect.pre(() => {
        const open = visible;
        untrack(() => {
            if (open) {
                displayNone = false;
                animating = motion ? 'show' : undefined;
            } else if (started) {
                animating = motion ? 'hide' : undefined;
            }
            started = true;
        });
    });

    // No animationend comes when the page cancels the animation (`animation: none`); getAnimations() flushes style, so it
    // lists the animation the class started. Transitions are excluded: they never fire animationend. The pre effect above
    // writes `animating` while the flush is running, so the class reaches the DOM in the next pass of it, after this
    // effect: the check waits for tick(), which flushes that pass.
    $effect(() => {
        const run = animating;
        const element = dialogEl;
        if (!run || !element?.isConnected) {
            return;
        }
        void tick().then(() => {
            if (animating === run && element.isConnected && !element.getAnimations().some((animation) => 'animationName' in animation)) {
                endAnimation();
            }
        });
    });

    useOverlayResources(
        foundation,
        () => visible,
        () => Boolean(dialogEl && !hidden && rootEl)
    );

    watch(
        () => hidden,
        (isHidden) => {
            foundation.handleHiddenChange(isHidden);
            // no animation ends a showing without motion
            if (!motion) {
                foundation.handleAnimationEnd();
            }
        }
    );

    onMount(() => () => foundation.handleHiddenChange(true));

    export function getRoot() {
        return rootEl;
    }
</script>

{#if shouldRender}
    <Portal {getPopupContainer} {zIndex}>
        {#snippet children({ inBody })}
            <div
                {...attrs.root}
                bind:this={rootEl}
                class={[
                    prefix,
                    `${prefix}-${placement}`,
                    rest.class,
                    {
                        [`${prefix}-popup`]: !inBody,
                        [`${prefix}-horizontal`]: horizontal,
                        [`${prefix}-hidden`]: keepDOM && hidden,
                        [`${prefix}-fixed`]: !mask,
                        [`${prefix}-size-${size}`]: !mask,
                    },
                ]}
                style:width={toCssLength(sheetSize.rootWidth)}
            >
                {#if mask}
                    <!-- Pointer-only surface: the keyboard closes the sheet with its close button and Escape -->
                    <div aria-hidden="true" class={[`${prefix}-mask`, maskAnimation, classNames?.mask]} style={styles?.mask} onclick={onMaskClick}></div>
                {/if}
                <div
                    {...dialogAttrs(inBody)}
                    bind:this={dialogEl}
                    class={[`${prefix}-inner`, `${prefix}-inner-wrap`, `${prefix}-size-${size}`, dialogAnimation, classNames?.content]}
                    role="dialog"
                    style={[style, styles?.content].filter(Boolean).join('; ') || undefined}
                    style:height={toCssLength(sheetSize.dialogHeight)}
                    style:width={toCssLength(sheetSize.dialogWidth)}
                    tabindex="-1"
                    onanimationend={onAnimationEnd}
                >
                    <div class={`${prefix}-content`}>
                        <div class={[`${prefix}-header`, classNames?.header]} style={styles?.header}>
                            {#if hasTitle}
                                <div aria-level="2" class={[`${prefix}-title`, classNames?.title]} id={`${uid}-title`} role="heading" style={styles?.title} x-semi-prop="title">
                                    {#if typeof title === 'string'}{title}{:else}{@render title?.()}{/if}
                                </div>
                            {/if}
                            {#if closable}
                                <IconButton aria-label={locale().locale.close} class={[`${prefix}-close`, classNames?.close]} size="small" style={styles?.close} theme="borderless" type="tertiary" onclick={onClose}>
                                    {#snippet icon()}
                                        {#if closeIcon}{@render closeIcon()}{:else}<IconClose />{/if}
                                    {/snippet}
                                </IconButton>
                            {/if}
                        </div>
                        <div class={[`${prefix}-body`, classNames?.body]} style={styles?.body} x-semi-prop="children">
                            {@render body?.()}
                        </div>
                        {#if footer}
                            <div class={[`${prefix}-footer`, classNames?.footer]} style={styles?.footer} x-semi-prop="footer">
                                {@render footer()}
                            </div>
                        {/if}
                    </div>
                </div>
            </div>
        {/snippet}
    </Portal>
{/if}
