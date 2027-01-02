# Kuas-Meda Employee Management — Implementation Plan

Status: **Partially implemented on the development branch**. Employee accounts and customer QR check-in are implemented in code; GPS attendance, walk-in bookings, and activity reporting remain planned.

Target branch: `kuas-meda/completion-audit`

Do not merge this work into `main` or deploy production without explicit approval.

## 1. Goal

Add employee operations to the existing Kuas-Meda website. Employees use a responsive, mobile-friendly web portal; a separate mobile app is not required for the first version.

The owner needs to manage employees and review what each employee did during the day.

## 2. Roles and access

- **Admin:** existing platform administration.
- **Owner:** manages only their own employees, fields, attendance and activity reports.
- **Employee:** individual login assigned to one owner and one or more of that owner's fields.
- Existing customer booking experience remains separate.

Initial employee roles:
- **Field Manager:** broader field operations, subject to owner-configured permissions.
- **Field Attendant:** attendance, customer QR check-in and walk-in booking.

Security requirements:
- Enforce owner/field ownership in every backend endpoint; hiding frontend controls is not sufficient.
- Employees must never access another owner's records, owner financial settings, or administrative functions.
- Limit each owner to **two active employees** initially.
- Owner can create, view, deactivate/reactivate and reset employee credentials.
- Use secure temporary-password handling and require password change at first login.
- Deactivation must immediately prevent further employee access without deleting historical activity.

## 3. Attendance with location validation

Employees can explicitly clock in and clock out from their phone browser.

At each clock action:
- Request browser GPS permission only for that action; do not continuously track employees.
- Send coordinates, GPS accuracy and capture timestamp to the backend.
- Validate on the backend against the assigned field's registered coordinates.
- Initial allowed radius: **100 metres**; require GPS accuracy of **100 metres or better**.
- Reject missing coordinates, poor accuracy, out-of-radius readings, duplicate clock-ins and clock-outs without an open shift.
- Store employee, field, event type, UTC timestamp, coordinates and accuracy.
- Display understandable errors for denied permission, unavailable GPS, poor accuracy or being outside the permitted area.

If a field has no verified latitude/longitude, location attendance must remain unavailable until its coordinates are supplied and verified. GPS is a location signal, not tamper-proof proof of presence; communicate that limitation.

## 4. Customer QR check-in

Employee portal includes a camera-based QR scanner.

The existing booking QR payload is understood to be:

`KUAS-MEDA|BOOKING|<bookingId>`

The existing generator was inspected. It encodes `KUAS-MEDA|BOOKING|<bookingId>`; confirmed bookings create a `CONFIRMED` payment. The backend now:
- Parse the QR payload but never trust it as proof by itself.
- Fetch and validate the booking from the database.
- Confirm it belongs to a field assigned to that employee.
- Confirm the booking is in an eligible confirmed/paid state and within the approved check-in time window.
- Reject invalid, cancelled, expired or already checked-in bookings.
- Record check-in timestamp and employee ID in `BookingCheckIn`.
- Change booking status from `confirmed` to `in_progress` only after a successful scan.
- Return only the minimum useful booking summary to the employee.
- Serialize scans with a booking-row lock and unique booking check-in record to reject duplicates.
- Check-in is accepted from 60 minutes before the first selected slot through the end of the final selected slot.

## 5. Walk-in bookings and payment

Employees can book a currently available slot for a customer who is physically at the field.

The employee must be able to choose **both payment options**:

### Option A — Online payment
- Continue through the existing customer OTP/payment verification process.
- Do not bypass verification or mark the booking paid just because an employee created it.
- Preserve the existing confirmation and receipt behavior.

### Option B — Cash payment
- Employee explicitly records that cash was received.
- Record amount, currency, timestamp, employee, field and related booking.
- Cash must be distinguishable from online payments in owner reports.
- Do not silently mark a booking as cash-paid before the employee confirms receipt.
- Preserve an auditable record of who recorded the cash transaction.

For both options:
- Capture customer name and phone; collect email where required by the existing booking/confirmation flow.
- Only allow available slots for the employee's assigned field(s).
- Validate slot availability and create reservations transactionally to prevent double booking.
- Respect current field pricing, taxes/charges, slot duration, consecutive-slot rules, booking terms and opponent-booking rules.
- Reuse existing booking/payment services where safe rather than creating a parallel booking system.
- Do not let the employee bypass existing booking protections.

## 6. Owner activity and reports

