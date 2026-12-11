# PM checklist and ratings

The living list of everything the brief asks of the Product Manager, with where each item stands and how well it's done. Update it whenever something moves, and add a line to the changelog at the bottom.

**Last updated:** Fri 11 Dec 2026, morning (IST) · **Repo:** `hnimje14/venxr_pune`, folder `PM/` · **Go-live:** Fri 11 Dec, 2:00 PM

## How to read it

- **Scope:** how much the task matters, from the brief.
  - **Must:** a named deliverable, part of the definition of done, or a grading criterion.
  - **Should:** asked for in the timeline or strongly implied.
  - **Nice:** polish.
- **Area weight:** the PM grading weights from brief §7.
- **Score:** how well it's done right now.
  - **5** done, checked, nothing missing
  - **4** done, small gaps
  - **3** half done, or done but out of date
  - **2** started, or badly out of date
  - **1** not started
  - **N/A** can't happen yet (Friday)
- **Status:** ✅ done · 🟡 partial · ⚠️ needs fixing · ❌ not done · ⏳ Friday

## Summary

**Area score** = average of its rated tasks, with Must counted ×2, Should ×1, Nice ×0.5 (N/A and unrated tasks left out). **Total** = area scores × the brief's weights. Sections 6–7 aren't PM grading areas; they feed the "Both" criteria and protect everything else.

