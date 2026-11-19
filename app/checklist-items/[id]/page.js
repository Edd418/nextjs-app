import Link from "next/link";
import { notFound } from "next/navigation";
import api from "@/lib/api";

async function getChecklistItem(id) {
  try {
    const res = await api.get(`/checklist-items/${id}`);
    return res.data.data || res.data;
  } catch (error) {
    if (error.response?.status === 404) {
      notFound();
    }
    throw error;
  }
}

export default async function ChecklistItemDetail({ params }) {
  const { id } = await params;
  const item = await getChecklistItem(id);
  const createdAt = item.created?.human || item.created_at;

  return (
    <section className="section-stack py-6">
      <div className="space-y-3">
        <p className="eyebrow">Checklist Items</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Checklist item details
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Review the selected checklist item record.
        </p>
      </div>

      <div>
        <Link
          href="/checklist-items"
          className="button-secondary hover:border-slate-400 hover:bg-white"
        >
          &larr; Back to checklist items
        </Link>
      </div>

      <article className="surface-card rounded-[1rem] p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-950">
            {item.label}
          </h2>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              item.completed
                ? "bg-teal-50 text-teal-800"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {item.completed ? "Completed" : "Incomplete"}
          </span>
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Checklist Item ID
            </dt>
            <dd className="mt-2 font-mono text-sm text-slate-950">{item.id}</dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Status
            </dt>
            <dd className="mt-2 text-sm text-slate-950">
              {item.completed ? "Completed" : "Incomplete"}
            </dd>
          </div>

          {(item.task || item.task_id) && (
            <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
              <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Task
              </dt>
              <dd className="mt-2 text-sm text-slate-950">
                {item.task?.id ? (
                  <Link
                    href={`/tasks/${item.task.id}`}
                    className="font-medium text-teal-700 hover:underline"
                  >
                    {item.task.name || item.task.id}
                  </Link>
                ) : (
                  <span className="font-mono">{item.task_id}</span>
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
    const res = await api.get("/checklist-items");
    const items = res.data.data || res.data || [];
    return items
      .filter((item) => item?.id)
      .map((item) => ({ id: item.id.toString() }));
  } catch (error) {
    console.warn("Unable to pre-generate checklist item pages:", error.message);
    return [];
  }
}
