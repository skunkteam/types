import { BaseTypeImpl, createType } from './base-type';
import type { TypeImpl } from './interfaces';
import { autoCastFailure } from './symbols';
import { bracketsIfNeeded, metadataDescriptors, printValue } from './utils';
import { ValidationError } from './validation-error';

/**
 * Returns the same type, but with an auto-casting default parser installed.
 *
 * @remarks
 * Each type implementation provides its own auto-cast rules. See builtin types for examples of auto-cast rules.
 */
export function autoCast<T extends BaseTypeImpl<unknown>>(type: T): T {
    const autoCaster = type['autoCaster'];
    const typeParser = type['typeParser'];
    if (!autoCaster || typeParser) return type;
    return (type['_instanceCache'].autoCast ??= createType(type, {
        name: { configurable: true, value: `AutoCast<${bracketsIfNeeded(type.name, '&', '|')}>` },
        typeParser: { configurable: true, value: createAutoCastParser(autoCaster) },
    })) as T;
}

/**
 * Create a recursive autocasting version of the given type.
 *
 * @remarks
 * This will install the appropriate autocaster throughout the nested structure when applicable, preserving any existing parsers.
 */
export function autoCastAll<T extends BaseTypeImpl<unknown>>(type: T): T {
    return (type['_instanceCache'].autoCastAll ??= type['createAutoCastAllType']()) as T;
}

/**
 * Wrap a newly constructed recursive `autoCastAll` target type with `source`'s parser/validator metadata and autocast support.
 * @internal
 */
export function wrapAutoCastAll<T extends BaseTypeImpl<any, any>>(source: BaseTypeImpl<any, any>, target: T): TypeImpl<T> {
    return autoCast(createType(target, metadataDescriptors(source)));
}

function createAutoCastParser<ResultType, TypeConfig>(
    autoCaster: (this: BaseTypeImpl<ResultType, TypeConfig>, value: unknown) => unknown,
): BaseTypeImpl<ResultType, TypeConfig>['typeParser'] {
    return function (this: BaseTypeImpl<ResultType, TypeConfig>, input) {
        const tryResult = ValidationError.try({ type: this, input }, () => autoCaster.call(this, input));
        if (!tryResult.ok) return tryResult;
        const autoCastResult = tryResult.value;
        return this.createResult(
            input,
            autoCastResult,
            autoCastResult !== autoCastFailure || {
                kind: 'custom message',
                message: `could not autocast value: ${printValue(input)}`,
                omitInput: true,
            },
        );
    };
}
