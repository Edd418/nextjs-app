"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import api, { apiError, pollForSync, responseItems } from "@/lib/api";
import ConfirmModal from "../components/ConfirmModal";
import EditModal from "../components/EditModal";

const initialForm = {
  name: "",
  description: "",
};

function ProjectFormFields({ form, setForm }) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">
          Project Name
        </label>
        <input
          type="text"
          placeholder="Enter a project name"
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
          placeholder="Describe the project (optional)"
          value={form.description}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, description: e.target.value }))
          }
          className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          rows="4"
        />
      </div>
    </>
  );
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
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
      .get("/projects", { params: { _t: Date.now() } })
      .then((res) => {
        if (!active) return;
        setProjects(responseItems(res));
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
    const previousProjects = [...projects];

    setCreating(true);
    try {
      await api.post("/projects", createForm);
      setProjects((prev) => [
        { id: `pending-${Date.now()}`, ...createForm },
        ...prev,
      ]);
      setCreateForm(initialForm);
      setSuccess("Project created successfully.");
      setError(null);

      const synced = await pollForSync("/projects", previousProjects);
      if (synced) setProjects(synced);
    } catch (err) {
      setError(apiError(err));
      setSuccess("");
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (project) => {
    setEditForm({
      name: project.name ?? "",
      description: project.description ?? "",
    });
    setEditTarget(project);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget) return;

    const targetId = editTarget.id;
    const previousProjects = [...projects];

    setUpdating(true);
    try {
      await api.put(`/projects/${targetId}`, editForm);
      setProjects((prev) =>
        prev.map((p) => (p.id === targetId ? { ...p, ...editForm } : p)),
      );
      setEditTarget(null);
      setSuccess("Project updated successfully.");
      setError(null);

      const synced = await pollForSync("/projects", previousProjects);
      if (synced) setProjects(synced);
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
    const previousProjects = [...projects];

    setDeleting(true);
    try {
      await api.delete(`/projects/${targetId}`);
      setProjects((prev) => prev.filter((p) => p.id !== targetId));
      setDeleteTarget(null);
      setSuccess("Project deleted successfully.");
      setError(null);

      const synced = await pollForSync("/projects", previousProjects);
      if (synced) setProjects(synced);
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
        <p className="eyebrow">Projects</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Project workspace
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Create, update, and review project records from one screen.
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
            <p className="text-sm font-semibold text-slate-950">New project</p>
            <p className="text-sm leading-6 text-slate-600">
              Add a name and optional description.
            </p>
          </div>

          <ProjectFormFields form={createForm} setForm={setCreateForm} />

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={creating}
              className="button-primary hover:button-primary-hover disabled:opacity-50"
            >
              {creating ? "Adding..." : "Add Project"}
            </button>
          </div>
        </form>

        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white/90 p-4 shadow-sm">
            <p className="text-sm font-semibold text-slate-950">
              Current projects
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Select a project to view details, or edit and delete from this
              list.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {projects.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center md:col-span-2">
                <p className="text-sm font-medium text-slate-700">
                  No projects yet.
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Create a project using the form on the left.
                </p>
              </div>
            ) : (
              projects.map((project) => (
                <div
                  key={project.id}
                  className="surface-card rounded-[1rem] p-5"
                >
                  <Link
                    href={`/projects/${project.id}`}
                    className="block text-lg font-semibold text-slate-950 hover:text-teal-700"
                  >
                    {project.name}
                  </Link>
                  <p className="mb-4 mt-2 text-sm leading-6 text-slate-600">
                    {project.description || "No description"}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(project)}
                      className="button-secondary px-3 py-2 text-sm hover:border-slate-400 hover:bg-white"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(project)}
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
        eyebrow="Projects"
        title={editTarget ? `Edit "${editTarget.name}"` : "Edit project"}
        description="Update the project name or description."
        submitLabel="Update Project"
        busy={updating}
        onSubmit={handleUpdate}
        onClose={() => setEditTarget(null)}
      >
        <ProjectFormFields form={editForm} setForm={setEditForm} />
      </EditModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete project?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Project"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
