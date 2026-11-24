"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import api, { apiError, pollForSync, responseItems } from "@/lib/api";
import ConfirmModal from "../components/ConfirmModal";
import EditModal from "../components/EditModal";
import { ForeignKeySelect } from "../components/RelationSelects";

const initialForm = {
  commentable_type: "project",
  commentable_id: "",
  content: "",
};

const normalizeType = (raw) => {
  if (typeof raw !== "string" || !raw) return "";
  return raw.split("\\").pop().toLowerCase();
};

function CommentFormFields({ form, setForm, isEditing = false }) {
  const targetRelation =
    form.commentable_type === "task" ? "tasks" : "projects";

  return (
    <>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">
          Comment On
          {isEditing && (
            <span className="ml-2 text-xs font-normal text-slate-400">
              (optional on edit)
            </span>
          )}
        </label>
        <select
          value={form.commentable_type}
          onChange={(e) =>
            setForm((prev) => ({
              ...prev,
              commentable_type: e.target.value,
              commentable_id: "",
            }))
          }
          className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          required={!isEditing}
        >
          <option value="project">Project</option>
          <option value="task">Task</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">
          {form.commentable_type === "task" ? "Task" : "Project"}
          {isEditing && (
            <span className="ml-2 text-xs font-normal text-slate-400">
              (optional on edit)
            </span>
          )}
        </label>
        <ForeignKeySelect
          field={{ key: "commentable_id", required: !isEditing }}
          relation={targetRelation}
          value={form.commentable_id}
          onChange={(val) =>
            setForm((prev) => ({ ...prev, commentable_id: val }))
          }
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Content</label>
        <textarea
          placeholder="Write your comment..."
          value={form.content}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, content: e.target.value }))
          }
          className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          rows="4"
          required
        />
      </div>
    </>
  );
}

export default function CommentsPage() {
  const [comments, setComments] = useState([]);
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
      .get("/comments", { params: { _t: Date.now() } })
      .then((res) => {
        if (!active) return;
        setComments(responseItems(res));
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
    const previousComments = [...comments];

    setCreating(true);
    try {
      await api.post("/comments", createForm);
      setComments((prev) => [
        { id: `pending-${Date.now()}`, ...createForm },
        ...prev,
      ]);
      setCreateForm(initialForm);
      setSuccess("Comment created successfully.");
      setError(null);

      const synced = await pollForSync("/comments", previousComments);
      if (synced) setComments(synced);
    } catch (err) {
      setError(apiError(err));
      setSuccess("");
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (comment) => {
    setEditForm({
      commentable_type:
        normalizeType(comment.commentable_type ?? comment.commentable?.type) ||
        "project",
      commentable_id: comment.commentable_id ?? comment.commentable?.id ?? "",
      content: comment.content ?? "",
    });
    setEditTarget(comment);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget) return;

    const targetId = editTarget.id;
    const previousComments = [...comments];
    const payload = {
      content: editForm.content,
      ...(editForm.commentable_id
        ? {
            commentable_type: editForm.commentable_type,
            commentable_id: editForm.commentable_id,
          }
        : {}),
    };

    setUpdating(true);
    try {
      await api.put(`/comments/${targetId}`, payload);
      setComments((prev) =>
        prev.map((item) =>
          item.id === targetId ? { ...item, ...payload } : item,
        ),
      );
      setEditTarget(null);
      setSuccess("Comment updated successfully.");
      setError(null);

      const synced = await pollForSync("/comments", previousComments);
      if (synced) setComments(synced);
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
    const previousComments = [...comments];

    setDeleting(true);
    try {
      await api.delete(`/comments/${targetId}`);
      setComments((prev) => prev.filter((item) => item.id !== targetId));
      setDeleteTarget(null);
      setSuccess("Comment deleted successfully.");
      setError(null);

      const synced = await pollForSync("/comments", previousComments);
      if (synced) setComments(synced);
    } catch (err) {
      setDeleteTarget(null);
      setError(apiError(err));
      setSuccess("");
    } finally {
      setDeleting(false);
    }
  };
}