| Area (weight) | Score | Main reason |
|---|---|---|
| Prioritisation & scope (25%) | **4.8** | Every scope change is logged (#1–#47); the PRD shows P0 first, then what was built once it was green |
| User understanding (20%) | **4.7** | Flows match the build; 2 HR and 2 employees interviewed (brief suggests 3–4 employees) |
| Design quality (20%) | **4.2** | Figma now holds the as-built screens from the live app; Admin and Documents screens still to capture |
| Specs & communication (15%) | **4.2** | Criteria cover everything built; the mentor reviewed the PRD, flows and app on Fri and every suggestion has a logged decision |
| Launch & adoption (20%) | **4.0** | UAT session 1 (3 testers) fed fixes into the build the same day; per-scenario results, HR data and the ≥10-user adoption count still to record |
| **Weighted total** | **≈ 4.4 / 5** | Up from ≈ 4.2 with the mentor review and UAT feedback acted on. Next gains: per-scenario UAT results, a manager tester, HR data, adoption numbers |

---

## 1. Prioritisation & scope (25%)

| # | Task | Scope | Status | Score | Evidence / what's missing | Next action | Owner |
|---|---|---|---|---|---|---|---|
| 1.1 | P0 scope with reasons | Must | ✅ | 5 | PRD §4 | — | — |
| 1.2 | PRD: problem, users, scope, stories, metrics, matrix | Must | ✅ | 5 | PRD v1.1: objectives, persona-level research and stories, solution overview, dependency flow, PM/PE ownership, cross-module edge cases; holiday calendar no longer listed as out of scope (#37); auto check-out removal (#40) and Teams links (#41) reflected | — | — |
| 1.3 | Cut modules designed (M4, M5, M8, M9) | Must | ✅ | 4 | `p2-designs.md`: M4, M5, M8 now built (differences noted); M9 is the live spec. No Figma hero screen for M9 | Figma hero screen for M9 if time allows | Claude |
| 1.4 | Scope changes logged when reality changes | Must | ✅ | 5 | Decisions #1–#47, incl. password sign-in (#33), auto check-out (#34, removed after UAT in #40), 3 tabs + menu (#35), salary (#36), Teams links on 1:1s (#41) | Confirm #36's reason with HR | PM |
| 1.5 | Access matrix changes explained | Must | ✅ | 5 | PRD §3 table | Add "single super-admin" (`0010`) if it changes the matrix | PM |
| 1.6 | Plan for slipping (cut order) | Should | ✅ | 5 | Launch plan §2, used in the PE's implementation map | — | — |

## 2. User understanding (20%)

| # | Task | Scope | Status | Score | Evidence / what's missing | Next action | Owner |
|---|---|---|---|---|---|---|---|
| 2.1 | Interview 3–4 employees + HR | Must | 🟡 | 4 | Interviewed 2 HR people and 2 employees on Thu (the mentor wasn't present); PRD §2. **No manager interviewed**: PRD §2 and §5 label manager needs as hypotheses, with three validation questions | Interview one manager (or capture manager feedback in UAT) and replace the hypothesis label; talk to 1–2 more employees | PM |
| 2.2 | Flows for all four roles | Must | ✅ | 5 | `user-flows.md` matches the build (3 tabs + menu, password, auto check-out, expenses, nominations); FigJam regularisation, routing and navigation diagrams updated Fri | — | — |
| 2.3 | Edge cases (half days, missed punches, manager on leave) | Must | ✅ | 5 | PRD §6 rules plus a cross-module edge-case table; the rows still to validate are UAT-026. Auto check-out removed (#40, AC-M1-29 retired) | — | — |

## 3. Design quality (20%)

| # | Task | Scope | Status | Score | Evidence / what's missing | Next action | Owner |
|---|---|---|---|---|---|---|---|
| 3.1 | Wireframes | Should | 🟡 | 3 | Skipped on purpose (decision #12) | Be ready to explain | PM |
| 3.2 | Hi-fi screens for every P0 module | Must | ✅ | 4 | Figma page "Screens · as built (Fri 11 Dec)": 12 screens captured from the live app (sign-in, home ×2, attendance, leave, WFH, expenses, notifications, Company today, org chart, approvals, team). Thursday's designs kept as superseded. Admin screens (offices, leave setup) not captured: they need an HR or super-admin sign-in | Capture the Admin screens with an HR sign-in | Claude |
| 3.3 | Venxr theme (Appendix A) | Must | 🟡 | 4 | Colours, fonts, pills, icons fine. Spacing off the 8 px grid; logo now added in app (`dcd0160`) | Spacing fix in Figma | Claude |
| 3.4 | Few taps for daily actions | Must | ✅ | 5 | Tap counts in user flows | Re-check with the 3-tab nav on a phone | PM |
| 3.5 | P1 designs (org chart, policies) | Should | 🟡 | 3 | Org chart captured from the built app; policies not yet | Capture Documents | Claude |
| 3.6 | Figma links in the PRD | Must | ✅ | 5 | PRD header | — | — |

## 4. Specs & communication (15%)

| # | Task | Scope | Status | Score | Evidence / what's missing | Next action | Owner |
|---|---|---|---|---|---|---|---|
| 4.1 | Acceptance criteria the PE can build from | Must | ✅ | 5 | Sign-in (M0-01/02), password reset (M0-07), salary (M0-08), auto check-out (M1-29, retired by #40), Teams link (M3-13), nominations (M4-05), expenses (M5-02…05), traceability rows for M4/M5 | — | — |
| 4.2 | PM ↔ PE agreement on what's built | Must | 🟡 | 4 | The PE's changes are now logged (#33–#36) | 10-min sync with Harshal: confirm #36 and anything else coming | PM + PE |
| 4.3 | Mentor/senior reviews PRD v1 + flows (due Day 1 end) | Must | ✅ | 4 | Rakshit reviewed on Fri 11 Dec (a day late): UI polish, HR adds/changes employees, Google login, multi-tenancy. Three acted on (#42, #44, UI backlog), one deferred with reasons (#45); PRD §2 | Show the mentor the UI polish list after go-live | PM |
| 4.4 | Daily stand-up with the mentor | Should | — | — | Not recorded | Note 3 lines per stand-up | PM |

## 5. Launch & adoption (20%)

| # | Task | Scope | Status | Score | Evidence / what's missing | Next action | Owner |
|---|---|---|---|---|---|---|---|
| 5.1 | Launch plan (who first, how, feedback) | Must | ✅ | 4 | Password handout, demo-data cleanup, dry run rows for HR regularisation, password reset, expenses, auto check-out | Fill the feedback log during UAT | PM |
| 5.2 | UAT script + results sheet | Must | 🟡 | 4 | `uat-plan.md`: 26 scenarios covering every acceptance criterion, traced to all 73 items of the VenXR evaluation scorecard (§14), entry/exit criteria, defect, feedback and sign-off logs. The Drive results sheet still has the old rows (DR-01 "sign in with code") | Name the business testers and approver; record results in one place (plan or sheet) | PM |
| 5.3 | One-page how-to-start guide | Must | ✅ | 5 | Password sign-in, pop-ups, auto check-out wording, expenses; PM and PE named | — | — |
| 5.4 | Real HR data (office, reporting lines, quotas, WFH limit) | Must | 🟡 | 2 | Not confirmed | Chase HR first thing Friday | PM |
| 5.5 | Build ready for the dry run (S0–S7) | Must | 🟡 | 4 | S0–S7 committed (team views + CSV in `8954842`). The PE's progress tracker is empty, so no gate is confirmed on phones | Ask the PE to fill the tracker; PM runs DR-01…16 at 08:00 | PE + PM |
| 5.6 | UAT with employees + feedback | Must | 🟡 | 4 | Session 1 with 3 testers on Fri: 4 feedback themes, 3 fixed the same day (#40, consent, #41), UI polish in the backlog (UAT plan §9.2–9.3, launch plan §6) | Record per-scenario Pass/Fail and tester roles in UAT plan §9; retest UAT-001/003/004/006/007/022 | PM |
| 5.7 | ≥10 users, ≥2 teams, GPS check-in, 1 approved request | Must | ⏳ | N/A | Friday | — | PM + PE |

## 6. Demo, retro & ground rules

| # | Task | Scope | Status | Score | Evidence / what's missing | Next action | Owner |
|---|---|---|---|---|---|---|---|
| 6.1 | Demo script + slides | Must | ✅ | 4 | Script and slides tell "P0 first, then more once green"; regularisation by HR; next phase = M9; names filled | Add launch numbers and feedback after UAT (slides are in Drive) | PM |
| 6.2 | Q&A prep (incl. the PE's area) | Must | ✅ | 5 | Answers for "why so much?", passwords, auto check-out privacy, salary | — | — |
| 6.3 | Honest retro | Must | ⏳ | N/A | Template ready | — | Both |
| 6.4 | AI-use statement + PM walkthrough | Must | ✅ | 4 | Walkthrough answers match today's rules (14 days, HR decides, passwords) | Do the 20-min walkthrough | PM |
| 6.5 | **Data & consent: collect only what's needed, honest consent screen** | Must | ✅ | 4 | Consent sheet, settings card, guide, PRD and AC-M1-04/14/29 all say: read at check-in/out and while checked in with the app open; stored only at check-in/out | Settings-card wording needs a deploy to go live | PE |
| 6.6 | Cover fields (team, PE, mentor, kick-off time) | Nice | ✅ | 5 | Team Nahush Kale & Harshal Nimje, PE Harshal Nimje, mentor Rakshit, kick-off Thu 10 Dec 11:00 (PRD, README, guide, slides) | — | — |

## 7. Housekeeping

| # | Task | Scope | Status | Score | Evidence / what's missing | Next action | Owner |
|---|---|---|---|---|---|---|---|
| 7.1 | One repo, one current copy of each doc | Should | ✅ | 4 | All PM work in `venxr_pune/PM/` with an index ([README](README.md)); Drive copies re-uploaded Fri, old duplicates trashed, slides uploaded | — | — |
| 7.2 | One working folder per person | Should | 🟡 | 3 | Everyone works in `~/venxr_pune` on `main`; `~/Venxr_App` is a backup only | Stage specific files when two sessions share the folder | PM + PE |

---

## Top 5 before 2 PM

1. **Record UAT session 1 results** (5.6): tester roles and Pass/Fail per scenario in the UAT plan.
2. **Chase HR data** (5.4): office coordinates, the real employee sheet, WFH limit. Then run the cleanup and import from the launch plan.
3. **Run the dry run** (5.5) on two phones before the first wave.
4. **Get one manager to test** (2.1): it closes the PRD's manager-research gap.
5. **Confirm decision #36 (salary) with HR and Harshal** (4.2).

## Changelog

| When | Change | Total |
|---|---|---|
| Thu 10 Dec, 14:30 | First audit against the brief | ≈ 3.6 |
| Thu 10 Dec, 15:00 | Access matrix, P2 specs, UAT sheet, slides, AI-use note, 7 more P0 screens | ≈ 3.9 |
| Thu 10 Dec, 15:20 | PE's implementation map confirmed to follow the specs | ≈ 3.95 |
| Thu 10 Dec, 21:45 | Re-rated after moving to `venxr_pune`: build added password sign-in, auto check-out, 3-tab nav, org chart; PM docs now out of date in those places | ≈ 3.4 |
| Thu 10 Dec, 22:00 | All PM files moved from `docs/product/` to `PM/`, with a README index of repo, Drive and Figma items | ≈ 3.4 |
| Fri 11 Dec, morning | Docs brought up to the build: decisions #34–#36; PRD scope and stories; criteria for password reset, salary, auto check-out, nominations and expenses; flows (3 tabs + menu, expenses, nominations); launch plan (passwords, cleanup, dry run); demo script, Q&A and slides; P2 designs reframed around M9; AI walkthrough; consent wording. Still open: Figma/FigJam, employee interviews, mentor review, UAT | ≈ 3.9 |
| Fri 11 Dec, 15:30 | Mentor: rectangular office geofence and auto check-out about a minute after leaving (#47, reverses #40); PRD v1.3, ACs M1-04/13/14/29, UAT-007, scorecard trace (M1.6 now 🟡, M1.7 ✅), brief checklist, guide | ≈ 4.4 |
| Fri 11 Dec, 13:30 | Mentor review done (4.3 ✅) and UAT session 1 with 3 testers recorded: PRD v1.2 §2 table, UAT plan §9.2–9.3 figures, launch plan feedback log, demo Q&A. Multi-tenancy logged as v2 (#45) | ≈ 4.4 |
| Fri 11 Dec, afternoon | PRD v1.1 from the review: objectives, persona research (manager needs marked unvalidated), solution overview, dependency flow, PM/PE ownership, persona stories, cross-module edge cases; holiday calendar corrected as built (#37). UAT plan added as `PM/uat-plan.md`: 26 scenarios covering every AC, aligned with #40–#41, seeded with the UAT feedback, and traced to the evaluation scorecard. Brief checklist re-rated for #40 (M1-6 → 5, auto check-out → removed) and the PE's Google sign-in for `@venxr.tech` (#42, AC-M0-10; M0-1 → 4). Later: real leave and WFH policies replace the demo set (#43) across PRD, brief checklist, launch plan and UAT-018. Drive copies not yet re-uploaded | ≈ 4.3 |
| Fri 11 Dec, late morning | Names filled (team Nahush Kale & Harshal Nimje, PE Harshal Nimje, mentor Rakshit); interviews recorded as 2 HR + 2 employees; Figma "Screens · as built" page with 12 captured screens; FigJam flows updated; all PM docs re-uploaded to Drive | ≈ 4.2 |
