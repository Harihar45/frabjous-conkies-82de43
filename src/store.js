const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DEFAULT_DATA_FILE = path.join(__dirname, '..', 'data', 'clinic.json');

function generateId(prefix) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

function toLocalDateInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function addDays(base, days, hours = 10, minutes = 0) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

function createSeedData(now = new Date()) {
  const patients = [
    {
      id: generateId('pat'),
      name: 'Aarav Sharma',
      phone: '+91 98765 43210',
      address: '42 MG Road, Indiranagar, Bengaluru',
      cause: 'Root Canal Treatment',
      totalAppointments: 4,
      completedAppointments: 2,
      nextAppointment: toLocalDateInput(addDays(now, 1, 10, 30)),
      totalBill: 12000,
      amountPaid: 7500,
      notes: 'Lower right molar (#46). Canal obturation & crown prep scheduled.',
      createdAt: addDays(now, -5, 9, 30).toISOString(),
      appointmentsLog: [
        {
          id: generateId('apt'),
          date: addDays(now, -5, 10, 0).toISOString(),
          note: 'Digital X-ray & initial access opening',
          status: 'completed'
        },
        {
          id: generateId('apt'),
          date: addDays(now, -1, 11, 30).toISOString(),
          note: 'Biomechanical preparation & medication dressing',
          status: 'completed'
        }
      ],
      paymentsLog: [
        {
          id: generateId('pay'),
          date: addDays(now, -5, 10, 45).toISOString(),
          amount: 5000,
          method: 'UPI',
          note: 'Initial RCT advance'
        },
        {
          id: generateId('pay'),
          date: addDays(now, -1, 12, 15).toISOString(),
          amount: 2500,
          method: 'Card',
          note: 'Sitting #2 installment'
        }
      ]
    },
    {
      id: generateId('pat'),
      name: 'Priya Nair',
      phone: '+91 98450 11223',
      address: '18 Residency Cross, Richmond Town, Bengaluru',
      cause: 'Orthodontic Braces',
      totalAppointments: 8,
      completedAppointments: 5,
      nextAppointment: toLocalDateInput(addDays(now, 2, 16, 0)),
      totalBill: 35000,
      amountPaid: 25000,
      notes: 'Monthly wire tightening and elastic band checkup.',
      createdAt: addDays(now, -32, 14, 0).toISOString(),
      appointmentsLog: [
        {
          id: generateId('apt'),
          date: addDays(now, -2, 16, 0).toISOString(),
          note: 'Month 5 archwire adjustment & bracket check',
          status: 'completed'
        }
      ],
      paymentsLog: [
        {
          id: generateId('pay'),
          date: addDays(now, -30, 15, 0).toISOString(),
          amount: 15000,
          method: 'Card',
          note: 'Braces bonding deposit'
        },
        {
          id: generateId('pay'),
          date: addDays(now, -2, 16, 30).toISOString(),
          amount: 10000,
          method: 'UPI',
          note: 'Installment #2'
        }
      ]
    },
    {
      id: generateId('pat'),
      name: 'Rohan Mehta',
      phone: '+91 99001 77889',
      address: '705 Palm Grove Apts, Koramangala 4th Block',
      cause: 'Dental Implant',
      totalAppointments: 5,
      completedAppointments: 1,
      nextAppointment: toLocalDateInput(addDays(now, 0, 17, 30)),
      totalBill: 28000,
      amountPaid: 10000,
      notes: 'CBCT scan reviewed. Fixture placement today.',
      createdAt: addDays(now, -3, 11, 0).toISOString(),
      appointmentsLog: [
        {
          id: generateId('apt'),
          date: addDays(now, -3, 11, 15).toISOString(),
          note: 'CBCT 3D scan & surgical guide planning',
          status: 'completed'
        }
      ],
      paymentsLog: [
        {
          id: generateId('pay'),
          date: addDays(now, -3, 11, 45).toISOString(),
          amount: 10000,
          method: 'Bank Transfer',
          note: 'Implant booking advance'
        }
      ]
    },
    {
      id: generateId('pat'),
      name: 'Sneha Kulkarni',
      phone: '+91 97312 55441',
      address: '12 1st Main, Jayanagar 3rd Block, Bengaluru',
      cause: 'Scaling & Polishing',
      totalAppointments: 1,
      completedAppointments: 1,
      nextAppointment: '',
      totalBill: 1800,
      amountPaid: 1800,
      notes: 'Full mouth ultrasonic scaling & fluoride polish completed.',
      createdAt: addDays(now, -1, 10, 0).toISOString(),
      appointmentsLog: [
        {
          id: generateId('apt'),
          date: addDays(now, -1, 10, 15).toISOString(),
          note: 'Ultrasonic scaling & stain removal',
          status: 'completed'
        }
      ],
      paymentsLog: [
        {
          id: generateId('pay'),
          date: addDays(now, -1, 10, 50).toISOString(),
          amount: 1800,
          method: 'UPI',
          note: 'Full settlement'
        }
      ]
    },
    {
      id: generateId('pat'),
      name: 'Vikram Verma',
      phone: '+91 98111 22334',
      address: '89 Whitefield Main Rd, Prestige Shantiniketan',
      cause: 'Wisdom Tooth Extraction',
      totalAppointments: 2,
      completedAppointments: 1,
      nextAppointment: toLocalDateInput(addDays(now, 3, 12, 0)),
      totalBill: 5500,
      amountPaid: 3000,
      notes: 'Impacted #38 extracted. Suture removal scheduled.',
      createdAt: addDays(now, -2, 15, 0).toISOString(),
      appointmentsLog: [
        {
          id: generateId('apt'),
          date: addDays(now, -2, 15, 30).toISOString(),
          note: 'Surgical extraction under local anesthesia',
          status: 'completed'
        }
      ],
      paymentsLog: [
        {
          id: generateId('pay'),
          date: addDays(now, -2, 16, 15).toISOString(),
          amount: 3000,
          method: 'Cash',
          note: 'Surgery partial payment'
        }
      ]
    },
    {
      id: generateId('pat'),
      name: 'Ananya Deshmukh',
      phone: '+91 96633 88990',
      address: '24 Lavelle Road, Shanthala Nagar, Bengaluru',
      cause: 'Crown & Bridge',
      totalAppointments: 3,
      completedAppointments: 2,
      nextAppointment: toLocalDateInput(addDays(now, 1, 15, 0)),
      totalBill: 14000,
      amountPaid: 14000,
      notes: 'Zirconia crown received from lab; final cementation pending.',
      createdAt: addDays(now, -4, 13, 0).toISOString(),
      appointmentsLog: [
        {
          id: generateId('apt'),
          date: addDays(now, -4, 13, 15).toISOString(),
          note: 'Tooth preparation & digital impression',
          status: 'completed'
        },
        {
          id: generateId('apt'),
          date: addDays(now, 0, 11, 0).toISOString(),
          note: 'Trial fitting & shade verification',
          status: 'completed'
        }
      ],
      paymentsLog: [
        {
          id: generateId('pay'),
          date: addDays(now, -4, 14, 0).toISOString(),
          amount: 7000,
          method: 'Card',
          note: 'Lab order advance'
        },
        {
          id: generateId('pay'),
          date: addDays(now, 0, 11, 30).toISOString(),
          amount: 7000,
          method: 'UPI',
          note: 'Final crown balance cleared'
        }
      ]
    }
  ];

  return {
    clinicName: 'DentCare Pro Clinic',
    doctorName: 'Dr. Siddharth Rao, MDS',
    currency: 'INR',
    weeklyTargetAppointments: 15,
    slotOptions: [
      '10:00',
      '10:30',
      '11:00',
      '11:30',
      '12:00',
      '12:30',
      '16:00',
      '16:30',
      '17:00',
      '17:30',
      '18:00',
      '18:30'
    ],
    patients,
    bookings: [],
    whatsappLogs: []
  };
}

