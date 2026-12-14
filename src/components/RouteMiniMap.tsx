import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { RouteItem } from '../types/motorota';

interface RouteMiniMapProps {
  route: RouteItem;
}

export function RouteMiniMap({ route }: RouteMiniMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const map = L.map(el, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false,
    });

    // API-key-free OpenStreetMap tiles styled with .vrox-dark-map CSS dark mode filter
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const latLngs: L.LatLngExpression[] = route.waypoints.map((w) => [w.lat, w.lng]);

    if (latLngs.length > 0) {
      const polyline = L.polyline(latLngs, {
        color: '#B45309',
        weight: 4,
        opacity: 0.95,
      }).addTo(map);

      // Start / Meeting Point Marker
      const startPt = route.waypoints[0];
      const startIcon = L.divIcon({
        className: '',
        html: `<div style="width:14px;height:14px;border-radius:999px;background:#B45309;border:3px solid #0B0C0E;box-shadow:0 0 0 2px rgba(249,115,22,0.5);"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });
      L.marker([startPt.lat, startPt.lng], { icon: startIcon })
        .addTo(map)
        .bindPopup(`<strong>Buluşma:</strong> ${route.meetingPoint}`);

      // Stop markers (Gold pulsing pin for VULQ Sponsored / Verified Venues)
      route.stops.forEach((stop) => {
        const isSponsored = Boolean(stop.isSponsored);
        const isVerified = Boolean(stop.isVulqVerifiedStop || (stop.rating ?? 0) > 4.5);
        const stopIcon = L.divIcon({
          className: '',
          html:
            isSponsored || isVerified
              ? `<div style="display:flex;align-items:center;gap:4px;background:linear-gradient(135deg,#F59E0B,#B45309);color:#0B0C0E;border:2px solid #FEF3C7;border-radius:999px;padding:2px 7px;font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 0 14px rgba(245,158,11,0.75);">★ ${stop.name}</div>`
              : `<div style="width:12px;height:12px;border-radius:999px;background:#F59E0B;border:2px solid #0B0C0E;"></div>`,
          iconSize: isSponsored || isVerified ? [136, 22] : [12, 12],
          iconAnchor: isSponsored || isVerified ? [68, 11] : [6, 6],
        });
        const perkHtml = stop.riderPerk
          ? `<br/><span style="color:#FCD34D;font-weight:600;">★ ${stop.riderPerk}</span>`
          : '';
        const verifiedHtml = isVerified
          ? `<br/><span style="color:#34D399;font-weight:700;">✓ VULQ Onaylı Motorcu Durağı (${(stop.rating ?? 4.8).toFixed(1)}★)</span>`
          : '';
        L.marker([stop.coords.lat, stop.coords.lng], { icon: stopIcon })
          .addTo(map)
          .bindPopup(
            `<strong>${stop.name}</strong>${isSponsored ? ' <span style="color:#F59E0B">(VULQ Sponsorlu)</span>' : ''}<br/><span style="color:#a1a8b3">${stop.category}</span>${perkHtml}${verifiedHtml}`
          );
      });

      // Pulsing Green/Orange Flash Coupon Pins
      (route.flashCoupons ?? []).forEach((fc) => {
        const fcIcon = L.divIcon({
          className: '',
          html: `<div style="display:flex;align-items:center;gap:4px;background:linear-gradient(135deg,#10B981,#B45309);color:#050709;border:2px solid #A7F3D0;border-radius:999px;padding:2px 8px;font-size:10px;font-weight:900;white-space:nowrap;box-shadow:0 0 16px rgba(16,185,129,0.85);">⚡ FLAŞ: ${fc.venueName}</div>`,
          iconSize: [148, 24],
          iconAnchor: [74, 12],
        });
        L.marker([fc.coords.lat, fc.coords.lng], { icon: fcIcon, zIndexOffset: 200 })
          .addTo(map)
          .bindPopup(
            `<strong>⚡ Flaş Kupon: ${fc.venueName}</strong><br/><span style="color:#34D399;font-weight:700;">${fc.offerText}</span><br/><span style="color:#D97706">Saat: ${fc.validTimeWindow} · Kalan: ${fc.remainingQuota}/${fc.totalQuota}</span>`
          );
      });

      map.fitBounds(polyline.getBounds(), { padding: [26, 26] });
    }

    return () => {
      map.remove();
    };
  }, [route]);

  return (
    <div
      ref={containerRef}
      data-testid="route-mini-map"
      aria-label={`${route.title} harita önizlemesi`}
      className="vrox-dark-map w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-white/10 bg-[#0D1014]"
    />
  );
}

