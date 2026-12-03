import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"

export type DayPoint = { key: string; label: string; long: string; guests: number }

// Colours validated with the dataviz palette checker (band, chroma, ≥3:1 vs the card) — see index.css --chart-1.
const chartConfig = {
  guests: { label: "New guests", color: "var(--chart-1)" },
} satisfies ChartConfig

/**
 * New guests per day. Loaded separately from the dashboard (Recharts is the
 * heaviest dependency), so the stat tiles appear without waiting for it.
 */
export default function GuestsChart({ series }: { series: DayPoint[] }) {
  return (
    <>
      <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full" aria-hidden>
        <BarChart data={series} margin={{ top: 8, right: 4, bottom: 0, left: -12 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeWidth={1} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} interval="preserveStartEnd" minTickGap={24} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
          <ChartTooltip
            cursor={{ fill: "var(--muted)" }}
            content={<ChartTooltipContent labelFormatter={(_, payload) => payload?.[0]?.payload?.long ?? ""} indicator="dot" />}
          />
          <Bar dataKey="guests" fill="var(--color-guests)" radius={[4, 4, 0, 0]} maxBarSize={24} />
        </BarChart>
      </ChartContainer>

      {/* Screen-reader / table view of the same data (the SVG above is hidden from assistive tech). */}
      <table className="sr-only">
        <caption>New guests per day, last {series.length} days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">New guests</th>
          </tr>
        </thead>
        <tbody>
          {series.map((d) => (
            <tr key={d.key}>
              <td>{d.long}</td>
              <td>{d.guests}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
