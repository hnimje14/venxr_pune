# Venxr People — User Acceptance Test (UAT) Plan

| Document control | Details |
|---|---|
| Product | Venxr People — installable HR PWA |
| Repository | `hnimje14/venxr_pune` |
| Document version | 1.1 — 11 Dec 2026 (1.0 prepared the same day; 1.1 aligns it with decision-log #40–#41 from the first UAT session) |
| UAT owner / coordinator | Nahush Kale — Product Manager (as recorded in the repository) |
| Engineering contact | Harshal Nimje — Product Engineer (as recorded in the repository) |
| Mentor | Rakshit (repository contact; formal sign-off authority not established) |
| UAT status | **Session 1 held Fri 11 Dec with 3 testers; their feedback is logged in §9.2 and summarised in §9.3. Mentor review done the same day (PRD §2). Scenario-by-scenario Pass/Fail and business sign-off are still to be recorded** |
| Release/build under test | To be recorded from the exact deployed commit and `/api/health` before execution |
| Test environment | Vercel Preview + Supabase staging (recommended UAT environment) |
| Planned execution window | To be agreed with Venxr business testers |

**Related project documents:** [PRD](PRD.md) (v1.1) · [Acceptance criteria](acceptance-criteria.md) · [Demo test plan](demo-test-plan.md) · [User flows](user-flows.md) · [Launch plan](launch-plan.md) · [Engineering testing](../docs/TESTING.md) · [Implementation map](../docs/IMPLEMENTATION_MAP.md) · [How to start](how-to-start.md) · [Evaluation scorecard traceability](#14-traceability-to-the-venxr-evaluation-scorecard) (§14)

> **Important:** This is a UAT plan and execution record template, not evidence that UAT has passed. All result fields are intentionally blank until a business tester performs the test on the stated build and records the actual outcome.

---

## 1. What UAT is and why Venxr People needs it

User Acceptance Testing (UAT) is the business user's validation that the product supports the real work they need to do, according to agreed requirements and business rules. It answers: **“Can our employees, managers and HR complete their real work correctly and confidently using this release?”**

UAT is used to:

1. **Validate business workflows end to end.** For example, an employee requests leave, the correct manager receives it, the manager approves it, the employee is notified and the balance changes correctly.
2. **Confirm the product meets the agreed requirements.** Each scenario is linked to the product's acceptance criteria, rather than relying on a general impression that the screens look finished.
3. **Validate usability and operational fit.** Real employees and managers use the flows on their normal devices and identify confusing language, missing context, excessive steps or process gaps.
4. **Check role and data boundaries from a user's perspective.** People should be able to do their job without seeing another employee's private attendance, payslip, claim, notification or appraisal content.
5. **Find business-impacting defects before acceptance.** Issues are recorded, prioritised, fixed or explicitly accepted as known risks, then retested.
6. **Provide an evidence-based release decision.** The business owner can accept, reject or conditionally accept the release for a recorded build and environment.

UAT is **not** a replacement for developer testing. Unit tests, database/RLS tests, CI, build checks and technical smoke tests are engineering/QA gates. UAT should be performed manually by representative business users after those gates pass, using realistic workflows and test data in an integrated environment. Microsoft describes UAT as manual testing by business users in a dedicated/integrated environment for business sign-off; British Columbia's UAT guidance says test scripts should derive from detailed requirements and business process models, not simply repeat the developer test plan.

### 1.1 Difference between the repository's existing test artifacts

| Existing artifact | What it is for | How it relates to UAT |
|---|---|---|
| `docs/TESTING.md` | Engineering verification: unit tests, database/RLS checks, build/CI checks and phone smoke tests. | **Entry prerequisite**, not business acceptance by itself. |
| `docs/IMPLEMENTATION_MAP.md` | Technical slice order, migrations, test gates, deployment dependencies and rollback. | Confirms technical readiness and the build sequence. |
| `PM/acceptance-criteria.md` | Testable requirement statements, roles and test methods, mapped to AC IDs. | Primary source for expected behavior and traceability. |
| `PM/user-flows.md` | Screen inventory and step-by-step employee, manager, HR and super-admin workflows. | Source for realistic user journeys and navigation. |
| `PM/demo-test-plan.md` | Broad role-by-role demo/regression walkthrough using demo accounts, setup and cleanup. | Reuse its detailed steps and test personas; it is not an executed UAT report. |
| `PM/launch-plan.md` §3 | 19-line pre-launch dry run on Android and iPhone. | Operational readiness check; narrower than full business UAT. |
| `PM/launch-plan.md` §4–6 | Onboarding waves, support, adoption tracker and feedback questions. | Useful UAT logistics and user-feedback capture. |
| `PM/brief-checklist.md` and `PM/pm-checklist.md` | Product/brief coverage and PM task status. | Helpful coverage context; not actual test execution evidence. |

---

## 2. UAT objectives and acceptance questions

UAT must establish that:

- Employees can sign in, understand the app, record attendance, submit and track requests, and find their own information.
- Managers can see the correct team information, make the decisions assigned to them and understand approval handoffs.
- HR can maintain employee and policy data, handle attendance corrections, manage company-wide workflows and administer enabled modules.
- The application consistently enforces role permissions and privacy, including when a user tries to open a restricted URL directly.
- Attendance, leave and WFH calculations follow the confirmed company policy and the repository's documented business rules.
- The app works on supported Android and iPhone devices as an installed PWA, including GPS consent and the relevant push/PDF behavior.
- The actual users find the important tasks understandable without the PM or engineer taking over the device.

UAT should record both **functional acceptance** (the result is correct) and **user acceptance** (the process is understandable and suitable for the job). A tester who needs help should record the point at which they needed help; the facilitator must not silently complete the task for them.

---

## 3. Scope of this UAT cycle

### 3.1 In scope

The repository describes the following features as built. They should be tested if enabled in the release candidate:

| Priority | Product area | UAT coverage |
|---|---|---|
| P0 — release-critical | M0 Identity, roles, profiles and employee data | Google sign-in (including first sign-in without HR pre-registration), password change, account control, role access, employee directory/profile and employee import rules. |
| P0 — release-critical | M1 GPS attendance and regularisation | Office setup, consent, geofenced check-in, check-out, multiple sessions, location errors, no automatic check-out (decision-log #40), missed punch, employee regularisation and authorised HR correction. |
| P0 — release-critical | M2 Leave | Leave types and balances, full/half-day requests, approval/rejection, proration, earned leave, overlaps, holidays, notifications and request history. |
| P0 — release-critical | M3 WFH | WFH request, monthly limit, approval, remote check-in and company/team presence. |
| P1 — included when enabled | M6 Policy centre | Publish, read, version, withdraw and republish policies, including iPhone PDF behavior. |
| P1 — included when enabled | M7 Org chart | Search, hierarchy, profile navigation and reporting-line integrity. |
| Built after P0 — verify if enabled | M4 Badges | Badge setup, award, nomination, profile/feed and leaderboard. |
| Built after P0 — verify if enabled | M5 Expenses | Receipt submission, manager decision, HR payment, status history and export. |
| Built after P0 — verify if enabled | M8 Appraisal | Cycle setup, participants, rating labels, self-review, manager review, privacy and close. |
| Additional built workflow | 1:1 meetings | Propose, accept/decline, calendar visibility, cancellation, Teams meeting link (decision-log #41) and pair-only privacy. |
| Additional built workflow | Notifications / pop-ups | Recipient-only notification access, unread count, push subscription behavior and notification deep link. |
| Additional built workflow | Profile photo | Self-upload/change/remove and avatar display. |
| Additional built workflow | Salary and payslips | Conditional only: test only after HR confirms the module's purpose, correct salary data, visibility policy and the 25th–5th IST access window. |

**Release rule:** the test scope is tied to the features actually switched on in the release candidate. A module that is not enabled for the release should be recorded as **not in this cycle / feature disabled**, not silently treated as passed.

### 3.2 Out of scope / not accepted by this UAT

| Item | Treatment |
|---|---|
| M9 Goals / KPIs | Design only and not built. Do not test or sign off as delivered. Appraisal currently uses one overall rating. |
| Chats | Explicitly not being built; request questions stay in the request workflow. |
| Mock-GPS detection | Not reliably supported by the current PWA; do not represent it as a tested control. |
| Background location tracking and automatic check-out | Not supported. Auto check-out was built, then **removed after UAT feedback** (decision-log #40); location is read only on the Check in / Check out tap. |
| Recurring WFH schedules | Not in the current scope. |
| Leave carry-forward / encashment | Not in the current scope. |
| Multi-level approval for long leave | Not in the current scope; current routing is direct manager, skip-level when the direct manager is on leave, and HR fallback. |
| Salary/payslips as an HR/payroll system | Not part of the original assignment brief. The additional module needs explicit HR confirmation before business acceptance. |

---

## 4. UAT participants and responsibilities

UAT requires people who represent the work being tested, not only the product team. The repository names the PM, PE and mentor, but **does not name the business testers or the final business approver**. Fill those names before execution.

| Role | Minimum participant | Responsibilities | Current repository evidence / status |
|---|---|---|---|
| UAT coordinator | Nahush Kale — PM | Schedule sessions, brief testers, control test data, assign scenarios, maintain the results/defect log, facilitate triage and prepare the UAT summary. Do not mark tests passed on behalf of users. | Named in PRD, README and launch plan. |
| Engineering support | Harshal Nimje — PE | Confirm build/environment, keep staging stable, monitor logs, investigate defects, provide fixes and identify regression tests. Do not provide business acceptance. | Named in PRD, README and launch plan. |
| HR business tester | At least 1 HR Admin; preferably 1 HR Exec as well | Validate employee setup, leave/WFH policy, regularisation, expenses, policies, notifications and appraisal administration. | HR personas and two HR discovery interviews are documented; **actual UAT tester names are missing**. |
| Manager business tester | At least 1 first-line manager; preferably a skip-level manager too | Validate team presence, approval decisions, absence handoff, attendance exports, team leave and appraisal workflows. | Manager flows exist; **manager was not interviewed in the initial discovery session and UAT tester is not named**. |
| Employee business testers | At least 2 employees from different teams; one Android and one iPhone user where possible | Complete employee workflows independently and provide usability feedback. | Two employees were interviewed; **3 people tested the app on Fri 11 Dec** (session 1, §9.3). Record their names, roles, teams and devices in §9. |
| Super-admin / IT tester | One authorised super-admin | Validate office setup, roles, feature flags and privileged administration. | Synthetic super-admin account is listed in `PM/demo-test-plan.md`; real tester name is not recorded. |
| Business acceptance approver | Venxr HR/process owner or other authorised business owner — **name to be confirmed** | Accept, reject or conditionally accept the tested business process and known issues for the named build. | **Not identified in the repository.** Rakshit is listed as mentor, but the repo does not explicitly assign formal UAT sign-off to him. |
| Project sponsor / mentor | Rakshit — mentor | Review readiness, unresolved risks and launch decision if assigned by Venxr. | **Reviewed the PRD, flows and app on Fri 11 Dec**; suggestions and decisions are in PRD §2. Formal UAT sign-off authority still to confirm. |

### 4.1 Minimum tester coverage

Before sign-off, the UAT roster must include:

- One HR representative who can verify the actual HR policy and process.
- One manager who approves requests and uses team attendance.
- At least two employees, ideally from two different teams.
- One authorised super-admin to test company setup and privileged actions.
- A real Android and a real iPhone for the phone/PWA scenarios.

An HR Exec and skip-level manager should be included because the repository implements distinct authorization rules for them. If they are not available, their cases must be marked **Blocked / Deferred**, not passed by proxy.

---

## 5. Environment, build and test data

### 5.1 Environment

Use the **Vercel Preview URL backed by Supabase staging** for UAT. The implementation map states that Preview and Local use staging, while Production uses the production database. UAT must not create test attendance, test offices, test leave or appraisal cycles in the production database.

Record before starting:

| Field | Value to record |
|---|---|
| Preview URL | |
| `/api/health` response / deployed commit SHA | |
| Supabase project identifier (staging) | |
| Migration status | |
| Browser / OS and device model | |
| Test date/time and timezone | IST |
| Feature flags enabled for this UAT | |
| GPS test office name and radius | |
| Push notifications configured? | Yes / No / N/A |

**Phone requirements:** use the HTTPS preview URL. Install on Android via Chrome and on iPhone via Safari → Share → Add to Home Screen. Test the installed app, not only a desktop browser tab. Use location services with tester consent. Push-notification testing requires the staging push keys and app URL to be configured.

### 5.2 Test data

The repository's `PM/demo-test-plan.md` defines a synthetic organisation with Engineering and Product teams, three management levels, employee, manager, HR, HR Exec, founder and super-admin accounts. Reuse that documented demo cast where the staging database has been prepared. Passwords are generated privately with `npm run passwords -- --new`; do not put passwords in this document or commit them to Git.

Test data required:

- One employee with a direct manager and one employee in a second team.
- A first-line manager, skip-level manager and a manager who can be marked as on leave for routing tests.
- HR Admin, HR Exec, founder-marked account and super-admin.
- One employee joining after the 15th and one joining on/before the 15th for proration checks.
- Known leave types and quotas, a configured WFH monthly limit, regularisation cap and at least one company holiday.
- A test office geofence at a controlled test location; do not use a fake/fake-GPS bypass.
- One photo receipt and one PDF receipt within the 5 MB limit.
- At least one current and one historical policy version.
- An appraisal cycle with a known participant department and a known non-participant department.
- A date with an existing pending request and a date with an approved request for overlap/cancellation checks.

Use synthetic or anonymised employee data in staging. If business users need to verify imported records, HR should provide an approved, controlled sample. Production employee CSVs, personal location data, payslips and passwords must not be added to Git or attached to public defect reports.

### 5.3 Setup checklist

- [ ] UAT scope and release candidate approved by PM + business owner.
- [ ] `npm run check` passes on the commit under test.
- [ ] `npm run test:db` passes against staging.
- [ ] Vercel Preview points to the staging Supabase project.
- [ ] `/api/health` reports the expected commit and healthy database.
- [ ] Staging migrations are current.
- [ ] Test accounts exist for all roles, with correct reporting lines.
- [ ] Founder is marked and HR Exec role is assigned where required.
- [ ] Test office and location consent are configured in staging.
- [ ] Leave quotas, earned leave rule, WFH limit and regularisation cap are set to known test values.
- [ ] At least one holiday is configured.
- [ ] Required feature flags are enabled; intentionally disabled modules are recorded.
- [ ] Staging push notifications are configured if push is in scope.
- [ ] Android and iPhone devices are available and installed from the preview URL.
- [ ] Testers have received the `how-to-start.md` guide and a short orientation.
- [ ] Test cases are assigned to business testers.

---

## 6. Entry and exit criteria

### 6.1 Entry criteria — UAT may start only when

1. Product scope and business rules for the release are approved, including actual office locations/radii, leave quotas, holidays, WFH limit and regularisation cap.
2. Engineering verification is green: unit tests, database/RLS tests, typecheck, lint, production build and CI on the exact candidate commit.
3. All required migrations are applied to staging and the Preview build is connected to staging.
4. Test accounts, roles, reporting lines and test data are available and validated.
5. UAT test cases are reviewed and assigned to representative employees, a manager and HR.
6. No known open S1 defect prevents basic sign-in, secure role isolation or a P0 workflow from being tested.
7. Testers know the scope, how to record outcomes and how to report issues.

### 6.2 Exit criteria — UAT may be accepted only when

- [ ] Every P0 UAT scenario and the cross-module edge cases (UAT-026) have been executed by an appropriate business tester.
- [ ] All P0 scenarios pass, including attendance, leave, WFH, request routing and the role/privacy checks.
- [ ] Every enabled P1 or post-P0 module in the release has passed its assigned scenarios, or is disabled and explicitly excluded from this release.
- [ ] No open S1 or S2 defects remain. Any exception requires a documented risk acceptance by the named business approver and release owner; S1 security/data exposure issues are not eligible for waiver.
- [ ] All fixes have been retested on the candidate build, and relevant regression scenarios have been rerun.
- [ ] No employee can read another employee's restricted data; self-approval and unauthorised HR/manager actions are blocked.
- [ ] Android and iPhone core flows have been checked on installed PWAs.
- [ ] Real policy values and company data have been approved by HR before production use.
- [ ] UAT results, defects, retests, deferred issues and user feedback are recorded.
- [ ] The named business approver has signed the acceptance decision for the exact build and environment.

The assignment's adoption Definition of Done (at least 10 employees across two teams installed, GPS check-in, at least one leave/WFH approval, real office/reporting data and support guide) is a **separate launch/adoption gate** recorded in `PM/launch-plan.md`. UAT passing does not automatically prove that adoption target has been met.

---

## 7. UAT execution scenarios

**Execution instruction:** the business tester should perform the task using their own assigned role account. The PM observes and records the outcome. Use the detailed screen paths and setup steps in `PM/demo-test-plan.md` and `PM/user-flows.md`; these scenarios express the business goal and expected outcome.

**Result values:** `Not Run` · `Pass` · `Fail` · `Blocked` · `Not Applicable`.

### 7.1 P0 scenarios — required for release acceptance

| ID | Persona | Business scenario and steps | Expected business outcome | Acceptance criteria |
|---|---|---|---|---|
| UAT-001 | Employee, HR | Install the PWA from the supplied link; tap **Continue with Google** with a `@venxr.tech` account HR added, then with one HR hasn't added. HR opens the new person in the employee list and sets their manager. Try a personal Google account and a `@venxr.tech` account HR deactivated. Separately, sign in with an HR-issued temporary password, choose a permanent password, sign out and back in; try an unregistered email and a wrong password. | Both `@venxr.tech` accounts reach their own Home; the new one appears to HR as an Employee with no manager, and after HR sets the manager their requests route to that manager. Other domains and deactivated people are refused. Password users must set a permanent password and get clear errors; nobody can create an account with a typed email. | AC-M0-01, AC-M0-02, AC-M0-10 |
| UAT-002 | Employee, manager, HR, HR Exec, super-admin | Open the screens and URLs available to each role. Attempt to open Admin as an employee, another employee's attendance sessions, restricted request/notification/payslip, and an appraisal outside the manager's reporting chain. Attempt self-approval where relevant. | Each role sees the correct menu and data. Server-side permission checks refuse restricted actions even if a URL is entered directly. No one approves their own request. | AC-M0-03, AC-M0-06, AC-M0-07, AC-M0-08, AC-M1-12, AC-M2-07, AC-M2-15, AC-M8-04 |
| UAT-003 | Employee, HR | Employee opens their profile, updates/removes their own photo and checks it appears in the app. HR imports a valid sample employee file, then tries a duplicate email, unknown manager and reporting loop. | Profile information is correct; the person can manage only their own photo. A valid import updates employee records; invalid CSV is rejected as a whole with the row number and no partial import. | AC-M0-04, AC-M0-05, AC-M0-09, AC-M7-04 |
| UAT-004 | Employee, super-admin | Super-admin configures the test office and radius. Employee grants location consent and checks in while physically inside the configured fence with GPS accuracy within the allowed threshold. | Consent is explicit; check-in succeeds only at a configured office; session and live work-time counter appear. The test office/radius is visible to the authorised admin. | AC-M1-01, AC-M1-04, AC-M1-13, AC-M1-18 |
| UAT-005 | Employee | Check out from outside the geofence. Check in again and check out a second time on the same workday. | Check-out works from anywhere. Multiple sessions are supported and the day's total is the sum of the completed sessions. | AC-M1-06, AC-M1-07 |
| UAT-006 | Employee | Attempt check-in outside every office without approved WFH; repeat with location permission denied and with poor GPS accuracy. | Each disallowed check-in is refused without creating a session, with a clear next step. Check-out remains available from anywhere. | AC-M1-02, AC-M1-03, AC-M1-05 |
| UAT-007 | Employee, super-admin | Super-admin enters the test office as four corners drawn tightly around it (try three corners and a non-rectangle first). Employee checks in inside it, keeps the app open and walks out; time how long until **Auto out**. Repeat standing just inside the edge for 5 minutes, with the phone locked while walking out, and on WFH. Read the consent text. | Corners that aren't a rectangle are refused. Outside the rectangle the person is checked out within 2 minutes, at the time they left, tagged *Auto out*. Near the edge (within GPS error) nothing happens. With the phone locked, check-out happens when the app is opened again. WFH sessions are never auto-closed. A session still open at 23:59 becomes a missed punch. Consent text says when location is read | AC-M1-04, AC-M1-08, AC-M1-13, AC-M1-14, AC-M1-29 |
| UAT-008 | Employee | Open attendance history for a past day within the 14-day window; submit actual check-in/out times and a reason. Try today, a future date, a date outside the window, invalid time order and a duplicate pending fix. | Valid correction enters Pending and the proper HR approver is notified. Invalid dates/times and duplicate pending requests are blocked with an explanation. The employee can see the fix status. | AC-M1-15, AC-M1-16, AC-M1-19, AC-M1-20 |
| UAT-009 | HR, HR Exec, founder, super-admin, manager, employee | Exercise regularisation decisions for an employee, manager, HR Exec and HR requester. Verify who is notified and who can approve/correct. Try self-correction, manager approval of an employee regularisation and an HR peer approving an HR request. | Regularisation authority follows the requester's role: employee/manager → HR, HR Exec or super-admin; HR Exec → HR or super-admin; HR → founder or super-admin. Managers do not decide regularisations. Nobody decides/corrects their own day. HR correction updates the day, notifies the employee and preserves audit history. | AC-M1-17, AC-M1-21, AC-M1-22, AC-M1-23, AC-M1-24, AC-M1-25, AC-M1-26, AC-M1-27, AC-M1-28 |
| UAT-010 | Employee, manager | Employee requests full-day and half-day leave with a reason. Manager reviews the request, approves one and rejects another with a comment. Employee checks history and balance. Try to reject without a comment. Try a request bigger than the balance; cancel a pending request, then try to cancel an approved one. | The request is routed to the correct manager, status is visible, approval deducts the right amount, rejection requires a comment and rejected requests do not deduct leave. Over-balance requests are blocked with the remaining balance shown; only pending requests can be cancelled. | AC-M2-02, AC-M2-03, AC-M2-04, AC-M2-06, AC-M2-09, AC-M2-11, AC-M2-12 |
| UAT-011 | HR, employee | HR configures leave types and quotas. Validate a joiner on/before the 15th and a joiner after the 15th; verify earned leave increments after a qualifying worked day; remove an unused type and archive a used type. | Balances match the documented proration and earned-leave rules. The user sees correct remaining balances. A leave type cannot be removed while pending requests depend on it; historical records remain readable when archived. | AC-M2-01, AC-M2-14, AC-M2-16, AC-M2-17, AC-M2-20, AC-M2-21, AC-M2-22 |
| UAT-012 | Employee, manager, HR | Submit leave, then make the direct manager unavailable by putting them on approved leave for the relevant day. Submit as an employee and inspect manager/skip-level/HR queues. Test a founder/no-manager request. | The direct manager is the first approver; when unavailable, the eligible next manager up can act. HR can act as fallback. A requester with no manager routes to HR. A peer or requester cannot approve. | AC-M2-07, AC-M2-08 |
| UAT-013 | Employee, HR | HR adds a company holiday. Employee requests leave spanning weekends and that holiday, then requests only dates that are weekends/holidays. Try to overlap full-day leave/WFH and permitted half-day leave + half-day WFH. HR adds a holiday after a request already exists. | Weekends/holidays are excluded from chargeable days; a range with no working days is refused. Conflicting overlaps are blocked; the documented half-day combination is allowed. Existing requests are not silently altered by a later holiday addition; HR is told how many are affected. | AC-M2-05, AC-M2-26, AC-M2-27, AC-M3-04 |
| UAT-014 | Employee, manager, HR | Employee requests WFH for dates and a reason; manager approves/rejects. HR changes monthly limit. Employee exceeds limit using pending + approved days and tries a full-day leave conflict. | WFH follows the approval process, monthly limit and overlap rules. Pending and approved WFH days count toward the configured limit; half days count as 0.5. The employee is notified of each decision. | AC-M3-01, AC-M3-02, AC-M3-04, AC-M3-06, AC-M3-07 |
| UAT-015 | Employee, manager | After WFH is approved for today, employee checks in remotely. Repeat with pending and rejected WFH. Manager opens Company today and team attendance. | Approved WFH allows remote check-in and the session is tagged WFH. Pending/rejected WFH does not unlock remote attendance. Team status categories are accurate and do not expose location or exact employee hours to users who should see status only. | AC-M1-09, AC-M3-03, AC-M3-05, AC-M3-08, AC-M3-09 |
| UAT-016 | Manager, HR | Manager views team attendance for a selected date and exports CSV, then opens the team leave calendar for the month. HR views the company-wide view and exports. Compare names and rows with the reporting hierarchy. | A manager sees only direct and indirect reports; HR sees the permitted company-wide view. CSV contents match the selected date/filter and do not expose another manager's team to an unauthorised user. The leave calendar shows who among the manager's reports is on approved leave each day. | AC-M1-10, AC-M1-11, AC-M2-13, AC-M3-05 |

### 7.2 P1 and additional built-module scenarios — required when enabled

| ID | Persona | Business scenario and steps | Expected business outcome | Acceptance criteria |
|---|---|---|---|---|
| UAT-017 | Employee, manager, HR | Browse the org chart, search a person, open their profile and verify reporting relationships. HR changes a reporting line in staging and checks that approval routing follows the new structure. | The tree is understandable and searchable; profile navigation works; reporting loops are refused and valid changes affect the reporting chain. | AC-M7-01, AC-M7-02, AC-M7-03, AC-M7-04 |
| UAT-018 | HR, employee | In **staging only** (never withdraw the official policies in production), HR publishes a test policy PDF, uploads a new version, withdraws it and republishes it. Employee searches, filters and opens the current PDF. Test on iPhone/iPad. | Employees can access active policies, current version is clear, previous versions remain for HR, withdrawn policies are hidden from employees and the full PDF can be opened on iPhone/iPad. In production, Documents shows only the official leave and WFH policies. | AC-M6-01, AC-M6-02, AC-M6-03, AC-M6-04, AC-M6-05, AC-M6-06 |
| UAT-019 | Employee, manager, HR | Employee submits an expense with a photo and one with a PDF receipt. Manager approves one and rejects another with a reason. HR marks an approved claim paid and exports filtered claims. | A valid claim is tracked Submitted → Approved → Paid or Rejected. Missing/invalid proof and invalid amounts/dates are refused. Only an authorised person can approve/pay; receipts remain private to permitted roles. | AC-M5-01, AC-M5-02, AC-M5-03, AC-M5-04, AC-M5-05 |
| UAT-020 | HR, manager, employee | HR creates a badge; manager awards a badge with a citation; employee nominates a colleague; authorised manager/HR decides. Check profile, feed, appraisal evidence and leaderboard. | Badge awards and nominations follow role rules, citation is retained, nomination is not public before decision, and earned badges appear in profile/feed/leaderboard and relevant appraisal evidence. | AC-M4-01, AC-M4-02, AC-M4-03, AC-M4-04, AC-M4-05, AC-M4-06 |
| UAT-021 | HR, employee, manager | HR schedules a cycle for a financial-year half, chooses participants/departments and rating labels. Employee submits a self-review; manager reviews; HR checks progress and closes cycle. Test non-participant and access from another employee/HR. | Only selected participants enter the cycle. Employee self-review precedes manager review. Manager review remains hidden until close. HR sees progress but not review content; managers see their reporting chain; employees see only their own result after close. Participant membership locks after a review starts. | AC-M8-01, AC-M8-02, AC-M8-03, AC-M8-04, AC-M8-05, AC-M8-06, AC-M8-07 |
| UAT-022 | Manager, employee | Manager proposes a 1:1 to a direct report with a Teams link; employee accepts and taps **Join on Teams** from the 1:1 and the Home calendar day panel. Either person changes the link; try a link that isn't `https://`. Repeat with decline and cancellation. Try a non-report/non-manager pair, a past time and a conflicting meeting. | Only the manager/direct-report pair can schedule or change the link. Accepted meetings appear on both calendars with the join button. Decline/cancel updates the other participant; outsiders cannot view the meeting. | AC-M3-10, AC-M3-11, AC-M3-12, AC-M3-13 |
| UAT-023 | Employee, manager, HR | Generate notifications for a request, approval, 1:1 and appraisal. Check list, unread count, notification deep link and pop-up, the Home pending banner for each role, and the Home calendar day panel for a day with sessions, leave and a 1:1. Sign out and let another account use the same phone. | Each person sees only their own notifications. Pop-ups open the right item and do not leak the prior account's notifications after sign-out/account change. A pop-up appears at most once. The pending banner shows what is waiting for that role; the day panel shows everything on the chosen day. | AC-M2-09, AC-M2-10, AC-M2-18, AC-M2-19, AC-M2-23, AC-M2-24, AC-M2-25 |
| UAT-024 | Employee, HR | HR records salary and uploads a payslip only after the business owner confirms the policy. Employee checks access on the 24th, 25th, 5th and 6th (IST), and tries another employee's payslip. | Visibility follows the agreed date window and strict employee-level privacy. If HR has not confirmed the salary policy, mark this case **Not Applicable / blocked pending policy decision** and do not treat it as accepted. | AC-M0-08 |
| UAT-025 | Employee, manager | Install and use the PWA on Android Chrome and iPhone Safari from the Home Screen icon. Navigate Home, Attendance, Requests, Documents and notifications. Complete a core employee action without facilitator help. | The installed app opens correctly, the primary navigation is understandable, and core tasks can be completed on both supported mobile platforms. Any confusion, browser-specific behavior or excessive assistance is recorded as UX feedback. | AC-M0-01, AC-M1-01, AC-M2-03, AC-M6-06; `how-to-start.md` |

### 7.3 Cross-module edge cases — required (from PRD §6 "Cross-module edge cases")

These are the PRD rows marked **Validate**: behaviour the PRD expects but that no automated check or earlier scenario proves yet. A failure here is logged as a defect against the PRD rule, and the PE adds a regression test if it's security-sensitive or a race.

| ID | Persona | Business scenario and steps | Expected business outcome | Source |
|---|---|---|---|---|
| UAT-026 | Employee, manager, HR | (a) HR moves an employee to a new manager while their leave is pending; the old and new manager each try to decide. (b) HR deactivates an employee who is signed in on a phone; the employee refreshes and tries to act. (c) Employee double-taps **Check in**, and retries after switching to airplane mode mid-submit. (d) Employee with approved WFH today already has an office session open and taps Check in again. (e) Employee loses signal while uploading an expense receipt. (f) Manager and report decline and cancel a 1:1 on two phones and check both calendars. | (a) Only the current reporting chain (or HR) can decide; the decision records who and when. (b) The deactivated person can't act or read employee data after refresh; history is kept. (c)–(d) Never two open sessions; the screen shows the real server state. (e) No claim exists without its receipt. (f) A declined or cancelled 1:1 appears on neither calendar. | PRD §6 cross-module table; AC-M1-06, AC-M3-11, AC-M5-02, AC-M7-04 |

---

## 8. Defect and feedback management

### 8.1 Severity

Use the launch plan's S1/S2/S3 model consistently:

| Severity | Definition | Example | UAT treatment |
|---|---|---|---|
| **S1 — Critical** | Core service unusable or a serious security/privacy/data-integrity failure. | Nobody can sign in/check in; one employee can read another employee's payslip or private appraisal; attendance records are corrupted. | Stop the affected UAT path. Notify PM, PE and mentor/business owner immediately. No sign-off while open. |
| **S2 — High** | A P0 business workflow is broken or a material incorrect result has no safe workaround. | Correct approver cannot act; leave balance is deducted incorrectly; approved WFH does not unlock remote check-in; regularisation changes the wrong day. | Log and triage immediately. Fix and retest before acceptance, or keep the release at no-go. |
| **S3 — Low** | Cosmetic, wording or usability issue that does not prevent completion or compromise data. | Misaligned icon, confusing non-blocking label, minor spacing issue. | Log and prioritise. Business approver may accept it with owner and target date. |
| **Enhancement** | New capability or change outside approved scope. | Recurring WFH, M9 goal tracking, chat. | Do not log as a defect; add to the product backlog/decision log. |

### 8.2 Defect record — required fields

For every failed test, capture:

- Defect ID and linked UAT scenario / AC ID.
- Short title and severity.
- Tester name/role, date/time (IST), device, OS/browser.
- Environment URL and deployed commit SHA.
- Preconditions and exact reproduction steps.
- Expected result vs actual result.
- Frequency (always / intermittent / once).
- Screenshot or screen recording with personal information redacted.
- Related request/employee test-data identifier (use synthetic IDs; no passwords or real GPS coordinates in a public issue).
- Assigned owner, status, fix commit/build, retest result and retest tester/date.

### 8.3 Triage and retest workflow

1. Tester records `Fail` or `Blocked`; PM creates a defect record and links it to the UAT scenario/AC.
2. PM + PE classify severity and scope. A business-process ambiguity goes to HR/process owner; a product requirement ambiguity goes to PM; a technical failure goes to PE.
3. PE reproduces the issue and adds a regression test where appropriate. A bug fix is not considered done until the relevant automated checks and regression checks pass.
4. PE deploys the fix to a new Preview build. Record its commit SHA; do not overwrite the build identifier in the previous test record.
5. The original business tester (or an agreed representative) repeats the failed scenario and records the retest outcome.
6. PM updates the scenario status. The business approver reviews any unresolved S3 items and explicitly accepts or rejects the residual risk.

**Feedback is not automatically a defect.** Capture user feedback separately as `Bug`, `Usability`, `Process gap` or `Enhancement`. Retain the launch plan's three questions: What was hardest to get started? What would you still do on WhatsApp and why? What should the app do next?

---

## 9. UAT execution log

One row must be completed for every scenario executed. Do not prefill Pass based on automated tests, a developer walkthrough or a PM demonstration.

| Scenario ID | Tester / role | Device + OS | Build SHA | Date/time IST | Result | Defect ID | Evidence link | Retest result / date | Notes |
|---|---|---|---|---|---|---|---|---|---|
| UAT-001 | | | | | Not Run | | | | |
| UAT-002 | | | | | Not Run | | | | |
| UAT-003 | | | | | Not Run | | | | |
| UAT-004 | | | | | Not Run | | | | |
| UAT-005 | | | | | Not Run | | | | |
| UAT-006 | | | | | Not Run | | | | |
| UAT-007 | | | | | Not Run | | | | |
| UAT-008 | | | | | Not Run | | | | |
| UAT-009 | | | | | Not Run | | | | |
| UAT-010 | | | | | Not Run | | | | |
| UAT-011 | | | | | Not Run | | | | |
| UAT-012 | | | | | Not Run | | | | |
| UAT-013 | | | | | Not Run | | | | |
| UAT-014 | | | | | Not Run | | | | |
| UAT-015 | | | | | Not Run | | | | |
| UAT-016 | | | | | Not Run | | | | |
| UAT-017 | | | | | Not Run | | | | |
| UAT-018 | | | | | Not Run | | | | |
| UAT-019 | | | | | Not Run | | | | |
| UAT-020 | | | | | Not Run | | | | |
| UAT-021 | | | | | Not Run | | | | |
| UAT-022 | | | | | Not Run | | | | |
| UAT-023 | | | | | Not Run | | | | |
| UAT-024 | | | | | Not Run | | | | |
| UAT-025 | | | | | Not Run | | | | |
| UAT-026 | | | | | Not Run | | | | |

### 9.1 Defect log

| Defect ID | Scenario / AC | Severity | Summary | Owner | Status | Fix build SHA | Retest by / date | Closure evidence |
|---|---|---|---|---|---|---|---|---|
| | | | | | Open | | | |

### 9.2 User feedback log

| # | Tester role/team | Observation / quote | Type (Bug / Usability / Process gap / Enhancement) | Impact | Action (Fix / Backlog / No action) | Owner | Status |
|---|---|---|---|---|---|---|---|
| 1 | UAT testers (session 1) | Location should be read only at check-in and check-out, not all the time; one worried it would drain the battery | Usability / Process gap | Trust in location consent; battery | Fixed (decision-log #40), then superseded at the mentor's request by a rectangle and one-minute auto check-out (#47); consent text updated | PE | Superseded — retest with UAT-007 |
| 2 | UAT testers (session 1) | Ask permission for location clearly | Usability | Consent must be explicit before any location read | Consent sheet before the first check-in; the phone's permission asked only on the tap; steps shown if denied (AC-M1-04, AC-M1-05) | PE | Fixed — retest with UAT-004, UAT-006 |
| 3 | UAT testers (session 1) | Improve the UI | Usability | Not yet specific | Backlog: ask each tester which screens felt off; polish after go-live (launch plan §6) | PM | Open |
| 4 | UAT tester (session 1) | A 1:1 invite should carry the Teams link | Enhancement | 1:1s still needed a separate Teams invite | Fix: optional meeting link and **Join on Teams** (decision-log #41, AC-M3-13) | PE | Fixed — retest with UAT-022 |
| 5 | Mentor review | Make the UI a little better | Usability | Same as #3 | Merged with #3 | PM | Open |
| 6 | Mentor review | Admin should add and change employees | Process gap | HR independent of the super-admin | HR admin manages employees and roles like the super-admin (decision-log #44) | PE | Fixed — retest with UAT-003 |
| 7 | Mentor review | Add Google login | Enhancement | Brief's M0 sign-in | Continue with Google for any `@venxr.tech` account (decision-log #42, #46, AC-M0-10) | PE | Fixed — retest with UAT-001 |
| 8 | Mentor review | Multi-tenancy, so a company other than Venxr can use the app | Enhancement | Product reach beyond Venxr | v2 (decision-log #45; PRD §4) | PM | Deferred |
| 9 | | | | | | | |

### 9.3 Session 1 summary (Fri 11 Dec)

| Measure | Figure |
|---|---|
| People who tested the app | **3** |
| Feedback themes from testers | **4** (location only on tap, location permission, UI, Teams link) |
| Fixed the same day | **3 of 4** (#40, consent/permission, #41); UI polish is in the backlog |
| Mentor suggestions | **4**: 2 already built (#42, #44), 1 merged with UI polish, 1 deferred to v2 (#45) |
| Scenarios that need a retest because of the fixes | UAT-001, UAT-003, UAT-004, UAT-006, UAT-007, UAT-022 |
| Scenario-by-scenario Pass/Fail for session 1 | **Not recorded yet**: fill §9 per tester and scenario |

**Engineering gate, not UAT:** on Fri 11 Dec at 13:18 IST, all 176 unit tests in 24 files passed (`npm test`). That run included the #40/#41 changes, which weren't committed yet. Database/RLS checks (`npm run test:db`) are run by the team and recorded separately. These are automated checks and don't count as user acceptance.

---

## 10. UAT summary and sign-off

Complete this section only after execution and retesting are finished.

### 10.1 Results summary

| Measure | Result |
|---|---|
| Build / commit SHA | |
| Environment | |
| Planned scenarios | 26 |
| Executed | |
| Passed | |
| Failed | |
| Blocked | |
| Not applicable / waived | |
| Open S1 defects | |
| Open S2 defects | |
| Open S3 defects | |
| Fixes retested and passed | |
| Android coverage | |
| iPhone coverage | |
| Business tester roles represented | 3 testers in session 1 (roles to record in §9) |
| Deferred items / accepted risks | UI polish (feedback #3/#5); multi-tenancy (v2, decision-log #45) |

### 10.2 Acceptance decision

Select one and complete the rationale:

- [ ] **Accepted** — exit criteria met; the tested build is accepted for the stated release scope.
- [ ] **Conditionally accepted** — only named low-severity items remain, with an explicit owner and due date; no S1/security/privacy issue is waived.
- [ ] **Rejected / no-go** — exit criteria not met; release must not proceed until the blocking issues are resolved and retested.

**Known issues and accepted risks:**

| Issue | Business impact | Workaround | Owner | Due date | Accepted by |
|---|---|---|---|---|---|
| | | | | | |

### 10.3 Sign-off record

| Signatory | Name | Decision | Date/time IST | Comments |
|---|---|---|---|---|
| HR / business process owner (required) | **TBD** | | | |
| Manager representative | **TBD** | | | |
| Product Manager / UAT coordinator | Nahush Kale | | | |
| Product Engineer (technical readiness, not business acceptance) | Harshal Nimje | | | |
| Mentor / sponsor (only if assigned sign-off authority) | Rakshit / **authority to confirm** | | | |

Sign-off applies only to the build SHA and environment recorded in this document. A later build that changes business behavior, permissions or data handling requires targeted regression UAT and a new acceptance record.

---

## 11. UAT completion checklist for Venxr People

- [ ] Name the Venxr HR/business approver.
- [x] Mentor review held (Fri 11 Dec); suggestions logged in §9.2.
- [ ] Name at least one manager tester; this also closes the current discovery gap (no manager interview is recorded in the original research session).
- [ ] Name the employee testers and confirm team/device coverage.
- [ ] Confirm whether the existing Google Sheets UAT results tracker remains the official execution log or whether this document will be the source of truth.
- [ ] Record the exact Preview URL, staging Supabase project and commit SHA.
- [ ] Confirm Google is enabled in Supabase Auth on staging (it's live in production), and that people HR already added under a personal email are moved to `@venxr.tech` first, so nobody ends up with two accounts.
- [ ] Confirm actual company office geofence(s), leave quotas, holiday list, WFH limit and regularisation cap with HR.
- [ ] Confirm which feature flags/modules are enabled for the acceptance release.
- [ ] Run all P0 UAT cases with business testers.
- [ ] Run the cases for all enabled P1 and additional built modules, and the cross-module edge cases (UAT-026).
- [ ] Log defects and retest fixes against the updated build.
- [ ] Attach/redact evidence and complete the summary.
- [ ] Obtain the named business acceptance decision.
- [ ] Keep the launch/adoption Definition of Done in `PM/launch-plan.md` as a separate go-live checkpoint.

---

## 12. Repository audit — what exists and what is still missing

This section records the state found during the review of `hnimje14/venxr_pune` on 11 Dec 2026.

### 12.1 Information already available in the repository

| UAT input | Evidence found | Assessment |
|---|---|---|
| Product purpose, personas, role matrix and priorities | `PM/PRD.md` | Present. |
| Testable requirements and expected behavior | `PM/acceptance-criteria.md` with module-level AC IDs and traceability to brief | Present and detailed. |
| Realistic user paths and navigation | `PM/user-flows.md` | Present for employee, manager, HR and super-admin. |
| Demo test personas and synthetic account roster | `PM/demo-test-plan.md` §The demo cast | Present as documentation; current database account state was not independently verified. |
| Demo setup and test-data preparation | `PM/demo-test-plan.md` §1 | Present, including roles, test office, feature flags, policies and push configuration. |
| Step-by-step module walkthrough | `PM/demo-test-plan.md` scenarios A–O | Present and broad; all checkboxes are blank in the repository copy, so it does not prove execution. |
| Launch smoke/dry run | `PM/launch-plan.md` §2–3 | Present, including 19 dry-run checks and readiness criteria; no completed results are recorded in the checked-in copy. |
| Onboarding, support and feedback prompts | `PM/launch-plan.md` §4–6 | Present. Feedback prompts and a blank feedback table exist. |
| Engineering readiness and role/RLS tests | `docs/TESTING.md`, `docs/IMPLEMENTATION_MAP.md` | Present. These are technical test gates, not user acceptance sign-off. |
| User guide | `PM/how-to-start.md` | Present. |
| Feature-level coverage/status | `PM/brief-checklist.md`, `PM/pm-checklist.md` | Present, with explicit gaps and post-build notes. |
| First UAT session feedback | `PM/decision-log.md` #40 and #41 (Fri 11 Dec, "UAT") | Present: two employee requests, both acted on. Tester names, scenario results and build SHA are not recorded. |
| Existing external UAT results tracker reference | `PM/README.md` links a Google Sheets “UAT results” working sheet | A reference exists, but the actual sheet contents/results are not stored in the Git repository. |

### 12.2 Missing or unverified evidence required to call UAT complete

| Missing item | Why it matters | What is needed |
|---|---|---|
| Named business testers and tester roster | The repo names the PM/PE but not the actual HR, manager and employee UAT participants. | Add tester names, role, team, device and assigned scenarios. |
| Manager validation | The initial research says 2 HR and 2 employees; it explicitly says a manager was not interviewed. | A manager must execute manager scenarios and validate the workflow. |
| Named business sign-off owner | Mentor is named, but the repo does not identify who has authority to accept HR process behavior. | HR/process owner or authorised Venxr sponsor must be named. |
| Actual execution results | Checkboxes and execution logs in the checked-in docs are blank; the only UAT evidence is the feedback behind decision-log #40–#41, not a scenario-by-scenario Pass/Fail log. | Completed results with tester, date, build, device and outcome. |
| Evidence and defect/retest links | No checked-in evidence set or completed defect-to-retest chain was found. | Evidence links, defect IDs, fix SHA and retest result. |
| UAT summary report and signed decision | No signed acceptance/rejection/conditional acceptance record was found. | Completed §10 with the exact build SHA and named approvers. |
| Exact UAT build/environment record | Repo documents the Preview/staging model and health endpoint, but the UAT run's build SHA and environment record are not present in a completed execution log. | Capture Preview URL, `/api/health` SHA, staging project and migration status. |
| HR-confirmed live configuration | Launch plan shows office, employee CSV, quotas and WFH data as inputs to obtain; the sample CSV is not the real company roster. | HR-approved office geofences, reporting data, quotas, holidays, WFH limit and regularisation policy. |
| Status of the external Google Sheets results tracker | README points to a Drive-hosted sheet, but the sheet data is not part of the repository. | Export or link the completed sheet into the formal evidence pack and reconcile it with this plan. |

**Access limitation during this review:** the repository's Google Drive UAT results sheet is referenced in `PM/README.md`, but its contents could not be read because the available Google Drive connector is disabled by the organisation. Therefore, this review does not claim that the external sheet is empty; it says only that its execution results could not be verified from the repository or this connected session.

### 12.3 Conclusion

The repository contains **enough product requirements, acceptance criteria, user flows, demo users, test setup instructions and business scenarios to build a proper UAT plan**. This document provides that plan and an execution/sign-off structure.

However, the repository does **not** contain enough evidence to conclude that UAT has been performed or passed. The missing pieces are actual named business testers (especially a manager), a named HR/business approver, completed results on a specific build, defect/retest evidence, and formal sign-off. The external Google Sheets tracker may contain some of this information, but it could not be inspected in this review.

---

## 13. References and source documents

### Repository sources

- `PM/PRD.md` — product problem, personas, scope, business rules, edge cases and success metrics.
- `PM/acceptance-criteria.md` — Given/When/Then acceptance criteria and brief traceability.
- `PM/demo-test-plan.md` — synthetic role roster, setup, scenarios A–O and cleanup.
- `PM/user-flows.md` — screen paths, role workflows and expected UI behavior.
- `PM/launch-plan.md` — release readiness, 19-line dry run, onboarding, support and feedback.
- `PM/brief-checklist.md` — built feature coverage and known gaps.
- `PM/pm-checklist.md` — PM task status, including UAT readiness items.
- `docs/TESTING.md` — engineering verification and phone smoke test process.
- `docs/IMPLEMENTATION_MAP.md` — dependency flow, release gates, staging/production separation.
- `PM/README.md` — source-of-truth PM index and external Google Drive tracker link.

### UAT practice references

1. Microsoft Learn, [Types of tests that implementation projects use — User acceptance testing](https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/testing-strategy-test-types): UAT as manual business-user testing in an integrated environment before production, for business sign-off and user feedback.
2. Government of British Columbia, [User Acceptance Test Plan Guide](https://www2.gov.bc.ca/assets/gov/british-columbians-our-governments/services-policies-for-government/information-technology/standards/natural-resource-sector/sdlc/standards/mfr_user_accpt_test_plan.pdf): derive test scripts from detailed requirements and process models, rather than merely repeating developer test plans.
3. Katalon, [User Acceptance Testing process and plan](https://www.katalon.com/resources-center/blog/user-acceptance-testing): practical UAT plan elements such as objectives, scope, roles, entry/exit criteria, environment, business scenarios, test data, defect handling and sign-off.
4. Victorian Government, [Test a product or service](https://www.vic.gov.au/test-product-or-service): acceptance criteria should be testable and tied to user stories and test cases; record results and track defects.

---

## 14. Traceability to the VenXR evaluation scorecard

The panel scores the app with the *VenXR Internship Evaluation* workbook: 73 sub-features in 11 groups (GL go-live and M0–M9), each marked **Done / Not Done** and scored 0–5 on a real phone. This table says, for every scorecard item, which UAT scenario produces the evidence and what we expect the panel to find. **Expected status** comes from [brief-checklist.md](brief-checklist.md) and is a claim to prove, not a result; UAT results in §9 overrule it.

Legend: ✅ built · 🟡 built with a logged difference or partly · ❌ not built (with the reason) · ⏳ needs adoption evidence on the day.

### GL — Friday go-live (definition of done, 10 pts)

| Item | Scorecard wording (short) | Expected | Evidence |
|---|---|---|---|
| GL.1 | Installed on ≥10 employees' phones across ≥2 teams; choice explained | ⏳ PWA chosen: installs from a link on Android and iPhone with no store review (decision-log #2) | UAT-025 + onboarding tracker ([launch plan](launch-plan.md) §4, §6) |
| GL.2 | Those employees have checked in with GPS | ⏳ | UAT-004 + onboarding tracker |
| GL.3 | ≥1 leave or WFH request raised and approved end to end | ⏳ | UAT-010, UAT-014 + adoption query (launch plan §6) |
| GL.4 | Actual VenXR office location set up (not demo data) | ⏳ waiting on HR (PRD §8 #2) | UAT-004 run against the real pin; §11 checklist |
| GL.5 | Real reporting structure set up (not demo data) | ⏳ waiting on HR's CSV | UAT-003, UAT-017 with the real CSV |
| GL.6 | One-page "how to start" guide | ✅ [how-to-start.md](how-to-start.md) | UAT-025 (testers use it unaided) |
| GL.7 | Someone from the team available to fix issues on the day | ✅ planned (launch plan §5) | Support roster in launch plan §5 |
| GL.8 | Live by 2:00 PM IST Friday | ⏳ | Launch plan §2 go/no-go; `/api/health` record (§5.1) |

### M0–M9 modules

| Item | Scorecard wording (short) | Type | Expected | UAT evidence |
|---|---|---|---|---|
| M0.1 | Login with VenXR email (OTP or Google sign-in) | Must | ✅ **Continue with Google for any `@venxr.tech` account**, created on first sign-in (decision-log #42, #46); password fallback (#33). Live in production | UAT-001 |
| M0.2 | Four access levels enforced on the server | Must | ✅ | UAT-002 |
| M0.3 | Profile: name, photo, designation, department, manager, joining date | Must | ✅ (self-service photo, #38) | UAT-003 |
| M0.4 | Bulk add employees (CSV or seed) | Must | ✅ | UAT-003 |
| M0.5 | Self-serve profile edits with HR approval | Stretch | ❌ (only the photo is self-service) | — |
| M0.6 | Audit log of admin actions | Stretch | 🟡 recorded by the database, no screen | — |
| M1.1 | Super-admin sets office location(s) and radius | Must | ✅ | UAT-004 |
| M1.2 | Check-in only inside the geofence; check-out anywhere | Must | ✅ | UAT-004, UAT-005, UAT-006 |
| M1.3 | Live counter in hours:minutes | Must | ✅ | UAT-004 |
| M1.4 | Approved WFH allows check-in from anywhere | Must | ✅ | UAT-015 |
| M1.5 | Manager team attendance any day + CSV | Must | ✅ | UAT-016 |
| M1.6 | Location captured only at check-in / check-out, with clear consent | Must | 🟡 **stored** only at check-in/out with clear consent; also **read** while checked in with the app open for auto check-out (#47). The panel may read this strictly | UAT-004, UAT-007 |
| M1.7 | Auto check-out at a set time or on leaving the geofence | Stretch | ✅ about a minute after leaving the office rectangle, app open (#47); 23:59 missed punch as well | UAT-007 |
| M1.8 | Mock / fake GPS detection | Stretch | ❌ a PWA can't detect it reliably | — |
| M1.9 | Regularisation for a missed punch | Stretch | ✅ promoted to P0 (#7, #15, #16) | UAT-008, UAT-009 |
| M1.10 | Monthly summary and late-arrival flags | Stretch | 🟡 own monthly summary with late flags; no team report | — (add to UAT-016 if the panel asks) |
| M2.1 | Leave types with yearly balances set by Admin | Must | ✅ (+ earned leave, proration) | UAT-011 |
| M2.2 | Full or half day with reason; balance updates on approval | Must | ✅ | UAT-010 |
| M2.3 | Direct manager approves / rejects with comment | Must | ✅ | UAT-010, UAT-012 |
| M2.4 | Status and history; manager team leave calendar | Must | ✅ (calendar under Attendance → Team) | UAT-010, UAT-016 |
| M2.5 | In-app notification on every status change | Must | ✅ (+ opt-in pop-ups) | UAT-010, UAT-023 |
| M2.6 | Multi-level approval for long leaves | Stretch | ❌ skip-level covers absence instead (#3) | — |
| M2.7 | Holiday calendar | Stretch | ✅ (#37) | UAT-013 |
| M2.8 | Encashment / carry-forward | Stretch | ❌ nothing to carry in year 1 | — |
| M3.1 | Request WFH for one or more dates with reason | Must | ✅ | UAT-014 |
| M3.2 | Manager approves / rejects | Must | ✅ | UAT-014 |
| M3.3 | Approved WFH unlocks remote check-in | Must | ✅ | UAT-015 |
| M3.4 | Team view of office vs WFH today | Must | ✅ Company today | UAT-015 |
| M3.5 | Monthly WFH limit | Stretch | ✅ (#8) | UAT-014 |
| M3.6 | Recurring WFH | Stretch | ❌ v2 | — |
| M4.1 | Admin defines badges (name, icon, description) | Must | ✅ | UAT-020 |
| M4.2 | Managers and admins award with a citation | Must | ✅ | UAT-020 |
| M4.3 | Badges on profile and company-wide feed | Must | ✅ | UAT-020 |
| M4.4 | Peer nominations approved by a manager | Stretch | ✅ | UAT-020 |
| M4.5 | Monthly leaderboard | Stretch | ✅ | UAT-020 |
| M4.6 | Badges as appraisal evidence | Stretch | ✅ (#22) | UAT-020, UAT-021 |
| M5.1 | Claim: category, amount, date, description, receipt photo | Must | ✅ (photo or PDF, 5 MB) | UAT-019 |
| M5.2 | Manager approves, then Admin/Finance marks paid | Must | ✅ | UAT-019 |
| M5.3 | Submitted → Approved → Paid (or Rejected with reason) | Must | ✅ | UAT-019 |
| M5.4 | Admin view by month and status, CSV | Must | ✅ | UAT-019 |
| M5.5–M5.7 | Category limits; read receipts automatically; advances | Stretch | ❌ | — |
| M6.1 | Admin uploads PDFs with title, category, effective date | Must | ✅ | UAT-018 |
| M6.2 | Browse, search and read in-app | Must | ✅ (full PDF on iPhone) | UAT-018 |
| M6.3 | Version history | Must | ✅ | UAT-018 |
| M6.4–M6.5 | "I have read this" tracking; AI questions | Stretch | ❌ | — |
| M7.1 | Reporting lines set by Admin; multiple levels | Must | ✅ | UAT-017 |
| M7.2 | Visual org chart, browsable and searchable | Must | ✅ | UAT-017 |
| M7.3 | Tapping a person opens their profile | Must | ✅ | UAT-017 |
| M7.4 | Departments and teams as separate views | Stretch | 🟡 department on each person, no separate view | — |
| M7.5 | Drag-and-drop re-org | Stretch | ❌ | — |
| M8.1 | Cycle with period, participants and rating scale | Must | ✅ (#27, #39) | UAT-021 |
| M8.2 | Self-review → manager review → admin closes | Must | ✅ one overall rating (no M9 goals) | UAT-021 |
| M8.3 | Each person sees only their own; managers see reports | Must | ✅ | UAT-021, UAT-002 |
| M8.4–M8.6 | Skip-level review; 360° feedback; HR calibration | Stretch | ❌ | — |
| M9.1–M9.3 | Goals with weightage; progress; carried into appraisal | Must | ❌ **design only** ([p2-designs.md](p2-designs.md), decision-log #10); M9 is P2 in the brief | — |
| M9.4 | Monthly 1:1 check-in notes | Stretch | 🟡 1:1 scheduling with Teams link (#28, #41); no shared notes | UAT-022 |
| M9.5–M9.6 | Continuous feedback; team goal dashboard | Stretch | ❌ | — |

**What this means for the score.** Every P0 and P1 must-have is expected to be Done. M0.1 is live in production (decision-log #42, #46); run UAT-001 on a phone before the demo to show it. The GL items (10 pts) depend entirely on adoption on the day, so the onboarding tracker and the UAT log are the evidence. Bringing auto check-out back (#47, mentor's request) earns the 0.9-pt stretch item M1.7, but M1.6 (2.4 pts) now rests on location being *stored* only at check-in/out, with clear consent for the reading in between.
