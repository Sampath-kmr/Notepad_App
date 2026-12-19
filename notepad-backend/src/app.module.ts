import { createServer, type Server } from 'node:http';
import { handleCorsPreflight, sendJson } from './common/http.js';
import { HealthController } from './modules/health/health.controller.js';
import { NotesController } from './modules/notes/notes.controller.js';
import {
  FileNotesRepository,
  MemoryNotesRepository,
  type NotesRepository,
} from './modules/notes/notes.repository.js';
import { NotesService } from './modules/notes/notes.service.js';

export interface AppServerOptions {
  storageFilePath?: string;
  repository?: NotesRepository;
}

export function createAppServer(options: AppServerOptions = {}): Server {
  const repository =
    options.repository ??
    (options.storageFilePath
      ? new FileNotesRepository(options.storageFilePath)
      : new MemoryNotesRepository());

  const notesService = new NotesService(repository);
  const notesController = new NotesController(notesService);
  const healthController = new HealthController(notesService);

  return createServer(async (req, res) => {
    if (handleCorsPreflight(req, res)) return;

    const url = new URL(req.url ?? '/', 'http://localhost');
    const pathname = url.pathname;

    if (pathname === '/api/health' && req.method === 'GET') {
      healthController.handle(res);
      return;
    }

    if (await notesController.handle(req, res, pathname)) {
      return;
    }

    sendJson(res, 404, { error: 'Not Found', pathname });
  });
}
