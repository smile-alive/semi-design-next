<script setup lang="ts">
    import { Comment, Text, computed, isVNode, onMounted, onUpdated, useId, useTemplateRef, type VNode } from 'vue';
    import { cssClasses, numbers } from '@fibrae/semi-foundation/components/carousel/constants';
    import CarouselFoundation, { type CarouselAdapter, type CarouselState } from '@fibrae/semi-foundation/components/carousel/foundation';
    import { formatLocale } from '@fibrae/semi-foundation/locale';
    import '@fibrae/semi-foundation/components/carousel/carousel.scss';
    import { IconChevronLeft, IconChevronRight } from '@fibrae/semi-icons-vue';
    import { type ElementProps, type EmitHandlers, semiDefault, semiGlobalDefault, useFoundation, useKeepAliveFoundation } from '../../base/index';
    import { slotNodes, type KeyedNode } from '../../utils/index';
    import useConfig from '../config-provider/use-config';
    import useLocale from '../locale/use-locale';
    import type { ArrowButton, CarouselEmits, CarouselHandle, CarouselProps, CarouselSlots } from './interface';

    type Foundation = CarouselFoundation<CarouselProps>;
    type Adapter = CarouselAdapter<CarouselProps>;

    defineOptions({ name: 'Carousel' });

    const props = withDefaults(defineProps<CarouselProps & /* @vue-ignore */ ElementProps<'div', keyof CarouselProps | EmitHandlers<CarouselEmits>>>(), {
        activeIndex: semiGlobalDefault('Carousel', 'activeIndex'),
        animation: () => semiDefault('Carousel', 'animation', 'slide'),
        arrowProps: semiGlobalDefault('Carousel', 'arrowProps'),
        arrowType: () => semiDefault('Carousel', 'arrowType', 'always'),
        autoPlay: () => semiDefault('Carousel', 'autoPlay', true),
        classNames: semiGlobalDefault('Carousel', 'classNames'),
        defaultActiveIndex: () => semiDefault('Carousel', 'defaultActiveIndex', numbers.DEFAULT_ACTIVE_INDEX),
        indicatorPosition: () => semiDefault('Carousel', 'indicatorPosition', 'center'),
        indicatorSize: () => semiDefault('Carousel', 'indicatorSize', 'small'),
        indicatorType: () => semiDefault('Carousel', 'indicatorType', 'dot'),
        showArrow: () => semiDefault('Carousel', 'showArrow', true),
        showIndicator: () => semiDefault('Carousel', 'showIndicator', true),
        slideDirection: () => semiDefault('Carousel', 'slideDirection', 'left'),
        speed: () => semiDefault('Carousel', 'speed', numbers.DEFAULT_SPEED),
        styles: semiGlobalDefault('Carousel', 'styles'),
        theme: () => semiDefault('Carousel', 'theme', 'light'),
        trigger: () => semiDefault('Carousel', 'trigger', 'click'),
    });

    const emit = defineEmits<CarouselEmits>();
    const slots = defineSlots<CarouselSlots>();

    const config = useConfig();
    const i18n = useLocale('Carousel');

    const baseId = useId();

    // Used to find the indicator tab to focus, from the root: a ref inside the slot-scoped v-for would be an array.
    const root = useTemplateRef('root');

    // The foundation asks for the slide count from timers and mount hooks, where calling the slot would warn and track
    // nothing. Rendering writes it instead: the value is derived from the slot, so the write is idempotent.
    // Limit: the count is only as fresh as the last render, which is when the slides could have changed anyway.
    let slideCount = 0;

    // Slides that arrive after mount (data still loading) start the configured autoplay, as mounting with them would.
    // A controlled carousel waits for its first switch, and a pointer under hoverToPause keeps the pause.
    let renderedCount = 0;

    const { foundation, state } = useFoundation<Foundation, Adapter, CarouselProps, CarouselState>(
        CarouselFoundation,
        props,
        (view) => CarouselFoundation.getInitialState(view),
        () => ({
            notifyChange: (activeIndex, preIndex) => {
                emit('update:activeIndex', activeIndex);
                emit('change', activeIndex, preIndex);
            },
            getSlideCount: () => slideCount,
            // scoped to this carousel's own indicator: slides may contain tabs or nested carousels
            focusTab: (index) => root.value?.querySelector<HTMLElement>(`:scope > .${indicator} [data-index="${index}"]`)?.focus(),
        }),
        { context: () => config.value }
    );

    const animateStyle = computed(() => ({
        transitionTimingFunction: 'ease',
        transitionDuration: `${props.speed}ms`,
        animationTimingFunction: 'ease',
        animationDuration: `${props.speed}ms`,
    }));

    const content = cssClasses.CAROUSEL_CONTENT;
    const indicator = cssClasses.CAROUSEL_INDICATOR;
    const arrow = cssClasses.CAROUSEL_ARROW;

    const tabId = (index: number) => `${baseId}-tab-${index}`;

    const collectSlides = (): KeyedNode[] => {
        const slides = slotNodes(slots.default?.() ?? []).filter(([node]) => node.type !== Text);
        slideCount = slides.length;
        return slides;
    };

    const currentIndex = (total: number) => CarouselFoundation.deriveActiveIndex(props, state.value, total);

    const hasIndicator = (total: number) => props.showIndicator && total > 1;

    const slideId = (slides: KeyedNode[], index: number) => (slides[index][0].props?.id as string | undefined) ?? `${baseId}-slide-${index}`;

    // What the slide receives, merged into it by <component :is>: with indicators the slides are the panels of their
    // tabs (APG tabbed carousel), otherwise named groups.
    const slideAttrs = (slides: KeyedNode[], index: number) => {
        const total = slides.length;
        const current = currentIndex(total);
        const isCurrent = index === current;
        const { animation } = props;
        const { isInit, preIndex } = state.value;
        const a11y = hasIndicator(total)
            ? { id: slideId(slides, index), role: 'tabpanel', 'aria-labelledby': tabId(index) }
            : {
                  role: 'group',
                  'aria-roledescription': i18n.value.locale.slide,
                  'aria-label': (slides[index][0].props?.['aria-label'] as string | undefined) ?? formatLocale(i18n.value.locale.slideN, { index: index + 1 }),
              };
        return {
            ...a11y,
            // hidden slides are only transparent or invisible, so take them out of focus and the a11y tree; '' because a
            // DOM without the inert property gets the attribute, where `false` would still write inert="false"
            inert: isCurrent ? undefined : '',
            style: animateStyle.value,
            class: {
                [`${content}-item-prev`]: index === (current - 1 + total) % total,
                [`${content}-item-next`]: index === (current + 1 + total) % total,
                [`${content}-item-current`]: isCurrent,
                [`${content}-item`]: true,
                [`${content}-item-active`]: isCurrent,
                [`${content}-item-slide-in`]: animation === 'slide' && !isInit && isCurrent,
                [`${content}-item-slide-out`]: animation === 'slide' && !isInit && index === preIndex,
            },
        };
    };

    // Text rendered inside a child component is invisible here; such arrows pass `aria-label` through arrowProps.
    const hasReadableText = (node: unknown): boolean => {
        if (typeof node === 'string') return node.trim() !== '';
        if (typeof node === 'number') return true;
        if (Array.isArray(node)) return node.some(hasReadableText);
        if (isVNode(node) && node.type !== Comment) {
            return (node.type !== Text && Boolean(node.props?.['aria-label'])) || hasReadableText(node.children);
        }
        return false;
    };

    // children with readable text name the button; arrowProps.*.props can set `aria-label` instead
    const arrowLabel = (slot: (() => VNode[]) | undefined, fallback: string) => (hasReadableText(slot?.()) ? undefined : fallback);

    // A caller's onClick replaces the built-in switch; class and style from the caller merge onto the built-in ones in the template
    const arrowAttrs = (own: ArrowButton['props'], builtIn: () => void) => ({ ...own, onClick: own?.onClick ?? builtIn });

    useKeepAliveFoundation(foundation);

    onMounted(() => {
        renderedCount = slideCount;
    });

    onUpdated(() => {
        const previous = renderedCount;
        renderedCount = slideCount;
        foundation.handleSlideCountChange(previous, slideCount);
    });

    defineExpose<CarouselHandle>({
        play: foundation.play,
        stop: () => {
            foundation.stopByUser();
        },
        goTo: foundation.goTo,
        prev: foundation.prev,
        next: foundation.next,
    });
