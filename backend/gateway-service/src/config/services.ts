// Where the gateway finds each service. Each one can be set on its own
// (AUTH_SERVICE_URL, CHAT_SERVICE_URL, ...). The defaults are the docker-compose
// names. SERVICES_HOST=127.0.0.1 points all of them at this machine at once
// (deploy/all-in-one).
const url = (envName: string, name: string, port: number) =>
  (process.env[envName] || `http://${process.env.SERVICES_HOST || name}:${port}`).replace(/\/$/, "");

export const SERVICES = {
  auth_service: url("AUTH_SERVICE_URL", "auth-service", 5001),
  chat_service: url("CHAT_SERVICE_URL", "chat-service", 5003),
  dashboard_service: url("DASHBOARD_SERVICE_URL", "dashboard-service", 5002),
  ping_pong_service: url("PING_PONG_SERVICE_URL", "ping-pong-service", 5500),
  parcheesi_service: url("PARCHEESI_SERVICE_URL", "parcheesi-service", 5555),
  user_service: url("USER_SERVICE_URL", "user-service", 5004),
};
