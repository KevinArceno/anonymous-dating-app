import type { StyleSpecification } from 'maplibre-gl'

export const MOTH_MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    esri: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 16,
      attribution:
        'Tiles &copy; <a href="https://www.esri.com/en-us/arcgis/products/arcgis-online/overview" target="_blank" rel="noreferrer">Esri</a> &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': '#0b0e13' },
    },
    {
      id: 'esri-dark',
      type: 'raster',
      source: 'esri',
      paint: {
        'raster-opacity': 0.96,
        'raster-saturation': -0.1,
        'raster-contrast': 0.06,
      },
    },
  ],
}
