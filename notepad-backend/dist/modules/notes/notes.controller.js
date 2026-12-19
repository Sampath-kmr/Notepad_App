import { readJsonBody, sendJson } from '../../common/http.js';
export class NotesController {
    service;
    constructor(service) {
        this.service = service;
    }
    async handle(req, res, pathname) {
        if (pathname === '/api/notes' && req.method === 'GET') {
            sendJson(res, 200, { notes: this.service.listNotes() });
            return true;
        }
        if (pathname === '/api/sync' && req.method === 'POST') {
            try {
                const body = await readJsonBody(req);
                if (!Array.isArray(body.notes)) {
                    sendJson(res, 400, { error: 'notes array is required' });
                    return true;
                }
                sendJson(res, 200, this.service.syncNotes(body.notes));
            }
            catch (err) {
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
