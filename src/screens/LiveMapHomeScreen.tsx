import React, { useCallback, useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { ChevronRight, Clock, RefreshCw } from 'lucide-react';
import {
  OurlyBellIcon,
  OurlyCameraIcon,
  OurlyGpsIcon,
  OurlyLayersIcon,
  OurlySettingsIcon,
} from '../components/OurlyIcons';
import { ourlyRepository } from '../data/ourlyRepository';
import { useOurly } from '../context/OurlyContext';
import {
  type CoupleSpace,
  type PartnerLocation,
  computeDaysTogether,
  haversineKm,
  locationForUid,
  myAvatarInSpace,
  myNameInSpace,
  partnerAvatarInSpace,
  partnerNameInSpace,
  partnerUidFor,
} from '../models/ourlyModels';
import {
  EditorialCard,
  GeodesicMapCanvas,
  PartnerAvatar,
  type Point2D,
  projectPartnerPoints,
} from '../components/OurlyWidgets';

interface LiveMapHomeScreenProps {
  space: CoupleSpace;
  myUid: string;
  onOpenSettings: () => void;
  onOpenNotifications: () => void;
  onOpenAnniversaries: () => void;
  onOpenSavedSpots: () => void;
  onOpenQuickSnap: () => void;
}

const ARC_SOURCE_ID = 'ourly-geodesic-arc';
const ARC_LAYER_ID = 'ourly-geodesic-arc-line';

function buildCurvedArcGeoJson(
  a: PartnerLocation | null,
  b: PartnerLocation | null,
): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  if (!a || !b) {
    return { type: 'FeatureCollection', features: [] };
  }
  const steps = 48;
  const coords: Array<[number, number]> = [];
  const dLng = b.lng - a.lng;
  const dLat = b.lat - a.lat;
  const dist = Math.hypot(dLng, dLat);
  const midLng = (a.lng + b.lng) / 2;
  const midLat = (a.lat + b.lat) / 2;
  const ctrlLng = midLng - dLat * 0.14;
  const ctrlLat = midLat + dLng * 0.14 + Math.min(4, dist * 0.08);

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const lng = inv * inv * a.lng + 2 * inv * t * ctrlLng + t * t * b.lng;
    const lat = inv * inv * a.lat + 2 * inv * t * ctrlLat + t * t * b.lat;
    coords.push([lng, lat]);
  }

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: coords,
        },
      },
    ],
  };
}

function getMapboxStyleUrl(coastalStyle: boolean, dark: boolean): string {
  if (coastalStyle) {
    return dark
      ? 'mapbox://styles/mapbox/navigation-night-v1'
      : 'mapbox://styles/mapbox/outdoors-v12';
  }
  return dark
    ? 'mapbox://styles/mapbox/dark-v11'
    : 'mapbox://styles/mapbox/light-v11';
}

