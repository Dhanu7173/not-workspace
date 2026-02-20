// Local storage helpers for offline/fallback mode

// Check if we're in a browser environment
const isBrowser = typeof window !== "undefined"

// Save data to local storage
export function saveToLocalStorage(key: string, data: any): void {
  if (!isBrowser) return
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (error) {
    console.error(`Error saving to localStorage: ${key}`, error)
  }
}

// Get data from local storage
export function getFromLocalStorage<T>(key: string, defaultValue: T): T {
  if (!isBrowser) return defaultValue
  try {
    const item = localStorage.getItem(key)
    return item ? JSON.parse(item) : defaultValue
  } catch (error) {
    console.error(`Error reading from localStorage: ${key}`, error)
    return defaultValue
  }
}

// Remove data from local storage
export function removeFromLocalStorage(key: string): void {
  if (!isBrowser) return
  try {
    localStorage.removeItem(key)
  } catch (error) {
    console.error(`Error removing from localStorage: ${key}`, error)
  }
}

// Local storage keys
export const LOCAL_STORAGE_KEYS = {
  GUEST_USER: "chess_guest_user",
  GAME_ROOMS: "chess_game_rooms",
}
