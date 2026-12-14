import { expectTypeOf } from 'expect-type';
import { autoCast, autoCastAll } from '../autocast';
import type { DeepUnbranded, The } from '../interfaces';
import { createExample, defaultUsualSuspects, testTypeImpl } from '../testutils';
import { boolean } from './boolean';
import { object, partial } from './interface';
import { keyof } from './keyof';
import { literal, nullType, undefinedType } from './literal';
import { number } from './number';
import { string } from './string';
import { union } from './union';
import { unknownRecord } from './unknown';
import { hasOwnProperty } from '../utils';

testTypeImpl({
    name: 'number | null',
    type: number.or(nullType),
    basicType: 'mixed',
    validValues: [123, null],
    invalidValues: [
        ['a string', 'error in [number | null]: expected a null or a number, got a string ("a string")'],
        [
            NaN,
            [
                'error in [number | null]: in union element [number]: expected a [number], got: NaN',
                '  • disregarded 1 union-subtype that does not accept a number',
            ],
        ],
    ],
});

const StrangeNumberUnion = union('StrangeNumberUnion', [
    number.withConstraint('LessThanMinus10', n => n < -10),
    literal(0),
    number.withValidation(function* (n) {
        if (n <= 10) yield 'should be more than 10';
        if (n <= 5) yield 'not even close';
    }),
]);

test('no autoCast', () => {
    expect(autoCast(StrangeNumberUnion)).toBe(StrangeNumberUnion);
});

testTypeImpl({
    name: 'AutoCastAll<StrangeNumberUnion>',
    type: autoCastAll(StrangeNumberUnion),
    validValues: [-11, 0, 11],
    invalidValues: [
        [
            3,
            [
                'error in [AutoCastAll<StrangeNumberUnion>]: failed every element in union:',
                '(got: 3)',
                '  • expected an [AutoCast<LessThanMinus10>]',
                '  • expected the literal 0',
                '  • errors in [AutoCast<number>]:',
                '    ‣ should be more than 10',
                '    ‣ not even close',
            ],
        ],
        [
            7,
            [
                'error in [AutoCastAll<StrangeNumberUnion>]: failed every element in union:',
                '(got: 7)',
                '  • expected an [AutoCast<LessThanMinus10>]',
                '  • expected the literal 0',
                '  • error in [AutoCast<number>]: should be more than 10',
            ],
        ],
    ],
    validConversions: [
        ['-15', -15],
        ['0', 0],
        ['15', 15],
    ],
    invalidConversions: [
        [
            '-5',
            [
                'error in [AutoCastAll<StrangeNumberUnion>]: failed every element in union:',
                '(got: "-5")',
                '  • expected an [AutoCast<LessThanMinus10>]',
                '  • expected the literal 0',
                '  • errors in [AutoCast<number>]:',
                '    ‣ should be more than 10',
                '    ‣ not even close',
            ],
        ],
    ],
});

testTypeImpl({
    name: 'StrangeNumberUnionWithParser',
    type: StrangeNumberUnion.withParser('StrangeNumberUnionWithParser', autoCast(number)),
    validConversions: [
        ['-15', -15],
        ['0', 0],
        ['15', 15],
    ],
    invalidConversions: [
        [
            '-5',
            [
                'error in [StrangeNumberUnionWithParser]: failed every element in union:',
                '(got: -5, parsed from: "-5")',
                '  • expected a [LessThanMinus10]',
                '  • expected the literal 0',
                '  • errors in [number]:',
                '    ‣ should be more than 10',
                '    ‣ not even close',
            ],
        ],
    ],
});

const ObjectUnion = union([object({ tag: literal('a'), a: string }), object({ tag: keyof({ b: null, c: null }), b: autoCast(number) })]);

test('ObjectUnion examples', () => {
    expect(createExample(ObjectUnion, 1)).toMatchInlineSnapshot(`
        {
          "b": 0.03,
          "tag": "b",
        }
    `);
    expect(createExample(ObjectUnion, 2)).toMatchInlineSnapshot(`
        {
          "a": "xxx",
          "tag": "a",
        }
    `);
});

