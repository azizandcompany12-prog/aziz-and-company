import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  useMap,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import { Crosshair, MapPin, Loader2, CheckCircle2, AlertTriangle, ExternalLink } from 'lucide-react';
import { buildGoogleMapsPinUrl, calculateDeliveryFee, calculateDistanceKm, MAX_HYDERABAD_RADIUS_KM } from '../lib/deliveryZone';

const GOOGLE_MAPS_API_KEY = ((import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '').trim();

export interface SelectedDeliveryPin {
  lat: number;
  lng: number;
  distanceKm: number;
  mapUrl: string;
}

interface DeliveryMapPickerProps {
  shopLat: number;
  shopLng: number;
  radiusKm: number;
  isBulkOrder?: boolean;
  value: SelectedDeliveryPin | null;
  onChange: (pin: SelectedDeliveryPin) => void;
  mode?: 'customer' | 'shop';
  heightClass?: string;
}

interface MapOverlaysProps {
  shopLat: number;
  shopLng: number;
  radiusKm: number;
  pin: { lat: number; lng: number } | null;
  mode: 'customer' | 'shop';
  isBulkOrder: boolean;
  onPickCoords: (lat: number, lng: number) => void;
}

const MapInner: React.FC<MapOverlaysProps> = ({
  shopLat,
  shopLng,
  radiusKm,
  pin,
  mode,
  isBulkOrder,
  onPickCoords,
}) => {
  const map = useMap();
  const status = useApiLoadingStatus();
  const circleRef = useRef<google.maps.Circle | null>(null);
  const onPickRef = useRef(onPickCoords);
  onPickRef.current = onPickCoords;

  // Imperative radius circle stored in ref (avoids React render/effect loops)
  useEffect(() => {
    if (!map || status !== APILoadingStatus.LOADED) return;
    if (typeof google === 'undefined' || !google.maps?.Circle) return;

    const strokeColor = isBulkOrder ? '#C59B27' : '#06281E';
    const fillColor = isBulkOrder ? '#EBC986' : '#10B981';

    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        map,
        center: { lat: shopLat, lng: shopLng },
        radius: radiusKm * 1000,
        strokeColor,
        strokeOpacity: 0.85,
        strokeWeight: 2,
        fillColor,
        fillOpacity: 0.12,
        clickable: false,
      });
    } else {
      circleRef.current.setCenter({ lat: shopLat, lng: shopLng });
      circleRef.current.setRadius(radiusKm * 1000);
      circleRef.current.setOptions({ strokeColor, fillColor });
    }
  }, [map, status, shopLat, shopLng, radiusKm, isBulkOrder]);

  useEffect(() => {
    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, []);

  // Tap map anywhere to drop exact pin
  useEffect(() => {
    if (!map || status !== APILoadingStatus.LOADED) return;
    const listener = map.addListener('click', (ev: google.maps.MapMouseEvent) => {
      if (!ev.latLng) return;
      onPickRef.current(ev.latLng.lat(), ev.latLng.lng());
    });
    return () => {
      listener.remove();
    };
  }, [map, status]);

  // Gently pan to selected pin when updated via GPS
  const prevPinKeyRef = useRef('');
  useEffect(() => {
    if (!map || !pin) return;
    const key = `${pin.lat.toFixed(5)},${pin.lng.toFixed(5)}`;
    if (key === prevPinKeyRef.current) return;
    prevPinKeyRef.current = key;
    map.panTo(pin);
  }, [map, pin]);

  const activePin = pin || { lat: shopLat, lng: shopLng };

  return (
    <>
      {mode === 'customer' && (
        <AdvancedMarker position={{ lat: shopLat, lng: shopLng }} title="Aziz&co. Store">
          <Pin background="#06281E" borderColor="#EBC986" glyphColor="#F5E1B5" scale={0.95} />
        </AdvancedMarker>
      )}

      {(pin || mode === 'shop') && (
        <AdvancedMarker
          position={activePin}
          draggable={true}
          title={mode === 'shop' ? 'Aziz&co. Shop Location (drag to move)' : 'Your Delivery Pin (drag to adjust)'}
          onDragEnd={(ev) => {
            if (!ev.latLng) return;
            onPickRef.current(ev.latLng.lat(), ev.latLng.lng());
          }}
        >
          <Pin
            background={mode === 'shop' ? '#06281E' : '#C59B27'}
            borderColor={mode === 'shop' ? '#EBC986' : '#06281E'}
            glyphColor={mode === 'shop' ? '#F5E1B5' : '#06281E'}
            scale={1.15}
          />
        </AdvancedMarker>
      )}
    </>
  );
};

