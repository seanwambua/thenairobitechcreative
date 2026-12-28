import { z } from 'zod';

/** Icon names a project may use; drives the IconName union. */
export const iconNames = [
  'Boxes',
  'BookOpen',
  'PenTool',
  'LineChart',
  'Globe',
  'Server',
  'ScanSearch',
  'LayoutTemplate',
  'Rocket',
  'Scaling',
  'Briefcase',
  'Computer',
  'Wrench',
  'ServerCog',
  'Star',
  'ShieldCheck',
] as const;
/** Union of the allowed project icon names. */
export type IconName = (typeof iconNames)[number];

/**
 * Schema for project input: `keyFeatures` is an array for the form even though
 * it is stored as a CSV string in the database.
 */
export const ProjectSchema = z.object({
  id: z.number(),
  title: z.string().min(5, 'Title must be at least 5 characters.'),
  description: z
    .string()
    .min(10, 'Description must be at least 10 characters.'),
  keyFeatures: z
    .array(z.string())
    .min(1, 'Please add at least one key feature.'),
  url: z.string().url().or(z.literal('')).nullable(),
  imageUrl: z.string().url(),
  imageHint: z.string(),
  gridSpan: z.string(),
  icon: z.enum(iconNames),
  isFavorite: z.boolean().optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  userId: z.string().nullable(),
});

/**
 * Create/update payload for projects: server-managed fields (id, timestamps,
 * userId) are omitted from ProjectSchema.
 */
export const ProjectInputSchema = ProjectSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  userId: true,
});
/** Inferred type of a project create/update payload. */
export type ProjectInputSchemaType = z.infer<typeof ProjectInputSchema>;

/** Schema for a stored testimonial row, including its owner and timestamps. */
export const TestimonialSchema = z.object({
  id: z.number(),
  quote: z.string().min(10, 'Quote must be at least 10 characters.'),
  author: z.string().min(2, 'Author name must be at least 2 characters.'),
  title: z.string().min(3, 'Author title must be at least 3 characters.'),
  avatarUrl: z.string().url(),
  avatarHint: z.string(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  userId: z.string().nullable(),
});

/** Create/update payload for testimonials with server-managed fields omitted. */
export const TestimonialInputSchema = TestimonialSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  userId: true,
});
/** Inferred type of a testimonial create/update payload. */
export type TestimonialInputSchemaType = z.infer<typeof TestimonialInputSchema>;

/** Schema for validating post form input (no id, slug or timestamps yet). */
export const PostInputSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters.'),
  description: z
    .string()
    .min(10, 'Description must be at least 10 characters.'),
  content: z.string().min(20, 'Content must be at least 20 characters.'),
  author: z.string().min(2, 'Author name must be at least 2 characters.'),
  imageUrl: z.string().url().optional(),
  authorAvatarUrl: z.string().url().optional(),
});

/** Schema for validating the full Post object, often after retrieval from the DB. */
export const PostSchema = PostInputSchema.extend({
  id: z.number(),
  slug: z.string(),
  imageUrl: z.string().url(),
  imageHint: z.string(),
  authorAvatarUrl: z.string().url(),
  authorAvatarHint: z.string(),
  likes: z.number().optional(),
  comments: z.string().optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  userId: z.string().nullable(),
});

/** Inferred type of a full post record. */
export type PostSchemaType = z.infer<typeof PostSchema>;
