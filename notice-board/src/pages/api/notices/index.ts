import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { validateNoticePayload } from "@/lib/validation";
import type { NoticeDTO } from "@/lib/types";

// Allow ~2 MB base64 images in POST payloads.
export const config = {
  api: { bodyParser: { sizeLimit: "5mb" } },
};

type ListResponse = { notices: NoticeDTO[] } | { error: string };
type CreateResponse = NoticeDTO | { error: string; fields?: Record<string, string> };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ListResponse | CreateResponse>
) {
  try {
    if (req.method === "GET") {
      // Urgent-first ordering is enforced in the database, not in JS.
      // Priority enum is declared as `Normal, Urgent` so `desc` puts Urgent first.
      const notices = await prisma.notice.findMany({
        orderBy: [{ priority: "desc" }, { publishDate: "desc" }],
      });
      return res.status(200).json({ notices: notices.map(serialize) });
    }

    if (req.method === "POST") {
      const parsed = validateNoticePayload(req.body);
      if (!parsed.ok)
        return res.status(400).json({ error: "Invalid input.", fields: parsed.errors });

      const created = await prisma.notice.create({ data: parsed.data });
      return res.status(201).json(serialize(created));
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: `Method ${req.method} not allowed.` });
  } catch (err) {
    console.error("/api/notices error:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
}

// Convert Date fields to ISO strings for JSON safety.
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
