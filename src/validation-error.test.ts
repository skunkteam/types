import type { Failure } from './interfaces';
import { unknown } from './types';
import { ValidationError } from './validation-error';

describe(ValidationError, () => {
    const type = unknown.withName('GreatType');
    const input = { toString: () => '[custom string]' };

    describe('fromFailure', () => {
        const CASES: [failure: Omit<Failure, 'ok'>, expected: Partial<ValidationError>][] = [
            [
                { type, input, details: [{ type, input }] },
                { message: 'expected a [GreatType], got: "[custom string]"', type, input },
            ],
            [
                { type, input, details: [{ type, input, kind: 'custom message', message: 'custom message, hurray' }] },
                { message: 'error in [GreatType]: custom message, hurray, got: "[custom string]"', type, input },
            ],
            [
                {
                    type,
                    input,
                    details: [
                        {
                            type,
                            input,
                            path: ['a', 'with space', 123],
                            kind: 'custom message',
                            message: 'expected a valid something, got something else',
                            omitInput: true,
                        },
                    ],
                },
                {
                    message: 'error in [GreatType] at <a["with space"][123]>: expected a valid something, got something else',
                    type,
                    input,
                },
            ],
        ];
        test.each(CASES)('%p', (input, props) => {
            const err = ValidationError.fromFailure({ ...input, ok: false });
            expect({ ...err, message: err.message }).toMatchObject(props);
            expect(err).toBeInstanceOf(ValidationError);
            expect(err).toBeInstanceOf(Error);
            expect(err.name).toBe('ValidationError');
            expect(err.constructor).toBe(ValidationError);
            expect('parserInput' in err).toBeFalse();
        });

        test('preserves parserInput only when present on failure', () => {
            const withParserInput: Failure = {
                ok: false,
                type,
                input: { a: 1 },
                parserInput: 'raw input',
                details: [{ type, input: 1, path: ['a'], kind: 'custom message', message: 'bad a' }],
            };
            const err = ValidationError.fromFailure(withParserInput);
            expect('parserInput' in err).toBeTrue();
            expect(err.parserInput).toBe('raw input');
            expect(err.message).toContain('(got: { a: 1 }, parsed from: "raw input")');

            const withUndefinedParserInput: Failure = {
                ok: false,
                type,
                input: { a: 1 },
                parserInput: undefined,
                details: [{ type, input: 1, path: ['a'], kind: 'custom message', message: 'bad a' }],
            };
            const errUndefined = ValidationError.fromFailure(withUndefinedParserInput);
            expect('parserInput' in errUndefined).toBeTrue();
            expect(errUndefined.parserInput).toBeUndefined();
        });
    });

    describe('try', () => {
        test('ok result', () => {
            const result = ValidationError.try({ type, input }, () => 'the result');
            expect(result).toEqual({ ok: true, value: 'the result' });
        });

        test('throw a ValidationError', () => {
            const failure: Failure = {
                input,
                type,
                ok: false,
                details: [{ kind: 'custom message', input, message: 'the message here', type }],
            };
            const result = ValidationError.try({ type, input }, () => {
                throw ValidationError.fromFailure(failure);
            });
            expect(result).toEqual(failure);
        });

        test('throw another Error', () => {
            const result = ValidationError.try({ type, input }, () => {
                throw new Error('the message');
            });
            expect(result).toEqual({ input, type, ok: false, details: [{ kind: 'custom message', input, message: 'the message', type }] });
        });

        test('throw something else', () => {
            const result = ValidationError.try({ type, input }, () => {
                throw 'the message';
            });
            expect(result).toEqual({ input, type, ok: false, details: [{ kind: 'custom message', input, message: 'the message', type }] });
        });

        test('throw Object.create(null) or unprintable error safely', () => {
            const nullProtoNoMsg = Object.create(null) as Record<string, unknown>;
            expect(
                ValidationError.try({ type, input }, () => {
                    throw nullProtoNoMsg;
                }),
            ).toEqual({ input, type, ok: false, details: [{ kind: 'custom message', input, message: 'unknown error', type }] });

            const nullProtoWithMsg = Object.assign(Object.create(null) as Record<string, unknown>, { message: 'null proto msg' });
            expect(
                ValidationError.try({ type, input }, () => {
                    throw nullProtoWithMsg;
                }),
            ).toEqual({ input, type, ok: false, details: [{ kind: 'custom message', input, message: 'null proto msg', type }] });

            expect(
                ValidationError.try({ type, input }, () => {
                    throw {
                        toString() {
                            throw new Error('toString failed');
                        },
                    };
                }),
            ).toEqual({ input, type, ok: false, details: [{ kind: 'custom message', input, message: 'unknown error', type }] });

            expect(
                ValidationError.try({ type, input }, () => {
                    throw {
                        get message(): string {
                            throw new Error('getter failed');
                        },
                    };
                }),
            ).toEqual({ input, type, ok: false, details: [{ kind: 'custom message', input, message: 'unknown error', type }] });
        });
    });
});
