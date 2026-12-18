declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

/** Fires a Meta Pixel standard event if the pixel loaded (blocked by ad blockers is fine). */
export function trackPixel(event: string, params?: Record<string, unknown>, eventId?: string) {
  try {
    window.fbq?.("track", event, params ?? {}, eventId ? { eventID: eventId } : undefined);
  } catch {
    // Tracking must never break the form.
  }
}

function readCookie(name: string): string {
  const match = document.cookie.split("; ").find(row => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : "";
}

/** Meta browser identifiers, forwarded to GHL with the lead for later matching. */
export function metaBrowserIds() {
  return { fbp: readCookie("_fbp"), fbc: readCookie("_fbc") };
}
