import { describe, expect, it } from 'vitest';

import { userDisplayName, userInitials } from '@/lib/user-display';

describe('userInitials', () => {
  it('takes the first letter of the first two name parts', () => {
    expect(userInitials({ name: 'Sean Wambua', email: 'sean@example.com' })).toBe('SW');
    expect(userInitials({ name: 'mary jane watson' })).toBe('MJ');
  });

  it('uses two characters for a single name part', () => {
    expect(userInitials({ name: 'Sean' })).toBe('SE');
  });

  it('falls back to the email local part when there is no name', () => {
    expect(userInitials({ name: null, email: 'founder@example.com' })).toBe('FO');
  });

  it('returns ?? when nothing identifies the user', () => {
    expect(userInitials({})).toBe('??');
  });
});

describe('userDisplayName', () => {
  it('prefers the trimmed full name', () => {
    expect(userDisplayName({ name: '  Sean Wambua ', email: 'sean@example.com' })).toBe('Sean Wambua');
  });

  it('falls back to the email local part', () => {
    expect(userDisplayName({ name: '   ', email: 'founder@example.com' })).toBe('founder');
  });

  it('falls back to Account when both are missing', () => {
    expect(userDisplayName({})).toBe('Account');
  });
});
