import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { count } from "@/lib/loyalty-api";
import "./analytics.css";

const SURFACE = "#fdfcf7";
const hue = (name) => ({ "--hue": `var(--data-${name})` });
const still =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const shortDate = (value) =>
  new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });

/* Long reports read better by week. Weeks count back from the latest day. */
export function groupSeries(series) {
  const size = series.length > 45 ? 7 : 1;
  const groups = [];
  for (let end = series.length; end > 0; end -= size) {
    const days = series.slice(Math.max(0, end - size), end);
    const group = {
      date: days[0].date,
      label:
        days.length > 1
          ? `${shortDate(days[0].date)} to ${shortDate(days.at(-1).date)}`
          : shortDate(days[0].date),
    };
    for (const key of Object.keys(days[0]))
      if (key !== "date")
        group[key] = days.reduce((sum, row) => sum + row[key], 0);
    groups.unshift(group);
  }
  return groups;
}

export function StatTile({
  label,
  value,
  note,
  change,
  icon: Icon,
  color,
  trend,
}) {
  const direction = change > 0 ? "up" : change < 0 ? "down" : "same";
  const Arrow = { up: ArrowUpRight, down: ArrowDownRight, same: ArrowRight }[
    direction
  ];
  return (
    <div className="stat-tile" style={hue(color)}>
      <p className="stat-tile-label">
        <Icon aria-hidden="true" />
        {label}
      </p>
      <p className="stat-tile-value">{value}</p>
      {(note || change != null) && (
        <p className="stat-tile-note">
          {change != null && (
            <span className="stat-tile-change" data-direction={direction}>
              <Arrow aria-hidden="true" />
              {change > 0 && "+"}
              {change}%
            </span>
          )}
          {note}
        </p>
      )}
      {trend?.some(Boolean) && <TrendLine values={trend} />}
    </div>
  );
}