testTypeImpl({ name: '{ tag: "a", a: string } | { tag: "b" | "c", b: AutoCast<number> }', type: ObjectUnion });
testTypeImpl({
    name: 'ObjectUnion',
    type: ObjectUnion.withName('ObjectUnion'),
    basicType: 'object',
    validValues: [
        { tag: 'a', a: 'str' },
        { tag: 'b', b: 123 },
    ],
    invalidValues: [
        [123, 'error in [ObjectUnion]: expected an object, got a number (123)'],
        [
            { tag: 'd' },
            [
                'error in [ObjectUnion]: every subtype of union has at least one discriminator mismatch',
                '  • [{ tag: "a", a: string }] requires <tag> to be "a", got: "d"',
                '  • [{ tag: "b" | "c", b: AutoCast<number> }] requires <tag> to be "b" or "c", got: "d"',
            ],
        ],
        [
            { tag: 'a' },
            [
                'error in [ObjectUnion]: in union element [{ tag: "a", a: string }]: missing property <a> [string], got: { tag: "a" }',
                '  • disregarded 1 union-subtype due to a mismatch in values of discriminator <tag>',
            ],
        ],
    ],
    validConversions: [
        [
            { tag: 'b', b: '123' },
            { tag: 'b', b: 123 },
        ],
    ],
});

type NetworkState = The<typeof NetworkState>;
const NetworkState = union('NetworkState', [
    object('NetworkLoadingState', { state: literal('loading') }),
    object('NetworkFailedState', {
        state: literal('failed'),
        code: number.withConfig('StatusFailed', { min: 300, customMessage: 'numbers in 2xx range indicate success' }),
    }),
    object('NetworkSuccessState', { state: literal('success'), response: unknownRecord.withName('Response') }),
]);

test('NetworkState examples', () => {
    expect(createExample(NetworkState, 1)).toMatchInlineSnapshot(`
        {
          "code": 300,
          "state": "failed",
        }
    `);
    expect(createExample(NetworkState, 2)).toMatchInlineSnapshot(`
        {
          "response": {
            "unknown": "record",
          },
          "state": "success",
        }
    `);
    expect(createExample(NetworkState, 3)).toMatchInlineSnapshot(`
        {
          "state": "loading",
        }
    `);
});

testTypeImpl({
    name: 'NetworkState',
    type: NetworkState,
    basicType: 'object',
    validValues: [{ state: 'loading' }, { state: 'failed', code: 500 }, { state: 'success', response: {} }],
    invalidValues: [
        [
            {},
            [
                'error in [NetworkState]: failed every element in union:',
                '(got: {})',
                '  • error in [NetworkLoadingState]: missing property <state> ["loading"]',
                '  • errors in [NetworkFailedState]:',
                '    ‣ missing properties <state> ["failed"] and <code> [StatusFailed]',
                '  • errors in [NetworkSuccessState]:',
                '    ‣ missing properties <state> ["success"] and <response> [Response]',
            ],
        ],
        [
            { state: 'failed' },
            [
                'error in [NetworkState]: in union element [NetworkFailedState]: missing property <code> [StatusFailed], got: { state: "failed" }',
                '  • disregarded 2 union-subtypes due to a mismatch in values of discriminator <state>',
            ],
        ],
        [
            { state: 'failed', code: 201 },
            [
                'error in [NetworkState]: in union element [NetworkFailedState] at <code>: numbers in 2xx range indicate success, got: 201',
                '  • disregarded 2 union-subtypes due to a mismatch in values of discriminator <state>',
            ],
        ],
    ],
});

test('NetworkState should stringify using one of the valid union elements', () => {
    const value = { state: 'loading', code: 500 } as const;
    expect(NetworkState.is(value)).toBeTrue();
    expect(NetworkState.stringify(value)).toBe('{"state":"loading"}');
});

