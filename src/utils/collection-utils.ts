import type { Transposed } from '../interfaces';

export function castArray<T>(input: undefined | T | T[] | Iterable<T>): T[] {
    return input === undefined
        ? []
        : Array.isArray(input)
        ? input
        : typeof input === 'object' && input && Symbol.iterator in input
        ? [...input]
        : [input];
}

export function decodeOptionalName<Rest extends unknown[]>(args: [string, ...Rest] | Rest): [string | undefined, ...Rest] {
    return (typeof args[0] === 'string' ? args : [undefined, ...args]) as [string | undefined, ...Rest];
}

export function decodeOptionalOptions<Options extends { name?: string | null }, OtherParam>(
    args: [other: OtherParam] | [name: string, other: OtherParam] | [options: Options, other: OtherParam],
): [Partial<Options>, OtherParam] {
    if (args.length === 1) return [{}, args[0]];
    const [arg1, props] = args;
    if (typeof arg1 !== 'string') return [arg1, props];
    const options: Partial<Options> = {};
    options.name = arg1;
    return [options, props];
}

export function partition<Base, Filtered extends Base>(
    array: readonly Base[],
    filter: (value: Base) => value is Filtered,
): [Filtered[], Exclude<Base, Filtered>[]];
export function partition<Base>(array: readonly Base[], filter: (value: Base) => boolean): [Base[], Base[]];
export function partition<T>(array: readonly T[], filter: (value: T) => boolean): [T[], T[]] {
    const matched: T[] = [];
    const rest: T[] = [];
    for (const element of array) {
        (filter(element) ? matched : rest).push(element);
    }
    return [matched, rest];
}

export function remove<Base, Filtered extends Base>(array: Base[], filter: (value: Base) => value is Filtered): Filtered[];
export function remove<Base>(array: Base[], filter: (value: Base) => boolean): Base[];
export function remove<T>(array: T[], filter: (value: T) => boolean): T[] {
    const result: T[] = [];
    for (let i = 0; i < array.length; ) {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        const element = array[i]!;
        if (filter(element)) {
            array.splice(i, 1);
            result.push(element);
        } else {
            i++;
        }
    }
    return result;
}

/** Define or assign an own enumerable data property safely without triggering `Object.prototype.__proto__` setter. */
export function setOwnProperty(target: object, key: PropertyKey, value: unknown): void {
    if (key === '__proto__') {
        Object.defineProperty(target, key, { value, enumerable: true, writable: true, configurable: true });
    } else {
        (target as Record<PropertyKey, unknown>)[key] = value;
    }
}

/** Copy own enumerable string properties from `sources` into `target` safely (preserving `'__proto__'` as an own property). */
export function assignOwnProperties<T extends Record<PropertyKey, unknown>>(target: T, ...sources: object[]): T {
    for (const source of sources) {
        for (const key of Object.keys(source)) {
            setOwnProperty(target, key, (source as Record<string, unknown>)[key]);
        }
    }
    return target;
}

export function transpose<T extends Record<string, string>>(obj: T): Transposed<T> {
    const result = {} as Transposed<T>;
    for (const [key, value] of Object.entries(obj)) {
        setOwnProperty(result, value, key);
    }
    return result;
}

export function mapValues<T extends Record<string, unknown>, R>(obj: T, mapper: (value: T[keyof T]) => R): Record<keyof T, R> {
    return Object.fromEntries(Object.entries(obj).map(([key, value]) => [key, mapper(value as T[keyof T])])) as Record<keyof T, R>;
}
