import { useRouter } from "next/router";
import { useState, type ChangeEvent, type FormEvent } from "react";
import type { NoticeDTO } from "@/lib/types";
import { CATEGORIES, PRIORITIES } from "@/lib/validation";

interface Props {
  mode: "create" | "edit";
  initial?: NoticeDTO;
}

interface FormState {
  title: string;
  body: string;
  category: (typeof CATEGORIES)[number];
  priority: (typeof PRIORITIES)[number];
  publishDate: string; // yyyy-mm-dd for <input type="date">
  image: string | null;
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

function toDateInputValue(iso?: string): string {
  if (!iso) return new Date().toISOString().slice(0, 10);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  // yyyy-mm-dd in local time
  const tz = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export default function NoticeForm({ mode, initial }: Props) {
  const router = useRouter();

  const [form, setForm] = useState<FormState>({
    title: initial?.title ?? "",
    body: initial?.body ?? "",
    category: initial?.category ?? "General",
    priority: initial?.priority ?? "Normal",
    publishDate: toDateInputValue(initial?.publishDate),
    image: initial?.image ?? null,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((prev) => ({ ...prev, image: "Image must be 2 MB or smaller." }));
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      set("image", dataUrl);
      setErrors((prev) => {
        const { image: _image, ...rest } = prev;
        void _image;
        return rest;
      });
    } catch {
      setErrors((prev) => ({ ...prev, image: "Could not read the selected file." }));
    }
  }

  function clientValidate(): Record<string, string> {
    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs.title = "Title is required.";
    if (!form.body.trim()) errs.body = "Body is required.";
    if (!form.publishDate) errs.publishDate = "Publish date is required.";
    else if (Number.isNaN(new Date(form.publishDate).getTime()))
      errs.publishDate = "Publish date must be a valid date.";
    return errs;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError(null);

    const localErrors = clientValidate();
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);

    const payload = {
      title: form.title.trim(),
      body: form.body.trim(),
      category: form.category,
      priority: form.priority,
      // Send as ISO so the server gets an unambiguous timestamp.
      publishDate: new Date(form.publishDate).toISOString(),
      image: form.image,
    };

    const url = mode === "create" ? "/api/notices" : `/api/notices/${initial!.id}`;
    const method = mode === "create" ? "POST" : "PUT";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
          fields?: Record<string, string>;
        };
        if (body.fields) setErrors(body.fields);
        setServerError(body.error || `Request failed with status ${res.status}.`);
        setSubmitting(false);
        return;
      }

      router.push("/");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Network error.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <Field label="Title" htmlFor="title" error={errors.title} required>
        <input
          id="title"
          type="text"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          maxLength={200}
          className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          placeholder="e.g. Mid-term Exam Schedule"
        />
      </Field>

      <Field label="Body" htmlFor="body" error={errors.body} required>
        <textarea
          id="body"
          value={form.body}
          onChange={(e) => set("body", e.target.value)}
          rows={6}
          maxLength={5000}
          className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          placeholder="Details students should know…"
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Category" htmlFor="category" error={errors.category} required>
          <select
            id="category"
            value={form.category}
            onChange={(e) => set("category", e.target.value as FormState["category"])}
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Priority" htmlFor="priority" error={errors.priority} required>
          <select
            id="priority"
            value={form.priority}
            onChange={(e) => set("priority", e.target.value as FormState["priority"])}
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field
        label="Publish date"
        htmlFor="publishDate"
        error={errors.publishDate}
        required
      >
        <input
          id="publishDate"
          type="date"
          value={form.publishDate}
          onChange={(e) => set("publishDate", e.target.value)}
          className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
        />
      </Field>

      <Field
        label="Image (optional)"
        htmlFor="image"
        error={errors.image}
        hint="PNG, JPEG, WEBP or GIF, up to 2 MB."
      >
        <input
          id="image"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleImageChange}
          className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white hover:file:bg-slate-700"
        />
        {form.image && (
          <div className="mt-3 flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={form.image}
              alt="Preview"
              className="h-24 w-24 rounded-md object-cover ring-1 ring-slate-200"
            />
            <button
              type="button"
              onClick={() => set("image", null)}
              className="text-xs font-medium text-red-700 hover:text-red-900"
            >
              Remove image
            </button>
          </div>
        )}
      </Field>

      {serverError && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {serverError}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => router.push("/")}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-700 disabled:opacity-60"
        >
          {submitting
            ? mode === "create"
              ? "Creating…"
              : "Saving…"
            : mode === "create"
              ? "Create notice"
              : "Save changes"}
        </button>
      </div>
    </form>
  );
}

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}

function Field({ label, htmlFor, error, required, hint, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-slate-800">
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
