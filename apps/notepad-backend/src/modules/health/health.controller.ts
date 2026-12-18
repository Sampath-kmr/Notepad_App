import type { ServerResponse } from 'node:http';
import { sendJson } from '../../common/http.js';
import type { NotesService } from '../notes/notes.service.js';

export class HealthController {
  constructor(private readonly notesService: NotesService) {}

  handle(res: ServerResponse): void {
    sendJson(res, 200, {
      status: 'ok',
      service: 'notepad-backend',
      count: this.notesService.listNotes().length,
      timestamp: new Date().toISOString(),
    });
  }
}

