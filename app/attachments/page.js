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
}