function enrichPatient(patient) {
  const totalAppointments = Math.max(0, Number(patient.totalAppointments) || 0);
  const completedAppointments = Math.min(
    totalAppointments,
    Math.max(0, Number(patient.completedAppointments) || 0)
  );
  const appointmentsLeft = Math.max(0, totalAppointments - completedAppointments);
  const totalBill = Math.max(0, Number(patient.totalBill) || 0);
  const amountPaid = Math.max(0, Number(patient.amountPaid) || 0);
  const amountPending = Math.max(0, totalBill - amountPaid);

  const appointmentProgress =
    totalAppointments > 0 ? Math.round((completedAppointments / totalAppointments) * 100) : 0;
  const paymentProgress =
    totalBill > 0 ? Math.min(100, Math.round((amountPaid / totalBill) * 100)) : 100;

  return {
    ...patient,
    totalAppointments,
    completedAppointments,
    appointmentsLeft,
    totalBill,
    amountPaid,
    amountPending,
    appointmentProgress,
    paymentProgress,
    treatmentStatus:
      totalAppointments > 0 && appointmentsLeft === 0 ? 'Completed' : 'Active',
    paymentStatus:
      amountPending === 0 ? 'Paid' : amountPaid > 0 ? 'Partial' : 'Pending'
  };
}

