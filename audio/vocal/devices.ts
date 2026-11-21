/**
 * Are headphones plugged in? Recording over a beat through the speaker puts the
 * beat in the mic, so "run it again" needs them.
 */

/** Android reports `type`, the package's types say `category`: read either. */
export interface OutputDevice {
  name?: string;
  type?: string;
  category?: string;
}

export interface HeadphoneState {
  connected: boolean;
  /** Bluetooth adds delay. The sync step lines the take back up, but it's worth saying. */
  bluetooth: boolean;
}

const BLUETOOTH = /bluetooth|a2dp|\bsco\b|\bble\b/i;
const WIRED = /wired|headset|headphone|usb|hearing/i;

export function headphoneState(outputs: readonly OutputDevice[] | null | undefined): HeadphoneState {
  let wired = false;
  let bluetooth = false;
  for (const device of outputs ?? []) {
    const kind = `${device.type ?? ''} ${device.category ?? ''}`;
    if (BLUETOOTH.test(kind)) bluetooth = true;
    else if (WIRED.test(kind)) wired = true;
  }
  return { connected: wired || bluetooth, bluetooth: bluetooth && !wired };
}