export const LiveMapHomeScreen: React.FC<LiveMapHomeScreenProps> = ({
  space,
  myUid,
  onOpenSettings,
  onOpenNotifications,
  onOpenAnniversaries,
  onOpenSavedSpots,
  onOpenQuickSnap,
}) => {
  const { unreadCount, resolvedDark, showSnackbar } = useOurly();
  const mapboxToken = (import.meta.env.VITE_MAPBOX_TOKEN ?? '').trim();

  const [coastalStyle, setCoastalStyle] = useState(true);
  const [syncingGps, setSyncingGps] = useState(false);
  const [hasGpsPermission, setHasGpsPermission] = useState(false);
  const [sessionStart, setSessionStart] = useState(() => Date.now());
  const [mapboxFailed, setMapboxFailed] = useState(false);
  const [panOffset, setPanOffset] = useState<Point2D>({ x: 0, y: 0 });
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [screenPins, setScreenPins] = useState<{
    myPos: Point2D | null;
    partnerPos: Point2D | null;
  }>({ myPos: null, partnerPos: null });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const mapLoadedRef = useRef(false);
  const appliedStyleUrlRef = useRef<string | null>(null);
  const pendingStyleUrlRef = useRef<string | null>(null);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const days = computeDaysTogether(space.relationshipStartDate);
  const partnerUid = partnerUidFor(space, myUid);
  const myLoc = locationForUid(space, myUid);
  const partnerLoc = locationForUid(space, partnerUid);
  const distanceKm = myLoc && partnerLoc ? haversineKm(myLoc, partnerLoc) : null;
  const stayMinutes = Math.max(
    1,
    Math.min(999, Math.floor((Date.now() - sessionStart) / 60000) || 1),
  );

  const useMapbox = Boolean(mapboxToken) && !mapboxFailed;

  const myLocRef = useRef<PartnerLocation | null>(myLoc);
  const partnerLocRef = useRef<PartnerLocation | null>(partnerLoc);
  const coastalStyleRef = useRef(coastalStyle);
  const resolvedDarkRef = useRef(resolvedDark);
  myLocRef.current = myLoc;
  partnerLocRef.current = partnerLoc;
  coastalStyleRef.current = coastalStyle;
  resolvedDarkRef.current = resolvedDark;

  const syncPinsFromMap = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    try {
      const a = myLocRef.current;
      const b = partnerLocRef.current;
      const myProj = a ? map.project([a.lng, a.lat]) : null;
      const partnerProj = b ? map.project([b.lng, b.lat]) : null;
      setScreenPins({
        myPos: myProj ? { x: myProj.x, y: myProj.y } : null,
        partnerPos: partnerProj ? { x: partnerProj.x, y: partnerProj.y } : null,
      });
    } catch {
      // Map may be mid-disposal
    }
  }, []);

  const syncArcLayer = useCallback((map: mapboxgl.Map) => {
    try {
      if (!map.isStyleLoaded()) return;
      const data = buildCurvedArcGeoJson(myLocRef.current, partnerLocRef.current);
      const lineColor = coastalStyleRef.current
        ? resolvedDarkRef.current
          ? '#A78BFA'
          : '#8A6CF5'
        : resolvedDarkRef.current
          ? '#E88B9E'
          : '#B84A62';

      const existing = map.getSource(ARC_SOURCE_ID) as mapboxgl.GeoJSONSource | undefined;
      if (existing) {
        existing.setData(data);
        if (map.getLayer(ARC_LAYER_ID)) {
          map.setPaintProperty(ARC_LAYER_ID, 'line-color', lineColor);
        }
        return;
      }

      map.addSource(ARC_SOURCE_ID, {
        type: 'geojson',
        data,
      });
      map.addLayer({
        id: ARC_LAYER_ID,
        type: 'line',
        source: ARC_SOURCE_ID,
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': lineColor,
          'line-width': 4,
          'line-dasharray': [2.2, 2.2],
        },
      });
    } catch {
      // Style may still be transitioning
    }
  }, []);

  const fitMapToPins = useCallback((animate = true) => {
    const map = mapRef.current;
    if (!map) return;
    try {
      const a = myLocRef.current;
      const b = partnerLocRef.current;
      if (a && b) {
        const bounds = new mapboxgl.LngLatBounds([a.lng, a.lat], [a.lng, a.lat]);
        bounds.extend([b.lng, b.lat]);
        map.fitBounds(bounds, {
          padding: { top: 130, bottom: 130, left: 72, right: 86 },
          maxZoom: 13,
          duration: animate ? 850 : 0,
        });
      } else if (a || b) {
        const target = (a ?? b)!;
        map.flyTo({
          center: [target.lng, target.lat],
          zoom: 12,
          duration: animate ? 850 : 0,
        });
      }
    } catch {
      // Ignore if map is disposing
    }
  }, []);

  // Track container dimensions for fallback canvas & map resize
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      setSize({ width: el.clientWidth, height: el.clientHeight });
      if (mapRef.current && mapLoadedRef.current) {
        try {
          mapRef.current.resize();
        } catch {
          // Ignore resize if disposing
        }
      }
      syncPinsFromMap();
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [syncPinsFromMap]);

  // Initialize Mapbox GL instance (deferred by 1 frame to avoid React StrictMode mid-fetch removal)
  useEffect(() => {
    if (!useMapbox) return;

    let cancelled = false;
    let map: mapboxgl.Map | null = null;
    let removeRequested = false;
    let removed = false;

    const safelyRemoveMap = (instance: mapboxgl.Map) => {
      if (removed) return;
      removed = true;
      try {
        instance.remove();
      } catch {
        // Ignore internal Mapbox cleanup errors
      }
    };

    const applyPendingStyleIfNeeded = (instance: mapboxgl.Map) => {
      const queued = pendingStyleUrlRef.current;
      if (queued && queued !== appliedStyleUrlRef.current && !removed) {
        pendingStyleUrlRef.current = null;
        appliedStyleUrlRef.current = queued;
        mapLoadedRef.current = false;
        instance.setStyle(queued);
      }
    };

    const rafId = window.requestAnimationFrame(() => {
      const container = mapContainerRef.current;
      if (cancelled || !container) return;

      try {
        container.innerHTML = '';
        mapboxgl.accessToken = mapboxToken;
        const initialStyleUrl = getMapboxStyleUrl(
          coastalStyleRef.current,
          resolvedDarkRef.current,
        );
        const initialCenter: [number, number] = myLocRef.current
          ? [myLocRef.current.lng, myLocRef.current.lat]
          : partnerLocRef.current
            ? [partnerLocRef.current.lng, partnerLocRef.current.lat]
            : [122.9509, 10.6765];

        appliedStyleUrlRef.current = initialStyleUrl;
        pendingStyleUrlRef.current = null;
        mapLoadedRef.current = false;

        map = new mapboxgl.Map({
          container,
          style: initialStyleUrl,
          center: initialCenter,
          zoom: myLocRef.current || partnerLocRef.current ? 11 : 4.5,
          attributionControl: false,
        });
        mapRef.current = map;

        const instance = map;

        instance.on('load', () => {
          mapLoadedRef.current = true;
          if (removeRequested || cancelled) {
            safelyRemoveMap(instance);
            return;
          }
          syncArcLayer(instance);
          fitMapToPins(false);
          syncPinsFromMap();
          applyPendingStyleIfNeeded(instance);
        });

        instance.on('style.load', () => {
          if (removeRequested || cancelled) return;
          syncArcLayer(instance);
          syncPinsFromMap();
        });

        instance.on('idle', () => {
          mapLoadedRef.current = true;
          if (removeRequested || cancelled) {
            safelyRemoveMap(instance);
            return;
          }
          applyPendingStyleIfNeeded(instance);
        });

        instance.on('move', () => {
          if (!cancelled && !removeRequested) syncPinsFromMap();
        });
        instance.on('zoom', () => {
          if (!cancelled && !removeRequested) syncPinsFromMap();
        });
        instance.on('resize', () => {
          if (!cancelled && !removeRequested) syncPinsFromMap();
        });
        instance.on('error', (e) => {
          if (e.error && /unauthorized|token|webgl/i.test(e.error.message)) {
            setMapboxFailed(true);
          }
        });
      } catch {
        setMapboxFailed(true);
      }
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      const instance = map;
      mapRef.current = null;
      appliedStyleUrlRef.current = null;
      pendingStyleUrlRef.current = null;
      if (instance) {
        if (mapLoadedRef.current) {
          mapLoadedRef.current = false;
          safelyRemoveMap(instance);
        } else {
          // Defer removal until full load/idle settles so Mapbox GL v3 does not throw on torn-down painter/images
          removeRequested = true;
        }
      }
    };
  }, [useMapbox, mapboxToken, syncArcLayer, fitMapToPins, syncPinsFromMap]);

  // Switch Mapbox style only when layer toggle or dark theme actually changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !useMapbox) return;
    const nextStyleUrl = getMapboxStyleUrl(coastalStyle, resolvedDark);
    if (appliedStyleUrlRef.current === nextStyleUrl) return;
    if (!mapLoadedRef.current) {
      pendingStyleUrlRef.current = nextStyleUrl;
      return;
    }
    appliedStyleUrlRef.current = nextStyleUrl;
    mapLoadedRef.current = false;
    map.setStyle(nextStyleUrl);
  }, [coastalStyle, resolvedDark, useMapbox]);

  // Update arc & pins whenever partner coordinates change
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !useMapbox || !mapLoadedRef.current) return;
    syncArcLayer(map);
    syncPinsFromMap();
  }, [
    myLoc?.lat,
    myLoc?.lng,
    partnerLoc?.lat,
    partnerLoc?.lng,
    syncArcLayer,
    syncPinsFromMap,
    useMapbox,
  ]);

  const pushPosition = useCallback(
    (lat: number, lng: number) => {
      const existing = locationForUid(space, myUid);
      const label = existing?.label ? existing.label : 'Live GPS';
      ourlyRepository.updateHomeLocation({
        spaceId: space.id,
        targetUid: myUid,
        label,
        lat,
        lng,
      });
      setSessionStart(Date.now());
      window.setTimeout(() => fitMapToPins(true), 80);
    },
    [space, myUid, fitMapToPins],
  );

  const requestGpsUpdate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      showSnackbar('Geolocation is not supported in this browser. Use Save spot to pin manually.');
      return;
    }
    setSyncingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setHasGpsPermission(true);
        pushPosition(pos.coords.latitude, pos.coords.longitude);
        setSyncingGps(false);
        showSnackbar('Live GPS location synced!');
      },
      () => {
        setSyncingGps(false);
        showSnackbar('Location permission unavailable. Tap "Save spot?" to pin manually.');
      },
      { enableHighAccuracy: false, timeout: 10000 },
    );
  }, [pushPosition, showSnackbar]);

  const fallbackProjected = projectPartnerPoints({
    width: size.width || 800,
    height: size.height || 600,
    myLoc,
    partnerLoc,
    panOffset,
  });

  const activePins = useMapbox ? screenPins : fallbackProjected;
  const midPoint =
    activePins.myPos && activePins.partnerPos
      ? {
          x: (activePins.myPos.x + activePins.partnerPos.x) / 2,
          y: (activePins.myPos.y + activePins.partnerPos.y) / 2,
        }
      : null;

  const handleFallbackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (useMapbox) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleFallbackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (useMapbox || !dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    setPanOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
  };

  const handleFallbackPointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handleFallbackPointerDown}
      onPointerMove={handleFallbackPointerMove}
      onPointerUp={handleFallbackPointerUp}
      onPointerCancel={handleFallbackPointerUp}
      className="relative w-full h-full overflow-hidden select-none"
    >
      {/* Interactive Mapbox GL canvas or stylized fallback */}
      {useMapbox ? (
        <div ref={mapContainerRef} className="absolute inset-0 w-full h-full" />
      ) : (
        <div className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing">
          <GeodesicMapCanvas
            width={size.width}
            height={size.height}
            coastalStyle={coastalStyle}
            resolvedDark={resolvedDark}
            myPoint={fallbackProjected.myPos}
            partnerPoint={fallbackProjected.partnerPos}
            panOffset={panOffset}
          />
        </div>
      )}

      {/* Partner map pin */}
      {activePins.partnerPos && (
        <PositionedMapPin
          position={activePins.partnerPos}
          name={partnerNameInSpace(space, myUid)}
          avatarBase64={partnerAvatarInSpace(space, myUid)}
          cityLabel={partnerLoc?.label || 'Partner'}
          stayLabel="Partner pin"
          showGpsBadge={false}
          accentColor="var(--secondary)"
          onClick={onOpenSavedSpots}
        />
      )}

      {/* My live GPS pin */}
      {activePins.myPos && (
        <PositionedMapPin
          position={activePins.myPos}
          name={myNameInSpace(space, myUid)}
          avatarBase64={myAvatarInSpace(space, myUid)}
          cityLabel={myLoc?.label || 'You'}
          stayLabel={`Stay ${stayMinutes}min`}
          showGpsBadge={true}
          accentColor="var(--gps-pulse)"
          onClick={requestGpsUpdate}
        />
      )}

      {/* Distance badge along geodesic arc */}
      {midPoint && distanceKm !== null && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full text-white text-[12px] font-bold shadow-md pointer-events-none z-10"
          style={{
            left: midPoint.x,
            top: midPoint.y,
            backgroundColor: coastalStyle ? 'var(--gps-pulse)' : 'var(--primary)',
          }}
        >
          {distanceKm < 1
            ? `${Math.round(distanceKm * 1000)} m`
            : `${distanceKm.toFixed(distanceKm < 10 ? 1 : 0)} km`}
        </div>
      )}

      {/* Empty location callout when no GPS pin exists yet */}
      {!myLoc && !partnerLoc && (
        <div className="absolute inset-0 flex items-center justify-center px-7 pointer-events-none z-10">
          <div className="w-full max-w-[360px] pointer-events-auto">
            <EditorialCard className="text-center shadow-lg">
              <div className="flex flex-col items-center">
                <OurlyGpsIcon size={38} locked style={{ color: 'var(--primary)' }} />
                <h2 className="font-editorial text-[20px] font-semibold mt-3">
                  Share your live GPS spot
                </h2>
                <p
                  className="text-[12px] mt-1.5 leading-relaxed"
                  style={{ color: 'var(--on-surface-variant)' }}
                >
                  Turn on GPS to show your avatar on the map and track the live distance between you two.
                </p>
                <button
                  type="button"
                  onClick={requestGpsUpdate}
                  className="mt-4 inline-flex items-center gap-2 px-5 py-3 rounded-[20px] font-semibold text-[14px] cursor-pointer transition-opacity hover:opacity-95"
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: 'var(--on-primary)',
                  }}
                >
                  <OurlyGpsIcon size={18} />
                  <span>Enable Live GPS</span>
                </button>
              </div>
            </EditorialCard>
          </div>
        </div>
      )}

      {/* TOP OVERLAY BAR: Settings, "Together for X days" ribbon, Notifications */}
      <div className="absolute top-0 left-0 right-0 px-4 pt-3.5 flex items-center justify-between pointer-events-none z-20">
        <div className="pointer-events-auto">
          <FloatingCircleButton
            icon={<OurlySettingsIcon size={21} />}
            tooltip="Settings"
            onClick={onOpenSettings}
          />
        </div>

        <button
          type="button"
          onClick={onOpenAnniversaries}
          className="pointer-events-auto px-5 py-2.5 rounded-[22px] text-center shadow-md cursor-pointer transition-transform active:scale-95"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--surface) 96%, transparent)',
            border: '2.2px solid var(--accent-ribbon-border)',
          }}
        >
          <div className="text-[11px] font-medium leading-tight" style={{ color: 'var(--on-surface-variant)' }}>
            Together for
          </div>
          <div className="text-[16px] font-extrabold leading-tight mt-0.5">
            {days.totalDays} days
          </div>
        </button>

        <div className="pointer-events-auto">
          <FloatingCircleButton
            icon={<OurlyBellIcon size={21} />}
            tooltip="Notifications"
            badgeCount={unreadCount}
            onClick={onOpenNotifications}
          />
        </div>
      </div>

      {/* Floating "Save spot? >" pill (bottom left) */}
      <button
        type="button"
        onClick={onOpenSavedSpots}
        className="absolute left-4 bottom-6 px-4 py-3 rounded-[24px] shadow-md flex items-center gap-2.5 cursor-pointer transition-transform active:scale-95 z-20"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--surface) 96%, transparent)',
        }}
      >
        <span className="text-[12px]" style={{ color: 'var(--on-surface-variant)' }}>
          {myLoc ? 'Been here before' : 'Add a spot'}
        </span>
        <span
          className="inline-flex items-center text-[14px] font-semibold"
          style={{ color: coastalStyle ? 'var(--gps-pulse)' : 'var(--primary)' }}
        >
          Save spot?
          <ChevronRight size={17} />
        </span>
      </button>

      {/* RIGHT FLOATING ACTION STACK: Quick Snap Camera, Recenter GPS, Layers */}
      <div className="absolute right-4 bottom-6 flex flex-col items-center gap-3 z-20">
        <button
          type="button"
          onClick={onOpenQuickSnap}
          title="Quick Snap Camera"
          aria-label="Quick Snap Camera"
          className="w-14 h-14 rounded-[18px] shadow-lg flex items-center justify-center cursor-pointer transition-transform active:scale-95"
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--on-primary)',
          }}
        >
          <OurlyCameraIcon size={24} />
        </button>

        <FloatingCircleButton
          icon={
            syncingGps ? (
              <RefreshCw size={20} className="animate-spin" />
            ) : (
              <OurlyGpsIcon size={21} locked={hasGpsPermission} />
            )
          }
          tooltip="Recenter & Sync GPS"
          onClick={() => {
            setPanOffset({ x: 0, y: 0 });
            if (useMapbox) fitMapToPins(true);
            requestGpsUpdate();
          }}
        />

        <FloatingCircleButton
          icon={<OurlyLayersIcon size={21} />}
          tooltip={
            coastalStyle ? 'Switch to Warm Editorial map' : 'Switch to Coastal Atlas map'
          }
          onClick={() => setCoastalStyle((prev) => !prev)}
        />
      </div>
    </div>
  );
};

