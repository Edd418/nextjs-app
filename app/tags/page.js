"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import api, { apiError, pollForSync, responseItems } from "@/lib/api";
import ConfirmModal from "../components/ConfirmModal";
import EditModal from "../components/EditModal";

const TAG_COLORS = [
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink",
  "gray",
  "black",
  "white",
];

const initialForm = {
  name: "",
  color: "blue",
};

function TagFormFields({ form, setForm }) {
  const palette =
    form.color && !TAG_COLORS.includes(form.color)
      ? [form.color, ...TAG_COLORS]
      : TAG_COLORS;

  return (
    <>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Tag Name</label>
        <input
          type="text"
          placeholder="Enter tag name (e.g. Urgent, Bug)"
          value={form.name}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, name: e.target.value }))
          }
          className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          required
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700">Color</span>
          <span className="font-mono text-xs capitalize text-slate-500">
            {form.color || "None"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-slate-300 bg-white p-3">
          {palette.map((color) => {
            const selected = form.color === color;
            return (
              <button
                key={color}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, color }))}
                aria-label={`Select ${color}`}
                title={color}
                className={`h-7 w-7 rounded-full border border-slate-300 transition ${
                  selected
                    ? "scale-110 ring-2 ring-teal-600 ring-offset-2"
                    : "opacity-85 hover:scale-105 hover:opacity-100"
                }`}
                style={{ backgroundColor: color }}
              />
            );
          })}
        </div>
      </div>
    </>
  );
}

export default function TagsPage() {
  const [tags, setTags] = useState([]);
  const [createForm, setCreateForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState(initialForm);
  const [updating, setUpdating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState(null);
  const [success, setSuccess] = useState("");

  const fetchTags = async () => {
    try {
      const res = await api.get("/tags", { params: { _t: Date.now() } });
      setTags(responseItems(res));
      setError(null);
    } catch (err) {
      setError(apiError(err));
    }
  };

  useEffect(() => {
    let active = true;

    api
      .get("/tags", { params: { _t: Date.now() } })
      .then((res) => {
        if (!active) return;
        setTags(responseItems(res));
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
    const previousTags = [...tags];

    setCreating(true);
    try {
      await api.post("/tags", createForm);
      setTags((prev) => [
        { id: `pending-${Date.now()}`, ...createForm },
        ...prev,
      ]);
      setCreateForm(initialForm);
      setSuccess("Tag created successfully.");
      setError(null);

      const synced = await pollForSync("/tags", previousTags);
      if (synced) setTags(synced);
    } catch (err) {
      setError(apiError(err));
      setSuccess("");
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (tag) => {
    setEditForm({
      name: tag.name ?? "",
      color: tag.color ?? "",
    });
    setEditTarget(tag);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget) return;

    const targetId = editTarget.id;
    const previousTags = [...tags];

    setUpdating(true);
    try {
      await api.put(`/tags/${targetId}`, editForm);
      setTags((prev) =>
        prev.map((t) => (t.id === targetId ? { ...t, ...editForm } : t)),
      );
      setEditTarget(null);
      setSuccess("Tag updated successfully.");
      setError(null);

      const synced = await pollForSync("/tags", previousTags);
      if (synced) setTags(synced);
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
    const previousTags = [...tags];

    setDeleting(true);
    try {
      await api.delete(`/tags/${targetId}`);
      setTags((prev) => prev.filter((t) => t.id !== targetId));
      setDeleteTarget(null);
      setSuccess("Tag deleted successfully.");
      setError(null);

      const synced = await pollForSync("/tags", previousTags);
      if (synced) setTags(synced);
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
        <p className="eyebrow">Tags</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Tag workspace
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Create and color-code labels to categorize tasks across your projects.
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
            <p className="text-sm font-semibold text-slate-950">New tag</p>
            <p className="text-sm leading-6 text-slate-600">
              Define a label name and display color.
            </p>
          </div>

          <TagFormFields form={createForm} setForm={setCreateForm} />

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={creating}
              className="button-primary hover:button-primary-hover disabled:opacity-50"
            >
              {creating ? "Adding..." : "Add Tag"}
            </button>
          </div>
        </form>

        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white/90 p-4 shadow-sm">
            <p className="text-sm font-semibold text-slate-950">Current tags</p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Select a tag to view details, or edit and delete from this list.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {tags.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center md:col-span-2">
                <p className="text-sm font-medium text-slate-700">
                  No tags yet.
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Create a tag using the form on the left.
                </p>
              </div>
            ) : (
              tags.map((tag) => (
                <div key={tag.id} className="surface-card rounded-[1rem] p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/tags/${tag.id}`}
                      className="flex items-center gap-2 text-lg font-semibold text-slate-950 hover:text-teal-700"
                    >
                      {tag.color && (
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border border-slate-300"
                          style={{ backgroundColor: tag.color }}
                        />
                      )}
                      <span>{tag.name}</span>
                    </Link>
                    {tag.color && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs text-slate-700">
                        {tag.color}
                      </span>
                    )}
                  </div>

                  <p className="mb-4 mt-2 font-mono text-xs text-slate-500">
                    ID: {tag.id}
                  </p>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(tag)}
                      className="button-secondary px-3 py-2 text-sm hover:border-slate-400 hover:bg-white"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(tag)}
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
        eyebrow="Tags"
        title={editTarget ? `Edit "${editTarget.name}"` : "Edit tag"}
        description="Update the tag name or color."
        submitLabel="Update Tag"
        busy={updating}
        onSubmit={handleUpdate}
        onClose={() => setEditTarget(null)}
      >
        <TagFormFields form={editForm} setForm={setEditForm} />
      </EditModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete tag?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Tag"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