export const DeliveryMapPicker: React.FC<DeliveryMapPickerProps> = ({
  shopLat,
  shopLng,
  radiusKm,
  isBulkOrder = false,
  value,
  onChange,
  mode = 'customer',
  heightClass = 'h-[230px]',
}) => {
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [mapFailed, setMapFailed] = useState(false);

  useEffect(() => {
    const onQuota = () => setMapFailed(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const commitCoords = useCallback(
    (lat: number, lng: number) => {
      const distanceKm = mode === 'shop' ? 0 : calculateDistanceKm(shopLat, shopLng, lat, lng);
      onChange({
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        distanceKm,
        mapUrl: buildGoogleMapsPinUrl(lat, lng),
      });
    },
    [mode, onChange, shopLat, shopLng]
  );

  const handleUseCurrentGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('GPS is not supported on this browser. Please tap your spot on the map.');
      return;
    }
    setLocating(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        commitCoords(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Location permission blocked. Please allow location or tap directly on the map.');
        } else {
          setGpsError('Could not read GPS signal. Move near a window or tap directly on the map.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 }
    );
  };

  const withinRadius = value ? value.distanceKm <= radiusKm : true;
  const outsideHyderabad = value ? value.distanceKm > MAX_HYDERABAD_RADIUS_KM : false;
  const deliveryFee = value ? calculateDeliveryFee(value.distanceKm, 'delivery', radiusKm) : 0;
  const deliveryAllowed = isBulkOrder ? !outsideHyderabad : !outsideHyderabad;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleUseCurrentGps}
          disabled={locating}
          className="flex-1 min-w-[180px] py-2.5 px-3.5 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-65 text-[#F5E1B5] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
        >
          {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crosshair className="w-4 h-4 text-[#EBC986]" />}
          <span>
            {locating
              ? 'Finding exact GPS...'
              : mode === 'shop'
                ? 'Use My Current Location as Shop Pin'
                : 'Send My Exact Current Location (GPS)'}
          </span>
        </button>

        {value && (
          <a
            href={value.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-[#06281E] inline-flex items-center gap-1"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Pin</span>
          </a>
        )}
      </div>

      {gpsError && (
        <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 font-medium">
          {gpsError}
        </p>
      )}

      {GOOGLE_MAPS_API_KEY && !mapFailed ? (
        <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border-2 border-stone-300 bg-stone-100`}>
          <APIProvider
            apiKey={GOOGLE_MAPS_API_KEY}
            libraries={['marker']}
            language="en"
            region="IN"
          >
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={{ lat: value?.lat ?? shopLat, lng: value?.lng ?? shopLng }}
              defaultZoom={mode === 'shop' ? 15 : 13}
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={false}
              fullscreenControl={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <MapInner
                shopLat={shopLat}
                shopLng={shopLng}
                radiusKm={radiusKm}
                pin={value ? { lat: value.lat, lng: value.lng } : null}
                mode={mode}
                isBulkOrder={isBulkOrder}
                onPickCoords={commitCoords}
              />
            </GoogleMap>
          </APIProvider>
          <div className="pointer-events-none absolute top-2 left-2 right-2 flex justify-center">
            <span className="bg-white/95 backdrop-blur-xs text-[10px] font-semibold text-stone-800 px-2.5 py-1 rounded-full border border-stone-200 shadow-xs">
              {mode === 'shop'
                ? 'Tap map or drag pin to Aziz&co. shop door'
                : 'Tap map or drag gold pin to your exact doorstep'}
            </span>
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-xl border border-dashed border-stone-300 bg-stone-50 text-xs text-stone-600 flex items-start gap-2">
          <MapPin className="w-4 h-4 text-[#06281E] shrink-0 mt-0.5" />
          <span>
            Tap <strong>Send My Exact Current Location (GPS)</strong> above to share your exact delivery pin with Aziz&amp;co.
          </span>
        </div>
      )}

      {value && mode === 'customer' && (
        <div
          className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 font-medium ${
            !deliveryAllowed
              ? 'bg-rose-50 border-rose-300 text-rose-900'
              : withinRadius
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          {!deliveryAllowed ? (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          ) : withinRadius ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <MapPin className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          )}
          <div className="leading-snug">
            <div>
              <strong>{value.distanceKm.toFixed(1)} km</strong> from Aziz&amp;co. shop ·{' '}
              {!deliveryAllowed
                ? `Outside Hyderabad delivery range (${MAX_HYDERABAD_RADIUS_KM} km)`
                : withinRadius
                  ? `Inside our ${radiusKm} km zone — FREE delivery`
                  : `All-Hyderabad delivery available (+₹${deliveryFee.toLocaleString('en-IN')} charge after ${radiusKm} km)`}
            </div>
            {!deliveryAllowed ? (
              <div className="text-[11px] font-normal mt-0.5">
                Please switch to <strong>I Will Pick Up</strong> or call our shop for special transport.
              </div>
            ) : !withinRadius ? (
              <div className="text-[11px] font-normal mt-0.5">
                Delivery fee is added automatically to your total. Or switch to <strong>I Will Pick Up</strong> for free.
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
