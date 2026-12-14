import { autoCast, autoCastAll } from '../autocast';
import type { MessageDetails, The } from '../interfaces';
import { createExample, defaultUsualSuspects, stripped, testTypeImpl } from '../testutils';
import { hasOwnProperty, printKey, printValue } from '../utils';
import { object } from './interface';
import { keyof } from './keyof';
import { literal } from './literal';
import { int, number } from './number';
import { record } from './record';
import { string } from './string';
import { union } from './union';
import { unknown } from './unknown';

testTypeImpl({ name: 'Record<string, { nested: "object" }>', type: record(string, object({ nested: literal('object') })) });
testTypeImpl({ name: 'Record<number, { nested: "object" }>', type: record(number, object({ nested: literal('object') }), false) });
testTypeImpl({
    name: 'Record<"first" | "second", { nested: "object" }>',
    type: record(keyof({ first: 1, second: 2 }), object({ nested: literal('object') })),
});

type StringRecord = The<typeof StringRecord>;
const StringRecord = record('StringRecord', string, object({ nested: literal('object') }));
testTypeImpl({
    name: 'StringRecord',
    type: StringRecord,
    basicType: 'object',
    validValues: [
        { a: { nested: 'object', other: 'props', are: 'ok' }, [stripped]: { a: { nested: 'object' } } },
        { another: { nested: 'object' } },
    ],
    invalidValues: [
        [
            { an: { incorrect: 'nested object' } },
            'error in [StringRecord] at <an>: missing property <nested> ["object"], got: { incorrect: "nested object" }',
        ],
        ...defaultUsualSuspects(StringRecord),
    ],
});

type NumberRecord = The<typeof NumberRecord>;
const NumberRecord = record('NumberRecord', number, autoCast(string));

test('NumberRecord examples', () => {
    expect(createExample(NumberRecord)).toMatchInlineSnapshot(`
        {
          "0.01": "xx",
        }
    `);
});

testTypeImpl({
    name: 'NumberRecord',
    type: NumberRecord,
    basicType: 'object',
    validValues: [{ 1: 'a' }, { '2': 'b' }],
    invalidValues: [
        [
            { a: 'b', c: 'd', 123: 'this is ok, though' },
            [
                'errors in [NumberRecord]:',
                '',
                '- key <a> is invalid: expected key to be numeric (because the key-type is: number), got: "a"',
                '',
                '- key <c> is invalid: expected key to be numeric (because the key-type is: number), got: "c"',
            ],
            [
                { message: 'key <a> is invalid: expected key to be numeric (because the key-type is: number), got: "a"' },
                { message: 'key <c> is invalid: expected key to be numeric (because the key-type is: number), got: "c"' },
            ],
        ],
    ],
    validConversions: [
        [{ 1: 1 }, { 1: '1' }],
        [{ 123: false }, { 123: 'false' }],
    ],
});

type IntRecord = The<typeof IntRecord>;
const IntRecord = record('IntRecord', int, string);

test('IntRecord examples', () => {
    expect(createExample(IntRecord)).toMatchInlineSnapshot(`
        {
          "1": "xx",
        }
    `);
});

testTypeImpl({
    name: 'IntRecord',
    type: IntRecord,
    basicType: 'object',
    validValues: [{ 1: 'a' }, { '2': 'b' }],
    invalidValues: [
        [
            { a: 'b', c: 'd', 123.4: 'not ok', 123: 'ok' },
            [
                'errors in [IntRecord]:',
                '',
                '- key <a> is invalid: expected key to be numeric (because the key-type is: int), got: "a"',
                '',
                '- key <c> is invalid: expected key to be numeric (because the key-type is: int), got: "c"',
                '',
                '- key <"123.4"> is invalid: expected a whole number, got: 123.4',
            ],
            [
                { message: 'key <a> is invalid: expected key to be numeric (because the key-type is: int), got: "a"' },
                { message: 'key <c> is invalid: expected key to be numeric (because the key-type is: int), got: "c"' },
                { message: 'key <"123.4"> is invalid: expected a whole number, got: 123.4' },
            ],
        ],
    ],
});

