"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { logout } from "@/lib/api";

const PUBLIC_ROUTES = ["/", "/about", "/login"];

const GUEST_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
];

const AUTH_LINKS = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/users", label: "Users" },
  { href: "/projects", label: "Projects" },
  { href: "/tasks", label: "Tasks" },
  { href: "/checklist-items", label: "Checklist Items" },
  { href: "/milestones", label: "Milestones" },
  { href: "/tags", label: "Tags" },
  { href: "/attachments", label: "Attachments" },
  { href: "/comments", label: "Comments" },
  { href: "/about", label: "About" },
];

const subscribeAuth = (callback) => {
  window.addEventListener("auth-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("auth-change", callback);
    window.removeEventListener("storage", callback);
  };
};

const getTokenSnapshot = () =>
  window.sessionStorage.getItem("myjamjar_token") || "";

const getUserSnapshot = () =>
  window.sessionStorage.getItem("myjamjar_user") || "";

function BrandMark() {
  return (
    <Link href="/" className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-sm font-bold text-white shadow-lg shadow-teal-950/15">
        AT3
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[11px] font-semibold uppercase tracking-[0.2em] text-teal-700">
          NMTAFE Project
        </span>
        <span className="block truncate text-base font-semibold text-slate-950">
          Next.js Frontend
        </span>
      </span>
    </Link>
  );
}

function NavList({ links, pathname, onNavigate }) {
  return (
    <nav
      className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      aria-label="Primary"
    >
      {links.map((link) => {
        const isExact = link.href === "/" || link.href === "/dashboard";
        const isActive = isExact
          ? pathname === link.href
          : pathname === link.href || pathname.startsWith(`${link.href}/`);

        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
              isActive
                ? "bg-teal-50 font-semibold text-teal-900 ring-1 ring-teal-200/80"
                : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-950"
            }`}
          >
            <span>{link.label}</span>
            {isActive && (
              <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarAuthFooter({
  isAuthenticated,
  user,
  signingOut,
  onSignOut,
  onNavigate,
}) {
  return (
    <div className="border-t border-slate-200/70 p-4">
      {isAuthenticated ? (
        <div className="space-y-3">
          {user && (
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <p className="truncate text-xs font-semibold text-slate-900">
                {user.name || "Signed in"}
              </p>
              {user.email && (
                <p className="truncate text-[11px] text-slate-500">
                  {typeof user.email === "object"
                    ? user.email.address
                    : user.email}
                </p>
              )}
            </div>
          )}
          <button
            type="button"
            disabled={signingOut}
            onClick={onSignOut}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800 disabled:opacity-50"
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      ) : (
        <Link
          href="/login"
          onClick={onNavigate}
          className="button-primary block w-full text-center text-sm hover:button-primary-hover"
        >
          Sign in
        </Link>
      )}
    </div>
  );
}

export default function SidebarLayout({ children }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const loggingOutRef = useRef(false);

  const [openForPath, setOpenForPath] = useState(null);
  const [signingOut, setSigningOut] = useState(false);

  const token = useSyncExternalStore(
    subscribeAuth,
    getTokenSnapshot,
    () => null,
  );
  const rawUser = useSyncExternalStore(
    subscribeAuth,
    getUserSnapshot,
    () => "",
  );

  const authChecked = token !== null;
  const isAuthenticated = Boolean(token);

  const user = useMemo(() => {
    if (!rawUser) return null;
    try {
      return JSON.parse(rawUser);
    } catch {
      return null;
    }
  }, [rawUser]);

  const normalizedPath =
    pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const isPublicRoute = PUBLIC_ROUTES.includes(normalizedPath);
  const mobileOpen = openForPath === normalizedPath;

  useEffect(() => {
    if (
      authChecked &&
      !isAuthenticated &&
      !isPublicRoute &&
      !loggingOutRef.current
    ) {
      router.replace("/login");
    }
  }, [authChecked, isAuthenticated, isPublicRoute, router]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpenForPath(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const handleSignOut = async () => {
    loggingOutRef.current = true;
    setSigningOut(true);
    try {
      await logout();
      setOpenForPath(null);
      router.replace("/");
    } finally {
      setSigningOut(false);
      loggingOutRef.current = false;
    }
  };

  const navLinks = isAuthenticated ? AUTH_LINKS : GUEST_LINKS;

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200/80 lg:bg-white/80 lg:backdrop-blur-xl">
        <div className="border-b border-slate-200/70 px-5 py-5">
          <BrandMark />
        </div>
        <NavList links={navLinks} pathname={normalizedPath} />
        <SidebarAuthFooter
          isAuthenticated={isAuthenticated}
          user={user}
          signingOut={signingOut}
          onSignOut={handleSignOut}
        />
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/80 px-4 py-3 backdrop-blur-xl lg:hidden">
        <BrandMark />
        <button
          type="button"
          onClick={() =>
            setOpenForPath((prev) =>
              prev === normalizedPath ? null : normalizedPath,
            )
          }
          aria-expanded={mobileOpen}
          aria-controls="mobile-sidebar"
          aria-label={
            mobileOpen ? "Close navigation menu" : "Open navigation menu"
          }
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-950"
        >
          {mobileOpen ? (
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          ) : (
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          )}
        </button>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            onClick={() => setOpenForPath(null)}
          />
          <aside
            id="mobile-sidebar"
            className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-4">
              <BrandMark />
              <button
                type="button"
                onClick={() => setOpenForPath(null)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-950"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <NavList
              links={navLinks}
              pathname={normalizedPath}
              onNavigate={() => setOpenForPath(null)}
            />
            <SidebarAuthFooter
              isAuthenticated={isAuthenticated}
              user={user}
              signingOut={signingOut}
              onSignOut={handleSignOut}
              onNavigate={() => setOpenForPath(null)}
            />
          </aside>
        </div>
      )}

      {/* Main Content + Pinned Bottom Footer */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        <main className="page-shell w-full flex-1 py-8 md:py-12">
          {!isPublicRoute && !authChecked ? (
            <div className="flex min-h-[40vh] items-center justify-center text-sm text-slate-500">
              Checking workspace access...
            </div>
          ) : !isPublicRoute && !isAuthenticated ? (
            <div className="mx-auto flex min-h-[40vh] max-w-md flex-col items-center justify-center gap-4 text-center">
              <p className="text-sm text-slate-600">
                Sign in to access this workspace page.
              </p>
              <Link
                href="/login"
                className="button-primary px-5 py-2.5 text-sm hover:button-primary-hover"
              >
                Go to Sign in
              </Link>
            </div>
          ) : (
            children
          )}
        </main>

        <footer className="mt-auto border-t border-slate-200/70 bg-white/60 backdrop-blur-xl">
          <div className="page-shell py-5 text-center text-sm text-slate-500">
            © 2026 <strong className="text-slate-700">AT3 Next.js App</strong>.
          </div>
        </footer>
      </div>
    </div>
  );
}
