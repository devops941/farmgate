interface StatusBadgeProps {
  status: string;
  size?: "sm" | "md";
}

const statusColorMap: Record<string, string> = {
  // Green
  confirmed:     "bg-emerald-100 text-[#183C36]",
  approved:      "bg-emerald-100 text-[#183C36]",
  active:        "bg-emerald-100 text-[#183C36]",
  completed:     "bg-emerald-100 text-[#183C36]",
  collected:     "bg-emerald-100 text-[#183C36]",
  verified:      "bg-emerald-100 text-[#183C36]",

  // Yellow / Amber
  pending:        "bg-amber-100 text-amber-800",
  pending_review: "bg-amber-100 text-amber-800",
  scheduled:      "bg-amber-100 text-amber-800",
  planned:        "bg-amber-100 text-amber-800",
  open:           "bg-amber-100 text-amber-800",
  sent:           "bg-amber-100 text-amber-800",

  // Blue
  in_progress:   "bg-blue-100 text-blue-800",
  under_review:  "bg-blue-100 text-blue-800",
  preparing:     "bg-blue-100 text-blue-800",
  ready:         "bg-blue-100 text-blue-800",

  // Red
  cancelled:     "bg-red-100 text-red-800",
  rejected:      "bg-red-100 text-red-800",
  suspended:     "bg-red-100 text-red-800",
  flagged_hidden:"bg-red-100 text-red-800",
  sold_out:      "bg-red-100 text-red-800",

  // Gray
  expired:       "bg-[#F4F0E7] text-[#777F79]",
  archived:      "bg-[#F4F0E7] text-[#777F79]",
  closed:        "bg-[#F4F0E7] text-[#777F79]",

  // Orange
  refunded:      "bg-orange-100 text-orange-800",
  partial:       "bg-orange-100 text-orange-800",
};

function formatLabel(status: string): string {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function StatusBadge({ status, size = "md" }: StatusBadgeProps) {
  const colorClass =
    statusColorMap[status.toLowerCase()] ?? "bg-[#F4F0E7] text-[#777F79]";
  const sizeClass = size === "sm" ? "px-1.5 py-0.5 text-xs" : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center rounded-full font-semibold ${colorClass} ${sizeClass}`}
    >
      {formatLabel(status)}
    </span>
  );
}
