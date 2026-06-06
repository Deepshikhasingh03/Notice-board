import Link from "next/link";
import type { ReactNode } from "react";
import Head from "next/head";

interface LayoutProps {
  title?: string;
  children: ReactNode;
}

export default function Layout({ title, children }: LayoutProps) {
  const pageTitle = title ? `${title} · Notice Board` : "Notice Board";
  return (
    <>
      <Head>
        <title>{pageTitle}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
            <Link href="/" className="text-lg font-semibold tracking-tight sm:text-xl">
              📌 Notice Board
            </Link>
            <Link
              href="/new"
              className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
            >
              + New Notice
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
        <footer className="mx-auto max-w-5xl px-4 pb-8 pt-4 text-center text-xs text-slate-400 sm:px-6">
          Built with Next.js · Prisma · Tailwind
        </footer>
      </div>
    </>
  );
}
