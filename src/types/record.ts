import { autoCastAll, wrapAutoCastAll } from '../autocast';
import { BaseTypeImpl, createType } from '../base-type';
import type { MessageDetails, Result, TypeImpl, ValidationOptions, Visitor } from '../interfaces';
import {
    decodeOptionalName,
    define,
    hasOwnProperty,
    isSingle,
    prependPathToDetails,
    printKey,
    setOwnProperty,
    stringStringify,
    wrapperName,
} from '../utils';
import { unknownRecord } from './unknown';

/**
 * The implementation behind types created with {@link record}.
 */
export class RecordType<
    KeyTypeImpl extends BaseTypeImpl<KeyType>,
    KeyType extends number | string,
    ValueTypeImpl extends BaseTypeImpl<ValueType>,
    ValueType,
    ResultType extends Record<KeyType, ValueType> = Record<KeyType, ValueType>,
> extends BaseTypeImpl<ResultType> {
    /** {@inheritdoc BaseTypeImpl.basicType} */
    readonly basicType!: 'object';
    /** {@inheritdoc BaseObjectLikeTypeImpl.isDefaultName} */
    readonly isDefaultName: boolean;
    /** {@inheritdoc BaseTypeImpl.name} */
    readonly name: string;
    /** {@inheritdoc BaseTypeImpl.typeConfig} */
    readonly typeConfig: undefined;

    constructor(
        readonly keyType: KeyTypeImpl,
        readonly valueType: ValueTypeImpl,
        name?: string,
        readonly strict = true,
    ) {
        super();
        this.isDefaultName = !name;
        this.name = name || `Record<${keyType.name}, ${valueType.name}>`;
    }

    /** {@inheritdoc BaseTypeImpl.typeValidator} */
    protected typeValidator(input: unknown, options: ValidationOptions): Result<ResultType> {
        if (!unknownRecord.is(input)) {
            return this.createResult(input, undefined, { kind: 'invalid basic type', expected: 'object' });
        }
        const constructResult = options.mode === 'construct' ? ({} as Record<KeyType, ValueType>) : undefined;
        const details: MessageDetails[] = [];
        const missingKeys = this.keyType.enumerableLiteralDomain && new Set(this.keyType.enumerableLiteralDomain);
        for (const [key, value] of Object.entries(input)) {
            const keyResult = this.keyType.validate(key, options);
            if (!keyResult.ok) {
                this.strict && details.push({ kind: 'invalid key', property: key, failure: keyResult });
                continue;
            }
            const valueResult = this.valueType.validate(value, options);
            missingKeys?.delete(keyResult.value);
            if (!valueResult.ok) {
                details.push(...prependPathToDetails(valueResult, key));
            } else if (constructResult) {
                if (hasOwnProperty(constructResult, keyResult.value)) {
                    const targetKey = String(keyResult.value);
                    details.push({
                        kind: 'custom message',
                        message:
                            targetKey === key
                                ? `duplicate key <${printKey(key)}>`
                                : `key <${printKey(key)}> maps to duplicate key <${printKey(targetKey)}>`,
                    });
                } else {
                    setOwnProperty(constructResult, keyResult.value, valueResult.value);
                }
            }
        }
        if (missingKeys?.size) {
            for (const key of missingKeys) {
                details.push({ type: this.valueType, kind: 'missing property', property: String(key) });
            }
        }
        return this.createResult(input, constructResult ?? input, details);
    }

    /** {@inheritdoc BaseTypeImpl.accept} */
    accept<R>(visitor: Visitor<R>): R {
        return visitor.visitRecordType(this);
    }

    /** {@inheritdoc BaseTypeImpl.maybeStringify} */
    override maybeStringify(value: ResultType): string {
        const { keyType, valueType, strict } = this;
        return (
            '{' +
            Object.entries(value)
                .map(([key, propValue]) => {
                    if (!strict && !keyType.is(key)) return;
                    const propString = valueType.maybeStringify(propValue as ValueType);
                    return propString && `${stringStringify(key)}:${propString}`;
                })
                .filter(Boolean)
                .join(',') +
            '}'
        );
    }
}
define(RecordType, 'basicType', 'object');

