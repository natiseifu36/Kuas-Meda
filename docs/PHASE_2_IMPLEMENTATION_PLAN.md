# Kuas-Meda Phase 2 Implementation Plan

Branch: `kuas-meda/completion-audit`

## Phase 1 handoff status

The latest Phase 1 code has passing GitHub Actions CI and Phase 1 validation workflows, and the latest backend commit is live on Render.

Phase 1 is **not yet signed off as fully end-to-end tested**. Remaining evidence:
- Complete a real customer browser flow from slot selection through email OTP and confirmed booking.
- Verify two separate customers can share an opponent-seeking slot, each pays 50%, and a third customer is rejected.
- Verify the deployed Netlify frontend is serving the latest frontend build.
- Complete the dependency vulnerability review and resolve or document accepted risks.

The production database must not be used for synthetic booking fixtures. Use the isolated Neon test branch for test data.

## Confirmed owner registration and field facilities (2026-12-28)

- Step 1 collects owner personal and contact information only; do not request the owner's residential/home address.
- Step 2 collects the location/address of each football field. Use the field location, not the owner's home address, as the geographic reference for assigning the nearest available inspection agent.
- Each field registration records whether a shower is available and whether a locker room is available. Both are explicit Yes/No facility attributes and must be checked by the agent during physical inspection.
- The agent inspection report records verified shower and locker-room availability alongside floodlights, capacity, field size, and working hours. Any mismatch must be recorded and resolved before a field can pass inspection.

## Confirmed Phase 2 scope

1. Owner onboarding through self-registration or an authorized Kuas-Meda agent.
2. Registration of one or more fields with the field's submitted specifications.
3. A physical inspection by an agent for **each submitted field**, comparing real conditions against the submitted details. Floodlights and facility specifications are important verification points.
4. Record inspection outcome, discrepancies, agent identity, inspection time, and supporting notes/evidence.
5. After the required field inspections are verified, the owner must sign/accept the formal Kuas-Meda agreement.
6. Admin performs final approval only after the inspection and signed-agreement requirements are satisfied.
7. Keep pending owners and unapproved fields unavailable for public customer bookings.
8. Preserve an auditable history of registration, inspections, agreement acceptance, approval, and rejection.

## Current implementation gaps found during repository review

- Owner self-registration exists and can submit multiple fields.
- The admin owner queue exists and blocks final approval until inspection and agreement timestamps are recorded.
- Inspection and agreement are currently recorded manually by an admin; agents currently have issue-management routes, but no field-inspection workflow.
- The current owner registration creates field records before the physical inspection workflow is complete.
- Field records currently lack explicit floodlight and capacity fields.
- There is no owner-side agreement signing flow or agreement document/version record; the current admin action only records a timestamp.
- Pending owners cannot log in, so the agreement process needs a secure pre-approval signing method or a properly scoped pending-owner onboarding flow.

## Implementation progress — 2026-12-27

Phase 2.1 implementation is underway on `kuas-meda/completion-audit`.

Completed in the development branch:
- Added submitted field capacity and floodlight status to owner registration and admin field forms.
- Added field onboarding states, agent assignment, and immutable field inspection attempt records.
- Added an admin agent-management page and endpoints to create/list agents, then assign agents to individual fields.
- Added agent endpoints and a dashboard page to view assigned inspections and submit verified facility details.
- Added admin owner/field views for assignment and inspection status, including final approval of newly inspected fields belonging to already-approved owners.
- Final owner approval now requires the latest inspection for every registered field to have passed; existing approved fields are grandfathered as approved by the migration.
- Public field discovery and slot availability now hide fields until the field onboarding status is approved.
- Editing material facility details reopens inspection and hides the field from public booking until it is reapproved. Agent reports are immutable attempts, and an agent cannot overwrite a completed passing inspection without a new assignment cycle.
- Manual admin recording of an owner's agreement signature is disabled; it must be captured through a real owner signing workflow.

Database validation:
- The additive migration was applied to the isolated Neon test branch `br-late-rain-ahv7li82`.
- Verified the new Field columns and FieldInspection table on that test branch.
- Production Neon branch was not modified.
- GitHub CI and Phase 1 validation completed successfully on commit `987b64612aa3d7713570871651d24f21fb58a39e`: backend typecheck/build, frontend lint/production build, Prisma schema validation, and automated tests passed.

Still outstanding:
- Owner-side agreement signing, which depends on the approved legal agreement text/document.
- Browser-to-API end-to-end testing of agent assignment, inspection submission, and owner approval.
- Full reinspection and final approval UI for every post-approval field-change scenario.

## Implementation sequence

### 2.1 Data and workflow foundation
- Add field-level inspection records and verified-vs-submitted facility attributes.
- Add clear field onboarding states: submitted, inspection pending, changes required, inspected, approved/rejected.
- Ensure every field for an owner has a successful inspection before owner approval can proceed.
- Keep existing records backward-compatible and add a migration only after a staging backend/database is ready.

### 2.2 Agent inspection
- Add an agent inspection queue and field detail view.
- Allow an authorized agent to record inspection results, actual verified details, discrepancy notes, and evidence.
- Enforce agent-only access and prevent agents from approving owners.
- Ensure inspection updates are auditable and cannot be silently overwritten.

### 2.3 Owner agreement
- Provide the owner with the actual active agreement after all required inspections pass.
- Record the agreement version, signer identity, acceptance timestamp, and immutable acceptance evidence.
- Do not treat an admin timestamp alone as proof that the owner signed.

### 2.4 Admin final approval
- Show each submitted field's inspection status and agreement status in the admin owner queue.
- Enforce all prerequisites on the backend, not only in the UI.
- Notify the owner after approval/rejection and handle failed credential-delivery notifications safely.

### 2.5 Verification
- Test self-registration and agent-assisted registration.
- Test owners with multiple fields where one field passes and another fails inspection.
- Test agent/admin/owner role boundaries and cross-owner data access.
- Test agreement acceptance, agreement version changes, final approval, rejection, and notification failures.
- Verify pending/unapproved fields cannot be publicly booked.

## Deployment safety

Render production Auto-Deploy was manually switched OFF by the user and verified through the Render service configuration on 2026-12-27. Keep it OFF while Phase 2 backend/schema changes are being developed. Before re-enabling deployment, connect a staging backend to the isolated Neon test branch and complete end-to-end validation. The Phase 2 migration has only been applied to the isolated test branch; production Neon remains unchanged.

No changes to the production database or merge to `main` are authorized by this plan.
