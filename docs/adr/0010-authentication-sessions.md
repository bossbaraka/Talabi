# ADR 0010 — Provider-neutral phone verification and secure sessions

- **Status:** Proposed (Phase 1; pending approval)
- **Date:** 2026-12-19
- **Context:** No authentication is implemented. The product is Arabic-first in Palestine, but SMS coverage, deliverability, cost and account recovery are unverified. Web and native clients have different credential-storage constraints.
- **Problem:** Specify secure identity/session behavior without inventing a provider or making an unreliable channel a launch dependency.
- **Options considered:** (1) SMS OTP through an assumed vendor; (2) password/email identity; (3) provider-neutral challenge port with a verified launch channel and recovery fallback; (4) invite-only manually verified pilot.
- **Decision:** Keep verification provider-neutral. Prefer verified phone-number identity only after the business confirms provider feasibility and recovery; otherwise choose an explicitly approved alternative or invite-only pilot. Challenges are short-lived, single-use, attempt-limited and stored as protected verifiers; responses avoid account enumeration. Web uses secure HttpOnly SameSite cookies with CSRF controls; native credentials use OS secure storage; rotate/revoke sessions and audit sensitive operations.
- **Reason:** Phone reachability is a market requirement but not yet a verified capability; session protections must be designed before data features.
- **Trade-offs:** Provider neutrality and fallback add operational complexity. Invite-only onboarding slows growth. Cookie/native session handling requires distinct client threat controls.
- **Consequences:** No OTP vendor, password policy, account recovery path or registration UX is activated by this ADR. Rate limits, abuse monitoring, challenge deliverability, recovery and session revocation are acceptance criteria before real-user auth.
- **Migration implications:** No existing accounts/sessions exist. Identity model must preserve stable opaque account IDs and support later authenticator/session rotation without coupling business data to phone-number changes.
