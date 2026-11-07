import { useState, useEffect } from 'react'
import {
  Search,
  Filter,
  Sprout,
  Calendar,
  Droplet,
  Thermometer,
  X,
  RefreshCw,
  Info,
  Layers,
  Sparkles,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import { iotAPI } from '../services/api'

const SEASON_FILTERS = [
  { id: 'ALL', label: 'All Crops' },
  { id: 'RABI', label: 'Rabi (Winter)' },
  { id: 'KHARIF', label: 'Kharif (Monsoon/Summer)' },
  { id: 'ANNUAL', label: 'Annual / Spring' },
]

export default function CropGuide() {
  const [crops, setCrops] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedSeason, setSelectedSeason] = useState('ALL')
  const [showFilterMenu, setShowFilterMenu] = useState(false)
  const [selectedCrop, setSelectedCrop] = useState(null)
  const [detailModalCrop, setDetailModalCrop] = useState(null)

  useEffect(() => {
    fetchCropGuides()
  }, [])

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDetailModalCrop(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const fetchCropGuides = async () => {
    try {
      setLoading(true)
      setError('')
      const res = await iotAPI.getCropGuides()
      const data = Array.isArray(res.data) ? res.data : res.data?.data || []
      setCrops(data)
    } catch (err) {
      console.error('Failed to load crop guides:', err)
      setError('Unable to fetch live crop guides. Please check your connection.')
    } finally {
      setLoading(false)
    }
  }

  const filteredCrops = crops.filter((crop) => {
    const matchesSearch =
      crop.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      crop.crop?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      crop.urduName?.includes(searchTerm) ||
      crop.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      crop.soilType?.toLowerCase().includes(searchTerm.toLowerCase())

    const seasonType = (crop.seasonType || '').toUpperCase()
    const matchesSeason =
      selectedSeason === 'ALL' ||
      seasonType === selectedSeason ||
      (selectedSeason === 'ANNUAL' && (seasonType === 'ANNUAL' || seasonType === 'ZAID'))

    return matchesSearch && matchesSeason
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Crop Agronomy Guide
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 sm:text-base">
            Pakistan agricultural guidelines, NPK fertilizer formulas, critical irrigation stages, and disease management.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchCropGuides}
          disabled={loading}
          className="self-start sm:self-auto"
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Search & Filter Controls */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by crop, urdu name, soil, or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/10 dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="relative">
            <Button
              variant={selectedSeason !== 'ALL' ? 'primary' : 'secondary'}
              onClick={() => setShowFilterMenu(!showFilterMenu)}
            >
              <Filter className="mr-2 h-4 w-4" />
              {SEASON_FILTERS.find((f) => f.id === selectedSeason)?.label || 'Filter'}
            </Button>

            {showFilterMenu && (
              <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-white/10 dark:bg-slate-900">
                <div className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Select Season
                </div>
                {SEASON_FILTERS.map((filter) => (
                  <button
                    key={filter.id}
                    onClick={() => {
                      setSelectedSeason(filter.id)
                      setShowFilterMenu(false)
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                      selectedSeason === filter.id
                        ? 'bg-green-50 font-semibold text-green-700 dark:bg-green-500/15 dark:text-green-400'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5'
                    }`}
                  >
                    <span>{filter.label}</span>
                    {selectedSeason === filter.id && <CheckCircle2 className="h-4 w-4 text-green-600" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Quick Filter:</span>
          {SEASON_FILTERS.map((filter) => (
            <button
              key={filter.id}
              onClick={() => setSelectedSeason(filter.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                selectedSeason === filter.id
                  ? 'bg-green-600 text-white shadow-sm ring-2 ring-green-600/20'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15'
              }`}
            >
              {filter.label}
            </button>
          ))}
          {selectedSeason !== 'ALL' && (
            <button
              onClick={() => setSelectedSeason('ALL')}
              className="text-xs text-green-600 hover:underline dark:text-green-400"
            >
              Reset filter
            </button>
          )}
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="animate-pulse p-6">
              <div className="mx-auto mb-3 h-20 w-20 rounded-2xl bg-slate-200 dark:bg-white/10" />
              <div className="mx-auto h-5 w-32 rounded bg-slate-200 dark:bg-white/10" />
              <div className="mx-auto mt-2 h-4 w-20 rounded bg-slate-100 dark:bg-white/5" />
            </Card>
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <Card className="border-red-200 bg-red-50/50 py-10 text-center dark:border-red-900/30 dark:bg-red-950/20">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-red-800 dark:text-red-300">{error}</p>
          <Button variant="outline" size="sm" onClick={fetchCropGuides} className="mt-4">
            Try Again
          </Button>
        </Card>
      )}

      {/* Crop Cards Grid */}
      {!loading && !error && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredCrops.map((crop) => {
            const isSelected = selectedCrop?.id === crop.id
            return (
              <Card
                key={crop.id || crop.crop || crop.name}
                hover
                onClick={() => setSelectedCrop(isSelected ? null : crop)}
                className={`relative transition-all duration-200 ${
                  isSelected ? 'ring-2 ring-green-500/40 shadow-md' : ''
                }`}
              >
                {/* Crop Badge */}
                <div className="flex items-start justify-between">
                  <span className="rounded-lg bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700 ring-1 ring-green-600/20 dark:bg-green-500/10 dark:text-green-400">
                    {crop.seasonType || 'Seasonal'}
                  </span>
                  {crop.urduName && (
                    <span className="font-urdu text-base font-bold text-slate-700 dark:text-slate-300">
                      {crop.urduName}
                    </span>
                  )}
                </div>

                <div className="text-center mt-2">
                  <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-green-50 to-emerald-50 text-5xl ring-1 ring-green-100 dark:from-green-500/10 dark:to-emerald-500/10 dark:ring-green-500/20">
                    {crop.image || '🌾'}
                  </div>
                  <h3 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    {crop.name || crop.crop}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {crop.season} • {crop.duration || 'Full Season'}
                  </p>
                </div>

                {/* Primary Quick Info */}
                <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 dark:border-white/10">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Droplet className="h-3.5 w-3.5 text-blue-500" />
                      Water Need
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {crop.waterRequirement || 'Medium'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Thermometer className="h-3.5 w-3.5 text-red-500" />
                      Optimal Temp
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {crop.optimalTemp || '20°C - 30°C'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Sprout className="h-3.5 w-3.5 text-emerald-500" />
                      Soil Moisture
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {crop.optimalMoisture || '50% - 70%'}
                    </span>
                  </div>

                  <div className="pt-2">
                    <Button
                      variant="primary"
                      size="sm"
                      fullWidth
                      onClick={(e) => {
                        e.stopPropagation()
                        setDetailModalCrop(crop)
                      }}
                      className="shadow-sm"
                    >
                      <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                      Get Detailed Guide
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredCrops.length === 0 && (
        <Card className="py-12 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-white/5">
            <X className="h-6 w-6 text-slate-400" />
          </div>
          <h4 className="text-base font-semibold text-slate-800 dark:text-white">No crops found</h4>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            No crops matched your search &quot;{searchTerm}&quot; in category &quot;{selectedSeason}&quot;.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchTerm('')
              setSelectedSeason('ALL')
            }}
            className="mt-4"
          >
            Clear Filters
          </Button>
        </Card>
      )}

      {/* ========================================================= */}
      {/* Interactive Crop Detailed Guide Modal                     */}
      {/* ========================================================= */}
      {detailModalCrop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setDetailModalCrop(null)}
          />

          {/* Modal Container */}
          <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-slate-900 sm:p-8">
            {/* Close Button */}
            <button
              onClick={() => setDetailModalCrop(null)}
              className="absolute right-5 top-5 rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/5 dark:hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-4 border-b border-slate-100 pb-5 dark:border-white/10">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-green-50 text-4xl ring-1 ring-green-100 dark:bg-green-500/10 dark:ring-green-500/20">
                {detailModalCrop.image || '🌾'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                    {detailModalCrop.name || detailModalCrop.crop}
                  </h2>
                  {detailModalCrop.urduName && (
                    <span className="font-urdu text-lg font-bold text-green-700 dark:text-green-400">
                      ({detailModalCrop.urduName})
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {detailModalCrop.category || 'Agricultural Crop'} • {detailModalCrop.season}
                </p>
              </div>
            </div>

            {/* Modal Body Content */}
            <div className="mt-6 space-y-6">
              {/* Agronomic Conditions Quick Badges */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-center dark:border-white/5 dark:bg-white/5">
                  <div className="mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10">
                    <Droplet className="h-4 w-4" />
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Water Need</div>
                  <div className="mt-0.5 text-xs font-bold text-slate-800 dark:text-white">
                    {detailModalCrop.waterRequirement || 'Medium'}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-center dark:border-white/5 dark:bg-white/5">
                  <div className="mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-red-600 dark:bg-red-500/10">
                    <Thermometer className="h-4 w-4" />
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Optimal Temp</div>
                  <div className="mt-0.5 text-xs font-bold text-slate-800 dark:text-white">
                    {detailModalCrop.optimalTemp || '18-28°C'}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-center dark:border-white/5 dark:bg-white/5">
                  <div className="mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10">
                    <Sprout className="h-4 w-4" />
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Moisture Band</div>
                  <div className="mt-0.5 text-xs font-bold text-slate-800 dark:text-white">
                    {detailModalCrop.optimalMoisture || '50-65%'}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-center dark:border-white/5 dark:bg-white/5">
                  <div className="mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-500/10">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Duration</div>
                  <div className="mt-0.5 text-xs font-bold text-slate-800 dark:text-white">
                    {detailModalCrop.duration || '90-120 days'}
                  </div>
                </div>
              </div>

              {/* Fertilizer & NPK Ratio Section */}
              <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-900 dark:text-amber-400">
                  <Layers className="h-4 w-4 text-amber-600" />
                  NPK Ratio &amp; Fertilizer Dosage (فی ایکڑ کھاد کا تناسب)
                </div>
                <div className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {detailModalCrop.npkRatio || 'Standard NPK formula'}
                </div>
                {detailModalCrop.fertilizerSchedule && (
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-amber-800 dark:text-amber-300">Application Schedule: </span>
                    {detailModalCrop.fertilizerSchedule}
                  </p>
                )}
              </div>

              {/* Critical Irrigation Rounds */}
              <div className="rounded-2xl border border-blue-200/80 bg-blue-50/50 p-4 dark:border-blue-500/20 dark:bg-blue-500/5">
                <div className="flex items-center gap-2 text-sm font-bold text-blue-900 dark:text-blue-400">
                  <Droplet className="h-4 w-4 text-blue-600" />
                  Irrigation Scheduling (آبپاشی کے نازک مراحل)
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {detailModalCrop.irrigationRounds || 'Follow regular canal watering schedule.'}
                </p>
              </div>

              {/* Soil & Sowing Details */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 dark:border-white/5 dark:bg-white/5">
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Recommended Soil Type</div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {detailModalCrop.soil || detailModalCrop.soilType || 'Loamy soil with good drainage'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 dark:border-white/5 dark:bg-white/5">
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Sowing Method &amp; Seed Rate</div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {detailModalCrop.sowingMethod || 'Drill sowing or ridge planting recommended'}
                  </p>
                </div>
              </div>

              {/* Common Diseases & Pest Protection */}
              {detailModalCrop.commonDiseases && (
                <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-4 dark:border-rose-500/20 dark:bg-rose-500/5">
                  <div className="flex items-center gap-2 text-sm font-bold text-rose-900 dark:text-rose-400">
                    <ShieldAlert className="h-4 w-4 text-rose-600" />
                    Key Pests &amp; Diseases (اہم بیماریاں اور کیڑے)
                  </div>
                  <p className="mt-1 text-xs text-slate-700 dark:text-slate-200">
                    {detailModalCrop.commonDiseases}
                  </p>
                </div>
              )}

              {/* Harvesting Tips */}
              {detailModalCrop.harvestingTips && (
                <div className="rounded-2xl border border-green-200/80 bg-green-50/40 p-4 dark:border-green-500/20 dark:bg-green-500/5">
                  <div className="flex items-center gap-2 text-sm font-bold text-green-900 dark:text-green-400">
                    <Info className="h-4 w-4 text-green-600" />
                    Harvesting &amp; Post-Harvest Care (کٹائی کی ہدایات)
                  </div>
                  <p className="mt-1 text-xs text-slate-700 dark:text-slate-200">
                    {detailModalCrop.harvestingTips}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="mt-6 flex justify-end border-t border-slate-100 pt-4 dark:border-white/10">
              <Button variant="secondary" onClick={() => setDetailModalCrop(null)}>
                Close Guide
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
