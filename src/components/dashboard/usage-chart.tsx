"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState, useEffect, useMemo } from "react";
import { Download } from "lucide-react";

interface UsageDataPoint {
  date: string;
  usage: number;
}

interface UsageChartProps {
  normalizedData?: Array<{ date: string; usage: number }>;
}

export default function UsageChart({ normalizedData }: UsageChartProps) {
  // Convert bytes to GB and format dates
  const processedData = useMemo(() => {
    if (!normalizedData || normalizedData.length === 0) {
      return [];
    }

    return normalizedData.map((item) => {
      const usageInGB = item.usage / (1024 * 1024 ); // Convert bytes to GB
      const dateObj = new Date(item.date);
      const formattedDate = dateObj.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
      });

      return {
        date: formattedDate,
        usage: parseFloat(usageInGB.toFixed(2)),
      };
    });
  }, [normalizedData]);

  // Calculate dynamic Y-axis domain
  const yAxisDomain = useMemo(() => {
    if (processedData.length === 0) return [0, 8];

    const maxUsage = Math.max(...processedData.map((d) => d.usage));
    const roundedMax = Math.ceil(maxUsage * 1.2); // Add 20% padding
    return [0, Math.max(roundedMax, 2)]; // Minimum of 2 GB for better visualization
  }, [processedData]);

  // Calculate ticks for Y-axis
  const yAxisTicks = useMemo(() => {
    const max = yAxisDomain[1];
    const step = Math.ceil(max / 4);
    return Array.from({ length: 5 }, (_, i) => i * step).filter(v => v <= max);
  }, [yAxisDomain]);

  const firstDate = processedData.length > 0 ? processedData[0].date : "";
  const lastDate = processedData.length > 0 ? processedData[processedData.length - 1].date : "";

  const [animatedData, setAnimatedData] = useState<UsageDataPoint[]>(
    processedData.map((d) => ({ ...d, usage: 0 }))
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedData(processedData);
    }, 100);
    return () => clearTimeout(timer);
  }, [processedData]);

  // ✅ CSV Download Function
  const handleDownloadCSV = () => {
    const headers = ["Date", "Active Storage (GB)"];
    const rows = processedData.map((d) => [
      `"${d.date}"`,
      `"${d.usage} GB"`,
    ]);
    const csvContent = [headers, ...rows]
      .map((e) => e.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `storage_usage_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  };

  // Show message if no data available
  if (!normalizedData || normalizedData.length === 0) {
    return (
      <Card className="w-full p-3 sm:p-4 md:p-6 h-[400px] sm:h-[450px] md:h-[520px] flex flex-col">
        <CardHeader className="pb-3 sm:pb-4 px-0">
          <CardTitle className="font-semibold text-[28px] leading-[100%] tracking-[0] text-[#20232C]">
            Storage Usage Trends
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center flex-1">
          <p className="text-gray-500">No usage data available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full p-3 sm:p-4 md:p-6 h-[400px] sm:h-[450px] md:h-[520px] flex flex-col">
      {/* Header */}
      <CardHeader className="pb-3 sm:pb-4 px-0">
        <div className="flex flex-col items-start sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
          <div className="flex-1">
            <CardTitle
              className="font-semibold text-[28px] leading-[100%] tracking-[0] text-[#20232C]"
            >
              Storage Usage Trends
            </CardTitle>

            <p className="font-medium text-[16px] leading-[24px] tracking-[0] text-[#7A8093] mt-5">
              Daily storage consumption over the past 30 days
            </p>
          </div>

          {/* Download CSV */}
          <div className="w-full flex justify-end sm:w-auto">
          <button
            onClick={handleDownloadCSV}
            className="cursor-pointer p-2 sm:p-2.5 rounded-md hover:bg-blue-50 border border-slate-200 hover:border-blue-200 transition-all"
            title="Download CSV"
            aria-label="Download CSV"
          >
            <Download className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
          </button>
          </div>
        </div>
      </CardHeader>

      {/* Chart */}
      <CardContent className="pt-2 sm:pt-4 pb-2 flex-1 px-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={animatedData}
            margin={{
              top: 10,
              right: 10,
              left: -15,
              bottom: 0,
            }}
            barCategoryGap="1%"
            barGap={2}
          >
            <defs>
              <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="15%" stopColor="#6366F1" stopOpacity={0.7} />
                <stop offset="85%" stopColor="#6366F1" stopOpacity={0.3} />
              </linearGradient>
            </defs>

            <CartesianGrid horizontal={false} vertical={false} />

            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{
                fill: "#6b7280",
                fontSize: 10,
                fontFamily: "Montserrat, sans-serif",
                fontWeight: 600,
              }}
              ticks={firstDate !== lastDate ? [firstDate, lastDate] : [firstDate]}
            />

            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{
                fill: "#7A8093",
                fontSize: 10,
                fontWeight: 600,
              }}
              tickFormatter={(val) => `${val} GB`}
              domain={yAxisDomain}
              ticks={yAxisTicks}
              width={50}
            />

            <Tooltip
              contentStyle={{
                backgroundColor: "#ffffff",
                border: "1px solid #e5e7eb",
                fontFamily: "Montserrat, sans-serif",
                fontSize: "12px",
              }}
              labelFormatter={(label) => `Date: ${label}`}
              formatter={(value) => [`${value} GB`, "Usage"]}
            />

            <Bar
              dataKey="usage"
              fill="url(#barGrad)"
              radius={[4, 4, 0, 0]}
              animationDuration={1200}
              animationBegin={0}
            >
              {processedData.map((_, idx) => (
                <Cell key={idx} fill="url(#barGrad)" />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>

  );
}
