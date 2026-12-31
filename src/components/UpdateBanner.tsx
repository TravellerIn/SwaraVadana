import { useEffect, useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';

export function UpdateBanner() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;

    let refreshing = false;
    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        if (reg.waiting) {
          setWaitingWorker(reg.waiting);
        }
        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              setWaitingWorker(installing);
              setDismissed(false);
            }
          });
        });
      })
      .catch(() => {
        // Silently ignore registration issues on unsupported contexts
      });

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  if (!waitingWorker || dismissed) return null;

  const handleReload = () => {
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  };

  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-teal-400/50 bg-slate-900 px-4 py-3 text-white shadow-2xl">
      <div className="flex items-center gap-2.5 text-xs font-semibold">
        <Sparkles className="h-4 w-4 shrink-0 text-teal-300" />
        <span>A new version of SwaraVadana is ready!</span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={handleReload}
          className="inline-flex items-center gap-1 rounded-full bg-teal-500 px-3 py-1 text-xs font-bold text-white transition hover:bg-teal-400"
        >
          <RefreshCw className="h-3 w-3" /> Update
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded-full p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          aria-label="Dismiss update notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
