"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { withBase } from "@/lib/base-path";
import { Icon } from "./icon";

export type OfflineState = "dev" | "unsupported" | "installing" | "ready" | "error";

interface PwaStatus {
  state: OfflineState;
  online: boolean;
  version?: string;
  cached?: number;
  total?: number;
  updateReady: boolean;
  applyUpdate: () => void;
  checkUpdate: () => Promise<void>;
}

const PwaContext = createContext<PwaStatus>({
  state: "unsupported",
  online: true,
  updateReady: false,
  applyUpdate: () => {},
  checkUpdate: async () => {},
});

interface SwStatus {
  version: string;
  total: number;
  cached: number;
  ready: boolean;
}

function askStatus(sw: ServiceWorker): Promise<SwStatus> {
  return new Promise((resolve, reject) => {
    const ch = new MessageChannel();
    const t = setTimeout(() => reject(new Error("hết giờ")), 5000);
    ch.port1.onmessage = (e) => {
      clearTimeout(t);
      resolve(e.data as SwStatus);
    };
    sw.postMessage({ type: "STATUS" }, [ch.port2]);
  });
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<OfflineState>("installing");
  const [online, setOnline] = useState(true);
  const [info, setInfo] = useState<SwStatus | null>(null);
  const [updateReady, setUpdateReady] = useState(false);
  const regRef = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    addEventListener("online", on);
    addEventListener("offline", off);
    return () => {
      removeEventListener("online", on);
      removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      setState("dev");
      return;
    }
    if (!("serviceWorker" in navigator)) {
      setState("unsupported");
      return;
    }
    let cancelled = false;
    let reloading = false;

    const refresh = async () => {
      const reg = await navigator.serviceWorker.ready;
      if (!reg.active) return;
      try {
        const s = await askStatus(reg.active);
        if (cancelled) return;
        setInfo(s);
        setState(s.ready ? "ready" : "installing");
      } catch {
        if (!cancelled) setState("error");
      }
    };

    const watch = (reg: ServiceWorkerRegistration) => {
      if (reg.waiting && navigator.serviceWorker.controller) setUpdateReady(true);
      reg.addEventListener("updatefound", () => {
        const sw = reg.installing;
        sw?.addEventListener("statechange", () => {
          if (sw.state === "installed" && navigator.serviceWorker.controller) setUpdateReady(true);
          if (sw.state === "activated") void refresh();
        });
      });
    };

    const onControllerChange = () => {
      if (reloading) return;
      // Chỉ tải lại khi người dùng đã bấm cập nhật (lần cài đầu không tải lại).
      if (sessionStorage.getItem("d-toeic:updating") === "1") {
        sessionStorage.removeItem("d-toeic:updating");
        reloading = true;
        location.reload();
      } else {
        void refresh();
      }
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    navigator.serviceWorker
      .register(withBase("/sw.js"), { scope: withBase("/") })
      .then((reg) => {
        regRef.current = reg;
        watch(reg);
        return refresh();
      })
      .catch((e) => {
        console.error("Không đăng ký được service worker:", e);
        if (!cancelled) setState("error");
      });

    // Kiểm tra bản mới khi quay lại tab và mỗi 30 phút.
    const check = () => {
      if (document.visibilityState === "visible") void regRef.current?.update().catch(() => {});
    };
    document.addEventListener("visibilitychange", check);
    const timer = setInterval(check, 30 * 60 * 1000);

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      document.removeEventListener("visibilitychange", check);
      clearInterval(timer);
    };
  }, []);

  const applyUpdate = useCallback(() => {
    const waiting = regRef.current?.waiting;
    if (!waiting) return;
    sessionStorage.setItem("d-toeic:updating", "1");
    waiting.postMessage({ type: "SKIP_WAITING" });
  }, []);

  const checkUpdate = useCallback(async () => {
    await regRef.current?.update();
  }, []);

  return (
    <PwaContext.Provider
      value={{ state, online, version: info?.version, cached: info?.cached, total: info?.total, updateReady, applyUpdate, checkUpdate }}
    >
      {children}
    </PwaContext.Provider>
  );
}

export function usePwa(): PwaStatus {
  return useContext(PwaContext);
}

const LABELS: Record<OfflineState, string> = {
  dev: "Chế độ phát triển (không có offline)",
  unsupported: "Trình duyệt không hỗ trợ offline",
  installing: "Đang tải để dùng offline…",
  ready: "Đã sẵn sàng offline",
  error: "Chưa dùng offline được",
};

/** Trạng thái offline. `compact` chỉ hiện icon (thanh trên của điện thoại), chữ vẫn có cho trình đọc màn hình. */
export function OfflineBadge({ compact = false }: { compact?: boolean }) {
  const { state, online } = usePwa();
  const tone = state === "ready" ? "text-emerald-700 dark:text-emerald-300" : state === "installing" ? "text-amber-700 dark:text-amber-300" : "text-muted";
  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted" role="status" title={LABELS[state]}>
      <Icon name={state === "ready" || state === "installing" ? "cloudCheck" : "cloudOff"} className={`size-5 ${tone} ${state === "installing" ? "animate-pulse" : ""}`} />
      <span className={compact ? "sr-only" : ""}>{LABELS[state]}</span>
      {!online && <span className="font-semibold text-amber-700 dark:text-amber-300">Mất mạng</span>}
    </span>
  );
}

export function UpdateBanner() {
  const { updateReady, applyUpdate } = usePwa();
  if (!updateReady) return null;
  return (
    <div
      role="alert"
      className="fixed inset-x-3 bottom-24 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg md:bottom-6 dark:bg-slate-100 dark:text-slate-900"
    >
      <span>Có phiên bản mới của app.</span>
      <button type="button" className="btn-primary min-h-9 px-3" onClick={applyUpdate}>
        Cập nhật
      </button>
    </div>
  );
}
