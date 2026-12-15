// src/server.ts
import Fastify from "fastify";
import dotenv from "dotenv";
import { authRoutes } from "./src/user.route";
import { userSchemas } from './src/user.schema';
import cookie, { fastifyCookie } from '@fastify/cookie';
import cors from '@fastify/cors';
import fastifyOauth2 from '@fastify/oauth2';
import fastifySession from '@fastify/session';
import crypto from 'crypto';
import fastifyJwt from "@fastify/jwt";
import metricsPlugin from "fastify-metrics";
import { ALLOWED_ORIGINS } from "./src/utils/serviceUrls";

dotenv.config();
 
if (!process.env.JWT_SECRETS) {
  throw new Error('Missing required environment variable: JWT_SECRETS');
}

// Google sign-in is optional: it is on when all three variables are set.
const googleLoginEnabled = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CALLBACK
);

const fastify = Fastify({ logger: true });
fastify.register(metricsPlugin, { endpoint: "/metrics" });


// cookie + session 
fastify.register(cookie, {
    secret: "zech-chi"
});

// OAuth plugin
if (googleLoginEnabled) fastify.register(fastifyOauth2, {
  name: 'googleOAuth2',
  scope: ['profile', 'email'],
  credentials: {
    client: {
      id: process.env.GOOGLE_CLIENT_ID as string,
      secret: process.env.GOOGLE_CLIENT_SECRET as string
    },
    auth: fastifyOauth2.GOOGLE_CONFIGURATION
  },
  callbackUri: process.env.GOOGLE_CALLBACK as string
});


fastify.register(cors, {
  origin: process.env.HOST ? [...ALLOWED_ORIGINS, process.env.HOST.replace(/\/$/, "")] : ALLOWED_ORIGINS, // ALLOWED_ORIGINS and HOST: the frontend's origins
  credentials: true,               // <— important!
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], // important
});

fastify.register(fastifyJwt, {
  secret: process.env.JWT_SECRETS as string
});

for (const schema of userSchemas.schemas) {
    fastify.addSchema(schema);
}

// register routes
fastify.register(authRoutes, { prefix: "/api/auth" });

// start server
const start = async () => {
  try {
    await fastify.ready();
    await fastify.listen({ port: 5001, host: "0.0.0.0" });
    fastify.log.info("auth service running on port 5001");
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