testTypeImpl({
    name: 'NetworkStateWithParser',
    type: NetworkState.withParser(
        'NetworkStateWithParser',
        number
            .or(unknownRecord)
            .or(undefinedType)
            .andThen((input): DeepUnbranded<NetworkState> => {
                switch (typeof input) {
                    case 'number':
                        return { state: 'failed', code: input };
                    case 'object':
                        return { state: 'success', response: input };
                    case 'undefined':
                        return { state: 'loading' };
                }
            }),
    ),
    validConversions: [
        [500, { state: 'failed', code: 500 }],
        [{ result: 'ok' }, { state: 'success', response: { result: 'ok' } }],
        [undefined, { state: 'loading' }],
    ],
    invalidConversions: [
        [
            'what about a string?',
            'error in parser precondition of [NetworkStateWithParser]: expected a number, an object or an undefined, got a string ("what about a string?")',
        ],
        [
            200,
            [
                'error in [NetworkStateWithParser]: failed every element in union:',
                '(got: { state: "failed", code: 200 }, parsed from: 200)',
                '  • error in [NetworkFailedState] at <code>: numbers in 2xx range indicate success, got: 200',
                '  • disregarded 2 union-subtypes due to a mismatch in values of discriminator <state>',
            ],
        ],
    ],
});

const PrimitiveTypeUnion = union([number, string, boolean, undefinedType]);
testTypeImpl({ name: 'number | string | boolean | undefined', type: PrimitiveTypeUnion });
testTypeImpl({
    name: 'PrimitiveTypeUnion',
    type: PrimitiveTypeUnion.withName('PrimitiveTypeUnion'),
    basicType: 'mixed',
    validValues: ['a string', 123, true, false],
    invalidValues: [
        [{}, 'error in [PrimitiveTypeUnion]: expected a boolean, a number, a string or an undefined, got an object ({})'],
        [null, 'error in [PrimitiveTypeUnion]: expected a boolean, a number, a string or an undefined, got a null'],
    ],
});

const StringLiteralUnion = union([literal('abc'), literal('def')]);
testTypeImpl({ name: '"abc" | "def"', type: StringLiteralUnion });
testTypeImpl({
    name: 'StringLiteralUnion',
    type: StringLiteralUnion.withName('StringLiteralUnion'),
    basicType: 'string',
    validValues: ['abc', 'def'],
    invalidValues: [
        [{}, 'error in [StringLiteralUnion]: expected a string, got an object ({})'],
        [true, 'error in [StringLiteralUnion]: expected a string, got a boolean (true)'],
        ...defaultUsualSuspects(StringLiteralUnion.withName('StringLiteralUnion')),
    ],
});

const MixedLiteralUnion = union([literal('string'), literal(123), nullType, undefinedType, literal(false)]);
testTypeImpl({ name: '"string" | 123 | null | undefined | false', type: MixedLiteralUnion });
testTypeImpl({
    name: 'MixedLiteralUnion',
    type: MixedLiteralUnion.withName('MixedLiteralUnion'),
    basicType: 'mixed',
    validValues: ['string', 123, null, undefined, false],
    invalidValues: [
        [{}, 'error in [MixedLiteralUnion]: expected a boolean, a null, a number, a string or an undefined, got an object ({})'],
        [
            true,
            [
                'error in [MixedLiteralUnion]: in union element [false]: expected the literal false, got: true',
                '  • disregarded 4 union-subtypes that do not accept a boolean',
            ],
        ],
        [
            'other string',
            [
                'error in [MixedLiteralUnion]: in union element ["string"]: expected the literal "string", got: "other string"',
                '  • disregarded 4 union-subtypes that do not accept a string',
            ],
        ],
        [
            1234,
            [
                'error in [MixedLiteralUnion]: in union element [123]: expected the literal 123, got: 1234',
                '  • disregarded 4 union-subtypes that do not accept a number',
            ],
        ],
    ],
});

