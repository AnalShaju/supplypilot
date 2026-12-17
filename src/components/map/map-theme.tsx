import { useSyncExternalStore } from "react"
import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import styles from "./theme.module.css"

const key = "supplypilot-map-theme"
let dark = false
try {
  dark = window.localStorage.getItem(key) === "charcoal"
} catch { /* Storage is optional. */ }

function subscribe(refresh: () => void) {
  window.addEventListener(key, refresh)
  return () => window.removeEventListener(key, refresh)
}

export function useMapTheme() {
  const charcoal = useSyncExternalStore(subscribe, () => dark, () => false)
  const label = charcoal ? "Use white map" : "Use dark gray map"
  return {
    className: charcoal ? styles.charcoal : styles.white,
    control: <Button aria-label={label} title={label} onClick={() => {
      dark = !dark
      try {
        localStorage.setItem(key, dark ? "charcoal" : "white")
      } catch { /* Keep the current session preference. */ }
      window.dispatchEvent(new Event(key))
    }}>{charcoal ? <Sun size={16} /> : <Moon size={16} />}</Button>,
  }
}
