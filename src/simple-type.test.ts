import { autoCast } from './autocast';
import type { The } from './interfaces';
import { SimpleType } from './simple-type';
import { createExample } from './testutils';
import { unknown } from './types';
import { object } from './types/interface';
import { ValidationError } from './validation-error';

describe(SimpleType, () => {
    test('create simple types with ease', () => {
        const BufferType = SimpleType.create<Buffer>('Buffer', 'object', v => Buffer.isBuffer(v));

        const buffer = Buffer.alloc(0);
        expect(BufferType(buffer)).toBe(buffer);
        expect(() => BufferType([])).toThrow(`expected a [Buffer], got: []`);
        expect(() => BufferType(Uint8Array.of(1, 2, 3))).toThrow(`expected a [Buffer], got: "1,2,3"`);

        // Visitors also work with custom types:
        const Combination = object({ buffer: BufferType });
        Object.assign(BufferType, { example: Buffer.from('xx') });
        expect(createExample(Combination)).toMatchInlineSnapshot(`
            {
              "buffer": {
                "data": [
                  120,
                  120,
                ],
                "type": "Buffer",
              },
            }
        `);
    });

    test('create simple types with ease with autoCast', () => {
        const BufferType = SimpleType.create<Buffer>('Buffer', 'object', v => Buffer.isBuffer(v), {
            autoCaster: i => (i instanceof Uint8Array ? Buffer.from(i) : i),
        });

        const buffer = Buffer.alloc(0);
        expect(BufferType(buffer)).toBe(buffer);
        expect(() => BufferType([])).toThrow(`expected a [Buffer], got: []`);
        expect(() => BufferType(Uint8Array.of(1, 2, 3))).toThrow(`expected a [Buffer], got: "1,2,3"`);
        expect(autoCast(BufferType)(Uint8Array.of(1, 2, 3))).toEqual(Buffer.of(1, 2, 3));
    });

    test('has basic support for stringify', () => {
        const DefaultBufferType = SimpleType.create<Buffer>('Buffer', 'object', v => Buffer.isBuffer(v));

        const buffer = Buffer.from('some text', 'utf8');
        expect(() => DefaultBufferType.stringify(buffer)).toThrow('stringify not supported on type Buffer');

        const BufferTypeWithStringify = SimpleType.create<Buffer>('Buffer', 'object', v => Buffer.isBuffer(v), {
            maybeStringify: buf => JSON.stringify(buf.toString()),
        });
        expect(BufferTypeWithStringify.stringify(buffer)).toBe('"some text"');

        // Also works nested:
        type NestedBuffer = The<typeof NestedBuffer>;
        const NestedBuffer = object({ buffer: BufferTypeWithStringify });
        const value: NestedBuffer = { buffer };
        expect(NestedBuffer.stringify(value)).toBe('{"buffer":"some text"}');
    });

    test('catches errors thrown by simpleValidator cleanly', () => {
        const ThrowingSimple = SimpleType.create<string>('ThrowingSimple', 'string', v => {
            if (v === 'validation-error') {
                throw ValidationError.fromFailure({
                    ok: false,
                    type: unknown,
                    input: v,
                    details: [{ kind: 'custom message', message: 'custom validation error', type: unknown, input: v }],
                });
            }
            throw new Error('validator exploded');
        });

        expect(ThrowingSimple.validate('x').ok).toBeFalse();
        expect(ThrowingSimple['~standard'].validate('x')).toEqual({ issues: [{ message: 'validator exploded, got: "x"' }] });
        expect(() => ThrowingSimple('x')).toThrow('error in [ThrowingSimple]: validator exploded, got: "x"');

        expect(() => ThrowingSimple('validation-error')).toThrow(
            'error in [ThrowingSimple]: custom validation error, got: "validation-error"',
        );
    });
});