testTypeImpl({
    name: 'AutoCastAll<IntRecord>',
    type: autoCastAll(IntRecord),
    validConversions: [[{ 1: 1 }, { 1: '1' }]],
});

type NumberLiteralUnionRecord = The<typeof NumberLiteralUnionRecord>;
const NumberLiteralUnionRecord = record('NumberLiteralUnionRecord', union([literal(42), literal(3.14)]), string);
testTypeImpl({
    name: 'NumberLiteralUnionRecord',
    type: NumberLiteralUnionRecord,
    basicType: 'object',
    validValues: [{ 42: 'the answer', 3.14: 'pi' }],
    invalidValues: [
        [
            { '': 'not ok', 123: 'not ok' },
            [
                'errors in [NumberLiteralUnionRecord]:',
                '',
                '- missing properties <"42"> [string] and <"3.14"> [string], got: { "123": "not ok", "": "not ok" }',
                '',
                '- key <"123"> is invalid: in subset of union: expected one of the literals 42 or 3.14, got: 123',
                '',
                '- key <""> is invalid: expected key to be numeric (because the key-type is: 42 | 3.14), got: ""',
            ],
            [
                { message: 'key <"123"> is invalid: in subset of union: expected one of the literals 42 or 3.14, got: 123' },
                { message: 'key <""> is invalid: expected key to be numeric (because the key-type is: 42 | 3.14), got: ""' },
                { message: 'missing property <"42"> [string], got: { "123": "not ok", "": "not ok" }' },
                { message: 'missing property <"3.14"> [string], got: { "123": "not ok", "": "not ok" }' },
            ],
        ],
    ],
});

type StrictKeyofRecord = The<typeof StrictKeyofRecord>;
const StrictKeyofRecord = record('StrictKeyofRecord', keyof({ one: 1, two: 2 }), literal('mississippi'));
testTypeImpl({
    name: 'StrictKeyofRecord',
    type: StrictKeyofRecord,
    basicType: 'object',
    validValues: [{ one: 'mississippi', two: 'mississippi' }],
    invalidValues: [
        [
            {},
            ['errors in [StrictKeyofRecord]:', '', '- missing properties <one> ["mississippi"] and <two> ["mississippi"], got: {}'],
            [
                { message: 'missing property <one> ["mississippi"], got: {}' },
                { message: 'missing property <two> ["mississippi"], got: {}' },
            ],
        ],
        [{ one: 'mississippi' }, 'error in [StrictKeyofRecord]: missing property <two> ["mississippi"], got: { one: "mississippi" }'],
        [
            { one: 'mississippi', two: 'mississippi', three: 'mississippi' },
            'error in [StrictKeyofRecord]: key <three> is invalid: expected one of the literals "one" or "two", got: "three"',
        ],
        [
            { one: 'mississippi', two: 'mississippi', three: 'amazon' },
            'error in [StrictKeyofRecord]: key <three> is invalid: expected one of the literals "one" or "two", got: "three"',
        ],
        [{ one: 'mississippi', two: 'amazon' }, 'error in [StrictKeyofRecord] at <two>: expected the literal "mississippi", got: "amazon"'],
    ],
});

type NonStrictKeyofRecord = The<typeof NonStrictKeyofRecord>;
const NonStrictKeyofRecord = record('NonStrictKeyofRecord', keyof({ one: 1, two: 2 }), literal('mississippi'), false);

test('NonStrictKeyofRecord examples', () => {
    expect(createExample(NonStrictKeyofRecord)).toMatchInlineSnapshot(`
        {
          "one": "mississippi",
          "two": "mississippi",
        }
    `);
});

