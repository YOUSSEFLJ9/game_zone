import Fastify, { FastifyReply, FastifyRequest } from "fastify";
import fastifyHttpProxy from "@fastify/http-proxy";
import * as jwt from "jsonwebtoken";
import metricsPlugin from "fastify-metrics";
import { SERVICES } from "./config/services";
import { ALLOWED_ORIGINS } from "./config/origins";
import cors from '@fastify/cors';
import fastifyCookie from "@fastify/cookie";
import dotenv from "dotenv"

dotenv.config();

if (!process.env.JWT_SECRETS) {
  console.error("JWT_SECRETS is not defined in environment variables.");
  process.exit(1);
}

declare module "fastify" {
  interface FastifyRequest {
    user?: any;
  }
}


// tokenType of the short-lived tickets that /api/socket-ticket hands out.
const SOCKET_TICKET = "socket";

const fastify = Fastify({
  trustProxy: true,
  logger: {
    transport: {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:standard", // show readable time
        // ignore: "pid,hostname"        // cleaner logs
        // some other options:
        singleLine: true               // compact mode
 
      }
    } 
  }
});

// Register CORS to allow cross-origin requests
fastify.register(cors, {
  origin: ALLOWED_ORIGINS, // set ALLOWED_ORIGINS to add the deployed frontend
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH"], // Allow these HTTP methods
  credentials: true,   //  allow cookies
});

fastify.register(fastifyCookie);

fastify.register(metricsPlugin, { endpoint: "/metrics" });
// Helper for proxy error handling
const proxyErrorHandler = (serviceName: string) => (reply: any, error: any) => {
  fastify.log.error(`Proxy error on ${serviceName}: ${error.message}`);
  reply.code(200).send({ code: 0, message: `${serviceName} unavailable` });
};


// JWT verification preHandler - protects API and websocket routes
fastify.addHook("preHandler", async (request: FastifyRequest, reply: FastifyReply) => {
  const publicPaths = [
    "/api/auth/",
    "/api/chat/uploads",
    "/api/settings/profileImage"
  ];

  const url = request.url;

  if (publicPaths.some((p) => url.startsWith(p))) return;

  // 2. Only protect API routes & websocket upgrades
  const isApi = url.startsWith("/api");
  const isSocket = url.startsWith("/socket.io");

  if (!isApi && !isSocket) return;

  const secret = process.env.JWT_SECRETS as string;

  // A frontend on another domain (for example Vercel) can't send this domain's
  // cookies on a socket, so it connects with a short-lived ticket from
  // /api/socket-ticket instead (see SOCKET_TICKET below).
  const ticket = isSocket ? (request.query as any)?.ticket : undefined;
  if (typeof ticket === "string" && ticket) {
    try {
      const decoded: any = jwt.verify(ticket, secret);
      if (decoded.tokenType !== SOCKET_TICKET) throw new Error("not a socket ticket");
      request.headers['x-user-data'] = JSON.stringify(decoded);
      return;
    } catch (err) {
      reply.code(401).send({ code: 401, message: "Unauthorized: Invalid socket ticket" });
      return;
    }
  }

  // 3. Read token from cookies
  const access = request.cookies.access_token;
  const refresh = request.cookies.refresh_token;

  if (access) {
    try {
      const decoded = jwt.verify(access, secret);
      request.headers['x-user-data'] = JSON.stringify(decoded);
      return; // access OK
    } catch (err) {
      fastify.log.info("Access token expired, trying refresh token...");
    }
  }

   // 2️⃣ If access expired or missing, try REFRESH TOKEN
   if (!refresh) {
    reply.code(401).send({ message: "Unauthorized: No tokens" });
    return;
  }

  try {
    const decoded = jwt.verify(refresh, secret);
    request.headers['x-user-data'] = JSON.stringify(decoded);
  } catch (err) {
    fastify.log.warn({ err, url }, "JWT verification failed");
    reply.code(401).send({ code: 401, message: "Unauthorized: Invalid token" });
    return;
  }
});

// Health check for the host (Render) and the keep-alive ping. Not under /api, so no login.
fastify.get("/health", async () => ({ ok: true }));

