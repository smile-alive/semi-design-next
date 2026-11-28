import type React from 'react';
import { type ReactNode, useId, useRef } from 'react';
import clsx from 'clsx';
import { cssClasses, numbers, type UserGuidePart } from '@fibrae/semi-foundation/components/user-guide/constants';
import UserGuideFoundation, { type UserGuideAdapter, type UserGuideBaseState } from '@fibrae/semi-foundation/components/user-guide/foundation';
import '@fibrae/semi-foundation/components/user-guide/user-guide.scss';
import { type BaseProps, useDefaultProps, useFoundation } from '../../base/index';
import { hasContent } from '../../utils/index';
import Button, { type ButtonProps } from '../button';
import { useConfigContext } from '../config-provider/context';
import useLocale from '../locale/use-locale';
import Modal from '../modal';
import Popover, { type PopoverHandle } from '../popover';
import type { Position } from '../tooltip/index';

type Foundation = UserGuideFoundation<UserGuideProps>;
type Adapter = UserGuideAdapter<UserGuideProps>;

const prefixCls = cssClasses.PREFIX;
const modalPrefixCls = cssClasses.PREFIX_MODAL;

export interface UserGuideProps extends Omit<BaseProps, 'children'> {
    className?: string;
    classNames?: Partial<Record<UserGuidePart, string>>;
    current?: number;
    finishText?: string;
    mask?: boolean;
    mode?: 'popup' | 'modal';
    nextButtonProps?: ButtonProps;
    onChange?: (current: number) => void;
    onFinish?: () => void;
    onNext?: (current: number) => void;
    onPrev?: (current: number) => void;
    onSkip?: () => void;
    position?: Position;
    prevButtonProps?: ButtonProps;
    showPrevButton?: boolean;
    showSkipButton?: boolean;
    spotlightPadding?: number;
    steps: StepItem[];
    style?: React.CSSProperties;
    styles?: Partial<Record<UserGuidePart, React.CSSProperties>>;
    theme?: 'default' | 'primary';
    visible?: boolean;
    getPopupContainer?: () => HTMLElement;
    zIndex?: number;
}

export interface StepItem {
    className?: string;
    cover?: ReactNode;
    target?: (() => Element | null | undefined) | Element | null;
    title?: string | ReactNode;
    description?: React.ReactNode;
    mask?: boolean;
    showArrow?: boolean;
    spotlightPadding?: number;
    theme?: 'default' | 'primary';
    position?: Position;
}

export type { UserGuideBaseState as UserGuideState };

const defaultProps = {
    mask: true,
    mode: 'popup',
    nextButtonProps: {},
    position: 'bottom',
    prevButtonProps: {},
    showPrevButton: true,
    showSkipButton: true,
    theme: 'default',
    visible: false,
    zIndex: numbers.DEFAULT_Z_INDEX,
} satisfies Partial<UserGuideProps>;

// A non-modal popup step would be reached after the whole page, so its card focuses the primary button on mount.
// Module level, so the ref runs only on mount.
function focusOnMount(node: HTMLButtonElement | null) {
    node?.focus({ preventScroll: true });
}

function withBuiltIn(custom: ButtonProps | undefined, handle: () => void, builtInStyle?: React.CSSProperties): ButtonProps {
    const { onClick, style, ...rest } = custom ?? {};
    return {
        ...rest,
        style: builtInStyle || style ? { ...builtInStyle, ...style } : undefined,
        onClick: (e) => {
            onClick?.(e);
            handle();
        },
    };
}

