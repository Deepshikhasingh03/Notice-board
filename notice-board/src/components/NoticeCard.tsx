import Link from "next/link";
import { useState } from "react";
import type { NoticeDTO } from "@/lib/types";

interface Props {
  notice: NoticeDTO;
  onDeleted: (id: string) => void;
}

const categoryStyles: Record<NoticeDTO["category"], string> = {
  Exam: "bg-blue-100 text-blue-800 ring-blue-200",
  Event: "bg-purple-100 text-purple-800 ring-purple-200",
  General: "bg-slate-100 text-slate-700 ring-slate-200",
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function NoticeCard({ notice, onDeleted }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/notices/${notice.id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to delete notice.");
      }
      onDeleted(notice.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete notice.");
      setDeleting(false);
      setConfirming(false);
    }
  }

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      {notice.image && (
        <div className="relative aspect-video w-full bg-slate-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={notice.image}
            alt={notice.title}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          {notice.priority === "Urgent" && (
            <span className="inline-flex items-center rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-white shadow-sm">
              Urgent
            </span>
          )}
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${categoryStyles[notice.category]}`}
          >
            {notice.category}
          </span>
          <span className="ml-auto text-xs text-slate-500">
            {formatDate(notice.publishDate)}
          </span>
        </div>

        <h2 className="text-base font-semibold leading-snug text-slate-900 sm:text-lg">
          {notice.title}
        </h2>

        <p className="line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
          {notice.body}
        </p>

        {error && (
          <p role="alert" className="text-xs text-red-600">
            {error}
          </p>
        )}

        <div className="mt-auto flex items-center justify-end gap-2 pt-2">
          {!confirming ? (
            <>
              <Link
                href={`/edit/${notice.id}`}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit
              </Link>
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="rounded-md border border-red-300 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100"
              >
                Delete
              </button>
            </>
          ) : (
            <div className="flex w-full flex-col items-end gap-2 rounded-md bg-red-50 p-2 sm:flex-row sm:items-center">
              <span className="mr-auto text-xs font-medium text-red-800">
                Delete this notice? This cannot be undone.
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  disabled={deleting}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {deleting ? "Deleting…" : "Yes, delete"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
