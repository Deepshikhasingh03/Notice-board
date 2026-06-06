// Server-side validation + normalization for notice payloads.
// Used by the API routes so the rules cannot be bypassed by the browser.

export const CATEGORIES = ["Exam", "Event", "General"] as const;
export const PRIORITIES = ["Normal", "Urgent"] as const;

export type Category = (typeof CATEGORIES)[number];
export type Priority = (typeof PRIORITIES)[number];

export interface NoticeInput {
  title: string;
  body: string;
  category: Category;
  priority: Priority;
  publishDate: Date;
  image: string | null;
}

const MAX_TITLE = 200;
const MAX_BODY = 5000;
// Roughly 2 MB of base64 (data URL) — keeps the DB row size sane.
const MAX_IMAGE_LENGTH = 2_800_000;

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function validateNoticePayload(
  raw: unknown
): { ok: true; data: NoticeInput } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const body = (raw ?? {}) as Record<string, unknown>;

  const title = asString(body.title);
  if (!title) errors.title = "Title is required.";
  else if (title.length > MAX_TITLE)
    errors.title = `Title must be ${MAX_TITLE} characters or fewer.`;

  const noticeBody = asString(body.body);
  if (!noticeBody) errors.body = "Body is required.";
  else if (noticeBody.length > MAX_BODY)
    errors.body = `Body must be ${MAX_BODY} characters or fewer.`;

  const category = asString(body.category) as Category;
  if (!CATEGORIES.includes(category))
    errors.category = `Category must be one of ${CATEGORIES.join(", ")}.`;

  const priority = (asString(body.priority) || "Normal") as Priority;
  if (!PRIORITIES.includes(priority))
    errors.priority = `Priority must be one of ${PRIORITIES.join(", ")}.`;

  const rawDate = asString(body.publishDate);
  let publishDate = new Date(NaN);
  if (!rawDate) {
    errors.publishDate = "Publish date is required.";
  } else {
    publishDate = new Date(rawDate);
    if (Number.isNaN(publishDate.getTime()))
      errors.publishDate = "Publish date must be a valid date.";
  }

  let image: string | null = null;
  if (body.image !== undefined && body.image !== null && body.image !== "") {
    if (typeof body.image !== "string") {
      errors.image = "Image must be a string (data URL).";
    } else if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(body.image)) {
      errors.image = "Image must be a data URL (png, jpeg, webp or gif).";
    } else if (body.image.length > MAX_IMAGE_LENGTH) {
      errors.image = "Image is too large (max ~2 MB).";
    } else {
      image = body.image;
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: { title, body: noticeBody, category, priority, publishDate, image },
  };
}
