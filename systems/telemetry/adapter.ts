import type { TelemetryEventName, TelemetryProps } from './events';

/**
 * THE SEAM A VENDOR WOULD PLUG INTO — disabled, like systems/sync/cloudSync
 * and systems/premium/billing.
 *
 * `getTelemetry()` (index.ts) returns the local no-op unless BOTH are true:
 * the player granted consent, and a vendor is configured in this build. No
 * vendor is configured today (`ANALYTICS_VENDOR: none yet`), so the no-op is
 * what every build uses and nothing can leave the device.
 *
 * Adding a vendor later is: implement one of these, read its key from app
 * config `extra` (never a committed constant), and return it from
 * `vendorAdapter()`. The consent gate and the event allowlist stay where they
 * are, in front of it — an adapter never sees an event the taxonomy refused.
 */

export interface TelemetryAdapter {
  readonly id: 'noop' | string;
  /** True only when a real vendor SDK is wired AND configured. */
  readonly online: boolean;
  /** Identify this install by its random id. Never a device or ad id. */
  identify(installId: string): void;
  /** Record one allowlisted event. Must never throw. */
  record(event: TelemetryEventName, props: TelemetryProps): void;
  /** Send anything buffered. Must never throw, never block the UI. */
  flush(): Promise<void>;
  /** Forget this install: called when consent is withdrawn. */
  forget(): void;
}

/**
 * The default. It does nothing at all — no buffer, no file, no network — so
 * that "analytics off" is a property of the code rather than a promise.
 */
export const noopTelemetry: TelemetryAdapter = {
  id: 'noop',
  online: false,
  identify() {
    /* nothing to identify to */
  },
  record() {
    /* nothing to record to */
  },
  async flush() {
    /* nothing to flush */
  },
  forget() {
    /* nothing to forget */
  },
};

/**
 * Where a configured vendor would come from. Returns null today, on purpose:
 * no SDK is in the bundle, so there is nothing to select.
 *
 * What the owner must supply to make this real, per
 * docs/ship-readiness/telemetry.md: a vendor name, its key via app config
 * `extra`, and a native rebuild if the SDK has native code.
 */
export function vendorAdapter(): TelemetryAdapter | null {
  return null;
}
