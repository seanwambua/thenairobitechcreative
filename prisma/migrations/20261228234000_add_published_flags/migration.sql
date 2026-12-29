-- Adds a published flag so admins can publish and unpublish testimonials and
-- blog posts from the dashboard without deleting them. Defaults to true so
-- every existing row stays visible.
ALTER TABLE "Post" ADD COLUMN "published" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Testimonial" ADD COLUMN "published" BOOLEAN NOT NULL DEFAULT true;