function TrendLine({ values }) {
  const top = Math.max(...values);
  const points = values
    .map(
      (value, index) =>
        `${(index / (values.length - 1)) * 100},${30 - (value / top) * 28}`,
    )
    .join(" ");
  return (
    <svg
      className="stat-tile-line"
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        points={points}
        fill="none"
        stroke="var(--hue)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function ChartCard({ title, description, legend, children }) {
  return (
    <section className="chart-card">
      <div className="chart-card-head">
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {legend && (
          <div className="chart-key">
            {legend.map(([label, color]) => (
              <span key={label}>
                <i className="chart-swatch" style={hue(color)} />
                {label}
              </span>
            ))}
          </div>
        )}
      </div>
      {children}
    </section>
  );
}

export function ChartEmpty({ title, text }) {
  return (
    <div className="chart-empty">
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

function Tip({ active, payload, rows }) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="chart-tip">
      <p>{row.label}</p>
      {rows.map(({ key, label, color, format = count }) => (
        <div className="chart-tip-row" key={key} style={hue(color)}>
          <i />
          <strong>{format(row[key])}</strong>
          {label}
        </div>
      ))}
    </div>
  );
}

const axis = { axisLine: false, tickLine: false };
const xAxis = {
  ...axis,
  dataKey: "date",
  tickFormatter: shortDate,
  minTickGap: 28,
  tickMargin: 10,
};

export function TrendChart({
  data,
  dataKey,
  color,
  label,
  format = count,
  axisFormat = count,
}) {
  const top = Math.max(...data.map((row) => row[dataKey]));
  const topIndex = data.findIndex((row) => row[dataKey] === top);
  const place = topIndex / Math.max(1, data.length - 1);
  const fill = `trend-${dataKey}`;
  return (
    <div className="chart-plot" role="group" aria-label={`${label} over time`}>
      <ResponsiveContainer>
        <AreaChart
          accessibilityLayer
          data={data}
          margin={{ left: 0, right: 12, top: 30, bottom: 0 }}
        >
          <defs>
            <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={`var(--data-${color})`}
                stopOpacity={0.26}
              />
              <stop
                offset="100%"
                stopColor={`var(--data-${color})`}
                stopOpacity={0.02}
              />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--data-grid)" />
          <XAxis {...xAxis} />
          <YAxis
            {...axis}
            width="auto"
            allowDecimals={false}
            tickFormatter={axisFormat}
          />
          <Tooltip
            cursor={{ stroke: "#15362e", strokeOpacity: 0.35 }}
            content={<Tip rows={[{ key: dataKey, label, color, format }]} />}
          />
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke={`var(--data-${color})`}
            strokeWidth={2.5}
            strokeLinecap="round"
            fill={`url(#${fill})`}
            isAnimationActive={!still}
            animationDuration={500}
            activeDot={{ r: 5, stroke: SURFACE, strokeWidth: 2 }}
          />
          <ReferenceDot
            x={data[topIndex].date}
            y={top}
            r={5}
            fill={`var(--data-${color})`}
            stroke={SURFACE}
            strokeWidth={2}
            label={({ viewBox }) => (
              <text
                className="chart-peak"
                x={viewBox.x + viewBox.width / 2}
                y={viewBox.y - 9}
                textAnchor={
                  place < 0.12 ? "start" : place > 0.88 ? "end" : "middle"
                }
              >
                {format(top)}
              </text>
            )}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* Earned points rise above the line. Used points fall below it. */
export function PointsFlow({ data }) {
  const rows = data.map((row) => ({ ...row, used: -row.points_redeemed }));
  return (
    <div
      className="chart-plot"
      role="group"
      aria-label="Points earned and used over time"
    >
      <ResponsiveContainer>
        <BarChart
          accessibilityLayer
          data={rows}
          stackOffset="sign"
          barCategoryGap="18%"
          margin={{ left: 0, right: 4, top: 8, bottom: 0 }}
        >
          <CartesianGrid vertical={false} stroke="var(--data-grid)" />
          <XAxis {...xAxis} />
          <YAxis
            {...axis}
            width="auto"
            allowDecimals={false}
            tickFormatter={(value) => count(Math.abs(value))}
          />
          <Tooltip
            cursor={{ fill: "#15362e", fillOpacity: 0.06, stroke: "none" }}
            content={
              <Tip
                rows={[
                  { key: "points_earned", label: "earned", color: "points" },
                  { key: "points_redeemed", label: "used", color: "rewards" },
                ]}
              />
            }
          />
          {[
            ["points_earned", "points"],
            ["used", "rewards"],
          ].map(([key, color]) => (
            <Bar
              key={key}
              dataKey={key}
              stackId="points"
              fill={`var(--data-${color})`}
              radius={[4, 4, 0, 0]}
              maxBarSize={24}
              isAnimationActive={!still}
              animationDuration={500}
            />
          ))}
          <ReferenceLine y={0} stroke="#9aa79c" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function WeekdayColumns({ series, dataKey, color }) {
  const days = WEEKDAYS.map((name) => ({ name, total: 0, times: 0 }));
  for (const row of series) {
    const day = days[(new Date(`${row.date}T12:00:00`).getDay() + 6) % 7];
    day.total += row[dataKey];
    day.times += 1;
  }
  const averages = days.map((day) => day.total / Math.max(1, day.times));
  const top = Math.max(...averages);
  return (
    <ol className="weekday-columns" style={hue(color)}>
      {days.map(({ name }, index) => (
        <li key={name} data-top={averages[index] === top || undefined}>
          <div>
            {count(Math.round(averages[index] * 10) / 10)}
            <i style={{ height: `${(averages[index] / top) * 82}%` }} />
          </div>
          {name}
        </li>
      ))}
    </ol>
  );
}

export function RankedBars({ rows, color }) {
  const top = Math.max(...rows.map((row) => row.value));
  return (
    <ol className="ranked-bars" style={hue(color)}>
      {rows.map((row) => (
        <li key={row.id ?? row.name}>
          <span>
            {row.name}
            {row.note && <small>{row.note}</small>}
          </span>
          <strong>{row.display ?? count(row.value)}</strong>
          <span className="ranked-bars-track">
            <i style={{ width: `${(row.value / top) * 100}%` }} />
          </span>
        </li>
      ))}
    </ol>
  );
}

export function SplitBar({ parts }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  return (
    <div>
      <div className="split-bar" aria-hidden="true">
        {parts.map(
          (part) =>
            part.value > 0 && (
              <i
                key={part.label}
                style={{ "--hue": part.color, flex: `${part.value} 1 0` }}
              />
            ),
        )}
      </div>
      <dl className="split-list">
        {parts.map((part) => (
          <div key={part.label}>
            <i
              className="chart-swatch"
              style={{ "--hue": part.color }}
              aria-hidden="true"
            />
            <dt>{part.label}</dt>
            <dd>{count(part.value)}</dd>
            <dd>{total ? Math.round((part.value / total) * 100) : 0}%</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
