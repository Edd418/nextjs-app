"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import api, { apiError, pollForSync, responseItems } from "@/lib/api";
import ConfirmModal from "../components/ConfirmModal";
import EditModal from "../components/EditModal";
import { ForeignKeySelect } from "../components/RelationSelects";

const initialForm = {
  task_id: "",
  label: "",
  completed: false,
};

function ChecklistItemFormFields({ form, setForm }) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Task</label>
        <ForeignKeySelect
          field={{ key: "task_id", required: true }}
          relation="tasks"
          value={form.task_id}
          onChange={(val) => setForm((prev) => ({ ...prev, task_id: val }))}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Label</label>
        <input
          type="text"
          placeholder="Enter checklist item label"
          value={form.label}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, label: e.target.value }))
          }
          className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          required
        />
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm font-medium text-slate-700">
        <input
          type="checkbox"
          checked={Boolean(form.completed)}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, completed: e.target.checked }))
          }
          className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-500"
        />
        <span>Mark as completed</span>
      </label>
    </>
  );
}

export default function ChecklistItemsPage() {
  const [items, setItems] = useState([]);
  const [createForm, setCreateForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState(initialForm);
  const [updating, setUpdating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState(null);
  const [success, setSuccess] = useState("");

  const fetchChecklistItems = async () => {
    try {
      const res = await api.get("/checklist-items", {
        params: { _t: Date.now() },
      });
      setItems(responseItems(res));
      setError(null);
    } catch (err) {
      setError(apiError(err));
    }
  };

  useEffect(() => {
    let active = true;

    api
      .get("/checklist-items", { params: { _t: Date.now() } })
      .then((res) => {
        if (!active) return;
        setItems(responseItems(res));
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
    const previousItems = [...items];
    const payload = {
      ...createForm,
      completed: Boolean(createForm.completed),
    };

    setCreating(true);
    try {
      await api.post("/checklist-items", payload);
      setItems((prev) => [
        { id: `pending-${Date.now()}`, ...payload },
        ...prev,
      ]);
      setCreateForm(initialForm);
      setSuccess("Checklist item created successfully.");
      setError(null);

      const synced = await pollForSync("/checklist-items", previousItems);
      if (synced) setItems(synced);
    } catch (err) {
      setError(apiError(err));
      setSuccess("");
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (item) => {
    setEditForm({
      task_id: item.task?.id ?? item.task_id ?? "",
      label: item.label ?? "",
      completed: Boolean(item.completed),
    });
    setEditTarget(item);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget) return;

    const targetId = editTarget.id;
    const previousItems = [...items];
    const payload = {
      ...editForm,
      completed: Boolean(editForm.completed),
    };

    setUpdating(true);
    try {
      await api.put(`/checklist-items/${targetId}`, payload);
      setItems((prev) =>
        prev.map((item) =>
          item.id === targetId ? { ...item, ...payload } : item,
        ),
      );
      setEditTarget(null);
      setSuccess("Checklist item updated successfully.");
      setError(null);

      const synced = await pollForSync("/checklist-items", previousItems);
      if (synced) setItems(synced);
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
    const previousItems = [...items];

    setDeleting(true);
    try {
      await api.delete(`/checklist-items/${targetId}`);
      setItems((prev) => prev.filter((item) => item.id !== targetId));
      setDeleteTarget(null);
      setSuccess("Checklist item deleted successfully.");
      setError(null);

      const synced = await pollForSync("/checklist-items", previousItems);
      if (synced) setItems(synced);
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
        <p className="eyebrow">Checklist Items</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Checklist workspace
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Break tasks down into actionable checklist steps and track completion.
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
              New checklist item
            </p>
            <p className="text-sm leading-6 text-slate-600">
              Attach a step to an existing task and set its completion state.
            </p>
          </div>

          <ChecklistItemFormFields form={createForm} setForm={setCreateForm} />

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={creating}
              className="button-primary hover:button-primary-hover disabled:opacity-50"
            >
              {creating ? "Adding..." : "Add Checklist Item"}
            </button>
          </div>
        </form>

        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white/90 p-4 shadow-sm">
            <p className="text-sm font-semibold text-slate-950">
              Current checklist items
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Select an item to view details, or edit and delete from this list.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {items.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center md:col-span-2">
                <p className="text-sm font-medium text-slate-700">
                  No checklist items yet.
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Create a checklist item using the form on the left.
                </p>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="surface-card rounded-[1rem] p-5">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/checklist-items/${item.id}`}
                      className="block text-lg font-semibold text-slate-950 hover:text-teal-700"
                    >
                      {item.label}
                    </Link>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        item.completed
                          ? "bg-teal-50 text-teal-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {item.completed ? "Completed" : "Incomplete"}
                    </span>
                  </div>

                  <p className="mb-4 mt-2 text-sm leading-6 text-slate-600">
                    {item.task?.name
                      ? `Task: ${item.task.name}`
                      : item.task_id
                        ? `Task ID: ${item.task_id}`
                        : "Linked task"}
                  </p>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="button-secondary px-3 py-2 text-sm hover:border-slate-400 hover:bg-white"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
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
        eyebrow="Checklist Items"
        title={
          editTarget ? `Edit "${editTarget.label}"` : "Edit checklist item"
        }
        description="Update the linked task, label, or completion status."
        submitLabel="Update Checklist Item"
        busy={updating}
        onSubmit={handleUpdate}
        onClose={() => setEditTarget(null)}
      >
        <ChecklistItemFormFields form={editForm} setForm={setEditForm} />
      </EditModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete checklist item?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.label}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Checklist Item"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
