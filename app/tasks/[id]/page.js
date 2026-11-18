import Link from "next/link";
import { notFound } from "next/navigation";
import api from "@/lib/api";

async function getTask(id) {
  try {
    const res = await api.get(`/tasks/${id}`);
    return res.data.data || res.data;
  } catch (error) {
    if (error.response?.status === 404) {
      notFound();
    }
    throw error;
  }
}

export default async function TaskDetail({ params }) {
  const { id } = await params;
  const task = await getTask(id);
  const createdAt = task.created?.human || task.created_at;

  return (
    <section className="section-stack py-6">
      <div className="space-y-3">
        <p className="eyebrow">Tasks</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Task details
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Review the selected task record.
        </p>
      </div>

      <div>
        <Link
          href="/tasks"
          className="button-secondary hover:border-slate-400 hover:bg-white"
        >
          &larr; Back to tasks
        </Link>
      </div>

      <article className="surface-card rounded-[1rem] p-6 md:p-8">
        <div className="space-y-3">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-950">
            {task.name}
          </h2>
          <p className="text-sm leading-7 text-slate-600">
            {task.description || "No description"}
          </p>
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Task ID
            </dt>
            <dd className="mt-2 font-mono text-sm text-slate-950">{task.id}</dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Status
            </dt>
            <dd className="mt-2 text-sm capitalize text-slate-950">
              {task.status?.replaceAll("_", " ") || "—"}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Due Date
            </dt>
            <dd className="mt-2 text-sm text-slate-950">
              {task.due_date || "No due date"}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Assigned To
            </dt>
            <dd className="mt-2 text-sm text-slate-950">
              {task.assigned_to?.name || task.assigned_to || "Unassigned"}
            </dd>
          </div>

          {task.project && (
            <div className="rounded-lg border border-slate-200 bg-white/85 p-4 shadow-sm">
              <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Project
              </dt>
              <dd className="mt-2 text-sm text-slate-950">
                <Link
                  href={`/projects/${task.project.id}`}
                  className="font-medium text-teal-700 hover:underline"
                >
                  {task.project.name}
                </Link>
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
    const res = await api.get("/tasks");
    const tasks = res.data.data || res.data || [];
    return tasks
      .filter((task) => task?.id)
      .map((task) => ({ id: task.id.toString() }));
  } catch (error) {
    console.warn("Unable to pre-generate task pages:", error.message);
    return [];
  }
}
