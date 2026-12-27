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

The existing Render production backend is configured to auto-deploy from this development branch. Therefore, schema migrations or Phase 2 backend changes must not be pushed to this branch until a separate staging backend is connected to the isolated Neon test branch, or production deployment is deliberately paused through Render settings. This avoids accidentally applying untested schema changes to the production database.

No changes to the production database or merge to `main` are authorized by this plan.
