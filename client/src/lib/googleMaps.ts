declare global {
  interface Window {
    google?: typeof google;
  }
}

let mapsScriptPromise: Promise<void> | null = null;

/**
 * Loads Google Places for address autocomplete when VITE_GOOGLE_MAPS_API_KEY is set.
 * Without a key the form still works with manual address entry.
 */
export function loadGoogleMapsPlaces(): Promise<void> {
  if (typeof window !== "undefined" && window.google?.maps?.places) return Promise.resolve();
  if (mapsScriptPromise) return mapsScriptPromise;

  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  if (!key) return Promise.reject(new Error("Maps is not configured"));

  mapsScriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&libraries=places`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      mapsScriptPromise = null;
      reject(new Error("Failed to load Google Maps Places"));
    };
    document.head.appendChild(script);
  });

  return mapsScriptPromise;
}
