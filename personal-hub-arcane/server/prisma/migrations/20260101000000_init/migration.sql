-- Initial schema for My Personal Digital Hub.
--
-- Matches prisma/schema.prisma exactly: table and column names use the @@map
-- values, so Prisma Client queries resolve without change.
--
-- Every statement is idempotent on purpose. A database created by an earlier
-- `prisma db push` is adopted instead of failing with "relation already exists",
-- and a re-run of `prisma migrate deploy` on an already-migrated database is a
-- no-op. Nothing here drops or truncates data.

CREATE TABLE IF NOT EXISTS "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "full_name" TEXT,
    "role" TEXT NOT NULL DEFAULT 'user',
    "password_hash" TEXT,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "verify_token" TEXT,
    "reset_token" TEXT,
    "reset_expires" TIMESTAMP(3),
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_key" ON "users"("email");

CREATE TABLE IF NOT EXISTS "profiles" (
    "id" TEXT NOT NULL,
    "full_name" TEXT,
    "professional_title" TEXT,
    "short_bio" TEXT,
    "about_me" TEXT,
    "professional_summary" TEXT,
    "personal_introduction" TEXT,
    "resume_headline" TEXT,
    "birthdate" TEXT,
    "address" TEXT,
    "contact_number" TEXT,
    "email" TEXT,
    "website" TEXT,
    "profile_photo" TEXT,
    "cover_photo" TEXT,
    "social_links" JSONB,
    "show_birthdate" BOOLEAN NOT NULL DEFAULT false,
    "show_address" BOOLEAN NOT NULL DEFAULT false,
    "show_contact_number" BOOLEAN NOT NULL DEFAULT false,
    "show_email" BOOLEAN NOT NULL DEFAULT true,
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "work_experiences" (
    "id" TEXT NOT NULL,
    "role" TEXT,
    "company" TEXT,
    "location" TEXT,
    "start_date" TEXT,
    "end_date" TEXT,
    "current" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "sort_order" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "work_experiences_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "education" (
    "id" TEXT NOT NULL,
    "degree" TEXT,
    "school" TEXT,
    "location" TEXT,
    "start_date" TEXT,
    "end_date" TEXT,
    "description" TEXT,
    "sort_order" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "education_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "resume_entries" (
    "id" TEXT NOT NULL,
    "type" TEXT,
    "title" TEXT,
    "organization" TEXT,
    "date" TEXT,
    "end_date" TEXT,
    "description" TEXT,
    "contact" TEXT,
    "url" TEXT,
    "sort_order" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "resume_entries_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "skills" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "category" TEXT,
    "level" DOUBLE PRECISION,
    "proficiency" TEXT,
    "description" TEXT,
    "years" DOUBLE PRECISION,
    "related_projects" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "sort_order" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "skills_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "hobbies" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "description" TEXT,
    "category" TEXT,
    "image" TEXT,
    "icon" TEXT,
    "notes" TEXT,
    "date_added" TEXT,
    "sort_order" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "hobbies_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "projects" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "description" TEXT,
    "image" TEXT,
    "screenshots" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "technologies" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "category" TEXT,
    "start_date" TEXT,
    "end_date" TEXT,
    "github_url" TEXT,
    "demo_url" TEXT,
    "status" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "articles" (
    "id" TEXT NOT NULL,
    "title" TEXT,
    "slug" TEXT,
    "excerpt" TEXT,
    "content" TEXT,
    "featured_image" TEXT,
    "category" TEXT,
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "author" TEXT,
    "published_date" TEXT,
    "status" TEXT,
    "seo_title" TEXT,
    "seo_description" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "articles_slug_key" ON "articles"("slug");

CREATE TABLE IF NOT EXISTS "achievements" (
    "id" TEXT NOT NULL,
    "title" TEXT,
    "description" TEXT,
    "category" TEXT,
    "date" TEXT,
    "issuer" TEXT,
    "file_url" TEXT,
    "file_name" TEXT,
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "achievements_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "documents" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "description" TEXT,
    "folder" TEXT,
    "category" TEXT,
    "file_uri" TEXT,
    "file_name" TEXT,
    "file_type" TEXT,
    "file_size" DOUBLE PRECISION,
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "media" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "url" TEXT,
    "kind" TEXT,
    "folder" TEXT,
    "file_name" TEXT,
    "file_size" DOUBLE PRECISION,
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "resume_versions" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "template" TEXT,
    "section_order" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "enabled_sections" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "notes" TEXT,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "resume_versions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "site_settings" (
    "id" TEXT NOT NULL,
    "site_name" TEXT,
    "tagline" TEXT,
    "meta_description" TEXT,
    "footer_note" TEXT,
    "trending_topics" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "show_resume" BOOLEAN NOT NULL DEFAULT true,
    "show_skills" BOOLEAN NOT NULL DEFAULT true,
    "show_projects" BOOLEAN NOT NULL DEFAULT true,
    "show_hobbies" BOOLEAN NOT NULL DEFAULT true,
    "show_blog" BOOLEAN NOT NULL DEFAULT true,
    "show_achievements" BOOLEAN NOT NULL DEFAULT true,
    "show_contact" BOOLEAN NOT NULL DEFAULT true,
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "contact_messages" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "subject" TEXT,
    "message" TEXT,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "created_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,
    CONSTRAINT "contact_messages_pkey" PRIMARY KEY ("id")
);