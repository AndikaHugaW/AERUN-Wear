"use client";

import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { formatRupiah } from "@/lib/config";

const axis = { tickLine: false, axisLine: false, tick: { fill: "#6b7280", fontSize: 11 } } as const;

const compactRupiah = (value: number) =>
  `Rp ${new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(value)}`;

type TooltipRow = { name?: unknown; value?: unknown; color?: string };

/** Isi tooltip yang sama untuk semua grafik. */
const tooltip =
  (format: (value: number) => string) =>
  // eslint-disable-next-line react/display-name
  ({ active, payload, label }: { active?: boolean; payload?: readonly TooltipRow[]; label?: unknown }) =>
    active && payload?.length ? (
      <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs shadow-lg">
        {label !== undefined && <p className="mb-1 font-medium text-gray-900">{String(label)}</p>}
        {payload.map((row, i) => (
          <p key={i} className="text-gray-700">
            {String(row.name)}: <span className="font-medium text-gray-900">{format(Number(row.value))}</span>
          </p>
        ))}
      </div>
    ) : null;

const rupiahTooltip = tooltip(formatRupiah);
const countTooltip = tooltip(String);

type Point = { date: string; value: number };

export function SalesComparisonChart({ current, previous }: { current: Point[]; previous: Point[] }) {
  const data = current.map((p, i) => ({ date: p.date, current: p.value, previous: previous[i]?.value ?? 0 }));
  return (
    <ChartContainer config={{}} className="h-full w-full">
      <LineChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
        <XAxis dataKey="date" interval="preserveStartEnd" {...axis} />
        <YAxis tickFormatter={compactRupiah} width={64} {...axis} />
        <ChartTooltip content={rupiahTooltip} />
        <Line name="This period" dataKey="current" stroke="rgb(31, 41, 55)" strokeWidth={2.5} dot={false} />
        <Line name="Previous period" dataKey="previous" stroke="rgb(156, 163, 175)" strokeWidth={2} dot={false} />
      </LineChart>
    </ChartContainer>
  );
}

export function SalesTrendChart({ data }: { data: Point[] }) {
  return (
    <ChartContainer config={{}} className="h-[300px] w-full">
      <LineChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#e5e7eb" />
        <XAxis dataKey="date" interval="preserveStartEnd" {...axis} />
        <YAxis tickFormatter={compactRupiah} width={64} {...axis} />
        <ChartTooltip content={rupiahTooltip} />
        <Line name="Sales" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={data.length <= 14} />
      </LineChart>
    </ChartContainer>
  );
}

export function OrdersTrendChart({ data }: { data: Point[] }) {
  return (
    <ChartContainer config={{}} className="h-[300px] w-full">
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#e5e7eb" />
        <XAxis dataKey="date" interval="preserveStartEnd" {...axis} />
        <YAxis allowDecimals={false} width={40} {...axis} />
        <ChartTooltip content={countTooltip} cursor={{ fill: "#f3f4f6" }} />
        <Bar name="Orders" dataKey="value" fill="#2563eb" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}

export function CategoryChart({ data }: { data: { category: string; sales: number; color: string }[] }) {
  return (
    <ChartContainer config={{}} className="h-[320px] w-full">
      <PieChart>
        <ChartTooltip content={rupiahTooltip} />
        <Pie data={data} dataKey="sales" nameKey="category" innerRadius="50%" outerRadius="90%" stroke="#fff" strokeWidth={3}>
          {data.map((d) => (
            <Cell key={d.category} fill={d.color} />
          ))}
        </Pie>
      </PieChart>
    </ChartContainer>
  );
}
