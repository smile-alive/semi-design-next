import { type ReactNode, isValidElement } from 'react';
import clsx from 'clsx';
import { cssClasses } from '@fibrae/semi-foundation/components/carousel/constants';
import { IconChevronLeft, IconChevronRight } from '@fibrae/semi-icons-react';
import { useUnwrappedLazy } from '../../hooks/index';
import { REACT_LAZY_TYPE } from '../../utils/element-type';
import useLocale from '../locale/use-locale';
import type { CarouselArrowProps } from './interface';

interface LazyNode {
    $$typeof: symbol;
    _payload: unknown;
    _init: (payload: unknown) => ReactNode;
}

// Text rendered inside a child component is invisible here; such arrows pass `aria-label` through `props`.
// In dev a Server Component's nested elements arrive as lazy nodes too; `_init` returns the element, or throws the
// pending chunk, which suspends this render
function hasReadableText(node: ReactNode) {
    if ((node as Partial<LazyNode>)?.$$typeof === REACT_LAZY_TYPE) {
        const lazy = node as unknown as LazyNode;
        return hasReadableText(lazy._init(lazy._payload));
    }
    if (typeof node === 'string') {
        return node.trim() !== '';
    }
    if (typeof node === 'number') {
        return true;
    }
    if (Array.isArray(node)) {
        return node.some(hasReadableText);
    }
    if (isValidElement<{ 'aria-label'?: string; children?: ReactNode }>(node)) {
        return Boolean(node.props['aria-label']) || hasReadableText(node.props.children);
    }
    return false;
}

export default function CarouselArrow({ type, theme, prev, next, arrowProps, classNames, styles }: CarouselArrowProps) {
    const { locale } = useLocale('Carousel');
    const leftChildren = useUnwrappedLazy(arrowProps?.leftArrow?.children);
    const rightChildren = useUnwrappedLazy(arrowProps?.rightArrow?.children);

    const leftProps = arrowProps?.leftArrow?.props;
    const rightProps = arrowProps?.rightArrow?.props;
    const themeCls = { [`${cssClasses.CAROUSEL_ARROW}-${theme}`]: theme };

    return (
        <div
            className={clsx(
                cssClasses.CAROUSEL_ARROW,
                themeCls,
                {
                    [`${cssClasses.CAROUSEL_ARROW}-hover`]: type === 'hover',
                },
                classNames?.arrows
            )}
            style={styles?.arrows}
        >
            <button
                type="button"
                aria-label={hasReadableText(leftChildren) ? undefined : locale.prev}
                {...leftProps}
                className={clsx(`${cssClasses.CAROUSEL_ARROW}-prev`, themeCls, classNames?.prevArrow, leftProps?.className)}
                style={{ ...styles?.prevArrow, ...leftProps?.style }}
                x-semi-prop="arrowProps.leftArrow.children"
                onClick={leftProps?.onClick ?? prev}
            >
                {leftChildren === undefined ? <IconChevronLeft size="inherit" /> : leftChildren}
            </button>
            <button
                type="button"
                aria-label={hasReadableText(rightChildren) ? undefined : locale.next}
                {...rightProps}
                className={clsx(`${cssClasses.CAROUSEL_ARROW}-next`, themeCls, classNames?.nextArrow, rightProps?.className)}
                style={{ ...styles?.nextArrow, ...rightProps?.style }}
                x-semi-prop="arrowProps.rightArrow.children"
                onClick={rightProps?.onClick ?? next}
            >
                {rightChildren === undefined ? <IconChevronRight size="inherit" /> : rightChildren}
            </button>
        </div>
    );
}