// Gives a signed-in browser a ticket to open sockets to this gateway from another
// domain. The browser reaches this through the frontend's /api rewrite, with its cookies.
fastify.get("/api/socket-ticket", async (request, reply) => {
  const user = JSON.parse(String(request.headers['x-user-data'] || "{}"));
  if (!user.id) return reply.code(401).send({ message: "Unauthorized" });
  const ticket = jwt.sign(
    { id: user.id, email: user.email, tokenType: SOCKET_TICKET },
    process.env.JWT_SECRETS as string,
    { expiresIn: "1h" }
  );
  return { ticket };
});

// auth service proxy
fastify.register(fastifyHttpProxy, {
  upstream: SERVICES.auth_service,
  prefix: "/api/auth",
  rewritePrefix: "/api/auth",
  replyOptions: {
    onError: proxyErrorHandler("Auth service unavailable")
  }
});

//

// chat service proxy
fastify.register(fastifyHttpProxy, {
  upstream: SERVICES.chat_service,
  prefix: "/api/chat",
  rewritePrefix: "/api/chat",
  replyOptions: {
    onError: proxyErrorHandler("chat service unavailable")
  }
});

// dashboard service proxy
fastify.register(fastifyHttpProxy, {
  upstream: SERVICES.dashboard_service,
  prefix: "/api/dashboard",
  rewritePrefix: "/api/dashboard",
  replyOptions: {
    onError: proxyErrorHandler("dashboard service unavailable")
  }
});

// user service proxy
fastify.register(fastifyHttpProxy, {
  upstream: SERVICES.user_service,
  prefix: "api/settings",
  rewritePrefix: "api/settings",
  replyOptions: {
    onError: proxyErrorHandler("user service unavailable")
  }
});


// ping-pong service
fastify.register(fastifyHttpProxy, {
  upstream: SERVICES.ping_pong_service,
  prefix: "api/pong",
  rewritePrefix: "api/pong",
  replyOptions: {
    onError: proxyErrorHandler("pong service unavailable")
  }
});

// parcheesi service
fastify.register(fastifyHttpProxy, {
  upstream: SERVICES.parcheesi_service,
  prefix: "api/parchisi",
  rewritePrefix: "api/parchisi",
  replyOptions: {
    onError: proxyErrorHandler("user service unavailable")
  }
});


// START WebSockets (Socket.IO) proxy

// chat service WebSocket proxy
fastify.register(fastifyHttpProxy, {
  upstream: SERVICES.chat_service,  
  prefix: "/socket.io/chat",
  rewritePrefix: "/socket.io",
  websocket: true,
  replyOptions: {
    onError: proxyErrorHandler("chat service WebSocket unavailable")
  }
});

// ping-pong service WebSocket proxy
fastify.register(fastifyHttpProxy, {
  upstream: SERVICES.ping_pong_service,  
  prefix: "/socket.io/ping-pong",
  rewritePrefix: "/socket.io",
  websocket: true,
  replyOptions: {
    onError: proxyErrorHandler("ping-pong service WebSocket unavailable")
  }
});


// parcheesi service WebSocket proxy
fastify.register(fastifyHttpProxy, {
  preHandler: (request, reply, done) => {
    // rewrite the prefix for parcheesi namespaces
    const namespace = request.url.split("/")[3]; // e.g., "online" or "local"
    console.log("Parcheesi namespace requested:", namespace);
    console.log("Original URL:", request.url);
    done();
  },
  upstream: SERVICES.parcheesi_service,
  prefix: "/socket.io/parchisi",
  rewritePrefix: "/socket.io",
  websocket: true,
  replyOptions: {
    onError: proxyErrorHandler("parcheesi service WebSocket proxy unavailable")
  }
});


// END WebSockets (Socket.IO) proxy

// Start server
const start = async () => {
  try {
    // PORT is set by hosts like Render; docker-compose uses 5006 behind nginx.
    await fastify.listen({ port: Number(process.env.PORT) || 5006, host: "0.0.0.0" });
    console.log("🚀 Gateway running at http://localhost:8080");
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();

// ! we should add the cors orginal for this service also to avoid issues when frontend will try to connect
