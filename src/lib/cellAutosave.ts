import { scoreCellKey } from "./scoreCellSync";

export const CELL_AUTOSAVE_DEBOUNCE_MS = 350;

export type CellWrite = {
  playerId: string;
  component: string;
  value: number;
};

/**
 * Debounced per-cell score writes. The caller supplies a targeted mutation
 * that patches one cell from the latest server document (no whole-array RMW
 * on the client). Pending values stay until the live query echoes them.
 */
export class CellAutosaveController {
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  private queued = new Map<string, CellWrite>();
  private inFlight = new Map<string, CellWrite>();
  private disposed = false;
  private readonly debounceMs: number;
  private readonly schedule: (
    fn: () => void,
    ms: number,
  ) => ReturnType<typeof setTimeout>;
  private readonly cancel: (id: ReturnType<typeof setTimeout>) => void;
  private readonly writeCell: (write: CellWrite) => Promise<void>;
  private readonly onPending: (
    key: string,
    value: number | undefined,
  ) => void;
  private readonly onBusyChange?: (busy: boolean) => void;
  private lastBusy = false;

  constructor(opts: {
    writeCell: (write: CellWrite) => Promise<void>;
    /** Notify UI of an in-flight/local value; `undefined` clears that cell. */
    onPending: (key: string, value: number | undefined) => void;
    /** True while a write is queued, debouncing, or in flight. */
    onBusyChange?: (busy: boolean) => void;
    debounceMs?: number;
    schedule?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
    cancel?: (id: ReturnType<typeof setTimeout>) => void;
  }) {
    this.writeCell = opts.writeCell;
    this.onPending = opts.onPending;
    this.onBusyChange = opts.onBusyChange;
    this.debounceMs = opts.debounceMs ?? CELL_AUTOSAVE_DEBOUNCE_MS;
    this.schedule = opts.schedule ?? ((fn, ms) => setTimeout(fn, ms));
    this.cancel = opts.cancel ?? ((id) => clearTimeout(id));
  }

  get isBusy(): boolean {
    return (
      this.timers.size > 0 || this.queued.size > 0 || this.inFlight.size > 0
    );
  }

  scheduleWrite(write: CellWrite) {
    if (this.disposed) return;
    const key = scoreCellKey(write.playerId, write.component);
    this.queued.set(key, write);
    this.onPending(key, write.value);

    const existing = this.timers.get(key);
    if (existing !== undefined) this.cancel(existing);
    const timer = this.schedule(() => {
      this.timers.delete(key);
      void this.flushKey(key);
    }, this.debounceMs);
    this.timers.set(key, timer);
    this.emitBusy();
  }

  async flushAll(): Promise<void> {
    for (const timer of this.timers.values()) this.cancel(timer);
    this.timers.clear();
    const keys = new Set([...this.queued.keys(), ...this.inFlight.keys()]);
    await Promise.all([...keys].map((key) => this.flushKey(key)));
  }

  dispose() {
    this.disposed = true;
    for (const timer of this.timers.values()) this.cancel(timer);
    this.timers.clear();
    this.emitBusy();
  }

  private emitBusy() {
    const busy = this.isBusy;
    if (busy === this.lastBusy) return;
    this.lastBusy = busy;
    this.onBusyChange?.(busy);
  }

  private async flushKey(key: string): Promise<void> {
    if (this.disposed) return;
    const write = this.queued.get(key) ?? this.inFlight.get(key);
    if (!write) return;
    this.queued.delete(key);
    this.inFlight.set(key, write);
    this.emitBusy();
    try {
      await this.writeCell(write);
      // Leave onPending set so the UI keeps this value until the live query
      // echoes it (caller runs reconcilePendingWithServer).
      const newer = this.queued.get(key);
      if (!newer) this.inFlight.delete(key);
    } catch {
      this.inFlight.delete(key);
      if (!this.queued.has(key)) this.onPending(key, undefined);
    } finally {
      this.emitBusy();
    }
  }
}
