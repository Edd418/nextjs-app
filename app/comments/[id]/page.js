import Link from "next/link";
import { notFound } from "next/navigation";
import api from "@/lib/api";

const normalizeType = (raw) => {
  if (typeof raw !== "string" || !raw) return "";
  return raw.split("\\").pop().toLowerCase();
};

async function getComment(id) {
  try {
    const res = await api.get(`/comments/${id}`);
    return res.data.data || res.data;
  } catch (error) {
    if (error.response?.status === 404) {
      notFound();
    }
    throw error;
  }
}

export default async function CommentDetail({ params }) {
  const { id } = await params;
  const comment = await getComment(id);
  const createdAt = comment.created?.human || comment.created_at;
  const targetType = normalizeType(
    comment.commentable_type ?? comment.commentable?.type,
  );
  const targetId = comment.commentable_id ?? comment.commentable?.id;
  const targetHref =
    targetId && targetType === "task"
      ? `/tasks/${targetId}`
      : targetId && targetType === "project"
        ? `/projects/${targetId}`
        : null;
  const authorName =
    comment.user?.name || comment.author?.name || comment.created_by?.name;

  return (
    <section className="section-stack py-6">
      <div className="space-y-3">
        <p className="eyebrow">Comments</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Comment details
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Review the selected comment record.
        </p>
      </div>

      <div>
        <Link
          href="/comments"
          className="button-secondary hover:border-slate-400 hover:bg-white"
        >
          &larr; Back to comments
        </Link>
      </div>

      <article className="surface-card rounded-[1rem] p-6 md:p-8">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Content
          </p>
          <p className="whitespace-pre-wrap text-base leading-7 text-slate-950">
            {comment.content}
          </p>
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Comment ID
            </dt>
            <dd className="mt-2 font-mono text-sm text-slate-950">
              {comment.id}
            </dd>
          </div>

          {targetType && (
            <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
              <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Target Type
              </dt>
              <dd className="mt-2 text-sm capitalize text-slate-950">
                {targetType}
              </dd>
            </div>
          )}

          {targetId && (
            <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
              <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Linked Record
              </dt>
              <dd className="mt-2 text-sm text-slate-950">
                {targetHref ? (
                  <Link
                    href={targetHref}
                    className="font-medium text-teal-700 hover:underline"
                  >
                    {comment.commentable?.name ||
                      comment.commentable?.title ||
                      targetId}
                  </Link>
                ) : (
                  <span className="font-mono">{targetId}</span>
                )}
              </dd>
            </div>
          )}

          {authorName && (
            <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
              <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Author
              </dt>
              <dd className="mt-2 text-sm text-slate-950">{authorName}</dd>
            </div>
          )}

          {createdAt && (
            <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
              <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Created
              </dt>
              <dd className="mt-2 text-sm text-slate-950">{createdAt}</dd>
            </div>
          )}
        </dl>
      </article>
    </section>
  );
}

export async function generateStaticParams() {
  if (!process.env.NEXT_PUBLIC_API_URL || !process.env.NEXT_PUBLIC_API_TOKEN) {
    return [];
  }
  try {
    const res = await api.get("/comments");
    const items = res.data.data || res.data || [];
    return items
      .filter((item) => item?.id)
      .map((item) => ({ id: item.id.toString() }));
  } catch (error) {
    console.warn("Unable to pre-generate comment pages:", error.message);
    return [];
  }
}
