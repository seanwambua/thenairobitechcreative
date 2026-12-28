import { describe, expect, it } from 'vitest';

import { DbUninitializedError } from '@/lib/errors';

describe('DbUninitializedError', () => {
  it('is an Error with a stable name and default message', () => {
    const error = new DbUninitializedError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DbUninitializedError);
    expect(error.name).toBe('DbUninitializedError');
    expect(error.message).toBe('The database has not been initialized.');
  });

  it('accepts a custom message', () => {
    const error = new DbUninitializedError('database offline');

    expect(error.message).toBe('database offline');
    expect(error.name).toBe('DbUninitializedError');
  });
});
