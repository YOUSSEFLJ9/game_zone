// A socket-shaped object that runs the Parcheesi service's local-game
// handlers right here in the browser. It answers the same events as the
// /games/parchisi/local namespace in backend/parcheesi-service
// (src/plugins/socketManager.ts), so useParchisi2D can use it unchanged
// when no game server is reachable.
import localRoom from "./localRoom";

type Listener = (data?: any) => void; // eslint-disable-line @typescript-eslint/no-explicit-any

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export class OfflineSocket {
  readonly id = newId();
  connected = false;
  private listeners = new Map<string, Set<Listener>>();
  private room: localRoom | null = null;
  private closed = false;

  constructor() {
    // Like a real socket, "connect" fires after the caller has added listeners.
    setTimeout(() => {
      if (this.closed) return;
      this.connected = true;
      this.deliver("connect");
    }, 0);
  }

  on(event: string, fn: Listener): this {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(fn);
    return this;
  }

  off(event: string, fn?: Listener): this {
    if (!fn) this.listeners.delete(event);
    else this.listeners.get(event)?.delete(fn);
    return this;
  }

  removeAllListeners(): this {
    this.listeners.clear();
    return this;
  }

  disconnect(): this {
    this.closed = true;
    this.connected = false;
    this.room?.destroy();
    this.room = null;
    return this;
  }

  /** Client -> "server". */
  emit(event: string, data?: any): this { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (this.closed) return this;
    void this.handle(event, data);
    return this;
  }

  /** "Server" -> client, always async like a network round trip. */
  private deliver(event: string, data?: unknown) {
    const fns = this.listeners.get(event);
    if (!fns) return;
    for (const fn of [...fns]) fn(data);
  }

  private serverSide = {
    id: this.id,
    emit: (event: string, data?: unknown) => {
      if (this.closed) return;
      setTimeout(() => !this.closed && this.deliver(event, data), 0);
    },
  };

  private async finishIfOver(room: localRoom) {
    if (!room.gameOver || this.room !== room) return;
    room.broadcast("gameOver", { winner: room.currentPlayer.userName, color: room.currentPlayer.color });
    room.destroy();
    this.room = null;
  }

  private async handle(event: string, data: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
    try {
      switch (event) {
        case "createGame": {
          this.room?.destroy();
          const room = new localRoom(newId(), null, data.playersnumber);
          room.socket = this.serverSide;
          this.room = room;
          room.broadcast("gameStarted", { gameId: room.id, players: room.players, currentPlayerId: room.currentPlayer });
          break;
        }
        case "readyToPlayX": {
          const room = this.room;
          if (!room || room.id !== data.gameId) return;
          await room.startGame();
          break;
        }
        case "requestRollDices": {
          const room = this.room;
          if (!room || room.id !== data.gameId) return;
          if (data.color !== room.currentPlayer.color) {
            this.serverSide.emit("error", { message: "Not your turn" });
            return;
          }
          await room.handleRollDice();
          await this.finishIfOver(room);
          break;
        }
        case "moveRequest": {
          const room = this.room;
          if (!room || room.id !== data.gameId) return;
          if (data.sphere_type !== room.currentPlayer.color) {
            this.serverSide.emit("error", { message: "Not your turn" });
            return;
          }
          await room.handleMovePiece(data.sphere_id, data.sphere_type, data.choice);
          await this.finishIfOver(room);
          break;
        }
      }
    } catch {
      // The game was left while a move was still animating; nothing to do.
    }
  }
}
