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
