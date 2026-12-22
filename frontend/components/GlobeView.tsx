'use client';
import { useRef, useEffect, useState, useCallback } from 'react';
import Globe from 'react-globe.gl';

export interface GlobePoint {
  id: string;
  lat: number;
  lng: number;
  name: string;
  severity: string;
  type: string;
  location?: string | null;
}

const COLORS: Record<string, string> = {
  CRITICAL: '#ef4444',
  HIGH:     '#f97316',
  MODERATE: '#eab308',
  LOW:      '#22c55e',
};

/** Crisis names come from users and news feeds, so they must never be parsed as HTML. */
function setLabelText(el: HTMLElement, text: string, selected: boolean) {
  const span = document.createElement('span');
  span.style.cssText = `font-size:11px;font-weight:${selected ? '700' : '500'};color:rgba(255,255,255,${selected ? '1' : '0.85'})`;
  span.textContent = text;
  el.replaceChildren(span);
}

function makeEl(pt: GlobePoint, selected: boolean, onClick: () => void): HTMLElement {
  const color = COLORS[pt.severity] ?? '#94a3b8';
  const short = pt.name.length > 20 ? pt.name.slice(0, 18) + '…' : pt.name;
  const el = document.createElement('div');
  el.style.cssText = [
    'pointer-events:auto',
    'cursor:pointer',
    'user-select:none',
    'font-family:system-ui,sans-serif',
    `background:${selected ? 'rgba(5,5,15,0.90)' : 'rgba(5,5,15,0.30)'}`,
    'color:#fff',
    `border-left:3px solid ${color}`,
    'border-top:1px solid rgba(255,255,255,0.10)',
    'border-right:1px solid rgba(255,255,255,0.10)',
    'border-bottom:1px solid rgba(255,255,255,0.10)',
    'padding:3px 8px 3px 6px',
    'border-radius:10px',
    'white-space:nowrap',
    'overflow:hidden',
    'text-overflow:ellipsis',
    'max-width:160px',
    'box-shadow:0 2px 6px rgba(0,0,0,0.35)',
    'transform-origin:bottom left',
    `opacity:${selected ? '1' : '0.95'}`,
  ].join(';');
  setLabelText(el, short, selected);
  el.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
  return el;
}

interface Props {
  points: GlobePoint[];
  selectedId: string | null;
  onSelect: (pt: GlobePoint) => void;
  userLocation?: { lat: number; lng: number } | null;
}

