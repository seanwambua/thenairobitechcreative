import { describe, expect, it } from 'vitest';

import { Role } from '@/lib/roles';

describe('Role', () => {
  it('defines the USER and ADMIN roles', () => {
    expect(Role.USER).toBe('USER');
    expect(Role.ADMIN).toBe('ADMIN');
  });

  it('has exactly two members with values equal to their keys', () => {
    expect(Object.keys(Role)).toEqual(['USER', 'ADMIN']);
    expect(Object.values(Role)).toEqual(['USER', 'ADMIN']);
  });
});
