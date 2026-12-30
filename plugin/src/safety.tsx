// Safety net: the Steam UI always comes first, the plugin second.
//
// Every place where plugin code runs inside Steam's render tree (route patches,
// injected components, hijacked hooks) goes through one of these helpers. When
// something throws, the error is logged, the affected feature is disabled for
// the rest of the session, and Steam receives its original, unmodified output.

import { Component, ErrorInfo, ReactNode } from "react";
import { toaster } from "@decky/api";

export type Feature = "badge" | "library" | "popup" | "panel" | "core" | "unifideck" | "heroic" | "emudeck";

export const FEATURE_LABELS: Record<Feature, string> = {
  badge: "Jokoaren orriko burbuila",
  library: "Liburutegiko 'Euskaraz' atala",
  popup: "Instalazio leihoa",
  panel: "Alboko panela",
  core: "Hasieratzea",
  unifideck: "Unifideck-eko jokoekin integrazioa",
  heroic: "Heroic-eko jokoekin integrazioa",
  emudeck: "EmuDeck-eko jokoekin integrazioa",
};

const disabled = new Map<Feature, string>();
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach(cb => { try { cb(); } catch {} });
}

export function isDisabled(feature: Feature): boolean {
  return disabled.has(feature);
}

export function getDisabledFeatures(): [Feature, string][] {
  return Array.from(disabled.entries());
}

export function onSafetyChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

export function reportError(feature: Feature, error: unknown, where?: string): void {
  try { console.error(`[Ez Deck 13] Error in "${feature}"${where ? ` (${where})` : ""}:`, error); } catch {}
  if (disabled.has(feature)) return;
  let msg = "Errore ezezaguna";
  try { msg = error instanceof Error ? error.message : String(error); } catch {}
  disabled.set(feature, msg);
  // Deferred: we may be in the middle of a Steam render right now.
  setTimeout(() => {
    notify();
    try {
      toaster.toast({
        title: "Ez Deck 13: errore bat gertatu da",
        body: `${FEATURE_LABELS[feature]} desgaitu egin da. Steam-ek normal jarraituko du.`,
        duration: 7000,
      });
    } catch {}
  }, 0);
}

export function resetFeatures(): void {
  disabled.clear();
  setTimeout(notify, 0);
}

/**
 * Runs `fn` unless the feature is disabled. On error, disables the feature and
 * returns `fallback`. Use ONLY around code that does not call React hooks —
 * skipping hook calls on later renders would itself crash React.
 */
export function guard<T>(feature: Feature, where: string, fallback: T, fn: () => T): T {
  if (disabled.has(feature)) return fallback;
  try { return fn(); } catch (e) { reportError(feature, e, where); return fallback; }
}

/**
 * Like `guard`, but always runs `fn` even if the feature is disabled. Use for
 * structural patch code whose execution must stay identical between renders.
 */
export function attempt<T>(feature: Feature, where: string, fallback: T, fn: () => T): T {
  try { return fn(); } catch (e) { reportError(feature, e, where); return fallback; }
}

interface BoundaryProps {
  feature: Feature;
  fallback?: ReactNode;
  children?: ReactNode;
}

/**
 * React error boundary: catches render errors from plugin components so they
 * never reach Steam's own boundary ("An error occurred while rendering this content").
 */
export class SafeBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };
  private unsubscribe: (() => void) | null = null;

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(this.props.feature, error, "render");
    try { console.error("[Ez Deck 13] Component stack:", info?.componentStack); } catch {}
  }

  componentDidMount() {
    // Re-render when features are disabled / re-enabled
    this.unsubscribe = onSafetyChange(() => {
      try {
        if (!isDisabled(this.props.feature) && this.state.failed) this.setState({ failed: false });
        else this.forceUpdate();
      } catch {}
    });
  }

  componentWillUnmount() {
    this.unsubscribe?.();
  }

  render() {
    if (this.state.failed || isDisabled(this.props.feature)) return this.props.fallback ?? null;
    return this.props.children ?? null;
  }
}

/** Wraps a component type in a SafeBoundary (for addGlobalComponent etc.). */
export function withBoundary<P extends object>(feature: Feature, Comp: (props: P) => ReactNode) {
  return (props: P) => (
    <SafeBoundary feature={feature}>
      <Comp {...props} />
    </SafeBoundary>
  );
}
