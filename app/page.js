"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const MODULES = [
  {
    eyebrow: "01 · Structure",
    title: "Projects & Milestones",
    description:
      "Group initiatives into dedicated project spaces with target due dates and completion timestamps so delivery checkpoints stay visible.",
  },
  {
    eyebrow: "02 · Execution",
    title: "Tasks & Assignments",
    description:
      "Assign owners, set deadlines, and move deliverables cleanly across Todo, In Progress, and Done stages.",
  },
  {
    eyebrow: "03 · Granularity",
    title: "Actionable Checklists",
    description:
      "Break complex tasks into smaller verifiable steps and track sub-item completion progress in real time.",
  },
  {
    eyebrow: "04 · Organisation",
    title: "Color-Coded Tags",
    description:
      "Categorise work across projects with validated color labels so priorities and workstreams stand out at a glance.",
  },
  {
    eyebrow: "05 · Collaboration",
    title: "Contextual Comments",
    description:
      "Keep discussion threads attached directly to the exact project or task they belong to instead of scattered messages.",
  },
  {
    eyebrow: "06 · Documentation",
    title: "Linked Attachments",
    description:
      "Associate specs, deliverables, and file references directly with tasks and projects alongside uploader records.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "1",
    title: "Sign in to your tenant workspace",
    description:
      "Authenticate with your MyJamJar credentials to unlock your scoped workspace and live API session.",
  },
  {
    step: "2",
    title: "Plan projects, milestones & tasks",
    description:
      "Create projects, map out key milestones, assign tasks to team members, and attach checklists or tags.",
  },
  {
    step: "3",
    title: "Track progress from one dashboard",
    description:
      "Monitor completion rates, overdue tasks, and milestone progress from a unified operations overview.",
  },
];

export default function HomePage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const syncAuth = () => {
      setIsAuthenticated(
        Boolean(window.sessionStorage.getItem("myjamjar_token")),
      );
    };

    syncAuth();
    window.addEventListener("auth-change", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("auth-change", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  return (
    <section className="section-stack space-y-12 py-4">
      {/* Hero Section */}
      <div className="surface-card rounded-[1.5rem] p-7 md:p-11">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="space-y-5">
            <p className="eyebrow">MyJamJar Project Management</p>
            <h1 className="text-4xl font-semibold tracking-tight text-slate-950 md:text-5xl">
              Run every project, milestone, and task from one focused workspace.
            </h1>
            <p className="text-base leading-7 text-slate-600 md:text-lg">
              Built on the MyJamJar REST API, this workspace brings projects,
              assigned tasks, checklists, tags, comments, and file attachments
              together in a fast, clutter-free interface.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className="button-primary px-6 py-3 text-sm hover:button-primary-hover"
                >
                  Open Workspace Dashboard
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="button-primary px-6 py-3 text-sm hover:button-primary-hover"
                >
                  Sign in to Workspace
                </Link>
              )}
              <Link
                href="/about"
                className="button-secondary px-6 py-3 text-sm hover:border-slate-400 hover:bg-white"
              >
                How It Works
              </Link>
            </div>
          </div>

          {/* Static UI Preview Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-slate-50/90 p-5 shadow-inner">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal-700">
                  Live Workspace Preview
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-950">
                  Platform Release v2.0
                </p>
              </div>
              <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200/70">
                75% Complete
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    Finalise API authentication flow
                  </p>
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800">
                    Done
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700">
                    <span className="h-2 w-2 rounded-full bg-blue-600" />
                    Backend
                  </span>
                  <span className="text-[11px] text-slate-400">
                    · 4/4 checklist items
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    Milestone review & QA sign-off
                  </p>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                    In progress
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700">
                    <span className="h-2 w-2 rounded-full bg-orange-500" />
                    Milestone
                  </span>
                  <span className="text-[11px] text-slate-400">
                    · 2 attachments · 5 comments
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    Publish release notes & documentation
                  </p>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    Todo
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Core Modules Section */}
      <div className="space-y-5">
        <div className="space-y-1">
          <p className="eyebrow">Workspace Modules</p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950 md:text-3xl">
            Everything connected across your project lifecycle
          </h2>
          <p className="max-w-2xl text-sm leading-6 text-slate-600">
            Every resource in the MyJamJar API has its own dedicated view with
            searchable relational pickers and instant modal editing.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((item) => (
            <article
              key={item.title}
              className="surface-card rounded-[1rem] p-6"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
                {item.eyebrow}
              </p>
              <h3 className="mt-2 text-lg font-semibold text-slate-950">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </div>

      {/* How It Works Section */}
      <div className="surface-card rounded-[1.25rem] p-7 md:p-9">
        <div className="space-y-1">
          <p className="eyebrow">Getting Started</p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
            Three steps from sign-in to full project visibility
          </h2>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-slate-200/80 bg-white/85 p-5 shadow-xs"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-xs font-bold text-white">
                {item.step}
              </span>
              <h3 className="mt-3 text-base font-semibold text-slate-950">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom CTA Banner */}
      <div className="surface-card flex flex-col items-start justify-between gap-4 rounded-[1rem] p-6 sm:flex-row sm:items-center md:px-8">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">
            {isAuthenticated
              ? "Your workspace session is active."
              : "Ready to manage your team's projects?"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {isAuthenticated
              ? "Jump straight into your live metrics, projects, and task boards."
              : "Sign in with your MyJamJar API credentials to unlock full workspace access."}
          </p>
        </div>

        <Link
          href={isAuthenticated ? "/dashboard" : "/login"}
          className="button-primary shrink-0 px-6 py-2.5 text-sm hover:button-primary-hover"
        >
          {isAuthenticated ? "Go to Dashboard" : "Sign in Now"}
        </Link>
      </div>
    </section>
  );
}
