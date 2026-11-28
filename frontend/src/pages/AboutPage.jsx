import { Link } from 'react-router-dom'
import {
  GraduationCap,
  Sprout,
  Cpu,
  ShieldCheck,
  CheckCircle2,
  Users,
  MapPin,
  ExternalLink,
  Layers,
  Sparkles,
  ArrowRight
} from 'lucide-react'

export default function AboutPage() {
  return (
    <div className="space-y-12 pb-16">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-slate-900 to-slate-950 p-8 sm:p-12 text-white shadow-xl">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-mono font-bold text-emerald-300 ring-1 ring-inset ring-emerald-500/40">
            <GraduationCap className="h-4 w-4" />
            <span>FINAL YEAR PROJECT (FYP) • BS COMPUTER SCIENCE</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            About SmartKisan &amp; Project Creators
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            SmartKisan is an academic and applied engineering Final Year Project (FYP) conceptualized, architected, and built by <strong>Abu Hurera</strong> and <strong>Abrar Ali</strong> from the Department of Computer Science at the <strong>University of Sindh, Laar Campus Badin</strong>.
          </p>
        </div>

        {/* Decorative background glow */}
        <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -left-20 -bottom-20 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />
      </div>

      {/* University of Sindh Affiliation Card */}
      <div className="rounded-3xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-slate-900/80 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-8">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-slate-50 dark:bg-white/5 p-2 ring-1 ring-slate-200 dark:ring-white/10">
            <img
              src="/images/uos_logo.png"
              alt="University of Sindh Logo"
              className="h-full w-full object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
            />
          </div>
          <div className="flex-1 text-center md:text-left space-y-2">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="rounded-md bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-0.5 text-xs font-mono font-bold text-emerald-800 dark:text-emerald-300">
                BS (Computer Science) FYP
              </span>
              <span className="rounded-md bg-slate-100 dark:bg-white/10 px-2.5 py-0.5 text-xs font-mono text-slate-600 dark:text-slate-300">
                Session 2021–2025
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              University of Sindh, Laar Campus Badin
            </h2>
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              Department of Computer Science
            </p>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
              SmartKisan was specifically researched and developed to solve the real-world agricultural crises facing farmers in District Badin, Tando Bago, and across lower Sindh: severe canal water shortages (Warabandi rotation), rising tubewell fuel tariffs, soil salinity, and middleman exploitation.
            </p>
          </div>
        </div>
      </div>

      {/* Project Creators Section */}
      <div className="space-y-6">
        <div className="text-center sm:text-left">
          <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            PROJECT TEAM &amp; DEVELOPERS
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
            Meet the FYP Creators
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Abrar Ali Card */}
          <div className="group rounded-3xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-slate-900/60 p-6 sm:p-8 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="relative shrink-0">
              <div className="h-32 w-32 sm:h-36 sm:w-36 rounded-2xl overflow-hidden ring-4 ring-emerald-500/20 shadow-lg bg-slate-100 dark:bg-slate-800">
                <img
                  src="/images/team/abrar_ali.jpg"
                  alt="Abrar Ali - FYP Creator"
                  className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <span className="absolute -bottom-2 -right-2 rounded-full bg-emerald-600 p-1.5 text-white shadow-md">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <div className="space-y-3 text-center sm:text-left flex-1">
              <div>
                <div className="inline-block rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 font-mono mb-1">
                  Frontend Developer, Deployment &amp; System Maintenance
                </div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Abrar Ali</h3>
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  Dept. of Computer Science, University of Sindh Laar Campus Badin
                </p>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Led frontend engineering, cloud deployment, and production system maintenance. Built the responsive React 19 interface, interactive telemetry dashboards, Azure Cloud &amp; Docker hosting, SSL configuration, and continuous system stability.
              </p>
              <div className="pt-1 flex flex-wrap justify-center sm:justify-start gap-1.5 text-[11px] font-mono text-slate-500">
                <span className="rounded bg-slate-100 dark:bg-white/5 px-2 py-0.5">React 19 Frontend</span>
                <span className="rounded bg-slate-100 dark:bg-white/5 px-2 py-0.5">Azure Deployment</span>
                <span className="rounded bg-slate-100 dark:bg-white/5 px-2 py-0.5">Docker &amp; Nginx</span>
                <span className="rounded bg-slate-100 dark:bg-white/5 px-2 py-0.5">System Maintenance</span>
              </div>
            </div>
          </div>

          {/* Abu Hurera Card */}
          <div className="group rounded-3xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-slate-900/60 p-6 sm:p-8 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="relative shrink-0">
              <div className="h-32 w-32 sm:h-36 sm:w-36 rounded-2xl overflow-hidden ring-4 ring-blue-500/20 shadow-lg bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-slate-800 dark:to-slate-700 flex flex-col items-center justify-center p-3 text-center">
                <Users className="h-10 w-10 text-blue-600 dark:text-blue-400 mb-1" />
                <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">Photo Updating Soon</span>
              </div>
              <span className="absolute -bottom-2 -right-2 rounded-full bg-blue-600 p-1.5 text-white shadow-md">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <div className="space-y-3 text-center sm:text-left flex-1">
              <div>
                <div className="inline-block rounded-full bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:text-blue-300 font-mono mb-1">
                  Spring Boot Backend Architect &amp; IoT Hardware Lead
                </div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Abu Hurera</h3>
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  Dept. of Computer Science, University of Sindh Laar Campus Badin
                </p>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Architected and built the complete Spring Boot microservices ecosystem (Eureka, API Gateway, Auth, IoT, Marketplace, Weather), MySQL schemas, Kafka pipelines, and the Dual-MCU IoT hardware telemetry system (ESP32 + Arduino).
              </p>
              <div className="pt-1 flex flex-wrap justify-center sm:justify-start gap-1.5 text-[11px] font-mono text-slate-500">
                <span className="rounded bg-slate-100 dark:bg-white/5 px-2 py-0.5">Spring Boot</span>
                <span className="rounded bg-slate-100 dark:bg-white/5 px-2 py-0.5">Microservices</span>
                <span className="rounded bg-slate-100 dark:bg-white/5 px-2 py-0.5">MySQL &amp; Kafka</span>
                <span className="rounded bg-slate-100 dark:bg-white/5 px-2 py-0.5">Dual-MCU IoT</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Engineering Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.02] p-6 space-y-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-700 dark:text-emerald-300 font-bold">
            01
          </div>
          <h4 className="font-bold text-slate-900 dark:text-white text-base">Closed-Loop Precision Irrigation</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Automated solenoid valves actuate strictly when capacitive soil probes detect low moisture (&lt;30%), preventing the rampant 35-40% water waste caused by flood irrigation.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.02] p-6 space-y-3">
          <div className="h-10 w-10 rounded-xl bg-blue-100 dark:bg-blue-950/60 flex items-center justify-center text-blue-700 dark:text-blue-300 font-bold">
            02
          </div>
          <h4 className="font-bold text-slate-900 dark:text-white text-base">Direct Agricultural Marketplace</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Empowering farmers in Badin, Tando Bago, and surrounding areas to trade certified seeds, fertilizers, and smart equipment directly without exploitative middleman commission.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.02] p-6 space-y-3">
          <div className="h-10 w-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-700 dark:text-amber-300 font-bold">
            03
          </div>
          <h4 className="font-bold text-slate-900 dark:text-white text-base">Live Microclimate Intelligence</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Integration with real-time Open-Meteo forecasts combined with calibrated agronomic parameters for wheat, cotton, rice, and sugarcane crops.
          </p>
        </div>
      </div>

      {/* Quick Action Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-100 dark:bg-white/5 p-6">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Explore the Live Platform</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">View real-time sensor streams, crop recommendations, and certified marketplace products.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors"
          >
            <span>IoT Dashboard</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200 transition-colors"
          >
            <span>Marketplace</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
