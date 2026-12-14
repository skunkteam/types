import assert from 'assert';
import { expectTypeOf } from 'expect-type';
import { autoCast, autoCastAll } from './autocast';
import { BaseTypeImpl, createType } from './base-type';
import type { Result, The, ValidationOptions, Visitor } from './interfaces';
import { SimpleType } from './simple-type';
import { array, boolean, int, literal, number, object, pattern, string, undefinedType, unknownRecord } from './types';
import { ValidationError } from './validation-error';

describe(BaseTypeImpl, () => {
    test.each(['a string', 123, false, { key: 'value' }] as const)('guard value: %p', value => {
        if (string.is(value)) {
            expectTypeOf(value).toEqualTypeOf<'a string'>();
            expect(value).toBe('a string');
        }
        if (number.is(value)) {
            expectTypeOf(value).toEqualTypeOf<123>();
            expect(value).toBe(123);
        }
        if (boolean.is(value)) {
            expectTypeOf(value).toEqualTypeOf<false>();
            expect(value).toBe(false);
        }
        if (unknownRecord.is(value)) {
            expectTypeOf(value).toEqualTypeOf<{ readonly key: 'value' }>();
            expect(value).toEqual({ key: 'value' });
        }

        const array = [value, value];
        if (array.every(string.is)) {
            expectTypeOf(array).toEqualTypeOf<'a string'[]>();
            expect(array).toEqual(['a string', 'a string']);
        } else if (array.every(number.is)) {
            expectTypeOf(array).toEqualTypeOf<123[]>();
            expect(array).toEqual([123, 123]);
        } else if (array.every(boolean.is)) {
            expectTypeOf(array).toEqualTypeOf<false[]>();
            expect(array).toEqual([false, false]);
        } else if (array.every(unknownRecord.is)) {
            expectTypeOf(array).toEqualTypeOf<{ readonly key: 'value' }[]>();
            expect(array).toEqual([{ key: 'value' }, { key: 'value' }]);
        } else {
            assert.fail('should have matched one of the other predicates');
        }

        () => {
            string.assert(value);
            expectTypeOf(value).toEqualTypeOf<'a string'>();
        };

        () => {
            number.assert(value);
            expectTypeOf(value).toEqualTypeOf<123>();
        };

        () => {
            boolean.assert(value);
            expectTypeOf(value).toEqualTypeOf<false>();
        };

        () => {
            unknownRecord.assert(value);
            expectTypeOf(value).toEqualTypeOf<{ readonly key: 'value' }>();
        };
    });

    test('guard value: unknown', () => {
        const value = undefined as unknown;
        expectTypeOf(value).toBeUnknown();
        if (string.is(value)) {
            expectTypeOf(value).toEqualTypeOf<string>();
        }
        if (number.is(value)) {
            expectTypeOf(value).toEqualTypeOf<number>();
        }
        if (boolean.is(value)) {
            expectTypeOf(value).toEqualTypeOf<boolean>();
        }
        if (unknownRecord.is(value)) {
            expectTypeOf(value).toEqualTypeOf<unknownRecord>();
        }
        expect(undefinedType.is(value)).toBeTrue();
        if (undefinedType.is(value)) {
            expectTypeOf(value).toEqualTypeOf<undefined>();
        }

        const array = [value, value];
        if (array.every(string.is)) {
            expectTypeOf(array).toEqualTypeOf<string[]>();
        } else if (array.every(number.is)) {
            expectTypeOf(array).toEqualTypeOf<number[]>();
        } else if (array.every(boolean.is)) {
            expectTypeOf(array).toEqualTypeOf<boolean[]>();
        } else if (array.every(unknownRecord.is)) {
            expectTypeOf(array).toEqualTypeOf<unknownRecord[]>();
        } else if (array.every(undefinedType.is)) {
            expectTypeOf(array).toEqualTypeOf<undefined[]>();
        } else {
            assert.fail('should have matched the last predicate');
        }

        () => {
            const value = undefined as unknown;
            string.assert(value);
            expectTypeOf(value).toEqualTypeOf<string>();
        };

        () => {
            const value = undefined as unknown;
            number.assert(value);
            expectTypeOf(value).toEqualTypeOf<number>();
        };

        () => {
            const value = undefined as unknown;
            boolean.assert(value);
            expectTypeOf(value).toEqualTypeOf<boolean>();
        };

        () => {
            const value = undefined as unknown;
            unknownRecord.assert(value);
            expectTypeOf(value).toEqualTypeOf<unknownRecord>();
        };
    });

    test('guard objects', () => {
        type TheType = The<typeof TheType>;
        const TheType = object('TheType', { narrow: literal('value'), wide: string });

        type UnionOfObjects =
            | { narrow: number; wide: string } // not compatible because of narrow: number
            | { narrow: string; wide: 'sneaky narrow' } // compatible if narrow happens to be `'value'`
            | { something: 'else' }; // compatible if narrow and wide are present, we don't know.
        const obj = { narrow: 'value', wide: 'sneaky narrow' } as UnionOfObjects;
        expectTypeOf(obj).toEqualTypeOf<UnionOfObjects>();
        if (TheType.is(obj)) {
            expectTypeOf(obj).branded.toEqualTypeOf<
                { narrow: 'value'; wide: 'sneaky narrow' } | { something: 'else'; narrow: 'value'; wide: string }
            >();
        }

        const value = { narrow: 'value', wide: 'a literal' as const };
        if (TheType.is(value)) {
            expectTypeOf(value).branded.toEqualTypeOf<{ narrow: 'value'; wide: 'a literal' }>();
        }
    });

    test('#literal', () => {
        type NumericString = The<typeof NumericString>;
        const NumericString = pattern('NumericString', /^\d+$/);

        type Obj = The<typeof Obj>;
        const Obj = object('Obj', { a: NumericString, b: int }).withParser(
            unknownRecord.andThen(r => {
                // Trim the contents of `a` to demo that parsers are still run with `.literal`.
                if ('a' in r && typeof r.a === 'string') {
                    return { ...r, a: r.a.trim() };
                }
                return r;
            }),
        );

        expectTypeOf({ a: NumericString('123'), b: int(123) }).toMatchTypeOf<Obj>();
        expectTypeOf({ a: '123', b: 123 }).not.toMatchTypeOf<Obj>(); // because values are not checked

        expect(Obj.literal({ a: '123', b: 123 })).toEqual({ a: '123', b: 123 });

        // Parsers are still run
        expect(Obj.literal({ a: '   123    ', b: 123 })).toEqual({ a: '123', b: 123 });

        expectTypeOf(Obj.literal({ a: '123', b: 123 })).toEqualTypeOf<Obj>();

        expect(() => Obj.literal({ a: 'abc', b: 1.2 })).toThrowErrorMatchingInlineSnapshot(`
            "errors in [Obj]:
            (got: { a: "abc", b: 1.2 })

            - at <a>: expected a string matching pattern /^\\d+$/, got: "abc"

            - at <b>: expected a whole number, got: 1.2"
        `);

        expect(() => Obj.literal({ a: '    abc    ', b: 1 })).toThrowErrorMatchingInlineSnapshot(`
            "errors in [Obj]:
            (got: { a: "abc", b: 1 }, parsed from: { a: "    abc    ", b: 1 })

            - at <a>: expected a string matching pattern /^\\d+$/, got: "abc""
        `);
    });

    test('preserves BaseTypeImpl.prototype.constructor', () => {
        expect(BaseTypeImpl.prototype.constructor).toBe(BaseTypeImpl);
    });

    test('withValidation handles undefined, true, false, strings, and thrown errors with parsed input', () => {
        const ReturnUndefined = string.withValidation(() => undefined);
        expect(ReturnUndefined.validate('ok')).toEqual({ ok: true, value: 'ok' });

        const ReturnTrue = string.withValidation(() => true);
        expect(ReturnTrue.validate('ok')).toEqual({ ok: true, value: 'ok' });

        const ReturnEmptyArray = string.withValidation(() => []);
        expect(ReturnEmptyArray.validate('ok')).toEqual({ ok: true, value: 'ok' });

        const ReturnFalse = string.withValidation(() => false);
        expect(() => ReturnFalse('ok')).toThrow('error in [string]: additional validation failed, got: "ok"');

        const ReturnString = string.withValidation(() => 'nope');
        expect(() => ReturnString('ok')).toThrow('error in [string]: nope, got: "ok"');

        const ParsedThrowing = number
            .withParser('ParsedThrowing', v => Number(v))
            .withValidation(n => {
                if (n < 10) throw new Error('too small');
                return undefined;
            });
        expect(() => ParsedThrowing('5')).toThrow('error in [ParsedThrowing]: too small, got: 5, parsed from: "5"');
        expect(ParsedThrowing('12')).toBe(12);
    });

    test('resets isDefaultName when name is set via withName, withBrand, withConfig, withConstraint, or named withParser', () => {
        const anonObj = object({ a: string });
        expect(anonObj.isDefaultName).toBeTrue();

        const named = anonObj.withName('NamedObj');
        expect(named.isDefaultName).toBeFalse();
        expect(autoCastAll(named).name).toBe('AutoCastAll<NamedObj>');
        expect(named.pick(['a']).name).toBe('Pick<NamedObj, "a">');

        const branded = anonObj.withBrand('BrandedObj');
        expect((branded as unknown as { isDefaultName: boolean }).isDefaultName).toBeFalse();

        const constrained = anonObj.withConstraint('ConstrainedObj', () => true);
        expect((constrained as unknown as { isDefaultName: boolean }).isDefaultName).toBeFalse();

        const anonArr = array(string);
        expect(anonArr.isDefaultName).toBeTrue();
        const configuredArr = anonArr.withConfig('ConfiguredArr', { minLength: 1 });
        expect((configuredArr as unknown as { isDefaultName: boolean }).isDefaultName).toBeFalse();
        expect(autoCastAll(configuredArr).name).toBe('AutoCast<ConfiguredArr>');

        const unnamedParsed = anonObj.withParser(v => v);
        expect(unnamedParsed.isDefaultName).toBeTrue();

        const namedParsed = anonObj.withParser('NamedParsed', v => v);
        expect(namedParsed.isDefaultName).toBeFalse();

        const unnamedDefault = anonObj.withDefault({ a: 'default' });
        expect(unnamedDefault.isDefaultName).toBeTrue();

        const namedDefault = anonObj.withDefault('NamedDefault', { a: 'default' });
        expect(namedDefault.isDefaultName).toBeFalse();
    });

    test('withParser uses dynamic this after cloning with withName', () => {
        const Base = string.withParser(input => {
            throw new Error(`cannot parse ${String(input)}`);
        });
        const Renamed = Base.withName('RenamedParserType');
        expect(() => Renamed('abc')).toThrow('error in parser of [RenamedParserType]: cannot parse abc, got: "abc"');
        expect(Renamed['~standard'].validate('abc')).toEqual({ issues: [{ message: 'cannot parse abc, got: "abc"' }] });

        const NamedBase = string.withParser('BaseParser', input => {
            throw new Error(`cannot parse ${String(input)}`);
        });
        expect(() => NamedBase.withParser({ chain: true }, v => v).withName('Renamed')('x')).toThrow(
            'error in parser of [Renamed]: cannot parse x, got: "x"',
        );
        expect(() => NamedBase.withParser({ name: 'Chained', chain: true }, v => v)('x')).toThrow(
            'error in parser of [BaseParser]: cannot parse x, got: "x"',
        );

        expect(() => autoCast(number).withDefault(0).withName('Renamed')('x')).toThrow(
            'error in parser of [Renamed]: could not autocast value: "x"',
        );
        expect(() => autoCast(number).withDefault('DefaultNum', 0)('x')).toThrow(
            'error in parser of [AutoCast<number>]: could not autocast value: "x"',
        );
    });

    test('handles circular references, shared DAG memoization, check/construct mode isolation, and error cleanup', () => {
        interface Node {
            value: number;
            next?: Node;
        }
        class RecursiveNodeType extends BaseTypeImpl<Node> {
            readonly name = 'RecursiveNode';
            readonly basicType = 'object' as const;
            readonly typeConfig = undefined;

            protected typeValidator(input: unknown, options: ValidationOptions): Result<Node> {
                if (typeof input !== 'object' || input === null) {
                    return this.createResult(input, undefined, 'expected object');
                }
                const record = input as Record<string, unknown>;
                if (typeof record.value !== 'number') {
                    return this.createResult(input, undefined, 'expected numeric value');
                }
                if (record.next !== undefined) {
                    const nextResult = this.validate(record.next, options);
                    if (!nextResult.ok) return nextResult;
                }
                return this.createResult(input, input, true);
            }

            accept<R>(visitor: Visitor<R>): R {
                return visitor.visitCustomType(this);
            }
        }
        const RecursiveNode = createType(new RecursiveNodeType());

        const cyclic: Node = { value: 1 };
        cyclic.next = cyclic;
        const cyclicRes = RecursiveNode.validate(cyclic);
        expect(cyclicRes.ok).toBeFalse();
        if (!cyclicRes.ok) {
            expect(ValidationError.fromFailure(cyclicRes).message).toContain('circular reference detected');
        }
        expect(RecursiveNode.is(cyclic)).toBeFalse();
        expect(() => RecursiveNode.check(cyclic)).toThrow('circular reference detected');

        let leafRuns = 0;
        const CountedLeaf = SimpleType.create<{ n: number }>('CountedLeaf', 'object', v => {
            leafRuns++;
            return typeof v === 'object' && v !== null && typeof (v as { n?: unknown }).n === 'number';
        });
        const Dag = object('Dag', { left: CountedLeaf, right: CountedLeaf });
        const sharedLeaf = { n: 1 };
        expect(Dag({ left: sharedLeaf, right: sharedLeaf })).toEqual({ left: { n: 1 }, right: { n: 1 } });
        expect(leafRuns).toBe(1);

        // Mode isolation between checkOnly and construct modes sharing options.visited:
        const AutoInt = int.withParser(v => (typeof v === 'string' ? Number(v) : v));
        const Inner = object('Inner', { n: AutoInt });
        const SharedObj = { n: '42' };

        const CheckFirst = object('CheckFirst', {
            checked: object({ checkOnly: true }, { inner: Inner }),
            constructed: Inner,
        });
        const checkFirstRes = CheckFirst.validate({ checked: { inner: SharedObj }, constructed: SharedObj });
        expect(checkFirstRes.ok).toBeFalse();
        if (!checkFirstRes.ok) {
            expect(checkFirstRes.details).toHaveLength(1);
            expect(checkFirstRes.details[0].path).toEqual(['checked', 'inner', 'n']);
        }

        const ConstructFirst = object('ConstructFirst', {
            constructed: Inner,
            checked: object({ checkOnly: true }, { inner: Inner }),
        });
        const constructFirstRes = ConstructFirst.validate({ constructed: SharedObj, checked: { inner: SharedObj } });
        expect(constructFirstRes.ok).toBeFalse();
        if (!constructFirstRes.ok) {
            expect(constructFirstRes.details).toHaveLength(1);
            expect(constructFirstRes.details[0].path).toEqual(['checked', 'inner', 'n']);
        }

        // Now verify construct ran independently and succeeded when checked branch fails:
        const sharedVisited = new Map<unknown, Map<unknown, Result<unknown>>>();
        expect(Inner.validate(SharedObj, { mode: 'check', visited: sharedVisited }).ok).toBeFalse();
        expect(Inner.validate(SharedObj, { mode: 'construct', visited: sharedVisited })).toEqual({ ok: true, value: { n: 42 } });

        const SharedObj2 = { n: '7' };
        const sharedVisited2 = new Map<unknown, Map<unknown, Result<unknown>>>();
        expect(Inner.validate(SharedObj2, { mode: 'construct', visited: sharedVisited2 })).toEqual({ ok: true, value: { n: 7 } });
        expect(Inner.validate(SharedObj2, { mode: 'check', visited: sharedVisited2 }).ok).toBeFalse();

        // Unexpected exception inside typeValidator cleans up IN_PROGRESS sentinel:
        let shouldThrow = true;
        const FlakyType = createType(
            new (class extends BaseTypeImpl<Record<string, unknown>> {
                readonly name = 'Flaky';
                readonly basicType = 'object' as const;
                readonly typeConfig = undefined;
                protected typeValidator(input: unknown): Result<Record<string, unknown>> {
                    if (shouldThrow) throw new Error('unexpected failure');
                    return this.createResult(input, input, true);
                }
                accept<R>(visitor: Visitor<R>): R {
                    return visitor.visitCustomType(this);
                }
            })(),
        );
        const target = { ok: true };
        const opts: ValidationOptions = { mode: 'construct' };
        expect(() => FlakyType.validate(target, opts)).toThrow('unexpected failure');
        shouldThrow = false;
        expect(FlakyType.validate(target, opts)).toEqual({ ok: true, value: target });

        shouldThrow = true;
        expect(() => FlakyType.validate('primitive' as unknown as Record<string, unknown>)).toThrow('unexpected failure');
    });

    test('supports direct .validate(), .assert(), and standalone .andThen()', () => {
        const ExplicitNumber: typeof number = number;
        expect(ExplicitNumber.validate(12)).toEqual({ ok: true, value: 12 });
        expect(ExplicitNumber.validate('bad').ok).toBeFalse();

        ExplicitNumber.assert(12);
        expect(() => {
            ExplicitNumber.assert('bad');
        }).toThrow('error in [number]: expected a number, got a string ("bad")');

        const ParsedNum: typeof number = number.withParser('ParsedNum', v => Number(v));
        expect(() => {
            ParsedNum.assert('12');
        }).toThrow('error in [ParsedNum]: expected a number, got a string ("12")');

        const addPrefix = string.andThen((value, prefix: string) => `${prefix}:${value}`);
        expect(addPrefix('world', 'hello')).toBe('hello:world');
        expect(() => addPrefix(123, 'hello')).toThrow('error in precondition of [string]: expected a string, got a number (123)');
    });
});
