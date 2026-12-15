// Stand-ins for the Node-only bits the service code uses (chalk colours,
// console logging, socket.io types), so the copied engine runs in a browser.
/* eslint-disable @typescript-eslint/no-explicit-any */

// chalk.red(x), chalk.bold.yellow(x) ... all return the text unchanged.
const identity: any = new Proxy((s: unknown) => String(s), { get: () => identity });
export const chalk: any = identity;

// The service logs every step; keep the browser console quiet.
export function log(...args: unknown[]): void {
  void args;
}

export interface EngineSocket {
  id: string;
  emit(event: string, data?: unknown): void;
}

export type EngineNamespace = unknown;
