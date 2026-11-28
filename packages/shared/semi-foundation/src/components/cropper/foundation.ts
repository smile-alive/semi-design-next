import { clamp } from 'es-toolkit';
import { BaseFoundation, type DefaultAdapter } from '../../base/index';
import { isSecondaryPress } from '../../utils/index';
import { type CornerDir, KEYBOARD_STEP, MIN_BOX_SIZE } from './constants';
import { fitAspect, getCropperGeometry } from './utils';

export interface CropperFoundationProps {
    src?: string;
    aspectRatio?: number;
    defaultAspectRatio?: number;
    zoom?: number;
    onZoomChange?: (zoom: number) => void;
    rotate?: number;
    showResizeBox?: boolean;
    fill?: string;
    maxZoom?: number;
    minZoom?: number;
    zoomStep?: number;
    preview?: () => HTMLElement | null;
}

export interface CropperAdapter<P extends CropperFoundationProps = CropperFoundationProps> extends DefaultAdapter<P, CropperState> {
    getContainer: () => HTMLElement;
    notifyZoomChange: (zoom: number) => void;
    getImg: () => HTMLImageElement;
}

interface Point {
    x: number;
    y: number;
}

/** Start and end of the box along one axis */
type Span = [number, number];

/** -1 for the `negative` letter of a CornerDir, 1 for `positive`, 0 for 'm' */
const axisSign = (letter: string, negative: string, positive: string) => (letter === negative ? -1 : letter === positive ? 1 : 0);

const boxSpan = (center: number, length: number): Span => [center - length / 2, center + length / 2];

// The helpers below work along one axis of a resize: sign -1 keeps the end edge in place, 1 the start edge, 0 the center

/** Longest the box may grow to before its moving edge, or for 0 either edge, leaves the container */
const axisRoom = (sign: number, [start, end]: Span, center: number, size: number) => (sign < 0 ? end : sign > 0 ? size - start : 2 * Math.min(center, size - center));

/** Where the box's edges lie once it grows to `length` */
const axisRange = (sign: number, [start, end]: Span, center: number, length: number): Span => (sign < 0 ? [end - length, end] : sign > 0 ? [start, start + length] : boxSpan(center, length));

/** Distance from the kept edge of `range` to the pointer clamped into it; only for a nonzero sign */
const dragLength = (sign: number, pointer: number, range: Span) => (sign < 0 ? range[1] - clamp(pointer, ...range) : clamp(pointer, ...range) - range[0]);

/** Center of a box of `length` that keeps the edge of `range` the sign names */
const anchoredCenter = (sign: number, range: Span, center: number, length: number) => (sign < 0 ? range[1] - length / 2 : sign > 0 ? range[0] + length / 2 : center);

export interface NaturalImage {
    originalWidth: number;
    originalHeight: number;
    scale: number;
}

export interface ImageDataState {
    width: number;
    height: number;
    centerPoint: Point;
}

export interface CropperBox {
    width: number;
    height: number;
    centerPoint: Point;
}

export interface ContainerData {
    width: number;
    height: number;
}

export interface CropperState {
    imgData: ImageDataState;
    cropperBox: CropperBox;
    zoom: number;
    rotate: number;
    loaded: boolean;
}

