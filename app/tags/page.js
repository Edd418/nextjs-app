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
    fetchTags();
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
}
