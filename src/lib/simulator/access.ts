/**
 * The simulator endpoints need an access code (SIMULATOR_KEY on the server). The simulator page
 * asks the person for it once; it is kept in this browser only and sent as a header on every
 * simulator call. Without it the server answers UNAUTHORIZED, which the page can turn into a prompt.
 */
const STORAGE_KEY = "supplypilot.simulatorKey";

export function getSimulatorKey(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setSimulatorKey(key: string): void {
  window.localStorage.setItem(STORAGE_KEY, key.trim());
}

export function clearSimulatorKey(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

/** Headers for a simulator request. */
export function simulatorHeaders(): Record<string, string> {
  const key = getSimulatorKey();
  return key ? { "x-simulator-key": key } : {};
}
