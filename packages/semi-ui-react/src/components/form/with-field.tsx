import type React from 'react';
import { isValidElement, memo, useEffect, useRef, useState, useInsertionEffect, useLayoutEffect, useEffectEvent, useId, useSyncExternalStore } from 'react';
import clsx from 'clsx';
import { cssClasses, FIELD_PROP_KEYS } from '@fibrae/semi-foundation/components/form/constants';
import FieldStore from '@fibrae/semi-foundation/components/form/field-store';
import { type FieldRegistrationView, createFieldRegistration, getFieldAriaProps, isRequiredByRules, mergeFieldConfig, resolveFieldInitValue, resolveFieldView } from '@fibrae/semi-foundation/components/form/utils';
import { shallowEqualObjects, warning } from '@fibrae/semi-foundation/utils';
import * as ObjectUtil from '@fibrae/semi-foundation/utils/object';
import { useUnwrappedLazy } from '../../hooks/index';
import { cloneDeep, hasContent } from '../../utils/index';
import ErrorMessage, { type ErrorMessageInternalProps } from './error-message';
import FieldGrid from './field-grid';
import { useFieldBridge, useArrayFieldState } from './hooks';
import type { FieldProps } from './interface';
import Label, { type LabelProps } from './label';

function getDisplayName(WrappedComponent: React.ElementType) {
    if (typeof WrappedComponent === 'string') {
        return 'SemiField';
    }
    const originName = WrappedComponent.displayName || WrappedComponent.name;
    return originName ? `SemiField${originName}` : 'SemiField';
}

function shallowEqualArray(a: unknown[], b: unknown[]) {
    return a.length === b.length && a.every((item, i) => Object.is(item, b[i]));
}

interface MemoizedFieldProps {
    render: () => React.ReactNode;
    deps: unknown[];
    fieldProps: Record<string, unknown>;
}

/**
 * Skips rendering the wrapped component while the field state and every prop stay the same, as a Form or ArrayField
 * context update re-renders the field. `render` is ignored on a skip. Props are compared key by key because wrappers
 * such as Tooltip add and remove injected handlers via cloneElement.
 */
const MemoizedField = memo(
    function MemoizedField({ render }: MemoizedFieldProps) {
        return render();
    },
    (prev, next) => shallowEqualArray(prev.deps, next.deps) && shallowEqualObjects(prev.fieldProps, next.fieldProps)
);

const prefix = cssClasses.PREFIX;

const InternalErrorMessage = ErrorMessage as (props: ErrorMessageInternalProps) => React.ReactNode;

export interface WithFieldOption {
    valueKey?: string;
    onKeyChangeFnName?: string;
    valuePath?: string;
    shouldMemo?: boolean;
    shouldInject?: boolean;
}

function mergeOptions(opts: WithFieldOption | undefined, props: { field?: unknown }) {
    const defaultOpts = {
        valueKey: 'value',
        onKeyChangeFnName: 'onChange',
        valuePath: '',
        shouldInject: true,
        shouldMemo: true,
    };
    const options = { ...defaultOpts, ...opts };

    // A declared `field` always injects (a Checkbox or Radio used outside its Group); otherwise options decide
    const shouldInject = props.field !== undefined ? true : options.shouldInject;

    return { options, shouldInject };
}

// Besides the shared field props: id and name, which the field sets on the control itself, and the props that would
// give the control a second source of truth, as its initial value comes in through initValue
const fieldOwnKeys = new Set<string>([...FIELD_PROP_KEYS, 'id', 'name', 'onChange', 'isInInputGroup', 'showValidateIcon', 'checked', 'defaultChecked', 'defaultValue']);

function controlProps(props: Record<string, any>) {
    return Object.fromEntries(Object.entries(props).filter(([key]) => !fieldOwnKeys.has(key)));
}

// A plain object rather than a ref: the registration built in render keeps `read`, satisfying the Compiler `refs` rule
class LatestView {
    #view: FieldRegistrationView;

