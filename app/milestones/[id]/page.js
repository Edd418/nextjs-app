import Link from "next/link";
import { notFound } from "next/navigation";
import api from "@/lib/api";

async function getMilestone(id) {
  try {
    const res = await api.get(`/milestones/${id}`);
    return res.data.data || res.data;
  } catch (error) {
    if (error.response?.status === 404) {
      notFound();
    }
    throw error;
  }
}

export default async function MilestoneDetail({ params }) {
  const { id } = await params;
  const milestone = await getMilestone(id);
  const createdAt = milestone.created?.human || milestone.created_at;

  return (
    <section className="section-stack py-6">
      <div className="space-y-3">
        <p className="eyebrow">Milestones</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Milestone details
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Review the selected milestone record.
        </p>
      </div>

      <div>
        <Link
          href="/milestones"
          className="button-secondary hover:border-slate-400 hover:bg-white"
        >
          &larr; Back to milestones
        </Link>
      </div>

      <article className="surface-card rounded-[1rem] p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-950">
            {milestone.title}
          </h2>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              milestone.completed_at
                ? "bg-teal-50 text-teal-800"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {milestone.completed_at ? "Completed" : "Open"}
          </span>
        </div>

        <p className="mt-3 text-sm leading-7 text-slate-600">
          {milestone.description || "No description"}
        </p>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Milestone ID
            </dt>
            <dd className="mt-2 font-mono text-sm text-slate-950">
              {milestone.id}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Due Date
            </dt>
            <dd className="mt-2 text-sm text-slate-950">
              {milestone.due_date
                ? String(milestone.due_date).slice(0, 10)
                : "No due date"}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Completed At
            </dt>
            <dd className="mt-2 text-sm text-slate-950">
              {milestone.completed_at || "Not completed yet"}
            </dd>
          </div>

          {(milestone.project || milestone.project_id) && (
            <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
              <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Project
              </dt>
              <dd className="mt-2 text-sm text-slate-950">
                {milestone.project?.id ? (
                  <Link
                    href={`/projects/${milestone.project.id}`}
                    className="font-medium text-teal-700 hover:underline"
                  >
                    {milestone.project.name || milestone.project.id}
                  </Link>
                ) : (
                  <span className="font-mono">{milestone.project_id}</span>
                )}
              </dd>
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
    const res = await api.get("/milestones");
    const items = res.data.data || res.data || [];
    return items
      .filter((item) => item?.id)
      .map((item) => ({ id: item.id.toString() }));
  } catch (error) {
    console.warn("Unable to pre-generate milestone pages:", error.message);
    return [];
  }
}
