import type { BaseTypeImpl } from '../base-type';
import type { BasicType, Failure, OneOrMore, Result, ValidationResult } from '../interfaces';
import { autoCastFailure } from '../symbols';

/**
 * Type guard for `OneOrMore`
 * @remarks
 * This checks if the array has at least one element.
 */
export function isOneOrMore<T>(arr: T[]): arr is OneOrMore<T> {
    return arr.length > 0;
}

/**
 * Returns the original array if and only if it has at least one element.
 */
export function checkOneOrMore<T>(arr: T[]): OneOrMore<T> {
    // istanbul ignore if
    if (!isOneOrMore(arr)) {
        throw new Error('expected at least one element, got nothing');
    }
    return arr;
}

export function isSingle<T>(arr: T[]): arr is [T] {
    return arr.length === 1;
}

export function hasOwnProperty<Key extends PropertyKey>(obj: object, key: Key): obj is Record<Key, unknown> {
    return Object.prototype.hasOwnProperty.call(obj, key);
}

const VALID_IDENTIFIER_RE = /^[a-z_$][a-z_$0-9]*$/i;
export function isValidIdentifier(s: string): boolean {
    return VALID_IDENTIFIER_RE.test(s);
}

export function basicType(value: unknown): BasicType {
    return value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
}

export function isFailure(result: Result<unknown>): result is Failure {
    return !result.ok;
}

export function basicTypeChecker(expected: BasicType) {
    return (input: unknown): ValidationResult => basicType(input) === expected || { kind: 'invalid basic type', expected };
}

/** Extract `customValidators` and `typeParser` property descriptors from `type` for forwarding in derived types. */
export function metadataDescriptors(type: BaseTypeImpl<any, any>): Partial<Record<'typeParser' | 'customValidators', PropertyDescriptor>> {
    const customValidators = type['customValidators'];
    const typeParser = type['typeParser'];
    return {
        ...(customValidators.length && { customValidators: { configurable: true, value: customValidators } }),
        ...(typeParser && { typeParser: { configurable: true, value: typeParser } }),
    };
}

/** Coerce a non-nullish, non-symbol input to string, returning `autoCastFailure` on nullish/symbol/uncoercible objects. */
export function coerceToString(input: unknown): string | typeof autoCastFailure {
    if (input == null || typeof input === 'symbol') return autoCastFailure;
    try {
        return String(input);
    } catch {
        return autoCastFailure;
    }
}
