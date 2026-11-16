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
