import React, { useId } from 'react';
import clsx from 'clsx';
import { cssClasses } from '@fibrae/semi-foundation/components/form/constants';
import { normalizeFieldError } from '@fibrae/semi-foundation/components/form/errors';
import { getFieldIds } from '@fibrae/semi-foundation/components/form/utils';
import { joinIds, namedRole } from '@fibrae/semi-foundation/utils';
import type { ElementProps } from '../../base/index';
import { useUnwrappedLazy } from '../../hooks/index';
import { hasContent } from '../../utils/index';
import { useFieldBridgeContext } from './context';
import ErrorMessage, { type ErrorMessageProps } from './error-message';
import FieldGrid from './field-grid';
import Label, { type LabelProps } from './label';

const prefix = cssClasses.PREFIX;

export interface SlotProps extends ElementProps<'div'> {
    className?: string;
    style?: React.CSSProperties;
    label?: LabelProps | React.ReactNode;
    noLabel?: boolean;
    labelPosition?: 'top' | 'left';
    /** A message, messages, or the props of the ErrorMessage */
    error?: ErrorMessageProps | string | string[];
    children?: React.ReactNode;
    /** Attached to the root div */
    ref?: React.Ref<HTMLDivElement>;
}

function isConfig(value: unknown): value is object {
    return value !== null && (typeof value === 'object' || typeof value === 'function') && !React.isValidElement(value) && !Array.isArray(value);
}

export default function FormSlot({ children, label: rawLabel, className, style, error, noLabel, labelPosition: slotLabelPosition, ref, ...rest }: SlotProps) {
    const fieldBridge = useFieldBridgeContext();
    const label = useUnwrappedLazy(rawLabel);

    const generatedId = useId();
    let slotError = null;

    const formProps = fieldBridge ? fieldBridge.getFormProps(['labelPosition', 'labelWidth', 'labelAlign', 'labelCol', 'wrapperCol', 'classNames', 'styles']) : {};
    const { labelCol, wrapperCol, labelWidth, labelAlign } = formProps;
    const labelPosition = slotLabelPosition || formProps.labelPosition || 'top';

    const slotCls = clsx(
        {
            [`${prefix}-field`]: true,
            [`${prefix}-slot`]: true,
        },
        className
    );

    if (error != null) {
        const emProps: ErrorMessageProps = typeof error === 'string' || Array.isArray(error) ? { error: normalizeFieldError(error) } : error;
        slotError = <ErrorMessage {...emProps} />;
    }

    const labelConfig = (isConfig(label) ? label : { text: label }) as LabelProps;

    // a rendered label names the slot, so the slot becomes a group its content belongs to
    const labelId = !noLabel && hasContent(labelConfig.text ?? labelConfig.children) ? labelConfig.id || getFieldIds(generatedId).label : undefined;

    const mergeLabelProps = {
        align: labelAlign,
        width: labelWidth,
        ...labelConfig,
        id: labelId ?? labelConfig.id,
    };

    const ariaLabelledby = joinIds(rest['aria-labelledby'], labelId);
    const mainCls = clsx(`${prefix}-field-main`, `${prefix}-slot-main`, formProps.classNames?.content);

    return (
        <div role={namedRole({ ...rest, 'aria-labelledby': ariaLabelledby })} {...rest} ref={ref} className={slotCls} style={style} aria-labelledby={ariaLabelledby} x-label-pos={labelPosition}>
            <FieldGrid label={!noLabel && <Label {...mergeLabelProps} />} labelAlign={labelAlign} labelCol={labelCol} labelPosition={labelPosition} wrapperCol={wrapperCol}>
                <div className={mainCls} style={formProps.styles?.content}>
                    {children}
                    {slotError}
                </div>
            </FieldGrid>
        </div>
    );
}
