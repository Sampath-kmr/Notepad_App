import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson } from '../../common/http.js';
import type { SyncDocumentDTO } from './notes.repository.js';
import type { NotesService } from './notes.service.js';

export class NotesController {
  constructor(private readonly service: NotesService) {}

  async handle(req: IncomingMessage, res: ServerResponse, pathname: string): Promise<boolean> {
    if (pathname === '/api/notes' && req.method === 'GET') {
      sendJson(res, 200, { notes: this.service.listNotes() });
      return true;
    }

    if (pathname === '/api/sync' && req.method === 'POST') {
      try {
        const body = await readJsonBody<{ notes?: SyncDocumentDTO[] }>(req);
        if (!Array.isArray(body.notes)) {
          sendJson(res, 400, { error: 'notes array is required' });
          return true;
        }
        sendJson(res, 200, this.service.syncNotes(body.notes));
      } catch (err) {
        sendJson(res, 400, {
          error: err instanceof Error ? err.message : 'Invalid JSON body',
        });
      }
      return true;
    }

    if (pathname.startsWith('/api/notes/') && req.method === 'DELETE') {
      const id = decodeURIComponent(pathname.slice('/api/notes/'.length));
      const deleted = this.service.removeNote(id);
      sendJson(res, deleted ? 200 : 404, { deleted, id });
      return true;
    }

    return false;
  }
}
