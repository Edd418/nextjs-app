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
