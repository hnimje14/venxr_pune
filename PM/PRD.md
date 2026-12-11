# Venxr People — Product Requirements (v1.3)

| | |
|---|---|
| Team name | Nahush Kale & Harshal Nimje |
| Product Manager | Nahush Kale |
| Product Engineer | Harshal Nimje |
| Kick-off | Thu 10 Dec 2026, 11:00 AM IST |
| Venxr mentor | Rakshit |
| Owner | Nahush (PM) |
| Status | v1.3 — reviewed by the mentor and updated after UAT, Fri 11 Dec 2026 (changes in §9) |
| Go-live | Fri 11 Dec 2026, 2:00 PM IST |
| Designs | [Hi-fi screens](https://www.figma.com/design/Uxzq11TVw9sYSZu8OS0g3g) (page *Screens · as built (Fri 11 Dec)* is current; Thursday's P0 designs are kept as superseded) · [User-flow diagrams (FigJam)](https://www.figma.com/board/K7NAMveK1hyhiH35R4WcL0) · [PRD as Figma spec](https://www.figma.com/spec/hnPzCBkF1QMcEMId169YvF) |
| Related | [Acceptance criteria](acceptance-criteria.md) · [Decision log](decision-log.md) · [UAT plan](uat-plan.md) · [Testing](../docs/TESTING.md) |

## 1. Problem
Venxr runs HR on spreadsheets, WhatsApp messages and memory. Attendance isn't recorded in one place. Leave and WFH requests get lost in chats, and nobody can see balances. Managers can't tell at a glance who is in the office. HR rebuilds the same answers by hand every month.

**Goal for Friday:** one installed app that every employee opens daily to check in, and that replaces WhatsApp for leave and WFH. We are building a small app that works, not a large app that half-works.

### Product objectives

The product is intended to achieve the following outcomes. Adoption and operational targets are measured using §7; these objectives are not claims that every target has already been met.

1. **Create one reliable source of truth for people operations.** Move attendance, leave, WFH, employee records and policy information out of disconnected spreadsheets and WhatsApp threads into one role-aware application.
2. **Make attendance accurate and recoverable.** Provide consent-based, geofenced office check-in, check-out from anywhere, approved-WFH remote check-in, clear missed-punch handling and controlled regularisation.
3. **Enforce HR policy consistently.** Calculate leave entitlement and earned leave; apply half-day, weekday, holiday, new-joiner proration and WFH-limit rules; prevent requests that violate balances or policy.
4. **Make request ownership and status visible.** Route requests to the correct manager or HR approver, retain decision history, and notify the people who need to act.
5. **Give each role the information and controls it needs.** Employees manage their own workday and requests; managers see their reporting chain and pending decisions; HR maintains company policy and employee data; privileged access is enforced by the database.
6. **Keep the experience practical on real phones.** Deliver an installable PWA with short daily-action flows, clear error states and release gates that require automated checks and phone validation.

**Non-goals for the first release:** serving companies other than Venxr (multi-tenancy is v2, decision-log #45), replacing payroll/accounting systems, building a full chat platform, detecting mock GPS in a PWA, reading location in the background (a PWA can't; auto check-out runs only while the app is open, decision-log #47), supporting recurring WFH schedules, or implementing goal-level KPI management (M9). Salary/payslips are an additional module and remain subject to HR confirmation.

## 2. What we heard (interviews, Thu 10 Dec, 12:10–13:00)

**Who we spoke to:** 2 HR people and 2 employees. The mentor (Rakshit) wasn't part of the interviews. The brief suggests 3–4 employees plus HR, so we're one or two employees short; UAT on Friday adds more employee voices (launch plan §6).

| # | Topic | What they said | What we do with it |
|---|---|---|---|
| 1 | Attendance | Punch in / punch out from the office; remote check-in; super-admin can add new GPS coordinates; **"simple UI and user friendly"** | P0 (M1). Several offices are supported. Home's main button is check-in |
| 2 | Regularisation | **"Regularising is essential"**: if check-in is missed or done late, it must be correctable | **Moved from out of scope to P0** (decision-log #7). **HR decides, not the manager; 14 days back; monthly cap; HR can correct directly** (decision-log #15) |
| 3 | Leave | Leave types with limited days, half day, day split (first/second half) | P0 (M2) as planned |
| 4 | WFH | WFH also has **limited days** | **WFH monthly limit moved from out of scope to P0** (decision-log #8) |
| 5 | New joiners | If someone joins after the 15th of a month, they get half the leave for that month compared with joining on the 1st | **Proration rule added to P0** (decision-log #9) |
| 6 | Roles | Super-admin can edit everything | Super-admin already has every admin right plus company setup. No matrix change |
| 7 | Org hierarchy | Basic: one-to-one, one-to-many, many-to-one reporting; chart with names and description | P1 (M7) as a tree showing name + designation |
| 8 | Badges | Badge with a description, linked to roles/performance; rewards maybe | P2 (decision-log #10), then **built once P0 was green**, with badges as appraisal evidence (decision-log #22) |
| 9 | Performance | Manager and employee agree KPIs, rate them on a scale, add a comment | Goals/KPIs (M9) are P2, specified in [p2-designs.md](p2-designs.md) but not built (decision-log #10). Appraisal (M8) is built with one overall rating (decision-log #27) |

**Themes**
1. **Attendance has to be trustworthy and fixable.** GPS check-in alone isn't enough; people forget, so correcting a missed punch is part of the core.
2. **Leave and WFH follow company policy.** Limited days, half days and new-joiner proration need to be built in, so HR stops doing the maths by hand.
3. **Simple beats feature-rich.** "Simple UI and user friendly" was said directly, which supports a small P0.
4. **There is interest in recognition and performance**, but nobody needs it on day one. It's the next phase after attendance and leave work.

### Persona-level research synthesis and validation

| Persona | Research status | Needs and pain points reflected in the product | Evidence interpretation |
|---|---|---|---|
| Employee | **Interviewed (2 people)** | Simple daily check-in/out; ability to request leave and WFH; visibility of balances and request status; a way to correct missed or late punches. | Notes are captured by topic above; individual comments are not attributed to a named respondent. |
| HR | **Interviewed (2 people)** | Maintain employee and reporting data; configure office locations and leave/WFH policy; correct attendance; manage approvals and reduce repetitive monthly reconciliation. | Policy decisions are grounded in the interview topic table and decision log. Items awaiting real HR data remain open in §8. |
| Manager | **Not interviewed in the 10 Dec discovery session** | Know who is in, remote or on leave; review team attendance; act on direct-report requests; find team leave information; support performance conversations. | These needs are inferred from the brief, manager responsibilities and user flows. They are not presented as interview findings. Validate them in UAT or a follow-up interview. |

**Manager validation questions for the next interview/UAT:**
- What information do you need before approving leave, WFH or an expense claim, and what would cause you to send a request back?
- How do you check team presence and attendance today, and which views or exports do you actually use?
- When you are away, who should take over approvals, and what notification or escalation would prevent requests from being missed?

**Research limitation:** the 10 Dec session included 2 HR people and 2 employees, not a manager. The manager stories in §5 are workflow-derived hypotheses until a manager validates them. Do not retrospectively attribute quotes or findings to a manager.

### Mentor review and UAT (Fri 11 Dec)

**Mentor review (Rakshit, Fri 11 Dec)** of the PRD, flows and the running app, and **UAT with 3 people** on the live app the same day. What they asked for and what we did:

| # | From | Feedback | Decision | Status |
|---|---|---|---|---|
| 1 | UAT (3 testers) | Location should be read **only at check-in and check-out**, not the whole time the person is checked in | Auto check-out removed (decision-log #40), then brought back at the mentor's request with a rectangle and a one-minute wait (#47, row 8) | ↩ Superseded by #47 |
| 2 | UAT (3 testers) | Ask **permission for location** clearly | Consent sheet before the first check-in says exactly when location is read and who sees it; the phone's own permission is asked only on the tap; denied permission shows how to turn it on (AC-M1-04, AC-M1-05) | ✅ Done |
| 3 | UAT (3 testers) and mentor | **Improve the UI** | After go-live: testers to name the screens that felt off; PM prioritises them against daily-action tap counts | ⏳ Backlog (v1.1 polish) |
| 4 | UAT | 1:1 invites should carry the Teams link | Optional meeting link with **Join on Teams** (decision-log #41) | ✅ Done |
| 5 | Mentor | **Google login** | Continue with Google for any `@venxr.tech` account, no HR pre-registration needed; password kept as a fallback (decision-log #42, #46) | ✅ Done |
| 6 | Mentor | **Admin can add and change employees** | HR admin adds, edits, moves, deactivates and imports employees, and now manages roles the same as the super-admin (decision-log #44) | ✅ Done |
| 7 | Mentor | **Multi-tenancy**: let a company other than Venxr use the app | Out of scope for this release; designed as the v2 platform step (decision-log #45, §4 "Explicitly out") | ⏳ v2 |
| 8 | Mentor | **Rectangular geofence and instant check-out** when someone leaves the office | Four-corner rectangle per office; checked out about a minute after leaving, while the app is open (decision-log #47). This reverses #1 above, so the consent text says exactly when location is read | ✅ Done |

Six of the eight points are in the build; UI polish and multi-tenancy are planned, with reasons. The UAT testers' roles are recorded in the [UAT plan](uat-plan.md) §9; if none of them was a manager, the manager stories in §5 stay hypotheses.

**Inputs promised by HR** (plus what we asked the mentor for) (tracked in the [launch plan](launch-plan.md#1-inputs-we-need-from-hr--mentor)): office coordinates and radius, employee CSV, leave types and quotas, logo files, Supabase + Vercel account, and each tester's sign-in email (personal emails for now; decision-log #33).

## 3. Users
| Persona | Role in app | Daily job in the app |
|---|---|---|
| Employee | `employee` | Check in/out, apply leave/WFH, see status and balance |
| Manager (Team Lead → Dept Head → Business Head) | `manager` | Approve requests of direct and indirect reports, see who's in today, export attendance |
| HR | `admin` | Load employees and reporting lines, set leave balances, fallback approver, company-wide view |
| HR exec | `hr_exec` | Same rights as HR (decision-log #16); their regularisations go to HR |
| Super-admin (IT) | `super_admin` | An account, not a person: sets office geofences and roles, approves or rejects any request, but makes none and has no leave balance (decision-log #17) |
| Founder | any role + **Founder** mark | Decides and corrects HR's regularisations (decision-log #16) |

### Access matrix (final)
The brief's matrix (§3) is the starting point. Changes are in **bold**, with the reason for each.

| Capability | Super-admin | Admin (HR) | Manager | Employee | Change and why |
|---|---|---|---|---|---|
| Configure company, office geofences, roles | ✅ | — | — | — | Same. **Several offices allowed** (interview: "add new GPS coords") |
| Add / edit employees and reporting lines | ✅ | ✅ | — | — | Same. Only a super-admin can grant super-admin (stops HR promoting themselves) |
| **Set leave types, yearly quotas, WFH days per month, regularisations per month** | ✅ | ✅ | — | — | **New row.** HR owns the leave, WFH and attendance policy (interview). Includes **earned leave rules and removing a type** (decision-log #25) |
| Publish policy documents | ✅ | ✅ (and HR exec) | — | — | Same. **M6 is built** (decision-log #19): HR publishes, versions and withdraws PDFs; everyone reads them |
| Approve leave / WFH of direct and indirect reports | ✅ | ✅ **all requests, as fallback** | ✅ | — | **The direct manager decides first. Higher managers see the request when the direct manager is on leave that day. HR can act on any request. Nobody approves their own request. The founder's requests go to HR.** Covers "manager on leave" without multi-level approval |
| **Approve or correct regularisation** | ✅ everyone except their own | HR exec's, managers' and employees' | — | — | **New row** (decision-log #15, #16). By the person's role: HR's → **founder** or super-admin; HR exec's → HR or super-admin; managers' and employees' → HR, **HR exec** or super-admin. Managers aren't involved. Nobody does their own. Corrections keep the old sessions in the audit log |
| **Give HR exec rights, mark the founder** | ✅ | — | — | — | **New row** (decision-log #16). Same rule as HR admin rights |
| View team attendance and reports | ✅ | ✅ | Own team (direct + indirect) | **Own only** | Employees see their own history so they can spot missed punches |
| Mark attendance, apply leave / WFH, **regularise own day**, claim expenses | **—** | ✅ | ✅ | ✅ | **Regularisation added** (HR: "essential"). **The super-admin account makes no requests** (decision-log #17); it only approves |
| Award badges · Run appraisal cycle · Rate reports · Claim expenses · Self-review | as brief | as brief | as brief | as brief | Badges, expenses and **appraisal cycles** are built (once P0 was green) (decision-log #22, #27). HR (and HR exec) schedules and closes cycles but **sees progress only, not review content**; the direct manager rates; everyone self-reviews. The matrix applies as built |
| **1:1 meetings** | — | with own manager / direct reports | with direct reports and own manager | with own manager | **New row** (decision-log #28). Only the two people see a 1:1 |


## 4. Scope
**Rule:** a feature ships only if it works end to end on a real phone for every role that touches it.

| Pri | Module | Ships Friday? | Why |
|---|---|---|---|
| P0 | M0 Login, roles, profiles | ✅ (built) | Everything depends on knowing who the user is and who they report to |
| P0 | M1 GPS attendance **+ regularisation** | ✅ must-haves | The daily habit and part of the definition of done. HR called regularisation "essential", and it reuses the request/approval engine |
| P0 | M2 Leave + approval + in-app notifications **+ new-joiner proration** | ✅ must-haves | Part of the definition of done; replaces WhatsApp. Proration is HR policy |
| P0 | M3 WFH **+ monthly limit** | ✅ must-haves | Part of the definition of done; unlocks remote check-in; reuses M2's request engine. The limit is HR policy |
| P1 | M7 Org hierarchy | ✅ as a simple reporting tree | The data already exists, so it's cheap, and it makes the approval routing visible |
| P1 | M6 Policy centre | ✅ built; publishes Venxr's official leave and WFH policies (decision-log #19, #43) | Low risk; gives the leave, attendance, WFH and expense rules a home |
| P2 → built | M4 Badges (with appraisal evidence, decision-log #22), M5 Expenses (PDF proof, #31), M8 Appraisal (half-yearly cycles, #27) | ✅ Built on Fri morning, **after** every P0 flow was green. Expenses and badges have feature flags the super-admin can switch off in Admin; appraisal doesn't yet | Planned as design only (decision-log #1, #10). Once P0 passed its gates there was time left before go-live, so the next phase started early instead of after launch. The P0 rule still applies: if expenses or badges break during onboarding, they're switched off, not debugged live |
| P2 | M9 Goals / KPIs | ❌ Design only: flows and screens in [p2-designs.md](p2-designs.md) | Not daily and not needed Friday. Appraisal uses one overall rating until goals exist |
| Extra | Salary and payslips (decision-log #36) | ✅ Built by the PE | Not a brief module. Reason and visibility window to confirm with HR |

### Explicitly out (with reason)
| Item | Why it's out |
|---|---|
| Mock-GPS detection | A PWA can't detect it reliably |
| Multi-level approval for long leaves | One approver keeps the flow simple; skip-level covers absence |
| Carry-forward and encashment | Year 1 has no carry-forward to compute. **Company holidays are now supported** in Admin → Holidays; leave and WFH exclude configured holidays (decision-log #37) |
| Multi-tenancy (other companies on the same app) | Mentor's suggestion (decision-log #45). Today the data model is one company: a single settings row, no company id on any table, and Google sign-in fixed to `venxr.tech`. Making it multi-company means a company id on every table, row-level security by company, per-company settings, offices and Google domain, and a sign-up flow for a new company. That touches every query and security rule, so it waits until Venxr itself is using the app daily (§7) |
| Recurring WFH (e.g. every Friday) | The monthly limit covers the policy; recurring is a convenience for v2 |
| Team monthly attendance report with late flags | Each person sees their own monthly summary with late check-ins; a team/HR report is v2 |
| ~~Push notifications~~ | **Now built** as opt-in pop-ups (decision-log #30). On iPhone they need the app on the Home Screen |
| Chats | Not being built (decision-log #31); questions on a request go in its thread |
| Cancelling an approved request | Needs balance reversal plus manager notification; v2 |
| Shifts that cross midnight | Venxr works day shifts (assumption, HR to confirm) |

### Solution overview — what we will build and what each part solves

Venxr People is an installable, mobile-first PWA backed by Supabase. It combines an employee self-service experience with manager workflows and an HR/admin workspace. The modules below describe the product solution, not a claim that every item has the same priority or release status.

| Module / capability | What is built or specified | Problem it solves | Status / priority |
|---|---|---|---|
| **M0 — Identity, roles and profiles** | **Continue with Google** for any `@venxr.tech` account, which creates the employee on first sign-in (decision-log #42, #46), with email + password for people HR adds (#33), employee profiles, role-aware access, reporting lines and bulk employee import. | Removes duplicated employee records and ensures each person sees only the information and actions allowed for their role. | P0; built. |
| **M1 — Attendance** | Office geofences, consent-based GPS check-in, check-out, multiple sessions, live work-time counter, team attendance, export and HR regularisation. Location is read only on the Check in / Check out tap; automatic check-out was built, then removed after UAT (decision-log #40). | Replaces scattered attendance records and gives employees and HR a controlled way to correct missed/late punches. | P0; built. |
| **M2 — Leave** | HR-configured leave types and balances, full/half-day requests, weekday and holiday handling, new-joiner proration, earned leave, approval history and notifications. | Removes manual balance calculations and WhatsApp-based leave tracking. | P0; built. |
| **M3 — WFH** | Date-based WFH requests, monthly limit, manager approval and remote check-in only after approval. | Applies the WFH policy consistently while keeping attendance records complete. | P0; built. |
| **M6 — Policy centre** | HR uploads, versions, withdraws and republishes policy PDFs; employees search and read current policies. | Gives employees one source for the rules behind leave, attendance, WFH and expenses. | P1; built. |
| **M7 — Org chart** | Searchable reporting tree with profile links and admin-managed reporting lines. | Makes ownership, reporting relationships and approval routing understandable. | P1; built. |
| **M4 — Badges** | HR defines badges; managers/HR award them with a citation; employees nominate peers; profile/feed and leaderboard display recognition. | Makes employee recognition visible and supplies evidence for performance conversations. | P2 planned, then built after P0 was green. |
| **M5 — Expenses** | Employee claims with category, amount, date, description and photo/PDF proof; manager decision; HR marks approved claims paid and exports them. | Replaces receipt collection and reimbursement tracking through chats and spreadsheets. | P2 planned, then built after P0 was green. |
| **M8 — Appraisal** | Half-yearly FY cycles, selected participants, named 1–5 rating levels, employee self-review, manager review and HR close/progress view. | Structures periodic performance reviews while keeping review content private to the employee and management chain. | P2 planned, then built after P0 was green. |
| **M9 — Goals / KPIs** | Goal setting with employee-manager agreement, weightage and progress updates, carried into appraisal. | Would connect ongoing performance goals to the appraisal outcome. | P2; design only, not built. |
| **Additional workflows** | 1:1 scheduling between a manager and direct report, with an optional Teams link (decision-log #41); Admin-managed salary and payslips with employee-only visibility during the configured window. | Supports structured manager conversations and a limited employee self-service view of compensation documents. | 1:1s built; salary/payslips are an extra PE-built module pending HR confirmation. |

**Priority note:** the brief ranks M4 Badges and M5 Expenses as P1 and M8/M9 as P2. We kept all four as design-only P2 so the Friday definition of done got the time (decision-log #1, #10), then built M4, M5 and M8 once every P0 gate was green.

**Explicit product boundary:** Chats are not part of this release. Questions about a request stay in that request's thread. M9 goals/KPIs remain design-only; appraisal therefore uses one overall rating rather than per-goal ratings. Salary/payslips were added by engineering rather than the original brief and must not be treated as a confirmed payroll system.

### Dependency flow

The delivery order follows `docs/IMPLEMENTATION_MAP.md`. The important dependencies are:

```text
S0 live environment, database, CI and deployment
└── M0 identity, roles, employee records and reporting lines
    ├── S1 offices + location consent
    │   └── S2 GPS attendance / check-in / check-out
    │       ├── S5 WFH remote check-in (also requires approved WFH from S4)
    │       └── S7 team attendance and CSV (also uses role/reporting data)
    ├── S3 leave types, balances, proration and WFH policy
    │   └── S4 shared request + approval + notification foundation
    │       ├── M2 leave requests
    │       ├── S5 WFH requests + remote check-in (with S2)
    │       └── S6 regularisation (same request foundation, role-specific HR routing)
    ├── S8 org chart (uses the employee reporting structure)
    ├── S9 policy centre (independent of attendance/request processing)
    ├── M4 badges → badge evidence can appear in M8 appraisal
    ├── M5 expenses (employee identity/roles + proof storage + approval/payment flow)
    └── M8 appraisal (identity + reporting chain; badge evidence is an input)

M9 goals / KPIs ── future dependency into a later goal-based M8 appraisal
```

**Dependency rules:** M0 is foundational because permissions and manager relationships determine routing. Attendance needs office configuration and location consent before check-in can be enabled. Leave setup precedes request submission because balances and limits must be known. S4 is the shared request backbone reused by leave, WFH and regularisation. The WFH remote check-in path requires both the attendance capability and an approved WFH request. Team views depend on attendance data plus the reporting tree. The policy centre can be delivered independently once identity and storage are available.

### Design and engineering ownership — how work moves from problem to release

The current team has two named delivery owners: **Nahush Kale (Product Manager)** and **Harshal Nimje (Product Engineer)**. There is no separate designer listed in the team metadata, so design-representative responsibilities are currently PM-owned. If a dedicated designer joins, that person should take over the design tasks below without changing the approval gates.

| Work area | Design / product representative — Nahush (current owner) | Engineering representative — Harshal (PE) | Handoff / completion evidence |
|---|---|---|---|
| Discovery and framing | Interview employees and HR; record actual findings; identify manager assumptions; define the problem, users and measurable outcomes. | Join discovery where technical constraints affect the problem; flag feasibility, privacy and platform limits early. | Problem statement, evidence log, personas and prioritised objectives. |
| Requirements | Own PRD, scope, user stories, access matrix, business rules and acceptance criteria. | Review requirements for feasibility, data/security implications and implementation dependencies; raise unresolved questions before build. | Agreed PRD and testable acceptance criteria; scope changes recorded in `decision-log.md`. |
| UX and interaction design | Own information architecture, navigation, user flows, screen hierarchy, copy and Figma review; cover empty, loading, error and success states. | Review technical constraints, mobile/PWA behavior, permissions and data needs before visual design is treated as final. | FigJam flow + Figma screens + component/state notes linked from the PRD. |
| Technical design and build | Confirm the design covers the acceptance criteria and prioritise trade-offs. | Own schema/migrations, RLS and database functions, server-side validation, application code, integration and feature flags. | A vertical slice: database → server rules → screen → automated checks. |
| Verification | Write/maintain scenarios, run role-based UAT, check tap counts and phone usability, record defects and user feedback. | Add unit and SQL/RLS tests, typecheck/lint/build, CI, preview deployment and technical smoke tests. | Test evidence, preview URL, passed gate and resolved/accepted defect list. |
| Release and learning | Confirm scope, user readiness, guide, onboarding and go/no-go with the mentor/HR. | Deploy only after gates pass; apply migrations in order, verify health/logs, retain rollback target and monitor. | Production sign-off, release record, adoption metrics and retro actions. |

**End-to-end workflow:**
1. **Discover:** PM interviews users and records source, date, role and confidence for each finding. Unvalidated assumptions stay labelled as assumptions.
2. **Define:** PM converts evidence into a problem statement, objective, persona, user story, priority and acceptance criteria. PE reviews feasibility and dependencies before scope is committed.
3. **Design:** PM creates the navigation map and task flows, then screen designs in Figma. Design review checks mobile layout, accessibility, permissions, empty/error/loading states and whether the user's task can be completed with minimal steps.
4. **Handoff:** PM links the relevant flow, screen and acceptance-criteria IDs in the implementation ticket. PE confirms data fields, API/RPC behavior, authorization, migration impact and tests; unresolved questions go back to PM before implementation.
5. **Build vertically:** PE completes database/migration and server-side controls first, then the UI and unit/SQL tests. Work is delivered one slice at a time; unfinished features remain behind feature flags.
6. **Verify:** CI and database tests pass; PM and PE validate the preview on Android and iPhone using the relevant role accounts; UAT feedback is logged and prioritised.
7. **Release and learn:** deploy in the approved window, run the production smoke test, switch on the feature flag only after the gate passes, monitor, and compare adoption/quality metrics with §7.

**Decision rights:** PM owns the user problem, scope, priority, acceptance criteria and UX sign-off. PE owns technical architecture, implementation details, database/security enforcement, test automation and deployment safety. Material changes to scope, permissions, policy or user-visible behavior require both owners to agree and be recorded in the decision log.

## 5. User stories
Full Given/When/Then criteria are in [acceptance-criteria.md](acceptance-criteria.md).

### Persona-level stories (discovery-informed; detailed module stories follow)

**Employee — interview-confirmed persona (2 interviews):**
- As an employee, I want to install the app and sign in with my Venxr Google account, so I can use one place for everyday HR actions.
- As an employee, I want to check in and out with clear location feedback and see my hours, so my attendance is recorded without asking HR to reconcile a spreadsheet.
- As an employee, I want to see leave balances before applying, request full or half days, request WFH within policy and track each decision, so I do not need to chase people on WhatsApp.
- As an employee, I want to request a correction for a missed/late punch and be notified when HR decides, so my attendance history can be fixed transparently.
- As an employee, I want to read current policies, update my own profile photo and access only my own personal/review/pay information, so I can self-serve without exposing other employees' data.

**Manager — workflow-derived persona (not interviewed in the initial discovery session; validate in UAT):**
- As a manager, I want to see today's team status and attendance history, so I can plan work and answer who is available.
- As a manager, I want to approve or reject my reports' leave, WFH and expense claims with the relevant context, so requests do not remain in chat threads.
- As a manager, I want requests to move to an eligible higher manager or HR when I am unavailable, so the employee is not blocked by my absence.
- As a manager, I want a searchable org tree, team leave calendar, CSV export and appraisal views for my reporting chain, so I can manage my team consistently.
- As a manager, I want to schedule a private 1:1 with a direct report (with a Teams link both of us can join from, decision-log #41) and recognise colleagues with evidence-backed badges, so regular conversations and recognition are visible.

**HR / HR executive — interview-confirmed persona (2 HR interviews):**
- As HR, I want to import and maintain employee records and reporting lines, so the directory and approval chain remain accurate.
- As HR, I want to configure offices, leave types, quotas, proration, earned leave, holidays, WFH and regularisation limits, so the app enforces policy instead of relying on monthly manual calculations.
- As HR, I want to review/correct attendance and act as the appropriate fallback approver, so attendance records are usable for operational and payroll processes.
- As HR, I want company-wide request, expense and attendance views, CSV exports, policy versioning and appraisal-cycle controls, so I can administer the process from one workspace.
- As HR, I want to see appraisal completion progress without reading private review content, so I can manage cycle completion while protecting confidentiality.

**Interpretation:** these persona-level stories summarise the role needs; the module-specific stories below remain the detailed product requirements. Manager stories are hypotheses from the brief and current workflows until a manager interview confirms or changes them.

### Module stories

**M0 Login & profiles (built)**
- As an employee, I sign in with **Continue with Google** using my `@venxr.tech` account, even if HR hasn't added me yet; I start as an Employee with no manager until HR completes my profile (decision-log #42, #46). Without one, I sign in with the email HR registered and a password; HR gives me a temporary one and I choose my own at first sign-in (decision-log #33).
- As anyone, I see my profile: name, photo, designation, department, manager, joining date. As an employee, I can add, change or remove my own square profile photo (decision-log #38).
- As HR, I bulk-load employees from a CSV.

**M1 Attendance**
- As an employee in the office, I check in with one tap and see my minutes worked live.
- As an employee, I check out from anywhere.
- As an employee with approved WFH today, I check in from anywhere.
- As a manager, I see my team's attendance for any date and export it to CSV.
- As an employee, I'm asked for location consent once. Location is read when I tap, and while I'm checked in at the office with the app open, so I'm checked out automatically about a minute after I leave the office area (decision-log #47).
- As a super-admin, I draw each office as a rectangle by entering its four corners, as tightly around the building as possible (decision-log #47).
- As a super-admin, I set the office location and radius, and can add more offices.
- As an employee who forgot to check in or out, or checked in late, I ask HR to correct that day (regularisation), up to the monthly limit.
- As HR, I approve or reject a regularisation, and the day's minutes update.
- As HR, I correct any employee's past day directly when they couldn't or didn't ask, and they're notified.
- As HR, I set how many regularisations each person can ask for per month.
- As anyone, I tap a date on the Home calendar and the day panel opens in view with everything on that day: status (present, on leave, WFH, missed punch…), sessions and hours, leave/WFH, attendance fix, expenses and birthdays (decision-log #20).

**M2 Leave**
- As HR, I set leave types and yearly balances. New joiners automatically get a prorated balance.
- As HR, I remove a leave type nobody should use any more; past requests keep their history (decision-log #25).
- As HR, I set up **earned leave**: X days per N days worked, up to M a year (default 1 per 30, max 12). As an employee, my earned balance grows as I work and the Leave screen shows how close I am to the next day (decision-log #25).
- As an employee, I apply for a full or half day with a reason and see my balance before I submit.
- As a manager, I approve or reject with a comment.
- As an employee, I see the status and history of my requests and get notified when the status changes.
- As a manager, I see a team leave calendar.
- As HR, I add, rename or remove company holidays; as an employee or manager, I see holidays on the Home calendar, and leave/WFH requests exclude configured holidays (decision-log #37).
- As anyone, Home shows a **pending approvals banner** for my role: an employee sees their own open requests; a manager also sees what's waiting for their decision; HR sees what's waiting for HR (including attendance fixes, claims to pay and requests still waiting on managers); the super-admin account sees only what's waiting (decision-log #20, #24).

**M3 WFH**
- As an employee, I request WFH for one or more dates with a reason.
- As a manager, I approve or reject it.
- As HR, I set how many WFH days a month each employee gets.
- As a manager, I see who is in the office, WFH or on leave today.
- As anyone, I tap **Company today** on Home to see who is in the office, WFH, on leave or not checked in (everyone, or just my team), and every linked person carries a status dot with a legend (decision-log #21, #23).

**M5 Expenses (built once P0 was green)**
- As an employee, I claim an expense with category, amount, date, what it was for and a receipt photo or PDF (up to 5 MB), and follow it Submitted → Approved → Paid (or Rejected with the reason).
- As a manager, I approve or reject my reports' claims, with the same routing as leave.
- As HR, I see all claims filtered by month and status, export them to CSV and mark approved ones paid.

**Salary and payslips (built by the PE, decision-log #36)**
- As HR, I keep each person's salary and upload their payslips in the Admin console.
- As an employee, I see my own salary and payslips from the 25th to the 5th of the month.

**M4 Badges (built once P0 was green)**
- As HR, I create badges in Admin → **Create Badges**.
- As a manager or HR, I give a badge with a citation from **Award badges**; as an employee I suggest one from **Nominate for badge** (decision-log #26); it shows on the person's profile and in the company-wide feed.
- As anyone, I can view the monthly badges leaderboard, including ties and earlier months (AC-M4-06).
- As anyone, my badges from the half under review appear in my appraisal as evidence; a manager sees them when opening a report's appraisal (decision-log #22, #27).

**M8 Appraisal (built once P0 was green)**
- As HR, I schedule an appraisal cycle for a half of the financial year (H1 Apr–Sep, H2 Oct–Mar), choose everyone or selected departments, set the review week or month (≤31 days), and name the five 1–5 rating levels. Participants are fixed once anyone starts a review; rating names can change until the cycle closes. Everyone in the cycle is notified and sees the window on their calendar. I can extend or close the cycle and follow submission progress (decision-log #27, #39).
- As an employee, I write my self-review (1–5 and a few lines) in the window; I see my manager's rating once HR closes the cycle.
- As a manager, I review each direct report after their self-review, and I can read the appraisals of everyone below me. Nobody else can.

**1:1 meetings**
- As a manager, I ask a direct report for a 1:1 at a date and time; as an employee I can ask my manager. When the other person accepts, it's on both our calendars (decision-log #28). Either of us can attach a Microsoft Teams link, and both see a **Join on Teams** button (decision-log #41).

**Notifications**
- As anyone, I only ever see my own notifications; birthday notices come from my own team (decision-log #29).
- As anyone, I can turn on pop-ups; tapping one opens the app on that item (decision-log #30).

**M7 Org (P1)**
- As anyone, I browse and search the reporting tree, and tapping a person opens their profile.

**M6 Policies (P1, built)**
- As HR (or HR exec, super-admin), I upload a PDF with title, category, summary and effective date. A new upload replaces the current version and keeps the old one.
- As an employee, I browse, search and filter policies by category, and read them in the app (or full screen).
- As HR, I withdraw a policy (hidden from employees, history kept) and can publish it again.
- Published policies: Venxr's official Employee leave policy and Work from home (WFH) policy (the demo starter set was removed). Employees can only read them; HR uploads new versions as needed.

## 6. Rules and edge cases
**Approval routing**
- The approver is the direct manager. If the direct manager is on approved leave that day, anyone higher in the chain (`is_in_chain`) can approve. HR admin can always approve as a fallback.
- Someone with no manager (the founder) has their requests approved by HR admin.
- Nobody can approve their own request, including admins. This is enforced in the database.
- A rejection needs a comment. Approval deducts the balance; rejection and cancellation don't change it.
- Only pending requests can be cancelled.

**Leave and WFH days**
- Day count = weekdays only (Mon–Fri), skipping company holidays. A half day is 0.5 and is marked first half or second half.
- You can't submit a request that's bigger than your balance. The form shows "You have 1.5 days of Casual left".
- Overlapping requests are blocked, and the error names the existing request. Exception: half-day leave plus half-day WFH on the same date is allowed.
- Company holidays (decision-log #37): HR keeps the list in Admin → Holidays. Leave and WFH skip them like weekends, and a request covering only weekends and holidays is refused. Adding a holiday doesn't change requests already made for that day; HR is told how many people it affects.

**Attendance**
- Check-in is allowed only if the person is inside the office area (rectangle, or radius) **and** GPS accuracy is ≤ 100 m, or if there's approved WFH for today. The server checks this too, not only the phone.
- Check-out works from anywhere. You can have several sessions a day; the day's total is the sum of them.
- A session still open at 23:59 is closed as a **missed punch** worth 0 minutes and flagged for the manager. The employee fixes it with a regularisation.
- If location permission is denied, the app shows how to turn it on, and check-in stays disabled.
- Location (lat, long, accuracy) is stored only at check-in and check-out. Consent is recorded in `employees.location_consent_at`.
- **Office area** (decision-log #47): four corners forming a rectangle (90° ± 12°), or a centre and radius for offices without corners. Check-in allows up to 30 m of GPS error at the edge.
- **Automatic check-out** (decision-log #47, reverses #40): while an office session is open **and the app is open**, the phone watches location. After **60 seconds** clearly outside every office (beyond the GPS error) it checks the person out at the time they left, tagged *Auto out*; the server re-checks and refuses anything under 50 s. WFH sessions are never auto-closed. Nothing is read while the app is closed; a locked phone is checked out when the app is next opened.

**Regularisation**
- The employee picks a past date (up to 14 days back), enters the actual check-in and check-out times and a reason, and submits it. Managers aren't involved (decision-log #15).
- **Who decides (and can correct), by the person's role** (decision-log #16): HR → the **founder** or the super-admin; HR exec → HR or the super-admin; manager or employee → HR, an HR exec or the super-admin. Everyone who can decide is notified. Nobody decides or corrects their own day.
- It covers a missed check-in, a missed check-out (missed punch), and checking in late because they forgot to tap on arrival.
- On approval, that day's sessions are replaced by one session with the given times, tagged **Regularised** (visible to the manager and HR). Rejection leaves the day unchanged.
- One pending regularisation per date. Today and future dates aren't allowed. A date with approved full-day leave isn't allowed.
- **Monthly cap:** HR sets how many regularisations one person can ask for per month (default 3; blank = no limit). Pending and approved requests count, by the month of the day being fixed. Over the cap: "You've used all 3 regularisations for December. Ask HR if this day still needs fixing."
- **HR correction:** from Attendance → Team attendance (a past date in the last 14 days) whoever may decide for that person (rule above) taps **Correct** on them, enters the times and a reason, and saves. The day is replaced the same way, the employee is notified, and the correction shows in their history as *By HR*. It doesn't count toward the employee's cap. A pending request for that day is closed. HR can't correct their own day, a day before the person joined, or a full-day leave day. The replaced sessions are kept in the audit log.

**Leave balances** (decision-log #17)
- Every active employee except the super-admin account gets a balance for each active leave type automatically: **Casual 12** and **Sick 10** a year by default. HR changes the numbers (or adds types) in Leave & WFH setup, and balances update at once; days already used never change.
- Balances are created when HR adds, edits, imports or reactivates someone, and when anyone opens Leave (covers new joiners and the new year).

**Earned leave** (decision-log #25)
- An earned leave type has a rule: **X days per N days worked**, capped at the type's yearly maximum. Default: **Earned, 1 day per 30 days worked, up to 12 a year**. Not prorated; it starts at 0 each year.
- A worked day is a date with a completed or corrected (regularised) session with minutes. Leave days, missed punches and 0-minute sessions don't count.
- The balance updates automatically after every check-out and regularisation, and whenever balances are recalculated.

**Removing a leave type** (decision-log #25)
- Refused while any request of that type is pending. With no request history the type is deleted; otherwise it's archived: hidden from forms and balances, past requests keep the name, unused balances are removed, and the name can be reused.

**Leave proration for new joiners** (HR rule, interview #5)
- Yearly balance ÷ 12 = monthly accrual. In the joining year, the joining month counts as a **full month if the joining date is on or before the 15th**, and **half a month if after the 15th**. Every later month in the year counts as full. Result rounded down to the nearest 0.5 day.
- Example (Casual 12/yr): joins 10 Jul → 6 months → **6 days**. Joins 20 Jul → 0.5 + 5 → **5.5 days**.

**WFH limit**
- HR sets the number of WFH days per employee per calendar month (one company-wide number). Pending and approved days count toward it. A request that goes over is blocked: "You have 1 WFH day left in December". A half day counts as 0.5.

### Cross-module edge cases and validation checklist

The rules above are the product behavior already specified in this PRD. The table below separates cases already covered by the rules/acceptance criteria from additional cases that should be explicitly exercised during UAT or confirmed with the PE before calling the release complete.

| Scenario | Expected behavior | Coverage |
|---|---|---|
| Duplicate employee email, unknown manager or reporting loop in a CSV | Reject the complete import and report the offending row; do not partially import employees. | Defined and tested (M0). |
| A `@venxr.tech` person signs in with Google before HR added them | They're created as an Employee with no manager; their requests go to HR until HR sets the manager. HR sees them in the employee list and completes the profile. A leaver's account must be deactivated by HR, or they can sign in again while their Google account is live. | Defined (decision-log #46); **HR follow-up in launch plan §5; covered by UAT-001.** |
| Employee has no manager / founder submits a request | Route to HR; never leave the request without an eligible approver. | Defined (approval rules / decision log). |
| Direct manager is on approved leave | Allow the next manager up the chain or HR fallback; do not allow self-approval. | Defined and tested. |
| Manager/reporting line changes while a request is pending | Re-check authorization against the current reporting chain at decision time; retain who decided and when. Confirm whether the existing implementation follows this rule. | **Validate with PE / add regression test.** |
| Employee is deactivated or their login is no longer linked | Prevent new authenticated actions and prevent access to employee data after the session is refreshed/revoked; retain historical records for audit. | **Add UAT/security test.** |
| User taps Check in twice, refreshes during submission or retries after a network timeout | Never create two simultaneously open sessions; show the actual server state rather than inviting a duplicate retry. | One-open-session rule is defined; retry/idempotency UX needs UAT. |
| Two check-out taps (or a check-out and the 23:59 missed-punch close) land at nearly the same time | Close the session at most once; show one final state. Automatic check-out no longer exists (decision-log #40), and the database refuses new auto check-outs (`0029`). | One-close rule is defined; **keep a race-condition regression test with PE.** |
| Employee leaves the office without tapping Check out (app open, backgrounded or closed) | Location is read only on the Check in / Check out tap, so nothing happens until 23:59, when the session becomes a missed punch worth 0 minutes; the employee fixes it with a regularisation. Past sessions keep their *Auto out* tag. | Defined (decision-log #40, replacing #34; AC-M1-08, AC-M1-14, AC-M1-29 retired). |
| GPS permission denied, inaccurate reading or outside all office geofences | Explain how to enable location or improve accuracy; refuse check-in without creating a session. Check-out remains available from anywhere. | Defined and tested. |
| Employee is on approved WFH but also has an office session open | Prevent a second open session; use the approved WFH mode only for the relevant work date. | **Verify exact state transition in UAT.** |
| Leave/WFH range contains only weekends and holidays | Reject it as zero chargeable days; if it contains working days, skip weekends and configured holidays in the preview and saved request. | Defined and tested (decision-log #37). |
| HR adds a holiday after leave/WFH has already been requested or approved for that date | Do not silently change or refund existing requests. Tell HR how many people are affected; HR coordinates cancellation/reapplication. | Defined (decision-log #37). |
| Full-day leave overlaps another request; half-day leave overlaps half-day WFH | Block conflicting overlaps and name the existing request; permit only the stated half-day leave + half-day WFH combination. | Defined and tested. |
| Two approvers attempt to approve the same request at once | Only one decision succeeds and the balance is deducted once; the other sees that the request is no longer pending. | Defined in implementation/AC; keep as regression test. |
| Leave type is removed while requests are pending or history exists | Refuse removal while pending requests exist; delete only if unused, otherwise archive and preserve historical request names. | Defined (decision-log #25). |
| Expense receipt is an unsupported file or exceeds 5 MB; upload is interrupted | Reject unsupported/oversized files with a clear message; a failed upload must not create an apparently complete claim without proof. | File cap is specified; **confirm interrupted-upload behavior in UAT.** |
| Shared phone receives notifications for different signed-in users | Bind the push device to the latest signed-in account, remove the subscription on sign-out and deliver each pop-up only to its recipient. | Defined (decision-log #29–#30). |
| Appraisal participant list is edited after a review has started | Lock participant membership once any review has started; preserve submitted reviews and rating history. | Defined (decision-log #39). |
| HR opens appraisal content or an employee opens a colleague's appraisal/payslip | HR sees progress only; employees see only their own private review and payslip; managers see only their reporting chain's appraisals. | Defined and enforced by role/RLS rules. |
| 1:1 is declined or cancelled | Decline/cancellation must not create or leave an accepted calendar event; only the two participants can see the meeting. | Visibility and cancellation are defined; **confirm decline and calendar cleanup on phones.** |
| A user opens salary/payslip on the 24th, 25th, 5th or 6th | Enforce the configured 25th–5th visibility window using IST consistently; never expose another employee's payslip. | Defined in AC-M0-08; **boundary-date UAT required.** |

**Release rule:** a case marked “Validate” is not automatically a confirmed defect or a confirmed feature. The PM records the UAT result; the PE adds a unit/SQL regression test when the behavior is security-sensitive, stateful or vulnerable to race conditions. Any change to the intended policy is captured in `decision-log.md` before implementation.

## 7. Success metrics
**Friday (definition of done):** ≥10 employees from ≥2 teams installed; each has checked in by GPS; ≥1 leave or WFH request raised and approved end to end; real office location and reporting lines loaded.

**First month:**
| Metric | Target |
|---|---|
| Employees checking in on a workday (week 2+) | ≥ 80% |
| Leave/WFH requests made in the app instead of WhatsApp | 100% |
| Median time from request to decision | < 24 h |
| Missed punches as a share of attendance days | < 5% |

## 8. Assumptions and open questions
| # | Question | Owner | Answer |
|---|---|---|---|
| 1 | Leave types and yearly quotas (Casual / Sick / Earned?) | HR | **Casual 12, Sick 10** a year; **Earned 1 per 30 days worked, max 12**. HR can change them (decision-log #17, #25) |
| 2 | Office coordinates and radius | HR / super-admin | Promised in interview; awaiting |
| 3 | Are there shifts or night work? | HR | Assumed none |
| 4 | Does WFH have a monthly limit? | HR | **Yes**, limited days. Awaiting the number |
| 5 | Which two teams onboard first on Friday? | Mentor | |
| 6 | Does proration apply to every leave type or only some (e.g. not Sick)? | HR | Assumed all fixed types; earned leave isn't prorated |
| 7 | How far back can someone regularise? | HR | **14 days**, with a monthly cap (decision-log #15) |
| 8 | Which email does each person sign in with until Venxr emails exist? | HR / PM | **Google with their `@venxr.tech` account**, no pre-registration needed (decision-log #42, #46); password for anyone HR adds (#33). HR sets the manager, department and joining date for people who signed themselves up |

## 9. Revision history
| Version | Date | Changes |
|---|---|---|
| v1 | Thu 10 Dec 2026 | First draft after the interviews |
| v1.1 | Fri 11 Dec 2026 | Product objectives (§1); persona-level research synthesis with manager needs marked as **unvalidated hypotheses**, since no manager was interviewed (§2); holiday calendar moved out of "Explicitly out" because it's built (decision-log #37); solution overview, dependency flow and PM/PE ownership (§4); persona-level stories (§5); profile photo, holidays, leaderboard, appraisal participants and 5 MB receipt stories; cross-module edge-case checklist (§6). Auto check-out rows reflect its removal after UAT (decision-log #40) |
| v1.2 | Fri 11 Dec 2026 | Mentor review and UAT (3 testers) recorded in §2 with the decision on each point; multi-tenancy added to "Explicitly out" as v2 (decision-log #45); Google sign-in (#42; any `@venxr.tech` account since #46), HR admin employee management (#44) and official policies (#43) reflected |
| v1.3 | Fri 11 Dec 2026 | Rectangular office geofence and automatic check-out about a minute after leaving (decision-log #47, reverses #40): mentor table row 8, M1 stories, attendance rules |
