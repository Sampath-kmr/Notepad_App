import type { IncomingMessage, ServerResponse } from 'node:http';
import { getSyncNamespace, readJsonBody, sendJson } from '../../common/http.js';
import type { SyncDocumentDTO, SyncFolderDTO, SyncTodoDTO } from './notes.repository.js';
import type { NotesService } from './notes.service.js';

export class NotesController {
  constructor(private readonly service: NotesService) {}

  async handle(req: IncomingMessage, res: ServerResponse, pathname: string): Promise<boolean> {
    const namespace = getSyncNamespace(req);

    if (pathname === '/api/notes' && req.method === 'GET') {
      const workspace = this.service.getWorkspace(namespace);
      sendJson(res, 200, {
        notes: workspace.notes,
        folders: workspace.folders,
        todos: workspace.todos,
        serverTime: Date.now(),
      });
      return true;
    }

    if (pathname === '/api/sync' && req.method === 'POST') {
      try {
        const body = await readJsonBody<{
          notes?: SyncDocumentDTO[];
          folders?: SyncFolderDTO[];
          todos?: SyncTodoDTO[];
        }>(req, 4 * 1024 * 1024);
        if (!Array.isArray(body.notes)) {
          sendJson(res, 400, { error: 'notes array is required' });
          return true;
        }
        sendJson(
          res,
          200,
          this.service.syncNotes(
            body.notes,
            { folders: body.folders, todos: body.todos },
            namespace,
          ),
        );
      } catch (err) {
        sendJson(res, 400, {
          error: err instanceof Error ? err.message : 'Invalid JSON body',
        });
      }
      return true;
    }

    if (pathname.startsWith('/api/notes/') && req.method === 'DELETE') {
      const id = decodeURIComponent(pathname.slice('/api/notes/'.length));
      const deleted = this.service.removeNote(id, namespace);
      sendJson(res, deleted ? 200 : 404, { deleted, id });
      return true;
    }

    return false;
  }
}
