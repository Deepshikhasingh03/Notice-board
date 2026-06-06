// Shared types for the API responses — kept tiny on purpose.
export interface NoticeDTO {
  id: string;
  title: string;
  body: string;
  category: "Exam" | "Event" | "General";
  priority: "Normal" | "Urgent";
  publishDate: string; // ISO string
  image: string | null;
  createdAt: string;
  updatedAt: string;
}
