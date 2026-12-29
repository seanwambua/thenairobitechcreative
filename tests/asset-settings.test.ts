import { describe, expect, it } from 'vitest';

import { SYNCED_ASSET_SETTING_KEYS, syncedSettingKeyForAsset } from '@/lib/asset-settings';

describe('syncedSettingKeyForAsset', () => {
  it('maps asset names that back site settings to their setting key', () => {
    expect(syncedSettingKeyForAsset('logo')).toBe('logo');
    expect(syncedSettingKeyForAsset('heroImage')).toBe('heroImage');
    expect(syncedSettingKeyForAsset('founderImage')).toBe('founderImage');
  });

  it('matches case-insensitively and trims', () => {
    expect(syncedSettingKeyForAsset('  Logo ')).toBe('logo');
    expect(syncedSettingKeyForAsset('FOUNDERIMAGE')).toBe('founderImage');
  });

  it('returns null for ordinary library assets', () => {
    expect(syncedSettingKeyForAsset('blogCover')).toBeNull();
    expect(syncedSettingKeyForAsset('Westlands skyline')).toBeNull();
    expect(syncedSettingKeyForAsset('')).toBeNull();
  });

  it('covers the logo, hero and founder settings', () => {
    expect(SYNCED_ASSET_SETTING_KEYS).toEqual([
      'logo',
      'heroImage',
      'founderImage',
      'aboutSkylineImage',
      'aboutWhyImage',
      'servicesHeaderImage',
      'servicesSectionImage',
    ]);
  });

  it('maps the about page images to their settings', () => {
    expect(syncedSettingKeyForAsset('aboutSkylineImage')).toBe('aboutSkylineImage');
    expect(syncedSettingKeyForAsset('aboutWhyImage')).toBe('aboutWhyImage');
    expect(syncedSettingKeyForAsset('servicesHeaderImage')).toBe('servicesHeaderImage');
    expect(syncedSettingKeyForAsset('servicesSectionImage')).toBe('servicesSectionImage');
  });
});
