import Link from "next/link";
import { notFound } from "next/navigation";
import api from "@/lib/api";

async function getTag(id) {
  try {
    const res = await api.get(`/tags/${id}`);
    return res.data.data || res.data;
  } catch (error) {
    if (error.response?.status === 404) {
      notFound();
    }
    throw error;
  }
}

export default async function TagDetail({ params }) {
  const { id } = await params;
  const tag = await getTag(id);
  const createdAt = tag.created?.human || tag.created_at;

  return (
    <section className="section-stack py-6">
      <div className="space-y-3">
        <p className="eyebrow">Tags</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Tag details
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Review the selected tag record.
        </p>
      </div>

      <div>
        <Link
          href="/tags"
          className="button-secondary hover:border-slate-400 hover:bg-white"
        >
          &larr; Back to tags
        </Link>
      </div>

      <article className="surface-card rounded-[1rem] p-6 md:p-8">
        <div className="flex items-center gap-3">
          {tag.color && (
            <span
              className="h-5 w-5 shrink-0 rounded-full border border-slate-300"
              style={{ backgroundColor: tag.color }}
            />
          )}
          <h2 className="text-3xl font-semibold tracking-tight text-slate-950">
            {tag.name}
          </h2>
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Tag ID
            </dt>
            <dd className="mt-2 font-mono text-sm text-slate-950">{tag.id}</dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Color
            </dt>
            <dd className="mt-2 flex items-center gap-2 font-mono text-sm text-slate-950">
              {tag.color && (
                <span
                  className="h-3.5 w-3.5 rounded-full border border-slate-300"
                  style={{ backgroundColor: tag.color }}
                />
              )}
              <span>{tag.color || "—"}</span>
            </dd>
          </div>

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
    const res = await api.get("/tags");
    const items = res.data.data || res.data || [];
    return items
      .filter((item) => item?.id)
      .map((item) => ({ id: item.id.toString() }));
  } catch (error) {
    console.warn("Unable to pre-generate tag pages:", error.message);
    return [];
  }
}