export default class CropperFoundation extends BaseFoundation<CropperAdapter<CropperFoundationProps>, CropperFoundationProps, CropperState> {
    #naturalImage = {} as NaturalImage;
    #containerData = {} as ContainerData;
    #cropperBoxMoveStart: Point = null;
    #imgMoveStart: Point = null;
    #moveRange: {
        xMax: number;
        xMin: number;
        yMax: number;
        yMin: number;
    };
    // the dragged handle as -1/0/+1 per axis (-1 drags the left or top edge, 0 leaves that axis centered); null while no resize runs
    #resizeVector: Point = null;
    #rangeX: Span = null;
    #rangeY: Span = null;
    #previewImg: HTMLImageElement = null;
    #previewContainer: HTMLElement = null;
    #previewContainerInitSize: {
        width: number;
        height: number;
    };
    // restored by destroy after the preview overwrites them
    #previewOriginalStyle: { overflow: string; width: string; height: string };
    static override readonly propKeys = ['aspectRatio', 'zoom', 'rotate'];

    #getImgDataWhenResize(ratio: number) {
        const { imgData } = this.getStates();
        const newImgData = {
            width: imgData.width * ratio,
            height: imgData.height * ratio,
            centerPoint: {
                x: imgData.centerPoint.x * ratio,
                y: imgData.centerPoint.y * ratio,
            },
        };
        this.#naturalImage.scale *= ratio;
        return newImgData;
    }

    #getCropperBoxWhenResize(ratio: number, newContainerData: ContainerData) {
        const { cropperBox } = this.getStates();
        const { aspectRatio } = this.getProps();
        const tempCropperBox = {
            width: cropperBox.width * ratio,
            height: cropperBox.height * ratio,
            centerPoint: {
                x: cropperBox.centerPoint.x * ratio,
                y: cropperBox.centerPoint.y * ratio,
            },
        };
        let xMin = tempCropperBox.centerPoint.x - tempCropperBox.width / 2;
        let xMax = tempCropperBox.centerPoint.x + tempCropperBox.width / 2;
        let yMin = tempCropperBox.centerPoint.y - tempCropperBox.height / 2;
        let yMax = tempCropperBox.centerPoint.y + tempCropperBox.height / 2;
        if (aspectRatio) {
            if (xMax > newContainerData.width) {
                xMax = newContainerData.width;
                xMin = tempCropperBox.width > newContainerData.width ? 0 : newContainerData.width - tempCropperBox.width;
                tempCropperBox.width = xMax - xMin;
                tempCropperBox.height = tempCropperBox.width / aspectRatio;
                yMax = yMin + tempCropperBox.height;
            }
            if (yMax > newContainerData.height) {
                yMax = newContainerData.height;
                yMin = tempCropperBox.height > newContainerData.height ? 0 : newContainerData.height - tempCropperBox.height;
                tempCropperBox.height = yMax - yMin;
                tempCropperBox.width = tempCropperBox.height * aspectRatio;
                xMax = xMin + tempCropperBox.width;
            }
        } else {
            if (xMax > newContainerData.width) {
                xMax = newContainerData.width;
                xMin = tempCropperBox.width > newContainerData.width ? 0 : newContainerData.width - tempCropperBox.width;
            }
            if (yMax > newContainerData.height) {
                yMax = newContainerData.height;
                yMin = tempCropperBox.height > newContainerData.height ? 0 : newContainerData.height - tempCropperBox.height;
            }
        }
        return {
            width: xMax - xMin,
            height: yMax - yMin,
            centerPoint: {
                x: (xMax + xMin) / 2,
                y: (yMax + yMin) / 2,
            },
        };
    }

    #layoutImage() {
        const { originalWidth: naturalWidth, originalHeight: naturalHeight } = this.#naturalImage;
        const { width: containerWidth, height: containerHeight } = this.#containerData;
        let scale = 1;
        let imgWidth: number;
        let imgHeight: number;
        if (naturalWidth / containerWidth > naturalHeight / containerHeight) {
            scale = containerWidth / naturalWidth;
            imgWidth = containerWidth;
            imgHeight = naturalHeight * scale;
        } else {
            scale = containerHeight / naturalHeight;
            imgWidth = naturalWidth * scale;
            imgHeight = containerHeight;
        }
        this.#naturalImage.scale = scale;
        // a replacement image keeps the current zoom, which #syncRotateAndZoom would not re-apply
        const { zoom } = this.getStates();
        const newImgDataState: ImageDataState = {
            width: imgWidth * zoom,
            height: imgHeight * zoom,
            centerPoint: { x: containerWidth / 2, y: containerHeight / 2 },
        };
        const { defaultAspectRatio, aspectRatio } = this.getProps();
        const calcAspect = aspectRatio || defaultAspectRatio;
        const newCropperBoxState: CropperBox =
            containerWidth / containerHeight > calcAspect
                ? {
                      width: containerHeight * calcAspect,
                      height: containerHeight,
                      centerPoint: { x: containerWidth / 2, y: containerHeight / 2 },
                  }
                : {
                      width: containerWidth,
                      height: containerWidth / calcAspect,
                      centerPoint: { x: containerWidth / 2, y: containerHeight / 2 },
                  };
        this.#setLayout({
            imgData: newImgDataState,
            cropperBox: newCropperBoxState,
            loaded: true,
        });
    }

    /** Every write of the image or box layout goes through here, so the preview always mirrors it */
    #setLayout<K extends keyof CropperState>(states: Pick<CropperState, K>, callback?: () => void) {
        this.setState(states, callback);
        this.#updatePreview();
    }

    #updatePreview() {
        if (!this.#previewImg) {
            return;
        }
        const { cropperBox, imgData, rotate } = this.getStates();
        const { width, height } = imgData;
        const { viewX: translateX, viewY: translateY } = getCropperGeometry(imgData, cropperBox);
        let zoom = 1;
        const { width: containerWidth, height: containerHeight } = this.#previewContainerInitSize;
        let previewWidth = containerWidth;
        let previewHeight = containerHeight;
        if (previewWidth < previewHeight) {
            zoom = containerWidth / cropperBox.width;
            let tempHeight = zoom * cropperBox.height;
            if (tempHeight > containerHeight) {
                zoom = containerHeight / cropperBox.height;
                previewWidth = zoom * cropperBox.width;
            } else {
                previewHeight = tempHeight;
            }
        } else {
            zoom = containerHeight / cropperBox.height;
            let tempWidth = zoom * cropperBox.width;
            if (tempWidth > containerWidth) {
                zoom = containerWidth / cropperBox.width;
                previewHeight = zoom * cropperBox.height;
            } else {
                previewWidth = tempWidth;
            }
        }
        this.#previewImg.style.width = `${width * zoom}px`;
        this.#previewImg.style.height = `${height * zoom}px`;
        this.#previewImg.style.transform = `translate(${translateX * zoom}px, ${translateY * zoom}px) rotate(${rotate}deg)`;
        this.#previewImg.style.transformOrigin = 'center';
        this.#previewContainer.style.width = `${previewWidth}px`;
        this.#previewContainer.style.height = `${previewHeight}px`;
    }

    /**
     * Brings the state to the `rotate` and `zoom` props once the image has loaded; turns and scales around the cropper
     * box center.
     */
    #syncRotateAndZoom({ rotate: newRotate, zoom: newZoom }: { rotate?: number; zoom?: number } = this.getProps()) {
        const { rotate, zoom, imgData, cropperBox, loaded } = this.getStates();
        // Object.is: a NaN prop would never match and re-render forever
        const rotateChanged = newRotate !== undefined && !Object.is(newRotate, rotate);
        const zoomChanged = newZoom !== undefined && !Object.is(newZoom, zoom);
        if (!loaded || (!rotateChanged && !zoomChanged)) {
            return;
        }
        // centerPoint y grows downward: flip it for the rotation formula
        const center = { x: cropperBox.centerPoint.x, y: -cropperBox.centerPoint.y };
        let imgCenter = { x: imgData.centerPoint.x, y: -imgData.centerPoint.y };
        let { width, height } = imgData;
        if (rotateChanged) {
            const angle = ((newRotate - rotate) * Math.PI) / 180;
            imgCenter = {
                x: (imgCenter.x - center.x) * Math.cos(angle) + (imgCenter.y - center.y) * Math.sin(angle) + center.x,
                y: -(imgCenter.x - center.x) * Math.sin(angle) + (imgCenter.y - center.y) * Math.cos(angle) + center.y,
            };
        }
        if (zoomChanged) {
            width = (width / zoom) * newZoom;
            height = (height / zoom) * newZoom;
            imgCenter = {
                x: ((imgCenter.x - center.x) / zoom) * newZoom + center.x,
                y: ((imgCenter.y - center.y) / zoom) * newZoom + center.y,
            };
        }
        this.#setLayout({
            rotate: rotateChanged ? newRotate : rotate,
            zoom: zoomChanged ? newZoom : zoom,
            imgData: { width, height, centerPoint: { x: imgCenter.x, y: -imgCenter.y } },
        });
    }

    /**
     * Refits the crop box to a changed `aspectRatio`: height stays, width follows, and a box too big for the
     * container shrinks. It stays centered, moved only as far as the container edges require.
     */
    #applyAspectRatio() {
        // the drag ranges were computed for the old ratio
        this.handleCornerLostPointerCapture();
        this.handleCropperBoxLostPointerCapture();
        const { aspectRatio } = this.getProps();
        const { cropperBox, loaded } = this.getStates();
        const { width: containerWidth, height: containerHeight } = this.#containerData;
        if (!loaded || !aspectRatio || !containerWidth || !containerHeight) {
            return;
        }
        let height = Math.max(cropperBox.height, MIN_BOX_SIZE, MIN_BOX_SIZE / aspectRatio);
        let width = height * aspectRatio;
        if (width > containerWidth) {
            width = containerWidth;
            height = width / aspectRatio;
        }
        if (height > containerHeight) {
            height = containerHeight;
            width = height * aspectRatio;
        }
        this.#setLayout({
            cropperBox: {
                width,
                height,
                centerPoint: {
                    x: clamp(cropperBox.centerPoint.x, width / 2, containerWidth - width / 2),
                    y: clamp(cropperBox.centerPoint.y, height / 2, containerHeight - height / 2),
                },
            },
        });
    }

    #renderPreview() {
        // restore the user's styles first so the size is measured unwritten
        this.#removePreview();
        const { preview, src } = this.getProps();
        const previewNode = preview?.();
        if (!previewNode) {
            return;
        }
        const img = document.createElement('img');
        this.#previewImg = img;
        this.#previewContainer = previewNode;
        const { overflow, width, height } = previewNode.style;
        this.#previewOriginalStyle = { overflow, width, height };
        img.src = src;
        // a mirror of the cropping area, not content
        img.alt = '';
        // the translate is measured from the top-left corner, and an RTL container would start the image at its right edge
        img.style.float = 'left';
        previewNode.appendChild(img);
        previewNode.style.overflow = 'hidden';
        const { width: previewWidth, height: previewHeight } = previewNode.getBoundingClientRect();
        this.#previewContainerInitSize = {
            width: previewWidth,
            height: previewHeight,
        };
    }

    #removePreview() {
        if (this.#previewImg && this.#previewContainer) {
            this.#previewImg.remove();
            Object.assign(this.#previewContainer.style, this.#previewOriginalStyle);
        }
        this.#previewImg = null;
        this.#previewContainer = null;
    }

    #computeAspectResizeRange() {
        const { cropperBox } = this.getStates();
        const { aspectRatio } = this.getProps();
        const { width: containerWidth, height: containerHeight } = this.#containerData;
        const { x, y } = this.#resizeVector;
        const { centerPoint } = cropperBox;
        const spanX = boxSpan(centerPoint.x, cropperBox.width);
        const spanY = boxSpan(centerPoint.y, cropperBox.height);
        const [width, height] = fitAspect(axisRoom(x, spanX, centerPoint.x, containerWidth), axisRoom(y, spanY, centerPoint.y, containerHeight), aspectRatio);
        this.#rangeX = axisRange(x, spanX, centerPoint.x, width);
        this.#rangeY = axisRange(y, spanY, centerPoint.y, height);
    }

    // The crop box lives in the container's padding box; a root border shifts its viewport coordinates, so pointer
    // positions are converted here once.
    #readContainerSize(): ContainerData {
        const container = this.adapter.getContainer();
        return { width: container.clientWidth, height: container.clientHeight };
    }

    #toContainerPoint(clientX: number, clientY: number): Point {
        const container = this.adapter.getContainer();
        const rect = container.getBoundingClientRect();
        return { x: clientX - rect.left - container.clientLeft, y: clientY - rect.top - container.clientTop };
    }

    /** `point` is in container coordinates */
    #resizeCornerWithAspect = (point: Point) => {
        const { cropperBox } = this.getStates();
        const { aspectRatio } = this.getProps();
        const { x, y } = this.#resizeVector;
        // a handle on a horizontal edge (or a corner) drives the height, a side handle the width
        const drivenHeight = y ? dragLength(y, point.y, this.#rangeY) : dragLength(x, point.x, this.#rangeX) / aspectRatio;
        const collapsed = drivenHeight === 0;
        // both sides stay at least MIN_BOX_SIZE, as on the keyboard path
        const height = Math.max(drivenHeight, MIN_BOX_SIZE, MIN_BOX_SIZE / aspectRatio);
        const width = height * aspectRatio;
        this.#setLayout({
            cropperBox: {
                width,
                height,
                centerPoint: {
                    x: anchoredCenter(x, this.#rangeX, cropperBox.centerPoint.x, width),
                    y: anchoredCenter(y, this.#rangeY, cropperBox.centerPoint.y, height),
                },
            },
        });
        // after the state write: the new range is measured from the box just reached
        if (collapsed) {
            this.#resizeVector = { x: -x, y: -y };
            this.#computeAspectResizeRange();
        }
    };

    #resizeCornerFree = (point: Point) => {
        const { cropperBox } = this.getStates();
        const offsetX = clamp(point.x, ...this.#rangeX);
        const offsetY = clamp(point.y, ...this.#rangeY);
        const newCropperBoxPos = {
            width: cropperBox.width,
            height: cropperBox.height,
            centerPoint: {
                x: cropperBox.centerPoint.x,
                y: cropperBox.centerPoint.y,
            },
        };
        const { x, y } = this.#resizeVector;
        if (x) {
            const fixed = cropperBox.centerPoint.x - (x * cropperBox.width) / 2;
            const raw = cropperBox.width + x * (offsetX - (fixed + x * cropperBox.width));
            if (raw < 0) {
                this.#resizeVector.x = -x;
            }
            newCropperBoxPos.width = Math.max(Math.abs(raw), MIN_BOX_SIZE);
            newCropperBoxPos.centerPoint.x = fixed + (this.#resizeVector.x * newCropperBoxPos.width) / 2;
        }
        if (y) {
            const fixed = cropperBox.centerPoint.y - (y * cropperBox.height) / 2;
            const raw = cropperBox.height + y * (offsetY - (fixed + y * cropperBox.height));
            if (raw < 0) {
                this.#resizeVector.y = -y;
            }
            newCropperBoxPos.height = Math.max(Math.abs(raw), MIN_BOX_SIZE);
            newCropperBoxPos.centerPoint.y = fixed + (this.#resizeVector.y * newCropperBoxPos.height) / 2;
        }

        this.#setLayout({
            cropperBox: newCropperBoxPos,
        });
    };

    #moveBoxBy(offsetX: number, offsetY: number, range: { xMin: number; xMax: number; yMin: number; yMax: number }) {
        const { cropperBox } = this.getStates();
        this.#setLayout({
            cropperBox: {
                width: cropperBox.width,
                height: cropperBox.height,
                centerPoint: {
                    x: clamp(cropperBox.centerPoint.x + offsetX, range.xMin, range.xMax),
                    y: clamp(cropperBox.centerPoint.y + offsetY, range.yMin, range.yMax),
                },
            },
        });
    }

    #startCornerResize(dir: CornerDir) {
        this.#resizeVector = { x: axisSign(dir[1], 'l', 'r'), y: axisSign(dir[0], 't', 'b') };
        const { aspectRatio } = this.getProps();
        if (aspectRatio) {
            this.#computeAspectResizeRange();
        } else {
            this.#rangeX = [0, this.#containerData.width];
            this.#rangeY = [0, this.#containerData.height];
        }
    }

    #getMoveRange() {
        const { cropperBox } = this.getStates();
        const { width, height } = this.#readContainerSize();
        return {
            xMin: cropperBox.width / 2,
            xMax: width - cropperBox.width / 2,
            yMin: cropperBox.height / 2,
            yMax: height - cropperBox.height / 2,
        };
    }

    #resizeCornerBy(dx: number, dy: number) {
        const { cropperBox } = this.getStates();
        const { aspectRatio } = this.getProps();
        const left = cropperBox.centerPoint.x - cropperBox.width / 2;
        const top = cropperBox.centerPoint.y - cropperBox.height / 2;
        // the aspect path reads the height only, so a width change becomes the matching height
        const heightDelta = aspectRatio && dx ? dx / aspectRatio : dy;
        const minHeight = aspectRatio ? Math.max(MIN_BOX_SIZE, MIN_BOX_SIZE / aspectRatio) : MIN_BOX_SIZE;
        const x = Math.max(left + cropperBox.width + dx, left + MIN_BOX_SIZE);
        const y = Math.max(top + cropperBox.height + heightDelta, top + minHeight);
        this.#startCornerResize('br');
        (aspectRatio ? this.#resizeCornerWithAspect : this.#resizeCornerFree)({ x, y });
        this.handleCornerLostPointerCapture();
    }

    static getInitialState(): CropperState {
        return {
            imgData: { width: 0, height: 0, centerPoint: { x: 0, y: 0 } },
            cropperBox: { width: 0, height: 0, centerPoint: { x: 0, y: 0 } },
            zoom: 1,
            rotate: 0,
            loaded: false,
        };
    }

    handleCornerPointerMove = (e: Pick<PointerEvent, 'clientX' | 'clientY' | 'preventDefault'>) => {
        if (!this.#resizeVector) {
            return;
        }
        e.preventDefault();
        const point = this.#toContainerPoint(e.clientX, e.clientY);
        if (this.getProps().aspectRatio) {
            this.#resizeCornerWithAspect(point);
        } else {
            this.#resizeCornerFree(point);
        }
    };

    /** Follows pointerup and pointercancel; also fires when the corner leaves the page mid-drag */
    handleCornerLostPointerCapture = () => {
        this.#resizeVector = null;
    };

    handleCropperBoxPointerMove = ({ clientX, clientY }: Pick<PointerEvent, 'clientX' | 'clientY'>) => {
        if (!this.#cropperBoxMoveStart) {
            return;
        }
        this.#moveBoxBy(clientX - this.#cropperBoxMoveStart.x, clientY - this.#cropperBoxMoveStart.y, this.#moveRange);
        this.#cropperBoxMoveStart = {
            x: clientX,
            y: clientY,
        };
    };

    handleCropperBoxLostPointerCapture = () => {
        this.#cropperBoxMoveStart = null;
    };

    handleMaskPointerMove = ({ clientX, clientY }: Pick<PointerEvent, 'clientX' | 'clientY'>) => {
        if (!this.#imgMoveStart) {
            return;
        }
        const { imgData } = this.getStates();
        const offsetX = clientX - this.#imgMoveStart.x;
        const offsetY = clientY - this.#imgMoveStart.y;
        const newCenterPointX = imgData.centerPoint.x + offsetX;
        const newCenterPointY = imgData.centerPoint.y + offsetY;
        const newImgData = {
            width: imgData.width,
            height: imgData.height,
            centerPoint: {
                x: newCenterPointX,
                y: newCenterPointY,
            },
        };
        this.#imgMoveStart = {
            x: clientX,
            y: clientY,
        };
        this.#setLayout({
            imgData: newImgData,
        });
    };

    handleMaskLostPointerCapture = () => {
        this.#imgMoveStart = null;
    };

    override init() {
        this.#containerData = this.#readContainerSize();
        this.#cropperBoxMoveStart = null;
        // destroy removed the preview and no image load will rebuild it
        if (this.getStates().loaded) {
            this.#renderPreview();
            this.#updatePreview();
        }
    }

    /** A zoom or rotate prop that goes back to undefined (a form reset) returns to 1 or 0 */
    override handlePropsChange(prev: Partial<CropperFoundationProps>) {
        const { aspectRatio, zoom, rotate } = this.getProps();
        if (prev.aspectRatio !== aspectRatio) {
            this.#applyAspectRatio();
        }
        const resetZoom = zoom === undefined && prev.zoom !== undefined;
        const resetRotate = rotate === undefined && prev.rotate !== undefined;
        this.#syncRotateAndZoom({ zoom: resetZoom ? 1 : zoom, rotate: resetRotate ? 0 : rotate });
    }

    override destroy() {
        this.#removePreview();
    }

    handleResize = () => {
        const { loaded } = this.getStates();
        if (!loaded) {
            return;
        }
        const newContainerData = this.#readContainerSize();
        const { width: oldWidth, height: oldHeight } = this.#containerData;
        if (newContainerData.width === oldWidth && newContainerData.height === oldHeight) {
            return;
        }
        // hidden: keep the layout for when it is shown again
        if (newContainerData.width === 0 || newContainerData.height === 0) {
            return;
        }
        // loaded while the container had no size: nothing to scale from
        if (oldWidth === 0 || oldHeight === 0) {
            this.#containerData = newContainerData;
            this.#layoutImage();
            return;
        }
        const ratio = Math.min(newContainerData.width / oldWidth, newContainerData.height / oldHeight);
        const newImgData = this.#getImgDataWhenResize(ratio);
        const newCropperBox = this.#getCropperBoxWhenResize(ratio, newContainerData);

        this.#containerData = newContainerData;
        this.#setLayout({
            imgData: newImgData,
            cropperBox: newCropperBox,
        });
    };

    handleImageLoad = ({ target }: Pick<Event, 'target'>) => {
        if (!(target instanceof HTMLImageElement)) {
            return;
        }
        const { naturalWidth, naturalHeight } = target;
        this.#containerData = this.#readContainerSize();
        this.#naturalImage.originalWidth = naturalWidth;
        this.#naturalImage.originalHeight = naturalHeight;
        // the preview img is built first so the layout writes below size it
        this.#renderPreview();
        this.#layoutImage();
        this.#syncRotateAndZoom();
    };

    handleWheel = (e: Pick<WheelEvent, 'clientX' | 'clientY' | 'deltaY' | 'preventDefault'>) => {
        // a two-finger pinch would zoom the page
        e.preventDefault();
        // before the load a zoom would outlive the fit
        if (!this.getStates().loaded) {
            return;
        }
        const { imgData, zoom: currZoom } = this.getStates();
        const { maxZoom, minZoom, zoomStep } = this.getProps();

        if (e.deltaY === 0) {
            return;
        }
        const stepped = currZoom + (e.deltaY < 0 ? zoomStep : -zoomStep);
        const _zoom = Number(Math.min(maxZoom, Math.max(minZoom, stepped)).toFixed(2));
        if (_zoom === currZoom) {
            return;
        }
        const point = this.#toContainerPoint(e.clientX, e.clientY);
        const scaleCenter = {
            x: point.x,
            y: -point.y,
        };

        const currentPoint = { ...imgData.centerPoint };
        currentPoint.y = -currentPoint.y;

        const newCenterPoint = {
            x: ((currentPoint.x - scaleCenter.x) / currZoom) * _zoom + scaleCenter.x,
            y: -(((currentPoint.y - scaleCenter.y) / currZoom) * _zoom + scaleCenter.y),
        };

        const newWidth = (imgData.width / currZoom) * _zoom;
        const newHeight = (imgData.height / currZoom) * _zoom;

        const newImgDataState = {
            width: newWidth,
            height: newHeight,
            centerPoint: newCenterPoint,
        };
        // after the commit a controlled parent has answered: a zoom it did not accept is undone
        this.#setLayout(
            {
                imgData: newImgDataState,
                zoom: _zoom,
            },
            () => this.#syncRotateAndZoom()
        );

        this.adapter.notifyZoomChange(_zoom);
    };

    // each drag surface captures the pointer so moves and release arrive outside it too
    handleCornerPointerDown = (e: Pick<PointerEvent, 'button' | 'currentTarget' | 'pointerId' | 'preventDefault'>) => {
        const currentTarget = e.currentTarget;
        if (!(currentTarget instanceof HTMLElement) || isSecondaryPress(e)) {
            return;
        }
        e.preventDefault();
        currentTarget.setPointerCapture(e.pointerId);
        this.#startCornerResize(currentTarget.dataset.dir as CornerDir);
    };

    handleCropperBoxPointerDown = (e: Pick<PointerEvent, 'button' | 'clientX' | 'clientY' | 'currentTarget' | 'pointerId' | 'target'>) => {
        if (e.target instanceof HTMLElement && e.target.dataset.dir) {
            // a press on a resize handle belongs to the handle
            return;
        }
        const { currentTarget } = e;
        if (!(currentTarget instanceof Element) || isSecondaryPress(e)) {
            return;
        }
        currentTarget.setPointerCapture(e.pointerId);
        this.#cropperBoxMoveStart = {
            x: e.clientX,
            y: e.clientY,
        };
        this.#moveRange = this.#getMoveRange();
    };

    /**
     * Moves the box with the arrow keys by KEYBOARD_STEP px; Shift moves the bottom right corner instead, through
     * the drag path, so the box keeps to the container and the aspect ratio. Only with resize handles shown, as
     * with a pointer.
     */
    handleCropperBoxKeyDown = (e: Pick<KeyboardEvent, 'altKey' | 'ctrlKey' | 'key' | 'metaKey' | 'preventDefault' | 'shiftKey'>) => {
        // Alt/Ctrl/Meta plus an arrow is a browser or OS shortcut
        if (e.altKey || e.ctrlKey || e.metaKey) {
            return;
        }
        const direction = new Map([
            ['ArrowLeft', [-1, 0]],
            ['ArrowRight', [1, 0]],
            ['ArrowUp', [0, -1]],
            ['ArrowDown', [0, 1]],
        ]).get(e.key);
        if (!direction || !this.getStates().loaded) {
            return;
        }
        const dx = direction[0] * KEYBOARD_STEP;
        const dy = direction[1] * KEYBOARD_STEP;
        if (!e.shiftKey) {
            e.preventDefault();
            this.#moveBoxBy(dx, dy, this.#getMoveRange());
        } else if (this.getProps().showResizeBox) {
            e.preventDefault();
            this.#resizeCornerBy(dx, dy);
        }
    };

    handleMaskPointerDown = (e: Pick<PointerEvent, 'button' | 'clientX' | 'clientY' | 'currentTarget' | 'pointerId' | 'target'>) => {
        const { currentTarget } = e;
        if (!(currentTarget instanceof Element) || currentTarget !== e.target || isSecondaryPress(e)) {
            return;
        }
        currentTarget.setPointerCapture(e.pointerId);
        this.#imgMoveStart = {
            x: e.clientX,
            y: e.clientY,
        };
    };

    getCropperCanvas = () => {
        if (!this.getStates().loaded) {
            throw new Error('[Semi] Cropper: getCropperCanvas called before the image loaded');
        }
        const { cropperBox, imgData, rotate, zoom } = this.getStates();
        const { fill } = this.getProps();
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = this.adapter.getImg();

        const angle = (rotate * Math.PI) / 180;
        const sine = Math.abs(Math.sin(angle));
        const cosine = Math.abs(Math.cos(angle));
        const imgWidth = this.#naturalImage.originalWidth;
        const imgHeight = this.#naturalImage.originalHeight;
        const containerWidth = imgWidth * cosine + imgHeight * sine;
        const containerHeight = imgHeight * cosine + imgWidth * sine;

        // when the crop area does not intersect the bounding box, the result is a blank image
        const cropperContainerWidth = containerWidth * zoom * this.#naturalImage.scale;
        const cropperContainerHeight = containerHeight * zoom * this.#naturalImage.scale;
        const cropperContainerTop = imgData.centerPoint.y - cropperContainerHeight / 2;
        const cropperContainerLeft = imgData.centerPoint.x - cropperContainerWidth / 2;
        const cropperBoxLeft = cropperBox.centerPoint.x - cropperBox.width / 2;
        const cropperBoxTop = cropperBox.centerPoint.y - cropperBox.height / 2;
        const realZoom = zoom * this.#naturalImage.scale;

        const relativeCropLeft = (cropperBoxLeft - cropperContainerLeft) / realZoom;
        const relativeCropTop = (cropperBoxTop - cropperContainerTop) / realZoom;
        const relativeWidth = cropperBox.width / realZoom;
        const relativeHeight = cropperBox.height / realZoom;
        const relativeCropRight = relativeCropLeft + relativeWidth;
        const relativeCropBottom = relativeCropTop + relativeHeight;

        if (relativeCropRight < 0 || relativeCropBottom < 0 || relativeCropLeft > containerWidth || relativeCropTop > containerHeight) {
            const emptyCanvas = document.createElement('canvas');
            const ctx = emptyCanvas.getContext('2d');
            emptyCanvas.width = relativeWidth;
            emptyCanvas.height = relativeHeight;
            ctx.fillStyle = fill;
            ctx.fillRect(0, 0, relativeWidth, relativeHeight);
            return emptyCanvas;
        }

        canvas.width = containerWidth;
        canvas.height = containerHeight;
        ctx.fillStyle = fill;
        ctx.fillRect(0, 0, containerWidth, containerHeight);

        const halfWidth = containerWidth / 2;
        const halfHeight = containerHeight / 2;
        ctx.translate(halfWidth, halfHeight);
        ctx.rotate((rotate * Math.PI) / 180);
        ctx.translate(-halfWidth, -halfHeight);

        const imgX = (containerWidth - imgWidth) / 2;
        const imgY = (containerHeight - imgHeight) / 2;
        ctx.drawImage(img, 0, 0, imgWidth, imgHeight, imgX, imgY, imgWidth, imgHeight);

        const canvas2 = document.createElement('canvas');
        const ctx2 = canvas2.getContext('2d');
        // clamp the crop area to the canvas, or pixels outside it come out with wrong colors
        let realLeft = relativeCropLeft;
        let realTop = relativeCropTop;
        let realWidth = relativeWidth;
        let realHeight = relativeHeight;

        if (relativeCropLeft < 0) {
            realLeft = 0;
        }
        if (relativeCropTop < 0) {
            realTop = 0;
        }
        if (relativeCropRight > containerWidth) {
            realWidth = containerWidth - realLeft;
        } else if (relativeCropLeft < 0) {
            realWidth = relativeCropRight;
        }

        if (relativeCropBottom > containerHeight) {
            realHeight = containerHeight - realTop;
        } else if (relativeCropTop < 0) {
            realHeight = relativeCropBottom;
        }

        canvas2.width = relativeWidth;
        canvas2.height = relativeHeight;
        ctx2.fillStyle = fill;
        ctx2.fillRect(0, 0, relativeWidth, relativeHeight);
        const imgDataResult = ctx.getImageData(realLeft, realTop, realWidth, realHeight);
        ctx2.putImageData(imgDataResult, relativeCropLeft < 0 ? -relativeCropLeft : 0, relativeCropTop < 0 ? -relativeCropTop : 0);
        return canvas2;
    };
}
