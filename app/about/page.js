import Link from "next/link";

const ARCHITECTURE_PILLARS = [
  {
    title: "Next.js App Router",
    copy: "Dedicated file-based routes for every resource collection alongside dynamic [id] detail views and a responsive navigation shell.",
  },
  {
    title: "MyJamJar REST API",
    copy: "Session-authenticated Bearer token workflows, multi-tenant workspace scoping, and optimistic queue polling for asynchronous 202 writes.",
  },
  {
    title: "Consistent UI Patterns",
    copy: "Reusable modal editing and confirmation dialogs, paginated searchable foreign-key dropdowns, and Tailwind CSS styling.",
  },
];

const MANAGED_RESOURCES = [
  { name: "Projects", detail: "Top-level initiatives and descriptions" },
  { name: "Tasks", detail: "Assigned deliverables with status & due dates" },
  { name: "Checklist Items", detail: "Granular completion steps per task" },
  { name: "Milestones", detail: "Key project deadlines and completion logs" },
  { name: "Tags", detail: "Color-coded labels synced across tasks" },
  { name: "Attachments", detail: "File paths linked to projects or tasks" },
  { name: "Comments", detail: "Threaded updates on projects and tasks" },
];

export default function About() {
  return (
    <section className="section-stack space-y-8 py-4">
      <div className="surface-card rounded-[1.25rem] px-6 py-10 md:px-10 md:py-12">
        <div className="max-w-3xl space-y-6">
          <p className="eyebrow">About the Platform</p>
          <div className="space-y-4">
            <h1 className="text-4xl font-semibold tracking-tight text-slate-950 md:text-5xl">
              A structured project management frontend built on the MyJamJar
              API.
            </h1>
            <p className="text-lg leading-8 text-slate-600">
              Designed as an operational workspace for NMTAFE AT3, this
              application connects modern Next.js App Router patterns to a
              multi-tenant Laravel REST API providing authenticated teams with
              full CRUD control over projects, tasks, milestones, and supporting
              records.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {ARCHITECTURE_PILLARS.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200/80 bg-white/85 p-5 shadow-xs"
              >
                <h2 className="text-sm font-semibold text-slate-950">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {item.copy}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Managed Collections Overview */}
      <div className="surface-card rounded-[1.25rem] px-6 py-8 md:px-10">
        <div className="space-y-2">
          <p className="eyebrow">API Coverage</p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
            Supported workspace resources
          </h2>
          <p className="max-w-2xl text-sm leading-6 text-slate-600">
            Authenticated users can inspect live statistics on the dashboard or
            manage each collection individually through its dedicated route.
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MANAGED_RESOURCES.map((resource) => (
            <div
              key={resource.name}
              className="rounded-xl border border-slate-200/80 bg-white/85 p-4"
            >
              <p className="text-sm font-semibold text-slate-950">
                {resource.name}
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                {resource.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-slate-200/70 pt-6">
          <Link
            href="/"
            className="button-secondary px-5 py-2.5 text-sm hover:border-slate-400 hover:bg-white"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </section>
  );
}
