import { Box } from '@mui/material'
import L from 'leaflet'
import 'leaflet.markercluster'
import { useEffect, useRef } from 'react'

import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from '@/modules/tracker/model/constants'
import type { TrackedObject } from '@/modules/tracker/model/types'

type TrackerMapProps = {
  readonly objects: readonly TrackedObject[]
}

const CLUSTERING_DISABLED_FROM_ZOOM = 15
const MAP_MAX_ZOOM = 19
const OBJECT_ICON_SIZE = 12
const OBJECT_ICON_ANCHOR = 6
const OBJECT_POPUP_ANCHOR_Y = -8
const OBJECT_STROKE_WIDTH = 2
const TILE_LAYER_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILE_LAYER_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const ROOT_BOX_SX = { width: '100%', height: '100%' } as const
const MARKER_COLORS_BY_STATE = {
  active: '#2e7d32',
  lost: '#ed6c02',
} as const

type LeafletContainerElement = HTMLDivElement & {
  _leaflet_id?: number
}
type ObjectIconsByState = Readonly<Record<TrackedObject['state'], L.DivIcon>>

const getMarkerColor = (state: TrackedObject['state']): string =>
  MARKER_COLORS_BY_STATE[state]

const createObjectIcon = (state: TrackedObject['state']): L.DivIcon =>
  L.divIcon({
    className: '',
    html: `<span style="display:block;width:${OBJECT_ICON_SIZE}px;height:${OBJECT_ICON_SIZE}px;border-radius:50%;border:${OBJECT_STROKE_WIDTH}px solid ${getMarkerColor(state)};background:#ffffff;"></span>`,
    iconSize: [OBJECT_ICON_SIZE, OBJECT_ICON_SIZE],
    iconAnchor: [OBJECT_ICON_ANCHOR, OBJECT_ICON_ANCHOR],
    popupAnchor: [0, OBJECT_POPUP_ANCHOR_Y],
  })
const OBJECT_ICONS_BY_STATE: ObjectIconsByState = {
  active: createObjectIcon('active'),
  lost: createObjectIcon('lost'),
}

const formatCoordinates = (latitude: number, longitude: number): string =>
  `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`

const resetLeafletContainer = (container: HTMLDivElement): LeafletContainerElement => {
  const nextContainer = container as LeafletContainerElement
  if (nextContainer._leaflet_id !== undefined) {
    delete nextContainer._leaflet_id
  }
  return nextContainer
}

const createObjectPopupContent = (object: TrackedObject): string =>
  `<strong>${object.id}</strong><br/>` +
  `State: ${object.state}<br/>` +
  `Coordinates: ${formatCoordinates(object.latitude, object.longitude)}<br/>` +
  `Direction: ${object.direction.toFixed(1)}°`

export const TrackerMap = ({ objects }: TrackerMapProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markersLayerRef = useRef<L.MarkerClusterGroup | null>(null)
  const markersByIdRef = useRef<Map<string, L.Marker>>(new Map())
  const popupContentByIdRef = useRef<Map<string, string>>(new Map())

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return
    }

    const container = resetLeafletContainer(containerRef.current)

    const map = L.map(container, { maxZoom: MAP_MAX_ZOOM }).setView(
      [DEFAULT_MAP_CENTER[0], DEFAULT_MAP_CENTER[1]],
      DEFAULT_MAP_ZOOM
    )
    const markersLayer = L.markerClusterGroup({
      disableClusteringAtZoom: CLUSTERING_DISABLED_FROM_ZOOM,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      removeOutsideVisibleBounds: true,
    }).addTo(map)

    L.tileLayer(TILE_LAYER_URL, {
      maxZoom: MAP_MAX_ZOOM,
      attribution: TILE_LAYER_ATTRIBUTION,
    }).addTo(map)

    const markersById = markersByIdRef.current
    const popupContentById = popupContentByIdRef.current
    mapRef.current = map
    markersLayerRef.current = markersLayer

    return () => {
      map.remove()
      mapRef.current = null
      markersLayerRef.current = null
      markersById.clear()
      popupContentById.clear()
    }
  }, [])

  useEffect(() => {
    const markersLayer = markersLayerRef.current
    if (!markersLayer) {
      return
    }
    const markersById = markersByIdRef.current
    const popupContentById = popupContentByIdRef.current
    const objectsById = new Map<string, TrackedObject>()
    objects.forEach(object => {
      objectsById.set(object.id, object)
    })

    Array.from(markersById.keys()).forEach(id => {
      if (objectsById.has(id)) {
        return
      }
      const marker = markersById.get(id)
      if (marker) {
        markersLayer.removeLayer(marker)
        markersById.delete(id)
        popupContentById.delete(id)
      }
    })

    objects.forEach(object => {
      const existingMarker = markersById.get(object.id)
      if (existingMarker) {
        const currentLatLng = existingMarker.getLatLng()
        const hasPositionChanged =
          currentLatLng.lat !== object.latitude || currentLatLng.lng !== object.longitude
        if (hasPositionChanged) {
          existingMarker.setLatLng([object.latitude, object.longitude])
        }

        const currentIcon = existingMarker.getIcon()
        const targetIcon = OBJECT_ICONS_BY_STATE[object.state]
        if (currentIcon !== targetIcon) {
          existingMarker.setIcon(targetIcon)
        }

        const newPopupContent = createObjectPopupContent(object)
        const cachedPopupContent = popupContentById.get(object.id)
        if (cachedPopupContent !== newPopupContent) {
          existingMarker.setPopupContent(newPopupContent)
          popupContentById.set(object.id, newPopupContent)
        }
        return
      }

      const popupContent = createObjectPopupContent(object)
      const marker = L.marker([object.latitude, object.longitude], {
        icon: OBJECT_ICONS_BY_STATE[object.state],
      })
        .bindPopup(popupContent)
        .addTo(markersLayer)
      markersById.set(object.id, marker)
      popupContentById.set(object.id, popupContent)
    })
  }, [objects])

  return <Box ref={containerRef} sx={ROOT_BOX_SX} />
}
