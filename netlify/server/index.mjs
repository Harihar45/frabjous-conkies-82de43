import http from 'node:http';
import { getDatabase } from '@netlify/database';
import serverModule from '../../server.js';
import storeModule from '../../src/store.js';
import initialData from '../../data/clinic.json' with { type: 'json' };

const { handleRequest } = serverModule;
const { ClinicStore } = storeModule;

const STATE_ID = 'main';
const db = getDatabase();

// ClinicStore variant that keeps its data in memory instead of on disk.
// The surrounding request handler loads/saves that data from Netlify Database.
class InMemoryClinicStore extends ClinicStore {
  constructor(data) {
    super('__in_memory__');
    this.data = data;
    this.dirty = false;
  }
  ensureStore() {}
  readRaw() {
    return structuredClone(this.data);
  }
  writeRaw(data) {
    this.data = structuredClone(data);
    this.dirty = true;
  }
}

// Captures the response so the DB transaction can commit before anything is sent.
function createBufferedResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: '',
    writeHead(status, headers = {}) {
      this.statusCode = status;
      this.headers = { ...this.headers, ...headers };
      return this;
    },
    end(body = '') {
      this.body = body;
    }
  };
}

async function handleApi(req, res) {
  const isRead = req.method === 'GET' || req.method === 'HEAD';
  const client = await db.pool.connect();
  const buffered = createBufferedResponse();
  try {
    await client.query('BEGIN');
    await client.query(
      'INSERT INTO clinic_state (id, data) VALUES ($1, $2::jsonb) ON CONFLICT (id) DO NOTHING',
      [STATE_ID, JSON.stringify(initialData)]
    );
    const { rows } = await client.query(
      `SELECT data FROM clinic_state WHERE id = $1 ${isRead ? '' : 'FOR UPDATE'}`,
      [STATE_ID]
    );
    const store = new InMemoryClinicStore(rows[0].data);
    await handleRequest(store, req, buffered);
    if (store.dirty) {
      await client.query(
        'UPDATE clinic_state SET data = $2::jsonb, updated_at = NOW() WHERE id = $1',
        [STATE_ID, JSON.stringify(store.data)]
      );
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('API request failed', err);
    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Internal server error.' }));
    return;
  } finally {
    client.release();
  }
  res.writeHead(buffered.statusCode, buffered.headers);
  res.end(buffered.body);
}

export default http.createServer((req, res) => {
  handleApi(req, res).catch((err) => {
    console.error(err);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
});

export const config = {
  path: '/api/*'
};
