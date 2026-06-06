import Link from "next/link";
import Layout from "@/components/Layout";
import NoticeForm from "@/components/NoticeForm";

export default function NewNoticePage() {
  return (
    <Layout title="New notice">
      <div className="mb-5">
        <Link href="/" className="text-sm text-slate-500 hover:text-slate-700">
          ← Back to all notices
        </Link>
        <h1 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
          Create a new notice
        </h1>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <NoticeForm mode="create" />
      </div>
    </Layout>
  );
}