const CombinedMultiLiterals = union('CombinedMultiLiterals', [
    StringLiteralUnion.withName('StringLiteralUnion'),
    literal(123),
    literal(456),
    literal(false),
]);
testTypeImpl({
    name: 'CombinedMultiLiterals',
    type: CombinedMultiLiterals,
    basicType: 'mixed',
    validValues: ['abc', 'def', 123, 456, false],
    invalidValues: [
        [null, 'error in [CombinedMultiLiterals]: expected a boolean, a number or a string, got a null'],
        [
            true,
            [
                'error in [CombinedMultiLiterals]: in union element [false]: expected the literal false, got: true',
                '  • disregarded 4 union-subtypes that do not accept a boolean',
            ],
        ],
        [
            789,
            [
                'error in [CombinedMultiLiterals]: in subset of union: expected one of the literals 123 or 456, got: 789',
                '  • disregarded 3 union-subtypes that do not accept a number',
            ],
        ],
        [
            'ghi',
            [
                'error in [CombinedMultiLiterals]: in subset of union: expected one of the literals "abc" or "def", got: "ghi"',
                '  • disregarded 3 union-subtypes that do not accept a string',
            ],
        ],
    ],
});

testTypeImpl({
    name: 'NestedCombinedMultiLiterals',
    type: object('NestedCombinedMultiLiterals', { nested: CombinedMultiLiterals, c: string }),
    basicType: 'object',
    validValues: [
        { nested: 'abc', c: 'required' },
        { nested: 'def', c: 'required' },
        { nested: 123, c: 'required' },
        { nested: 456, c: 'required' },
        { nested: false, c: 'required' },
    ],
    invalidValues: [
        [
            { nested: {} },
            [
                'errors in [NestedCombinedMultiLiterals]:',
                '',
                '- missing property <c> [string], got: { nested: {} }',
                '',
                '- at <nested>: expected a boolean, a number or a string, got an object ({})',
            ],
            [
                { message: 'missing property <c> [string], got: { nested: {} }' },
                { path: ['nested'], message: 'expected a boolean, a number or a string, got an object ({})' },
            ],
        ],
        [
            { nested: true },
            [
                'errors in [NestedCombinedMultiLiterals]:',
                '',
                '- missing property <c> [string], got: { nested: true }',
                '',
                '- at <nested>: in union element [false]: expected the literal false, got: true',
                '  • disregarded 4 union-subtypes that do not accept a boolean',
            ],
            [
                { message: 'missing property <c> [string], got: { nested: true }' },
                {
                    path: ['nested'],
                    message:
                        'in union element [false]: expected the literal false, got: true\n' +
                        '  • disregarded 4 union-subtypes that do not accept a boolean',
                },
            ],
        ],
        [
            { nested: 789 },
            [
                'errors in [NestedCombinedMultiLiterals]:',
                '',
                '- missing property <c> [string], got: { nested: 789 }',
                '',
                '- at <nested>: in subset of union: expected one of the literals 123 or 456, got: 789',
                '  • disregarded 3 union-subtypes that do not accept a number',
            ],
            [
                { message: 'missing property <c> [string], got: { nested: 789 }' },
                {
                    path: ['nested'],
                    message:
                        'in subset of union: expected one of the literals 123 or 456, got: 789\n' +
                        '  • disregarded 3 union-subtypes that do not accept a number',
                },
            ],
        ],
    ],
});

type MixedUnion = The<typeof MixedUnion>;
const MixedUnion = union([...ObjectUnion.types, ...StringLiteralUnion.types]);
testTypeImpl({
    name: '{ tag: "a", a: string } | { tag: "b" | "c", b: AutoCast<number> } | "abc" | "def"',
    type: MixedUnion,
    validValues: [{ tag: 'a', a: 'string' }, { tag: 'b', b: 123 }, 'abc', 'def'],
});
testTypeImpl({ name: 'MixedUnion', type: MixedUnion.withName('MixedUnion'), basicType: 'mixed' });

test('MixedUnion should stringify using only one of the union elements', () => {
    const value = { tag: 'a', a: 'string', b: 123 } as const;
    expect(MixedUnion.is(value)).toBeTrue();
    expect(MixedUnion.stringify(value)).toBe('{"tag":"a","a":"string"}');
});

test('stringify with incorrect value', () => {
    expect(() => MixedUnion.withName('MixedUnion').stringify({} as any)).toThrow('Error during stringify: value is not a MixedUnion');
});

