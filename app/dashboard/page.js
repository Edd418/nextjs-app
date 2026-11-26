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
}
