import {
    assignOwnProperties,
    castArray,
    decodeOptionalName,
    decodeOptionalOptions,
    mapValues,
    partition,
    remove,
    setOwnProperty,
    transpose,
} from './collection-utils';
import { hasOwnProperty } from './type-utils';

describe('setOwnProperty and assignOwnProperties', () => {
    test('defines __proto__ as an own enumerable data property without mutating prototype', () => {
        const target: Record<string, unknown> = {};
        const protoPayload = { admin: true };
        setOwnProperty(target, '__proto__', protoPayload);
        setOwnProperty(target, 'normal', 42);

        expect(Object.getPrototypeOf(target)).toBe(Object.prototype);
        expect(hasOwnProperty(target, '__proto__')).toBeTrue();
        expect('admin' in target).toBeFalse();
        expect(target['__proto__']).toEqual(protoPayload);
        expect(target.normal).toBe(42);
    });

    test('assignOwnProperties safely copies parsed __proto__ payloads', () => {
        const parsed = JSON.parse('{"__proto__":{"admin":true},"a":1}') as Record<string, unknown>;
        const target = assignOwnProperties({}, parsed, { b: 2 });

        expect(Object.getPrototypeOf(target)).toBe(Object.prototype);
        expect(hasOwnProperty(target, '__proto__')).toBeTrue();
        expect('admin' in target).toBeFalse();
        expect(target).toEqual({ ...parsed, b: 2 });
    });

    test('assignOwnProperties handles null-prototype sources safely', () => {
        const nullProto = Object.create(null) as Record<string, unknown>;
        nullProto.x = 1;
        Object.defineProperty(nullProto, '__proto__', { value: { polluted: true }, enumerable: true });
        const target = assignOwnProperties({} as Record<string, unknown>, nullProto);

        expect(Object.getPrototypeOf(target)).toBe(Object.prototype);
        expect(hasOwnProperty(target, '__proto__')).toBeTrue();
        expect('polluted' in target).toBeFalse();
        expect(target.x).toBe(1);
    });
});

describe(transpose, () => {
    test('inverts keys and values safely including __proto__', () => {
        const result = transpose({ key1: 'val1', protoKey: '__proto__' });

        expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
        expect(hasOwnProperty(result, '__proto__')).toBeTrue();
        expect(result['__proto__']).toBe('protoKey');
        expect(result.val1).toBe('key1');
    });
});

describe(partition, () => {
    test('partitions without mutating the input array', () => {
        const input: (string | number)[] = [1, 'a', 2, 'b', 3];
        const snapshot = [...input];
        const [numbers, strings] = partition(input, (v): v is number => typeof v === 'number');

        expect(numbers).toEqual([1, 2, 3]);
        expect(strings).toEqual(['a', 'b']);
        expect(input).toEqual(snapshot);
    });
});

describe(remove, () => {
    test('removes matching elements in-place and returns removed elements', () => {
        const input = [1, 2, 3, 4, 5];
        const evens = remove(input, n => n % 2 === 0);

        expect(evens).toEqual([2, 4]);
        expect(input).toEqual([1, 3, 5]);
    });
});

describe('misc collection helpers', () => {
    test('castArray', () => {
        expect(castArray(undefined)).toEqual([]);
        expect(castArray([1, 2])).toEqual([1, 2]);
        expect(castArray(new Set([3, 4]))).toEqual([3, 4]);
        expect(castArray(5)).toEqual([5]);
    });

    test('decodeOptionalName', () => {
        expect(decodeOptionalName(['named', 1])).toEqual(['named', 1]);
        expect(decodeOptionalName<number[]>([1])).toEqual([undefined, 1]);
    });

    test('decodeOptionalOptions', () => {
        expect(decodeOptionalOptions([1])).toEqual([{}, 1]);
        expect(decodeOptionalOptions(['named', 1])).toEqual([{ name: 'named' }, 1]);
        expect(decodeOptionalOptions([{ name: 'opt' }, 1])).toEqual([{ name: 'opt' }, 1]);
    });

    test('mapValues preserves __proto__ as own property', () => {
        const input = JSON.parse('{"__proto__":1,"a":2}') as Record<string, number>;
        const mapped = mapValues(input, n => n * 10);

        expect(Object.getPrototypeOf(mapped)).toBe(Object.prototype);
        expect(hasOwnProperty(mapped, '__proto__')).toBeTrue();
        expect(mapped['__proto__']).toBe(10);
        expect(mapped.a).toBe(20);
    });
});