testTypeImpl({
    name: 'NonStrictKeyofRecord',
    type: NonStrictKeyofRecord,
    basicType: 'object',
    validValues: [
        { one: 'mississippi', two: 'mississippi' },
        { one: 'mississippi', two: 'mississippi', three: 'mississippi', [stripped]: { one: 'mississippi', two: 'mississippi' } },
        { one: 'mississippi', two: 'mississippi', three: 'amazon', [stripped]: { one: 'mississippi', two: 'mississippi' } },
    ],
    invalidValues: [
        [
            {},
            ['errors in [NonStrictKeyofRecord]:', '', '- missing properties <one> ["mississippi"] and <two> ["mississippi"], got: {}'],
            [
                { message: 'missing property <one> ["mississippi"], got: {}' },
                { message: 'missing property <two> ["mississippi"], got: {}' },
            ],
        ],
        [{ one: 'mississippi' }, 'error in [NonStrictKeyofRecord]: missing property <two> ["mississippi"], got: { one: "mississippi" }'],
        [
            { one: 'mississippi', two: 'amazon' },
            'error in [NonStrictKeyofRecord] at <two>: expected the literal "mississippi", got: "amazon"',
        ],
    ],
});

type StrangeRecord = The<typeof StrangeRecord>;
const StrangeRecord = record('StrangeRecord', string, string).withValidation(r =>
    Object.entries(r)
        .filter(([key, value]) => key + key !== value)
        .map(
            ([key, value]): MessageDetails => ({
                kind: 'custom message',
                message: `key: <${printKey(key)}> should have value ${printValue(key + key)}`,
                input: value, // override `input` to be the property value, instead of the complete object
            }),
        ),
);
testTypeImpl({
    name: 'StrangeRecord',
    type: StrangeRecord,
    basicType: 'object',
    validValues: [{ a: 'aa', b: 'bb', de: 'dede' }],
    invalidValues: [
        [
            { a: 'aaa', b: 'bbbb' },
            [
                'errors in [StrangeRecord]:',
                '',
                '- key: <a> should have value "aa", got: "aaa"',
                '',
                '- key: <b> should have value "bb", got: "bbbb"',
            ],
            [{ message: 'key: <a> should have value "aa", got: "aaa"' }, { message: 'key: <b> should have value "bb", got: "bbbb"' }],
        ],
    ],
});

test('__proto__ key from JSON.parse does not pollute prototype', () => {
    const Schema = record(string, unknown);
    const parsed = JSON.parse('{"__proto__":{"admin":true},"a":1}') as Record<string, unknown>;

    const constructed = Schema(parsed);
    expect(Object.getPrototypeOf(constructed)).toBe(Object.prototype);
    expect(hasOwnProperty(constructed, '__proto__')).toBeTrue();
    expect('admin' in constructed).toBeFalse();
    expect(constructed['__proto__']).toEqual({ admin: true });

    const std = Schema['~standard'].validate(parsed);
    expect('value' in std && Object.getPrototypeOf(std.value)).toBe(Object.prototype);
    expect('value' in std && hasOwnProperty(std.value, '__proto__')).toBeTrue();
    expect('value' in std && 'admin' in std.value).toBeFalse();
});

