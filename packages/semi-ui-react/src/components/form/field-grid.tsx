import React from 'react';
import clsx from 'clsx';
import { cssClasses } from '@fibrae/semi-foundation/components/form/constants';
import { type ColProps, Col, Row } from '../grid';

const prefix = cssClasses.PREFIX;

interface FieldGridProps {
    label?: React.ReactNode;
    /** The main content as the caller builds it, including its own wrapper element */
    children?: React.ReactNode;
    labelAlign?: string;
    labelCol?: ColProps;
    wrapperCol?: ColProps;
    labelPosition?: string;
    /** Wraps the columns in their own Row, for a field whose columns the Form does not set */
    row?: boolean;
}

/** The label and main content of a field, FormSlot or FormInputGroup, in columns when both cols are set. */
export default function FieldGrid({ label, children, labelAlign, labelCol, wrapperCol, labelPosition, row }: FieldGridProps) {
    if (!labelCol || !wrapperCol) {
        return (
            <>
                {label}
                {children}
            </>
        );
    }

    const labelColumn = (
        <Col {...labelCol} className={clsx(labelAlign && `${prefix}-col-${labelAlign}`, labelCol.className)}>
            {label}
        </Col>
    );

    const columns = (
        <>
            {/* a top label takes a line of its own, or a Row would lay it out beside the wrapper column */}
            {labelPosition === 'top' ? <div style={{ flexBasis: '100%' }}>{labelColumn}</div> : labelColumn}
            <Col {...wrapperCol}>{children}</Col>
        </>
    );

    return row ? <Row>{columns}</Row> : columns;
}
