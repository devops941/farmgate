"use client";

import { ReactNode, useState } from "react";

export interface Column<T> {
  key: string;
  header: string;
  render?: (value: unknown, row: T) => ReactNode;
  sortable?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  emptyMessage?: string;
  emptyIcon?: ReactNode;
  actions?: (row: T) => ReactNode;
}

function getCellValue<T>(row: T, key: string): unknown {
  return (row as Record<string, unknown>)[key];
}

export function DataTable<T extends { id?: string | number }>({
  columns,
  data,
  loading = false,
  emptyMessage = "No data found.",
  emptyIcon,
  actions,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  function handleSort(key: string) {
    if (sortKey === key) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  }

  const sortedData = [...data].sort((a, b) => {
    if (!sortKey) return 0;
    const aVal = getCellValue(a, sortKey);
    const bVal = getCellValue(b, sortKey);
    if (aVal === bVal) return 0;
    if (aVal === null || aVal === undefined) return 1;
    if (bVal === null || bVal === undefined) return -1;
    const cmp = String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
    return sortAsc ? cmp : -cmp;
  });

  const colCount = columns.length + (actions ? 1 : 0);

  return (
    <div className="overflow-hidden rounded-xl border border-[#E4E0D7] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-full text-sm">
          {/* Sticky header */}
          <thead className="sticky top-0 z-10 bg-[#F4F0E7]">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`whitespace-nowrap border-b border-[#E4E0D7] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#777F79] ${
                    col.sortable ? "cursor-pointer select-none hover:text-[#242B28]" : ""
                  }`}
                  onClick={col.sortable ? () => handleSort(col.key) : undefined}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.header}
                    {col.sortable && sortKey === col.key && (
                      <span className="text-[#E18B48]">{sortAsc ? "↑" : "↓"}</span>
                    )}
                    {col.sortable && sortKey !== col.key && (
                      <span className="text-slate-300">↕</span>
                    )}
                  </span>
                </th>
              ))}
              {actions && (
                <th
                  scope="col"
                  className="border-b border-[#E4E0D7] px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-[#777F79]"
                >
                  Actions
                </th>
              )}
            </tr>
          </thead>

          <tbody>
            {loading
              ? Array.from({ length: 5 }).map((_, rowIdx) => (
                  <tr
                    key={`skel-${rowIdx}`}
                    className={rowIdx % 2 === 1 ? "bg-[#F4F0E7]/60" : "bg-white"}
                  >
                    {Array.from({ length: colCount }).map((_, colIdx) => (
                      <td key={colIdx} className="px-4 py-3">
                        <div
                          className="animate-pulse h-3 rounded bg-slate-200"
                          style={{ width: `${55 + ((rowIdx + colIdx) % 4) * 10}%` }}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              : sortedData.length === 0
                ? (
                  <tr>
                    <td colSpan={colCount} className="px-4 py-14 text-center">
                      <div className="flex flex-col items-center gap-2 text-[#777F79]">
                        {emptyIcon && (
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F4F0E7]">
                            {emptyIcon}
                          </div>
                        )}
                        <span className="text-sm font-medium">{emptyMessage}</span>
                      </div>
                    </td>
                  </tr>
                )
                : sortedData.map((row, rowIdx) => (
                  <tr
                    key={
                      row.id !== undefined
                        ? String(row.id)
                        : `row-${rowIdx}`
                    }
                    className={`transition-colors hover:bg-[#F4F0E7]/40 ${
                      rowIdx % 2 === 1 ? "bg-[#F4F0E7]/50" : "bg-white"
                    }`}
                  >
                    {columns.map((col) => {
                      const raw = getCellValue(row, col.key);
                      return (
                        <td
                          key={col.key}
                          className="whitespace-nowrap px-4 py-3 text-[#777F79]"
                        >
                          {col.render ? col.render(raw, row) : String(raw ?? "")}
                        </td>
                      );
                    })}
                    {actions && (
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {actions(row)}
                      </td>
                    )}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
