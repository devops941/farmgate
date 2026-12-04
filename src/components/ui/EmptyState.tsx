import { ReactNode } from "react";
import Link from "next/link";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  actionHref?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  actionHref,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
      {icon && (
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#F4F0E7] text-[#777F79]">
          {icon}
        </div>
      )}

      <h3 className="text-base font-semibold text-[#242B28]">{title}</h3>

      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-[#777F79]">{description}</p>
      )}

      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-5 rounded-lg bg-[#183C36] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#183C36] focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
        >
          {action.label}
        </button>
      )}

      {!action && actionHref && (
        <Link
          href={actionHref}
          className="mt-5 inline-block rounded-lg bg-[#183C36] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#183C36] focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
        >
          {/* label would need to be part of href usage; use action prop for custom labels */}
          Go
        </Link>
      )}
    </div>
  );
}
