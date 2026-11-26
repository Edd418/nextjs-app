"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import api, { apiError, responseItems, responseMeta } from "@/lib/api";

export default function DashboardOverview() {
  const [data, setData] = useState({
    projects: [],
    tasks: [],
    milestones: [],
    checklistItems: [],
    commentsCount: 0,
    attachmentsCount: 0,
    tagsCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadStats() {
      setLoading(true);
      try {
        const [
          projectsRes,
          tasksRes,
          milestonesRes,
          checklistRes,
          commentsRes,
          attachmentsRes,
          tagsRes,
        ] = await Promise.all([
          api.get("/projects", { params: { per_page: 50 } }),
          api.get("/tasks", { params: { per_page: 50 } }),
          api.get("/milestones", { params: { per_page: 50 } }),
          api.get("/checklist-items", { params: { per_page: 50 } }),
          api.get("/comments", { params: { per_page: 1 } }),
          api.get("/attachments", { params: { per_page: 1 } }),
          api.get("/tags", { params: { per_page: 1 } }),
        ]);

        if (!active) return;

        const getCount = (res, items) =>
          Number(responseMeta(res)?.total ?? items.length);

        const comments = responseItems(commentsRes);
        const attachments = responseItems(attachmentsRes);
        const tags = responseItems(tagsRes);

        setData({
          projects: responseItems(projectsRes),
          tasks: responseItems(tasksRes),
          milestones: responseItems(milestonesRes),
          checklistItems: responseItems(checklistRes),
          commentsCount: getCount(commentsRes, comments),
          attachmentsCount: getCount(attachmentsRes, attachments),
          tagsCount: getCount(tagsRes, tags),
        });
        setError("");
      } catch (err) {
        if (active) setError(apiError(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadStats();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const tasksByStatus = data.tasks.reduce(
      (acc, task) => {
        const key = task.status || "todo";
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      },
      { todo: 0, in_progress: 0, done: 0 },
    );

    const overdueTasks = data.tasks.filter((task) => {
      if (!task.due_date || task.status === "done") return false;
      return new Date(task.due_date) < new Date(new Date().toDateString());
    }).length;

    const completedMilestones = data.milestones.filter((m) =>
      Boolean(m.completed_at),
    ).length;

    const completedChecklist = data.checklistItems.filter((item) =>
      Boolean(item.completed),
    ).length;

    const taskCompletionRate =
      data.tasks.length > 0
        ? Math.round((tasksByStatus.done / data.tasks.length) * 100)
        : 0;

    return {
      tasksByStatus,
      overdueTasks,
      completedMilestones,
      completedChecklist,
      taskCompletionRate,
    };
  }, [data]);

  const navCards = [
    { href: "/projects", label: "Projects", count: data.projects.length },
    { href: "/tasks", label: "Tasks", count: data.tasks.length },
    { href: "/milestones", label: "Milestones", count: data.milestones.length },
    {
      href: "/checklist-items",
      label: "Checklist items",
      count: data.checklistItems.length,
    },
    { href: "/comments", label: "Comments", count: data.commentsCount },
    {
      href: "/attachments",
      label: "Attachments",
      count: data.attachmentsCount,
    },
    { href: "/tags", label: "Tags", count: data.tagsCount },
  ];

  return (
    <section className="section-stack py-6">
      <div className="space-y-3">
        <p className="eyebrow">Workspace Overview</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Project operations dashboard
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Live completion metrics and quick access to each resource workspace.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <p className="font-semibold">Unable to load workspace statistics.</p>
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <p className="py-10 text-sm text-slate-500">
          Loading workspace metrics...
        </p>
      ) : (
        <>
          {/* Primary KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="surface-card rounded-[1rem] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Task Completion
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-950">
                {stats.taskCompletionRate}%
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {stats.tasksByStatus.done} of {data.tasks.length} tasks done
              </p>
            </div>

            <div className="surface-card rounded-[1rem] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Overdue Tasks
              </p>
              <p className="mt-2 text-3xl font-semibold text-rose-700">
                {stats.overdueTasks}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Past due date and not done
              </p>
            </div>

            <div className="surface-card rounded-[1rem] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Milestones Reached
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-950">
                {stats.completedMilestones} / {data.milestones.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Completed project milestones
              </p>
            </div>

            <div className="surface-card rounded-[1rem] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Checklist Progress
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-950">
                {stats.completedChecklist} / {data.checklistItems.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Sub-items checked off
              </p>
            </div>
          </div>

          {/* Task Status Breakdown */}
          <div className="surface-card rounded-[1rem] p-6">
            <h2 className="text-base font-semibold text-slate-950">
              Tasks by status
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-4">
              {Object.entries(stats.tasksByStatus).map(([status, count]) => (
                <div
                  key={status}
                  className="rounded-lg border border-slate-200 bg-white/85 p-4"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {status.replaceAll("_", " ")}
                  </p>
                  <p className="mt-1 text-2xl font-semibold text-slate-950">
                    {count}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Resource Workspaces Navigation */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-950">
              Resource workspaces
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {navCards.map((card) => (
                <Link
                  key={card.href}
                  href={card.href}
                  className="surface-card flex items-center justify-between rounded-[1rem] p-5 transition hover:border-teal-500"
                >
                  <div>
                    <p className="font-semibold text-slate-950">{card.label}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Manage {card.label.toLowerCase()}
                    </p>
                  </div>
                  <span className="rounded-full bg-teal-50 px-3 py-1 text-sm font-semibold text-teal-800">
                    {card.count}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
