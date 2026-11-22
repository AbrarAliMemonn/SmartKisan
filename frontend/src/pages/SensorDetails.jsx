import { useMemo, useState } from 'react'
import * as Icons from 'lucide-react'
import { Download, Cpu, Terminal, ShieldCheck, Activity, TrendingUp } from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import SearchableTable from '../components/common/SearchableTable'
import { useSensorFeed } from '../hooks/useSensorFeed'
import { sensorDefinitions } from '../utils/constants'

function statusOf(value, thresholds) {
  if (value < thresholds.low)
    return {
      label: 'Low',
      badge:
        'bg-amber-50 text-amber-700 ring-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400',
    }
  if (value > thresholds.high)
    return {
      label: 'High',
      badge:
        'bg-red-50 text-red-700 ring-red-500/20 dark:bg-red-500/10 dark:text-red-400',
    }
  return {
    label: 'Normal',
    badge:
      'bg-green-50 text-green-700 ring-green-500/20 dark:bg-green-500/10 dark:text-green-400',
  }
}

function DetailChartTooltip({ active, payload, label, unit }) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-slate-200/80 bg-white/95 dark:border-white/10 dark:bg-slate-900/95 p-2.5 shadow-xl backdrop-blur-md text-xs space-y-1">
        <p className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-white/10 pb-1">
          {label}
        </p>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: payload[0].color }} />
          <span className="text-slate-600 dark:text-slate-300">{payload[0].name}:</span>
          <span className="font-mono font-bold text-slate-900 dark:text-white">
            {payload[0].value} {unit}
          </span>
        </div>
      </div>
    )
  }
  return null
}

