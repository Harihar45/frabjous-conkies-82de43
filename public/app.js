const state = {
  currentPage: 'dashboard',
  dashboard: null,
  patients: [],
  bookings: [],
  whatsappLogs: [],
  bookingFilter: 'all',
  searchQuery: '',
  statusFilter: 'all',
  selectedPatient: null,
  isEditingPatient: false
};

const PAGE_META = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Doctor progress, weekly patient volume & pending collections'
  },
  patients: {
    title: 'All Patient Records',
    subtitle: 'Search, filter & click any patient to view Profile, Appointments & Bills'
  },
  booking: {
    title: 'Booking',
    subtitle: 'Scheduled clinic visits & appointment slots (WhatsApp automation on hold)'
  },
  'add-patient': {
    title: 'Add New Patient',
    subtitle: 'Register a patient with visiting cause, planned appointments & billing'
  }
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return '₹' + num.toLocaleString('en-IN');
}

function formatDateTime(value) {
  if (!value) return 'Not scheduled';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatShortDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

let toastTimer = null;
function showToast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 3200);
}

async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function switchPage(pageName, updateHash = true) {
  if (!PAGE_META[pageName]) pageName = 'dashboard';
  state.currentPage = pageName;

  document.querySelectorAll('.page-view').forEach((sec) => {
    sec.classList.toggle('active', sec.id === `page-${pageName}`);
  });

  document.querySelectorAll('.nav-item[data-page]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.page === pageName);
  });

  document.getElementById('pageTitle').textContent = PAGE_META[pageName].title;
  document.getElementById('pageSubtitle').textContent = PAGE_META[pageName].subtitle;

  if (updateHash && !state.selectedPatient) {
    window.location.hash = `#${pageName}`;
  }
}

async function loadAllData() {
  const [dash, patRes] = await Promise.all([
    apiRequest('/api/dashboard'),
    apiRequest('/api/patients')
  ]);
  state.dashboard = dash;
  state.patients = patRes.patients || [];

  renderHeaderMeta();
  renderDashboard();
  renderPatientsTable();
  renderBookingPage();

  if (state.selectedPatient) {
    const refreshed = state.patients.find((p) => p.id === state.selectedPatient.id);
    if (refreshed) {
      state.selectedPatient = refreshed;
      renderPatientModal();
    } else {
      closePatientModal();
    }
  }
}

function renderHeaderMeta() {
  const settings = state.dashboard?.settings;
  if (settings) {
    document.getElementById('clinicNameLabel').textContent = settings.clinicName;
    document.getElementById('doctorNameLabel').textContent = settings.doctorName;
  }
  document.getElementById('navPatientCount').textContent = String(state.patients.length);
}

