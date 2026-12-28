import { describe, expect, it } from 'vitest';

import { cn } from '@/lib/utils';

describe('cn', () => {
  it('merges conflicting tailwind classes, keeping the last one', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
  });

  it('keeps non-conflicting classes', () => {
    expect(cn('px-2', 'py-4')).toBe('px-2 py-4');
  });

  it('drops falsy values', () => {
    expect(cn('text-sm', false, null, undefined, '', 'font-bold')).toBe(
      'text-sm font-bold'
    );
  });

  it('unwraps conditional objects and arrays', () => {
    expect(cn(['px-2', { 'py-1': true, hidden: false }], 'px-6')).toBe(
      'py-1 px-6'
    );
  });

  it('returns an empty string for no input', () => {
    expect(cn()).toBe('');
  });
});