export default function SensorDetails() {
  const { readings, history } = useSensorFeed()
  const [selected, setSelected] = useState(sensorDefinitions[0].id)
  const sensor = sensorDefinitions.find((s) => s.id === selected)
  const Icon = Icons[sensor.icon] || Icons.Activity

  const chartData = useMemo(() => {
    const list = history[selected] || []
    if (list.length > 0) return list
    const now = new Date()
    const val = Number(readings[selected] || 0)
    return Array.from({ length: 6 }).map((_, idx) => {
      const d = new Date(now.getTime() - (5 - idx) * 5000)
      return {
        time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        value: val,
      }
    })
  }, [history, selected, readings])

  const tableData = useMemo(() => {
    return (history[selected] || [])
      .map((point, idx) => {
        const status = statusOf(point.value, sensor.thresholds)
        return {
          id: idx,
          time: point.time,
          value: point.value,
          unit: sensor.unit,
          status: status.label,
          statusBadge: status.badge,
        }
      })
      .reverse()
  }, [history, selected, sensor])

  const columns = [
    { key: 'time', label: 'Timestamp', sortable: true },
    { key: 'value', label: `Reading (${sensor.unit})`, sortable: true },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${row.statusBadge}`}
        >
          {row.status}
        </span>
      ),
    },
  ]

  const currentStatus = statusOf(readings[sensor.id] ?? 0, sensor.thresholds)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Sensor Details
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 sm:text-base">
            Inspect readings, thresholds and history per sensor module
          </p>
        </div>
        <Button variant="secondary" size="sm">
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        {/* Sensor list */}
        <Card noPadding className="overflow-hidden lg:col-span-1">
          <div className="divide-y divide-slate-100 dark:divide-white/5">
            {sensorDefinitions.map((s) => {
              const SIcon = Icons[s.icon] || Icons.Activity
              const active = s.id === selected
              return (
                <button
                  key={s.id}
                  onClick={() => setSelected(s.id)}
                  className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors ${
                    active
                      ? 'bg-green-50 dark:bg-green-500/10'
                      : 'hover:bg-slate-50 dark:hover:bg-white/5'
                  }`}
                >
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-lg ring-1 ring-inset"
                    style={{
                      backgroundColor: `${s.color}1a`,
                      color: s.color,
                    }}
                  >
                    <SIcon size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-semibold ${
                        active
                          ? 'text-green-700 dark:text-green-400'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {s.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      {s.module}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </Card>

        {/* Detail */}
        <div className="space-y-5 lg:col-span-3">
          <Card>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl ring-1 ring-inset"
                  style={{
                    backgroundColor: `${sensor.color}1a`,
                    color: sensor.color,
                  }}
                >
                  <Icon size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    {sensor.name}
                  </h2>
                  <p className="text-xs font-medium text-slate-400">
                    {sensor.module}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 text-sm">
                <div>
                  <p className="text-[10px] font-bold text-slate-400">
                    Current
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                    {readings[sensor.id]}
                    <span className="ml-1 text-xs font-medium text-slate-400">
                      {sensor.unit}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400">
                    Safe Range
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                    {sensor.thresholds.low}–{sensor.thresholds.high}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400">
                    Status
                  </p>
                  <span
                    className={`mt-1 inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${currentStatus.badge}`}
                  >
                    {currentStatus.label}
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              {sensor.description}
            </p>

            {/* Technical Hardware Parameters & Channel Specs (Replaced synthetic graph) */}
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-white/10">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
                <Terminal size={14} className="text-emerald-600" />
                Hardware Interface &amp; Calibration Specs
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                  <p className="text-[11px] text-slate-400 font-mono">Physical Pin</p>
                  <p className="mt-1 font-bold text-slate-800 dark:text-slate-200 font-mono">
                    {sensor.pin || 'GPIO 34 (ADC1)'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                  <p className="text-[11px] text-slate-400 font-mono">Operating Range</p>
                  <p className="mt-1 font-bold text-slate-800 dark:text-slate-200 font-mono">
                    {sensor.min} – {sensor.max} {sensor.unit}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                  <p className="text-[11px] text-slate-400 font-mono">Safe Thresholds</p>
                  <p className="mt-1 font-bold text-slate-800 dark:text-slate-200 font-mono">
                    {sensor.thresholds.low} – {sensor.thresholds.high} {sensor.unit}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                  <p className="text-[11px] text-slate-400 font-mono">ADC Resolution</p>
                  <p className="mt-1 font-bold text-slate-800 dark:text-slate-200 font-mono">
                    12-bit (0-4095)
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                  <p className="text-[11px] text-slate-400 font-mono">Sampling Cycle</p>
                  <p className="mt-1 font-bold text-slate-800 dark:text-slate-200 font-mono">
                    5000ms periodic
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                  <p className="text-[11px] text-slate-400 font-mono">Telemetry Protocol</p>
                  <p className="mt-1 font-bold text-slate-800 dark:text-slate-200 font-mono">
                    HTTP/JSON Ingest
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Real-time Sensor Waveform Trend */}
          <Card className="overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 border-b border-slate-100 dark:border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp size={18} style={{ color: sensor.color }} />
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {sensor.name} Continuous Telemetry Trend
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs px-2.5 py-1 rounded bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300">
                  Target Range: <strong className="text-slate-900 dark:text-white">{sensor.thresholds.low} – {sensor.thresholds.high} {sensor.unit}</strong>
                </span>
              </div>
            </div>

            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="detailSensorGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={sensor.color} stopOpacity={0.4} />
                      <stop offset="95%" stopColor={sensor.color} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.08} />
                  <XAxis dataKey="time" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis domain={[sensor.min ?? 0, sensor.max ?? 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip content={<DetailChartTooltip unit={sensor.unit} />} />
                  <ReferenceLine y={sensor.thresholds.low} stroke="#f59e0b" strokeDasharray="3 3" label={{ value: `Min (${sensor.thresholds.low})`, position: 'insideTopLeft', fill: '#f59e0b', fontSize: 10 }} />
                  <ReferenceLine y={sensor.thresholds.high} stroke="#ef4444" strokeDasharray="3 3" label={{ value: `Max (${sensor.thresholds.high})`, position: 'insideTopLeft', fill: '#ef4444', fontSize: 10 }} />
                  <Area
                    type="monotone"
                    dataKey="value"
                    name={sensor.name}
                    stroke={sensor.color}
                    strokeWidth={2.5}
                    fill="url(#detailSensorGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <h3 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">
              Reading History
            </h3>
            <SearchableTable
              columns={columns}
              data={tableData}
              searchPlaceholder="Search readings..."
            />
          </Card>
        </div>
      </div>
    </div>
  )
}