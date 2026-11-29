// Drum 90: on-device saving. Progress lives in localStorage on this device only; Export/Import moves it.
import { newState, migrate } from './logic.js';

const KEY = 'drum90.progress.v1';
let memory = null; // fallback when storage is blocked (private mode etc.)

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch { /* blocked or corrupt: start fresh in memory */ }
  return memory || newState();
}

export function save(state) {
  memory = state;
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export function clear() {
  memory = null;
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

// Ask the browser not to evict our data (installed PWAs usually get this automatically).
export async function persist() {
  try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch { /* ignore */ }
  return false;
}
