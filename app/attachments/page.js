"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import api, { apiError, pollForSync, responseItems } from "@/lib/api";
import ConfirmModal from "../components/ConfirmModal";
import EditModal from "../components/EditModal";
import { ForeignKeySelect } from "../components/RelationSelects";

const initialForm = {
  attachmentable_type: "task",
  attachmentable_id: "",
  uploaded_by: "",
  file_path: "",
};

const normalizeType = (raw) => {
  if (typeof raw !== "string" || !raw) return "";
  return raw.split("\\").pop().toLowerCase();
};

function AttachmentFormFields({ form, setForm, isEditing = false }) {
  const targetRelation =
    form.attachmentable_type === "project" ? "projects" : "tasks";

  return (
    <>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">
          Attach To Type
          {isEditing && (
            <span className="ml-2 text-xs font-normal text-slate-400">
              (optional on edit)
            </span>
          )}
        </label>
        <select
          value={form.attachmentable_type}
          onChange={(e) =>
            setForm((prev) => ({
              ...prev,
              attachmentable_type: e.target.value,
              attachmentable_id: "",
            }))
          }
          className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          required={!isEditing}
        >
          <option value="task">Task</option>
          <option value="project">Project</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">
          {form.attachmentable_type === "project" ? "Project" : "Task"}
          {isEditing && (
            <span className="ml-2 text-xs font-normal text-slate-400">
              (optional on edit)
            </span>
          )}
        </label>
        <ForeignKeySelect
          field={{ key: "attachmentable_id", required: !isEditing }}
          relation={targetRelation}
          value={form.attachmentable_id}
          onChange={(val) =>
            setForm((prev) => ({ ...prev, attachmentable_id: val }))
          }
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">
          Uploaded By
        </label>
        <ForeignKeySelect
          field={{ key: "uploaded_by", required: true }}
          relation="users"
          value={form.uploaded_by}
          onChange={(val) => setForm((prev) => ({ ...prev, uploaded_by: val }))}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">File Path</label>
        <input
          type="text"
          placeholder="/attachments/task-spec.pdf"
          value={form.file_path}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, file_path: e.target.value }))
          }
          className="rounded-lg border border-slate-300 bg-white p-2.5 font-mono text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          required
        />
      </div>
    </>
  );
}

export default function AttachmentsPage() {
  const [attachments, setAttachments] = useState([]);
  const [createForm, setCreateForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState(initialForm);
  const [updating, setUpdating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState(null);
  const [success, setSuccess] = useState("");

  const fetchAttachments = async () => {
    try {
      const res = await api.get("/attachments", {
        params: { _t: Date.now() },
      });
      setAttachments(responseItems(res));
      setError(null);
    } catch (err) {
      setError(apiError(err));
    }
  };

  useEffect(() => {
    let active = true;

    api
      .get("/attachments", { params: { _t: Date.now() } })
      .then((res) => {
        if (!active) return;
        setAttachments(responseItems(res));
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
    const previousAttachments = [...attachments];

    setCreating(true);
    try {
      await api.post("/attachments", createForm);
      setAttachments((prev) => [
        { id: `pending-${Date.now()}`, ...createForm },
        ...prev,
      ]);
      setCreateForm(initialForm);
      setSuccess("Attachment created successfully.");
      setError(null);

      const synced = await pollForSync("/attachments", previousAttachments);
      if (synced) setAttachments(synced);
    } catch (err) {
      setError(apiError(err));
      setSuccess("");
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (attachment) => {
    setEditForm({
      attachmentable_type:
        normalizeType(
          attachment.attachmentable_type ?? attachment.attachmentable?.type,
        ) || "task",
      attachmentable_id:
        attachment.attachmentable_id ?? attachment.attachmentable?.id ?? "",
      uploaded_by: attachment.uploaded_by?.id ?? attachment.uploaded_by ?? "",
      file_path: attachment.file_path ?? "",
    });
    setEditTarget(attachment);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget) return;

    const targetId = editTarget.id;
    const previousAttachments = [...attachments];
    const payload = {
      uploaded_by: editForm.uploaded_by,
      file_path: editForm.file_path,
      ...(editForm.attachmentable_id
        ? {
            attachmentable_type: editForm.attachmentable_type,
            attachmentable_id: editForm.attachmentable_id,
          }
        : {}),
    };

    setUpdating(true);
    try {
      await api.put(`/attachments/${targetId}`, payload);
      setAttachments((prev) =>
        prev.map((item) =>
          item.id === targetId
            ? {
                ...item,
                file_path: payload.file_path,
                uploaded_by:
                  typeof item.uploaded_by === "object" &&
                  item.uploaded_by?.id === payload.uploaded_by
                    ? item.uploaded_by
                    : payload.uploaded_by,
              }
            : item,
        ),
      );
      setEditTarget(null);
      setSuccess("Attachment updated successfully.");
      setError(null);

      const synced = await pollForSync("/attachments", previousAttachments);
      if (synced) setAttachments(synced);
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
    const previousAttachments = [...attachments];

    setDeleting(true);
    try {
      await api.delete(`/attachments/${targetId}`);
      setAttachments((prev) => prev.filter((item) => item.id !== targetId));
      setDeleteTarget(null);
      setSuccess("Attachment deleted successfully.");
      setError(null);

      const synced = await pollForSync("/attachments", previousAttachments);
      if (synced) setAttachments(synced);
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
        <p className="eyebrow">Attachments</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
          Attachment workspace
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Link file paths to tasks or projects and track who uploaded them.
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
              New attachment
            </p>
            <p className="text-sm leading-6 text-slate-600">
              Choose a target task or project, select the uploader, and enter
              the file path.
            </p>
          </div>

          <AttachmentFormFields form={createForm} setForm={setCreateForm} />

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={creating}
              className="button-primary hover:button-primary-hover disabled:opacity-50"
            >
              {creating ? "Adding..." : "Add Attachment"}
            </button>
          </div>
        </form>

        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white/90 p-4 shadow-sm">
            <p className="text-sm font-semibold text-slate-950">
              Current attachments
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Select an attachment to view details, or edit and delete from this
              list.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {attachments.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center md:col-span-2">
                <p className="text-sm font-medium text-slate-700">
                  No attachments yet.
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Create an attachment using the form on the left.
                </p>
              </div>
            ) : (
              attachments.map((attachment) => (
                <div
                  key={attachment.id}
                  className="surface-card rounded-[1rem] p-5"
                >
                  <Link
                    href={`/attachments/${attachment.id}`}
                    className="block break-all font-mono text-base font-semibold text-slate-950 hover:text-teal-700"
                  >
                    {attachment.file_path}
                  </Link>

                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Uploaded by:{" "}
                    {attachment.uploaded_by?.name ||
                      attachment.uploaded_by ||
                      "Unknown"}
                  </p>

                  {attachment.workspace?.name && (
                    <p className="mb-4 mt-1 text-xs text-slate-500">
                      {attachment.workspace.name}
                    </p>
                  )}

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(attachment)}
                      className="button-secondary px-3 py-2 text-sm hover:border-slate-400 hover:bg-white"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(attachment)}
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
        eyebrow="Attachments"
        title={
          editTarget ? `Edit "${editTarget.file_path}"` : "Edit attachment"
        }
        description="Update the file path, uploader, or target record."
        submitLabel="Update Attachment"
        busy={updating}
        onSubmit={handleUpdate}
        onClose={() => setEditTarget(null)}
      >
        <AttachmentFormFields form={editForm} setForm={setEditForm} isEditing />
      </EditModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete attachment?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.file_path}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Attachment"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
