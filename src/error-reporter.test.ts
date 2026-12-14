import { reportError, mapFailureToStandardIssues } from './error-reporter';
import type { Failure } from './interfaces';
import { boolean, keyof, literal, number, object, record, string, undefinedType, union, unknown } from './types';

describe(reportError, () => {
    const rootType = unknown.withName('RootType');
    const detailType = unknown.withName('DetailType');

    test.each`
        detail                                                                                             | msg
        ${{}}                                                                                              | ${'expected a [RootType], got: "input"'}
        ${{ path: ['property'] }}                                                                          | ${'error in [RootType] at <property>: expected a [DetailType], got: "input"'}
        ${{ kind: 'missing property', property: 'prop', type: detailType }}                                | ${'error in [RootType]: missing property <prop> [DetailType], got: "input"'}
        ${{ kind: 'invalid literal', expected: 123 }}                                                      | ${'expected the literal 123, got: "input"'}
        ${{ kind: 'invalid basic type', expected: 'number', expectedValue: 123 }}                          | ${'expected a number (123), got a string ("input")'}
        ${{ kind: 'invalid basic type', expected: 'undefined', expectedValue: undefined }}                 | ${'expected an undefined, got a string ("input")'}
        ${{ kind: 'invalid basic type', expected: 'null', expectedValue: null }}                           | ${'expected a null, got a string ("input")'}
        ${{ kind: 'invalid basic type', expected: 'undefined' }}                                           | ${'error in [RootType]: expected an undefined, got a string ("input")'}
        ${{ kind: 'invalid basic type', expected: 'null' }}                                                | ${'error in [RootType]: expected a null, got a string ("input")'}
        ${{ kind: 'invalid literal', expected: [123, false, 'q'] }}                                        | ${'error in [RootType]: expected one of the literals 123, false or "q", got: "input"'}
        ${{ kind: 'custom message', message: 'blabla' }}                                                   | ${'error in [RootType]: blabla, got: "input"'}
        ${{ kind: 'custom message', message: 'blabla', omitInput: true }}                                  | ${'error in [RootType]: blabla'}
        ${{ kind: 'length out of range', violation: 'minLength', config: {} }}                             | ${'error in [RootType]: number of elements out of range, got: "input"'}
        ${{ kind: 'length out of range', violation: 'maxLength', config: {} }}                             | ${'error in [RootType]: number of elements out of range, got: "input"'}
        ${{ kind: 'length out of range', violation: 'minLength', config: { minLength: 1 } }}               | ${'error in [RootType]: expected at least 1 element, got: "input"'}
        ${{ kind: 'length out of range', violation: 'maxLength', config: { maxLength: 4 } }}               | ${'error in [RootType]: expected at most 4 elements, got: "input"'}
        ${{ kind: 'length out of range', violation: 'minLength', type: string, config: {} }}               | ${'error in [RootType]: number of characters out of range, got: "input"'}
        ${{ kind: 'length out of range', violation: 'maxLength', type: string, config: {} }}               | ${'error in [RootType]: number of characters out of range, got: "input"'}
        ${{ kind: 'length out of range', violation: 'minLength', type: string, config: { minLength: 1 } }} | ${'error in [RootType]: expected at least 1 character, got: "input"'}
        ${{ kind: 'length out of range', violation: 'maxLength', type: string, config: { maxLength: 4 } }} | ${'error in [RootType]: expected at most 4 characters, got: "input"'}
        ${{ kind: 'pattern mismatch', config: {} }}                                                        | ${'error in [RootType]: input does not match expected pattern, got: "input"'}
        ${{ kind: 'pattern mismatch', config: { pattern: /the pattern/ } }}                                | ${'error in [RootType]: expected a string matching pattern /the pattern/, got: "input"'}
        ${{ kind: 'input out of range', violation: 'max', config: {} }}                                    | ${'error in [RootType]: input too high, got: "input"'}
        ${{ kind: 'input out of range', violation: 'max', config: { max: 0 } }}                            | ${'error in [RootType]: expected a non-positive number, got: "input"'}
        ${{ kind: 'input out of range', violation: 'max', config: { maxExclusive: 0 } }}                   | ${'error in [RootType]: expected a negative number, got: "input"'}
        ${{ kind: 'input out of range', violation: 'max', config: { max: 1 } }}                            | ${'error in [RootType]: expected the number 1 or less, got: "input"'}
        ${{ kind: 'input out of range', violation: 'max', config: { maxExclusive: 1 } }}                   | ${'error in [RootType]: expected a number less than 1, got: "input"'}
        ${{ kind: 'input out of range', violation: 'min', config: {} }}                                    | ${'error in [RootType]: input too low, got: "input"'}
        ${{ kind: 'input out of range', violation: 'min', config: { min: 0 } }}                            | ${'error in [RootType]: expected a non-negative number, got: "input"'}
        ${{ kind: 'input out of range', violation: 'min', config: { minExclusive: 0 } }}                   | ${'error in [RootType]: expected a positive number, got: "input"'}
        ${{ kind: 'input out of range', violation: 'min', config: { min: 1 } }}                            | ${'error in [RootType]: expected the number 1 or greater, got: "input"'}
        ${{ kind: 'input out of range', violation: 'min', config: { minExclusive: 1 } }}                   | ${'error in [RootType]: expected a number greater than 1, got: "input"'}
        ${{ kind: 'input out of range', violation: 'multipleOf', config: {} }}                             | ${'error in [RootType]: violated an unknown "multipleOf" rule, got: "input"'}
        ${{ kind: 'input out of range', violation: 'multipleOf', config: { multipleOf: 1 } }}              | ${'error in [RootType]: expected a whole number, got: "input"'}
        ${{ kind: 'input out of range', violation: 'multipleOf', config: { multipleOf: 2 } }}              | ${'error in [RootType]: expected a multiple of 2, got: "input"'}
    `('single detail: $detail', ({ detail, msg }) => {
        expect(
            reportError({
                ok: false,
                type: rootType,
                input: 'root input',
                details: [{ type: 'path' in detail ? detailType : rootType, input: 'input', ...detail }],
            }),
        ).toBe(msg);
    });

    test('handles Object.prototype property names in missingProps without crashing', () => {
        const protoKeys = ['constructor', '__proto__', 'toString', 'valueOf', 'hasOwnProperty'] as const;
        const failure: Failure = {
            ok: false,
            type: rootType,
            input: {},
            details: [
                { kind: 'missing property', property: 'a', type: detailType, input: {}, path: ['constructor'] },
                { kind: 'missing property', property: 'b', type: detailType, input: {}, path: ['constructor'] },
                { kind: 'missing property', property: 'c', type: detailType, input: {}, path: ['__proto__'] },
                { kind: 'missing property', property: 'd', type: detailType, input: {}, path: ['toString'] },
                { kind: 'missing property', property: 'e', type: detailType, input: {}, path: ['valueOf'] },
                { kind: 'missing property', property: 'f', type: detailType, input: {}, path: ['hasOwnProperty'] },
            ],
        };
        const msg = reportError(failure);
        for (const key of protoKeys) {
            expect(msg).toContain(key);
        }
        expect(msg).toContain('at <constructor>: missing properties <a> [DetailType] and <b> [DetailType]');
    });

    test('skips root parserInput report when omitInput is true', () => {
        const failure: Failure = {
            ok: false,
            type: rootType,
            input: { a: 1, b: 2 },
            parserInput: 'raw input',
            details: [
                { type: detailType, input: 1, path: ['a'], kind: 'custom message', message: 'bad a' },
                { type: detailType, input: 2, kind: 'custom message', message: 'bad root' },
            ],
        };
        const withInput = reportError(failure);
        expect(withInput).toContain('(got: { a: 1, b: 2 }, parsed from: "raw input")');
        expect(withInput).toContain('- bad root, got: 2');

        const omitted = reportError(failure, -1, true);
        expect(omitted).not.toContain('parsed from: "raw input"');
        expect(omitted).not.toContain('(got:');
        expect(omitted).toContain('- bad root\n');
    });

    test('does not mutate root.details in reportError or mapFailureToStandardIssues', () => {
        const deepDetail = { type: detailType, input: 1, path: ['a', 'b'], kind: 'custom message' as const, message: 'deep' };
        const topDetail = { type: rootType, input: 2, kind: 'custom message' as const, message: 'top' };
        const frozenDetails = Object.freeze([deepDetail, topDetail]) as unknown as Failure['details'];
        const failure: Failure = {
            ok: false,
            type: rootType,
            input: 'root',
            details: frozenDetails,
        };

        const report = reportError(failure);
        expect(report).toMatch(/top[\s\S]*deep/);
        expect(failure.details[0]).toBe(deepDetail);
        expect(failure.details[1]).toBe(topDetail);

        const issues = mapFailureToStandardIssues(failure);
        expect(issues).toEqual([
            { message: 'top, got: 2', path: undefined },
            { message: 'deep, got: 1', path: ['a', 'b'] },
        ]);
        expect(failure.details[0]).toBe(deepDetail);
        expect(failure.details[1]).toBe(topDetail);
    });

    test('formats undefined literal discriminator mismatches cleanly in unionMessage', () => {
        const UnionWithUndefined = union('UnionWithUndefined', [
            object('UndefTag', { tag: undefinedType, a: string }),
            object('StrTag', { tag: literal('b'), b: string }),
        ]);
        const result = UnionWithUndefined.validate({ tag: 'other' });
        expect(result.ok).toBeFalse();
        if (!result.ok) {
            const msg = reportError(result);
            expect(msg).toContain('[UndefTag] requires <tag> to be undefined, got: "other"');
            expect(msg).toContain('[StrTag] requires <tag> to be "b", got: "other"');
        }
    });

    test('preserves inner context for invalid key and union element details', () => {
        const ParsedKeyRecord = record(
            'ParsedKeyRecord',
            string.withParser(() => {
                throw new Error('key parse error');
            }),
            string,
        );
        const keyResult = ParsedKeyRecord.validate({ bad: 'val' });
        expect(keyResult.ok).toBeFalse();
        if (!keyResult.ok) {
            expect(reportError(keyResult)).toBe('error in [ParsedKeyRecord]: key <bad> is invalid: in parser: key parse error, got: "bad"');
        }

        const BranchA = object('BranchA', {
            kind: literal('a'),
            value: string,
        }).withValidation(() => [
            { kind: 'custom message', message: 'first problem', path: ['value'], context: 'custom check' },
            { kind: 'custom message', message: 'second problem', path: ['value'] },
        ]);
        const BranchB = object('BranchB', { kind: literal('b') });
        const ContextualUnion = union('ContextualUnion', [BranchA, BranchB]);
        const unionRes = ContextualUnion.validate({ kind: 'a', value: 'ok' });
        expect(unionRes.ok).toBeFalse();
        if (!unionRes.ok) {
            const msg = reportError(unionRes);
            expect(msg).toContain('in union element [BranchA] (custom check) at <value>: first problem');
            expect(msg).toContain('in union element [BranchA] at <value>: second problem');
        }
    });

    test('recognizes union-typed literal fields, keyof, and boolean non-matching inputs as union discriminators', () => {
        const UnionDiscUnion = union('UnionDiscUnion', [
            object('Left', { kind: literal('a').or(literal('b')), val: string }),
            object('Right', { kind: literal('c'), val: number }),
        ]);
        const wrongStr = UnionDiscUnion.validate({ kind: 'd', val: true });
        expect(wrongStr.ok).toBeFalse();
        if (!wrongStr.ok) {
            expect(reportError(wrongStr)).toBe(
                [
                    'error in [UnionDiscUnion]: every subtype of union has at least one discriminator mismatch',
                    '  • [Left] requires <kind> to be "a" or "b", got: "d"',
                    '  • [Right] requires <kind> to be "c", got: "d"',
                ].join('\n'),
            );
        }

        const wrongType = UnionDiscUnion.validate({ kind: 123, val: true });
        expect(wrongType.ok).toBeFalse();
        if (!wrongType.ok) {
            expect(reportError(wrongType)).toBe(
                [
                    'error in [UnionDiscUnion]: every subtype of union has at least one discriminator mismatch',
                    '  • [Left] requires <kind> to be "a" or "b", got: 123',
                    '  • [Right] requires <kind> to be "c", got: 123',
                ].join('\n'),
            );
        }

        const KeyofDiscUnion = union('KeyofDiscUnion', [
            object('Left', { tag: keyof({ a: null, b: null }), val: string }),
            object('Right', { tag: keyof({ c: null, d: null }), val: number }),
        ]);
        const keyofWrongBasic = KeyofDiscUnion.validate({ tag: 123, val: true });
        expect(keyofWrongBasic.ok).toBeFalse();
        if (!keyofWrongBasic.ok) {
            expect(reportError(keyofWrongBasic)).toBe(
                [
                    'error in [KeyofDiscUnion]: every subtype of union has at least one discriminator mismatch',
                    '  • [Left] requires <tag> to be "a" or "b", got: 123',
                    '  • [Right] requires <tag> to be "c" or "d", got: 123',
                ].join('\n'),
            );
        }

        const BoolDiscUnion = union('BoolDiscUnion', [
            object('Yes', { flag: boolean, val: string }),
            object('Code', { flag: literal(1), val: number }),
        ]);
        const boolMismatch = BoolDiscUnion.validate({ flag: 'invalid', val: true });
        expect(boolMismatch.ok).toBeFalse();
        if (!boolMismatch.ok) {
            expect(reportError(boolMismatch)).toBe(
                [
                    'error in [BoolDiscUnion]: every subtype of union has at least one discriminator mismatch',
                    '  • [Yes] requires <flag> to be true or false, got: "invalid"',
                    '  • [Code] requires <flag> to be 1, got: "invalid"',
                ].join('\n'),
            );
        }
    });
});