const left = object('left', {
    nested: object({ boolean: literal(true) }),
    noOverlap: keyof({ a: null, b: null }),
    overlap: keyof({ a: null, b: null }),
});
const right = object('right', {
    nested: partial({ boolean: literal(false) }),
    noOverlap: keyof({ c: null, d: null }),
    overlap: keyof({ b: null, c: null }),
    optional: literal(true),
});
const ProperDiscriminators = union('ProperDiscriminators', [left, right]);
test('proper discriminators', () => {
    expect(ProperDiscriminators.possibleDiscriminators).toIncludeSameMembers([
        {
            path: ['nested', 'boolean'],
            values: [true, false, undefined],
            mapping: [
                { type: left, values: [true] },
                { type: right, values: [false, undefined] },
            ],
        },
        {
            path: ['noOverlap'],
            values: ['a', 'b', 'c', 'd'],
            mapping: [
                { type: left, values: ['a', 'b'] },
                { type: right, values: ['c', 'd'] },
            ],
        },
    ]);
});

testTypeImpl({
    name: 'ProperDiscriminators',
    type: ProperDiscriminators,
    basicType: 'object',
    validValues: [
        { nested: { boolean: true }, noOverlap: 'a', overlap: 'b' },
        { nested: {}, noOverlap: 'c', overlap: 'b', optional: true },
    ],
    invalidValues: [
        [
            { noOverlap: 'e' },
            [
                'error in [ProperDiscriminators]: every subtype of union has at least one discriminator mismatch',
                '  • [left] requires <noOverlap> to be "a" or "b", got: "e"',
                '  • [right] requires <noOverlap> to be "c" or "d", got: "e"',
            ],
        ],
    ],
});

const BrandedA = literal('A').withBrand('BrandA');
const BrandedB = literal('B').withBrand('BrandB');

type BrandedUnion = The<typeof BrandedUnion>;
const BrandedUnion = union('BrandedUnion', [BrandedA, BrandedB]);

type BrandedOr1 = The<typeof BrandedOr1>;
const BrandedOr1 = BrandedA.or(BrandedB);

type BrandedOr2 = The<typeof BrandedOr2>;
const BrandedOr2 = BrandedB.or(BrandedA);

test('equivalence between `union()` and `.or()`', () => {
    // Validating issue #87
    expectTypeOf(BrandedOr1.literal('A')).toEqualTypeOf<BrandedUnion>();
    expectTypeOf(BrandedOr2.literal('A')).toEqualTypeOf<BrandedUnion>();
    expectTypeOf(BrandedUnion.literal('A')).toEqualTypeOf<BrandedOr1>();
    expectTypeOf(BrandedUnion.literal('A')).toEqualTypeOf<BrandedOr2>();
    // Unbranded literal not assignable to branded literal union type
    expectTypeOf('B').not.toMatchTypeOf<BrandedOr1>();
});

