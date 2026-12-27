import React, { useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import "./pagination.css";

export function usePagination(rows, label, filters = [], enabled = true) {
  const top = useRef(null);
  const key = JSON.stringify(filters);
  const [state, setState] = useState({ key, page: 1, size: 10 });
  const { size } = state;
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const page = key === state.key ? Math.min(pages, state.page) : 1;
  if (state.key !== key || state.page !== page) setState({ key, page, size });
  if (!enabled || !rows.length) return { top, items: rows, controls: null };
  const start = (page - 1) * size;
  const first = Math.max(1, Math.min(page - 1, pages - 2));
  function move(next, limit = size) {
    setState({ key, page: next, size: limit });
    requestAnimationFrame(() => {
      if (top.current?.getBoundingClientRect().top < 0)
        top.current.scrollIntoView({ block: "start" });
    });
  }
  const controls = (
    <div
      role="navigation"
      aria-label={label + " pagination"}
      className="listPager"
    >
      <span aria-live="polite">
        {start + 1}&ndash;{Math.min(rows.length, start + size)} of {rows.length}
      </span>
      <label>
        Per page
        <select
          aria-label={label + " per page"}
          value={size}
          onChange={(e) => move(1, Number(e.target.value))}
        >
          {[5, 10, 20, 50].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <div>
        <button
          type="button"
          aria-label="First page"
          disabled={page === 1}
          onClick={() => move(1)}
        >
          <ChevronsLeft />
        </button>
        <button
          type="button"
          aria-label="Previous page"
          disabled={page === 1}
          onClick={() => move(page - 1)}
        >
          <ChevronLeft />
        </button>
        {Array.from({ length: Math.min(3, pages) }, (_, i) => first + i).map(
          (n) => (
            <button
              type="button"
              key={n}
              aria-label={"Page " + n}
              aria-current={n === page ? "page" : undefined}
              onClick={() => move(n)}
            >
              {n}
            </button>
          ),
        )}
        <button
          type="button"
          aria-label="Next page"
          disabled={page === pages}
          onClick={() => move(page + 1)}
        >
          <ChevronRight />
        </button>
        <button
          type="button"
          aria-label="Last page"
          disabled={page === pages}
          onClick={() => move(pages)}
        >
          <ChevronsRight />
        </button>
      </div>
    </div>
  );
  return { items: rows.slice(start, start + size), controls, top };
}
