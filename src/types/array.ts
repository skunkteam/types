import { autoCastAll, wrapAutoCastAll } from '../autocast';
import { BaseTypeImpl, createType } from '../base-type';
import type { ArrayTypeConfig, MessageDetails, Result, TypeImpl, TypeOf, ValidationOptions, Visitor } from '../interfaces';
import {
    castArray,
    decodeOptionalName,
    define,
    evalAdditionalChecks,
    isValidIdentifier,
    prependPathToDetails,
    wrapperName,
} from '../utils';
import { unknownArray } from './unknown';

/**
 * The implementation behind types created with {@link array}.
 */
export class ArrayType<ElementType extends BaseTypeImpl<Element>, Element, ResultType extends Element[]> extends BaseTypeImpl<
    ResultType,
    ArrayTypeConfig
> {
    /** {@inheritdoc BaseTypeImpl.basicType} */
    readonly basicType!: 'array';
    /** {@inheritdoc BaseObjectLikeTypeImpl.isDefaultName} */
    readonly isDefaultName: boolean;
    /** {@inheritdoc BaseTypeImpl.name} */
    readonly name: string;

    constructor(
        readonly elementType: ElementType,
        /** {@inheritdoc BaseTypeImpl.typeConfig} */
        readonly typeConfig: ArrayTypeConfig,
        name?: string,
    ) {
        super();
        this.isDefaultName = !name;
        this.name = name || defaultName(elementType);
    }

    /** {@inheritdoc BaseTypeImpl.typeValidator} */
    protected override typeValidator(input: unknown, options: ValidationOptions): Result<ResultType> {
        // Is input an array?
        if (!unknownArray.is(input)) {
            return this.createResult(input, undefined, { kind: 'invalid basic type', expected: 'array' });
        }

        // Do all elements satisfy the element-type?
        const failureDetails: (string | MessageDetails)[] = [];
        const validValues: Element[] | undefined = options.mode === 'construct' ? [] : undefined;
        for (let index = 0; index < input.length; index++) {
            const innerResult = this.elementType.validate(input[index], options);
            if (innerResult.ok) {
                validValues?.push(innerResult.value);
            } else {
                failureDetails.push(...prependPathToDetails(innerResult, index));
            }
        }

        // Does the array satisfy the min/max-items specs?
        const { maxLength, minLength, customMessage } = this.typeConfig;
        failureDetails.push(
            ...evalAdditionalChecks(
                {
                    maxLength: maxLength == null || input.length <= maxLength,
                    minLength: minLength == null || input.length >= minLength,
                },
                customMessage,
                input,
                violation => ({ kind: 'length out of range', violation, config: this.typeConfig }),
            ),
        );

        return this.createResult(input, !failureDetails.length && validValues ? validValues : input, failureDetails);
    }

    /** {@inheritdoc BaseTypeImpl.accept} */
    accept<R>(visitor: Visitor<R>): R {
        return visitor.visitArrayType(this);
    }

    /** {@inheritdoc BaseTypeImpl.maybeStringify} */
    override maybeStringify(value: ResultType): string {
        const { elementType } = this;
        const parts: string[] = [];
        for (let i = 0; i < value.length; i++) {
            parts.push(elementType.maybeStringify(value[i] as Element) ?? 'null');
        }
        return `[${parts.join(',')}]`;
    }
}
define(ArrayType, 'autoCaster', castArray);
define(ArrayType, 'basicType', 'array');

// Defined outside class definition, because TypeScript somehow ends up in a wild-typings-goose-chase that takes
// up to a minute or more. We have to make sure consuming libs don't have to pay this penalty ever.
define(ArrayType, 'createAutoCastAllType', function (this: ArrayType<BaseTypeImpl<any>, any, any[]>) {
    const name = this.typeParser ? wrapperName(this, 'AutoCastAll') : this.isDefaultName ? undefined : this.name;
    return wrapAutoCastAll(this, new ArrayType(autoCastAll(this.elementType), this.typeConfig, name));
});

/**
 * Create a type that checks whether the input is an array and all elements conform to the given `elementType`.
 *
 * @param args - optional name and element-type
 */
export function array<ElementType extends BaseTypeImpl<any>>(
    ...args:
        | [name: string, elementType: ElementType, typeConfig?: ArrayTypeConfig]
        | [elementType: ElementType, typeConfig?: ArrayTypeConfig]
): TypeImpl<ArrayType<ElementType, TypeOf<ElementType>, Array<TypeOf<ElementType>>>> {
    const [name, elementType, typeConfig] = decodeOptionalName(args);
    return createType(new ArrayType(elementType, typeConfig ?? {}, name));
}

function defaultName({ name }: BaseTypeImpl<unknown>) {
    return isValidIdentifier(name) ? `${name}[]` : `Array<${name}>`;
}
