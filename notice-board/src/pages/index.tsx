import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Layout from "@/components/Layout";
import NoticeCard from "@/components/NoticeCard";
import type { NoticeDTO } from "@/lib/types";

type LoadState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; notices: NoticeDTO[] };

export default function Home() {
  const [state, setState] = useState<LoadState>({ kind: "loading" });

  const load = useCallback(async () => {
    setState({ kind: "loading" });
    try {
      const res = await fetch("/api/notices");
      if (!res.ok) throw new Error(`Request failed (${res.status}).`);
      const body = (await res.json()) as { notices: NoticeDTO[] };
      setState({ kind: "ready", notices: body.notices });
    } catch (err) {
      setState({
        kind: "error",
        message: err instanceof Error ? err.message : "Failed to load notices.",
      });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function handleDeleted(id: string) {
    setState((prev) =>
      prev.kind === "ready"
        ? { kind: "ready", notices: prev.notices.filter((n) => n.id !== id) }
        : prev
    );
  }

  return (
    <Layout title="All notices">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">All notices</h1>
          <p className="mt-1 text-sm text-slate-500">
            Urgent notices appear first. Click <span className="font-medium">New Notice</span>{" "}
            to add one.
          </p>
        </div>
      </div>

      {state.kind === "loading" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      )}

      {state.kind === "error" && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.message}{" "}
          <button onClick={load} className="ml-2 font-medium underline">
            Retry
          </button>
        </div>
      )}

      {state.kind === "ready" && state.notices.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-base font-medium text-slate-900">No notices yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Be the first to post — your audience is waiting.
          </p>
          <Link
            href="/new"
            className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            + Create your first notice
          </Link>
        </div>
      )}

      {state.kind === "ready" && state.notices.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {state.notices.map((notice) => (
            <NoticeCard key={notice.id} notice={notice} onDeleted={handleDeleted} />
          ))}
        </div>
      )}
    </Layout>
  );
}
