"use client";

import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { Download } from "lucide-react";

const PIE_COLORS = ["#183C36", "#3D956C", "#E18B48", "#5A8F7B", "#9BA49E", "#D65B50"];
interface ReportData {
  summary: {
    totalOrders: number;
    fulfilledOrders: number;
    fulfilledRevenue: number;
    openFlagsCount: number;
  };
  ordersByStatus: { _id: string; count: number; totalAmount: number }[];
  salesTimeline: { _id: string; revenue: number; orders: number }[];
  stockSummary: { _id: string; activeListings: number; remainingStock: number }[];
}

export function AnalyticsPanel({ showStockExport = true }: { showStockExport?: boolean }) {
  const [data, setData] = useState<ReportData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/reports")
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) setData(j.data);
        else setError(true);
      })
      .catch(() => setError(true));
  }, []);

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Unable to load analytics right now. Please refresh the page.
      </div>
    );
  }

  if (!data) {
    return <div className="text-sm text-[#777F79]">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-[#242B28]">Fulfilment & Sales Summary</h2>
        <div className="flex gap-2">
          <a
            href="/api/reports/export?type=orders"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#183C36] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#183C36] hover:bg-[#F4F0E7]"
          >
            <Download className="h-3.5 w-3.5" /> Export Orders CSV
          </a>
          {showStockExport && (
            <a
              href="/api/reports/export?type=stock"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#183C36] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#122e29]"
            >
              <Download className="h-3.5 w-3.5 text-[#E18B48]" /> Export Stock CSV
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-[#777F79]">Total Orders</div>
          <div className="mt-1 text-2xl font-bold text-[#242B28]">
            {data.summary.totalOrders}
          </div>
        </div>
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-[#777F79]">Collected / Fulfilled Orders</div>
          <div className="mt-1 text-2xl font-bold text-[#3D956C]">
            {data.summary.fulfilledOrders}
          </div>
        </div>
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-[#777F79]">Fulfilled Value</div>
          <div className="mt-1 text-2xl font-bold text-[#183C36]">
            ₹{data.summary.fulfilledRevenue.toFixed(2)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-[#242B28]">Orders by Status</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.ordersByStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D7" />
                <XAxis dataKey="_id" tick={{ fill: "#777F79", fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: "#777F79", fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#183C36" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-[#242B28]">
            Fulfilled Sales Over Time
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.salesTimeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D7" />
                <XAxis dataKey="_id" tick={{ fill: "#777F79", fontSize: 12 }} />
                <YAxis tick={{ fill: "#777F79", fontSize: 12 }} />
                <Tooltip
                  formatter={(value: number) => [`₹${Number(value).toFixed(2)}`, "Revenue"]}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#E18B48"
                  strokeWidth={2}
                  fill="#E18B48"
                  fillOpacity={0.22}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-[#242B28]">
            Order Value Distribution by Status
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.ordersByStatus}
                  dataKey="totalAmount"
                  nameKey="_id"
                  cx="50%"
                  cy="50%"
                  outerRadius={82}
                  label={({ _id }) => String(_id)}
                >
                  {data.ordersByStatus.map((entry, idx) => (
                    <Cell
                      key={entry._id}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [`₹${Number(value).toFixed(2)}`, "Value"]}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {data.stockSummary.length > 0 && (
          <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-sm font-semibold text-[#242B28]">
              Active Stock &amp; Listings by Unit
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.stockSummary}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D7" />
                  <XAxis dataKey="_id" tick={{ fill: "#777F79", fontSize: 12 }} />
                  <YAxis tick={{ fill: "#777F79", fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="activeListings"
                    name="Active Listings"
                    fill="#3D956C"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="remainingStock"
                    name="Remaining Stock"
                    fill="#E18B48"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
