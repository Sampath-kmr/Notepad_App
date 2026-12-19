import { resolve } from 'node:path';
import { createAppServer } from './app.module.js';

const PORT = Number(process.env.PORT ?? 4100);
const DATA_FILE = resolve(process.cwd(), 'data/notes-db.json');

const server = createAppServer({ storageFilePath: DATA_FILE });

server.listen(PORT, () => {
  console.log(`NotePad Studio Backend listening on http://localhost:${PORT}`);
});
