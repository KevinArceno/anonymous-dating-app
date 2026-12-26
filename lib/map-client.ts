type MaplibreModule = typeof import('maplibre-gl')

let maplibrePromise: Promise<MaplibreModule> | null = null

// MapLibre resolves its worker relative to import.meta.url, which bundlers rewrite to a
// non-HTTP URL. Point it at the worker copy served from public so tiles can load.
export function loadMaplibre(): Promise<MaplibreModule> {
  maplibrePromise ??= import('maplibre-gl').then((maplibregl) => {
    maplibregl.setWorkerUrl('/maplibre/maplibre-gl-worker.mjs')
    return maplibregl
  })
  return maplibrePromise
}
