import { describe, expect, it } from 'vitest';

import { ALLOWED_IMAGE_HOSTS, isAllowedImageUrl } from '@/lib/image-url';

describe('isAllowedImageUrl', () => {
  it('accepts https image links on the allow-listed hosts', () => {
    expect(
      isAllowedImageUrl(
        'https://res.cloudinary.com/dm1bn7vkd/image/upload/v1/nairobi_techcreative/logo.png'
      )
    ).toBe(true);
    expect(isAllowedImageUrl('https://images.unsplash.com/photo-123?w=800')).toBe(true);
    expect(isAllowedImageUrl('https://placehold.co/600x400.png')).toBe(true);
    expect(isAllowedImageUrl('https://picsum.photos/seed/x/800/600')).toBe(true);
  });

  it('trims surrounding whitespace before checking', () => {
    expect(isAllowedImageUrl('  https://res.cloudinary.com/demo/image/upload/a.jpg ')).toBe(true);
  });

  it('rejects non-https schemes', () => {
    expect(isAllowedImageUrl('http://res.cloudinary.com/demo/image/upload/a.jpg')).toBe(false);
    expect(isAllowedImageUrl('javascript:alert(1)')).toBe(false);
    expect(isAllowedImageUrl('data:image/png;base64,AAAA')).toBe(false);
    expect(isAllowedImageUrl('file:///etc/passwd')).toBe(false);
    expect(isAllowedImageUrl('ftp://res.cloudinary.com/a.jpg')).toBe(false);
  });

  it('rejects hosts that are not allow-listed', () => {
    expect(isAllowedImageUrl('https://evil.example.com/a.jpg')).toBe(false);
    expect(isAllowedImageUrl('https://res.cloudinary.com.evil.com/a.jpg')).toBe(false);
    expect(isAllowedImageUrl('https://evil.res.cloudinary.com/a.jpg')).toBe(false);
  });

  it('rejects malformed values and credentials in the URL', () => {
    expect(isAllowedImageUrl('not a url')).toBe(false);
    expect(isAllowedImageUrl('')).toBe(false);
    expect(isAllowedImageUrl('https://user:pass@res.cloudinary.com/a.jpg')).toBe(false);
  });

  it('exposes the same hosts that next.config allows', () => {
    expect(ALLOWED_IMAGE_HOSTS).toContain('res.cloudinary.com');
    expect(ALLOWED_IMAGE_HOSTS).toContain('images.unsplash.com');
  });
});
