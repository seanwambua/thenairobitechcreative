import { z } from 'zod';
import { PostSchema, ProjectSchema, TestimonialSchema, iconNames } from './schemas';
import type { Comment, User, Feedback } from '@prisma/client';

export type NavLink = {
  href: string;
  label: string;
  hidden?: boolean;
};

export type SocialLink = {
  href: string;
  icon: string;
};

export type Service = {
  id: number;
  title: string;
  icon: IconName;
  description: string;
};

export type FooterLink = {
  title: string;
  links: {
    href: string;
    label: string;
  }[];
};

export type FAQ = {
  id: number;
  question: string;
  answer: string;
};

export type PricingPlan = {
  id: number;
  title: string;
  description: string;
  price: string;
  priceSuffix: string;
  features: string[];
};

export type ProcessStep = {
  icon: IconName;
  title: string;
  description: string;
};

export type Project = z.infer<typeof ProjectSchema>;
export type Testimonial = z.infer<typeof TestimonialSchema>;
export type Post = z.infer<typeof PostSchema>;
export type IconName = (typeof iconNames)[number];

// Add the new CommentWithUser type.
// Only non-sensitive user fields are ever selected/serialized.
export type CommentWithUser = Comment & { 
  user: Pick<User, 'id' | 'name' | 'image'>;
  isPinned?: boolean;
};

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

export type FeedbackWithUser = Feedback & { 
  user: User;
};