</script>

<template>
    <div ref="root" :aria-roledescription="i18n.locale.carousel" :class="cssClasses.CAROUSEL" role="region" @focusin="foundation.handleFocusIn" @focusout="foundation.handleFocusOut" @mouseenter="foundation.handlePointerEnter" @mouseleave="foundation.handlePointerLeave">
        <template v-for="(slides, n) in [collectSlides()]" :key="n">
            <!-- announce a slide the user switched to, never one that rotation brought -->
            <div :aria-live="state.rotating ? 'off' : 'polite'" :class="[`${content}-${props.animation}`, content, { [`${content}-reverse`]: props.slideDirection === 'left' ? state.isReverse : !state.isReverse }, props.classNames?.content]" :style="props.styles?.content" x-semi-prop="children">
                <component :is="node" v-for="([node, key], index) in slides" :key="key" v-bind="slideAttrs(slides, index)" />
            </div>
            <div v-if="hasIndicator(slides.length)" :class="indicator">
                <div :aria-label="i18n.locale.indicators" :class="[indicator, `${indicator}-${props.indicatorType}`, `${indicator}-${props.indicatorPosition}`, props.classNames?.indicators]" role="tablist" :style="props.styles?.indicators">
                    <button
                        v-for="(_, i) in slides"
                        :id="tabId(i)"
                        :key="i"
                        :aria-controls="slideId(slides, i)"
                        :aria-label="formatLocale(i18n.locale.slideN, { index: i + 1 })"
                        :aria-selected="i === currentIndex(slides.length)"
                        :class="[`${indicator}-item`, { [`${indicator}-item-active`]: i === currentIndex(slides.length), [`${indicator}-item-${props.theme}`]: props.theme, [`${indicator}-item-${props.indicatorSize}`]: props.indicatorSize }, props.classNames?.indicator]"
                        :data-index="i"
                        role="tab"
                        :style="props.styles?.indicator"
                        :tabindex="i === currentIndex(slides.length) ? 0 : -1"
                        type="button"
                        @blur="foundation.handleIndicatorBlur"
                        @click="props.trigger === 'click' && foundation.onIndicatorChange(i)"
                        @keydown="foundation.handleKeyDown"
                        @mouseenter="props.trigger === 'hover' && foundation.onIndicatorChange(i)"
                    />
                </div>
            </div>
            <div v-if="props.showArrow && slides.length > 1" :class="[arrow, `${arrow}-${props.theme}`, { [`${arrow}-hover`]: props.arrowType === 'hover' }, props.classNames?.arrows]" :style="props.styles?.arrows">
                <!-- arrowProps goes after the built-in aria-label so that its name wins; its class and style are added to the built-in ones and its onClick replaces the built-in switch -->
                <button :aria-label="arrowLabel($slots.leftArrow, i18n.locale.prev)" :class="[`${arrow}-prev`, `${arrow}-${props.theme}`, props.classNames?.prevArrow]" :style="props.styles?.prevArrow" type="button" v-bind="arrowAttrs(props.arrowProps?.leftArrow?.props, foundation.prev)" x-semi-prop="leftArrow">
                    <slot v-if="$slots.leftArrow" name="leftArrow" />
                    <IconChevronLeft v-else size="inherit" />
                </button>
                <button :aria-label="arrowLabel($slots.rightArrow, i18n.locale.next)" :class="[`${arrow}-next`, `${arrow}-${props.theme}`, props.classNames?.nextArrow]" :style="props.styles?.nextArrow" type="button" v-bind="arrowAttrs(props.arrowProps?.rightArrow?.props, foundation.next)" x-semi-prop="rightArrow">
                    <slot v-if="$slots.rightArrow" name="rightArrow" />
                    <IconChevronRight v-else size="inherit" />
                </button>
            </div>
        </template>
    </div>
</template>
