import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation, type Position } from '@capacitor/geolocation';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';
import { PushNotifications, type PushNotificationSchema, type Token } from '@capacitor/push-notifications';
import { StatusBar, Style } from '@capacitor/status-bar';

export type HapticKind = 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error';

export function isNativeMobile(): boolean {
  return Capacitor.isNativePlatform();
}

export function getPlatformName(): 'ios' | 'android' | 'web' {
  const p = Capacitor.getPlatform();
  if (p === 'ios') return 'ios';
  if (p === 'android') return 'android';
  return 'web';
}

export async function initNativeMobileShell(): Promise<void> {
  if (typeof document !== 'undefined') {
    document.addEventListener('contextmenu', (e) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      e.preventDefault();
    });
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await StatusBar.setOverlaysWebView({ overlay: false });
      await StatusBar.setBackgroundColor({ color: '#0A0A0A' });
      await StatusBar.setStyle({ style: Style.Dark });
    } catch {
      // Ignore
    }
  }
}

export async function triggerHaptic(kind: HapticKind = 'light'): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      if (kind === 'success') {
        await Haptics.notification({ type: NotificationType.Success });
        return;
      }
      if (kind === 'warning') {
        await Haptics.notification({ type: NotificationType.Warning });
        return;
      }
      if (kind === 'error') {
        await Haptics.notification({ type: NotificationType.Error });
        return;
      }
      const styleMap: Record<'light' | 'medium' | 'heavy', ImpactStyle> = {
        light: ImpactStyle.Light,
        medium: ImpactStyle.Medium,
        heavy: ImpactStyle.Heavy,
      };
      await Haptics.impact({ style: styleMap[kind] });
      return;
    }

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      const pattern =
        kind === 'error' ? [40, 30, 40] : kind === 'success' ? [20, 40, 25] : [14];
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore
  }
}

export async function saveSecurePreference(key: string, value: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Preferences.set({ key, value });
    return;
  }
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore
  }
}

export async function readSecurePreference(key: string): Promise<string | null> {
  if (Capacitor.isNativePlatform()) {
    const { value } = await Preferences.get({ key });
    return value;
  }
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export interface NativeGpsFix {
  lat: number;
  lng: number;
  speedKmh: number;
  accuracyMeters: number;
  heading: number | null;
  timestampMs: number;
}

export async function startNativeGpsWatch(
  onFix: (fix: NativeGpsFix) => void,
  onError?: (message: string) => void
): Promise<string | null> {
  try {
    if (Capacitor.isNativePlatform()) {
      const perm = await Geolocation.checkPermissions();
      if (perm.location !== 'granted') {
        const req = await Geolocation.requestPermissions();
        if (req.location !== 'granted') {
          onError?.('Konum izni verilmedi. Lütfen cihaz ayarlarından GPS iznini açın.');
          return null;
        }
      }
    }

    const watchId = await Geolocation.watchPosition(
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 1500,
      },
      (position: Position | null, err) => {
        if (err || !position) {
          onError?.(err?.message || 'GPS sinyali bekleniyor');
          return;
        }
        const rawSpeedMs = position.coords.speed ?? 0;
        onFix({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          speedKmh: rawSpeedMs > 0 ? Math.round(rawSpeedMs * 3.6) : 0,
          accuracyMeters: Math.round(position.coords.accuracy ?? 10),
          heading: position.coords.heading ?? null,
          timestampMs: position.timestamp || Date.now(),
        });
      }
    );

    return watchId;
  } catch (err) {
    onError?.(err instanceof Error ? err.message : 'GPS donanımı başlatılamadı');
    return null;
  }
}

export async function stopNativeGpsWatch(watchId: string | null): Promise<void> {
  if (!watchId) return;
  try {
    await Geolocation.clearWatch({ id: watchId });
  } catch {
    // Ignore
  }
}

export async function captureNativePhoto(
  source: 'camera' | 'photos' | 'prompt' = 'prompt'
): Promise<string | null> {
  try {
    const camSource =
      source === 'camera'
        ? CameraSource.Camera
        : source === 'photos'
          ? CameraSource.Photos
          : CameraSource.Prompt;

    const photo = await Camera.getPhoto({
      quality: 85,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: camSource,
      promptLabelHeader: 'VULQ Kamera',
      promptLabelPhoto: 'Galeriden Seç',
      promptLabelPicture: 'Fotoğraf Çek',
      promptLabelCancel: 'Vazgeç',
    });

    if (photo.dataUrl) {
      await triggerHaptic('success');
      return photo.dataUrl;
    }
    return null;
  } catch {
    return null;
  }
}

export async function scanNativeQrCode(): Promise<{
  ok: boolean;
  code?: string;
  unsupportedOnWeb?: boolean;
  error?: string;
}> {
  return {
    ok: false,
    error: 'QR tarayıcı modülü şu an devre dışı.',
  };
}

export async function stopNativeQrScanner(): Promise<void> {
  document.body.classList.remove('vulq-scanner-active');
}

export async function registerNativePushNotifications(
  onToken: (token: string, platform: 'ios' | 'android') => void,
  onNotificationReceived: (title: string, body: string) => void
): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  try {
    let permStatus = await PushNotifications.checkPermissions();
    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }
    if (permStatus.receive !== 'granted') {
      return () => {};
    }

    const regListener = await PushNotifications.addListener('registration', (token: Token) => {
      const platform = Capacitor.getPlatform() === 'ios' ? 'ios' : 'android';
      onToken(token.value, platform);
    });

    const recvListener = await PushNotifications.addListener(
      'pushNotificationReceived',
      (notification: PushNotificationSchema) => {
        triggerHaptic('medium');
        onNotificationReceived(
          notification.title || 'VULQ Bildirim',
          notification.body || 'Yeni rota bildirimi'
        );
      }
    );

    return () => {};

    return () => {
      regListener.remove().catch(() => {});
      recvListener.remove().catch(() => {});
    };
  } catch {
    return () => {};
  }
}
