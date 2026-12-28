"use client";

import { useEffect } from "react";

/**
 * Registra el service worker solo en producción (en dev estorbaría al HMR).
 * Tras activarse, le envía la lista de recursos ya cargados para que la app
 * quede disponible sin conexión desde la primera visita.
 */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }
    let cancelled = false;

    const cacheLoadedResources = (
      registration: ServiceWorkerRegistration,
    ) => {
      try {
        const urls = performance
          .getEntriesByType("resource")
          .map((entry) => entry.name)
          .filter((url) => url.startsWith(window.location.origin));
        const target =
          navigator.serviceWorker.controller ?? registration.active;
        target?.postMessage({ type: "CACHE_URLS", urls: urls.slice(0, 90) });
      } catch {
        // El offline es una mejora progresiva; no debe romper la app.
      }
    };

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        });
        if (cancelled) return;
        const send = () => {
          if (!cancelled) cacheLoadedResources(registration);
        };
        if (navigator.serviceWorker.controller) {
          send();
        } else {
          navigator.serviceWorker.addEventListener("controllerchange", send, {
            once: true,
          });
        }
        window.setTimeout(send, 1300);
        window.setTimeout(send, 3200);
      } catch {
        // Sin service worker el juego sigue funcionando en línea.
      }
    };

    const onLoad = () => {
      void register();
    };
    if (document.readyState === "complete") {
      void register();
    } else {
      window.addEventListener("load", onLoad, { once: true });
    }
    return () => {
      cancelled = true;
      window.removeEventListener("load", onLoad);
    };
  }, []);

  return null;
}