const FloatingCircleButton: React.FC<{
  icon: React.ReactNode;
  tooltip: string;
  onClick: () => void;
  badgeCount?: number;
}> = ({ icon, tooltip, onClick, badgeCount = 0 }) => (
  <div className="relative">
    <button
      type="button"
      onClick={onClick}
      title={tooltip}
      aria-label={tooltip}
      className="w-12 h-12 rounded-full shadow-md flex items-center justify-center cursor-pointer transition-transform active:scale-95"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--surface) 96%, transparent)',
        color: 'var(--on-surface)',
      }}
    >
      {icon}
    </button>
    {badgeCount > 0 && (
      <span
        className="absolute -top-0.5 -right-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none"
        style={{
          backgroundColor: 'var(--primary)',
          color: 'var(--on-primary)',
        }}
      >
        {badgeCount > 9 ? '9+' : badgeCount}
      </span>
    )}
  </div>
);

const PositionedMapPin: React.FC<{
  position: Point2D;
  name: string;
  avatarBase64: string;
  cityLabel: string;
  stayLabel: string;
  showGpsBadge: boolean;
  accentColor: string;
  onClick: () => void;
}> = ({
  position,
  name,
  avatarBase64,
  cityLabel,
  stayLabel,
  showGpsBadge,
  accentColor,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="absolute -translate-x-1/2 -translate-y-1/2 w-[116px] flex flex-col items-center cursor-pointer z-10"
    style={{ left: position.x, top: position.y }}
  >
    <div
      className="px-2.5 py-1 rounded-[14px] shadow-sm inline-flex items-center gap-1 max-w-full"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--surface) 96%, transparent)',
      }}
    >
      <Clock size={12} style={{ color: 'var(--on-surface-variant)' }} />
      <span className="text-[11px] font-medium truncate" style={{ color: 'var(--on-surface-variant)' }}>
        {stayLabel}
      </span>
    </div>

    <div className="relative mt-1.5 flex items-center justify-center">
      <div
        className="absolute w-[58px] h-[58px] rounded-full animate-gps-pulse pointer-events-none"
        style={{ backgroundColor: accentColor }}
      />
      <PartnerAvatar
        name={name}
        photoBase64={avatarBase64}
        size={58}
        borderColor="#FFFFFF"
        borderWidth={3.5}
      />
    </div>

    <div className="mt-1">
      {showGpsBadge ? (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold text-white bg-[#222226]/80">
          <span className="w-1.5 h-1.5 rounded-full bg-[#FF4D6D]" />
          GPS ›
        </span>
      ) : (
        <span
          className="inline-block max-w-[108px] truncate px-2 py-0.5 rounded-[10px] text-[11px] font-bold"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--surface) 92%, transparent)',
            color: 'var(--on-surface)',
          }}
        >
          {cityLabel}
        </span>
      )}
    </div>
  </button>
);
