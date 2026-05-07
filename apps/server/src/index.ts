import { createApp } from './app';
import { env } from '@deep/config';
import { createServer } from 'node:http';
import { socketManager } from './sockets';

const app = createApp();
const httpServer = createServer(app);

socketManager.attach(httpServer);

const port = env.SERVER_PORT;
httpServer.listen(port, () => {
  console.info({ port }, 'Deep Research Platform server started');
});