test('WrapNumericKeyType handles whitespace, Object.create(null), mode-aware canonicalization, and key collisions', () => {
    expect(() => NumberRecord({ '   ': 'a' })).toThrow('expected key to be numeric');
    expect(() => NumberRecord.keyType.construct(Object.create(null))).toThrow('expected a string, got an object ({})');

    // Unbounded numeric keys preserve raw spellings in both check and construct modes (v9-compatible)
    expect(NumberRecord.is({ '042': 'a' })).toBeTrue();
    const rawNumeric = { '042': 'a' };
    expect(NumberRecord.check(rawNumeric)).toBe(rawNumeric);
    expect(NumberRecord({ '042': 'a' })).toEqual({ '042': 'a' });
    expect(Object.keys(NumberRecord({ '042': 'a' }))).toEqual(['042']);

    // Parser-transformed numeric keys apply their transformed key in construct mode, not check mode
    const ParsedNumKey = record(
        number.withParser(n => Math.abs(n as number)),
        string,
    );
    expect(ParsedNumKey.is({ '-5': 'a' })).toBeTrue();
    expect(ParsedNumKey({ '-5': 'a' })).toEqual({ '5': 'a' });
    expect(() => ParsedNumKey({ '-5': 'a', '5': 'b' })).toThrow('key <"-5"> maps to duplicate key <"5">');

    // Enumerable numeric literal keys reject non-canonical spellings in check mode and canonicalize in construct mode
    expect(NumberLiteralUnionRecord.is({ 42: 'the answer', 3.14: 'pi' })).toBeTrue();
    expect(NumberLiteralUnionRecord.is({ '042': 'the answer', '3.14': 'pi' })).toBeFalse();
    expect(() => NumberLiteralUnionRecord.check({ '042': 'the answer', '3.14': 'pi' })).toThrow(
        'key <"042"> is invalid: expected one of the literals "42" or "3.14", got: "042"',
    );
    const SingleNumLiteralRecord = record(literal(42), string);
    expect(SingleNumLiteralRecord.is({ '042': 'a' })).toBeFalse();
    expect(() => SingleNumLiteralRecord.check({ '042': 'a' })).toThrow('key <"042"> is invalid: expected the literal "42", got: "042"');
    expect(SingleNumLiteralRecord({ '042': 'a' })).toEqual({ 42: 'a' });
    expect(NumberLiteralUnionRecord({ '042': 'the answer', '3.14': 'pi' })).toEqual({ 42: 'the answer', 3.14: 'pi' });

    // Colliding keys in construct mode never silently overwrite regardless of insertion order
    expect(() => NumberLiteralUnionRecord(JSON.parse('{"042":"shadow","42":"real","3.14":"pi"}'))).toThrow(
        'key <"042"> maps to duplicate key <"42">',
    );
    expect(() => NumberLiteralUnionRecord(JSON.parse('{"42":"real","042":"shadow","3.14":"pi"}'))).toThrow(
        'key <"042"> maps to duplicate key <"42">',
    );

    const LowerKeyRecord = record(
        string.withParser(s => String(s).toLowerCase()),
        number,
    );
    expect(LowerKeyRecord.is({ a: 1, A: 2 })).toBeTrue();
    expect(() => LowerKeyRecord({ a: 1, A: 2 })).toThrow('key <A> maps to duplicate key <a>');
    expect(() => LowerKeyRecord({ A: 1, a: 2 })).toThrow('duplicate key <a>');
    expect(() => LowerKeyRecord(JSON.parse('{"__PROTO__":1,"__proto__":2}'))).toThrow('duplicate key <__proto__>');
});

test('non-strict record skips valueType validation for invalid keys and stringifies with commas', () => {
    const spy = jest.fn((v: unknown) => v);
    const NonStrict = record('NonStrict', keyof({ a: 1, b: 2 }), number.withParser(spy), false);
    expect(NonStrict({ a: 1, b: 2, ignored: 'nope' })).toEqual({ a: 1, b: 2 });
    expect(spy).toHaveBeenCalledTimes(2);
    expect(NonStrict.stringify({ a: 1, b: 2, ignored: 'nope' } as unknown as { a: number; b: number })).toBe('{"a":1,"b":2}');
});

test('autoCastAll preserves customValidators and typeParser on RecordType', () => {
    const Constrained = autoCastAll(record(string, number).withConstraint('NonEmptyRecord', r => Object.keys(r).length > 0));
    expect(Constrained({ a: '5' })).toEqual({ a: 5 });
    expect(() => Constrained({})).toThrow('expected an [AutoCastAll<NonEmptyRecord>]');

    const Defaulted = autoCastAll(record(string, number).withDefault({ a: '5' as unknown as number }));
    expect(Defaulted(undefined)).toEqual({ a: 5 });
});
