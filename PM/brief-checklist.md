# Build checklist against the brief

Every requirement in the brief's §3 (users and access levels), §4 (modules M0–M9) and §5 (definition of done), checked against what's built on `main`, and rated. The goal is a good working app, not every module, so the useful column is **To make it a 5**.

**As of:** Fri 11 Dec 2026, after migration 0029 (0028: photo upload, holidays, leaderboard, appraisal participants and rating names, full PDF on iPhone; 0029: auto check-out removed and 1:1 meeting links after UAT, decision-log #40–#41) · **Brief:** *Venxr Internship Assignment HR App v1.3*

## How to read it

**Rating**
- **5:** built, enforced on the server, covered by automated checks, edge cases handled.
- **4:** built and works, with a small gap or a deliberate, logged difference from the brief.
- **3:** partly built, or built but unproven.
- **2:** a stand-in or a small piece only.
- **1:** not built.

**Proof** says how it's checked:
- **DB:** a database check in `supabase/tests/` (role and RLS rules; run by `npm run test:db`).
- **unit:** a unit test (`npm test`).
- **code:** read in the code only.

Nothing here has been confirmed on a phone by Claude. Phone checks are the PM's (see [TESTING.md](../docs/TESTING.md)), and any phone result should overrule a rating.

## Summary

| Area | Brief priority | Must-haves done | Avg rating (must-haves) | Stretch done |
|---|---|---|---|---|
| §3 Users and access levels | — | 11 / 11 | **4.7** | — |
| M0 Roles, login, profiles | P0 | 3.5 / 4 | **4.3** | 1 / 2 (partly) |
| M1 GPS attendance | P0 | 6 / 6 | **4.8** | 3 / 4 (auto check-out back, #47) |
| M2 Leave | P0 | 5 / 5 | **4.8** | 1 / 3 |
| M3 WFH | P0 | 4 / 4 | **5.0** | 1 / 2 |
| M4 Badges | P1 | 3 / 3 | **5.0** | 3 / 3 |
| M5 Expenses | P1 | 4 / 4 | **5.0** | 0 / 3 |
| M6 Policy centre | P1 | 3 / 3 | **5.0** | 0 / 2 |
| M7 Org hierarchy | P1 | 3 / 3 | **5.0** | 0 / 2 (one partly) |
| M8 Appraisal | P2 | 3 / 3 | **4.7** | 0 / 3 |
| M9 Performance (goals) | P2 | 0 / 3 | **1.0** | 0 / 3 (1:1s partly) |
| §5 Definition of done | — | needs the PM's check | — | — |

**Read-out:** the P0 modules (M0–M3) are strong, all four P1 modules are built, and M8 is new. Sign-in now meets the brief with **Continue with Google for any `@venxr.tech` account** (decision-log #42, #46), live on the production site. Next comes **getting real people on it**: the definition of done in §5 is about adoption, and the app can't prove that by itself. M9 is the only module not started, and the brief allows leaving it.

---

## §3 Users and access levels

The brief allows the PM to change the matrix "but must say why". Each difference below is logged in the decision log.

| # | Capability (brief) | Brief: SA · HR · Mgr · Emp | As built | Rating | Proof | Notes / to make it a 5 |
|---|---|---|---|---|---|---|
| A1 | Four access levels enforced on the server, not only hidden | — | Row-level security and checks inside each database function; the UI only mirrors them | **5** | DB (28 check files) | — |
| A2 | Managers at several levels; approvals follow the reporting line | — | Any depth of reporting chain; the direct manager decides, the next manager up when they're on leave, HR as fallback; nobody approves themselves; reporting loops refused | **5** | DB | — |
| A3 | Configure company, office geofences, roles | ✓ · — · — · — | Offices and feature switches: super-admin only; several offices. **Roles: HR admin as well** (gives or removes HR admin / HR exec rights, marks the founder; decision-log #44) | **4** | DB | Deliberate, logged difference: the brief gives roles to the super-admin only |
| A4 | Add / edit employees and reporting lines | ✓ · ✓ · — · — | Same, plus HR exec. Add, edit, move, deactivate, CSV import. HR admin has the super-admin's full set, including roles and the founder (decision-log #44); HR exec sets employee/manager only | **5** | DB, unit | — |
| A5 | Publish policy documents | ✓ · ✓ · — · — | Same, plus HR exec | **5** | DB | — |
| A6 | Approve leave / WFH / expenses of direct & indirect reports | ✓ · ✓ · ✓ · — | Direct manager first; indirect managers step in only when the direct one is on leave; HR any (decision-log #3) | **4** | DB | Deliberate: one approver per request avoids two managers deciding at once. A 5 would let any manager above decide (brief wording) |
| A7 | View team attendance and reports | ✓ · ✓ · own team · — | Same; employees see only their own; Company today shares status only (no times or places) | **5** | DB | — |
| A8 | Award badges (employees nominate) | ✓ · ✓ · ✓ · nominate | Same; the menu says Award badges / Nominate for badge by role | **5** | DB | — |
| A9 | Run appraisal cycle (create, open, close) | ✓ · ✓ · — · — | Same (and HR exec). HR picks the participants (everyone or some departments) and names the ratings; HR sees progress, not review content (decision-log #27, #39) | **5** | DB | — |
| A10 | Rate reports in appraisal | — · — · ✓ · — | The **direct manager** rates; managers higher up can read but not rate | **4** | DB | A 5 would add skip-level reading on a separate view, or rating by any manager above |
| A11 | Mark attendance, apply leave/WFH, claim expenses, self-review | ✓ · ✓ · ✓ · ✓ | Everyone except the **super-admin account**, which only approves (decision-log #17: it's a shared admin login, not a person) | **4** | DB | Logged change. Fine as long as the founder/CEO has a normal account |

---

## M0 Roles, login & employee profiles (P0)

| # | Requirement | Built | Rating | Proof | To make it a 5 |
|---|---|---|---|---|---|
| M0-1 | Login with Venxr email (OTP or Google sign-in) | **Continue with Google, limited to `@venxr.tech`**; a first sign-in creates the employee if HR hadn't (role Employee, no manager). Other domains and deactivated people are refused (decision-log #42, #46). Email + password stays for people HR adds (#33) | **4** | unit, DB, code | Confirm on a phone (Android app and iPhone). HR completes self-signed-up profiles (manager, department, joining date); move existing personal-email records to `@venxr.tech` with `npm run emails:switch` so people don't end up with two accounts |
| M0-2 | Four access levels on the server | See A1 | **5** | DB | — |
| M0-3 | Profile: name, photo, designation, department, manager, joining date | All fields shown, with manager, reports, badges and today's status. **Add / change / remove my photo** on My profile (cropped to a square, shown on every screen; decision-log #38) | **5** | DB, unit | Confirm the upload on a phone camera photo |
| M0-4 | Bulk add employees (CSV or seed) | CSV import in Admin and a script; validates duplicates, unknown managers and loops; safe to run again | **5** | unit, DB | — |
| M0-S1 | *Stretch:* self-serve profile edits with HR approval | Not built | **1** | — | Reuse the request engine for a "profile change" request |
| M0-S2 | *Stretch:* audit log of admin actions | Changes are written to an audit table by database triggers; there's no screen to view it | **3** | code | Admin → Audit log page (read-only, filter by person) |

## M1 GPS attendance (P0)

| # | Requirement | Built | Rating | Proof | To make it a 5 |
|---|---|---|---|---|---|
| M1-1 | Super-admin sets office location(s) and radius | Map editor; several offices | **5** | DB | — |
| M1-2 | Check-in only inside the geofence; check-out anywhere | Checked on the server; accuracy limit 100 m; clear refusal messages | **5** | DB, unit | Confirm on 2–3 real phones indoors (accuracy varies) |
| M1-3 | Live counter, hours:minutes | Live on Home and Attendance | **5** | unit | — |
| M1-4 | Approved WFH allows check-in anywhere | Server allows remote check-in on approved WFH days | **5** | DB | — |
| M1-5 | Manager: team attendance any day + CSV | Attendance → Team: any date, direct and indirect reports, CSV | **5** | DB | — |
| M1-6 | Location only at check-in/out, with consent | Consent sheet, withdrawable. Location is **stored** only at check-in/out; it's also **read** while checked in at the office with the app open, for auto check-out (decision-log #47). The consent text and settings card say so | **4** | DB, code | Goes beyond a strict reading of "only at check-in/out"; disclosed and logged. The mentor asked for it |
| M1-S1 | *Stretch:* auto check-out | Four-corner **rectangle** per office; checked out **60 s** after leaving it (server allows 50 s), at the time they left, tagged *Auto out*; GPS error allowed at the edge; WFH never auto-closed; 23:59 missed punch remains (decision-log #47, `0031`) | **4** | unit, DB | A PWA can't watch in the background: a locked phone is checked out when the app is next opened. Confirm the timing on 2 phones (UAT-007) |
| M1-S2 | *Stretch:* mock / fake GPS detection | Not built (a PWA can't detect it reliably) | **1** | — | Needs a native app; leave out |
| M1-S3 | *Stretch:* regularisation for a missed punch | Built and promoted to P0: HR decides by role, 14-day window, monthly cap, HR direct correction, audit kept | **5** | DB | — |
| M1-S4 | *Stretch:* monthly summary and late-arrival flags | Each person's own monthly summary with late check-ins (after 10:30) | **3** | unit | No team or HR monthly report; late time is fixed in code. Add a team monthly CSV with late counts |

## M2 Leave (P0)

| # | Requirement | Built | Rating | Proof | To make it a 5 |
|---|---|---|---|---|---|
| M2-1 | Leave types with yearly balances set by Admin | Fixed types, **earned** types (days per days worked), proration for new joiners, removing a type | **5** | DB, unit | — |
| M2-2 | Full or half day with reason; balance updates on approval | Yes; overlaps and weekends handled; pending days held | **5** | DB, unit | — |
| M2-3 | Approval to direct manager; approve/reject with comment | Yes; reject needs a reason; approvers can ask a question first | **5** | DB | — |
| M2-4 | Employee status + history; manager team leave calendar | History on Leave; the team leave calendar is in Attendance → Team | **4** | DB | The calendar sits under Attendance, which managers may not look for. Link it from the Approvals page |
| M2-5 | In-app notification on every status change | Yes, plus opt-in pop-ups that open the detail; only the recipient sees them | **5** | DB, unit | — |
| M2-S1 | *Stretch:* multi-level approval for long leaves | Not built (decision-log #3) | **1** | — | — |
| M2-S2 | *Stretch:* holiday calendar | **Admin → Holidays:** HR adds, renames or removes holidays. Leave and WFH days skip them (preview and server); they're on everyone's Home calendar and listed on Leave (decision-log #37) | **4** | DB, unit | Leave already booked on a newly added holiday isn't refunded automatically (HR is told how many people; they cancel and reapply). No regional holiday lists |
| M2-S3 | *Stretch:* encashment / carry-forward | Not built (first year has nothing to carry) | **1** | — | — |

## M3 WFH (P0)

| # | Requirement | Built | Rating | Proof | To make it a 5 |
|---|---|---|---|---|---|
| M3-1 | Request WFH for one or more dates with reason | Yes | **5** | DB | — |
| M3-2 | Manager approves / rejects | Same engine as leave | **5** | DB | — |
| M3-3 | Approved WFH unlocks remote check-in | Yes | **5** | DB | — |
| M3-4 | Team view: who's in office vs WFH today | **Company today** (everyone or my team), plus a status dot on every linked person | **5** | DB, unit | — |
| M3-S1 | *Stretch:* monthly WFH limit | One company-wide limit set by HR | **5** | DB | — |
| M3-S2 | *Stretch:* recurring WFH | Not built | **1** | — | — |

## M4 Badges (P1)

| # | Requirement | Built | Rating | Proof | To make it a 5 |
|---|---|---|---|---|---|
| M4-1 | Admin defines badges (name, icon, description) | Admin → Create Badges | **5** | DB | — |
| M4-2 | Managers and admins award with a citation | Award badges | **5** | DB | — |
| M4-3 | Badges on profile and in a company-wide feed | Yes; the profile lists every badge | **5** | DB | — |
| M4-S1 | *Stretch:* peer nominations approved by a manager | Employees nominate; the manager (or HR) approves | **5** | DB | — |
| M4-S2 | *Stretch:* monthly leaderboard | **Leaderboard** on Badges: top 10 for the month with places (ties share a place), and earlier months | **5** | unit | — |
| M4-S3 | *Stretch:* badges as appraisal evidence | Shown in each appraisal for the half under review | **5** | DB | — |

## M5 Expenses (P1)

| # | Requirement | Built | Rating | Proof | To make it a 5 |
|---|---|---|---|---|---|
| M5-1 | Claim: category, amount, date, description, receipt photo | Yes; receipt as **photo or PDF** | **5** | DB, unit | — |
| M5-2 | Manager approves, then Admin/Finance marks paid | Yes, with a payment reference | **5** | DB | — |
| M5-3 | Status: Submitted → Approved → Paid (or Rejected with reason) | Yes | **5** | DB | — |
| M5-4 | Admin view of all claims, by month and status, CSV | Yes | **5** | unit | — |
| M5-S1–S3 | *Stretch:* category limits, reading receipts automatically, advances | Not built | **1** | — | Category limits are the useful one |

## M6 Policy centre (P1)

| # | Requirement | Built | Rating | Proof | To make it a 5 |
|---|---|---|---|---|---|
| M6-1 | Admin uploads PDFs with title, category, effective date | Yes; Venxr's official Employee leave and WFH policies are published (the demo set was removed, decision-log #43) | **5** | DB | — |
| M6-2 | Browse, search, read in-app | List with search and category filter; PDF opens in the app. On iPhone/iPad, where an embedded PDF shows only page 1, a full-width **Open full PDF** button replaces the preview | **5** | code | Confirm on an iPhone |
| M6-3 | Version history | New upload becomes current; old versions kept; withdraw and restore | **5** | DB | — |
| M6-S1–S2 | *Stretch:* "I have read this" tracking; AI questions | Not built | **1** | — | Acknowledgement is the useful one |

## M7 Org hierarchy (P1)

| # | Requirement | Built | Rating | Proof | To make it a 5 |
|---|---|---|---|---|---|
| M7-1 | Reporting lines set by Admin; multiple levels | Yes; loops refused; drives approvals | **5** | DB | — |
| M7-2 | Visual org chart, browsable and searchable | Expandable tree with search | **5** | code | — |
| M7-3 | Tapping a person opens their profile | Yes | **5** | code | — |
| M7-S1 | *Stretch:* departments and teams as separate views | Department shown on each person; no department view | **2** | — | — |
| M7-S2 | *Stretch:* drag-and-drop re-org | Not built | **1** | — | — |

## M8 Appraisal (P2, built)

| # | Requirement | Built | Rating | Proof | To make it a 5 |
|---|---|---|---|---|---|
| M8-1 | Admin creates a cycle with **period, participants and rating scale** | Period: half of the financial year with a review week or month. **Participants:** everyone or chosen departments (fixed once reviews start). **Scale:** 1–5 with HR's names for each level (decision-log #39) | **5** | DB, unit | — |
| M8-2 | Self-review → manager review and rating → admin closes | Yes; each step notifies the next person; final once submitted; result shown after close | **4** | DB, unit | New today; not yet tried on a phone. One overall rating (no goals, because M9 isn't built) |
| M8-3 | Each person sees only their own; managers see their reports | Yes; HR sees progress only | **5** | DB | — |
| M8-S1–S3 | *Stretch:* skip-level review, 360° feedback, HR calibration view | Not built (managers above can read, but there's no separate step) | **1** | — | — |

## M9 Performance management (P2, not built)

| # | Requirement | Built | Rating | Proof | To make it a 5 |
|---|---|---|---|---|---|
| M9-1 | Employee and manager agree goals with weightage | Not built (designed in `p2-designs.md`) | **1** | — | Next module if time allows; it feeds M8 |
| M9-2 | Progress updates on each goal | Not built | **1** | — | — |
| M9-3 | Goals carried into the appraisal | Not built | **1** | — | — |
| M9-S1 | *Stretch:* monthly 1:1 check-in notes | **1:1 scheduling** exists (both calendars), with no shared notes | **2** | DB | Add shared notes to an accepted 1:1 |
| M9-S2–S3 | *Stretch:* continuous feedback; team goal dashboard | Not built | **1** | — | — |

---

## §5 Definition of done (needs the PM to confirm)

The app can't prove these by itself.

| # | Requirement | What's ready | Status |
|---|---|---|---|
| D1 | On the phones of ≥ 10 employees across ≥ 2 teams | Installable PWA, install steps in the guide | ⏳ Blocked on sign-in accounts (see below) |
| D2 | Checked in with GPS; ≥ 1 leave or WFH raised and approved end to end | All flows built | ⏳ Needs real users |
| D3 | Real office location and real reporting structure | Office editor and CSV import ready | ❓ Confirm the office pin and that the CSV is the real org, not demo data |
| D4 | One-page how-to-start guide; someone on call | [how-to-start.md](how-to-start.md), updated today for password sign-in, pop-ups, 1:1s and appraisal | ✅ Guide ready; name the PE in it |

## No Venxr emails: how to proceed

Sign-in doesn't depend on the email domain, and the app never sends email, so any working address works today.

1. **Agree an address per person.** Use a personal email (e.g. Gmail) each tester already has. It's only a login name.
2. **Add them:** either Admin → Employees → Add, or put them in the CSV (`email` column) with the real names, managers and teams, then import.
3. **Make passwords:** `npm run passwords -- --new` creates a temporary password for everyone who hasn't signed in yet, in `data/passwords-<time>.csv` (git-ignored). Send each person theirs privately.
4. **First sign-in:** they enter the email and temporary password, then choose their own password.
5. **Later, when Venxr emails exist:** don't just edit the email in Admin. The login keeps the old address, so the person would be locked out. Use `npm run emails:switch` (steps in [demo-test-plan.md](demo-test-plan.md#moving-to-venxr-emails)), which moves both and keeps passwords, or add "Sign in with Google" for `@venxr.com` then.

This is logged as decision-log #33, because the brief asks for Venxr email sign-in.

## Top fixes, in order

Done on Fri 11 Dec: profile photo upload (M0-3), Open full PDF on iPhone (M6-2), holiday calendar (M2-S2), appraisal participants and rating names (M8-1), badges leaderboard (M4-S2).

1. **Onboard 10 people from 2 teams** using personal emails (D1–D2). This is the biggest gap against the brief.
2. **Phone-check the new pieces:** a camera photo upload, a policy on an iPhone, HR adding a holiday and someone applying leave across it.
3. **Link the team leave calendar from Approvals** (M2-4), so managers find it.
4. **Team monthly attendance CSV with late counts** (M1-S4).
5. **Audit log screen** for admin actions (M0-S2); the data is already recorded.
6. **Goals and KPIs** (M9), so appraisal rates each goal.