// Defined outside class definition, because TypeScript somehow ends up in a wild-typings-goose-chase that takes
// up to a minute or more. We have to make sure consuming libs don't have to pay this penalty ever.
define(
    RecordType,
    'createAutoCastAllType',
    function (this: RecordType<BaseTypeImpl<number | string>, number | string, BaseTypeImpl<any>, any, Record<number | string, any>>) {
        const { keyType, valueType, strict } = this;
        const name = wrapperName(this, 'AutoCastAll');
        return wrapAutoCastAll(this, new RecordType(autoCastAll(keyType), autoCastAll(valueType), name, strict));
    },
);

/**
 * Create a type-validator for dictionary / record objects whose keys conform to `keyType` and values conform to `valueType`.
 *
 * @remarks
 * Unlike {@link object}, `record` validates all keys strictly by default (`strict = true`), rejecting objects that contain keys not matching
 * `keyType`. When `strict` is `false`, invalid keys are ignored during validation and omitted in `'construct'` mode (and during
 * serialization), while still requiring every key in `keyType.enumerableLiteralDomain` (if defined) to be present. Numeric key types
 * (`basicType === 'number'`) are automatically wrapped to validate stringified numeric keys.
 *
 * @param args - optional name, key type, value type, and optional `strict` flag (defaults to `true`)
 */
export function record<KeyType extends number | string, ValueType>(
    ...args:
        | [name: string, keyType: BaseTypeImpl<KeyType>, valueType: BaseTypeImpl<ValueType>, strict?: boolean]
        | [keyType: BaseTypeImpl<KeyType>, valueType: BaseTypeImpl<ValueType>, strict?: boolean]
): TypeImpl<RecordType<BaseTypeImpl<KeyType>, KeyType, BaseTypeImpl<ValueType>, ValueType>> {
    const [name, keyType, valueType, strict] = decodeOptionalName(args);
    return createType(new RecordType(acceptNumberLikeKey(keyType), valueType, name, strict));
}

function acceptNumberLikeKey<T extends BaseTypeImpl<number | string>>(type: T): T {
    return type.basicType === 'number' ? (new WrapNumericKeyType(type) as unknown as T) : type;
}

class WrapNumericKeyType<ResultType> extends BaseTypeImpl<ResultType> {
    readonly basicType = 'string';
    readonly typeConfig: undefined;

    constructor(readonly innerType: BaseTypeImpl<ResultType>) {
        super();
    }

    readonly name = this.innerType.name;
    override readonly enumerableLiteralDomain =
        this.innerType.enumerableLiteralDomain && [...this.innerType.enumerableLiteralDomain].map(String);

    protected typeValidator(input: unknown, options: ValidationOptions): Result<ResultType> {
        if (typeof input !== 'string') {
            return this.createResult(input, undefined, { kind: 'invalid basic type', expected: 'string' });
        }
        const number = !input.trim() ? NaN : +input;
        if (Number.isNaN(number)) {
            return this.createResult(input, undefined, `expected key to be numeric (because the key-type is: ${this.name})`);
        }
        const innerResult = this.innerType.validate(number, options);
        if (!innerResult.ok) {
            return this.createResult(input, undefined, innerResult.details);
        }
        const canonical = String(innerResult.value);
        if (options.mode === 'check') {
            if (this.enumerableLiteralDomain && canonical !== input) {
                return this.createResult(input, undefined, {
                    kind: 'invalid literal',
                    expected: isSingle(this.enumerableLiteralDomain) ? this.enumerableLiteralDomain[0] : this.enumerableLiteralDomain,
                });
            }
            return this.createResult(input, input, true);
        }
        return this.createResult(input, this.enumerableLiteralDomain || innerResult.value !== number ? canonical : input, true);
    }

    accept<R>(visitor: Visitor<R>): R {
        return this.innerType.accept(visitor);
    }
}
