# DentCare Pro — Dental Clinic Patient, Appointment & Billing Automation
live demo:- https://frabjous-conkies-82de43-1.onrender.com
A zero-dependency local web application built for a dental doctor to manage patients, appointments, bills, pending balances, and weekly clinic progress.

## Pages Included
1. **Page 1 — Overall Dashboard (`#dashboard`)**:
   - **Patients This Week** & weekly visit activity chart (Mon–Sun)
   - **Doctor Progress** metrics (treatment completion %, weekly visit target %, bill collection %, closed cases)
   - **Upcoming Appointments** queue with 1-click "✓ Done" completion
   - **Pending Bills** queue & breakdown by **Visiting Cause**
2. **Page 2 — All Patient Records (`#patients`)**:
   - Search by patient name, phone, address, or visiting cause
   - Filter by *All Patients*, *Appointments Left*, *Amount Pending*, or *Completed*
   - Click any patient row to pop up **Page 3**
3. **Page 3 — Patient Detail Pop-up (`#patient/<id>`)**:
   - Displays **Patient Name**, **Address**, **Phone Number**, **Visiting Cause**, **Total Appointments**, **Appointments Left**, **Amount Paid**, and **Amount Pending**
   - 1-click **Mark Visit Completed** (auto-decrements appointments left, optionally logs fee & next visit date)
   - **Record Payment**, **Add Extra Bill Charge**, **Edit Details**, **Delete Patient**, and **Copy Patient Reminder** (WhatsApp/SMS ready)
4. **Page 4 — Add New Patient (`#add-patient`)**:
   - Quick-select dental cause chips + custom cause input
   - Live auto-calculation preview of **Appointments Left** and **Amount Pending** before saving

## Run Locally
```powershell
cd C:\Users\ACER\programming\dental-clinic-manager
npm start
```
Then open `http://127.0.0.1:3456` in your browser (or double-click `start-clinic.bat`).
Data is automatically persisted to `data/clinic.json`.

## Run Tests
```powershell
npm test
```
