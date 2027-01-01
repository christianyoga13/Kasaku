"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { Bell, BellOff, Smartphone } from "lucide-react";
import {
  removePushSubscriptionAction,
  savePushSubscriptionAction,
} from "@/app/actions/push";
import {
  isIOSDevice,
  isPushSupported,
  isStandalonePWA,
  registerKasakuServiceWorker,
  urlBase64ToUint8Array,
} from "@/lib/push";
import type { PushSubscriptionRecord } from "@/lib/types";

interface PushSettingsProps {
  subscriptions: PushSubscriptionRecord[];
  vapidPublicKey: string;
  supabaseReady: boolean;
}

const NOTIFICATION_RULES = [
  { label: "Budget kategori 80%", example: "Makan sudah 80%, sisa Rp200.000" },
  { label: "Budget terlewati", example: "Budget Transport lewat Rp50.000" },
  { label: "Batas harian terlewati", example: "Hari ini sudah lewat batas harian" },
  { label: "Pemasukan masuk", example: "Pemasukan Rp500.000 tercatat" },
];

const emptySubscribe = () => () => {};

export function PushSettings({
  subscriptions,
  vapidPublicKey,
  supabaseReady,
}: PushSettingsProps) {
  const supported = useSyncExternalStore(
    emptySubscribe,
    () => isPushSupported(),
    () => false
  );
  const needsAddToHomeScreen = useSyncExternalStore(
    emptySubscribe,
    () => isIOSDevice() && !isStandalonePWA(),
    () => false
  );
  const [currentEndpoint, setCurrentEndpoint] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!supported) return;
    let active = true;
    navigator.serviceWorker
      .getRegistration("/")
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => {
        if (active && sub) setCurrentEndpoint(sub.endpoint);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [supported]);

  const handleEnable = () => {
    setError(null);
    setStatusMessage(null);

    if (!vapidPublicKey) {
      setError(
        "NEXT_PUBLIC_VAPID_PUBLIC_KEY belum diisi di environment variables."
      );
      return;
    }

    startTransition(async () => {
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setError("Izin notifikasi ditolak di browser/perangkat ini.");
          return;
        }

        const registration = await registerKasakuServiceWorker();
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });

        const json = subscription.toJSON();
        const p256dh = json.keys?.p256dh ?? "";
        const auth = json.keys?.auth ?? "";

        const res = await savePushSubscriptionAction({
          endpoint: subscription.endpoint,
          p256dh,
          auth,
          userAgent: navigator.userAgent,
        });

        if (!res.ok) {
          setError(res.error ?? "Gagal menyimpan langganan notifikasi.");
          return;
        }

        setCurrentEndpoint(subscription.endpoint);
        setStatusMessage("Notifikasi Web Push aktif di perangkat ini.");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal mengaktifkan notifikasi."
        );
      }
    });
  };

  const handleDisable = () => {
    setError(null);
    setStatusMessage(null);

    startTransition(async () => {
      try {
        const reg = await navigator.serviceWorker.getRegistration("/");
        const sub = await reg?.pushManager.getSubscription();
        const endpoint = sub?.endpoint ?? currentEndpoint;
        if (sub) {
          await sub.unsubscribe();
        }
        if (endpoint) {
          await removePushSubscriptionAction(endpoint);
        }
        setCurrentEndpoint(null);
        setStatusMessage("Notifikasi dimatikan untuk perangkat ini.");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal mematikan notifikasi."
        );
      }
    });
  };

  const isSubscribedHere = Boolean(currentEndpoint);

  return (
    <div className="space-y-5">
      {/* iOS Add to Home Screen Guide */}
      {needsAddToHomeScreen ? (
        <section className="rounded-[16px] border border-warning/30 bg-warning-container p-4 space-y-2">
          <div className="flex items-center gap-2 text-on-warning-container">
            <Smartphone className="h-4 w-4 shrink-0" />
            <p className="text-sm font-semibold">
              Tambahkan ke Home Screen dulu (iPhone)
            </p>
          </div>
          <p className="text-xs text-on-warning-container/85 leading-relaxed">
            Di iOS, Web Push hanya berjalan setelah Kasaku dipasang ke Home
            Screen: tekan tombol <strong>Share</strong> di Safari &rarr; pilih{" "}
            <strong>Add to Home Screen</strong> &rarr; buka Kasaku dari ikon
            Home Screen, lalu aktifkan notifikasi di sini.
          </p>
        </section>
      ) : null}

      {/* Device Toggle Card */}
      <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-on-surface">
              Perangkat ini
            </p>
            <p className="text-xs text-on-surface-variant">
              {!supported
                ? "Browser ini belum mendukung Web Push."
                : isSubscribedHere
                  ? "Aktif menerima notifikasi budget & pemasukan."
                  : "Belum aktif."}
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              isSubscribedHere
                ? "bg-success-container text-on-success-container"
                : "bg-surface-container text-on-surface-variant"
            }`}
          >
            {isSubscribedHere ? "Aktif" : "Nonaktif"}
          </span>
        </div>

        {error ? (
          <p className="rounded-[10px] bg-error-container px-3 py-2 text-xs font-medium text-on-error-container">
            {error}
          </p>
        ) : null}

        {statusMessage ? (
          <p className="rounded-[10px] bg-success-container px-3 py-2 text-xs font-medium text-on-success-container">
            {statusMessage}
          </p>
        ) : null}

        {isSubscribedHere ? (
          <button
            type="button"
            disabled={isPending || !supabaseReady}
            onClick={handleDisable}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-full border border-outline-variant bg-surface-container-low text-xs font-semibold text-on-surface hover:bg-surface-container disabled:opacity-50"
          >
            <BellOff className="h-4 w-4" />
            <span>Matikan notifikasi</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={isPending || !supported || !supabaseReady || needsAddToHomeScreen}
            onClick={handleEnable}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-primary text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-50"
          >
            <Bell className="h-4 w-4" />
            <span>Aktifkan notifikasi</span>
          </button>
        )}

        <p className="text-[11px] text-on-surface-variant tabular-nums">
          Total perangkat aktif terdaftar: {subscriptions.length}
        </p>
      </section>

      {/* Rules Summary */}
      <section className="space-y-2.5">
        <h2 className="font-display text-base font-semibold text-on-surface">
          Aturan notifikasi (anti-spam)
        </h2>
        <ul className="divide-y divide-outline-variant/40 rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest overflow-hidden">
          {NOTIFICATION_RULES.map((rule) => (
            <li key={rule.label} className="px-4 py-3 space-y-0.5">
              <p className="text-xs font-semibold text-on-surface">
                {rule.label}
              </p>
              <p className="text-xs text-on-surface-variant">{rule.example}</p>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-on-surface-variant">
          Setiap ambang hanya dikirim maksimal 1 kali per periode supaya tidak
          berisik.
        </p>
      </section>
    </div>
  );
}
