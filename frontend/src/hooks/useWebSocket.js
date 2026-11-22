import { useEffect, useState, useRef } from 'react'
import webSocketService from '../services/websocket'

export const useWebSocket = (event, handler) => {
  const [isConnected, setIsConnected] = useState(false)
  const handlerRef = useRef(handler)
  handlerRef.current = handler

  useEffect(() => {
    webSocketService.connect()
    
    const handleConnect = () => setIsConnected(true)
    const handleDisconnect = () => setIsConnected(false)
    
    webSocketService.on('connected', handleConnect)
    webSocketService.on('disconnected', handleDisconnect)
    
    const eventHandler = (data) => {
      handlerRef.current?.(data)
    }

    if (event) {
      webSocketService.on(event, eventHandler)
    }
    
    return () => {
      if (event) {
        webSocketService.off(event, eventHandler)
      }
      webSocketService.off('connected', handleConnect)
      webSocketService.off('disconnected', handleDisconnect)
    }
  }, [event])

  return { isConnected, send: webSocketService.send.bind(webSocketService) }
}