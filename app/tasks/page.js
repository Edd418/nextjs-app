"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import api, { apiError, pollForSync, responseItems } from "@/lib/api";
import ConfirmModal from "../components/ConfirmModal";
import EditModal from "../components/EditModal";
import {
  ForeignKeyMultiSelect,
  ForeignKeySelect,
} from "../components/RelationSelects";

const initialForm = {
  project_id: "",
  name: "",
  description: "",
  status: "todo",
  due_date: "",
  assigned_to: "",
  tag_ids: [],
};

function TaskFormFields({ form, setForm }) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Project</label>
        <ForeignKeySelect
          field={{ key: "project_id", required: true }}
          relation="projects"
          value={form.project_id}
          onChange={(val) => setForm((prev) => ({ ...prev, project_id: val }))}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Task Name</label>
        <input
          type="text"
          placeholder="Enter task name"
          value={form.name}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, name: e.target.value }))
          }
          className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          required
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">
          Description
        </label>
        <textarea
          placeholder="Describe the task (optional)"
          value={form.description}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, description: e.target.value }))
          }
          className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          rows="3"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Status</label>
          <select
            value={form.status}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, status: e.target.value }))
            }
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
            required
          >
            <option value="todo">Todo</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Due Date</label>
          <input
            type="date"
            value={form.due_date}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, due_date: e.target.value }))
            }
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
            required
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">
          Assigned To
        </label>
        <ForeignKeySelect
          field={{ key: "assigned_to", required: true }}
          relation="users"
          value={form.assigned_to}
          onChange={(val) => setForm((prev) => ({ ...prev, assigned_to: val }))}
        />
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-slate-700">Tags</span>
        <ForeignKeyMultiSelect
          relation="tags"
          value={form.tag_ids}
          onChange={(val) => setForm((prev) => ({ ...prev, tag_ids: val }))}
        />
      </div>
    </>
  );
}

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [createForm, setCreateForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState(initialForm);
  const [updating, setUpdating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState(null);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get("/tasks", { params: { _t: Date.now() } })
      .then((res) => {
        if (!active) return;
        setTasks(responseItems(res));
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(apiError(err));
      });

    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const previousTasks = [...tasks];
    const existingIds = new Set(tasks.map((t) => t.id));
    const { tag_ids, ...taskPayload } = createForm;

    setCreating(true);
    try {
      await api.post("/tasks", taskPayload);
      setTasks((prev) => [
        { id: `pending-${Date.now()}`, ...taskPayload, tags: [] },
        ...prev,
      ]);
      setCreateForm(initialForm);
      setSuccess("Task created successfully.");
      setError(null);

      const synced = await pollForSync("/tasks", previousTasks);
      if (synced) {
        setTasks(synced);
        if (tag_ids.length > 0) {
          const created = synced.find(
            (t) => !existingIds.has(t.id) && t.name === taskPayload.name,
          );
          if (created?.id) {
            await api.put(`/tasks/${created.id}/tags`, { tag_ids });
            const afterTags = await pollForSync("/tasks", synced);
            if (afterTags) setTasks(afterTags);
          }
        }
      }
    } catch (err) {
      setError(apiError(err));
      setSuccess("");
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (task) => {
    setEditForm({
      project_id: task.project?.id ?? task.project_id ?? "",
      name: task.name ?? "",
      description: task.description ?? "",
      status: task.status ?? "todo",
      due_date:
        typeof task.due_date === "string" ? task.due_date.slice(0, 10) : "",
      assigned_to: task.assigned_to?.id ?? task.assigned_to ?? "",
      tag_ids: Array.isArray(task.tags)
        ? task.tags.map((tag) => (typeof tag === "object" ? tag.id : tag))
        : [],
    });
    setEditTarget(task);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget) return;

    const targetId = editTarget.id;
    const previousTasks = [...tasks];
    const { tag_ids, ...taskPayload } = editForm;

    setUpdating(true);
    try {
      await api.put(`/tasks/${targetId}`, taskPayload);
      await api.put(`/tasks/${targetId}/tags`, { tag_ids });

      setTasks((prev) =>
        prev.map((t) => (t.id === targetId ? { ...t, ...taskPayload } : t)),
      );
      setEditTarget(null);
      setSuccess("Task updated successfully.");
      setError(null);

      const synced = await pollForSync("/tasks", previousTasks);
      if (synced) {
        setTasks(synced);
        const afterTags = await pollForSync("/tasks", synced);
        if (afterTags) setTasks(afterTags);
      }
    } catch (err) {
      setError(apiError(err));
      setSuccess("");
    } finally {
      setUpdating(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    const previousTasks = [...tasks];

    setDeleting(true);
    try {
      await api.delete(`/tasks/${targetId}`);
      setTasks((prev) => prev.filter((t) => t.id !== targetId));
      setDeleteTarget(null);
      setSuccess("Task deleted successfully.");
      setError(null);

      const synced = await pollForSync("/tasks", previousTasks);
      if (synced) setTasks(synced);
    } catch (err) {
      setDeleteTarget(null);
      setError(apiError(err));
      setSuccess("");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="section-stack py-6">
      <div className="space-y-3">
        <p className="eyebrow">Tasks</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Task workspace
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Create, assign, and tag project tasks from one screen.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <p className="font-semibold">This action could not be completed.</p>
          <p>{error}</p>
        </div>
      )}

      {!error && success && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
          <p className="font-semibold">Status</p>
          <p>{success}</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <form
          onSubmit={handleCreate}
          className="surface-card space-y-4 rounded-[1rem] p-5"
        >
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-950">New task</p>
            <p className="text-sm leading-6 text-slate-600">
              Assign a project, due date, owner, and tags.
            </p>
          </div>

          <TaskFormFields form={createForm} setForm={setCreateForm} />

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={creating}
              className="button-primary hover:button-primary-hover disabled:opacity-50"
            >
              {creating ? "Adding..." : "Add Task"}
            </button>
          </div>
        </form>

        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white/90 p-4 shadow-sm">
            <p className="text-sm font-semibold text-slate-950">
              Current tasks
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Select a task to view details, or edit and delete from this list.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {tasks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center md:col-span-2">
                <p className="text-sm font-medium text-slate-700">
                  No tasks yet.
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Create a task using the form on the left.
                </p>
              </div>
            ) : (
              tasks.map((task) => (
                <div key={task.id} className="surface-card rounded-[1rem] p-5">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/tasks/${task.id}`}
                      className="block text-lg font-semibold text-slate-950 hover:text-teal-700"
                    >
                      {task.name}
                    </Link>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {task.status?.replaceAll("_", " ")}
                    </span>
                  </div>
                  <p className="mb-3 mt-2 text-sm leading-6 text-slate-600">
                    {task.description || "No description"}
                  </p>
                  {Array.isArray(task.tags) && task.tags.length > 0 && (
                    <div className="mb-4 flex flex-wrap gap-1.5">
                      {task.tags.map((tag) => (
                        <span
                          key={tag.id}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700"
                        >
                          {tag.color && (
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: tag.color }}
                            />
                          )}
                          {tag.name}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(task)}
                      className="button-secondary px-3 py-2 text-sm hover:border-slate-400 hover:bg-white"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(task)}
                      className="rounded-[0.75rem] bg-rose-100 px-3 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-200"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <EditModal
        open={Boolean(editTarget)}
        eyebrow="Tasks"
        title={editTarget ? `Edit "${editTarget.name}"` : "Edit task"}
        description="Update task details, assignments, or tags."
        submitLabel="Update Task"
        busy={updating}
        onSubmit={handleUpdate}
        onClose={() => setEditTarget(null)}
      >
        <TaskFormFields form={editForm} setForm={setEditForm} />
      </EditModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete task?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Task"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
