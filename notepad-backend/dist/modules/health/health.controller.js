import { sendJson } from '../../common/http.js';
export class HealthController {
    notesService;
    constructor(notesService) {
        this.notesService = notesService;
    }
    handle(res) {
        sendJson(res, 200, {
            status: 'ok',
            service: 'notepad-backend',
            count: this.notesService.listNotes().length,
            timestamp: new Date().toISOString(),
        });
    }
}
