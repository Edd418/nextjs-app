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

  return (
    <section className="section-stack py-6">
      <div className="space-y-3">
        <p className="eyebrow">Comments</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Comment workspace
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Post updates and feedback on projects or tasks from one screen.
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
            <p className="text-sm font-semibold text-slate-950">New comment</p>
            <p className="text-sm leading-6 text-slate-600">
              Select a project or task and write a message.
            </p>
          </div>

          <CommentFormFields form={createForm} setForm={setCreateForm} />

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={creating}
              className="button-primary hover:button-primary-hover disabled:opacity-50"
            >
              {creating ? "Posting..." : "Add Comment"}
            </button>
          </div>
        </form>

        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white/90 p-4 shadow-sm">
            <p className="text-sm font-semibold text-slate-950">
              Current comments
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Select a comment to view details, or edit and delete from this
              list.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {comments.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center md:col-span-2">
                <p className="text-sm font-medium text-slate-700">
                  No comments yet.
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Post a comment using the form on the left.
                </p>
              </div>
            ) : (
              comments.map((comment) => {
                const targetType = normalizeType(
                  comment.commentable_type ?? comment.commentable?.type,
                );
                const authorName =
                  comment.user?.name ||
                  comment.author?.name ||
                  comment.created_by?.name;

                return (
                  <div
                    key={comment.id}
                    className="surface-card rounded-[1rem] p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/comments/${comment.id}`}
                        className="line-clamp-2 text-base font-semibold text-slate-950 hover:text-teal-700"
                      >
                        {comment.content}
                      </Link>
                      {targetType && (
                        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                          {targetType}
                        </span>
                      )}
                    </div>

                    <p className="mb-4 mt-2 text-xs text-slate-500">
                      {authorName
                        ? `By ${authorName}`
                        : comment.commentable?.name ||
                          comment.commentable?.title ||
                          `ID: ${comment.id}`}
                    </p>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(comment)}
                        className="button-secondary px-3 py-2 text-sm hover:border-slate-400 hover:bg-white"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(comment)}
                        className="rounded-[0.75rem] bg-rose-100 px-3 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-200"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <EditModal
        open={Boolean(editTarget)}
        eyebrow="Comments"
        title="Edit comment"
        description="Update the comment content or target record."
        submitLabel="Update Comment"
        busy={updating}
        onSubmit={handleUpdate}
        onClose={() => setEditTarget(null)}
      >
        <CommentFormFields form={editForm} setForm={setEditForm} isEditing />
      </EditModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete comment?"
        description="Are you sure you want to delete this comment? This action cannot be undone."
        confirmLabel="Delete Comment"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
