import { z } from 'zod';
import { PostSchema, ProjectSchema, TestimonialSchema, iconNames } from './schemas';
import type { Comment, User, Feedback } from '@prisma/client';

/** Navigation bar entry; `hidden` keeps it out of the rendered menu. */
export type NavLink = {
  href: string;
  label: string;
  hidden?: boolean;
};

/** Social profile link paired with an icon key. */
export type SocialLink = {
  href: string;
  icon: string;
};

/** Service offering card shown on the services page. */
export type Service = {
  id: number;
  title: string;
  icon: IconName;
  description: string;
};

/** Footer column: a heading plus the links beneath it. */
export type FooterLink = {
  title: string;
  links: {
    href: string;
    label: string;
  }[];
};

/** Frequently asked question entry. */
export type FAQ = {
  id: number;
  question: string;
  answer: string;
};

/** Pricing tier with its price suffix and feature list. */
export type PricingPlan = {
  id: number;
  title: string;
  description: string;
  price: string;
  priceSuffix: string;
  features: string[];
};

/** One step in the "how we work" process. */
export type ProcessStep = {
  icon: IconName;
  title: string;
  description: string;
};

/** Project record as rendered by the app (schema-inferred). */
export type Project = z.infer<typeof ProjectSchema>;
/** Testimonial record as rendered by the app (schema-inferred). */
export type Testimonial = z.infer<typeof TestimonialSchema>;
/** Post record as rendered by the app (schema-inferred). */
export type Post = z.infer<typeof PostSchema>;
/** Union of the allowed project icon names. */
export type IconName = (typeof iconNames)[number];

/**
 * Comment joined with its author's user fields; only the non-sensitive user
 * fields are ever selected or serialized.
 */
export type CommentWithUser = Comment & { 
  user: Pick<User, 'id' | 'name' | 'image'>;
  isPinned?: boolean;
};

/** Blog list card data: post metadata without body text or counts. */
export type PostSummary = {
  id: number;
  slug: string;
  title: string;
  description: string;
  imageUrl: string;
  imageHint?: string;
  author: string;
  authorAvatarHint?: string;
  authorAvatarUrl: string;
  createdAt: Date;
}

/** Feedback row joined with its full user relation (admin views only). */
export type FeedbackWithUser = Feedback & { 
  user: User;
};
