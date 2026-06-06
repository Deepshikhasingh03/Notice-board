import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { validateNoticePayload } from "@/lib/validation";
import type { NoticeDTO } from "@/lib/types";

// Allow ~2 MB base64 images in PUT payloads.
export const config = {
  api: { bodyParser: { sizeLimit: "5mb" } },
};

type Response = NoticeDTO | { error: string; fields?: Record<string, string> } | { ok: true };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<Response>
) {
  const { id } = req.query;
  if (typeof id !== "string" || !id) {
    return res.status(400).json({ error: "Missing notice id." });
  }

  try {
    if (req.method === "GET") {
      const notice = await prisma.notice.findUnique({ where: { id } });
      if (!notice) return res.status(404).json({ error: "Notice not found." });
      return res.status(200).json(serialize(notice));
    }

    if (req.method === "PUT") {
      const parsed = validateNoticePayload(req.body);
      if (!parsed.ok)
        return res.status(400).json({ error: "Invalid input.", fields: parsed.errors });

      try {
        const updated = await prisma.notice.update({
          where: { id },
          data: parsed.data,
        });
        return res.status(200).json(serialize(updated));
      } catch {
        return res.status(404).json({ error: "Notice not found." });
      }
    }

    if (req.method === "DELETE") {
      try {
        await prisma.notice.delete({ where: { id } });
        return res.status(204).end();
      } catch {
        return res.status(404).json({ error: "Notice not found." });
      }
    }

    res.setHeader("Allow", "GET, PUT, DELETE");
    return res.status(405).json({ error: `Method ${req.method} not allowed.` });
  } catch (err) {
    console.error("/api/notices/[id] error:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
}

function serialize(n: {
  id: string;
  title: string;
  body: string;
  category: "Exam" | "Event" | "General";
  priority: "Normal" | "Urgent";
  publishDate: Date;
  image: string | null;
  createdAt: Date;
  updatedAt: Date;
}): NoticeDTO {
  return {
    id: n.id,
    title: n.title,
    body: n.body,
    category: n.category,
    priority: n.priority,
    publishDate: n.publishDate.toISOString(),
    image: n.image,
    createdAt: n.createdAt.toISOString(),
    updatedAt: n.updatedAt.toISOString(),
  };
}