Owner dashboard should include:
- Employee list and account status.
- Daily attendance: clock-in/out, total hours and incomplete/open shifts.
- QR check-ins with booking reference, field, time and employee.
- Walk-in bookings with customer, field, slot, payment method and employee.
- Cash received totals, separately identified and attributable to each employee.
- Activity filter by date and employee.

Record an audit event for important actions, including attendance, check-ins, walk-in booking creation and cash receipt. Store timestamps in UTC and display them in the appropriate local time.

A basic daily task/report feature may be added after the core attendance, check-in and walk-in workflows are secure and working.

## 7. Suggested implementation sequence

1. Inspect the current schema, authentication/authorization middleware, booking lifecycle, QR generation, payment/OTP flow, frontend routing and test setup.
2. Design Prisma relations and migration for employee ownership/field assignment, attendance shifts/events, booking check-ins, employee attribution, cash records and activity log.
3. Implemented on development branch: backend employee ownership/field authorization, employee account create/list/activate/deactivate, login, scanner page, and QR check-in with booking/payment verification.
4. Implemented on development branch: persisted check-in audit, confirmed-to-in_progress transition, and owner calendar status display.
5. Remaining: GPS attendance and validation.
6. Remaining: walk-in booking with online and cash payment paths.
7. Remaining: owner activity reports and employee credential reset.
8. Add targeted automated tests and perform manual camera/booking end-to-end checks after applying the migration to a non-production database.
9. Run Prisma generation, migration validation, typecheck, build and tests. Prepare a preview for manual testing.

## 8. Database and deployment safety

- Create and review Prisma migration files.
- Do **not** apply migrations to the production database automatically.
- Document exact migration and deployment steps.
- Do not deploy production or merge to `main` without explicit approval.
- Keep changes on `kuas-meda/completion-audit`.

## 9. Acceptance checklist

- [x] Owner can create and manage up to two active employee accounts (create, list, deactivate/reactivate; server-side owner and field checks).
- [x] Employee login is role-restricted, inactive/unassigned accounts are rejected, and first-login password change is required.
- [x] Employee cannot check in bookings outside their owner's assigned fields.
- [x] Customer QR check-in validates the QR payload, confirmed booking, confirmed payment, assigned field, and one-time check-in.
- [x] Successful scan records employee, field and timestamp, then changes booking status from `confirmed` to `in_progress`.
- [x] Owner slot calendar displays `IN PROGRESS` only after successful QR check-in.
- [ ] Employee camera scanning tested on real target devices/browsers.
- [ ] Migration applied to a non-production database and full end-to-end check-in exercised with a real booking.
- [ ] Employee credential reset.
- [ ] Clock-in/out succeeds only with a valid location fix within the configured radius.
- [ ] Duplicate or invalid attendance events are rejected.
- [ ] Employee can create a walk-in booking for an available slot without race-condition double booking.
- [ ] Online walk-in bookings use the existing verification flow.
- [ ] Cash walk-in bookings require explicit cash-received confirmation and are attributed to the employee.
- [ ] Owner can review daily attendance, activity, check-ins, walk-in bookings and cash totals.
- [x] GitHub CI passes Prisma validation, backend typecheck/tests, frontend lint/build including the transactional two-active-employee limit safeguard (run on the latest implementation commit).

## 10. Items to verify during implementation

These are codebase inspection tasks, not requests for the owner to decide now:
- Exact current booking status/payment state rules and valid QR check-in window.
- Whether the existing booking service can support employee-originated bookings without duplicating OTP/payment logic.
- How employee roles and per-field permissions best fit the existing user model.
- Whether all existing fields have verified GPS coordinates.
- Exact currency and cash reconciliation fields already present in the payment schema.
- Existing browser-camera/scanner dependencies and supported device behavior.


## 11. Current implementation notes (2027-01-02)

- New migration: `20270102080000_employee_qr_checkin`.
- The migration has been committed but **has not been applied to any database**.
- Employee QR scanner route: `/employee/check-in`.
- Owner employee management route: `/:fieldSlug/dashboard/employees`.
- Backend endpoints are under `/api/owner/employees` and `/api/employee/check-in`.
- The employee QR scan is an authenticated action; the email QR alone cannot change a booking.
- A successful scan updates the booking to `in_progress`; before the scan the booking remains `confirmed`.
- Camera QR scanning uses the browser BarcodeDetector API where supported; a manual QR-text fallback is provided where the camera decoder is unavailable.
- The code is still development-only. The backend route and schema change are not live until the migration is applied and the backend is deployed.
