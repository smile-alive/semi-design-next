/**
 * Only rects and numbers go in (no DOM, window or class instance), so it can be table-tested.
 */

export interface AdjustRect {
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
}

export interface AdjustMargin {
    marginLeft: number;
    marginTop: number;
    marginRight: number;
    marginBottom: number;
}

export interface AdjustPositionInput {
    position: string;
    /** trigger rect relative to the viewport */
    triggerRect: AdjustRect;
    /** popup size, nothing is adjusted when width or height is 0 */
    wrapperRect: Pick<AdjustRect, 'width' | 'height'>;
    /** The top layer's containing block is the viewport, so only the viewport is checked */
    viewport: { width: number; height: number };
    spacing: number | { x: number; y: number };
    margin: number | AdjustMargin;
}

export interface AdjustPositionResult {
    position: string;
    isHeightOverFlow: boolean;
    isWidthOverFlow: boolean;
}

const REGS = {
    TOP: /top/i,
    RIGHT: /right/i,
    BOTTOM: /bottom/i,
    LEFT: /left/i,
};

function isLR(position: string) {
    return position.includes('left') || position.includes('right');
}
function isTB(position: string) {
    return position.includes('top') || position.includes('bottom');
}

function isOverFlow(rowSpace: number, reverseSpace: number, size: number) {
    return rowSpace < size && reverseSpace < size;
}

function isHalfOverFlow(posSpace: number, negSpace: number, size: number) {
    return posSpace < size || negSpace < size;
}

function reversePos(position: string, isVertical: boolean) {
    if (isVertical) {
        if (REGS.TOP.test(position)) {
            return position.replace('top', 'bottom').replace('Top', 'Bottom');
        } else if (REGS.BOTTOM.test(position)) {
            return position.replace('bottom', 'top').replace('Bottom', 'Top');
        }
    } else if (REGS.LEFT.test(position)) {
        return position.replace('left', 'right').replace('Left', 'Right');
    } else if (REGS.RIGHT.test(position)) {
        return position.replace('right', 'left').replace('Right', 'Left');
    }
    return position;
}

