import { describe, expect, it } from 'vitest';
import { v2 as cloudinary } from 'cloudinary';

import {
  readCloudinaryConfig,
  signCloudinaryParams,
  summariseCloudinaryError,
  CLOUDINARY_REQUIRED_KEYS,
} from '@/lib/cloudinary';

describe('readCloudinaryConfig', () => {
  const full = {
    CLOUDINARY_CLOUD_NAME: 'demo',
    CLOUDINARY_API_KEY: '123456789012345',
    CLOUDINARY_API_SECRET: 'abcdefghijklmnopqrstuvwxyz1',
  };

  it('returns trimmed values when every key is present', () => {
    expect(readCloudinaryConfig(full)).toEqual({
      cloudName: 'demo',
      apiKey: '123456789012345',
      apiSecret: 'abcdefghijklmnopqrstuvwxyz1',
    });
  });

  it('returns null when any key is missing or blank', () => {
    for (const key of CLOUDINARY_REQUIRED_KEYS) {
      expect(readCloudinaryConfig({ ...full, [key]: undefined })).toBeNull();
      expect(readCloudinaryConfig({ ...full, [key]: '   ' })).toBeNull();
    }
  });

  it('trims surrounding whitespace from values', () => {
    const cfg = readCloudinaryConfig({ ...full, CLOUDINARY_CLOUD_NAME: ' demo ' });
    expect(cfg?.cloudName).toBe('demo');
  });

  it('treats an empty environment as not configured', () => {
    expect(readCloudinaryConfig({})).toBeNull();
  });
});

describe('signCloudinaryParams', () => {
  const secret = 'my-test-api-secret';

  it('matches the Cloudinary SDK signature for the same params', () => {
    const params = { timestamp: 1798447877, folder: 'nairobi_techcreative' };
    expect(signCloudinaryParams(params, secret)).toBe(
      cloudinary.utils.api_sign_request(params, secret)
    );
  });

  it('is independent of key order', () => {
    const a = signCloudinaryParams({ timestamp: 1, folder: 'x', public_id: 'y' }, secret);
    const b = signCloudinaryParams({ public_id: 'y', folder: 'x', timestamp: 1 }, secret);
    expect(a).toBe(b);
  });

  it('skips empty, null and undefined values like Cloudinary does', () => {
    const withEmpties = { timestamp: 1, folder: 'x', public_id: '', tags: undefined, context: null };
    expect(signCloudinaryParams(withEmpties, secret)).toBe(
      signCloudinaryParams({ timestamp: 1, folder: 'x' }, secret)
    );
  });

  it('changes when the secret changes', () => {
    const params = { timestamp: 1, folder: 'x' };
    expect(signCloudinaryParams(params, secret)).not.toBe(
      signCloudinaryParams(params, 'another-secret')
    );
  });
});

describe('summariseCloudinaryError', () => {
  it('maps missing configuration to 503', () => {
    const res = summariseCloudinaryError({ code: 'CLOUDINARY_NOT_CONFIGURED' });
    expect(res.status).toBe(503);
    expect(res.message).toMatch(/not configured/i);
  });

  it('maps Cloudinary auth failures (401/403) to 502 without echoing details', () => {
    for (const http_code of [401, 403]) {
      const res = summariseCloudinaryError({ error: { http_code } });
      expect(res.status).toBe(502);
      expect(res.message).not.toMatch(/api[_ ]?(key|secret)/i);
    }
  });

  it('passes through Cloudinary 413 as 413', () => {
    expect(summariseCloudinaryError({ error: { http_code: 413 } }).status).toBe(413);
  });

  it('maps timeouts to 504', () => {
    expect(summariseCloudinaryError(new Error('request timed out')).status).toBe(504);
    expect(summariseCloudinaryError({ code: 'ETIMEDOUT' }).status).toBe(504);
  });

  it('falls back to a generic 500 for anything else', () => {
    const res = summariseCloudinaryError(new Error('boom: secret detail'));
    expect(res.status).toBe(500);
    expect(res.message).toBe('Upload failed');
    expect(res.message).not.toContain('secret detail');
  });
});
