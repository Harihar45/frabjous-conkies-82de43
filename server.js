const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const { ClinicStore } = require('./src/store');

const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function sendError(res, statusCode, message) {
  sendJson(res, statusCode, { error: message });
}

function readBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Request body too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload.'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, pathname) {
  let relPath = pathname === '/' ? '/index.html' : pathname === '/book' ? '/book.html' : pathname;
  try {
    relPath = decodeURIComponent(relPath);
  } catch {
    sendError(res, 400, 'Invalid path');
    return;
  }

  const resolved = path.normalize(path.join(PUBLIC_DIR, relPath));
  if (!resolved.startsWith(PUBLIC_DIR)) {
    sendError(res, 403, 'Forbidden');
    return;
  }

  let filePath = resolved;
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // SPA fallback for client-side routes
    if (!path.extname(relPath)) {
      filePath = path.join(PUBLIC_DIR, 'index.html');
    } else {
      sendError(res, 404, 'Not found');
      return;
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const content = fs.readFileSync(filePath);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': content.length
  });
  res.end(content);
}

async function handleRequest(store, req, res) {
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
    const protocol = forwardedProto ? `${forwardedProto}:` : 'http:';
    const parsedUrl = new URL(req.url, `${protocol}//${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;
    const method = req.method.toUpperCase();

    try {
      if (pathname === '/api/health' && method === 'GET') {
        sendJson(res, 200, { ok: true, timestamp: new Date().toISOString() });
        return;
      }

      if (pathname === '/api/dashboard' && method === 'GET') {
        sendJson(res, 200, store.getDashboard());
        return;
      }

      if (pathname === '/api/export/csv' && method === 'GET') {
        const csv = store.exportCsv();
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="dental-patients-report.csv"'
        });
        res.end(csv);
        return;
      }

      if (pathname === '/api/patients' && method === 'GET') {
        const q = parsedUrl.searchParams.get('q') || '';
        const status = parsedUrl.searchParams.get('status') || 'all';
        sendJson(res, 200, { patients: store.listPatients({ q, status }) });
        return;
      }

      if (pathname === '/api/patients' && method === 'POST') {
        const body = await readBody(req);
        const created = store.addPatient(body);
        sendJson(res, 201, { patient: created });
        return;
      }

      const patientMatch = pathname.match(/^\/api\/patients\/([^/]+)$/);
      if (patientMatch) {
        const id = decodeURIComponent(patientMatch[1]);
        if (method === 'GET') {
          const patient = store.getPatient(id);
          if (!patient) return sendError(res, 404, 'Patient not found.');
          return sendJson(res, 200, { patient });
        }
        if (method === 'PATCH') {
          const body = await readBody(req);
          const updated = store.updatePatient(id, body);
          if (!updated) return sendError(res, 404, 'Patient not found.');
          return sendJson(res, 200, { patient: updated });
        }
        if (method === 'DELETE') {
          const removed = store.deletePatient(id);
          if (!removed) return sendError(res, 404, 'Patient not found.');
          return sendJson(res, 200, { deleted: true });
        }
      }

      const completeMatch = pathname.match(/^\/api\/patients\/([^/]+)\/complete-appointment$/);
      if (completeMatch && method === 'POST') {
        const id = decodeURIComponent(completeMatch[1]);
        const body = await readBody(req);
        const updated = store.completeAppointment(id, body);
        if (!updated) return sendError(res, 404, 'Patient not found.');
        return sendJson(res, 200, { patient: updated });
      }

      const paymentMatch = pathname.match(/^\/api\/patients\/([^/]+)\/payments$/);
      if (paymentMatch && method === 'POST') {
        const id = decodeURIComponent(paymentMatch[1]);
        const body = await readBody(req);
        const updated = store.recordPayment(id, body);
        if (!updated) return sendError(res, 404, 'Patient not found.');
        return sendJson(res, 200, { patient: updated });
      }

      const billMatch = pathname.match(/^\/api\/patients\/([^/]+)\/bills$/);
      if (billMatch && method === 'POST') {
        const id = decodeURIComponent(billMatch[1]);
        const body = await readBody(req);
        const updated = store.addBillCharge(id, body);
        if (!updated) return sendError(res, 404, 'Patient not found.');
        return sendJson(res, 200, { patient: updated });
      }

      if (pathname === '/api/settings' && method === 'GET') {
        sendJson(res, 200, { settings: store.getSettings() });
        return;
      }

      if (pathname === '/api/settings' && method === 'PATCH') {
        const body = await readBody(req);
        sendJson(res, 200, { settings: store.updateSettings(body) });
        return;
      }

      if (pathname === '/api/slots' && method === 'GET') {
        const date = parsedUrl.searchParams.get('date') || new Date().toISOString().slice(0, 10);
        sendJson(res, 200, { date, slots: store.getAvailableSlots(date), settings: store.getSettings() });
        return;
      }

      if (pathname === '/api/bookings' && method === 'GET') {
        const status = parsedUrl.searchParams.get('status') || 'all';
        sendJson(res, 200, { bookings: store.listBookings(status) });
        return;
      }

      if (pathname === '/api/bookings' && method === 'POST') {
        const body = await readBody(req);
        const created = store.createBooking(body);
        sendJson(res, 201, { booking: created });
        return;
      }

      const verifyBookingMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/verify$/);
      if (verifyBookingMatch && method === 'POST') {
        const id = decodeURIComponent(verifyBookingMatch[1]);
        const body = await readBody(req);
        const result = store.verifyBooking(id, body);
        if (!result) return sendError(res, 404, 'Booking not found.');
        return sendJson(res, 200, result);
      }

      const declineBookingMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/decline$/);
      if (declineBookingMatch && method === 'POST') {
        const id = decodeURIComponent(declineBookingMatch[1]);
        const body = await readBody(req);
        const booking = store.declineBooking(id, body.reason || '');
        if (!booking) return sendError(res, 404, 'Booking not found.');
        return sendJson(res, 200, { booking });
      }

      if (pathname === '/api/whatsapp/logs' && method === 'GET') {
        sendJson(res, 200, { logs: store.listWhatsAppLogs() });
        return;
      }

      if (pathname === '/api/whatsapp/simulate' && method === 'POST') {
        const body = await readBody(req);
        const baseUrl = `${parsedUrl.protocol}//${req.headers.host || '127.0.0.1:3456'}`;
        const result = store.handleWhatsAppIncoming({
          fromPhone: body.fromPhone || '+91 90000 11111',
          fromName: body.fromName || 'New Patient',
          message: body.message || 'Hi',
          baseUrl
        });
        return sendJson(res, 200, result);
      }

      if (pathname === '/api/whatsapp/webhook' && method === 'GET') {
        const mode = parsedUrl.searchParams.get('hub.mode');
        const token = parsedUrl.searchParams.get('hub.verify_token');
        const challenge = parsedUrl.searchParams.get('hub.challenge');
        const expected = process.env.WHATSAPP_VERIFY_TOKEN || 'dentcare_verify';
        if (mode === 'subscribe' && token === expected && challenge) {
          res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end(challenge);
          return;
        }
        sendError(res, 403, 'Webhook verification failed.');
        return;
      }

      if (pathname === '/api/whatsapp/webhook' && method === 'POST') {
        const body = await readBody(req);
        const entry = body?.entry?.[0]?.changes?.[0]?.value;
        const msgObj = entry?.messages?.[0];
        const contact = entry?.contacts?.[0];
        const fromPhone = msgObj?.from || body.from || body.From || '';
        const fromName = contact?.profile?.name || body.name || 'Patient';
        const messageText = msgObj?.text?.body || body.message || body.Body || 'Hi';
        const baseUrl = `${parsedUrl.protocol}//${req.headers.host || '127.0.0.1:3456'}`;

        const result = store.handleWhatsAppIncoming({
          fromPhone,
          fromName,
          message: messageText,
          baseUrl
        });

        // Optional: automatically send reply via Meta WhatsApp Cloud API if credentials exist
        const waToken = process.env.WHATSAPP_TOKEN;
        const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
        let cloudDispatched = false;
        if (waToken && waPhoneId && fromPhone && result.replyText) {
          try {
            const resp = await fetch(`https://graph.facebook.com/v20.0/${waPhoneId}/messages`, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${waToken}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                messaging_product: 'whatsapp',
                to: String(fromPhone).replace(/\D/g, ''),
                type: 'text',
                text: { body: result.replyText }
              })
            });
            cloudDispatched = resp.ok;
          } catch {
            cloudDispatched = false;
          }
        }

        return sendJson(res, 200, { received: true, cloudDispatched, ...result });
      }

      if (pathname.startsWith('/api/')) {
        sendError(res, 404, 'API endpoint not found.');
        return;
      }

      serveStatic(req, res, pathname);
    } catch (err) {
      const status = err.message && (err.message.includes('required') || err.message.includes('must') || err.message.includes('Invalid') || err.message.includes('already'))
        ? 400
        : 500;
      sendError(res, status, err.message || 'Internal server error.');
    }
}

function createServer(store = new ClinicStore()) {
  return http.createServer((req, res) => handleRequest(store, req, res));
}

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3456;
  const server = createServer(new ClinicStore());
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`DentCare Pro Clinic Automation running at http://127.0.0.1:${PORT}`);
  });
}

module.exports = { createServer, handleRequest, serveStatic };