export default function UserGuide(rawProps: UserGuideProps) {
    const props = useDefaultProps('UserGuide', rawProps, defaultProps);
    const { className, classNames, finishText, mask, mode, nextButtonProps, position, prevButtonProps, showPrevButton, showSkipButton, steps, style, styles, theme, visible, zIndex, getPopupContainer } = props;

    const { locale } = useLocale('UserGuide');

    const popoverRef = useRef<PopoverHandle>(null);

    const [foundation, state] = useFoundation<Foundation, Adapter, UserGuideProps, UserGuideBaseState>(
        UserGuideFoundation,
        props,
        () => UserGuideFoundation.getInitialState(props),
        (base) => ({
            getPopup: () => popoverRef.current?.getPopup(),
            notifyChange: (current) => base.getProps().onChange?.(current),
            notifyFinish: () => base.getProps().onFinish?.(),
            notifyNext: (current) => base.getProps().onNext?.(current),
            notifyPrev: (current) => base.getProps().onPrev?.(current),
            notifySkip: () => base.getProps().onSkip?.(),
        }),
        useConfigContext()
    );

    const spotlightId = `${prefixCls}-spotlight-${useId()}`;
    const titleId = `${spotlightId}-title`;
    const { spotlightRect } = state;
    const current = UserGuideFoundation.deriveCurrent(props, state);
    const step = steps[current];
    const showMask = step?.mask ?? mask;

    if (!visible || !step) {
        return null;
    }

    const isFirst = current === 0;
    const isLast = current === steps.length - 1;
    const { cover, title, description } = step;

    if (mode === 'modal') {
        return (
            <Modal
                className={clsx(modalPrefixCls, className, step.className)}
                style={style}
                styles={{ body: { padding: 0 } }}
                aria-labelledby={hasContent(title) ? titleId : undefined}
                centered
                footer={null}
                getPopupContainer={getPopupContainer}
                header={null}
                mask={showMask}
                maskClosable={false}
                visible={visible}
                zIndex={zIndex}
                // Escape skips like the skip button; only the last step's button finishes
                onCancel={foundation.handleSkip}
            >
                {hasContent(cover) && (
                    <>
                        <div className={clsx(`${modalPrefixCls}-cover`, classNames?.cover)} style={styles?.cover}>
                            {cover}
                        </div>
                        <div className={clsx(`${modalPrefixCls}-indicator`, classNames?.indicators)} style={styles?.indicators} aria-hidden="true">
                            {steps.map((_, i) => (
                                <span
                                    key={i}
                                    className={clsx(`${modalPrefixCls}-indicator-item`, {
                                        [`${modalPrefixCls}-indicator-item-active`]: i === current,
                                    })}
                                    data-index={i}
                                />
                            ))}
                        </div>
                        <span className={clsx(`${modalPrefixCls}-progress`, classNames?.progress)} style={styles?.progress}>
                            {current + 1}/{steps.length}
                        </span>
                    </>
                )}
                {(hasContent(title) || hasContent(description)) && (
                    <div className={clsx(`${modalPrefixCls}-body`, classNames?.body)} style={styles?.body}>
                        {hasContent(title) && (
                            <div id={titleId} className={clsx(`${modalPrefixCls}-body-title`, classNames?.title)} style={styles?.title}>
                                {title}
                            </div>
                        )}
                        {hasContent(description) && (
                            <div className={clsx(`${modalPrefixCls}-body-description`, classNames?.description)} style={styles?.description}>
                                {description}
                            </div>
                        )}
                    </div>
                )}
                <div className={clsx(`${modalPrefixCls}-footer`, classNames?.footer)} style={styles?.footer}>
                    {showSkipButton && !isLast && (
                        <Button type="tertiary" onClick={foundation.handleSkip}>
                            {locale.skip}
                        </Button>
                    )}
                    {showPrevButton && !isFirst && (
                        <Button type="tertiary" {...withBuiltIn(prevButtonProps, foundation.handlePrev)}>
                            {prevButtonProps?.children || locale.prev}
                        </Button>
                    )}
                    {/* Modal's focus trap otherwise lands on the first control, which is Skip */}
                    <Button autoFocus theme="solid" {...withBuiltIn(nextButtonProps, foundation.handleNext)}>
                        {isLast ? finishText || locale.finish : nextButtonProps?.children || locale.next}
                    </Button>
                </div>
            </Modal>
        );
    }

    if (mode !== 'popup') {
        return null;
    }

    // spotlightRect comes from the foundation's measuring; measuring here would be a layout read during render
    if (!spotlightRect) {
        return null;
    }

    const isPrimaryTheme = (step.theme ?? theme) === 'primary';
    const popupPrefixCls = `${prefixCls}-popup-content`;

    const secondaryButtonProps: ButtonProps = {
        style: isPrimaryTheme ? { backgroundColor: 'var(--semi-color-fill-2)' } : {},
        theme: isPrimaryTheme ? 'solid' : 'light',
        type: isPrimaryTheme ? 'primary' : 'tertiary',
    };

    const content = (
        <div className={clsx(popupPrefixCls, { [`${popupPrefixCls}-primary`]: isPrimaryTheme })}>
            {hasContent(cover) && (
                <div className={clsx(`${popupPrefixCls}-cover`, classNames?.cover)} style={styles?.cover}>
                    {cover}
                </div>
            )}
            <div className={clsx(`${popupPrefixCls}-body`, classNames?.body)} style={styles?.body}>
                {hasContent(title) && (
                    <div id={titleId} className={clsx(`${popupPrefixCls}-title`, classNames?.title)} style={styles?.title}>
                        {title}
                    </div>
                )}
                {hasContent(description) && (
                    <div className={clsx(`${popupPrefixCls}-description`, classNames?.description)} style={styles?.description}>
                        {description}
                    </div>
                )}
                <div className={clsx(`${popupPrefixCls}-footer`, classNames?.footer)} style={styles?.footer}>
                    {steps.length > 1 && (
                        <div className={clsx(`${popupPrefixCls}-indicator`, classNames?.progress)} style={styles?.progress}>
                            {current + 1}/{steps.length}
                        </div>
                    )}
                    <div className={`${popupPrefixCls}-buttons`}>
                        {showSkipButton && !isLast && (
                            <Button {...secondaryButtonProps} onClick={foundation.handleSkip}>
                                {locale.skip}
                            </Button>
                        )}
                        {showPrevButton && !isFirst && (
                            <Button {...secondaryButtonProps} {...withBuiltIn(prevButtonProps, foundation.handlePrev, secondaryButtonProps.style)}>
                                {prevButtonProps?.children || locale.prev}
                            </Button>
                        )}
                        <Button ref={focusOnMount} type="primary" theme={isPrimaryTheme ? 'borderless' : 'solid'} {...withBuiltIn(nextButtonProps, foundation.handleNext, isPrimaryTheme ? { backgroundColor: 'var(--semi-color-white)' } : undefined)}>
                            {isLast ? finishText || locale.finish : nextButtonProps?.children || locale.next}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <>
            <Popover
                key={`userGuide-popup-${current}`}
                ref={popoverRef}
                className={clsx(`${prefixCls}-popover`, className, step.className)}
                style={{
                    padding: 0,
                    backgroundColor: isPrimaryTheme ? 'var(--semi-color-primary)' : undefined,
                    ...style,
                }}
                aria-labelledby={hasContent(title) ? titleId : undefined}
                content={content}
                position={step.position || position}
                showArrow={step.showArrow !== false}
                trigger="custom"
                visible={visible}
                onEscKeyDown={foundation.handleSkip}
            >
                {/* Tooltip would make the anchor a Tab stop */}
                <div
                    style={{
                        position: 'fixed',
                        left: spotlightRect.x,
                        top: spotlightRect.y,
                        width: spotlightRect.width,
                        height: spotlightRect.height,
                        pointerEvents: 'none',
                    }}
                    tabIndex={-1}
                />
            </Popover>
            {spotlightRect && (
                <svg className={`${prefixCls}-spotlight`} style={{ zIndex }}>
                    <defs>
                        <mask id={spotlightId}>
                            <rect fill="white" height="100%" width="100%" />
                            <rect className={`${prefixCls}-spotlight-rect`} fill="black" height={spotlightRect.height} rx={4} width={spotlightRect.width} x={spotlightRect.x} y={spotlightRect.y} />
                        </mask>
                    </defs>
                    {showMask && (
                        <>
                            <rect fill="var(--semi-color-overlay-bg)" height="100%" mask={`url(#${spotlightId})`} width="100%" />
                            <rect className={`${prefixCls}-spotlight-transparent-rect`} fill="transparent" height={spotlightRect.y} width="100%" x={0} y={0} />
                            <rect className={`${prefixCls}-spotlight-transparent-rect`} fill="transparent" height={spotlightRect.height} width={spotlightRect.x} x={0} y={spotlightRect.y} />
                            <rect className={`${prefixCls}-spotlight-transparent-rect`} fill="transparent" height={spotlightRect.height} width={`calc(100% - ${spotlightRect.x + spotlightRect.width}px)`} x={spotlightRect.x + spotlightRect.width} y={spotlightRect.y} />
                            <rect className={`${prefixCls}-spotlight-transparent-rect`} fill="transparent" height={`calc(100% - ${spotlightRect.y + spotlightRect.height}px)`} width="100%" y={spotlightRect.y + spotlightRect.height} />
                        </>
                    )}
                </svg>
            )}
        </>
    );
}
