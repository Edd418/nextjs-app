"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiError, login, saveAuthSession } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    email: "",
    password: "",
    workspace_type: "project_management",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.sessionStorage.getItem("myjamjar_token")) {
      router.replace("/dashboard");
    }
  }, [router]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.email || !form.password) {
      setError("Email and password are required.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const body = await login(form);
      const token = body.token || body.access_token || body.data?.token;
      if (!token) {
        throw new Error("The login response did not contain a Bearer token.");
      }

      saveAuthSession(
        token,
        body.user || body.data?.user || { email: form.email },
      );
      router.push("/dashboard");
    } catch (requestError) {
      setError(apiError(requestError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-md py-8">
      <div className="surface-card rounded-[1rem] p-6 md:p-8">
        <p className="eyebrow">MyJamJar Authentication</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
          Sign in to your workspace
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Enter your Project Management API credentials to authenticate your
          session.
        </p>

        {error && (
          <div
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            role="alert"
          >
            <p className="font-semibold">Sign-in failed</p>
            <p>{error}</p>
          </div>
        )}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Email</label>
            <input
              type="email"
              placeholder="student@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              required
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              type="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              required
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">
              Workspace type
            </label>
            <select
              value={form.workspace_type}
              onChange={(e) =>
                setForm({ ...form, workspace_type: e.target.value })
              }
              className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            >
              <option value="project_management">Project management</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="button-primary w-full hover:button-primary-hover disabled:opacity-50"
          >
            {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Want to learn more about this workspace first?{" "}
          <Link
            href="/about"
            className="font-semibold text-teal-700 hover:underline"
          >
            Read the overview
          </Link>
        </p>
      </div>
    </section>
  );
}
