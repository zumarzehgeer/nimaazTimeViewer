import { useState, type InputHTMLAttributes } from 'react'

type NumberInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: number
  onValue: (value: number) => void
}

/**
 * A whole-number field that leaves what is being typed alone. A lone minus sign or an emptied
 * field counts as 0 without being overwritten by it, which would turn "-5" into 5.
 */
export function NumberInput({ value, onValue, onBlur, ...props }: NumberInputProps) {
  const [typed, setTyped] = useState<string | null>(null)
  return (
    <input
      {...props}
      type="number"
      // The typed text stays while it still means the stored number; a limit or a reset replaces it.
      value={typed !== null && Number(typed) === value ? typed : String(value)}
      onChange={(e) => {
        const text = e.target.value
        const number = Math.round(Number(text))
        setTyped(text)
        onValue(Number.isFinite(number) ? number : 0)
      }}
      onBlur={(e) => { setTyped(null); onBlur?.(e) }}
    />
  )
}