function renderDashboard() {
  const d = state.dashboard;
  if (!d) return;
  const s = d.summary;

  document.getElementById('kpiPatientsWeek').textContent = String(s.patientsThisWeek);
  document.getElementById('kpiVisitsWeek').textContent = `${s.visitsCompletedThisWeek} visits completed this week`;

  document.getElementById('kpiDoctorProgress').textContent = `${s.appointmentCompletionRate}%`;
  document.getElementById('kpiAppointmentsSummary').textContent = `${s.completedAppointments} / ${s.totalAppointments} appointments completed`;

  document.getElementById('kpiAppointmentsLeft').textContent = String(s.appointmentsLeft);
  document.getElementById('kpiActivePatients').textContent = `${s.activePatients} active patients (${s.totalPatients} total)`;

  document.getElementById('kpiAmountPending').textContent = formatCurrency(s.totalPending);
  document.getElementById('kpiAmountPaidMeta').textContent = `${formatCurrency(s.totalPaid)} collected (${s.collectionRate}%)`;

  const startStr = new Date(d.weekRange.start).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  const endStr = new Date(d.weekRange.end).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  document.getElementById('weekRangeText').textContent = `${startStr} – ${endStr} (Mon–Sun)`;
  document.getElementById('weeklyTargetBadge').textContent = `Weekly Goal: ${s.visitsCompletedThisWeek}/${s.weeklyTarget} visits`;

  // Weekly bar chart
  const maxVal = Math.max(
    1,
    ...d.weeklySeries.map((day) => Math.max(day.completedVisits, day.scheduledVisits, day.newPatients))
  );
  const chartEl = document.getElementById('weeklyChart');
  chartEl.innerHTML = d.weeklySeries
    .map((day) => {
      const hCompleted = day.completedVisits ? Math.max(10, Math.round((day.completedVisits / maxVal) * 115)) : 4;
      const hScheduled = day.scheduledVisits ? Math.max(10, Math.round((day.scheduledVisits / maxVal) * 115)) : 4;
      const hNew = day.newPatients ? Math.max(10, Math.round((day.newPatients / maxVal) * 115)) : 4;
      const totalActivity = day.completedVisits + day.scheduledVisits + day.newPatients;
      return `
        <div class="chart-day" title="${escapeHtml(day.label)}: ${day.completedVisits} completed, ${day.scheduledVisits} upcoming, ${day.newPatients} new patients">
          <div class="chart-day-total">${totalActivity || ''}</div>
          <div class="chart-bars">
            <div class="bar bar-teal" style="height:${hCompleted}px"></div>
            <div class="bar bar-blue" style="height:${hScheduled}px"></div>
            <div class="bar bar-amber" style="height:${hNew}px"></div>
          </div>
          <div class="chart-day-label">${escapeHtml(day.label)}</div>
        </div>
      `;
    })
    .join('');

  // Doctor Progress Bars
  const caseCompletionRate = s.totalPatients > 0 ? Math.round((s.completedPatients / s.totalPatients) * 100) : 0;
  document.getElementById('doctorProgressBars').innerHTML = `
    <div>
      <div class="progress-item-head">
        <span>Overall Treatment Completion</span>
        <span>${s.appointmentCompletionRate}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill fill-teal" style="width:${s.appointmentCompletionRate}%"></div>
      </div>
      <div class="progress-sub">${s.completedAppointments} completed, ${s.appointmentsLeft} appointments remaining</div>
    </div>

    <div>
      <div class="progress-item-head">
        <span>Weekly Visit Target Progress</span>
        <span>${s.weeklyProgressRate}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill fill-blue" style="width:${s.weeklyProgressRate}%"></div>
      </div>
      <div class="progress-sub">${s.visitsCompletedThisWeek} of ${s.weeklyTarget} weekly target visits done</div>
    </div>

    <div>
      <div class="progress-item-head">
        <span>Bill Collection Rate</span>
        <span>${s.collectionRate}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill fill-green" style="width:${s.collectionRate}%"></div>
      </div>
      <div class="progress-sub">${formatCurrency(s.totalPaid)} paid out of ${formatCurrency(s.totalBilled)} billed</div>
    </div>

    <div>
      <div class="progress-item-head">
        <span>Patient Cases Closed</span>
        <span>${caseCompletionRate}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill fill-amber" style="width:${caseCompletionRate}%"></div>
      </div>
      <div class="progress-sub">${s.completedPatients} of ${s.totalPatients} patients finished all appointments</div>
    </div>
  `;

  // Upcoming appointments queue
  const upcomingEl = document.getElementById('upcomingList');
  if (!d.upcomingAppointments.length) {
    upcomingEl.innerHTML = `<div class="empty-state">No upcoming appointments scheduled.</div>`;
  } else {
    upcomingEl.innerHTML = d.upcomingAppointments
      .map(
        (p) => `
        <div class="list-row" data-open-patient="${escapeHtml(p.id)}">
          <div>
            <div class="list-row-title">${escapeHtml(p.name)}</div>
            <div class="list-row-sub">${escapeHtml(p.cause)} • ${formatShortDate(p.nextAppointment)}</div>
          </div>
          <div class="list-row-right">
            <span class="pill pill-amber">${p.appointmentsLeft} left</span>
            <button type="button" class="btn btn-primary btn-sm" data-quick-complete="${escapeHtml(p.id)}">✓ Done</button>
          </div>
        </div>
      `
      )
      .join('');
  }

  // Pending bills queue
  const pendingEl = document.getElementById('pendingBillsList');
  if (!d.pendingBalances.length) {
    pendingEl.innerHTML = `<div class="empty-state">All patient bills are fully settled!</div>`;
  } else {
    pendingEl.innerHTML = d.pendingBalances
      .map(
        (p) => `
        <div class="list-row" data-open-patient="${escapeHtml(p.id)}">
          <div>
            <div class="list-row-title">${escapeHtml(p.name)}</div>
            <div class="list-row-sub">${escapeHtml(p.phone)} • ${escapeHtml(p.cause)}</div>
          </div>
          <div class="list-row-right">
            <span class="pill pill-rose">${formatCurrency(p.amountPending)} due</span>
            <span class="list-row-sub">Paid ${formatCurrency(p.amountPaid)}</span>
          </div>
        </div>
      `
      )
      .join('');
  }

  // Cause breakdown
  const causeEl = document.getElementById('causeBreakdownList');
  if (!d.causeBreakdown.length) {
    causeEl.innerHTML = `<div class="empty-state">No cases recorded yet.</div>`;
  } else {
    causeEl.innerHTML = d.causeBreakdown
      .map(
        (c) => `
        <div class="list-row" style="cursor:default">
          <div>
            <div class="list-row-title">${escapeHtml(c.cause)}</div>
            <div class="list-row-sub">${c.patients} patient${c.patients === 1 ? '' : 's'}</div>
          </div>
          <div class="list-row-right">
            <span class="pill pill-teal">${formatCurrency(c.billed)}</span>
            <span class="list-row-sub">${c.pending > 0 ? formatCurrency(c.pending) + ' pending' : 'Fully paid'}</span>
          </div>
        </div>
      `
      )
      .join('');
  }
}

