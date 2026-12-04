"use client";

import { ReactNode } from "react";

interface KpiCardTrend {
  value: number;
  label: string;
  positive?: boolean;
}

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  trend?: KpiCardTrend;
  color?: "green" | "blue" | "orange" | "red" | "purple";
  loading?: boolean;
}

const colorMap: Record<
  NonNullable<KpiCardProps["color"]>,
  { bg: string; text: string; iconBg: string }
> = {
  green:  { bg: "bg-[#F4F0E7]",  text: "text-[#183C36]", iconBg: "bg-emerald-100"  },
  blue:   { bg: "bg-blue-50",     text: "text-blue-700",    iconBg: "bg-blue-100"     },
  orange: { bg: "bg-orange-50",   text: "text-orange-700",  iconBg: "bg-orange-100"   },
  red:    { bg: "bg-red-50",      text: "text-red-700",     iconBg: "bg-red-100"      },
  purple: { bg: "bg-purple-50",   text: "text-purple-700",  iconBg: "bg-purple-100"   },
};

export function KpiCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  color = "green",
  loading = false,
}: KpiCardProps) {
  const palette = colorMap[color];

  if (loading) {
    return (
      <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between">
          <div className="animate-pulse space-y-2 flex-1">
            <div className="h-3.5 w-24 rounded bg-slate-200" />
            <div className="h-7 w-32 rounded bg-slate-200" />
            <div className="h-3 w-20 rounded bg-slate-200" />
          </div>
          <div className="animate-pulse h-10 w-10 rounded-lg bg-slate-200" />
        </div>
        <div className="mt-4 animate-pulse h-3 w-28 rounded bg-slate-200" />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-[#777F79]">{title}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[#242B28]">
            {value}
          </p>
          {subtitle && (
            <p className="mt-0.5 truncate text-xs text-[#777F79]">{subtitle}</p>
          )}
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${palette.iconBg} ${palette.text}`}
        >
          {icon}
        </div>
      </div>

      {trend && (
        <div className="mt-4 flex items-center gap-1.5 text-xs font-medium">
          <span
            className={
              trend.positive === false
                ? "text-red-500"
                : trend.positive === true
                  ? "text-[#E18B48]"
                  : "text-[#777F79]"
            }
          >
            {trend.positive === true ? "↑" : trend.positive === false ? "↓" : "→"}{" "}
            {Math.abs(trend.value)}%
          </span>
          <span className="text-[#777F79]">{trend.label}</span>
        </div>
      )}
    </div>
  );
}
