"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import api, { apiError, pollForSync, responseItems } from "@/lib/api";
import ConfirmModal from "../components/ConfirmModal";
import EditModal from "../components/EditModal";
import { ForeignKeySelect } from "../components/RelationSelects";

const DEFAULT_WORKSPACE_ID =
  process.env.NEXT_PUBLIC_WORKSPACE_ID || "tenant-pm-042";

const initialForm = {
  project_id: "",
  workspace_id: DEFAULT_WORKSPACE_ID,
  title: "",
  description: "",
  due_date: "",
  completed_at: "",
};

function MilestoneFormFields({ form, setForm }) {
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
        <label className="text-sm font-medium text-slate-700">
          Workspace ID
        </label>
        <input
          type="text"
          value={form.workspace_id}
          readOnly
          required
          className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-sm text-slate-600"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Title</label>
        <input
          type="text"
          placeholder="Enter milestone title"
          value={form.title}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, title: e.target.value }))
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
          placeholder="Describe the milestone (optional)"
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
          <label className="text-sm font-medium text-slate-700">Due Date</label>
          <input
            type="date"
            value={form.due_date}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, due_date: e.target.value }))
            }
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            required
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">
            Completed At
          </label>
          <input
            type="datetime-local"
            value={form.completed_at}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, completed_at: e.target.value }))
            }
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          />
        </div>
      </div>
    </>
  );
}