function getFilteredPatients() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.patients.filter((p) => {
    if (state.statusFilter === 'active' && p.appointmentsLeft === 0) return false;
    if (state.statusFilter === 'completed' && p.appointmentsLeft > 0) return false;
    if (state.statusFilter === 'pending_payment' && p.amountPending === 0) return false;

    if (!q) return true;
    return [p.name, p.phone, p.address, p.cause, p.notes]
      .filter(Boolean)
      .some((f) => f.toLowerCase().includes(q));
  });
}

function renderPatientsTable() {
  const tbody = document.getElementById('patientsTableBody');
  const filtered = getFilteredPatients();

  if (!filtered.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8">
          <div class="empty-state">No matching patients found. Try adjusting filters or add a new patient.</div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered
    .map((p) => {
      const leftPill =
        p.appointmentsLeft === 0
          ? `<span class="pill pill-green">0 left (Done)</span>`
          : `<span class="pill pill-amber">${p.appointmentsLeft} left</span>`;

      const pendingPill =
        p.amountPending === 0
          ? `<span class="pill pill-green">Paid</span>`
          : `<span class="pill pill-rose">${formatCurrency(p.amountPending)}</span>`;

      return `
        <tr data-open-patient="${escapeHtml(p.id)}">
          <td>
            <div class="patient-name-cell">${escapeHtml(p.name)}</div>
            <div class="patient-phone-cell">${escapeHtml(p.phone)}</div>
          </td>
          <td>${escapeHtml(p.cause)}</td>
          <td>${p.completedAppointments} / ${p.totalAppointments}</td>
          <td>${leftPill}</td>
          <td class="text-green"><strong>${formatCurrency(p.amountPaid)}</strong></td>
          <td>${pendingPill}</td>
          <td>${p.nextAppointment ? formatShortDate(p.nextAppointment) : '—'}</td>
          <td>
            <button type="button" class="btn btn-secondary btn-sm" data-open-patient="${escapeHtml(p.id)}">
              View Details
            </button>
          </td>
        </tr>
      `;
    })
    .join('');
}

async function openPatientModal(patientId) {
  try {
    const res = await apiRequest(`/api/patients/${encodeURIComponent(patientId)}`);
    state.selectedPatient = res.patient;
    state.isEditingPatient = false;
    renderPatientModal();
    document.getElementById('patientModalBackdrop').hidden = false;
    window.location.hash = `#patient/${patientId}`;
  } catch (err) {
    showToast(err.message);
  }
}

function closePatientModal() {
  state.selectedPatient = null;
  state.isEditingPatient = false;
  document.getElementById('patientModalBackdrop').hidden = true;
  window.location.hash = `#${state.currentPage}`;
}

function buildReminderMessage(p) {
  const clinic = state.dashboard?.settings?.clinicName || 'DentCare Pro Clinic';
  const nextVisitText = p.nextAppointment
    ? `Your next dental appointment for ${p.cause} is on ${formatDateTime(p.nextAppointment)}.`
    : `You have ${p.appointmentsLeft} appointment(s) remaining for ${p.cause}.`;
  const pendingText =
    p.amountPending > 0
      ? ` Pending bill balance: ${formatCurrency(p.amountPending)} (Paid: ${formatCurrency(p.amountPaid)}).`
      : ' Your billing is fully settled.';
  return `Hello ${p.name}, greeting from ${clinic}! ${nextVisitText} Appointments left: ${p.appointmentsLeft}/${p.totalAppointments}.${pendingText}`;
}

function renderPatientModal() {
  const p = state.selectedPatient;
  if (!p) return;

  document.getElementById('modalPatientName').textContent = p.name;
  document.getElementById('modalPatientCause').textContent = `${p.cause} • ${p.treatmentStatus}`;
  document.getElementById('toggleEditPatientBtn').textContent = state.isEditingPatient ? 'Cancel Edit' : 'Edit Details';

  const body = document.getElementById('modalBodyContent');

  if (state.isEditingPatient) {
    body.innerHTML = `
      <form id="editPatientForm" class="form-grid">
        <div class="form-field">
          <label for="editName">Patient Name</label>
          <input id="editName" type="text" value="${escapeHtml(p.name)}" required />
        </div>
        <div class="form-field">
          <label for="editPhone">Phone Number</label>
          <input id="editPhone" type="tel" value="${escapeHtml(p.phone)}" required />
        </div>
        <div class="form-field form-field-full">
          <label for="editAddress">Address</label>
          <input id="editAddress" type="text" value="${escapeHtml(p.address)}" required />
        </div>
        <div class="form-field">
          <label for="editCause">Visiting Cause</label>
          <input id="editCause" type="text" value="${escapeHtml(p.cause)}" required />
        </div>
        <div class="form-field">
          <label for="editNextAppointment">Next Appointment</label>
          <input id="editNextAppointment" type="datetime-local" value="${escapeHtml(p.nextAppointment || '')}" />
        </div>
        <div class="form-field">
          <label for="editTotalAppointments">Total Appointments</label>
          <input id="editTotalAppointments" type="number" min="1" value="${p.totalAppointments}" required />
        </div>
        <div class="form-field">
          <label for="editCompletedAppointments">Completed Appointments</label>
          <input id="editCompletedAppointments" type="number" min="0" value="${p.completedAppointments}" required />
        </div>
        <div class="form-field">
          <label for="editTotalBill">Total Bill (₹)</label>
          <input id="editTotalBill" type="number" min="0" value="${p.totalBill}" required />
        </div>
        <div class="form-field">
          <label for="editAmountPaid">Amount Paid (₹)</label>
          <input id="editAmountPaid" type="number" min="0" value="${p.amountPaid}" required />
        </div>
        <div class="form-field form-field-full">
          <label for="editNotes">Clinical Notes</label>
          <textarea id="editNotes" rows="3">${escapeHtml(p.notes || '')}</textarea>
        </div>
        <div class="form-field form-field-full" style="flex-direction:row; justify-content:flex-end; gap:10px;">
          <button type="submit" class="btn btn-primary">Save Changes</button>
        </div>
      </form>
    `;
    return;
  }

  const reminderMsg = buildReminderMessage(p);

  body.innerHTML = `
    <!-- Required Core Metrics Strip -->
    <div class="detail-summary-grid">
      <div class="detail-stat-box">
        <span>Total Appointments</span>
        <strong>${p.totalAppointments}</strong>
      </div>
      <div class="detail-stat-box">
        <span>Appointments Left</span>
        <strong style="color: ${p.appointmentsLeft > 0 ? 'var(--amber)' : 'var(--green)'}">${p.appointmentsLeft}</strong>
      </div>
      <div class="detail-stat-box">
        <span>Amount Paid</span>
        <strong class="text-green">${formatCurrency(p.amountPaid)}</strong>
      </div>
      <div class="detail-stat-box">
        <span>Amount Pending</span>
        <strong class="text-rose">${formatCurrency(p.amountPending)}</strong>
      </div>
    </div>

    <!-- Patient Personal & Treatment Info -->
    <div class="detail-info-grid">
      <div class="info-kv">
        <span>Patient Name</span>
        <div>${escapeHtml(p.name)}</div>
      </div>
      <div class="info-kv">
        <span>Phone Number</span>
        <div>${escapeHtml(p.phone)}</div>
      </div>
      <div class="info-kv">
        <span>Address</span>
        <div>${escapeHtml(p.address)}</div>
      </div>
      <div class="info-kv">
        <span>Visiting Cause</span>
        <div>${escapeHtml(p.cause)}</div>
      </div>
      <div class="info-kv">
        <span>Next Scheduled Appointment</span>
        <div>${formatDateTime(p.nextAppointment)}</div>
      </div>
      <div class="info-kv">
        <span>Total Bill &amp; Progress</span>
        <div>${formatCurrency(p.totalBill)} • ${p.completedAppointments}/${p.totalAppointments} visits (${p.appointmentProgress}%)</div>
      </div>
      <div class="info-kv" style="grid-column: 1 / -1;">
        <span>Doctor Clinical Notes</span>
        <div>${p.notes ? escapeHtml(p.notes) : 'No notes added yet.'}</div>
      </div>
    </div>

    <!-- 1-Click Automation Panels -->
    <div class="modal-actions-grid">
      <form class="action-panel" id="completeVisitForm">
        <h4>Complete Next Appointment</h4>
        <input type="text" id="visitNoteInput" placeholder="Visit note (e.g., Canal obturation done)" />
        <div class="inline-form-row">
          <input type="datetime-local" id="visitNextDateInput" value="${escapeHtml(p.nextAppointment || '')}" title="Set next appointment date" />
          <input type="number" id="visitPaymentInput" min="0" placeholder="Fee collected (₹)" />
        </div>
        <label style="font-size:0.8rem; color:var(--text-muted); display:flex; align-items:center; gap:6px;">
          <input type="checkbox" id="extendPlanCheck" style="width:auto;" ${p.appointmentsLeft === 0 ? 'checked' : ''} />
          Add +1 extra appointment if 0 left
        </label>
        <button type="submit" class="btn btn-primary btn-sm">✓ Mark Visit Completed</button>
      </form>

      <div class="action-panel">
        <h4>Billing &amp; Payment Automation</h4>
        <form id="recordPaymentForm" style="display:flex; flex-direction:column; gap:8px;">
          <div class="inline-form-row">
            <input type="number" id="payAmountInput" min="1" placeholder="Payment (₹)" value="${p.amountPending > 0 ? p.amountPending : ''}" required />
            <select id="payMethodInput">
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>
          <div class="inline-form-row">
            <input type="text" id="payNoteInput" placeholder="Payment note" />
            <button type="submit" class="btn btn-blue btn-sm">+ Record Payment</button>
          </div>
        </form>
        <form id="addChargeForm" class="inline-form-row" style="padding-top:8px; border-top:1px solid var(--border);">
          <input type="number" id="extraBillInput" min="1" placeholder="Extra bill charge (₹)" required />
          <button type="submit" class="btn btn-secondary btn-sm">+ Add to Bill</button>
        </form>
      </div>
    </div>

    <!-- Auto-Generated Patient Reminder -->
    <div class="reminder-box">
      <div class="reminder-text" id="reminderMessageText">${escapeHtml(reminderMsg)}</div>
      <button type="button" class="btn btn-secondary btn-sm" id="copyReminderBtn">Copy Reminder</button>
    </div>

    <!-- Visit & Payment History -->
    <div class="history-grid">
      <div class="action-panel">
        <h4>Appointment History (${(p.appointmentsLog || []).length})</h4>
        <div class="history-list">
          ${
            (p.appointmentsLog || []).length
              ? p.appointmentsLog
                  .map(
                    (a) => `
                  <div class="history-item">
                    <div class="history-item-top">
                      <span>Completed Visit</span>
                      <span>${formatShortDate(a.date)}</span>
                    </div>
                    <div class="history-item-sub">${escapeHtml(a.note)}</div>
                  </div>
                `
                  )
                  .join('')
              : '<div class="muted">No visits logged yet.</div>'
          }
        </div>
      </div>

      <div class="action-panel">
        <h4>Payment History (${(p.paymentsLog || []).length})</h4>
        <div class="history-list">
          ${
            (p.paymentsLog || []).length
              ? p.paymentsLog
                  .map(
                    (pay) => `
                  <div class="history-item">
                    <div class="history-item-top">
                      <span class="text-green">${formatCurrency(pay.amount)} (${escapeHtml(pay.method)})</span>
                      <span>${formatShortDate(pay.date)}</span>
                    </div>
                    <div class="history-item-sub">${escapeHtml(pay.note)}</div>
                  </div>
                `
                  )
                  .join('')
              : '<div class="muted">No payments logged yet.</div>'
          }
        </div>
      </div>
    </div>
  `;
}

function updateAddFormPreview() {
  const totalApt = Math.max(1, parseInt(document.getElementById('newTotalAppointments').value, 10) || 1);
  const doneApt = Math.min(totalApt, Math.max(0, parseInt(document.getElementById('newCompletedAppointments').value, 10) || 0));
  const totalBill = Math.max(0, Number(document.getElementById('newTotalBill').value) || 0);
  const paid = Math.max(0, Number(document.getElementById('newAmountPaid').value) || 0);

  document.getElementById('previewAppointmentsLeft').textContent = String(Math.max(0, totalApt - doneApt));
  document.getElementById('previewTotalBill').textContent = formatCurrency(totalBill);
  document.getElementById('previewAmountPaid').textContent = formatCurrency(paid);
  document.getElementById('previewAmountPending').textContent = formatCurrency(Math.max(0, totalBill - paid));
}

function renderBookingPage() {
  const queueEl = document.getElementById('bookingsQueueList');
  if (!queueEl) return;

  const scheduled = state.patients
    .filter((p) => p.appointmentsLeft > 0)
    .sort((a, b) => {
      if (!a.nextAppointment && !b.nextAppointment) return 0;
      if (!a.nextAppointment) return 1;
      if (!b.nextAppointment) return -1;
      return new Date(a.nextAppointment) - new Date(b.nextAppointment);
    });

  if (!scheduled.length) {
    queueEl.innerHTML = `<div class="empty-state">No upcoming appointments scheduled. Click <strong>+ Book / Add Patient</strong> above to schedule a visit.</div>`;
    return;
  }

  queueEl.innerHTML = scheduled
    .map(
      (p) => `
      <div class="booking-card">
        <div class="booking-card-top">
          <div>
            <div style="font-weight:750; font-size:1.02rem;">${escapeHtml(p.name)} <span class="muted">• ${escapeHtml(p.phone)}</span></div>
            <div class="list-row-sub" style="margin-top:3px;">
              <strong>Cause:</strong> ${escapeHtml(p.cause)} &nbsp;|&nbsp;
              <strong>Address:</strong> ${escapeHtml(p.address)}
            </div>
            <div class="list-row-sub" style="margin-top:2px;">
              <strong>Scheduled Visit:</strong> ${formatDateTime(p.nextAppointment)} &nbsp;|&nbsp;
              <strong>Pending Balance:</strong> ${formatCurrency(p.amountPending)}
            </div>
          </div>
          <div style="display:flex; flex-direction:column; align-items:flex-end; gap:6px;">
            <span class="pill pill-amber">${p.appointmentsLeft} of ${p.totalAppointments} left</span>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-primary btn-sm" data-quick-complete="${escapeHtml(p.id)}">✓ Complete Visit</button>
              <button type="button" class="btn btn-secondary btn-sm" data-open-patient="${escapeHtml(p.id)}">View Details</button>
            </div>
          </div>
        </div>
      </div>
    `
    )
    .join('');
}

function bindEvents() {
  // Sidebar navigation
  document.querySelectorAll('.nav-item[data-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closePatientModal();
      switchPage(btn.dataset.page);
    });
  });

  document.getElementById('topAddPatientBtn').addEventListener('click', () => {
    closePatientModal();
    switchPage('add-patient');
  });

  document.getElementById('refreshBtn').addEventListener('click', async () => {
    await loadAllData();
    showToast('Dashboard & patient records refreshed.');
  });

  // Search & Filter on Page 2
  document.getElementById('patientSearchInput').addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderPatientsTable();
  });

  document.querySelectorAll('.filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      state.statusFilter = pill.dataset.filter;
      renderPatientsTable();
    });
  });

  // Delegated click for opening Page 3 pop-up or quick-completing appointment
  document.addEventListener('click', async (e) => {
    const quickBtn = e.target.closest('[data-quick-complete]');
    if (quickBtn) {
      e.stopPropagation();
      const id = quickBtn.dataset.quickComplete;
      try {
        await apiRequest(`/api/patients/${encodeURIComponent(id)}/complete-appointment`, {
          method: 'POST',
          body: JSON.stringify({})
        });
        await loadAllData();
        showToast('Appointment marked completed!');
      } catch (err) {
        showToast(err.message);
      }
      return;
    }

    const openTarget = e.target.closest('[data-open-patient]');
    if (openTarget) {
      openPatientModal(openTarget.dataset.openPatient);
    }
  });

  // Modal controls
  document.getElementById('closeModalBtn').addEventListener('click', closePatientModal);
  document.getElementById('patientModalBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'patientModalBackdrop') closePatientModal();
  });

  document.getElementById('toggleEditPatientBtn').addEventListener('click', () => {
    state.isEditingPatient = !state.isEditingPatient;
    renderPatientModal();
  });

  document.getElementById('deletePatientBtn').addEventListener('click', async () => {
    if (!state.selectedPatient) return;
    if (!window.confirm(`Delete patient record for "${state.selectedPatient.name}"?`)) return;
    try {
      await apiRequest(`/api/patients/${encodeURIComponent(state.selectedPatient.id)}`, {
        method: 'DELETE'
      });
      closePatientModal();
      await loadAllData();
      showToast('Patient record deleted.');
    } catch (err) {
      showToast(err.message);
    }
  });

  // Modal form submissions via delegation
  document.getElementById('modalBodyContent').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.selectedPatient) return;
    const id = state.selectedPatient.id;

    try {
      if (e.target.id === 'editPatientForm') {
        await apiRequest(`/api/patients/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: document.getElementById('editName').value,
            phone: document.getElementById('editPhone').value,
            address: document.getElementById('editAddress').value,
            cause: document.getElementById('editCause').value,
            nextAppointment: document.getElementById('editNextAppointment').value,
            totalAppointments: document.getElementById('editTotalAppointments').value,
            completedAppointments: document.getElementById('editCompletedAppointments').value,
            totalBill: document.getElementById('editTotalBill').value,
            amountPaid: document.getElementById('editAmountPaid').value,
            notes: document.getElementById('editNotes').value
          })
        });
        state.isEditingPatient = false;
        await loadAllData();
        showToast('Patient details updated.');
      } else if (e.target.id === 'completeVisitForm') {
        await apiRequest(`/api/patients/${encodeURIComponent(id)}/complete-appointment`, {
          method: 'POST',
          body: JSON.stringify({
            note: document.getElementById('visitNoteInput').value,
            nextAppointment: document.getElementById('visitNextDateInput').value,
            paymentAmount: Number(document.getElementById('visitPaymentInput').value) || 0,
            extendPlan: document.getElementById('extendPlanCheck').checked
          })
        });
        await loadAllData();
        showToast('Appointment completed & progress updated!');
      } else if (e.target.id === 'recordPaymentForm') {
        await apiRequest(`/api/patients/${encodeURIComponent(id)}/payments`, {
          method: 'POST',
          body: JSON.stringify({
            amount: Number(document.getElementById('payAmountInput').value),
            method: document.getElementById('payMethodInput').value,
            note: document.getElementById('payNoteInput').value
          })
        });
        await loadAllData();
        showToast('Payment recorded & pending balance updated!');
      } else if (e.target.id === 'addChargeForm') {
        await apiRequest(`/api/patients/${encodeURIComponent(id)}/bills`, {
          method: 'POST',
          body: JSON.stringify({
            amount: Number(document.getElementById('extraBillInput').value),
            note: 'Additional procedure charge'
          })
        });
        await loadAllData();
        showToast('Extra charge added to total bill.');
      }
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('modalBodyContent').addEventListener('click', async (e) => {
    if (e.target.id === 'copyReminderBtn') {
      const text = document.getElementById('reminderMessageText').textContent;
      try {
        await navigator.clipboard.writeText(text);
        showToast('Patient reminder copied to clipboard!');
      } catch {
        showToast('Copy failed — please select and copy the text manually.');
      }
    }
  });

  // Page 4: Cause chips & live preview
  document.getElementById('causeChips').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    document.getElementById('newCause').value = chip.dataset.cause;
    document.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
  });

  ['newTotalAppointments', 'newCompletedAppointments', 'newTotalBill', 'newAmountPaid'].forEach((id) => {
    document.getElementById(id).addEventListener('input', updateAddFormPreview);
  });

  document.getElementById('resetAddFormBtn').addEventListener('click', () => {
    document.getElementById('addPatientForm').reset();
    document.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
    updateAddFormPreview();
  });

  document.getElementById('addPatientForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: document.getElementById('newName').value,
        phone: document.getElementById('newPhone').value,
        address: document.getElementById('newAddress').value,
        cause: document.getElementById('newCause').value,
        totalAppointments: document.getElementById('newTotalAppointments').value,
        completedAppointments: document.getElementById('newCompletedAppointments').value,
        nextAppointment: document.getElementById('newNextAppointment').value,
        paymentMethod: document.getElementById('newPaymentMethod').value,
        totalBill: document.getElementById('newTotalBill').value,
        amountPaid: document.getElementById('newAmountPaid').value,
        notes: document.getElementById('newNotes').value
      };

      const res = await apiRequest('/api/patients', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      document.getElementById('addPatientForm').reset();
      document.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
      updateAddFormPreview();

      await loadAllData();
      switchPage('patients');
      showToast(`Added patient ${res.patient.name}!`);
    } catch (err) {
      showToast(err.message);
    }
  });

  // Escape closes modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.selectedPatient) {
      closePatientModal();
    }
  });

  // Booking page shortcuts
  document.getElementById('bookingAddPatientBtn').addEventListener('click', () => {
    switchPage('add-patient');
  });
  document.getElementById('bookingGoPatientsBtn').addEventListener('click', () => {
    switchPage('patients');
  });
}

async function init() {
  bindEvents();
  updateAddFormPreview();
  await loadAllData();

  const hash = window.location.hash;
  if (hash.startsWith('#patient/')) {
    const id = hash.slice('#patient/'.length);
    switchPage('patients', false);
    if (id) openPatientModal(id);
  } else if (hash === '#patients') {
    switchPage('patients', false);
  } else if (hash === '#booking') {
    switchPage('booking', false);
  } else if (hash === '#add-patient') {
    switchPage('add-patient', false);
  } else {
    switchPage('dashboard', false);
  }
}

init().catch((err) => {
  showToast(err.message || 'Failed to initialize clinic app.');
});
