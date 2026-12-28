import { describe, expect, it } from 'vitest';

import {
  PostInputSchema,
  PostSchema,
  ProjectInputSchema,
  ProjectSchema,
  TestimonialInputSchema,
  TestimonialSchema,
  iconNames,
} from '@/lib/schemas';

const IMAGE_URL = 'https://res.cloudinary.com/demo/image/upload/sample.jpg';

function issuePaths(error: { issues: { path: (string | number)[] }[] }) {
  return error.issues.map((issue) => issue.path[0]);
}

function makeProjectInput(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Atlas Dashboard',
    description: 'Analytics for field teams that ship fast.',
    keyFeatures: ['Live charts', 'CSV export'],
    url: 'https://example.com/atlas',
    imageUrl: IMAGE_URL,
    imageHint: 'dashboard screenshot',
    gridSpan: 'col-span-1',
    icon: 'Rocket',
    ...overrides,
  };
}

function makePostInput(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Hello World',
    description: 'A short summary of the post.',
    content: 'This is the body copy and it comfortably exceeds twenty chars.',
    author: 'Jane Doe',
    imageUrl: IMAGE_URL,
    authorAvatarUrl: IMAGE_URL,
    ...overrides,
  };
}

describe('iconNames', () => {
  it('exposes unique icon identifiers', () => {
    expect(iconNames.length).toBeGreaterThan(0);
    expect(new Set(iconNames).size).toBe(iconNames.length);
  });
});

describe('ProjectInputSchema', () => {
  it('accepts a valid payload', () => {
    const result = ProjectInputSchema.safeParse(makeProjectInput());

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe('Atlas Dashboard');
      expect(result.data.keyFeatures).toEqual(['Live charts', 'CSV export']);
      expect(result.data.icon).toBe('Rocket');
    }
  });

  it('strips server-managed fields', () => {
    const result = ProjectInputSchema.safeParse({
      ...makeProjectInput(),
      id: 99,
      userId: 'user-1',
      createdAt: new Date(),
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(Object.keys(result.data)).not.toContain('id');
      expect(Object.keys(result.data)).not.toContain('userId');
      expect(Object.keys(result.data)).not.toContain('createdAt');
    }
  });

  it('accepts an empty or null project URL', () => {
    expect(
      ProjectInputSchema.safeParse(makeProjectInput({ url: '' })).success
    ).toBe(true);
    expect(
      ProjectInputSchema.safeParse(makeProjectInput({ url: null })).success
    ).toBe(true);
  });

  it('reports the custom title message for a short title', () => {
    const result = ProjectInputSchema.safeParse(
      makeProjectInput({ title: 'abc' })
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(issuePaths(result.error)).toContain('title');
      expect(result.error.issues[0].message).toBe(
        'Title must be at least 5 characters.'
      );
    }
  });

  it('requires at least one key feature', () => {
    const result = ProjectInputSchema.safeParse(
      makeProjectInput({ keyFeatures: [] })
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(
        'Please add at least one key feature.'
      );
    }
  });

  it('rejects fields that are not URLs and unknown icons', () => {
    const badUrl = ProjectInputSchema.safeParse(
      makeProjectInput({ url: 'not-a-url' })
    );
    const badImage = ProjectInputSchema.safeParse(
      makeProjectInput({ imageUrl: 'nope' })
    );
    const badIcon = ProjectInputSchema.safeParse(
      makeProjectInput({ icon: 'NotAnIcon' })
    );

    expect(badUrl.success).toBe(false);
    expect(badImage.success).toBe(false);
    expect(badIcon.success).toBe(false);
  });

  it('treats isFavorite as optional', () => {
    expect(ProjectInputSchema.safeParse(makeProjectInput()).success).toBe(true);
    expect(
      ProjectInputSchema.safeParse(makeProjectInput({ isFavorite: true }))
        .success
    ).toBe(true);
  });
});

describe('ProjectSchema', () => {
  const full = {
    ...makeProjectInput(),
    id: 1,
    isFavorite: false,
    createdAt: '2026-01-02T03:04:05.000Z',
    updatedAt: '2026-01-02T03:04:05.000Z',
    userId: null,
  };

  it('accepts a full record and coerces dates', () => {
    const result = ProjectSchema.safeParse(full);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.id).toBe(1);
      expect(result.data.createdAt).toBeInstanceOf(Date);
      expect(result.data.createdAt.getTime()).toBe(
        Date.parse('2026-01-02T03:04:05.000Z')
      );
      expect(result.data.userId).toBeNull();
    }
  });

  it('rejects a record missing the id', () => {
    const { id: _id, ...withoutId } = full;
    void _id;

    expect(ProjectSchema.safeParse(withoutId).success).toBe(false);
  });
});