function getStartOfWeek(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun, 1=Mon
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getEndOfWeek(startOfWeek) {
  const d = new Date(startOfWeek);
  d.setDate(d.getDate() + 6);
  d.setHours(23, 59, 59, 999);
  return d;
}

class ClinicStore {
  constructor(dataFilePath = DEFAULT_DATA_FILE) {
    this.dataFilePath = dataFilePath;
    this.ensureStore();
  }

  ensureStore() {
    const dir = path.dirname(this.dataFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(this.dataFilePath)) {
      const seed = createSeedData(new Date());
      fs.writeFileSync(this.dataFilePath, JSON.stringify(seed, null, 2), 'utf8');
    }
  }

  readRaw() {
    this.ensureStore();
    const content = fs.readFileSync(this.dataFilePath, 'utf8');
    return JSON.parse(content);
  }

  writeRaw(data) {
    const dir = path.dirname(this.dataFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${this.dataFilePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.dataFilePath);
  }

  getSettings() {
    const raw = this.readRaw();
    return {
      clinicName: raw.clinicName || 'DentCare Pro Clinic',
      doctorName: raw.doctorName || 'Dr. Siddharth Rao, MDS',
      doctorPhone: raw.doctorPhone || '',
      currency: raw.currency || 'INR',
      weeklyTargetAppointments: Number(raw.weeklyTargetAppointments) || 15,
      publicBookingUrl: raw.publicBookingUrl || '',
      slotOptions: raw.slotOptions || [
        '10:00',
        '10:30',
        '11:00',
        '11:30',
        '12:00',
        '12:30',
        '16:00',
        '16:30',
        '17:00',
        '17:30',
        '18:00',
        '18:30'
      ]
    };
  }

  updateSettings(updates = {}) {
    const raw = this.readRaw();
    if (updates.clinicName !== undefined && String(updates.clinicName).trim()) {
      raw.clinicName = String(updates.clinicName).trim();
    }
    if (updates.doctorName !== undefined && String(updates.doctorName).trim()) {
      raw.doctorName = String(updates.doctorName).trim();
    }
    if (updates.doctorPhone !== undefined && String(updates.doctorPhone).trim()) {
      raw.doctorPhone = String(updates.doctorPhone).trim();
    }
    if (updates.publicBookingUrl !== undefined) {
      raw.publicBookingUrl = String(updates.publicBookingUrl || '').trim().replace(/\/+$/, '');
    }
    if (updates.weeklyTargetAppointments !== undefined) {
      raw.weeklyTargetAppointments = Math.max(1, parseInt(updates.weeklyTargetAppointments, 10) || 15);
    }
    this.writeRaw(raw);
    return this.getSettings();
  }

  listPatients(filters = {}) {
    const raw = this.readRaw();
    let list = (raw.patients || []).map(enrichPatient);

    if (filters.q) {
      const q = String(filters.q).trim().toLowerCase();
      list = list.filter((p) =>
        [p.name, p.phone, p.address, p.cause, p.notes]
          .filter(Boolean)
          .some((field) => field.toLowerCase().includes(q))
      );
    }

    if (filters.status && filters.status !== 'all') {
      if (filters.status === 'active') {
        list = list.filter((p) => p.appointmentsLeft > 0);
      } else if (filters.status === 'completed') {
        list = list.filter((p) => p.appointmentsLeft === 0);
      } else if (filters.status === 'pending_payment') {
        list = list.filter((p) => p.amountPending > 0);
      }
    }

    // Sort newest or upcoming first
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return list;
  }

  getPatient(id) {
    const raw = this.readRaw();
    const found = (raw.patients || []).find((p) => p.id === id);
    return found ? enrichPatient(found) : null;
  }

  addPatient(payload) {
    const name = String(payload.name || '').trim();
    const phone = String(payload.phone || '').trim();
    const address = String(payload.address || '').trim();
    const cause = String(payload.cause || '').trim();

    if (!name) throw new Error('Patient name is required.');
    if (!phone) throw new Error('Phone number is required.');
    if (!address) throw new Error('Address is required.');
    if (!cause) throw new Error('Visiting cause is required.');

    const totalAppointments = Math.max(1, parseInt(payload.totalAppointments, 10) || 1);
    const completedAppointments = Math.min(
      totalAppointments,
      Math.max(0, parseInt(payload.completedAppointments, 10) || 0)
    );
    const totalBill = Math.max(0, Number(payload.totalBill) || 0);
    const amountPaid = Math.max(0, Number(payload.amountPaid) || 0);
    const nextAppointment = payload.nextAppointment ? String(payload.nextAppointment).trim() : '';
    const notes = String(payload.notes || '').trim();
    const nowIso = new Date().toISOString();

    const appointmentsLog = [];
    for (let i = 0; i < completedAppointments; i++) {
      appointmentsLog.push({
        id: generateId('apt'),
        date: nowIso,
        note: i === 0 ? `Initial visit — ${cause}` : `Completed visit #${i + 1}`,
        status: 'completed'
      });
    }

    const paymentsLog = [];
    if (amountPaid > 0) {
      paymentsLog.push({
        id: generateId('pay'),
        date: nowIso,
        amount: amountPaid,
        method: String(payload.paymentMethod || 'UPI'),
        note: 'Initial payment on registration'
      });
    }

    const patient = {
      id: generateId('pat'),
      name,
      phone,
      address,
      cause,
      totalAppointments,
      completedAppointments,
      nextAppointment,
      totalBill,
      amountPaid,
      notes,
      createdAt: nowIso,
      appointmentsLog,
      paymentsLog
    };

    const raw = this.readRaw();
    raw.patients = raw.patients || [];
    raw.patients.unshift(patient);
    this.writeRaw(raw);

    return enrichPatient(patient);
  }

  updatePatient(id, updates) {
    const raw = this.readRaw();
    const idx = (raw.patients || []).findIndex((p) => p.id === id);
    if (idx === -1) return null;

    const current = raw.patients[idx];
    const next = { ...current };

    if (updates.name !== undefined) {
      const val = String(updates.name).trim();
      if (!val) throw new Error('Patient name cannot be empty.');
      next.name = val;
    }
    if (updates.phone !== undefined) next.phone = String(updates.phone).trim();
    if (updates.address !== undefined) next.address = String(updates.address).trim();
    if (updates.cause !== undefined) next.cause = String(updates.cause).trim();
    if (updates.notes !== undefined) next.notes = String(updates.notes).trim();
    if (updates.nextAppointment !== undefined) {
      next.nextAppointment = String(updates.nextAppointment || '').trim();
    }
    if (updates.totalAppointments !== undefined) {
      next.totalAppointments = Math.max(1, parseInt(updates.totalAppointments, 10) || 1);
    }
    if (updates.completedAppointments !== undefined) {
      next.completedAppointments = Math.min(
        next.totalAppointments,
        Math.max(0, parseInt(updates.completedAppointments, 10) || 0)
      );
    }
    if (updates.totalBill !== undefined) {
      next.totalBill = Math.max(0, Number(updates.totalBill) || 0);
    }
    if (updates.amountPaid !== undefined) {
      next.amountPaid = Math.max(0, Number(updates.amountPaid) || 0);
    }

    raw.patients[idx] = next;
    this.writeRaw(raw);
    return enrichPatient(next);
  }

  deletePatient(id) {
    const raw = this.readRaw();
    const before = (raw.patients || []).length;
    raw.patients = (raw.patients || []).filter((p) => p.id !== id);
    if (raw.patients.length === before) return false;
    this.writeRaw(raw);
    return true;
  }

  completeAppointment(id, payload = {}) {
    const raw = this.readRaw();
    const idx = (raw.patients || []).findIndex((p) => p.id === id);
    if (idx === -1) return null;

    const patient = raw.patients[idx];
    if (patient.completedAppointments >= patient.totalAppointments) {
      if (payload.extendPlan) {
        patient.totalAppointments += 1;
      } else {
        throw new Error('All planned appointments are already completed. Increase total appointments to log another visit.');
      }
    }

    const visitDate = payload.date ? new Date(payload.date).toISOString() : new Date().toISOString();
    const note = String(payload.note || `Sitting #${patient.completedAppointments + 1} completed`).trim();

    patient.completedAppointments += 1;
    patient.appointmentsLog = patient.appointmentsLog || [];
    patient.appointmentsLog.unshift({
      id: generateId('apt'),
      date: visitDate,
      note,
      status: 'completed'
    });

    if (payload.nextAppointment !== undefined) {
      patient.nextAppointment = String(payload.nextAppointment || '').trim();
    } else if (patient.completedAppointments >= patient.totalAppointments) {
      patient.nextAppointment = '';
    }

    const paymentAmount = Math.max(0, Number(payload.paymentAmount) || 0);
    if (paymentAmount > 0) {
      patient.amountPaid = (Number(patient.amountPaid) || 0) + paymentAmount;
      patient.paymentsLog = patient.paymentsLog || [];
      patient.paymentsLog.unshift({
        id: generateId('pay'),
        date: visitDate,
        amount: paymentAmount,
        method: String(payload.paymentMethod || 'UPI'),
        note: payload.paymentNote || `Collected during visit #${patient.completedAppointments}`
      });
    }

    raw.patients[idx] = patient;
    this.writeRaw(raw);
    return enrichPatient(patient);
  }

  recordPayment(id, payload = {}) {
    const raw = this.readRaw();
    const idx = (raw.patients || []).findIndex((p) => p.id === id);
    if (idx === -1) return null;

    const amount = Number(payload.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Payment amount must be greater than zero.');
    }

    const patient = raw.patients[idx];
    patient.amountPaid = (Number(patient.amountPaid) || 0) + amount;
    patient.paymentsLog = patient.paymentsLog || [];
    patient.paymentsLog.unshift({
      id: generateId('pay'),
      date: new Date().toISOString(),
      amount,
      method: String(payload.method || 'UPI'),
      note: String(payload.note || 'Payment received').trim()
    });

    raw.patients[idx] = patient;
    this.writeRaw(raw);
    return enrichPatient(patient);
  }

  addBillCharge(id, payload = {}) {
    const raw = this.readRaw();
    const idx = (raw.patients || []).findIndex((p) => p.id === id);
    if (idx === -1) return null;

    const amount = Number(payload.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Charge amount must be greater than zero.');
    }

    const patient = raw.patients[idx];
    patient.totalBill = (Number(patient.totalBill) || 0) + amount;
    if (payload.note) {
      const noteLine = `[+${amount}] ${String(payload.note).trim()}`;
      patient.notes = patient.notes ? `${patient.notes}\n${noteLine}` : noteLine;
    }

    raw.patients[idx] = patient;
    this.writeRaw(raw);
    return enrichPatient(patient);
  }

  getDashboard(now = new Date()) {
    const raw = this.readRaw();
    const patients = (raw.patients || []).map(enrichPatient);
    const settings = this.getSettings();

    const weekStart = getStartOfWeek(now);
    const weekEnd = getEndOfWeek(weekStart);

    const isInThisWeek = (dateValue) => {
      if (!dateValue) return false;
      const d = new Date(dateValue);
      if (Number.isNaN(d.getTime())) return false;
      return d >= weekStart && d <= weekEnd;
    };

    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const weeklySeries = dayLabels.map((label, index) => {
      const dayDate = new Date(weekStart);
      dayDate.setDate(weekStart.getDate() + index);
      return {
        label,
        date: dayDate.toISOString().slice(0, 10),
        completedVisits: 0,
        scheduledVisits: 0,
        newPatients: 0
      };
    });

    const weeklyPatientIds = new Set();
    let visitsCompletedThisWeek = 0;

    for (const p of patients) {
      let activeThisWeek = false;

      if (isInThisWeek(p.createdAt)) {
        activeThisWeek = true;
        const createdKey = new Date(p.createdAt).toISOString().slice(0, 10);
        const slot = weeklySeries.find((s) => s.date === createdKey);
        if (slot) slot.newPatients += 1;
      }

      for (const apt of p.appointmentsLog || []) {
        if (isInThisWeek(apt.date)) {
          activeThisWeek = true;
          visitsCompletedThisWeek += 1;
          const aptKey = new Date(apt.date).toISOString().slice(0, 10);
          const slot = weeklySeries.find((s) => s.date === aptKey);
          if (slot) slot.completedVisits += 1;
        }
      }

      if (p.nextAppointment && isInThisWeek(p.nextAppointment) && p.appointmentsLeft > 0) {
        activeThisWeek = true;
        const nextKey = new Date(p.nextAppointment).toISOString().slice(0, 10);
        const slot = weeklySeries.find((s) => s.date === nextKey);
        if (slot) slot.scheduledVisits += 1;
      }

      if (activeThisWeek) {
        weeklyPatientIds.add(p.id);
      }
    }

    const totalPatients = patients.length;
    const activePatients = patients.filter((p) => p.appointmentsLeft > 0).length;
    const completedPatients = patients.filter((p) => p.appointmentsLeft === 0).length;

    const totalAppointments = patients.reduce((sum, p) => sum + p.totalAppointments, 0);
    const completedAppointments = patients.reduce((sum, p) => sum + p.completedAppointments, 0);
    const appointmentsLeft = patients.reduce((sum, p) => sum + p.appointmentsLeft, 0);

    const totalBilled = patients.reduce((sum, p) => sum + p.totalBill, 0);
    const totalPaid = patients.reduce((sum, p) => sum + p.amountPaid, 0);
    const totalPending = patients.reduce((sum, p) => sum + p.amountPending, 0);

    const appointmentCompletionRate =
      totalAppointments > 0 ? Math.round((completedAppointments / totalAppointments) * 100) : 0;
    const collectionRate =
      totalBilled > 0 ? Math.min(100, Math.round((totalPaid / totalBilled) * 100)) : 100;
    const weeklyTarget = settings.weeklyTargetAppointments;
    const weeklyProgressRate =
      weeklyTarget > 0 ? Math.min(100, Math.round((visitsCompletedThisWeek / weeklyTarget) * 100)) : 0;

    // Cause breakdown
    const causeMap = new Map();
    for (const p of patients) {
      const entry = causeMap.get(p.cause) || { cause: p.cause, patients: 0, billed: 0, pending: 0 };
      entry.patients += 1;
      entry.billed += p.totalBill;
      entry.pending += p.amountPending;
      causeMap.set(p.cause, entry);
    }

    const upcomingAppointments = patients
      .filter((p) => p.appointmentsLeft > 0 && p.nextAppointment)
      .sort((a, b) => new Date(a.nextAppointment) - new Date(b.nextAppointment))
      .slice(0, 8);

    const pendingBalances = patients
      .filter((p) => p.amountPending > 0)
      .sort((a, b) => b.amountPending - a.amountPending)
      .slice(0, 8);

    return {
      settings,
      weekRange: {
        start: weekStart.toISOString(),
        end: weekEnd.toISOString()
      },
      summary: {
        patientsThisWeek: weeklyPatientIds.size,
        visitsCompletedThisWeek,
        weeklyTarget,
        weeklyProgressRate,
        totalPatients,
        activePatients,
        completedPatients,
        totalAppointments,
        completedAppointments,
        appointmentsLeft,
        appointmentCompletionRate,
        totalBilled,
        totalPaid,
        totalPending,
        collectionRate
      },
      weeklySeries,
      causeBreakdown: Array.from(causeMap.values()).sort((a, b) => b.patients - a.patients),
      upcomingAppointments,
      pendingBalances,
      pendingBookingsCount: (raw.bookings || []).filter((b) => b.status === 'pending').length
    };
  }

  normalizePhoneDigits(phone) {
    return String(phone || '').replace(/\D/g, '').slice(-10);
  }

  getAvailableSlots(dateStr) {
    const raw = this.readRaw();
    const settings = this.getSettings();
    const targetDate = String(dateStr || new Date().toISOString().slice(0, 10)).slice(0, 10);

    const takenSlots = new Set();
    for (const b of raw.bookings || []) {
      if (b.status === 'verified' && b.assignedDate === targetDate && b.assignedSlot) {
        takenSlots.add(b.assignedSlot);
      }
    }
    for (const p of raw.patients || []) {
      if (p.nextAppointment && String(p.nextAppointment).startsWith(targetDate)) {
        const timePart = String(p.nextAppointment).slice(11, 16);
        if (timePart) takenSlots.add(timePart);
      }
    }

    return settings.slotOptions.map((slot) => ({
      time: slot,
      booked: takenSlots.has(slot)
    }));
  }

  listBookings(status = 'all') {
    const raw = this.readRaw();
    let list = [...(raw.bookings || [])];
    if (status && status !== 'all') {
      list = list.filter((b) => b.status === status);
    }
    const rank = { pending: 0, verified: 1, declined: 2 };
    list.sort((a, b) => {
      const rDiff = (rank[a.status] ?? 9) - (rank[b.status] ?? 9);
      if (rDiff !== 0) return rDiff;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    return list;
  }

  createBooking(payload = {}) {
    const name = String(payload.name || '').trim();
    const phone = String(payload.phone || '').trim();
    const address = String(payload.address || 'Provided at clinic').trim();
    const cause = String(payload.cause || '').trim();
    const preferredDate = String(payload.preferredDate || '').trim();
    const preferredSlot = String(payload.preferredSlot || '').trim();

    if (!name) throw new Error('Patient name is required.');
    if (!phone) throw new Error('Phone number is required.');
    if (!cause) throw new Error('Visiting cause is required.');
    if (!preferredDate) throw new Error('Preferred appointment date is required.');
    if (!preferredSlot) throw new Error('Preferred time slot is required.');

    const booking = {
      id: generateId('bkg'),
      name,
      phone,
      address,
      cause,
      preferredDate,
      preferredSlot,
      notes: String(payload.notes || '').trim(),
      source: String(payload.source || 'whatsapp'),
      status: 'pending',
      assignedDate: '',
      assignedSlot: '',
      assignedDateTime: '',
      patientId: '',
      createdAt: new Date().toISOString(),
      verifiedAt: ''
    };

    const raw = this.readRaw();
    raw.bookings = raw.bookings || [];
    raw.bookings.unshift(booking);
    this.writeRaw(raw);
    return booking;
  }

  verifyBooking(id, payload = {}) {
    const raw = this.readRaw();
    const idx = (raw.bookings || []).findIndex((b) => b.id === id);
    if (idx === -1) return null;

    const booking = raw.bookings[idx];
    const assignedDate = String(payload.assignedDate || booking.preferredDate || '').trim();
    const assignedSlot = String(payload.assignedSlot || booking.preferredSlot || '').trim();
    if (!assignedDate || !assignedSlot) {
      throw new Error('Clinic visit date and time slot are required to verify booking.');
    }

    const assignedDateTime = `${assignedDate}T${assignedSlot}`;
    const totalAppointments = Math.max(1, parseInt(payload.totalAppointments, 10) || 1);
    const totalBill = Math.max(0, Number(payload.totalBill) || 0);
    const doctorNote = String(payload.doctorNote || '').trim();

    raw.patients = raw.patients || [];
    const targetDigits = this.normalizePhoneDigits(booking.phone);
    let patient = targetDigits
      ? raw.patients.find((p) => this.normalizePhoneDigits(p.phone) === targetDigits)
      : null;

    if (patient) {
      patient.nextAppointment = assignedDateTime;
      if (doctorNote) {
        patient.notes = patient.notes ? `${patient.notes}\n${doctorNote}` : doctorNote;
      }
    } else {
      patient = {
        id: generateId('pat'),
        name: booking.name,
        phone: booking.phone,
        address: booking.address || 'Provided at clinic',
        cause: booking.cause,
        totalAppointments,
        completedAppointments: 0,
        nextAppointment: assignedDateTime,
        totalBill,
        amountPaid: 0,
        notes: doctorNote || booking.notes || `Booked via WhatsApp (${booking.preferredDate} ${booking.preferredSlot})`,
        createdAt: new Date().toISOString(),
        appointmentsLog: [],
        paymentsLog: []
      };
      raw.patients.unshift(patient);
    }

    booking.status = 'verified';
    booking.assignedDate = assignedDate;
    booking.assignedSlot = assignedSlot;
    booking.assignedDateTime = assignedDateTime;
    booking.patientId = patient.id;
    booking.verifiedAt = new Date().toISOString();
    if (doctorNote) booking.doctorNote = doctorNote;

    raw.bookings[idx] = booking;
    this.writeRaw(raw);

    const settings = this.getSettings();
    const cleanPatientPhone = String(booking.phone || '').replace(/\D/g, '');
    const waPhone = cleanPatientPhone.length === 10 ? `91${cleanPatientPhone}` : cleanPatientPhone;
    const confirmText = `Hello ${booking.name}, your dental appointment with ${settings.doctorName} (${settings.clinicName}) is CONFIRMED for ${assignedDate} at ${assignedSlot}. Cause: ${booking.cause}. Please arrive 10 mins early.`;
    const whatsappConfirmationLink = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(confirmText)}`
      : '';

    return {
      booking,
      patient: enrichPatient(patient),
      confirmText,
      whatsappConfirmationLink
    };
  }

  declineBooking(id, reason = '') {
    const raw = this.readRaw();
    const idx = (raw.bookings || []).findIndex((b) => b.id === id);
    if (idx === -1) return null;
    raw.bookings[idx].status = 'declined';
    raw.bookings[idx].declineReason = String(reason || '').trim();
    raw.bookings[idx].verifiedAt = new Date().toISOString();
    this.writeRaw(raw);
    return raw.bookings[idx];
  }

  handleWhatsAppIncoming({ fromPhone, fromName, message, baseUrl = '' } = {}) {
    const settings = this.getSettings();
    const cleanSender = String(fromPhone || '+91 90000 00000').trim();
    const senderName = String(fromName || 'Patient').trim();
    const msg = String(message || 'Hi').trim();
    const normalized = msg.toLowerCase();

    const origin = (settings.publicBookingUrl || baseUrl || '').replace(/\/+$/, '');
    const params = new URLSearchParams();
    if (cleanSender) params.set('phone', cleanSender);
    if (senderName && senderName !== 'Patient') params.set('name', senderName);
    const query = params.toString();
    const bookingLink = `${origin}/book${query ? `?${query}` : ''}`;

    const isTrigger = /\b(hi|hii|hello|hey|book|appointment|slot|dentist|visit)\b/.test(normalized) || normalized.length > 0;
    const replyText = isTrigger
      ? `Hello ${senderName}! Welcome to ${settings.clinicName} (${settings.doctorName}).\nTap the link below to select your preferred date & appointment slot:\n${bookingLink}\n\nDr. Jaha's clinic will verify & confirm your visit slot shortly.`
      : '';

    const logEntry = {
      id: generateId('wa'),
      fromPhone: cleanSender,
      fromName: senderName,
      incomingMessage: msg,
      replyText,
      bookingLink,
      createdAt: new Date().toISOString()
    };

    const raw = this.readRaw();
    raw.whatsappLogs = raw.whatsappLogs || [];
    raw.whatsappLogs.unshift(logEntry);
    raw.whatsappLogs = raw.whatsappLogs.slice(0, 50);
    this.writeRaw(raw);

    return {
      logEntry,
      replyText,
      bookingLink
    };
  }

  listWhatsAppLogs() {
    const raw = this.readRaw();
    return raw.whatsappLogs || [];
  }

  exportCsv() {
    const patients = this.listPatients();
    const escape = (val) => {
      const str = String(val ?? '');
      if (/[",\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    const headers = [
      'ID',
      'Name',
      'Phone',
      'Address',
      'Visiting Cause',
      'Total Appointments',
      'Completed Appointments',
      'Appointments Left',
      'Next Appointment',
      'Total Bill',
      'Amount Paid',
      'Amount Pending',
      'Treatment Status',
      'Payment Status'
    ];
    const rows = patients.map((p) =>
      [
        p.id,
        p.name,
        p.phone,
        p.address,
        p.cause,
        p.totalAppointments,
        p.completedAppointments,
        p.appointmentsLeft,
        p.nextAppointment || '',
        p.totalBill,
        p.amountPaid,
        p.amountPending,
        p.treatmentStatus,
        p.paymentStatus
      ]
        .map(escape)
        .join(',')
    );
    return [headers.join(','), ...rows].join('\n');
  }
}

module.exports = {
  ClinicStore,
  enrichPatient,
  createSeedData
};
