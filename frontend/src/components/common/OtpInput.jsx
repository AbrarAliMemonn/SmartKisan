import { useRef, useEffect, useState } from 'react'
import { Clipboard, X, Check } from 'lucide-react'

const OTP_LENGTH = 6

/**
 * Mobile-friendly 6-digit OTP Input component.
 *
 * Mobile enhancements:
 * - Proper touch target dimensions (>= 48px height, >= 38px width on smallest screens)
 * - iOS auto-zoom prevention (font-size >= 16px)
 * - inputMode="numeric" & pattern="[0-9]*" for mobile virtual keypad
 * - autoComplete="one-time-code" on all inputs for iOS & Android SMS/Email OTP autofill
 * - Handles Android keyboard backspace quirk (via onKeyDown + onBeforeInput)
 * - Seamless multi-digit paste/autofill into ANY box (not just index 0)
 * - WebOTP API (OTPCredential) support for zero-touch autofill on supported browsers
 * - Quick mobile action bar ("Paste code" / "Clear")
 */
export default function OtpInput({
  value = '',
  onChange,
  disabled = false,
  hasError = false,
  autoFocus = false,
}) {
  const refs = useRef([])
  const [canPaste, setCanPaste] = useState(false)
  const [justPasted, setJustPasted] = useState(false)

  // Check if navigator.clipboard is available for quick paste pill
  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.readText) {
      setCanPaste(true)
    }
  }, [])

  // WebOTP API integration for automatic SMS OTP verification on Android Chrome
  useEffect(() => {
    if (typeof window === 'undefined' || !('OTPCredential' in window)) return

    const ac = new AbortController()

    navigator.credentials
      .get({
        otp: { transport: ['sms'] },
        signal: ac.signal,
      })
      .then((otp) => {
        if (otp && otp.code) {
          const cleanCode = otp.code.replace(/\D/g, '').slice(0, OTP_LENGTH)
          if (cleanCode.length === OTP_LENGTH && onChange) {
            onChange(cleanCode)
            refs.current[OTP_LENGTH - 1]?.focus()
          }
        }
      })
      .catch(() => {
        // Abort or unsupported - silent fallback
      })

    return () => {
      ac.abort()
    }
  }, [onChange])

  const focusBox = (index) => {
    const target = Math.max(0, Math.min(OTP_LENGTH - 1, index))
    const box = refs.current[target]
    if (box) {
      box.focus()
      box.select?.()
    }
  }

  const handleBoxChange = (index, event) => {
    const inputVal = event.target.value
    const digits = inputVal.replace(/\D/g, '')

    if (!digits) {
      // Emptying the box
      if (value[index]) {
        const next = value.slice(0, index) + value.slice(index + 1)
        onChange?.(next)
      }
      return
    }

    // Multi-digit paste or autofill detected
    if (digits.length > 1) {
      const next = digits.slice(0, OTP_LENGTH)
      onChange?.(next)
      focusBox(Math.min(next.length, OTP_LENGTH - 1))
      return
    }

    // Single digit entry
    const char = digits[0]
    let next

    if (index < value.length) {
      // Replace existing digit at this position
      next = value.slice(0, index) + char + value.slice(index + 1)
    } else {
      // Append digit
      next = (value + char).slice(0, OTP_LENGTH)
    }

    onChange?.(next)

    if (index < OTP_LENGTH - 1) {
      focusBox(index + 1)
    }
  }

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace') {
      event.preventDefault()
      if (value[index]) {
        // Clear current digit
        const next = value.slice(0, index) + value.slice(index + 1)
        onChange?.(next)
      } else if (index > 0) {
        // Move to previous and clear it
        const next = value.slice(0, index - 1) + value.slice(index)
        onChange?.(next)
        focusBox(index - 1)
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      if (index > 0) focusBox(index - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      if (index < OTP_LENGTH - 1) focusBox(index + 1)
    } else if (event.key === 'Delete') {
      event.preventDefault()
      if (value[index]) {
        const next = value.slice(0, index) + value.slice(index + 1)
        onChange?.(next)
      }
    }
  }

  // Handle Android keyboard backspace quirk where onKeyDown doesn't report Backspace on empty inputs
  const handleBeforeInput = (index, event) => {
    if (event.inputType === 'deleteContentBackward') {
      if (!value[index] && index > 0) {
        event.preventDefault()
        const next = value.slice(0, index - 1) + value.slice(index)
        onChange?.(next)
        focusBox(index - 1)
      }
    }
  }

  const handlePaste = (event) => {
    event.preventDefault()
    const pasted = event.clipboardData
      ?.getData('text')
      ?.replace(/\D/g, '')
      ?.slice(0, OTP_LENGTH)

    if (pasted && onChange) {
      onChange(pasted)
      focusBox(Math.min(pasted.length, OTP_LENGTH - 1))
      setJustPasted(true)
      setTimeout(() => setJustPasted(false), 1500)
    }
  }

  const handleQuickPaste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      const digits = text.replace(/\D/g, '').slice(0, OTP_LENGTH)
      if (digits && onChange) {
        onChange(digits)
        focusBox(Math.min(digits.length, OTP_LENGTH - 1))
        setJustPasted(true)
        setTimeout(() => setJustPasted(false), 1500)
      }
    } catch {
      // Permission denied or unavailable
    }
  }

  const handleClear = () => {
    onChange?.('')
    focusBox(0)
  }

  return (
    <div className="w-full max-w-[360px] mx-auto select-none">
      {/* 6 Digit Input Boxes */}
      <div
        className="grid grid-cols-6 gap-1.5 xs:gap-2 sm:gap-2.5"
        role="group"
        aria-label="6-digit verification code"
      >
        {Array.from({ length: OTP_LENGTH }, (_, index) => {
          const char = value[index] || ''
          const isFilled = Boolean(char)

          return (
            <input
              key={index}
              ref={(el) => {
                refs.current[index] = el
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              maxLength={2} // Allows mobile autofill of multi-digits, intercepted by handleBoxChange
              value={char}
              onChange={(e) => handleBoxChange(index, e)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onBeforeInput={(e) => handleBeforeInput(index, e)}
              onPaste={handlePaste}
              onFocus={(e) => e.target.select?.()}
              onClick={() => {
                // If user clicks an empty box ahead of first empty position, guide focus
                if (!char && index > value.length) {
                  focusBox(value.length)
                }
              }}
              disabled={disabled}
              autoFocus={autoFocus && index === 0}
              aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
              className={`h-12 xs:h-13 sm:h-14 min-h-[48px] w-full min-w-0 rounded-xl sm:rounded-2xl border-2 text-center text-xl xs:text-2xl font-bold tracking-tight outline-none transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
                hasError
                  ? 'border-red-400 bg-red-50/50 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-500/15'
                  : isFilled
                  ? 'border-green-600/80 bg-green-50/25 text-slate-900 shadow-xs focus:border-green-600 focus:bg-white focus:ring-4 focus:ring-green-500/20'
                  : 'border-slate-200 bg-slate-50/80 text-slate-900 hover:border-slate-300 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/15'
              }`}
            />
          )
        })}
      </div>

      {/* Mobile helper action bar */}
      <div className="mt-3 flex items-center justify-between px-1 text-xs text-slate-500 min-h-[28px]">
        {/* Progress indicator */}
        <span className="font-medium text-[11px] text-slate-400">
          {value.length === OTP_LENGTH ? (
            <span className="inline-flex items-center gap-1 text-green-600 font-semibold">
              <Check className="w-3.5 h-3.5" /> All 6 digits entered
            </span>
          ) : (
            `${value.length} / ${OTP_LENGTH} digits`
          )}
        </span>

        {/* Action pills */}
        <div className="flex items-center gap-2">
          {value.length > 0 && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 active:text-red-600 py-1 px-2 rounded-md hover:bg-slate-100 transition-colors"
            >
              <X className="w-3 h-3" />
              Clear
            </button>
          )}

          {canPaste && value.length === 0 && !disabled && (
            <button
              type="button"
              onClick={handleQuickPaste}
              className={`inline-flex items-center gap-1 text-[11px] font-semibold py-1 px-2.5 rounded-full border transition-all active:scale-95 ${
                justPasted
                  ? 'border-green-300 bg-green-100 text-green-800'
                  : 'border-green-200 bg-green-50/80 text-green-700 hover:bg-green-100'
              }`}
            >
              <Clipboard className="w-3 h-3" />
              {justPasted ? 'Pasted!' : 'Paste code'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
