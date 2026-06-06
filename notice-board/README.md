# Notice Board

A small full-stack CRUD app for posting school / club / community notices.
Built with **Next.js (Pages Router)**, **Prisma**, **PostgreSQL** and
**Tailwind CSS**, designed to be deployed on **Vercel** with a free hosted
database.

## Live demo

> 🔗 **Deployed URL:** _add your Vercel URL here after deploying_

## Features

- Create, read, update and delete notices (full CRUD).
- Responsive card grid that works on phone and desktop.
- One form is used for both **Add Notice** and **Edit Notice**; when editing
  the form is pre-filled with the existing values.
- **Server-side validation** in every API route — required fields are checked
  and the publish date must be a valid date.
- Delete requires an inline **confirmation step** ("Yes, delete").
- **Urgent-first ordering done by the database** via Prisma `orderBy:
  [{ priority: 'desc' }, { publishDate: 'desc' }]` — Urgent notices appear
  above all Normal notices regardless of their date and show a red **Urgent**
  badge.
- Optional **image** per notice (PNG / JPEG / WEBP / GIF, up to 2 MB),
  stored as a base64 data URL so the app needs no external file storage.
- Persistent storage via Prisma — data survives page refreshes and redeploys.

## Notice fields

| Field         | Type                              | Required |
| ------------- | --------------------------------- | -------- |
| `title`       | short text (≤ 200 chars)          | ✅       |
| `body`        | longer text (≤ 5000 chars)        | ✅       |
| `category`    | `Exam` \| `Event` \| `General`    | ✅       |
| `priority`    | `Normal` \| `Urgent`              | ✅       |
| `publishDate` | date                              | ✅       |
| `image`       | optional data URL                 | ⬜       |

## Tech stack

- **Next.js 16** — Pages Router (`src/pages/`), not the App Router.
- **Prisma 7** with the new `prisma-client` generator and the
  [`@prisma/adapter-pg`](https://www.npmjs.com/package/@prisma/adapter-pg)
  driver adapter (works on Vercel's serverless runtime).
- **PostgreSQL** — any free hosted Postgres works
  (Neon / Supabase / Vercel Postgres).
- **Tailwind CSS 4** for styling.
- **TypeScript** throughout.

## Project structure

```
prisma/
  schema.prisma          # Notice model + Category/Priority enums
src/
  components/
    Layout.tsx           # Shared header + page chrome
    NoticeCard.tsx       # Card with Edit/Delete + delete confirmation
    NoticeForm.tsx       # Shared create + edit form, client-side preview
  lib/
    prisma.ts            # PrismaClient singleton + pg adapter
    validation.ts        # Server-side validator (single source of truth)
    types.ts             # NoticeDTO shape sent over the wire
  pages/
    index.tsx            # Notices list (responsive grid)
    new.tsx              # Create notice page
    edit/[id].tsx        # Edit notice page
    api/
      notices/
        index.ts         # GET (list) + POST (create)
        [id].ts          # GET (one) + PUT (update) + DELETE
```

## API

All routes are JSON. Validation runs on the server in every write request.

| Method   | Path                  | Response                          |
| -------- | --------------------- | --------------------------------- |
| `GET`    | `/api/notices`        | `200 { notices: NoticeDTO[] }`    |
| `POST`   | `/api/notices`        | `201 NoticeDTO` / `400` / `500`   |
| `GET`    | `/api/notices/:id`    | `200 NoticeDTO` / `404`           |
| `PUT`    | `/api/notices/:id`    | `200 NoticeDTO` / `400` / `404`   |
| `DELETE` | `/api/notices/:id`    | `204` / `404`                     |

Validation errors return:

```json
{ "error": "Invalid input.", "fields": { "title": "Title is required." } }
```

## Local development

### 1. Prerequisites

- Node.js 20+
- A free hosted PostgreSQL database (recommended: [Neon](https://neon.tech))

### 2. Install

```bash
npm install
```

### 3. Configure the database

Copy `.env.example` to `.env` and paste your connection string:

```env
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"
```

### 4. Push the schema + generate the client

```bash
npx prisma db push     # creates the Notice table + enums
npx prisma generate    # regenerates the Prisma Client
```

### 5. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploying to Vercel

1. Push this repository to GitHub.
2. Create a new project on [vercel.com](https://vercel.com) and import the
   repo. Vercel auto-detects Next.js.
3. In **Project Settings → Environment Variables**, add:
   - `DATABASE_URL` — the connection string from Neon / Supabase / etc.
4. Override the **Build Command** to make sure the Prisma client is generated
   in CI (or simply add a `postinstall` script — already optional here):

   ```
   prisma generate && next build
   ```

5. Deploy. Then visit your `.vercel.app` URL.

> A local SQLite file will **not** work on Vercel — its filesystem resets and
> data is lost. Use a hosted database from the list above.

## Implementation notes

- **Urgent ordering is done in the database.** The Prisma enum is declared as
  `enum Priority { Normal Urgent }`, so `orderBy: { priority: 'desc' }` puts
  `Urgent` first. Normal notices are then ordered by `publishDate desc`.
- **Validation lives on the server** (`src/lib/validation.ts`) and is called
  from every write API route. The client form does some convenience checks
  too, but the server is the source of truth and will reject bad input even
  if the client is bypassed (e.g. via curl).
- **Images** are stored inline as base64 data URLs in the `Notice.image`
  column. This keeps the project self-contained on Vercel without needing an
  external object store; the validator caps each image at ~2 MB.
- **Delete confirmation** is inline on each card — the Delete button reveals
  a "Yes, delete" confirm button before any DELETE request is made.
- **Prisma client singleton** (`src/lib/prisma.ts`) prevents new connections
  being created on every hot reload (dev) and on every serverless invocation
  (production).

## Security / data hygiene

- All user input is parsed and re-shaped through `validateNoticePayload`
  before being stored — only known fields are persisted.
- Prisma uses parameterised queries, so user content cannot be used for SQL
  injection.
- Notice bodies are rendered as **plain text** (`whitespace-pre-line`,
  not `dangerouslySetInnerHTML`), so HTML/script content in user input is
  inert and cannot be executed in other users' browsers.
- The image input only accepts a small set of MIME types and the validator
  refuses anything that is not a properly-formed `data:image/...;base64,…`
  URL.

## AI usage

This project was scaffolded and implemented with the help of GitHub Copilot
(Claude). Specifically, AI assistance was used to:

- Generate the initial Prisma schema with the `Category` and `Priority`
  enums and the composite `(priority, publishDate)` index.
- Draft the two API route handlers and the shared server-side validator
  (`src/lib/validation.ts`), then adjust them after spotting a Prisma 7
  driver-adapter requirement (`@prisma/adapter-pg`).
- Generate the Tailwind markup for the responsive list / form / card UI.
- Write this README.

All generated code was reviewed, edited and tested locally (`npm run build`
and manual CRUD smoke tests in the browser) before being committed.
