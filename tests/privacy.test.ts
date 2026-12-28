import { describe, expect, it } from 'vitest';

import {
  COLLECTION_NOTICE,
  CONSENT_TEXT,
  POLICY_LAST_UPDATED,
  POLICY_VERSION,
  POLICY_VERSION_LABEL,
  PRIVACY_PATH,
} from '@/lib/privacy';

describe('privacy constants', () => {
  it('exposes non-empty strings for every exported constant', () => {
    const values = [
      POLICY_VERSION,
      POLICY_LAST_UPDATED,
      PRIVACY_PATH,
      POLICY_VERSION_LABEL,
      CONSENT_TEXT,
      COLLECTION_NOTICE,
    ];

    for (const value of values) {
      expect(typeof value).toBe('string');
      expect(value.trim().length).toBeGreaterThan(0);
    }
  });

  it('uses an ISO date as the policy version', () => {
    expect(POLICY_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('derives the version label from the version', () => {
    expect(POLICY_VERSION_LABEL).toBe(`v${POLICY_VERSION}`);
  });

  it('points at the privacy notice route', () => {
    expect(PRIVACY_PATH.startsWith('/')).toBe(true);
    expect(PRIVACY_PATH).toBe('/privacy');
  });
});
