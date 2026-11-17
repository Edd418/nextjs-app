"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import api, { responseItems, responseMeta } from "@/lib/api";

const displayName = (item) =>
  item.name ||
  item.title ||
  item.label ||
  item.content ||
  item.original_name ||
  item.email?.address ||
  item.email ||
  `Record ${item.id}`;

function usePaginatedRelation(relation, open, page, search) {
  const [pageData, setPageData] = useState({ items: [], hasNext: false });
  const [allCache, setAllCache] = useState({ relation: "", items: null });
  const [cachedById, setCachedById] = useState({});
  const [loading, setLoading] = useState(false);

  const query = search.trim().toLowerCase();

  useEffect(() => {
    if (!open || !relation) return;

    if (
      query &&
      allCache.relation === relation &&
      Array.isArray(allCache.items)
    ) {
      return;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        if (query) {
          const collected = [];
          let currentPage = 1;
          const maxPages = 10;

          while (currentPage <= maxPages) {
            const response = await api.get(`/${relation}`, {
              params: {
                page: currentPage,
                per_page: 100,
                _t: Date.now(),
              },
            });
            if (!active) return;

            const meta = responseMeta(response);
            const batch = responseItems(response);
            collected.push(...batch);

            const total = Number(meta.total ?? meta.total_count);
            const lastPage = Number(meta.last_page ?? meta.lastPage);
            const more =
              typeof meta.has_more_pages === "boolean"
                ? meta.has_more_pages
                : lastPage
                  ? currentPage < lastPage
                  : Number.isFinite(total)
                    ? currentPage * 100 < total
                    : batch.length >= 100;

            if (!more || batch.length === 0) break;
            currentPage += 1;
          }

          if (!active) return;
          setAllCache({ relation, items: collected });
          setCachedById((prev) => {
            const next = { ...prev };
            collected.forEach((item) => {
              if (item?.id) next[String(item.id)] = item;
            });
            return next;
          });
        } else {
          const response = await api.get(`/${relation}`, {
            params: {
              page,
              per_page: 10,
              _t: Date.now(),
            },
          });
          if (!active) return;

          const meta = responseMeta(response);
          const rawItems = responseItems(response);
          const total = Number(meta.total ?? meta.total_count);
          const lastPage = Number(meta.last_page ?? meta.lastPage);
          const more =
            typeof meta.has_more_pages === "boolean"
              ? meta.has_more_pages
              : lastPage
                ? page < lastPage
                : Number.isFinite(total)
                  ? page * 10 < total
                  : rawItems.length >= 10;

          setPageData({ items: rawItems, hasNext: more });
          setCachedById((prev) => {
            const next = { ...prev };
            rawItems.forEach((item) => {
              if (item?.id) next[String(item.id)] = item;
            });
            return next;
          });
        }
      } catch {
        if (active && !query) {
          setPageData({ items: [], hasNext: false });
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [relation, open, page, query, allCache]);

  const { visibleOptions, hasNext } = useMemo(() => {
    if (!query) {
      return { visibleOptions: pageData.items, hasNext: pageData.hasNext };
    }

    const pool =
      allCache.relation === relation && Array.isArray(allCache.items)
        ? allCache.items
        : pageData.items;

    const filtered = pool.filter((item) => {
      const name = String(displayName(item)).toLowerCase();
      const id = String(item.id ?? "").toLowerCase();
      return name.includes(query) || id.includes(query);
    });

    const pageSize = 10;
    const start = (page - 1) * pageSize;

    return {
      visibleOptions: filtered.slice(start, start + pageSize),
      hasNext: start + pageSize < filtered.length,
    };
  }, [query, pageData, allCache, relation, page]);

  return { visibleOptions, cachedById, hasNext, loading };
}

function useFloatingDropdown(open, triggerRef, popoverRef, onClose) {
  const [coords, setCoords] = useState(null);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const estimatedHeight = 310;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    setCoords({
      left: rect.left,
      width: rect.width,
      ...(openUpward
        ? { bottom: window.innerHeight - rect.top + 6, top: "auto" }
        : { top: rect.bottom + 6, bottom: "auto" }),
    });
  }, [triggerRef]);

  useEffect(() => {
    if (!open) return;

    const frameId = window.requestAnimationFrame(updatePosition);

    const handleClickOutside = (event) => {
      if (
        !triggerRef.current?.contains(event.target) &&
        !popoverRef.current?.contains(event.target)
      ) {
        onClose();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, triggerRef, popoverRef, onClose, updatePosition]);

  return open ? coords : null;
}

function ForeignKeySelectInner({ field, relation, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const searchInputRef = useRef(null);

  const close = useCallback(() => setOpen(false), []);
  const coords = useFloatingDropdown(open, triggerRef, popoverRef, close);
  const { visibleOptions, cachedById, hasNext, loading } = usePaginatedRelation(
    relation,
    open,
    page,
    search,
  );

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => searchInputRef.current?.focus(), 0);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const selectedItem = value ? cachedById[String(value)] : null;
  const placeholder = `Select ${(field?.key || relation).replaceAll("_", " ")}`;

  return (
    <div className="relative">
      <input
        type="text"
        tabIndex={-1}
        aria-hidden="true"
        required={Boolean(field?.required)}
        value={value ?? ""}
        onChange={() => {}}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0 opacity-0"
      />

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-left text-sm transition hover:border-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
      >
        <div className="min-w-0 flex-1">
          {value ? (
            <div className="truncate">
              <span className="font-medium text-slate-950">
                {selectedItem ? displayName(selectedItem) : "Selected record"}
              </span>
              <span className="ml-2 font-mono text-xs text-slate-500">
                {value}
              </span>
            </div>
          ) : (
            <span className="text-slate-400">{placeholder}</span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {value && !field?.required && (
            <span
              role="button"
              tabIndex={0}
              onClick={(event) => {
                event.stopPropagation();
                onChange("");
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.stopPropagation();
                  onChange("");
                }
              }}
              className="rounded px-1 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              title="Clear selection"
            >
              &times;
            </span>
          )}
          <svg
            className={`h-4 w-4 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </div>
      </button>

      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: "fixed",
              left: coords.left,
              width: coords.width,
              top: coords.top,
              bottom: coords.bottom,
            }}
            className="z-[60] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="border-b border-slate-100 bg-slate-50/70 p-2">
              <input
                ref={searchInputRef}
                type="text"
                placeholder={`Search ${relation} by name or ID...`}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
            </div>

            <div className="max-h-52 divide-y divide-slate-100 overflow-y-auto">
              {loading ? (
                <p className="px-3 py-6 text-center text-xs text-slate-500">
                  Loading {relation}...
                </p>
              ) : visibleOptions.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-slate-500">
                  No matching {relation} found.
                </p>
              ) : (
                visibleOptions.map((item) => {
                  const isSelected = String(item.id) === String(value);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onChange(item.id);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition ${
                        isSelected
                          ? "bg-teal-50 text-teal-950"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {displayName(item)}
                        </p>
                        <p className="truncate font-mono text-[11px] text-slate-500">
                          {item.id}
                        </p>
                      </div>
                      {isSelected && (
                        <span className="shrink-0 text-xs font-semibold text-teal-700">
                          Selected
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-xs text-slate-600">
              <span>Page {page}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page === 1 || loading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="rounded border border-slate-200 bg-white px-2 py-1 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!hasNext || loading}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded border border-slate-200 bg-white px-2 py-1 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export function ForeignKeySelect(props) {
  return <ForeignKeySelectInner key={props.relation} {...props} />;
}

export function ForeignKeyMultiSelect({ relation, value = [], onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const searchInputRef = useRef(null);

  const close = useCallback(() => setOpen(false), []);
  const coords = useFloatingDropdown(open, triggerRef, popoverRef, close);
  const { visibleOptions, cachedById, hasNext, loading } = usePaginatedRelation(
    relation,
    open,
    page,
    search,
  );

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => searchInputRef.current?.focus(), 0);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const selectedIds = Array.isArray(value) ? value : [];

  const toggleId = (id) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm transition hover:border-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
      >
        <div className="flex flex-1 flex-wrap gap-1.5">
          {selectedIds.length === 0 ? (
            <span className="text-slate-400">Select {relation}...</span>
          ) : (
            selectedIds.map((id) => {
              const match = cachedById[String(id)];
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800"
                >
                  {match?.color && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: match.color }}
                    />
                  )}
                  <span>{match ? displayName(match) : id}</span>
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleId(id);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.stopPropagation();
                        toggleId(id);
                      }
                    }}
                    className="ml-0.5 text-teal-600 hover:text-teal-950"
                  >
                    &times;
                  </span>
                </span>
              );
            })
          )}
        </div>

        <svg
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: "fixed",
              left: coords.left,
              width: coords.width,
              top: coords.top,
              bottom: coords.bottom,
            }}
            className="z-[60] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="border-b border-slate-100 bg-slate-50/70 p-2">
              <input
                ref={searchInputRef}
                type="text"
                placeholder={`Search ${relation} by name or ID...`}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
            </div>

            <div className="max-h-52 divide-y divide-slate-100 overflow-y-auto">
              {loading ? (
                <p className="px-3 py-6 text-center text-xs text-slate-500">
                  Loading {relation}...
                </p>
              ) : visibleOptions.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-slate-500">
                  No matching {relation} found.
                </p>
              ) : (
                visibleOptions.map((item) => {
                  const checked = selectedIds.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 transition ${
                        checked ? "bg-teal-50/70" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleId(item.id)}
                          className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-500"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {item.color && (
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-300"
                                style={{ backgroundColor: item.color }}
                              />
                            )}
                            <p className="truncate text-sm font-medium text-slate-900">
                              {displayName(item)}
                            </p>
                          </div>
                          <p className="truncate font-mono text-[11px] text-slate-500">
                            {item.id}
                          </p>
                        </div>
                      </div>
                    </label>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-xs text-slate-600">
              <span>
                Page {page} &middot; {selectedIds.length} selected
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page === 1 || loading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="rounded border border-slate-200 bg-white px-2 py-1 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!hasNext || loading}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded border border-slate-200 bg-white px-2 py-1 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