    constructor(view: FieldRegistrationView) {
        this.#view = view;
    }

    read = () => this.#view;

    sync(view: FieldRegistrationView) {
        this.#view = view;
    }
}

function createField<C extends React.ElementType>(Component: C, opts: WithFieldOption | undefined, insetLabel: boolean): React.ComponentType<FieldProps<React.ComponentProps<C>>> {
    // the injected props are assembled dynamically, so they cannot be checked against the generic C
    const Control: React.ElementType = Component;

    function InjectedField(props: any) {
        const { field, noLabel, noErrorMessage, isInInputGroup, initValue, validateStatus, rules, name, fieldClassName, fieldStyle, helpText, extraText, pure, id } = props;
        const label = useUnwrappedLazy(props.label);
        const rest = controlProps(props);
        const { options } = mergeOptions(opts, props);

        // two Forms on a page may share a field name, so the name cannot be the DOM id
        const generatedId = useId();

        const fieldBridge = useFieldBridge();
        const inForm = fieldBridge !== undefined;

        const formProps = inForm ? fieldBridge.getFormProps(['labelPosition', 'labelWidth', 'labelAlign', 'labelCol', 'wrapperCol', 'disabled', 'showValidateIcon', 'extraTextPosition', 'stopValidateWithError', 'trigger', 'allowEmpty', 'keepState', 'schema', 'validator', 'classNames', 'styles']) : {};
        const required = inForm && isRequiredByRules(formProps, rules);
        const { labelPosition: labelPos, labelWidth: mergeLabelWidth, labelAlign: mergeLabelAlign, labelCol: mergeLabelCol, wrapperCol: mergeWrapperCol, extraTextPosition: mergeExtraPos, trigger: mergeTrigger } = mergeFieldConfig(props, formProps);

        const arrayFieldState = useArrayFieldState();
        const inArrayField = Boolean(arrayFieldState.inArrayField);
        // read from the Form instance: subscribing to the form state would re-render every field on each change
        const readValueInForm = () => (arrayFieldState.values ? ObjectUtil.get(arrayFieldState.values, field) : fieldBridge.getValue(field));
        const readInitValue = () => resolveFieldInitValue(initValue, inForm && typeof field !== 'undefined' ? readValueInForm() : undefined, arrayFieldState.shouldUseInitValue);
        const initVal = readInitValue();

        // copied once: the field's value must not share objects with the caller's initValue. validateStatus only
        // overrides the shown status, so it does not seed the field's own one.
        const [store] = useState(() => new FieldStore({ value: cloneDeep(initVal) }));
        const { value, touched, error, status } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
        const validateOnMount = mergeTrigger.includes('mount');

        const a11yId = id || generatedId;
        const {
            ids,
            labelConfig,
            labelText,
            labelPosition: mergeLabelPos,
            insetShown,
            warnInsetFallback,
            shownStatus,
            wrapInRow,
        } = resolveFieldView<LabelProps, React.ReactNode>({
            id: a11yId,
            field,
            label,
            isNode: (node) => isValidElement(node),
            noLabel,
            validateStatus,
            status,
            labelPosition: labelPos,
            labelCol: mergeLabelCol,
            wrapperCol: mergeWrapperCol,
            formHasCols: Boolean(formProps.labelCol && formProps.wrapperCol),
            insetSupported: insetLabel,
            hasPrefix: hasContent(rest.prefix),
            hasTrigger: typeof rest.triggerRender === 'function',
        });
        useEffect(() => {
            warning(warnInsetFallback, `[Semi Form]: ${getDisplayName(Component)} has no inset label, so Field "${field}" is laid out with labelPosition 'top'`);
        }, [warnInsetFallback, field]);

        // The registration reads the props of the latest commit: the Form keeps the one registered, and the insertion
        // phase runs before the layout effects of the wrapped control, which may report a change with this render's props
        const view: FieldRegistrationView = { props, formProps, arrayFieldKeepState: arrayFieldState.keepState };
        const [latest] = useState(() => new LatestView(view));
        const createRegistration = (registeredInitValue: unknown) => createFieldRegistration({ id: generatedId, field, store, initValue: registeredInitValue, valuePath: options.valuePath, inArrayField }, latest.read);
        const registration = createRegistration(initVal);
        const lastRegistered = useRef<{ field: string; initValue: unknown; valueInForm: unknown }>(undefined);

        const handleChange = (newValue: any, e: unknown, ...other: unknown[]) => {
            const fnKey = options.onKeyChangeFnName;
            fieldBridge.changeFieldValue(registration, newValue, {
                onChange: (latestValues) => {
                    if (fnKey in props && typeof props[fnKey] === 'function') {
                        props[fnKey](newValue, e, ...other, latestValues);
                    }
                },
            });
        };

        const handleBlur = (...e: any[]) => {
            props.onBlur?.(...e);
            fieldBridge.blurField(registration);
        };

        useInsertionEffect(() => {
            latest.sync(view);
        });

        const registerField = useEffectEvent(() => {
            // StrictMode registers again after the mount validation set the error;
            // the foundation reads the latest store
            // An Activity shows the field again without rendering it, so its initial value is read again here, unless the
            // form still holds what this field registered (StrictMode): that is not an initial value
            const last = lastRegistered.current;
            let registered = registration;
            if (last?.field === field) {
                registered = createRegistration(Object.is(fieldBridge.getValue(field), last.valueInForm) ? last.initValue : readInitValue());
            }
            fieldBridge.register(field, registered);
            lastRegistered.current = { field, initValue: registered.initValue, valueInForm: fieldBridge.getValue(field) };
            return registered;
        });
        const unRegister = fieldBridge?.unRegister;
        useLayoutEffect(() => {
            if (!inForm || typeof field === 'undefined') {
                return undefined;
            }
            const registered = registerField();
            return () => unRegister(registered);
        }, [inForm, field, unRegister]);

        // after registration, so it does not write the result to the form state a second time
        const validateMounted = useEffectEvent(() => {
            if (inForm && validateOnMount) {
                void fieldBridge.validateField(registration, value);
            }
        });
        useLayoutEffect(() => {
            validateMounted();
        }, []);

        useEffect(() => {
            warning(!inForm, '[Semi Form]: Field Component must be use inside the Form, please check your dom declaration');
        }, [inForm]);
        if (!inForm) {
            return null;
        }

        const renderField = () => {
            const extraCls = clsx(
                `${prefix}-field-extra`,
                {
                    [`${prefix}-field-extra-string`]: typeof extraText === 'string',
                    [`${prefix}-field-extra-middle`]: mergeExtraPos === 'middle',
                    [`${prefix}-field-extra-bottom`]: mergeExtraPos === 'bottom',
                },
                formProps.classNames?.extra
            );

            const extraContent = extraText ? (
                <div id={ids.extraText} className={extraCls} style={formProps.styles?.extra} x-semi-prop="extraText">
                    {extraText}
                </div>
            ) : null;

            const newProps: Record<string, any> = {
                id: a11yId,
                ...rest,
                disabled: rest.disabled ?? formProps.disabled,
                onBlur: handleBlur,
                [options.onKeyChangeFnName]: handleChange,
                [options.valueKey]: value,
                validateStatus: shownStatus,
                ...getFieldAriaProps({
                    own: rest,
                    ids,
                    rulesRequired: required,
                    label: labelConfig,
                    labelPosition: mergeLabelPos,
                    noLabel,
                    noErrorMessage,
                    pure,
                    inGroup: isInInputGroup,
                    hasHelpText: Boolean(helpText),
                    hasExtraText: Boolean(extraText),
                    error,
                    status,
                    shownStatus,
                }),
            };
            if (options.onKeyChangeFnName !== 'onChange') {
                // the control reports its value through another handler, so its own onChange still reaches the caller
                newProps.onChange = props.onChange;
            }

            if (name) {
                newProps.name = name;
            }

            const fieldCls = clsx({
                [`${prefix}-field`]: true,
                [`${prefix}-field-${name}`]: name,
                [fieldClassName]: fieldClassName,
            });

            if (insetShown) {
                newProps.insetLabel = labelText;
                newProps.insetLabelId = ids.label;
            }

            if (isInInputGroup) {
                return <Control {...newProps} />;
            }

            if (pure) {
                newProps.className = clsx(rest.className, {
                    [`${prefix}-field-pure`]: true,
                    [`${prefix}-field-${name}`]: name,
                    [fieldClassName]: fieldClassName,
                });
                return <Control {...newProps} />;
            }

            let labelContent = null;
            if (!noLabel && mergeLabelPos !== 'inset') {
                // id, name and text come last: they must match what the control references
                labelContent = <Label required={required} align={mergeLabelAlign} width={mergeLabelWidth} {...labelConfig} id={ids.label} name={a11yId} text={labelText} />;
            }

            const fieldMainContent = (
                <div className={clsx(`${prefix}-field-main`, formProps.classNames?.content)} style={formProps.styles?.content}>
                    {mergeExtraPos === 'middle' && extraContent}
                    <Control {...newProps} />
                    {!noErrorMessage && <InternalErrorMessage error={error} errorMessageId={ids.errorMessage} helpText={helpText} helpTextId={ids.helpText} showValidateIcon={formProps.showValidateIcon} validateStatus={shownStatus} />}
                    {mergeExtraPos === 'bottom' && extraContent}
                </div>
            );

            return (
                <div className={fieldCls} style={fieldStyle} x-extra-pos={mergeExtraPos} x-field-id={field} x-label-pos={mergeLabelPos}>
                    <FieldGrid label={labelContent} labelAlign={mergeLabelAlign} labelCol={mergeLabelCol} labelPosition={mergeLabelPos} row={wrapInRow} wrapperCol={mergeWrapperCol}>
                        {fieldMainContent}
                    </FieldGrid>
                </div>
            );
        };

        if (!options.shouldMemo) {
            // a component with inner state must not be memoized, or it would miss its own state updates
            return renderField();
        }
        return (
            <MemoizedField deps={[value, error, touched, status, field, required, wrapInRow, mergeLabelPos, mergeLabelAlign, mergeLabelWidth, mergeLabelCol, mergeWrapperCol, mergeExtraPos, formProps.disabled, formProps.showValidateIcon, formProps.classNames, formProps.styles]} fieldProps={props} render={renderField} />
        );
    }

    // a Form whose children are a function, or whose parent calls useForm, recreates every field element on each change
    const FieldShell = mergeOptions(opts, {}).options.shouldMemo ? memo(InjectedField) : InjectedField;

    function SemiField(props: any) {
        const { options, shouldInject } = mergeOptions(opts, props);

        const missingField = typeof props.field === 'undefined' && options.shouldInject;
        useEffect(() => {
            warning(missingField, "[Semi Form]: 'field' is required, please check your props of Field Component");
        }, [missingField]);

        if (!shouldInject) {
            // not a field: only the Form-specific props are dropped, the control's own ones pass through
            return <Control {...controlProps(props)} id={props.id} name={props.name} onChange={props.onChange} />;
        }
        return <FieldShell {...props} />;
    }
    SemiField.displayName = getDisplayName(Component);
    return SemiField;
}

/**
 * With labelPosition 'inset' the component receives insetLabel and insetLabelId and must render the label with
 * that id.
 */
export default function withField<C extends React.ElementType>(Component: C, opts?: WithFieldOption): React.ComponentType<FieldProps<React.ComponentProps<C>>> {
    return createField(Component, opts, true);
}

/** withField for the built-in components that render no inset label: labelPosition 'inset' falls back to 'top' */
export function withTopLabelField<C extends React.ElementType>(Component: C, opts?: WithFieldOption): React.ComponentType<FieldProps<React.ComponentProps<C>>> {
    return createField(Component, opts, false);
}
