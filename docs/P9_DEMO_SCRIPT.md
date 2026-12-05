# Demo script — P9 walkthrough **plus the R2 round**

For the client walkthrough (web build or Expo Go). Sign in with **`adaeze@dioks.app` / `demo1234`** unless a
step says otherwise. The two-minute route demos **R1 + R2 together**; the extended route at the end covers the
items from the feedback round.

> **What changed since the P9 script you signed off:** the app opens on **sign-in** (the landing moved to
> `/about`), measurements are per **garment** instead of versioned, jobs carry **three dates**, the bottom bar's
> fifth tab is **More**, and there is a **bell** and a **support** screen. Customers, jobs, statuses, WhatsApp
> messages and the paywall are unchanged.

## Two minutes

| Time | Do this | Say this |
|---|---|---|
| 0:00 | Open the app | "You land on **sign-in** now, as you asked. The old landing page is still there — **About DIOKS** at the bottom." |
| 0:08 | Tap **Use** on *Active studio*, then **Sign in** | "One tap in the demo. A real studio gets a 14-day trial." |
| 0:16 | **Home**: point at the compact header, the **bell**, the trial card | "The header is tighter, with your notifications and support beside your logo. Nine days left on the trial." |
| 0:26 | Tap the **bell** | "Everything inside seven days: deliveries, pickups, birthdays. **Push arrives with the backend** — until then this is the feed." Back. |
| 0:34 | Tap **?** (support) | "Support is WhatsApp-first, with the questions tailors actually ask. Real in-app chat is planned for V3." Back. |
| 0:42 | **Customers → Adaeze Okafor** | "This is the screen you asked us to rebuild." |
| 0:48 | Point at the **Measurements** list | "One row per **garment** — Gown taken on 3 Dec, Trouser not taken. No version numbers to think about." |
| 0:56 | Tap **Measure** → pick **Suit (two-piece)** | "It only asks for suit fields. **Save** edits the same record — measuring her again never creates a second one." |
| 1:06 | Tap **Where to measure →** | "The body diagram shows where each number comes from — only the points this garment uses." Close. |
| 1:14 | Back on the profile, tap **Share** on the gown | "Send her numbers to a colleague on WhatsApp — change the number to theirs, they do not need the app. This is the 100-uniform case." Close. |
| 1:24 | Tap **New Job (Project)** → point at the three dates | "Received, start, due. You said you log jobs late, so the received date is editable." Back. |
| 1:32 | **Projects** tab → tap **Overdue** | "Every filter you asked for, including overdue — worked out from the due date, not a status you have to remember." |
| 1:42 | Open the **Wedding gown** job → **Mark completed** → **Mark delivered** | "Delivered asks first and offers to archive. Nothing archives by accident." Cancel the archive. |
| 1:52 | **More → Garments & fields** | "The catalogue you approved: 14 garments. Standard ones are locked, yours are editable — rename, reorder, archive a field without losing a number." |
| 2:00 | **More → Settings → Subscription** | "One plan, everything included. Renewal is instant in the demo." |

## Extended route (≈6 minutes) — the full R2 tour

1. **About DIOKS** (linked from sign-in) — the landing copy now sells *"measure once per garment"* instead of
   versioning.
2. Onboarding with **`new@dioks.app`**: welcome → business (logo, WhatsApp) → **units only** → referral → done.
   "There is no template to choose any more — the garments come from the catalogue."
3. **New customer**: birthday and anniversary are **month + day** (no year is stored, so no age is implied).
4. **Measure with a draft**: type two fields, leave, come back — the draft restores per garment.
5. **Clear this garment's measurements** (confirm) → the row returns to "Not taken" and the garment stays.
6. **Garments & fields**: add a garment (*Bridal corset*, women), add a field (*Collar stand*, required), rename
   it, reorder it, archive a field that already holds values — the numbers stay on the customer.
7. **Jobs**: filter by Pending / In progress / Overdue; open a job from the customer profile (dead rows before
   R2.1).
8. **Send a measurement** to your own number and check the text arrives complete.
9. **Trash**: restore, then delete one permanently (confirm).
10. Expired account **`expired@dioks.app`**: the whole app is read-only, every write screen shows the paywall,
    **Renew** restores editing.
11. Preferences: reminders on → permission prompt → a scheduled reminder fires an hour later (device).

Retired from the old script: **Compare versions** and the **templates editor** — replaced by the garment model
and the categories manager (the plan records why: §7.0c).

## Questions to ask at the end

- Is any wording wrong for how you speak to customers?
- Are the 14 garments and their fields right for your shop — anything missing (agbada, senator, wrapper)?
- Which features belong in Basic / Standard / Premium? Until you decide, all plans show everything.
- Is the ₦2,500/month placeholder the number you want on the paywall?
- Anything in the deferral register you want brought back before we freeze?
