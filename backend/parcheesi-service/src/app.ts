import { FastifyRequest, FastifyReply } from 'fastify';
import fastify from 'fastify';
import parchisiPlugin from './plugins/parchisiPlugin';
import fastifyCors from "@fastify/cors";
import metricsPlugin from "fastify-metrics";
import { ALLOWED_ORIGINS } from "./utils/serviceUrls";



export async function buildApp()
{
    const app = fastify();
    app.register(metricsPlugin, { endpoint: "/metrics" });
    app.register( fastifyCors,{
        origin: ALLOWED_ORIGINS,
        methods: ['GET', 'POST'],
        credentials: true});
        
        app.register(parchisiPlugin);

    return app;
}