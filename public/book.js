let selectedSlot = '';
let clinicSettings = {
  clinicName: 'DentCare Pro Clinic',
  doctorName: 'Dr. Jaha',
  doctorPhone: '+91 9307677652'
};

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.hidden = false;
  setTimeout(() => {
    el.hidden = true;
  }, 3200);
}

function formatSlotLabel(hhmm) {
  const [hStr, mStr] = hhmm.split(':');
  let h = parseInt(hStr, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  if (h > 12) h -= 12;
  if (h === 0) h = 12;
  return `${h}:${mStr} ${ampm}`;
}

async function loadSlots(dateStr) {
  const res = await fetch(`/api/slots?date=${encodeURIComponent(dateStr)}`);
  const data = await res.json();
  if (data.settings) {
    clinicSettings = data.settings;
    document.getElementById('clinicTitle').textContent = `${clinicSettings.clinicName} — ${clinicSettings.doctorName}`;
    document.getElementById('doctorContact').textContent = `Business WhatsApp: ${clinicSettings.doctorPhone}`;
    const digits = String(clinicSettings.doctorPhone || '').replace(/\D/g, '');
    document.getElementById('waChatLink').href = `https://wa.me/${digits}?text=Hi`;
  }

  const grid = document.getElementById('bkSlotGrid');
  selectedSlot = '';
  grid.innerHTML = '';

  for (const s of data.slots || []) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'slot-btn';
    btn.disabled = Boolean(s.booked);
    btn.dataset.slot = s.time;
    btn.textContent = s.booked ? `${formatSlotLabel(s.time)} (Booked)` : formatSlotLabel(s.time);
    btn.addEventListener('click', () => {
      document.querySelectorAll('.slot-btn').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedSlot = s.time;
    });
    grid.appendChild(btn);
  }
}

function initBookingPortal() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('phone')) document.getElementById('bkPhone').value = params.get('phone');
  if (params.get('name')) document.getElementById('bkName').value = params.get('name');

  const today = new Date();
  const minDate = today.toISOString().slice(0, 10);
  const dateInput = document.getElementById('bkDate');
  dateInput.min = minDate;
  dateInput.value = minDate;

  loadSlots(minDate);

  dateInput.addEventListener('change', () => {
    if (dateInput.value) loadSlots(dateInput.value);
  });

  document.getElementById('bkCauseChips').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    document.getElementById('bkCause').value = chip.dataset.cause;
    document.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
  });

  document.getElementById('patientBookingForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedSlot) {
      showToast('Please select an available time slot.');
      return;
    }

    const payload = {
      name: document.getElementById('bkName').value,
      phone: document.getElementById('bkPhone').value,
      address: document.getElementById('bkAddress').value,
      cause: document.getElementById('bkCause').value,
      preferredDate: document.getElementById('bkDate').value,
      preferredSlot: selectedSlot,
      notes: document.getElementById('bkNotes').value,
      source: 'whatsapp'
    };

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Booking failed');

      const b = data.booking;
      document.getElementById('patientBookingForm').hidden = true;
      document.getElementById('bookingSuccessCard').hidden = false;
      document.getElementById('bookingSuccessDetails').textContent =
        `Ref #${b.id} • ${b.name} requested ${b.preferredDate} at ${formatSlotLabel(b.preferredSlot)} for ${b.cause}. ${clinicSettings.doctorName} will verify & confirm your clinic visit slot shortly.`;

      const docDigits = String(clinicSettings.doctorPhone || '').replace(/\D/g, '');
      const waText = `Hi ${clinicSettings.doctorName}, I just submitted a booking request (Ref: ${b.id}) for ${b.preferredDate} at ${formatSlotLabel(b.preferredSlot)} (${b.cause}). Name: ${b.name}.`;
      document.getElementById('confirmViaWaBtn').href = `https://wa.me/${docDigits}?text=${encodeURIComponent(waText)}`;
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('bookAnotherBtn').addEventListener('click', () => {
    document.getElementById('bookingSuccessCard').hidden = true;
    document.getElementById('patientBookingForm').hidden = false;
    loadSlots(document.getElementById('bkDate').value);
  });
}

initBookingPortal();