export default function GlobeView({ points, selectedId, onSelect, userLocation }: Props) {
  const globeRef    = useRef<any>(null);
  const wrapRef     = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const homePovSet  = useRef(false);
  const labelEls    = useRef<Map<string, HTMLElement>>(new Map());
  const selectedRef = useRef<string | null>(selectedId);
  const onSelectRef = useRef(onSelect);
  const pointsRef   = useRef(points);

  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);
  useEffect(() => { pointsRef.current = points; }, [points]);

  useEffect(() => {
    const container = wrapRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() =>
      setDims({ w: container.clientWidth, h: container.clientHeight })
    );
    ro.observe(container);
    setDims({ w: container.clientWidth, h: container.clientHeight });
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!globeRef.current || dims.w === 0) return;
    const ctrl = globeRef.current.controls();
    if (!ctrl) return;
    // Don't start rotation when a crisis is already pre-selected (e.g. URL-param navigation)
    ctrl.autoRotate = !selectedRef.current;
    ctrl.autoRotateSpeed = 0.4;
    ctrl.enableZoom = true;
    ctrl.minDistance = 180;
    ctrl.maxDistance = 700;

    const stopRotation = () => { ctrl.autoRotate = false; };
    ctrl.addEventListener('start', stopRotation);

    // Fade non-selected labels based on zoom + angular distance; keep selected bright
    const updateScale = () => {
      const pov = globeRef.current?.pointOfView();
      if (!pov) return;
      const altT = Math.max(0, Math.min(1, (pov.altitude - 0.8) / 1.4));

      labelEls.current.forEach((el, id) => {
        const pt = pointsRef.current.find((p) => p.id === id);
        if (!pt) return;
        if (id === selectedRef.current) {
          const dLat = Math.abs(pt.lat - pov.lat);
          const dLng = Math.abs(((pt.lng - pov.lng + 540) % 360) - 180);
          const prox = Math.max(0, Math.min(1, 1 - Math.sqrt(dLat * dLat + dLng * dLng) / 45));
          el.style.opacity = '1';
          el.style.transform = `scale(${(0.92 + prox * 0.08).toFixed(3)})`;
        } else {
          el.style.opacity = String((0.95 - altT * 0.1).toFixed(3));
          el.style.transform = `scale(${(1 - altT * 0.2).toFixed(3)})`;
        }
      });
    };

    ctrl.addEventListener('change', updateScale);
    updateScale();

    return () => {
      ctrl.removeEventListener('start', stopRotation);
      ctrl.removeEventListener('change', updateScale);
    };
  }, [dims]);

  useEffect(() => {
    if (!globeRef.current || !userLocation || dims.w === 0 || homePovSet.current) return;
    globeRef.current.pointOfView({ lat: userLocation.lat, lng: userLocation.lng, altitude: 2.2 });
    homePovSet.current = true;
  }, [userLocation, dims.w]);

  useEffect(() => {
    if (!selectedId || !globeRef.current || dims.w === 0) return;
    const pt = points.find((p) => p.id === selectedId);
    if (!pt) return;
    const ctrl = globeRef.current.controls();
    if (ctrl) ctrl.autoRotate = false;
    globeRef.current.pointOfView({ lat: pt.lat, lng: pt.lng, altitude: 1.6 }, 900);
    // Re-enforce after animation finishes — pointOfView can reset OrbitControls state
    const t = setTimeout(() => {
      const c = globeRef.current?.controls();
      if (c) c.autoRotate = false;
    }, 950);
    return () => clearTimeout(t);
  }, [selectedId, points, dims.w]); // dims.w ensures this re-fires once the globe is mounted after a URL-param navigation

  // Update label visual when selection changes without recreating elements
  useEffect(() => {
    const prev = selectedRef.current;
    selectedRef.current = selectedId;

    const update = (id: string | null, selected: boolean) => {
      if (!id) return;
      const el = labelEls.current.get(id);
      const pt = points.find((p) => p.id === id);
      if (!el || !pt) return;
      const color = COLORS[pt.severity] ?? '#94a3b8';
      const short = pt.name.length > 20 ? pt.name.slice(0, 18) + '…' : pt.name;
      el.style.background = selected ? 'rgba(5,5,15,0.90)' : 'rgba(5,5,15,0.30)';
      el.style.opacity    = selected ? '1' : '0.95';
      setLabelText(el, short, selected);
      // re-attach border color (unchanged but makes the update self-contained)
      el.style.borderLeft = `3px solid ${color}`;
    };

    update(prev, false);
    update(selectedId, true);
  }, [selectedId, points]);

  useEffect(() => { labelEls.current.clear(); }, [points]);

  // Stable reference — no React state in closure, all via refs
  const makeLabel = useCallback((d: any) => {
    const pt = d as GlobePoint;
    const el = makeEl(pt, pt.id === selectedRef.current, () => {
      const ctrl = globeRef.current?.controls();
      if (ctrl) ctrl.autoRotate = false;
      globeRef.current?.pointOfView({ lat: pt.lat, lng: pt.lng, altitude: 1.6 }, 900);
      onSelectRef.current(pt);
    });
    labelEls.current.set(pt.id, el);
    return el;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const rings = points.filter((p) => p.severity === 'CRITICAL');

  return (
    <div ref={wrapRef} className="w-full h-full">
      {dims.w > 0 && (
        <Globe
          ref={globeRef}
          width={dims.w}
          height={dims.h}
          backgroundColor="rgba(0,0,0,0)"
          globeImageUrl="/globe/earth-day.jpg"
          bumpImageUrl="/globe/earth-topology.png"
          atmosphereColor="rgba(100,160,255,0.35)"
          atmosphereAltitude={0.12}
          pointsData={points}
          pointLat="lat"
          pointLng="lng"
          pointColor={(d: any) => d.id === selectedId ? '#ffffff' : (COLORS[d.severity] ?? '#94a3b8')}
          pointAltitude={(d: any) => d.id === selectedId ? 0.07 : 0.015}
          pointRadius={(d: any) => d.severity === 'CRITICAL' ? 0.6 : d.severity === 'HIGH' ? 0.45 : 0.32}
          onPointClick={(d: any) => onSelect(d as GlobePoint)}
          htmlElementsData={points}
          htmlLat="lat"
          htmlLng="lng"
          htmlAltitude={0.06}
          htmlElement={makeLabel}
          ringsData={rings}
          ringLat="lat"
          ringLng="lng"
          ringColor={() => 'rgba(239,68,68,0.3)'}
          ringMaxRadius={6}
          ringPropagationSpeed={2}
          ringRepeatPeriod={1400}
        />
      )}
    </div>
  );
}
