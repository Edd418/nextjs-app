"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import api, { apiError, pollForSync, responseItems } from "@/lib/api";
import ConfirmModal from "../components/ConfirmModal";
import EditModal from "../components/EditModal";
import { ForeignKeySelect } from "../components/RelationSelects";

const DEFAULT_WORKSPACE_ID =
  process.env.NEXT_PUBLIC_WORKSPACE_ID || "tenant-pm-042";

const initialForm = {
  project_id: "",
  workspace_id: DEFAULT_WORKSPACE_ID,
  title: "",
  description: "",
  due_date: "",
  completed_at: "",
};

function MilestoneFormFields({ form, setForm }) {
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
        <label className="text-sm font-medium text-slate-700">
          Workspace ID
        </label>
        <input
          type="text"
          value={form.workspace_id}
          readOnly
          required
          className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-sm text-slate-600"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Title</label>
        <input
          type="text"
          placeholder="Enter milestone title"
          value={form.title}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, title: e.target.value }))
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
          placeholder="Describe the milestone (optional)"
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
          <label className="text-sm font-medium text-slate-700">Due Date</label>
          <input
            type="date"
            value={form.due_date}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, due_date: e.target.value }))
            }
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            required
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">
            Completed At
          </label>
          <input
            type="datetime-local"
            value={form.completed_at}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, completed_at: e.target.value }))
            }
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          />
        </div>
      </div>
    </>
  );
}

export default function MilestonesPage() {
  const [milestones, setMilestones] = useState([]);
  const [createForm, setCreateForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState(initialForm);
  const [updating, setUpdating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState(null);
  const [success, setSuccess] = useState("");

  const fetchMilestones = async () => {
    try {
      const res = await api.get("/milestones", { params: { _t: Date.now() } });
      setMilestones(responseItems(res));
      setError(null);
    } catch (err) {
      setError(apiError(err));
    }
  };

  useEffect(() => {
    let active = true;

    api
      .get("/milestones", { params: { _t: Date.now() } })
      .then((res) => {
        if (!active) return;
        setMilestones(responseItems(res));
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
    const previousMilestones = [...milestones];
    const payload = {
      ...createForm,
      completed_at: createForm.completed_at || null,
    };

    setCreating(true);
    try {
      await api.post("/milestones", payload);
      setMilestones((prev) => [
        { id: `pending-${Date.now()}`, ...payload },
        ...prev,
      ]);
      setCreateForm(initialForm);
      setSuccess("Milestone created successfully.");
      setError(null);

      const synced = await pollForSync("/milestones", previousMilestones);
      if (synced) setMilestones(synced);
    } catch (err) {
      setError(apiError(err));
      setSuccess("");
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (milestone) => {
    setEditForm({
      project_id: milestone.project?.id ?? milestone.project_id ?? "",
      workspace_id:
        milestone.workspace?.id ??
        milestone.workspace_id ??
        DEFAULT_WORKSPACE_ID,
      title: milestone.title ?? "",
      description: milestone.description ?? "",
      due_date:
        typeof milestone.due_date === "string"
          ? milestone.due_date.slice(0, 10)
          : "",
      completed_at:
        typeof milestone.completed_at === "string"
          ? milestone.completed_at.slice(0, 16)
          : "",
    });
    setEditTarget(milestone);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget) return;

    const targetId = editTarget.id;
    const previousMilestones = [...milestones];
    const payload = {
      ...editForm,
      completed_at: editForm.completed_at || null,
    };

    setUpdating(true);
    try {
      await api.put(`/milestones/${targetId}`, payload);
      setMilestones((prev) =>
        prev.map((m) => (m.id === targetId ? { ...m, ...payload } : m)),
      );
      setEditTarget(null);
      setSuccess("Milestone updated successfully.");
      setError(null);

      const synced = await pollForSync("/milestones", previousMilestones);
      if (synced) setMilestones(synced);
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
    const previousMilestones = [...milestones];

    setDeleting(true);
    try {
      await api.delete(`/milestones/${targetId}`);
      setMilestones((prev) => prev.filter((m) => m.id !== targetId));
      setDeleteTarget(null);
      setSuccess("Milestone deleted successfully.");
      setError(null);

      const synced = await pollForSync("/milestones", previousMilestones);
      if (synced) setMilestones(synced);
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
        <p className="eyebrow">Milestones</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Milestone workspace
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Set project checkpoints, target due dates, and completion timestamps.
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
            <p className="text-sm font-semibold text-slate-950">
              New milestone
            </p>
            <p className="text-sm leading-6 text-slate-600">
              Link a milestone to a project and define its target schedule.
            </p>
          </div>

          <MilestoneFormFields form={createForm} setForm={setCreateForm} />

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={creating}
              className="button-primary hover:button-primary-hover disabled:opacity-50"
            >
              {creating ? "Adding..." : "Add Milestone"}
            </button>
          </div>
        </form>

        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white/90 p-4 shadow-sm">
            <p className="text-sm font-semibold text-slate-950">
              Current milestones
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Select a milestone to view details, or edit and delete from this
              list.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {milestones.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center md:col-span-2">
                <p className="text-sm font-medium text-slate-700">
                  No milestones yet.
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Create a milestone using the form on the left.
                </p>
              </div>
            ) : (
              milestones.map((milestone) => (
                <div
                  key={milestone.id}
                  className="surface-card rounded-[1rem] p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/milestones/${milestone.id}`}
                      className="block text-lg font-semibold text-slate-950 hover:text-teal-700"
                    >
                      {milestone.title}
                    </Link>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        milestone.completed_at
                          ? "bg-teal-50 text-teal-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {milestone.completed_at ? "Completed" : "Open"}
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {milestone.description || "No description"}
                  </p>

                  <p className="mb-4 mt-2 text-xs text-slate-500">
                    {milestone.due_date
                      ? `Due: ${String(milestone.due_date).slice(0, 10)}`
                      : "No due date"}
                    {milestone.project?.name
                      ? ` · ${milestone.project.name}`
                      : ""}
                  </p>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(milestone)}
                      className="button-secondary px-3 py-2 text-sm hover:border-slate-400 hover:bg-white"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(milestone)}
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
        eyebrow="Milestones"
        title={editTarget ? `Edit "${editTarget.title}"` : "Edit milestone"}
        description="Update milestone dates, project link, or completion status."
        submitLabel="Update Milestone"
        busy={updating}
        onSubmit={handleUpdate}
        onClose={() => setEditTarget(null)}
      >
        <MilestoneFormFields form={editForm} setForm={setEditForm} />
      </EditModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete milestone?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Milestone"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
