import { useEffect, useState, useMemo } from 'react'
import { sensorDefinitions } from '../utils/constants'
import { useWebSocket } from './useWebSocket'
import useStore from '../store/useStore'
import { iotAPI } from '../services/api'
import { useAuthContext } from '../context/AuthContext'

const HISTORY_LENGTH = 30

const legacyFieldMap = {
  soilMoisture: 'moisture',
}

/**
 * Real-time Hardware Telemetry Hook
 * Multi-Tenant Isolated Hardware Ingestion:
 * - Farm 1 (ESP32_FARM_1) is assigned to Admin / Farm 1.
 * - New registered farmers are assigned their own isolated device (ESP32_FARM_<userId>).
 * - New farmers without hardware will see 0 readings (OFFLINE) and will NOT see Farm 1's data.
 */
export function useSensorFeed(overrideDeviceId) {
  const { user } = useAuthContext()
  const { sensorData, updateSensorData } = useStore()
  const { isConnected } = useWebSocket('sensorData', (data) => updateSensorData(data))
  const [isHardwareLive, setIsHardwareLive] = useState(false)
  const [deviceInfo, setDeviceInfo] = useState(null)

  // Resolve active deviceId:
  // 1. Explicit override (e.g. Landing page showcase passes 'ESP32_FARM_1')
  // 2. If user is Abrar or Admin -> 'ESP32_FARM_1'
  // 3. If user is any other farmer -> 'ESP32_FARM_' + user.id
  // 4. Fallback if not logged in -> 'ESP32_FARM_1'
  const targetDeviceId = useMemo(() => {
    if (overrideDeviceId) return String(overrideDeviceId).toUpperCase()
    if (!user) return 'ESP32_FARM_1'
    const email = String(user.email || '').toLowerCase().trim()
    const isAdmin = String(user.role || '').toUpperCase() === 'ADMIN' || email === 'abraralimemon23@gmail.com'
    if (isAdmin) {
      return 'ESP32_FARM_1'
    }
    return `ESP32_FARM_${user.id}`
  }, [overrideDeviceId, user])

  const targetDeviceName = useMemo(() => {
    if (targetDeviceId === 'ESP32_FARM_1') {
      return "Farm 1 (Main Station)"
    }
    return `${user?.name || 'Farmer'}'s Farm Station`
  }, [targetDeviceId, user])

  // Initialize all sensor channels to 0 (Offline State)
  const [readings, setReadings] = useState(() => {
    const init = {}
    sensorDefinitions.forEach((s) => { init[s.id] = 0 })
    return init
  })

  const [history, setHistory] = useState(() => {
    const init = {}
    sensorDefinitions.forEach((s) => { init[s.id] = [] })
    return init
  })

  // Poll IoT backend with deviceId query param
  const fetchIoT = async () => {
    try {
      const res = await iotAPI.getSensors({ deviceId: targetDeviceId })
      const data = res?.data || {}
      if (data.readings) {
        updateSensorData(data.readings)
        const live = Boolean(data.isHardwareLive)
        setIsHardwareLive(live)
        setDeviceInfo({
          deviceId: data.deviceId || targetDeviceId,
          deviceName: targetDeviceName,
          deviceKey: data.deviceKey || `tb_${targetDeviceId.toLowerCase()}_secKey`,
          farmerId: user?.id,
          farmerName: user?.name || 'Farmer',
          status: live ? 'ONLINE' : 'OFFLINE',
          lastHardwarePing: data.lastHardwarePing,
          mode: data.mode || (live ? 'LIVE_HARDWARE' : 'OFFLINE'),
          zone1Pump: data.zone1Pump,
          zone2Pump: data.zone2Pump,
        })
      }
    } catch {
      setIsHardwareLive(false)
    }
  }

  useEffect(() => {
    let mounted = true
    fetchIoT()
    const timer = setInterval(() => {
      if (mounted) fetchIoT()
    }, 3000)
    return () => {
      mounted = false
      clearInterval(timer)
    }
  }, [targetDeviceId, updateSensorData])

  // Sync readings with store / live hardware
  useEffect(() => {
    setReadings(() => {
      const next = {}
      sensorDefinitions.forEach((sensor) => {
        if (!isHardwareLive) {
          // Hardware offline: strictly 0
          next[sensor.id] = 0
        } else {
          const backendValue = sensorData?.[sensor.id] ?? sensorData?.[legacyFieldMap[sensor.id]]
          next[sensor.id] = (backendValue !== undefined && backendValue !== null)
            ? Number(backendValue)
            : 0
        }
      })
      return next
    })
  }, [sensorData, isHardwareLive])

  // Only append history when real hardware is actively streaming
  useEffect(() => {
    if (!isHardwareLive) {
      setHistory(() => {
        const reset = {}
        sensorDefinitions.forEach((s) => { reset[s.id] = [] })
        return reset
      })
      return
    }

    setHistory((prev) => {
      const next = {}
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      sensorDefinitions.forEach((sensor) => {
        const val = readings[sensor.id] || 0
        const arr = [...(prev[sensor.id] || []), {
          time: timeStr,
          value: val,
        }]
        next[sensor.id] = arr.slice(-HISTORY_LENGTH)
      })
      return next
    })
  }, [readings, isHardwareLive])

  return { readings, history, isConnected, isHardwareLive, deviceInfo, refetchSensors: fetchIoT }
}
