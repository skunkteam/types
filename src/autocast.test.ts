import { autoCast, autoCastAll, wrapAutoCastAll } from './autocast';
import { SimpleType } from './simple-type';
import { array, int, number, object, string } from './types';
import { ArrayType } from './types/array';

test('autoCast should not override existing parsers', () => {
    const HourOfDay = int.withConstraint('HourOfDay', n => 0 <= n && n < 24).withParser(number.andThen(n => n % 24));

    const hour = HourOfDay(34);
    const afterAutoCast = autoCast(HourOfDay)(34);

    expect(hour).toBe(10);
    expect(afterAutoCast).toBe(10);

    // Currently, types with parsers get no benefit from autoCast, because we don't know whether to apply the autoCast before or after the
    // custom parser.
    expect(() => HourOfDay('34')).toThrow('error in parser precondition of [HourOfDay]: expected a number, got a string ("34")');
    expect(() => autoCast(HourOfDay)('34')).toThrow('error in parser precondition of [HourOfDay]: expected a number, got a string ("34")');
});

test('autoCast instances should not leak', () => {
    const SmallString = string.withConstraint('SmallString', s => s.length < 10);
    expect(autoCast(string)).not.toBe(autoCast(SmallString));
});

test('autoCast catches errors thrown by autoCaster', () => {
    const ThrowingAutoCast = SimpleType.create<string>('ThrowingAutoCast', 'string', v => typeof v === 'string', {
        autoCaster: () => {
            throw new Error('autocast exploded');
        },
    });
    const autoCastType = autoCast(ThrowingAutoCast);

    const res = autoCastType.validate(123);
    expect(res.ok).toBeFalse();
    expect(autoCastType['~standard'].validate(123)).toEqual({ issues: [{ message: 'autocast exploded, got: 123' }] });
    expect(() => autoCastType(123)).toThrow('error in parser of [AutoCast<ThrowingAutoCast>]: autocast exploded, got: 123');
});

test('autoCastAll recursively installs autocasters and caches result', () => {
    const Nested = object('Nested', {
        count: number,
        tags: array(string),
        parsed: number.withParser(v => (typeof v === 'string' ? Number(v) + 1 : v)),
    });
    const autoNested = autoCastAll(Nested);
    expect(autoCastAll(Nested)).toBe(autoNested);
    expect(autoNested({ count: '42', tags: 'single', parsed: '10' })).toEqual({
        count: 42,
        tags: ['single'],
        parsed: 11,
    });
});

test('wrapAutoCastAll forwards source parsers/validators and installs autoCaster when absent', () => {
    const Base = array('MyNums', int).withConstraint('NonEmptyNums', arr => arr.length > 0);
    const wrapped = wrapAutoCastAll(Base, new ArrayType(autoCastAll(int), Base.typeConfig, 'AutoCastAll<NonEmptyNums>'));

    expect(wrapped.name).toBe('AutoCast<AutoCastAll<NonEmptyNums>>');
    expect(wrapped('5')).toEqual([5]);
    expect(() => wrapped([])).toThrow('expected an [AutoCast<AutoCastAll<NonEmptyNums>>], got: []');

    const BaseWithParser = Base.withParser('ParsedNums', v => (typeof v === 'string' ? v.split(',') : v));
    const wrappedParsed = wrapAutoCastAll(
        BaseWithParser,
        new ArrayType(autoCastAll(int), BaseWithParser.typeConfig, 'AutoCastAll<ParsedNums>'),
    );
    expect(wrappedParsed.name).toBe('AutoCastAll<ParsedNums>');
    expect(wrappedParsed('1,2')).toEqual([1, 2]);
    expect(() => wrappedParsed([])).toThrow('expected an [AutoCastAll<ParsedNums>], got: []');
});
