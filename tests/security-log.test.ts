import { describe, expect, it } from 'vitest';

import { describeError } from '@/lib/security/log';

describe('describeError', () => {
  it('returns the name and string code of an Error carrying a code', () => {
    const error = Object.assign(new Error('sensitive detail'), {
      code: 'P2002',
    });

    expect(describeError(error)).toEqual({ name: 'Error', code: 'P2002' });
  });

  it('preserves a custom error name', () => {
    class NotFoundError extends Error {
      override name = 'NotFoundError';
    }

    expect(describeError(new NotFoundError('missing row'))).toEqual({
      name: 'NotFoundError',
    });
  });

  it('omits the code key when the error has no code', () => {
    const result = describeError(new TypeError('bad input'));

    expect(result).toEqual({ name: 'TypeError' });
    expect('code' in result).toBe(false);
  });

  it('ignores non-string codes', () => {
    const withNumberCode = Object.assign(new Error('x'), { code: 42 });
    const withObjectCode = Object.assign(new Error('x'), {
      code: { target: ['email'] },
    });

    expect(describeError(withNumberCode)).toEqual({ name: 'Error' });
    expect(describeError(withObjectCode)).toEqual({ name: 'Error' });
  });

  it('never leaks the error message text', () => {
    const secret = 'user@example.com';
    const serialized = JSON.stringify(describeError(new Error(secret)));

    expect(serialized).not.toContain(secret);
    expect(serialized).not.toContain('message');
  });

  it('describes non-Error throwables by typeof', () => {
    expect(describeError('boom')).toEqual({ name: 'string' });
    expect(describeError(null)).toEqual({ name: 'object' });
    expect(describeError(undefined)).toEqual({ name: 'undefined' });
    expect(describeError(7)).toEqual({ name: 'number' });
  });
});
