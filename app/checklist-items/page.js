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
    fetchChecklistItems();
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
}
