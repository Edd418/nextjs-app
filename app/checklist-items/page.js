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
