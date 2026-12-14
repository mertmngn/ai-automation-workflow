import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { LatLngPoint } from '../types/motorota';

const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const SUPABASE_URL = (viteEnv.VITE_SUPABASE_URL ?? '').trim();
const SUPABASE_ANON_KEY = (viteEnv.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured =
  Boolean(SUPABASE_URL) &&
  Boolean(SUPABASE_ANON_KEY) &&
  !SUPABASE_URL.includes('YOUR_PROJECT_REF') &&
  !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY');

/**
 * Capacitor Preferences storage adapter for persisting Supabase Auth sessions
 * securely on native iOS (UserDefaults/Keychain bridge) & Android (SharedPreferences).
 */
const capacitorAuthStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key });
      return value;
    }
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key, value });
      return;
    }
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota errors in web preview
    }
  },
  async removeItem(key: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await Preferences.remove({ key });
      return;
    }
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },
};

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        storage: capacitorAuthStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

/**
 * Formats an array of LatLng points into a PostGIS EWKT Geography LineString (SRID=4326).
 * Note: PostGIS coordinate order is always (longitude latitude).
 */
export function toPostGisLineString(points: LatLngPoint[]): string {
  const safePoints =
    points.length >= 2
      ? points
      : [
          points[0] ?? { lat: 37.8579, lng: 27.261 },
          {
            lat: (points[0]?.lat ?? 37.8579) + 0.01,
            lng: (points[0]?.lng ?? 27.261) + 0.01,
          },
        ];

  const coords = safePoints
    .map((p) => `${Number(p.lng).toFixed(6)} ${Number(p.lat).toFixed(6)}`)
    .join(', ');
  return `SRID=4326;LINESTRING(${coords})`;
}

/**
 * Formats a single LatLng point into a PostGIS EWKT Geography Point (SRID=4326).
 */
export function toPostGisPoint(point: LatLngPoint): string {
  return `SRID=4326;POINT(${Number(point.lng).toFixed(6)} ${Number(point.lat).toFixed(6)})`;
}
