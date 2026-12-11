# Acceptance criteria

Format: `AC-<module>-<nn>` · role · Given / When / Then · **Test** = where it's proved: `unit` (`npm test`), `sql` (`npm run test:db`), `phone` (checklist in [TESTING.md](../docs/TESTING.md)).
Reference AC ids in commit messages and test names (e.g. `feat(M1): check-in geofence (AC-M1-01, AC-M1-02)`).

## M0 Login & profiles (built, accept only)
| ID | Role | Given / When / Then | Test |
|---|---|---|---|
| AC-M0-01 | any | Given my email is in the employee list and HR gave me a temporary password, when I sign in with them, then I must choose my own password (8+ characters) and then see Home with my name. Any email HR registered works (personal emails until Venxr ones exist, decision-log #33) | phone |
| AC-M0-02 | any | Given my email isn't in the list, when I try to sign in, then I see "isn't registered"; given a wrong password, I see that the email or password is incorrect | phone |
| AC-M0-03 | employee | Given I'm an employee, when I open `/admin` directly, then I'm sent back to Home, and Attendance shows no Team section. Writing to `employees` is refused by the server | sql, phone |
| AC-M0-04 | any | When I open a profile, then I see name, photo (or initials), designation, department, manager, joining date | phone |
| AC-M0-05 | admin | Given a CSV with a duplicate email, unknown manager or reporting loop, when I import it, then the whole file is refused with the row number | unit |
| AC-M0-06 | admin | HR and super-admin tools live in the **Admin console** (employees and roles, salaries and payslips, leave setup, policies, Create Badges, offices, feature flags). My profile shows only a link to it. There's no "download today's attendance CSV" shortcut (per-date export stays in Team attendance) and no separate "All pending approvals" link (the Home banner and Approvals cover it) | phone |
| AC-M0-07 | admin | When I open a person's profile and tap **Reset password**, then I see a new temporary password once, to hand over privately, and they must choose their own at next sign-in. HR resets staff; only the super-admin resets the super-admin; nobody resets their own here (decision-log #33) | phone |
| AC-M0-08 | admin | In Admin → Salaries I record a person's salary and upload payslips. An employee sees only their own, and only from the 25th to the 5th of the month (IST); nobody else's is ever visible to them (decision-log #36) | sql, phone |
| AC-M0-09 | any | On **My profile**, when I tap **Add photo** (or **Change photo**) and pick or take a picture, then it's cropped to a square and shows on my profile and everywhere my avatar appears; **Remove** goes back to initials. Nobody else can change my photo, and a link to any other picture is refused (decision-log #38) | unit, sql, phone |
| AC-M0-10 | any | Given I have a `@venxr.tech` Google account, when I tap **Continue with Google** and pick it, then I land on Home, whether or not HR added me first. If HR hadn't, I'm created as an Employee with no manager, with my name and photo from Google, and HR can complete my profile. A Google account from another domain is refused with "Only @venxr.tech Google accounts can sign in" and signed out; an account HR deactivated is refused. Password sign-in still needs HR to add me (decision-log #42, #46) | unit, sql, phone |

## M1 GPS attendance
| ID | Role | Given / When / Then | Test |
|---|---|---|---|
| AC-M1-01 | employee | Given I'm within the office radius and GPS accuracy is ≤ 100 m, when I tap **Check in**, then a session starts and the counter shows `0:00` and ticks every minute (h:mm) | phone |
| AC-M1-02 | employee | Given I'm outside the radius and have no approved WFH today, when I tap **Check in**, then I see "You're 1.2 km from <office name>" with a **Request WFH** link, and no session is created. A direct insert from outside is also refused | sql, phone |
| AC-M1-03 | employee | Given accuracy is > 100 m, when I tap **Check in**, then I see "Location isn't precise enough. Move near a window and try again", and no session is created | phone |
| AC-M1-04 | employee | Given it's my first check-in, when I tap **Check in**, then a consent sheet explains that location is read when I tap Check in or Check out, and while I'm checked in at the office with the app open (for automatic check-out, AC-M1-29), never while the app is closed, and that it's visible to HR and my managers. **Allow** records `location_consent_at`; **Not now** cancels. It's never shown again after I allow (decision-log #47) | phone |
| AC-M1-05 | employee | Given the browser denies location permission, when I tap **Check in**, then I see steps to enable location for my phone (Android/iOS), and check-in is disabled | phone |
| AC-M1-06 | employee | Given I'm checked in, when I tap **Check out** from anywhere, then the session closes and today's total = sum of all my closed sessions today | unit, phone |
| AC-M1-07 | employee | Given I've checked out, when I tap **Check in** again in the office, then a new session starts and today's total keeps adding up | phone |
| AC-M1-08 | system | Given a session is still open at 23:59, then it's closed as **Missed punch** worth 0 minutes with a **Regularise** link, and the next day I can check in normally | sql, phone |
| AC-M1-09 | employee | Given approved WFH for today, when I check in from anywhere, then it succeeds and the session is tagged **WFH** | sql, phone |
| AC-M1-10 | manager | Given I open Attendance → Team attendance for a date, then I see each direct and indirect report with first check-in, last check-out, minutes, and status (In office / WFH / On leave / Not checked in / Missed punch) | sql, phone |
| AC-M1-11 | manager | When I tap **Export CSV**, then I get a file with only my reports for that date: name, email, check-in, check-out, minutes, status | phone |
| AC-M1-12 | employee | Given I try to read another employee's sessions (not my report), then the server returns nothing | sql |
| AC-M1-13 | super_admin | When I set an office's name and either **four corners** (typed, pasted "lat, lng" from Google Maps, or **Here** at each corner) or a centre and radius (25–5000 m), then check-ins use it right away. Four corners that don't form a rectangle (90° ± 12°), are under 5 m apart, or are only partly filled are refused with the reason. Admins and others can't edit offices (decision-log #47) | unit, sql, phone |
| AC-M1-14 | any | Location is stored only at check-in and check-out (lat, long, accuracy). While checked in at the office with the app open, location is also read (not stored) for automatic check-out, as the consent text says. Nothing is read while the app is closed (decision-log #47) | review |
| AC-M1-15 | employee | Given a past date in the last 14 days, when I open **Regularise** and enter the actual check-in and check-out times and a reason, then a **Pending** regularisation is created and HR is notified (not my manager) | sql, phone |
| AC-M1-16 | employee | Given today, a future date, a date more than 14 days back, a date with approved full-day leave, or a date that already has a pending regularisation, then submit is refused with a clear reason | unit, sql |
| AC-M1-17 | admin | Given a pending regularisation, when I approve, then that day's sessions are replaced by one session with the given times, tagged **Regularised**, and the minutes update. When I reject (comment required), the day is unchanged | sql, phone |
| AC-M1-18 | super_admin | Given two offices, when I check in inside either radius, then it succeeds and the session records which office | sql |
| AC-M1-19 | admin | When I set **Regularisations per month** in Leave & WFH setup (0–31, blank = no limit), then new requests use it right away | sql, phone |
| AC-M1-20 | employee | Given I've used the monthly limit (pending + approved, by the month of the day being fixed), when I submit another for that month, then it's refused with how many I've used and which month. Cancelled and rejected requests don't count | unit, sql |
| AC-M1-21 | manager | Given my report sends a regularisation, then I'm not notified, it's not in my Approvals, and I can't approve it or correct attendance | sql |
| AC-M1-22 | admin | Given a past date in the last 14 days, when I tap **Correct** on a person in Attendance → Team attendance and save times and a reason, then their day becomes one **Regularised** session, they're notified, and the request shows *By HR* in their history. It doesn't use their monthly limit. A pending request for that day is closed | sql, phone |
| AC-M1-23 | admin | Given my own day, today, a date more than 14 days back, a date before the person joined, or out before in, then the correction is refused with a clear reason. Every replaced session is in the audit log | sql |
| AC-M1-24 | system | Regularisation is decided and corrected by the person's role: HR → founder or super-admin; HR exec → HR or super-admin; manager/employee → HR, HR exec or super-admin. Nobody does their own | unit, sql |
| AC-M1-25 | hr_exec | Given I'm an HR exec, then I have every HR right (employees, leave setup, approvals, team views, badges, salaries) | unit, sql |
| AC-M1-26 | founder | Given HR sends a regularisation, then only the founder and the super-admin are notified and can approve it; another HR or an HR exec can't. The founder sees the request and that day's attendance, but no other HR rights | sql, phone |
| AC-M1-27 | hr_exec | Given an HR exec's regularisation, then HR and the super-admin get it and another HR exec can't decide or correct it. An HR exec can correct a manager's or employee's day | sql, phone |
| AC-M1-28 | super_admin | Only I can give or remove HR exec rights and mark the founder (one founder at a time) | sql, phone |
| AC-M1-29 | employee | Given I'm checked in at the office and the app is open, when the phone has seen me clearly outside every office area (rectangle or radius, allowing for GPS error) for **60 seconds**, then I'm checked out at the time I left and the session is tagged **Auto out**; the server re-checks the location and refuses anything under 50 s. Inside the area, or within GPS error of its edge, nothing happens. With the app closed nothing happens until it's opened again; a session still open at 23:59 becomes a missed punch (AC-M1-08). WFH sessions are never auto-closed (decision-log #47, reverses #40) | unit, sql, phone |

## M2 Leave
| ID | Role | Given / When / Then | Test |
|---|---|---|---|
| AC-M2-01 | admin | When I set leave types (name) and yearly balance per type, then every active employee has that balance for the year | sql, phone |
| AC-M2-02 | employee | When I open Requests, then I see my balance per leave type | phone |
| AC-M2-03 | employee | When I apply with type, start/end date, full or half day (first/second half) and a reason, then the request is **Pending**, the day count excludes weekends, and the count is shown before I submit | unit, phone |
| AC-M2-04 | employee | Given the request is bigger than my balance, then **Submit** is disabled with "You have 1.5 days of Casual left". The server also refuses it | sql, phone |
| AC-M2-05 | employee | Given dates overlapping an existing pending or approved request, then submit fails, naming the existing request | sql, phone |
| AC-M2-06 | manager | Given a pending request from a direct report, when I **Approve**, then status = Approved and the balance drops by the day count. When I **Reject**, a comment is required and the balance doesn't change | sql, phone |
| AC-M2-07 | employee | Given I'm not in the requester's chain (or I am the requester), when I try to approve, then the server refuses | sql |
| AC-M2-08 | manager | Given the direct manager is on approved leave today, then the next manager up the chain can approve. HR admin can always approve. The founder's requests go to HR | sql, phone |
| AC-M2-09 | employee | When my request is approved or rejected, then I get an in-app notification (unread count on Home/bell) with the decision and comment | phone |
| AC-M2-10 | manager | When a report submits a request, then I get a notification, and the Home banner shows it under **Waiting for you** | phone |
| AC-M2-11 | employee | When I open my history, then I see all my requests with status, approver and comment | phone |
| AC-M2-12 | employee | Given a pending request, when I **Cancel** it, then status = Cancelled. Approved requests can't be cancelled | sql, phone |
| AC-M2-13 | manager | When I open the team leave calendar, then I see who among my reports is on approved leave on each day of the month | phone |
| AC-M2-14 | system | Given yearly quota Q and an employee joining this year on date D, then their balance = Q/12 × (months from D's month to December), where D's month counts as 1 if D ≤ 15th and 0.5 if after, rounded down to 0.5. E.g. Q=12: 10 Jul → 6, 20 Jul → 5.5. Employees who joined in an earlier year get the full Q | unit |
| AC-M2-15 | super_admin | Given I'm signed in as the super-admin account, then Requests isn't in my menu, the leave, WFH and expense pages send me to Approvals (or all claims), and the server refuses any leave, WFH, regularisation or expense from me. I can still approve or reject any of them | sql, phone |
| AC-M2-16 | employee | Given HR's leave types (default Casual 12, Sick 10), when I open Leave, then I already have this year's balance for each type (prorated if I joined this year), without HR doing anything | sql, phone |
| AC-M2-17 | admin | When I add or change a leave type, or add, edit, import or reactivate an employee, then everyone's balance (except the super-admin's) updates at once; days used don't change | sql, phone |
| AC-M2-18 | any | When I open Home, then a pending banner for my role shows: **employee** – my pending leave, WFH, attendance fixes and expense claims (and claims awaiting payment); **manager** – also leave & WFH and expense claims waiting for my decision; **HR / HR exec** – also attendance fixes waiting for HR, approved claims to pay, and requests still **waiting on managers** (opens Approvals → All); **super-admin** – only what's waiting. **Everyone** also sees **1:1 invites** to answer, **Your self-review** while a cycle is open, and (managers) **Team reviews to write**. Each line opens the right page; with nothing pending it says so | unit, phone |
| AC-M2-19 | any | When I tap a date on the Home calendar, then the day panel scrolls into view and takes focus, and shows that day's status, sessions and hours, leave/WFH, accepted **1:1s** with time, the **appraisal window** (shaded on the month), attendance fix (Pending / Regularised / Rejected, or Corrected by HR), expenses and birthdays | unit, phone |
| AC-M2-20 | admin | When I tap **Remove** on a leave type and confirm, then nobody can apply for it and it leaves everyone's balance. A type with past requests is kept for history (archived, name free to reuse); one with no requests is deleted. While requests of that type are pending, removal is refused with how many | sql, phone |
| AC-M2-21 | admin | When I add an **earned** leave type with "X days per N days worked, up to M a year" (default Earned: 1 per 30, max 12), then each person's balance is floor(days worked ÷ N) × X, capped at M, and updates automatically after each check-out or regularisation. A worked day is one with a completed or corrected check-in with minutes; leave and missed punches don't count. I can change X, N and M later | unit, sql, phone |
| AC-M2-22 | employee | On Leave, an earned type shows the rule, the days I've worked this year and how many more I need for the next day | phone |
| AC-M2-23 | any | Notifications go only to the people they're for, and I can only ever read my own (list, unread count, a single notification by link). **Birthday** notices reach the person's team only (their manager, direct reports and colleagues with the same manager), not the whole company; notices already sent outside the team are removed | sql, phone |
| AC-M2-24 | any | When I turn on **Pop-up notifications** (Notifications page) and something is notified to me, then a system pop-up appears even with the app closed. Tapping it opens the app on that notification's detail (the request, claim, 1:1, appraisal…) and marks it read. Each notification pops up at most once | unit, sql, phone |
| AC-M2-25 | any | Pop-ups belong to whoever is signed in on the device: signing out stops them, and when someone else signs in on the same device they get only their own. Turning pop-ups off stops them on that device | sql, phone |
| AC-M2-26 | admin | In **Admin → Holidays** I add a date with a name (adding a listed date renames it) and remove one; the list shows this year and next. If people already have leave or WFH that day, I'm told how many and their requests stay as they are. Employees can't change holidays (decision-log #37) | sql, phone |
| AC-M2-27 | employee | When I apply for leave or WFH across a holiday, then the holiday isn't counted (preview and the saved request), and a request covering only holidays and weekends is refused. Holidays are shaded on my Home calendar with their name, and Leave lists the next ones | unit, sql, phone |

## M3 WFH
| ID | Role | Given / When / Then | Test |
|---|---|---|---|
| AC-M3-01 | employee | When I request WFH for one or more dates (date range or picked days) with a reason, then the request is Pending and weekends are skipped | unit, phone |
| AC-M3-02 | manager | Approve/reject follows the same rules as AC-M2-06/07/08, without balances | sql, phone |
| AC-M3-03 | employee | Given approved WFH today, then remote check-in works (AC-M1-09). Given pending or rejected WFH, then remote check-in is refused | sql, phone |
| AC-M3-04 | employee | Given approved full-day leave on a date, then WFH for that date is refused (and the other way round). Half-day leave plus half-day WFH is allowed | sql |
| AC-M3-05 | manager | When I open Attendance → Team attendance → Today, then I see counts and names of In office / WFH / On leave / Not checked in | phone |
| AC-M3-06 | employee | Status changes notify me as in AC-M2-09 | phone |
| AC-M3-07 | admin | When I set the WFH limit to N days per month, then an employee whose pending + approved WFH days this month plus the new request exceed N is blocked: "You have 1 WFH day left in December". Half days count as 0.5. The server checks it too | unit, sql, phone |
| AC-M3-08 | any | Wherever a person's profile is linked with their photo or name (Company today, People directory, profile header, manager, direct reports, org chart and its search, badges feed, Appraisal, calendar birthdays), a dot shows their status today: **green** in office, **lilac** working from home (checked in from home or approved WFH), **amber** on leave, **hollow** not checked in. Hovering or a screen reader gives the words, and a "Today:" legend sits on each of those pages. Only the status is shared, never times or location. The super-admin account has no dot | sql, phone |
| AC-M3-09 | any | Home has a **Company today** card (like Admin console) with today's counts, e.g. "4 in office · 2 WFH · 1 on leave". Tapping it opens Company today: counts and faces for In office / WFH / On leave / Not checked in for everyone. Managers and employees can switch to **My team** (a manager: everyone below them; an employee: their manager and teammates). Managers and HR also get a link to team attendance | unit, phone |
| AC-M3-10 | manager / employee | When I schedule a **1:1** with my direct report (or, as a report, with my manager): date, time (IST), length 15 min–2 h and an optional agenda, then they're notified. Anyone outside that pair is refused; past times, more than 90 days ahead and clashes with either person's 1:1s are refused | unit, sql, phone |
| AC-M3-11 | any | When I'm invited to a 1:1, I can **Accept** or **Decline** with a note; the other person is notified. Once accepted it shows on **both** calendars with date and time. Either of us can cancel before it starts, and the other is told | sql, phone |
| AC-M3-12 | any | Only the two people in a 1:1 see it (not HR, not other managers) | sql |
| AC-M3-13 | manager / employee | When I schedule a 1:1 I can paste an optional meeting link (e.g. Microsoft Teams); either of us can add or change it while the 1:1 is still on. It shows as **Join on Teams** on the 1:1 and in the Home calendar's day panel. A link that isn't a full `https://` URL is refused; nobody outside the pair can change it (decision-log #41) | unit, sql, phone |

## M4 Badges (built once P0 was green, decision-log #22)
| ID | Role | Given / When / Then | Test |
|---|---|---|---|
| AC-M4-01 | admin | In Admin, the **Create Badges** tab is where I create, edit and switch off badges (name, icon, what it's for). The menu item where badges are given is **Award badges** for HR, HR exec, super-admin and managers, and **Nominate for badge** for employees; the page title matches | phone |
| AC-M4-02 | manager | When I give a badge with a citation, then it appears in the company-wide feed on Badges and on the person's profile | sql, phone |
| AC-M4-03 | any | My profile lists every badge I've received, however old (not only the latest 100 in the feed) | sql, phone |
| AC-M4-04 | any | When I open Appraisal, then my badges from the half under review show as evidence: per-badge totals and each citation. A manager sees the same for anyone below them when opening their appraisal (HR no longer browses everyone's, decision-log #27) | unit, sql, phone |
| AC-M4-05 | employee | When I nominate a colleague for a badge with a citation, then it isn't public: the colleague's manager and HR are notified, and a manager, HR or the super-admin either awards it (it then appears as in AC-M4-02) or declines it. I can't nominate myself, and only the nominator, the deciders and HR see a nomination | sql, phone |
| AC-M4-06 | any | On Badges, the **Leaderboard** shows the top 10 people by badges received in the month, with places (equal counts share a place) and links to their profiles. I can go back to earlier months, not ahead of this one | unit, phone |

## M5 Expenses (built once P0 was green)
| ID | Role | Given / When / Then | Test |
|---|---|---|---|
| AC-M5-02 | employee | When I submit a claim with category, amount (₹, up to two decimals), date, what it was for and the receipt, then it's **Submitted** and my approver is notified. A future date, a date more than 90 days back, a missing receipt or description, or more than ₹2,00,000 is refused with the reason | sql, phone |
| AC-M5-03 | manager | The claim goes to the same approver as leave (direct manager; the next one up if they're on leave today; HR always). **Approve** makes it Approved; **Reject** needs a reason. Nobody decides their own claim | sql, phone |
| AC-M5-04 | admin | When I open **All claims**, I can filter by month and status, **Export CSV**, and **Mark paid** an approved claim; the claimant is notified. Only approved claims can be paid, and someone else has to pay my own | sql, phone |
| AC-M5-05 | employee | My claim shows a tracker **Submitted → Approved → Paid** (or Rejected with the reason). I can cancel it only while it's still Submitted. Receipts are private to me, my reporting line and HR | sql, phone |
| AC-M5-01 | employee | When I claim an expense, I can attach the proof as a photo (camera or gallery) or with **Upload PDF** (e-invoice, e-ticket), up to 5 MB. The approver opens the PDF from the claim | phone |

## M8 Appraisal cycles (built, decision-log #27)
| ID | Role | Given / When / Then | Test |
|---|---|---|---|
| AC-M8-01 | admin | On Appraisal I **schedule a cycle** for a half of India's financial year (H1 Apr–Sep, H2 Oct–Mar): a review window of a week or a month (at most 31 days), plus an optional note. One cycle per half. I can change the dates (extend) until I close it, and cancel it while nobody has submitted. Employees can't | unit, sql, phone |
| AC-M8-02 | any | When a cycle is scheduled or its dates change, everyone in it (active, joined by the end of the half, not the super-admin account) is notified, and the window is shaded on their Home calendar | sql, phone |
| AC-M8-03 | employee | During the window I submit a **self-review**: a 1–5 rating and a few lines. It's final once sent, and my manager is notified. My manager can review me only after that, with their own 1–5 rating and feedback; I'm told when they've done it | unit, sql, phone |
| AC-M8-04 | any | I see only my own appraisal; a manager also sees the appraisals of everyone below them (the direct manager writes the review). Colleagues can't, and **HR sees progress only** (who has submitted), never the content | sql, phone |
| AC-M8-05 | employee | I don't see my manager's rating or feedback until HR **closes** the cycle; then everyone is notified and sees their result | sql, phone |
| AC-M8-06 | admin | When I schedule or edit a cycle, I choose **Everyone** or **Some departments**. Only people in those departments are notified, see the window on their calendar, can write a self-review, and appear in progress and managers' team lists; others see that they're not part of it. Once anyone has started a review, participants can't change. A department with nobody active is refused (decision-log #39) | unit, sql, phone |
| AC-M8-07 | admin | I can rename the five rating levels for a cycle (1–40 characters each; defaults Needs improvement … Outstanding). The self-review, the manager's review and the results show the cycle's names | unit, sql, phone |

## M7 Org hierarchy (P1)
| ID | Role | Given / When / Then | Test |
|---|---|---|---|
| AC-M7-01 | any | When I open Org, then I see the tree from the top. Each person shows name, designation and number of reports, and I can expand or collapse | phone |
| AC-M7-02 | any | When I search a name, then the tree opens to that person and highlights them | phone |
| AC-M7-03 | any | When I tap a person, then their profile opens | phone |
| AC-M7-04 | admin | When I change someone's manager, then the tree and approval routing update. A loop (A→B→A) is refused | sql |

## M6 Policy centre (P1, built)
| ID | Role | Given / When / Then | Test |
|---|---|---|---|
| AC-M6-01 | admin | When I upload a PDF with title, category and effective date, then it appears in the list. Employees can't upload | sql, phone |
| AC-M6-02 | admin | When I upload a new version of an existing policy, then it becomes current and the old version stays under "Previous versions" | phone |
| AC-M6-03 | any | When I search or filter by category and tap a policy, then the PDF opens in the app | phone |
| AC-M6-04 | admin | When I withdraw a policy, then employees no longer see it, while I still see it marked Withdrawn and can publish it again. Its versions are kept | sql, phone |
| AC-M6-05 | any | Documents lists only Venxr's official policies (Employee leave policy, Work from home (WFH) policy), no demo documents; employees can read them but not change, withdraw or replace them | sql, phone |
| AC-M6-06 | any | On an iPhone or iPad, a policy shows a full-width **Open full PDF** button instead of the embedded preview (which shows only page 1 there), and it opens every page. Elsewhere the preview stays, with the same button | phone |

## Traceability: brief must-haves → AC
| Brief must-have | AC |
|---|---|
| M0 Login with Venxr email (Google sign-in for any `@venxr.tech` account, decision-log #42, #46; password fallback, #33) | M0-01, M0-02, M0-10 |
| M0 Four access levels on the server | M0-03, M1-12, M2-07 |
| M0 Profile fields (photo uploaded by the person) | M0-04, M0-09 |
| M0 Bulk add employees | M0-05 |
| M1 Super-admin sets office + radius | M1-13 |
| M1 Check-in only inside geofence; check-out anywhere | M1-01, M1-02, M1-06 |
| M1 Live counter h:mm | M1-01, M1-06 |
| M1 Approved WFH allows check-in anywhere | M1-09, M3-03 |
| M1 Manager team attendance any day + CSV | M1-10, M1-11 |
| M1 Location only at check-in/out, with consent | M1-04, M1-14 |
| M1 stretch → P0 by HR request: regularisation | M1-08, M1-15, M1-16, M1-17 |
| HR follow-up: HR-only approval, monthly cap, HR correction | M1-19, M1-20, M1-21, M1-22, M1-23 |
| HR follow-up: HR exec role, founder, who regularises whom | M1-24, M1-25, M1-26, M1-27, M1-28 |
| Interview: several offices | M1-18 |
| M2 Leave types with yearly balances (+ proration from interview) | M2-01, M2-02, M2-14, M2-16, M2-17, M2-20, M2-21, M2-22 |
| Super-admin is an account: approves, never requests | M2-15 |
| M2 Full/half day with reason; balance on approval | M2-03, M2-06 |
| M2 Approval to direct manager; approve/reject with comment | M2-06, M2-08 |
| M2 Status + history; team leave calendar | M2-11, M2-13 |
| M2 In-app notification on each status change | M2-09, M2-10 |
| M3 WFH for one or more dates | M3-01 |
| M3 Manager approves/rejects | M3-02 |
| M3 Unlocks remote check-in | M3-03 |
| M3 Team view in office vs WFH | M3-05 |
| M3 stretch → P0 by HR request: monthly WFH limit | M3-07 |
| M7 Reporting lines, multi-level | M7-04 |
| M8 HR opens a cycle; self-review → manager review; each sees own, managers their reports' | M8-01, M8-02, M8-03, M8-04, M8-05 |
| M8 Cycle participants and rating scale | M8-06, M8-07 |
| PM request: 1:1 meetings on both calendars | M3-10, M3-11, M3-12 |
| PM request: notifications only to the right person; pop-ups that open the detail | M2-23, M2-24, M2-25 |
| M5 Submit claim: category, amount, date, description, receipt | M5-01, M5-02 |
| M5 Manager approves, then Admin/Finance marks paid | M5-03, M5-04 |
| M5 Status tracker Submitted → Approved → Paid / Rejected | M5-05 |
| M5 Admin view filterable by month and status, CSV | M5-04 |
| M4 Admin defines badges; managers/admins award with citation; profile + feed | M4-01, M4-02, M4-03 |
| M4 stretch: peer nominations approved by a manager | M4-05 |
| M4 stretch: monthly leaderboard | M4-06 |
| M2 stretch: holiday calendar | M2-26, M2-27 |
| M1 stretch: auto check-out (one minute after leaving the office rectangle, decision-log #47) | M1-13, M1-29 |
| UAT request: Teams link on 1:1s | M3-13 |
| PM request: PDF proof on expenses | M5-01 |
| M7 Browsable, searchable; tap opens profile | M7-01, M7-02, M7-03 |
| M6 Upload, browse/search/read, version history | M6-01, M6-02, M6-03, M6-04, M6-05, M6-06 |
