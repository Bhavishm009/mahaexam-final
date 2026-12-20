"use client";

import { useEffect, useState } from "react";
import { Bell, X, CheckCircle, Download, Sparkles } from "lucide-react";
import { triggerSoundAndVibration } from "@/lib/notification-audio";

export function NotificationPermissionPrompt() {
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [needsNotifPerm, setNeedsNotifPerm] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      Boolean(window.navigator?.standalone);

    const onBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
      if (!sessionStorage.getItem("mahaexam_install_dismissed")) {
        setShow(true);
      }
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);

    const onAppInstalled = async () => {
      setInstallPrompt(null);
      await requestNotificationAndSubscribe();
    };
    window.addEventListener("appinstalled", onAppInstalled);

    if ("Notification" in window) {
      if (Notification.permission === "default") {
        setNeedsNotifPerm(true);
        const dismissed = sessionStorage.getItem("mahaexam_notif_dismissed");
        if (!dismissed) {
          const timer = setTimeout(() => setShow(true), 2500);
          return () => {
            clearTimeout(timer);
            window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
            window.removeEventListener("appinstalled", onAppInstalled);
          };
        }
      } else if (Notification.permission === "granted") {
        setNeedsNotifPerm(false);
        const alreadySynced = sessionStorage.getItem("mahaexam_push_synced");
        if (!alreadySynced && "serviceWorker" in navigator) {
          navigator.serviceWorker.ready.then(async (reg) => {
            try {
              const pushSub = await reg.pushManager?.getSubscription();
              if (pushSub) {
                const json = pushSub.toJSON();
                if (pushSub.endpoint && json.keys?.p256dh && json.keys?.auth) {
                  await fetch("/api/notifications/subscribe", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      endpoint: pushSub.endpoint,
                      keys: json.keys,
                      userAgent: navigator.userAgent,
                    }),
                  });
                  sessionStorage.setItem("mahaexam_push_synced", "true");
                }
              }
            } catch {}
          });
        }
        if (!isStandalone && !sessionStorage.getItem("mahaexam_install_dismissed")) {
          const timer = setTimeout(() => setShow(true), 3000);
          return () => {
            clearTimeout(timer);
            window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
            window.removeEventListener("appinstalled", onAppInstalled);
          };
        }
      }
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  async function requestNotificationAndSubscribe() {
    if (typeof window === "undefined" || !("Notification" in window)) return false;

    let reg = null;
    if ("serviceWorker" in navigator) {
      try {
        reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        await navigator.serviceWorker.ready;
      } catch {}
    }

    const permission =
      Notification.permission === "granted" ? "granted" : await Notification.requestPermission();

    if (permission === "granted") {
      setNeedsNotifPerm(false);
      let pushSub = null;
      if (reg && reg.pushManager) {
        try {
          pushSub = await reg.pushManager.getSubscription();
          if (!pushSub) {
            const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
            if (vapidKey) {
              pushSub = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(vapidKey),
              });
            }
          }
        } catch {}
      }

      if (pushSub) {
        const json = pushSub.toJSON();
        await fetch("/api/notifications/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            endpoint: pushSub.endpoint,
            keys: json.keys,
            userAgent: navigator.userAgent,
          }),
        }).catch(() => {});
        sessionStorage.setItem("mahaexam_push_synced", "true");
      }

      if (reg && reg.showNotification) {
        reg
          .showNotification("MahaExam Alerts Active", {
            body: "महाराष्ट्र पोलीस भरती, तलाठी व MPSC परीक्षेच्या सूचना सुरू झाल्या आहेत!",
            icon: "/icons/icon-192.png",
            badge: "/icons/icon-192.png",
            vibrate: [300, 100, 300],
            renotify: true,
          })
          .catch(() => {});
      }
      return true;
    }
    return false;
  }

  async function handleInstallAndAlerts() {
    setLoading(true);
    try {
      triggerSoundAndVibration([200, 80, 200]);

      if (installPrompt) {
        await installPrompt.prompt();
        const choice = await installPrompt.userChoice.catch(() => null);
        if (choice?.outcome === "accepted") {
          setInstallPrompt(null);
        }
      } else if (!needsNotifPerm) {
        window.location.href = "/download";
        return;
      }

      await requestNotificationAndSubscribe();
      setSuccess(true);
      setTimeout(() => setShow(false), 2000);
    } catch {
      setShow(false);
    } finally {
      setLoading(false);
    }
  }

  function handleDismiss() {
    sessionStorage.setItem("mahaexam_notif_dismissed", "true");
    sessionStorage.setItem("mahaexam_install_dismissed", "true");
    setShow(false);
  }

  if (!show) {
    return null;
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-5 fixed bottom-4 right-4 z-50 max-w-sm duration-300 sm:bottom-6 sm:right-6">
      <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#1E3A8A] to-[#EA580C] text-white shadow-md">
              {installPrompt ? <Download className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
            </div>
            <div>
              <div className="flex items-center gap-1 text-[11px] font-bold text-[#1E3A8A] dark:text-blue-400">
                <Sparkles className="h-3 w-3" />
                <span>MahaExam App & Alerts</span>
              </div>
              <h4 className="text-sm font-black text-slate-900 dark:text-white">
                {installPrompt
                  ? "अ‍ॅप इंस्टॉल करा & सूचना सुरू करा"
                  : "MahaExam अ‍ॅप डाउनलोड व सूचना"}
              </h4>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300">
          Install MahaExam for instant exam updates, hall tickets, and fast offline-ready access.
          सूचना आणि अ‍ॅप परवानगी एका क्लिकवर सुरू करा.
        </p>

        <div className="mt-4 flex flex-col gap-2">
          {success ? (
            <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm">
              <CheckCircle className="h-4 w-4" />
              <span>तयार झाले! (Ready & Alerts Enabled)</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={handleInstallAndAlerts}
                disabled={loading}
                className="flex-1 rounded-2xl bg-[#1E3A8A] py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#172554] active:scale-95 disabled:opacity-50"
              >
                {loading
                  ? "Starting..."
                  : installPrompt
                    ? "Install App + Alerts"
                    : needsNotifPerm
                      ? "Enable Alerts & App"
                      : "Download App"}
              </button>
              <a
                href="/download"
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                APK
              </a>
              <button
                onClick={handleDismiss}
                className="rounded-2xl px-2.5 py-2.5 text-xs font-bold text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                Later
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
