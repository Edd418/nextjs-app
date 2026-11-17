"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import api, { apiError, pollForSync, responseItems } from "@/lib/api";
import ConfirmModal from "../components/ConfirmModal";
import EditModal from "../components/EditModal";
import {
  ForeignKeyMultiSelect,
  ForeignKeySelect,
} from "../components/RelationSelects";

const initialForm = {
  project_id: "",
  name: "",
  description: "",
  status: "todo",
  due_date: "",
  assigned_to: "",
  tag_ids: [],
};

function TaskFormFields({ form, setForm }) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Project</label>
        <ForeignKeySelect
          field={{ key: "project_id", required: true }}
          relation="projects"
          value={form.project_id}
          onChange={(val) => setForm((prev) => ({ ...prev, project_id: val }))}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Task Name</label>
        <input
          type="text"
          placeholder="Enter task name"
          value={form.name}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, name: e.target.value }))
          }
          className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          required
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">
          Description
        </label>
        <textarea
          placeholder="Describe the task (optional)"
          value={form.description}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, description: e.target.value }))
          }
          className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          rows="3"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Status</label>
          <select
            value={form.status}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, status: e.target.value }))
            }
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
            required
          >
            <option value="todo">Todo</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Due Date</label>
          <input
            type="date"
            value={form.due_date}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, due_date: e.target.value }))
            }
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
            required
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">
          Assigned To
        </label>
        <ForeignKeySelect
          field={{ key: "assigned_to", required: true }}
          relation="users"
          value={form.assigned_to}
          onChange={(val) => setForm((prev) => ({ ...prev, assigned_to: val }))}
        />
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-slate-700">Tags</span>
        <ForeignKeyMultiSelect
          relation="tags"
          value={form.tag_ids}
          onChange={(val) => setForm((prev) => ({ ...prev, tag_ids: val }))}
        />
      </div>
    </>
  );
}
