import { describe, expect, it } from 'vitest';

import { cloudinaryLibraryName } from '@/lib/image-url';

describe('cloudinaryLibraryName', () => {
  it('derives a readable name from the public id filename', () => {
    expect(cloudinaryLibraryName('NTC/hero_image.png')).toBe('hero image');
    expect(cloudinaryLibraryName('NTC/team-photo-v2.jpg')).toBe('team-photo-v2');
  });

  it('handles nested folders and missing extensions', () => {
    expect(cloudinaryLibraryName('NTC/2026/brand/mark')).toBe('mark');
    expect(cloudinaryLibraryName('NTC/logo_final.webp')).toBe('logo final');
  });

  it('falls back when nothing usable is left', () => {
    expect(cloudinaryLibraryName('')).toBe('Untitled asset');
    expect(cloudinaryLibraryName('NTC/.png')).toBe('Untitled asset');
  });
});
