import { children } from 'solid-js';
import { isServer } from 'solid-js/web';
import clsx from 'clsx';
import { cssClasses } from '@fibrae/semi-foundation/components/carousel/constants';
import { IconChevronLeft, IconChevronRight } from '@fibrae/semi-icons-solid';
import { callHandler, mergeStyles, serverHtml } from '../../utils/index';
import useLocale from '../locale/use-locale';
import type { CarouselArrowProps } from './interface';

// Arrow content is resolved to DOM, so text rendered by a child component counts too
function hasReadableText(node: unknown) {
    if (typeof node === 'string') {
        return node.trim() !== '';
    }
    if (typeof node === 'number') {
        return true;
    }
    if (Array.isArray(node)) {
        return node.some(hasReadableText);
    }
    if (isServer) {
        // the server's markup is an HTML string: any aria-label in it, or text left once tags and markers are gone
        const html = serverHtml(node) ?? '';
        return /\baria-label=/.test(html) || html.replace(/<!--[\s\S]*?-->|<[^>]*>/g, '').trim() !== '';
    }
    if (node instanceof Text) {
        return (node.textContent ?? '').trim() !== '';
    }
    if (node instanceof Element) {
        return node.hasAttribute('aria-label') || [...node.childNodes].some(hasReadableText);
    }
    return false;
}

export default function CarouselArrow(props: CarouselArrowProps) {
    const locale = useLocale('Carousel');

    const left = children(() => props.leftArrow);
    const right = children(() => props.rightArrow);

    const themeCls = () => ({ [`${cssClasses.CAROUSEL_ARROW}-${props.theme}`]: props.theme });

    return (
        <div
            class={clsx(
                cssClasses.CAROUSEL_ARROW,
                themeCls(),
                {
                    [`${cssClasses.CAROUSEL_ARROW}-hover`]: props.type === 'hover',
                },
                props.classNames?.arrows
            )}
            style={props.styles?.arrows}
        >
            <button
                type="button"
                aria-label={hasReadableText(left()) ? undefined : locale().locale.prev}
                {...props.arrowProps?.leftArrow?.props}
                class={clsx(`${cssClasses.CAROUSEL_ARROW}-prev`, themeCls(), props.classNames?.prevArrow, props.arrowProps?.leftArrow?.props?.class)}
                style={mergeStyles(props.styles?.prevArrow, props.arrowProps?.leftArrow?.props?.style)}
                onClick={(event) => (props.arrowProps?.leftArrow?.props?.onClick ? callHandler(props.arrowProps.leftArrow.props.onClick, event) : props.prev())}
                x-semi-prop="leftArrow"
            >
                {left() === undefined ? <IconChevronLeft size="inherit" /> : left()}
            </button>
            <button
                type="button"
                aria-label={hasReadableText(right()) ? undefined : locale().locale.next}
                {...props.arrowProps?.rightArrow?.props}
                class={clsx(`${cssClasses.CAROUSEL_ARROW}-next`, themeCls(), props.classNames?.nextArrow, props.arrowProps?.rightArrow?.props?.class)}
                style={mergeStyles(props.styles?.nextArrow, props.arrowProps?.rightArrow?.props?.style)}
                onClick={(event) => (props.arrowProps?.rightArrow?.props?.onClick ? callHandler(props.arrowProps.rightArrow.props.onClick, event) : props.next())}
                x-semi-prop="rightArrow"
            >
                {right() === undefined ? <IconChevronRight size="inherit" /> : right()}
            </button>
        </div>
    );
}
