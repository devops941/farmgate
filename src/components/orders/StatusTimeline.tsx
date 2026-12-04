"use client";

import { CheckCircle2, Clock, XCircle } from "lucide-react";

export interface HistoryEntry {
  status: string;
  note?: string;
  changedByRole: string;
  changedAt: string;
}

export function StatusTimeline({ history }: { history: HistoryEntry[] }) {
  if (!history || history.length === 0) return null;

  return (
    <div className="mt-3 space-y-2 border-l-2 border-[#E4E0D7] pl-4">
      {history.map((entry, idx) => (
        <div key={idx} className="relative text-xs text-[#777F79]">
          <div className="flex items-center gap-1.5 font-semibold text-[#242B28]">
            {entry.status === "cancelled" ? (
              <XCircle className="h-3.5 w-3.5 text-[#D65B50]" />
            ) : entry.status === "collected" || entry.status === "completed" ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#3D956C]" />
            ) : (
              <Clock className="h-3.5 w-3.5 text-[#E5A343]" />
            )}
            <span className="capitalize">{entry.status}</span>
            <span className="font-normal text-[#777F79]">
              • {new Date(entry.changedAt).toLocaleString()} ({entry.changedByRole})
            </span>
          </div>
          {entry.note && <p className="mt-0.5 text-[#777F79]">{entry.note}</p>}
        </div>
      ))}
    </div>
  );
}
