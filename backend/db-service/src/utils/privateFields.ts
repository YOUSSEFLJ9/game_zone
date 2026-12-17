import { FastifyInstance } from "fastify";

// Columns that must never leave the database service, except on the auth and
// settings routes that need them to check a password or a 2FA code.
export const PRIVATE_USER_FIELDS = ["password", "twofa_secret"];

export function withoutPrivateFields<T>(value: T): T {
    if (Array.isArray(value)) {
        return value.map(withoutPrivateFields) as unknown as T;
    }
    if (value && typeof value === "object" && !(value instanceof Date) && !Buffer.isBuffer(value)) {
        const copy: Record<string, unknown> = {};
        for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
            if (!PRIVATE_USER_FIELDS.includes(key)) copy[key] = withoutPrivateFields(inner);
        }
        return copy as T;
    }
    return value;
}

// Strips the private columns from every object this plugin's routes return.
export function hidePrivateFields(fastify: FastifyInstance) {
    fastify.addHook("preSerialization", async (_request, _reply, payload) => withoutPrivateFields(payload));
}