describe('PostInputSchema', () => {
  it('accepts a valid payload with optional image fields omitted', () => {
    const result = PostInputSchema.safeParse({
      title: 'Hello World',
      description: 'A short summary of the post.',
      content: 'This is the body copy and it comfortably exceeds twenty chars.',
      author: 'Jane Doe',
    });

    expect(result.success).toBe(true);
  });

  it('enforces the minimum lengths', () => {
    const cases: [string, Record<string, unknown>][] = [
      ['title', { title: 'Hi' }],
      ['description', { description: 'too short' }],
      ['content', { content: 'too short to pass' }],
      ['author', { author: 'J' }],
    ];

    for (const [field, override] of cases) {
      const result = PostInputSchema.safeParse(makePostInput(override));

      expect(result.success, `${field} should be rejected`).toBe(false);
      if (!result.success) {
        expect(issuePaths(result.error)).toContain(field);
      }
    }
  });

  it('rejects an invalid optional image URL', () => {
    const result = PostInputSchema.safeParse(
      makePostInput({ imageUrl: 'not-a-url' })
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(issuePaths(result.error)).toContain('imageUrl');
    }
  });
});

describe('PostSchema', () => {
  const full = {
    ...makePostInput(),
    id: 7,
    slug: 'hello-world',
    imageHint: 'desk setup',
    authorAvatarHint: 'portrait',
    likes: 3,
    createdAt: '2026-01-02T03:04:05.000Z',
    updatedAt: '2026-01-02T03:04:05.000Z',
    userId: 'user-1',
  };

  it('accepts a full record and coerces dates', () => {
    const result = PostSchema.safeParse(full);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.slug).toBe('hello-world');
      expect(result.data.likes).toBe(3);
      expect(result.data.createdAt).toBeInstanceOf(Date);
      expect(result.data.userId).toBe('user-1');
    }
  });

  it('allows nullable userId and optional likes/comments', () => {
    const { likes: _likes, ...withoutLikes } = {
      ...full,
      userId: null,
    };
    void _likes;

    expect(PostSchema.safeParse(withoutLikes).success).toBe(true);
  });

  it('requires slug, imageHint and authorAvatarUrl', () => {
    const { slug: _slug, ...withoutSlug } = full;
    void _slug;
    const { imageHint: _imageHint, ...withoutHint } = full;
    void _imageHint;
    const { authorAvatarUrl: _avatar, ...withoutAvatar } = full;
    void _avatar;

    expect(PostSchema.safeParse(withoutSlug).success).toBe(false);
    expect(PostSchema.safeParse(withoutHint).success).toBe(false);
    expect(PostSchema.safeParse(withoutAvatar).success).toBe(false);
  });
});

describe('TestimonialInputSchema', () => {
  const valid = {
    quote: 'They shipped our platform ahead of schedule.',
    author: 'Ada Lovelace',
    title: 'CTO, Example Co',
    avatarUrl: IMAGE_URL,
    avatarHint: 'portrait headshot',
  };

  it('accepts a valid payload', () => {
    expect(TestimonialInputSchema.safeParse(valid).success).toBe(true);
  });

  it('enforces quote, author and title minimum lengths', () => {
    const shortQuote = TestimonialInputSchema.safeParse({
      ...valid,
      quote: 'too short',
    });
    const shortAuthor = TestimonialInputSchema.safeParse({
      ...valid,
      author: 'A',
    });
    const shortTitle = TestimonialInputSchema.safeParse({
      ...valid,
      title: 'CT',
    });
    const badAvatar = TestimonialInputSchema.safeParse({
      ...valid,
      avatarUrl: 'not-a-url',
    });

    expect(shortQuote.success).toBe(false);
    expect(shortAuthor.success).toBe(false);
    expect(shortTitle.success).toBe(false);
    expect(badAvatar.success).toBe(false);
  });
});

describe('TestimonialSchema', () => {
  it('accepts a full record and coerces dates', () => {
    const result = TestimonialSchema.safeParse({
      id: 12,
      quote: 'They shipped our platform ahead of schedule.',
      author: 'Ada Lovelace',
      title: 'CTO, Example Co',
      avatarUrl: IMAGE_URL,
      avatarHint: 'portrait headshot',
      createdAt: '2026-01-02T03:04:05.000Z',
      updatedAt: '2026-01-02T03:04:05.000Z',
      userId: null,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.updatedAt).toBeInstanceOf(Date);
      expect(result.data.userId).toBeNull();
    }
  });

  it('rejects a record without an id', () => {
    expect(
      TestimonialSchema.safeParse({
        quote: 'They shipped our platform ahead of schedule.',
        author: 'Ada Lovelace',
        title: 'CTO, Example Co',
        avatarUrl: IMAGE_URL,
        avatarHint: 'portrait headshot',
        createdAt: new Date(),
        updatedAt: new Date(),
        userId: null,
      }).success
    ).toBe(false);
  });
});
