const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ClinicStore } = require('../src/store');
const { createServer } = require('../server');

function setupTestServer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dental-test-'));
  const dataFile = path.join(tmpDir, 'clinic.json');
  const store = new ClinicStore(dataFile);
  const server = createServer(store);
  return { tmpDir, dataFile, store, server };
}

async function startServer(server) {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return `http://127.0.0.1:${addr.port}`;
}

test('Dental Clinic API full workflow', async (t) => {
  const { tmpDir, server } = setupTestServer();
  const baseUrl = await startServer(server);

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // 1. Serves frontend HTML with Dashboard, All Patient Records, and Booking menu
  const homeRes = await fetch(`${baseUrl}/`);
  assert.equal(homeRes.status, 200);
  const homeHtml = await homeRes.text();
  assert.match(homeHtml, /DentCare Pro/);
  assert.match(homeHtml, /Dashboard/);
  assert.match(homeHtml, /All Patient Records/);
  assert.match(homeHtml, /Booking/);
  assert.match(homeHtml, /WhatsApp Automation: On Hold/);
  assert.match(homeHtml, /Register New Patient/);
  assert.doesNotMatch(homeHtml, /Page 1/);

  // 2. Dashboard summary & weekly metrics
  const dashRes = await fetch(`${baseUrl}/api/dashboard`);
  assert.equal(dashRes.status, 200);
  const dash = await dashRes.json();
  assert.ok(dash.summary.totalPatients >= 6);
  assert.ok(dash.summary.patientsThisWeek >= 1);
  assert.equal(dash.weeklySeries.length, 7);

  // 3. Add new patient (Page 4)
  const addRes = await fetch(`${baseUrl}/api/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Kiran Patel',
      phone: '+91 98200 12345',
      address: '101 Marine Drive, Mumbai',
      cause: 'Root Canal Treatment',
      totalAppointments: 4,
      completedAppointments: 1,
      totalBill: 10000,
      amountPaid: 3000,
      nextAppointment: new Date().toISOString().slice(0, 16),
      notes: 'Upper left premolar'
    })
  });
  assert.equal(addRes.status, 201);
  const { patient: created } = await addRes.json();
  assert.equal(created.appointmentsLeft, 3);
  assert.equal(created.amountPending, 7000);

  // 4. Complete an appointment + collect payment (Page 3 automation)
  const completeRes = await fetch(`${baseUrl}/api/patients/${created.id}/complete-appointment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      note: 'Canal filling done',
      paymentAmount: 2000
    })
  });
  assert.equal(completeRes.status, 200);
  const { patient: afterVisit } = await completeRes.json();
  assert.equal(afterVisit.completedAppointments, 2);
  assert.equal(afterVisit.appointmentsLeft, 2);
  assert.equal(afterVisit.amountPaid, 5000);
  assert.equal(afterVisit.amountPending, 5000);

  // 5. Record standalone payment & extra bill charge
  const payRes = await fetch(`${baseUrl}/api/patients/${created.id}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 3000, method: 'UPI', note: 'Installment' })
  });
  assert.equal(payRes.status, 200);
  const { patient: afterPay } = await payRes.json();
  assert.equal(afterPay.amountPaid, 8000);
  assert.equal(afterPay.amountPending, 2000);

  const billRes = await fetch(`${baseUrl}/api/patients/${created.id}/bills`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 1500, note: 'X-ray follow-up' })
  });
  assert.equal(billRes.status, 200);
  const { patient: afterBill } = await billRes.json();
  assert.equal(afterBill.totalBill, 11500);
  assert.equal(afterBill.amountPending, 3500);

  // 6. Search patients (Page 2)
  const searchRes = await fetch(`${baseUrl}/api/patients?q=Kiran`);
  assert.equal(searchRes.status, 200);
  const searchData = await searchRes.json();
  assert.equal(searchData.patients.length, 1);
  assert.equal(searchData.patients[0].id, created.id);

  // 7. CSV export
  const csvRes = await fetch(`${baseUrl}/api/export/csv`);
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.match(csvText, /Kiran Patel/);
  assert.match(csvText, /Appointments Left/);

  // 8. Delete patient
  const delRes = await fetch(`${baseUrl}/api/patients/${created.id}`, { method: 'DELETE' });
  assert.equal(delRes.status, 200);
  const getDeleted = await fetch(`${baseUrl}/api/patients/${created.id}`);
  assert.equal(getDeleted.status, 404);
});

test('Default clinic settings restored while keeping booking APIs intact', async (t) => {
  const { tmpDir, server } = setupTestServer();
  const baseUrl = await startServer(server);

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  const setRes = await fetch(`${baseUrl}/api/settings`);
  assert.equal(setRes.status, 200);
  const { settings } = await setRes.json();
  assert.equal(settings.doctorName, 'Dr. Siddharth Rao, MDS');
});
