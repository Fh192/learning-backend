-- CreateTable
CREATE TABLE "notes" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notes_pkey" PRIMARY KEY ("id")
);

ALTER TABLE notes
ADD CONSTRAINT notes_title_check CHECK (
    length(title) BETWEEN 1 AND 30
),
ADD CONSTRAINT notes_content_check CHECK (
    length(CONTENT) BETWEEN 1 AND 500
);