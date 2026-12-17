import { io, type ManagerOptions, type Socket, type SocketOptions } from "socket.io-client";

// Where the GameZone gateway runs when it isn't behind the same domain as this
// app, for example the free Render service behind the Vercel frontend.
// HTTP calls still go to /api on this domain (vercel.json forwards them, so the
// login cookies stay on this domain). Sockets can't go through that forward,
// so they connect to the gateway directly with a short-lived ticket.
// In the docker-compose setup this is empty and nothing changes.
export const BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/$/, "");

export const hasRemoteBackend = BACKEND_URL !== "";

type Options = Partial<ManagerOptions & SocketOptions>;

async function fetchTicket(): Promise<string | null> {
  try {
    const res = await fetch("/api/socket-ticket", { credentials: "include" });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.ticket === "string" ? data.ticket : null;
  } catch {
    return null;
  }
}

/**
 * Opens a socket.io connection to the gateway.
 * namespace: "" for the default one, or for example "/games/parchisi/local".
 * Same arguments as io(namespace, options) in the docker setup.
 */
export function connectSocket(namespace: string, options: Options): Socket {
  if (!hasRemoteBackend) {
    return namespace ? io(namespace, options) : io(options);
  }

  const baseQuery = (options.query || {}) as Record<string, string>;
  const socket = io(`${BACKEND_URL}${namespace}`, {
    ...options,
    // Long polling would need CORS cookies on the gateway; websockets don't.
    transports: ["websocket"],
    withCredentials: false,
    autoConnect: false,
  });

  const setTicket = (ticket: string | null) => {
    socket.io.opts.query = ticket ? { ...baseQuery, ticket } : { ...baseQuery };
  };

  // Tickets last an hour; get a fresh one whenever the socket reconnects.
  socket.io.on("reconnect_attempt", () => {
    void fetchTicket().then(setTicket);
  });

  if (options.autoConnect !== false) {
    void fetchTicket().then((ticket) => {
      setTicket(ticket);
      if (!socket.connected) socket.connect();
    });
  }
  return socket;
}
