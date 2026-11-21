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
