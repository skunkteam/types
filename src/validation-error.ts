import type { BaseTypeImpl } from './base-type';
import { reportError } from './error-reporter';
import type { Failure, FailureDetails, OneOrMore, Result } from './interfaces';

/**
 * The error that is thrown on any validation- or parse-error within this library.
 *
 * @remarks
 * Is itself also a {@link Failure} and can be used as such in APIs.
 */
export class ValidationError extends Error implements Failure {
    /**
     * Creates a ValidationError with a human-readable error-report based on the given {@link Failure}.
     *
     * @param failure - the failure to throw
     */
    static fromFailure(failure: Failure): ValidationError {
        return new ValidationError(reportError(failure), failure);
    }

    /**
     * Catch any errors thrown by `fn` and report the result as a {@link Result}.
     *
     * @param context - the type that is performing the validation and the original input value
     * @param fn - the function that could throw
     */
    static try<Return>({ type, input }: Pick<Failure, 'type' | 'input'>, fn: () => Return): Result<Return> {
        try {
            return { ok: true, value: fn() };
        } catch (error: unknown) {
            if (error instanceof ValidationError) {
                const { ok, details } = error;
                return { ok, details, type, input };
            }
            const message = safeErrorMessage(error);
            return { ok: false, type, input, details: [{ kind: 'custom message', message, type, input }] };
        }
    }

    override readonly name = 'ValidationError';
    readonly ok = false;
    readonly type: BaseTypeImpl<unknown>;
    readonly input: unknown;
    readonly details: OneOrMore<FailureDetails>;
    /**
     * The original input value to the parser, if applicable.
     *
     * @remarks
     * Note that a parser is applied first, yielding the input to the validator, which is then validated. So this is, when present, the
     * real user input.
     */
    readonly parserInput?: unknown;

    private constructor(message: string, failure: Failure) {
        super(message);
        this.type = failure.type;
        this.input = failure.input;
        this.details = failure.details;
        if ('parserInput' in failure) {
            this.parserInput = failure.parserInput;
        }
    }
}

function safeErrorMessage(error: unknown): string {
    try {
        return String(typeof error === 'object' && error && 'message' in error ? error.message : error);
    } catch {
        return 'unknown error';
    }
}