export function adjustPosition(input: AdjustPositionInput): AdjustPositionResult {
    const { triggerRect, wrapperRect, viewport, margin } = input;
    const { width: innerWidth, height: innerHeight } = viewport;
    let position = input.position;

    const marginLeft = typeof margin === 'number' ? margin : margin.marginLeft;
    const marginTop = typeof margin === 'number' ? margin : margin.marginTop;
    const marginRight = typeof margin === 'number' ? margin : margin.marginRight;
    const marginBottom = typeof margin === 'number' ? margin : margin.marginBottom;

    let isHeightOverFlow = false;
    let isWidthOverFlow = false;

    const raw_spacing = input.spacing;
    let spacing: number;
    let ano_spacing = 0;
    if (typeof raw_spacing !== 'number') {
        const isTopOrBottom = isTB(position);
        spacing = isTopOrBottom ? raw_spacing.y : raw_spacing.x;
        ano_spacing = isTopOrBottom ? raw_spacing.x : raw_spacing.y;
    } else {
        spacing = raw_spacing;
    }

    if (wrapperRect.width > 0 && wrapperRect.height > 0) {
        const clientLeft = triggerRect.left;
        const clientRight = triggerRect.right;
        const clientTop = triggerRect.top;
        const clientBottom = triggerRect.bottom;

        const restClientLeft = innerWidth - clientLeft;
        const restClientTop = innerHeight - clientTop;
        const restClientRight = innerWidth - clientRight;
        const restClientBottom = innerHeight - clientBottom;

        const widthIsBigger = wrapperRect.width > triggerRect.width;
        const heightIsBigger = wrapperRect.height > triggerRect.height;

        // Comparing against wrapperRect.top|bottom directly would jitter, so only sizes are compared
        const shouldViewReverseTop = clientTop - marginTop < wrapperRect.height + spacing && restClientBottom - marginBottom > wrapperRect.height + spacing;
        const shouldViewReverseLeft = clientLeft - marginLeft < wrapperRect.width + spacing && restClientRight - marginRight > wrapperRect.width + spacing;
        const shouldViewReverseBottom = restClientBottom - marginBottom < wrapperRect.height + spacing && clientTop - marginTop > wrapperRect.height + spacing;
        const shouldViewReverseRight = restClientRight - marginRight < wrapperRect.width + spacing && clientLeft - marginLeft > wrapperRect.width + spacing;

        const shouldViewReverseTopSide = restClientTop < wrapperRect.height + ano_spacing && clientBottom > wrapperRect.height + ano_spacing;
        const shouldViewReverseBottomSide = clientBottom < wrapperRect.height + ano_spacing && restClientTop > wrapperRect.height + ano_spacing;
        const shouldViewReverseLeftSide = restClientLeft < wrapperRect.width + ano_spacing && clientRight > wrapperRect.width + ano_spacing;
        const shouldViewReverseRightSide = clientRight < wrapperRect.width + ano_spacing && restClientLeft > wrapperRect.width + ano_spacing;

        const shouldReverseTopOver = restClientTop < wrapperRect.height + spacing && clientBottom > wrapperRect.height + spacing;
        const shouldReverseBottomOver = clientBottom < wrapperRect.height + spacing && restClientTop > wrapperRect.height + spacing;

        const shouldReverseLeftOver = restClientLeft < wrapperRect.width && clientRight > wrapperRect.width;
        const shouldReverseRightOver = clientRight < wrapperRect.width && restClientLeft > wrapperRect.width;

        const halfHeight = triggerRect.height / 2;
        const halfWidth = triggerRect.width / 2;
        const isViewYOverFlow = isOverFlow(clientTop - marginTop, restClientBottom - marginBottom, wrapperRect.height + spacing);
        const isViewXOverFlow = isOverFlow(clientLeft - marginLeft, restClientRight - marginRight, wrapperRect.width + spacing);
        const isViewYOverFlowSide = isOverFlow(clientBottom - marginTop, restClientTop - marginBottom, wrapperRect.height + spacing);
        const isViewXOverFlowSide = isOverFlow(clientRight - marginLeft, restClientLeft - marginRight, wrapperRect.width + spacing);
        const isViewYOverFlowSideHalf = isHalfOverFlow(clientBottom - halfHeight, restClientTop - halfHeight, (wrapperRect.height + ano_spacing) / 2);
        const isViewXOverFlowSideHalf = isHalfOverFlow(clientRight - halfWidth, restClientLeft - halfWidth, (wrapperRect.width + ano_spacing) / 2);

        switch (position) {
            case 'top':
                if (shouldViewReverseTop) {
                    position = reversePos(position, true);
                }
                if (isViewXOverFlowSideHalf && (shouldViewReverseLeftSide || shouldViewReverseRightSide)) {
                    position = position.concat(shouldViewReverseLeftSide ? 'Right' : 'Left');
                }
                break;
            case 'topLeft':
                if (shouldViewReverseTop) {
                    position = reversePos(position, true);
                }
                if (shouldViewReverseLeftSide && widthIsBigger) {
                    position = reversePos(position, false);
                }
                break;
            case 'topRight':
                if (shouldViewReverseTop) {
                    position = reversePos(position, true);
                }
                if (shouldViewReverseRightSide && widthIsBigger) {
                    position = reversePos(position, false);
                }
                break;
            case 'left':
                if (shouldViewReverseLeft) {
                    position = reversePos(position, false);
                }
                if (isViewYOverFlowSideHalf && (shouldViewReverseTopSide || shouldViewReverseBottomSide)) {
                    position = position.concat(shouldViewReverseTopSide ? 'Bottom' : 'Top');
                }
                break;
            case 'leftTop':
                if (shouldViewReverseLeft) {
                    position = reversePos(position, false);
                }
                if (shouldViewReverseTopSide && heightIsBigger) {
                    position = reversePos(position, true);
                }
                break;
            case 'leftBottom':
                if (shouldViewReverseLeft) {
                    position = reversePos(position, false);
                }
                if (shouldViewReverseBottomSide && heightIsBigger) {
                    position = reversePos(position, true);
                }
                break;
            case 'bottom':
                if (shouldViewReverseBottom) {
                    position = reversePos(position, true);
                }
                if (isViewXOverFlowSideHalf && (shouldViewReverseLeftSide || shouldViewReverseRightSide)) {
                    position = position.concat(shouldViewReverseLeftSide ? 'Right' : 'Left');
                }
                break;
            case 'bottomLeft':
                if (shouldViewReverseBottom) {
                    position = reversePos(position, true);
                }
                if (shouldViewReverseLeftSide && widthIsBigger) {
                    position = reversePos(position, false);
                }
                break;
            case 'bottomRight':
                if (shouldViewReverseBottom) {
                    position = reversePos(position, true);
                }
                if (shouldViewReverseRightSide && widthIsBigger) {
                    position = reversePos(position, false);
                }
                break;
            case 'right':
                if (shouldViewReverseRight) {
                    position = reversePos(position, false);
                }
                if (isViewYOverFlowSideHalf && (shouldViewReverseTopSide || shouldViewReverseBottomSide)) {
                    position = position.concat(shouldViewReverseTopSide ? 'Bottom' : 'Top');
                }
                break;
            case 'rightTop':
                if (shouldViewReverseRight) {
                    position = reversePos(position, false);
                }
                if (shouldViewReverseTopSide && heightIsBigger) {
                    position = reversePos(position, true);
                }
                break;
            case 'rightBottom':
                if (shouldViewReverseRight) {
                    position = reversePos(position, false);
                }
                if (shouldViewReverseBottomSide && heightIsBigger) {
                    position = reversePos(position, true);
                }
                break;
            case 'leftTopOver':
                if (shouldReverseTopOver) {
                    position = reversePos(position, true);
                }
                if (shouldReverseLeftOver) {
                    position = reversePos(position, false);
                }
                break;
            case 'leftBottomOver':
                if (shouldReverseBottomOver) {
                    position = reversePos(position, true);
                }
                if (shouldReverseLeftOver) {
                    position = reversePos(position, false);
                }
                break;
            case 'rightTopOver':
                if (shouldReverseTopOver) {
                    position = reversePos(position, true);
                }
                if (shouldReverseRightOver) {
                    position = reversePos(position, false);
                }
                break;
            case 'rightBottomOver':
                if (shouldReverseBottomOver) {
                    position = reversePos(position, true);
                }
                if (shouldReverseRightOver) {
                    position = reversePos(position, false);
                }
                break;
            default:
                break;
        }

        if (isTB(position)) {
            isHeightOverFlow = isViewYOverFlow;
            // If clientRight or restClientRight less than 0, means that the left and right parts of the trigger are blocked
            // Then the display of the wrapper will also be affected, make width overflow to offset the wrapper
            if (position === 'top' || position === 'bottom') {
                isWidthOverFlow = isViewXOverFlowSideHalf || clientRight < 0 || restClientRight < 0;
            } else {
                isWidthOverFlow = isViewXOverFlowSide || clientRight < 0 || restClientRight < 0;
            }
        }
        if (isLR(position)) {
            isWidthOverFlow = isViewXOverFlow;
            if (position === 'left' || position === 'right') {
                isHeightOverFlow = isViewYOverFlowSideHalf || clientTop < 0 || restClientTop < 0;
            } else {
                isHeightOverFlow = isViewYOverFlowSide || clientTop < 0 || restClientTop < 0;
            }
        }
    }

    return { position, isHeightOverFlow, isWidthOverFlow };
}
