import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import Layout from "@/components/Layout";
import NoticeForm from "@/components/NoticeForm";
import type { NoticeDTO } from "@/lib/types";

type LoadState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; notice: NoticeDTO };

export default function EditNoticePage() {
  const router = useRouter();
  const { id } = router.query;
  const [state, setState] = useState<LoadState>({ kind: "loading" });

  useEffect(() => {
    if (!router.isReady) return;
    if (typeof id !== "string") {
      setState({ kind: "error", message: "Invalid notice id." });
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/notices/${id}`);
        if (res.status === 404) throw new Error("Notice not found.");
        if (!res.ok) throw new Error(`Request failed (${res.status}).`);
        const notice = (await res.json()) as NoticeDTO;
        if (!cancelled) setState({ kind: "ready", notice });
      } catch (err) {
        if (!cancelled)
          setState({
            kind: "error",
            message: err instanceof Error ? err.message : "Failed to load notice.",
          });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router.isReady, id]);

  return (
    <Layout title="Edit notice">
      <div className="mb-5">
        <Link href="/" className="text-sm text-slate-500 hover:text-slate-700">
          ← Back to all notices
        </Link>
        <h1 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">Edit notice</h1>
      </div>

      {state.kind === "loading" && (
        <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
      )}

      {state.kind === "error" && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.message}
        </div>
      )}

      {state.kind === "ready" && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <NoticeForm mode="edit" initial={state.notice} />
        </div>
      )}
    </Layout>
  );
}
