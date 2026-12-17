import { Server } from 'socket.io';
import socketManager from './plugins/socketManager';
import { PORT } from './config';
import {buildApp} from "./app"
import { ALLOWED_ORIGINS } from "./utils/serviceUrls";



async function start()
{
  const app = await buildApp();
  app.listen({ port: PORT, host: "0.0.0.0" }, (err: Error | null, address: string | undefined) => {
  if (err)
  {
    app.log.error(err);
    process.exit(1);
  }

  const io = new Server(app.server, {
    cors: { origin: ALLOWED_ORIGINS,
      methods: ['GET', 'POST'],
     },
  });
      //test
  socketManager(io);
  console.log(`🚀 Server running on ${address}`);
});
}

start();