describe('UnionType flattening, autoCastAll, propsInfo, and discriminators', () => {
    test('does not flatten unions that have customValidators or typeParser, and flattens multi-level unguarded unions', () => {
        const Constrained = string
            .or(number)
            .withConstraint('NonEmpty', v => v !== '')
            .or(boolean);
        expect(Constrained.is('')).toBeFalse();
        expect(() => Constrained('')).toThrow();
        expect(Constrained('ok')).toBe('ok');
        expect(Constrained(true)).toBe(true);

        const Defaulted = string.or(number).withDefault('fallback').or(boolean);
        expect(Defaulted(undefined)).toBe('fallback');
        expect(Defaulted(42)).toBe(42);
        expect(Defaulted(false)).toBe(false);

        const MultiLevel = union([string.or(number).or(boolean), nullType]);
        expect(MultiLevel.collapsedTypes).toHaveLength(4);
    });

    test('nested discriminated union flattening avoids duplicate branch evaluation', () => {
        const U1 = union([object({ tag: literal('a'), a: string }), object({ tag: literal('b'), b: number })]);
        const U2 = union([U1, object({ tag: literal('c'), c: boolean })]);

        expect(U2.possibleDiscriminators).toHaveLength(1);
        expect(U2.possibleDiscriminators[0]?.mapping).toHaveLength(3);

        expect(() => U2({ tag: 'b', b: 'wrong' })).toThrow(
            'in union element [{ tag: "b", b: number }] at <b>: expected a number, got a string ("wrong")\n' +
                '  • disregarded 2 union-subtypes due to a mismatch in values of discriminator <tag>',
        );
    });

    test('required union-typed literal field works as union discriminator', () => {
        const Left = object('Left', { kind: literal('a').or(literal('b')), val: string });
        const Right = object('Right', { kind: literal('c'), val: number });
        const Combined = union([Left, Right]);

        expect(Combined.possibleDiscriminators).toEqual([
            {
                path: ['kind'],
                values: ['a', 'b', 'c'],
                mapping: [
                    { type: Left, values: ['a', 'b'] },
                    { type: Right, values: ['c'] },
                ],
            },
        ]);
        expect(Combined({ kind: 'b', val: 'hi' })).toEqual({ kind: 'b', val: 'hi' });
        expect(Combined({ kind: 'c', val: 1 })).toEqual({ kind: 'c', val: 1 });
        expect(() => Combined({ kind: 'd', val: 123 })).toThrow(
            'error in [Left | Right]: every subtype of union has at least one discriminator mismatch\n' +
                '  • [Left] requires <kind> to be "a" or "b", got: "d"\n' +
                '  • [Right] requires <kind> to be "c", got: "d"',
        );
        expect(() => Combined({ kind: 'd', val: 123 })).not.toThrow('<val>');
        expect(Combined.is(Object.create({ kind: 'a', val: 'hi' }))).toBeFalse();
    });

    test('keyof non-string discriminator mismatch disregards mismatching subtypes', () => {
        const A = object('A', { kind: keyof({ x: 1, y: 2 }), val: string });
        const B = object('B', { kind: literal('z'), val: number });
        const Combined = union([A, B]);

        expect(() => Combined({ kind: 123, val: false })).toThrow(
            'error in [A | B]: every subtype of union has at least one discriminator mismatch\n' +
                '  • [A] requires <kind> to be "x" or "y", got: 123\n' +
                '  • [B] requires <kind> to be "z", got: 123',
        );
        expect(() => Combined({ kind: 123, val: false })).not.toThrow('<val>');
    });

    test('autoCastAll preserves customValidators and typeParser on UnionType', () => {
        const Constrained = autoCastAll(
            string
                .or(number)
                .withConstraint('NonEmptyUnion', x => x !== '')
                .withDefault('a'),
        );
        expect(Constrained(undefined)).toBe('a');
        expect(Constrained(123)).toBe('123');
        expect(() => Constrained('')).toThrow('expected an [AutoCastAll<NonEmptyUnion>]');
    });

    test('analyzePropsInfo is symmetric and guards Object.prototype and __proto__ keys', () => {
        const U1 = union([string, object({ a: number })]);
        const U2 = union([object({ a: number }), string]);
        expect(U1.propsInfo).toEqual({});
        expect(U2.propsInfo).toEqual({});

        const ReqOpt = union([object({ a: number }), partial({ a: string })]);
        const OptReq = union([partial({ a: string }), object({ a: number })]);
        const ReqReq = union([object({ a: number }), object({ a: string })]);
        expect(ReqOpt.propsInfo.a.optional).toBeTrue();
        expect(OptReq.propsInfo.a.optional).toBeTrue();
        expect(ReqReq.propsInfo.a.optional).toBeFalse();

        const ToStringFirst = union([object({ toString: string }), object({ a: number })]);
        const ToStringSecond = union([object({ a: number }), object({ toString: string })]);
        expect(Object.getOwnPropertyDescriptor(ToStringFirst.propsInfo, 'toString')?.value).toMatchObject({ optional: true });
        expect(ToStringFirst.propsInfo.a.optional).toBeTrue();
        expect(Object.getOwnPropertyDescriptor(ToStringSecond.propsInfo, 'toString')?.value).toMatchObject({ optional: true });
        expect(ToStringSecond.propsInfo.a.optional).toBeTrue();

        const WithProto = union([object({ ['__proto__']: string }), object({ ['__proto__']: number })]);
        expect(hasOwnProperty(WithProto.propsInfo, '__proto__')).toBeTrue();
        expect(hasOwnProperty(WithProto.props, '__proto__')).toBeTrue();
    });
});
