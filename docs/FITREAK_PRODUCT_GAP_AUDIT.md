# Fitreak product gap audit

30 December 2026 · Audit only · Working implementation over HEAD 98b8572, including staged changes

## 1. Executive summary

**The fresh account has a workout title but no workout.** A synthetic onboarding flow starting at the post-auth welcome screen reproduced “Chest + Triceps”, 0/0 and Plan workout. The eleven steps save a profile. No step creates plans. The only production plan writer is the manual editor. This explains both screens without a failed migration, date error or missing media lookup. The individual linked account was never queried.

**Release assessment — incomplete against the current brief.** Daily logging, a resumable exercise flow, explicit Sunday recovery and an online-only shell are useful foundations. A new member cannot start the promised week. Phone identity and account lifecycle, primary navigation, anatomical media, historical goals, progression, report and appearance requirements remain substantial work. Correct initialization and data semantics before visual polish.

The 00–25 ledger in docs/TASKS.md and docs/PROGRESS.md tracks a narrower specification. docs/PRODUCT.md explicitly asks for email signup, six optional focuses and member-built plans. docs/DECISIONS.md fixes Sunday. docs/DESIGN_SYSTEM.md prescribes two different palettes. docs/ASSETS.md excludes preview media. The earlier tests demonstrate those decisions. They never assert 34 default assignments. No evidence establishes approval for those substitutions.

Reviewed AGENTS.md, README.md and the project documents PRODUCT, ARCHITECTURE, DESIGN_SYSTEM, MOTION, FEEDBACK, DATABASE, SECURITY, ASSETS, DECISIONS, TASKS, PROGRESS, SETUP, TESTING and DEPLOYMENT alongside working source, scripts, SQL and tests. The current brief controls each finding. User-reported linked signup/login and migration application are context only. No secrets, hosted operations, dependency installs or application changes were needed.

## 2. Coverage and evidence key

Each status applies to every named requirement in its cell, within the tested boundary. Rows group related requirements with the same impact and correction. V means directly exercised, observed in the rendered UI or exhaustively checked for a static invariant. It never certifies hosted behavior. U indicates an existing path without outcome verification. For V the correction column records what to retain and regression-test. Missing items have no working path found in the cited surface and route/model inventory. Counts would depend on how compound requirements are split, so the matrix names them individually.

|Key|Classification|
|---|---|
|V|COMPLETE AND VERIFIED|
|U|IMPLEMENTED BUT UNVERIFIED|
|P|PARTIALLY IMPLEMENTED|
|D|DIFFERENT FROM REQUIREMENT|
|M|MISSING|
|X|BLOCKED BY EXTERNAL CONFIGURATION|
|H|REQUIRES PHYSICAL DEVICE VERIFICATION|

P0 covers core function, security and data correctness. P1 covers required product and design alignment. P2 covers advanced quality. P3 is optional. Last column always gives proposed database impact followed by regression exposure. “None” means no database change proposed. L, M and H in that column mean low, medium and high risk.

Paths below use F = src/features/, A = src/app/, S = src/shared/, B = src/services/. A bare component in those directories ends in .tsx. CSS = src/index.css. SQL1, SQL2, SQL3 = supabase/migrations/202612300001_core.sql, 202612300002_push.sql, 202612300003_validation.sql. Edge = supabase/functions/reminders/index.ts. SW = scripts/worker.js. E1–E6 = e2e/app.spec.ts tests in declaration order (journey, responsive/axe, drag/OCR, offline shell, Sunday, rejected write/reduced motion). DB = src/test/db.test.ts. R = screenshot matrix below, T = additional synthetic onboarding and touch test. Unit evidence comes from src/test/activity.test.ts, reminders.test.ts and ui.test.tsx.

## 3. Completed and verified locally

E1 verified entry through the email gate, completion of the existing questionnaire, manual plan creation, session save/reload, undo, logging, preference writes, offline draft retention and local sign-out UI. E3 and T verified directional movement. E5 and DB independently verify important parts of recovery deduplication. DB verified baseline rejection and selected owner constraints. E4 verified an offline reload and inspected static cache URLs. No rest timer was found. See V rows for precise scope.

## 4. Partial implementations

Today, scheduling, workout, nutrition, supplements, treadmill, weight, analytics and Profile all expose usable slices. The main risk is misleading equivalence. A focus is a string, a saved kg value is a prescription, a reminder time is a notification preference and a weekly active-day count is one metric. Treat each as separate from the corresponding plan, actual lift, scheduled training time and report.

## 5. Missing surfaces

A/Routes:7–32 registers onboarding, Today, Workout, plan, session, summary, exercises, treadmill, water, nutrition, supplements, weight, progress, profile, settings and notifications. Its catch-all redirects. No Intake hub, standalone routine overview, report, individual analytics or exercise detail route exists. The closest substitutes are explicitly identified below. No light screenshots or invented report screens are included.

## 6. Independent decisions and navigation

A/Routes:26–31 hardcodes four labels and derives URLs by lowercasing them. No user preference, backend value or responsive rule changes that array. The Git history ends at project guidelines over a starter. The implementation is staged. No accessible decision record explains why five tabs were reduced to four. Renaming alone would produce unregistered paths.

|Requirement|State|Observed evidence and gap|User impact and correction|DB / risk|
|---|---|---|---|---|
|Today, Routine, Intake, Progress, Settings in that order|D P1|A/Routes, R show Today, Workout, Progress, Profile. Plan sits under Workout → Edit plan. Settings is Profile → Edit profile and goals. Appearance lives on Profile.|Extra navigation and split settings. Map explicit paths, preserve existing deep links and Profile access.|None / H redirects|
|Intake access and recent combined activity|M P1|A/Routes, F/Today expose individual tiles only. No aggregated feed.|Users must remember where to log. Add hub with dated source links.|Read existing events / M date order|
|Desktop collapsible sidebar|M P1|CSS:303–326, R 1440 retain bottom bar.|Underuses desktop width. Add collapsible keyboard-accessible navigation.|None / M responsive focus|
|Floating mobile navigation with safe area|P P1|CSS:65–74,303–326 uses bottom inset and fixed flush bar, rounded top only.|Home indicator allowance exists. Separate floating surface and reserve its entire footprint.|None / M landscape|
|Primary screens without redundant Back|D P1|S/ui:Header defaults to /today. F/Workout, Progress, Profile use it. Settings points to Profile.|Back may jump away from actual origin. Omit on roots, keep meaningful child navigation.|None / M deep links|
|Never obscure actions|D P1|R shows intersections on all six sizes. CSS:70,605 permits scrolling clear at end.|Controls can be hidden mid-form. Bound scrolling above navigation and test focused controls with keyboard open.|None / H reachability|

Water, calories under Nutrition, supplements, treadmill and weight remain reachable via Today. Library is under Workout or Plan. Reminders require Profile. The absent report and Intake view cannot be reached by a hidden link.

## 7. Critical defects and integrity boundaries

|Requirement|State|Observed evidence and gap|User impact and correction|DB / risk|
|---|---|---|---|---|
|Ready, independently editable 34-entry routine|M P0|T, F/Onboarding:18–35, SQL1:41–57. Zero assignments on completion.|Cannot start. Provision per owner as specified in §8.|Owner plans and initialization version / H overwrite|
|No missed days before joining|D P0|F/Today:52–80 compares only activity and today. R empty Wednesday strikes through Mon 28 and Tue 29. F/Progress counts all elapsed non-Sundays.|Unfair missed labels and denominator. Exclude pre-membership dates using a reliable local join boundary. S/activity.ts itself counts actual qualifying events only.|Confirm durable join date / H stats|
|Accurate workout count and resume context|P P0|F/Today:20–27 uses today's first session or matching plan. S/StartWorkout:8–24 resumes any unfinished day. Sunday hero omits the action.|Overnight the displayed name/count can describe a different session. Bind preview and continue to one snapshot, retain start date and Sunday recovery.|None / H midnight|
|Durable dated goals|M P0|F/Water:9–17 and F/Nutrition read current profile even on earlier dates. SQL1 profiles holds one value each.|Editing a goal changes past feedback. Store effective dates going forward and mark unknown history honestly.|Goal versions / H backdating|
|Reliable retry of unconfirmed saves|P P0|A/App:98–151 keeps one insert UUID by serialized input, refetches on error. A repeated committed insert can conflict. Changing inputs, another insert or reload loses that protection.|Ambiguous success can prompt duplicate logging. Reconcile by owner and operation ID, test lost acknowledgements before retry.|Existing IDs first / H duplicate events|
|Private access and account ownership|P P0|A/App Gate, B/db.ts, SQL1–2, DB. Per-user QueryClient, invoker RPC and owner policies. DB exercises water visibility, forged owner rejection and selected constraints only.|Hosted policy coverage and shared-device cleanup unproven. Test all operations with two disposable staging users.|Audit policies / H privacy|

## 8. Empty workout investigation and starter manifest

1. A/Auth:29–44 calls email signup. A/App chooses profiles[0] or S/model.ts blank(), whose focus is six empty strings. There is no auth provisioning hook in SQL1–3.
2. F/Onboarding saves only profiles, including optional weekday text. Step 11 merely opens authenticated routes. T entered Wednesday “Chest + Triceps” and observed zero plans after Open Today.
3. SQL1 creates an owner/weekday unique plan with mandatory JSON items. SQL3 valid_exercises allows an empty **plan** array. Sessions require at least one item. The validation and version triggers never seed content. SQL2 is push only. SQL1:221–237 snapshot() returns stored rows or empty arrays. No missing-exercise join can remove entries.
4. S/model.ts maps Monday to 0, Wednesday to 2 and Sunday to 6. F/Today falls back from session name to plan name to focus, but items fall back to []. F/Workout:7–22 reads only the plan for its title. S/StartWorkout:25–41 returns Plan workout for an absent or empty plan. A saved empty named plan would still show its name on Workout. The reported pair strongly indicates no matching plan in the snapshot. The user’s actual rows remain uninspected.
5. F/Plan:7–30 is the manual writer. No existing-account bootstrap runs. e2e/app.spec.ts:35–57 supplies a synthetic four-move Upper body Wednesday. E1 explicitly adds two exercises. Neither contains the requested week. A missing demonstration would show “Demonstration unavailable” in S/Demo, leaving item count intact.

### Ordered mapping

Every entry below is **M P0** as a shipped starter assignment (F/catalog.ts, F/Plan, SQL1). Impact, correction, database and regression risk are shared with §7 row one. Each strength name has an exact published preview candidate, absent from the local catalog by exact name. † marks only a plausible near-name local definition. No substitution is approved. ‡ has no exact preview.

|Day and required title|Order preserved|Entries|
|---|---|---:|
|0 Monday — Legs & Shoulders A|Front Squat → Barbell Reverse Lunge → Glute Bridge → Side-Lying Lateral Raise → EZ-Bar Upright Row → Treadmill Run‡|6|
|1 Tuesday — Back & Biceps A|Reverse Grip Lat Pulldown → Bent-Over Dumbbell Row† → Kneeling Cable Row → Dumbbell Biceps Curl† → Cross Body Hammer Curl → Treadmill Run‡|6|
|2 Wednesday — Chest & Triceps A|Incline Dumbbell Press → Machine Chest Fly → Decline Dumbbell Fly → Single Arm Tricep Pushdown → Treadmill Run‡|5|
|3 Thursday — Legs & Shoulders B|Smith Machine Front Squat → Single-Leg Box Squat → Banded Lateral Walk → Glute Bridge → Side-Lying Lateral Raise → Treadmill Run‡|6|
|4 Friday — Back & Biceps B|Pull-Up → One Arm Kettlebell Row → Kneeling Cable Row → Incline Dumbbell Curl → Concentration Curl → Treadmill Run‡|6|
|5 Saturday — Chest & Triceps B|Incline Dumbbell Press → Decline Dumbbell Fly → Machine Chest Fly → Single Arm Tricep Pushdown → Treadmill Run‡|5|
|6 Sunday — Rest and Recovery|Explicit recovery already exists (V E5). No scheduled exercises.|0|

**34 slots, 22 distinct names, 21 exact preview strength candidates covering 28 slots, six treadmill slots.** Keep Saturday’s fly order distinct. No sets, reps, loads or duration were specified. Existing SQL requires numeric fields and sets ≥1. Confirm the prescription policy before shipping. Never infer weights or targets.

### Safe existing-account strategy

- New accounts only — complete onboarding and initialize a versioned template transactionally under authenticated ownership. Copy ordered items into independent rows with stable movement identifiers and readable snapshot names. Guard concurrent finishes with owner uniqueness and one durable decision. Return refreshed plans to the client. Confirm rollback and replay.
- Existing accounts — an absent row cannot prove intent. A saved [] explicitly occupies the day. Never seed on login, count zero, missing history, focus match or update. Offer a dated preview and explicit selection of absent days. Preserve every existing row including empty ones. Decline/skip must remain respected. Recheck under lock, skip concurrent conflicts, record applied/declined version, never silently merge replacements.
- Preserve profiles, baselines, previous and active session copies, recovery and logs. Validate a dry-run on synthetic new, partial, deleted, intentionally empty and customized accounts. Never infer original loads from catalog names. Rollback must distinguish untouched generated rows from subsequent user edits.

## 9. Product, visual and interaction findings

### Library and licensing

[RepDB’s published preview list and FAQ](https://repdb.co/exercise-animations/) explicitly allow the 30-exercise preview for evaluation and non-commercial projects under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). **Yes, the stated private non-commercial use is compatible with those published terms**, subject to attribution and license conditions. Retain creator, supplied notices, source link, license link and modification history. Avoid implying endorsement or imposing additional restrictions on licensed material. Reassess before monetization. Inspect bundled notices before import. No pack was downloaded or visually certified. The provider describes transparent looping 960px square WebP and matching stills. [Running](https://repdb.co/exercises/running/) describes overground bodyweight running. Do not map it to a treadmill. Use an accurate label and unavailable state pending exact approved media.

|Requirement|State|Evidence and gap|Impact and correction|DB / risk|
|---|---|---|---|---|
|Searchable exercise library|P P1|F/Library:6–31 searches name, muscle and equipment with inline details. R shows nine items only. No separate detail view.|Limited selection. Keep search and add reviewed exact definitions with stable keys.|Catalog in bundle / M legacy names|
|Anatomical animated demonstrations|D P1|F/catalog.ts and S/Demo define nine two-pose SVG loops, zero RepDB, zero video sources, zero certified anatomical demos. R shows stick geometry. Library warns users.|Cannot teach equipment setup or reliable form. Review each exact motion and still before enabling.|None / H incorrect guidance|
|Transparent animated WebP and thumbnails|M P1|S/Demo:69–105 renders video/poster or SVG. All still fields blank. F/Library mounts all full demos.|No usable WebP lifecycle or compact preview. Load matching still first, swap visible animation only, reserve square space.|None / M memory|
|Visibility-aware playback and pause|U P1|S/Demo:10–34 observes intersection, visibility and preference, toggles animate nodes or video playback. No hidden-tab playback assertion.|Avoid invisible decoding. Test scrolling, tab hiding, manual pause and failed assets.|None / M battery|
|Reduced-motion still|V P1|E6 checks no animate nodes. S/Demo retains initial path. CSS:426–437 disables motion.|Preserve static frame for every new asset and change misleading Pause label when already still.|None / M motion|
|Source attribution and licensing|P P1|docs/ASSETS.md inventories original diagrams, S/Demo shows Fitreak credit. No preview credits or manifest.|Preserve notices and give per-item attribution when importing, including derivatives.|None / H rights|
|Custom exercises|M P1|F/Plan uses catalog-only select. SQL accepts names but S/Demo matches exact text.|No personal movement creation. Add owner-scoped definitions and safe unavailable still fallback.|Persist private definitions / H collisions|

Shipped names are Push-up, Bent-over row (dumbbells), Overhead press, Curl (dumbbells), Overhead extension, Squat (bodyweight), Crunch, Jumping jack and High knees. Similar labels do not establish variant accuracy.

### Authentication and onboarding

|Requirement|State|Evidence and gap|Impact and correction|DB / risk|
|---|---|---|---|---|
|Mobile number and password|D P0|A/Auth:23–75 uses email and password for both signup and sign-in. No phone input.|Phone users cannot enter. Plan verified phone enrollment for existing signed-in identities while retaining access.|Auth provider / H lockout|
|One phone and email identity, verified recovery email|M P0|A/Auth only asks for login email. No second contact verification or account-link flow.|Risk of split histories. Verify both on one existing user ID, handle collisions without automatic merges.|Auth contacts / H identity|
|Email password recovery|U P0|A/Auth calls resetPasswordForEmail with /auth?reset=1 and updateUser. A/App handles recovery events. No delivered link tested.|Validate redirect, expired link, reset, session handling and subsequent login in staging.|Auth settings / H access|
|Password visibility|M P1|A/Auth password field always masked.|Typing errors. Add accessible toggle preserving input and focus.|None / L privacy|
|Secure session persistence|P P0|B/db.ts relies on SDK session defaults. E1 survives reload. A/App keys cache by user and clears on teardown. Real refresh, expiry and revocation untested.|Verify lifecycle, origin protections and shared-device transitions. Keep fitness records out of auth storage.|Auth policy / H privacy|
|Local logout|V P0|F/Profile:93–110 attempts push disable and local signOut. E1 returns to Email.|Retain UI. Separately verify revocation and failed push cleanup, including A/App load-error sign-out.|Device subscriptions / H residual notifications|
|Logout all devices, account deletion|M P0|Only local scope, no deletion handler. SQL1 cascades from auth.users alone.|Cannot revoke other devices or erase account. Add confirmed reauthentication, revocation and authorized deletion with cleanup.|Auth and cascades / H irreversible|
|Full-screen onboarding and skippable optional fields|P P1|A/Routes hides nav. F/Onboarding:5–140 saves each step. E1 skips target, focus and reminder times. No general skip path for absent optional steps.|Preserve drafts and optionality, migrate progress by meaning rather than index.|Profile step constraint / H partial users|
|Welcome, name, height, starting weight, fitness goal, target weight, water goal, calorie goal|V P1|E1 walks those inputs, objective is free text, target optional. Actual steps 1–8 are welcome, name, height, baseline, objective, target, water, calories.|Keep values and optional target through sequence changes.|Existing fields / M validation|
|Phone, recovery email, password onboarding|D P0|A/Auth precedes welcome with email and password. Phone and separate verified recovery contact absent.|Integrate identity stages with verified account creation. Never store passwords in profiles.|Auth / H duplicate users|
|Date of birth, gender, experience|M P1|S/model.ts Profile and SQL1 lack all three.|Incomplete personalization. Collect only agreed fields with optional skip and private storage.|Profile fields / M sensitive data|
|Training days, workout time|D P1|Step 9 stores six free-text focuses. Step 10 has optional Workout reminder, independent of training time.|Cannot choose training versus rest or express planned time. Separate schedule from alerts.|Schedule semantics / H streaks|
|Supplements and appearance onboarding|M P1|Only supplement reminder switch. F/Supplements and F/Profile provide later setup.|Users miss initial choices. Offer skippable setup reusing existing controls.|Existing records / M duplicates|
|Notifications onboarding|P P1|Step 10 combines three times and supplement toggle. F/Notifications handles device permission later.|Distinguish saved preferences from enabled push and retain optional permission.|Preferences / M consent|
|Profile reveal|D P1|Step 11 shows name and baseline text, then Open Today.|No identity reveal. Display the confirmed profile without resaving baseline.|None / M completion|
|Original onboarding weight protection|V P0|SQL1:1–39 locks old step 11 baseline and step, grants no profile DELETE. DB rejects update. F/Weight writes separate rows.|Keep guard when replacing 11-step completion. Draft values may change before completion.|Guard migration if steps change / H baseline loss|

### Today, routine and session

|Requirement|State|Evidence and gap|Impact and correction|DB / risk|
|---|---|---|---|---|
|Personalized time-based greeting|P P1|F/Today:38–45 always Hello plus name, R.|No daypart. Derive local greeting and refresh on visibility/time change.|None / L rollover|
|Monday–Sunday indicator|V P1|S/model.ts week, F/Today, R cross-year rail.|Retain ordering and visible today marker.|None / M date math|
|Completed flames, recovery moons|D P1|F/Today:55–82 shows check, leaf or date. Flame only for streak.|Status language diverges. Restore distinct symbols with accessible labels.|None / M non-color meaning|
|Dynamic anatomical hero|M P1|F/Today:85–139 flat accent, numbers and ring, no muscle mapping.|Focus unclear. Derive reviewed illustration from actual assignment, include unknown/rest states.|Catalog metadata / M mismatches|
|Start and resume populated workout|V P0|E1, T, S/StartWorkout copy plan and reload first pending item.|Preserve when seeding. Overnight exception in §7.|Existing sessions / H duplication|
|Water, calorie, supplement, treadmill cards|V P1|F/Today:30–37, R history show 850 ml, 420 kcal, 1 of 2, 20 min. Calories labeled Nutrition.|Retain live links and sums, align label and artwork.|None / M units|
|Saturday context and weight reminder|M P1|F/Today branches only on Sunday. S/reminders.ts, Edge lack Saturday weight.|No check-in cue. Add contextual action respecting logged status and preferences.|Preferences if push / M duplication|
|Sunday contextual content and explicit streak eligibility|V P0|F/Today and S/activity.ts, E5 and calendar tests. Count, Monday preview and explicit unique recovery.|Preserve eligibility and dedup while expanding recovery.|Existing recoveries / H streak|
|Full weekly overview|M P1|F/Workout only current plan, F/Plan:88–101 six tabs.|Cannot compare week. Show seven assignments together.|Existing reads / M small screens|
|Seven independently configurable days, recovery configuration|D P1|F/Plan mounts six editors. SQL1 limits weekdays 0–5, sessions Mon–Sat, recovery Sunday. S/activity.ts and Edge assume same.|Changing UI alone would fail. Agree how configurable rest interacts with Sunday before coordinating rules.|Checks and dated schedule / H history|
|Add exercises|V P1|F/Plan:67–85, E1 and T add two and start.|Keep ordered additions.|Existing items / M order|
|Edit, remove, reorder|U P1|F/Plan:12–66 controlled values, confirmed remove and array splice Up/Down. No reload assertion for these operations.|Test order, empty save, conflict and persistence. Warn before navigating away from unsaved forms.|Existing items / H lost edits|
|Copy to selected days|M P1|F/Plan only saves selected weekday.|Repeated entry. Preview targets, confirm collisions, copy independently.|Multiple owner rows / H overwrite|
|Running target|M P1|F/Plan generic seconds, no treadmill entry or running-specific goal.|No planned run guidance. Define target units and reuse suitable item fields.|Item metadata if needed / M units|
|Historical workout snapshot preservation|P P0|S/StartWorkout copies items. S/activity.ts change returns new objects. SQL1 stores JSON, permits owner updates. Demo resolves current name. Plan edit vs old summary not integration-tested.|Protect copied prescriptions, results and identity from later edits. Test old and active histories.|Versioned item shape / H history|
|Full-screen active exercise|V P1|A/Routes removes nav, F/Session:92–146 renders one active card and alternatives, R.|Retain focus and controls at narrow widths.|None / M tall content|
|Anatomical animation|D P1|F/Session reuses S/Demo schematic, R.|No verified form cues. Apply library safeguards above.|None / H incorrect motion|
|Right complete, left skip, undo, session resume|V P0|E1/E3/E6 and T. S/activity.ts thresholds, F/Session save lock, last-step undo, summary undo limited to latest today.|Retain accessible buttons, retry and snapshot after reload.|Existing versioned session / H double advance|
|Upcoming stacked cards, visible exercise queue|M P1|F/Session finds first pending and displays position only.|No preview. Derive bounded upcoming cards and queue from ordered items.|None / M rendering|
|Persistent working weights|P P1|F/Plan saves per-item kg. F/Session displays it read-only.|Prescription is reusable only within that plan. Distinguish actual working load and last-used value.|Session items with stable IDs / H history|
|Weight update history, quick increments, exercise progression charts|M P1|F/Session, F/Progress have no load editor, deltas or lift series.|Cannot track overload. Record confirmed changes and derive per-movement trends without rewriting earlier entries.|Load events or dated item values / H aggregation|
|Elapsed time|P P1|F/Session:52–66 computes rounded wall seconds only on summary.|No live elapsed view. Derive from start, handle background and resume.|Existing timestamps / M clocks|
|No rest timer anywhere|V P0|Source search and R, E1. Timers are lifecycle, OCR, feedback or reminder work. No rest countdown.|Maintain explicit negative test when adding elapsed and running clocks.|None / L scope|

### Intake, running, weight and recovery

|Requirement|State|Evidence and gap|Impact and correction|DB / risk|
|---|---|---|---|---|
|Water, calories, supplements within Intake|D P1|F/Today links directly to F/Water, Nutrition and Supplements. No parent route.|Provide shared access and recent activity while preserving deep links.|None / M return paths|
|Full-screen transparent water container, realistic level|P P1|F/Water:19–42, CSS:522–562. Full-viewport tinted background translated by capped percentage. No distinct vessel. Zero hides liquid immediately.|Retain visible actual amount, improve vessel and transitions at zero and over-goal.|None / M contrast|
|Animated surface|U P1|R water shows SVG wave, CSS linear 8s loop and transform fill.|Keep reduced-motion alternative and pause hidden work.|None / L motion|
|Small bubbles|M P2|F/Water has one SVG path only.|Missing intended detail. Add restrained optional movement with still fallback.|None / L battery|
|Water serving selection, add, undo and daily goal|V P1|R, E1 preset +250 and undo. F/Water offers 100/250/500 and custom, renders percentage of profile goal.|Preserve totals and presets. Test custom editing separately.|Existing events / M rounding|
|Water dated history and edits|U P1|F/Water:50–79 selects a date, edits events and undoes newest created for selected day.|Verify correction order and historical date after reload.|Existing events / M wrong day|
|Historical water goals and analytics|P P0|F/Progress renders daily ml and totals. F/Water recalculates all dates from p.water. Goal history missing (§7).|Cannot assess past attainment. Join effective goals to recorded volume.|Goal history / H retroactivity|
|Food name and calories, saved meals, one-tap reuse|V P1|F/Nutrition:30–113, E1 logs Toast and reuses Breakfast. Multiple foods become one combined label and sum.|Retain quick actions. Validate long combined labels and multi-food totals.|Existing snapshots / M lost detail|
|Personal food library, frequent and favourite foods|M P1|F/Nutrition offers meals and recent items only. S/model.ts has no reusable food identity or favourite.|No searchable personal collection. Derive frequency, persist reusable choices and favourites.|Owner food metadata / M duplicates|
|Recent foods|U P1|F/Nutrition:23–29 takes six distinct lowercased names in creation order.|Same-name portions collapse. Verify intended portion and reuse across dates.|None / M wrong portion|
|Historical calorie preservation|P P0|F/Nutrition copies food values into meal and new nutrition row. No test editing source after reuse.|Keep logged kcal fixed independently of reusable food updates. Verify edit and delete isolation.|Existing values / H totals|
|Date-based food management|U P1|F/Nutrition date input, edit, duplicate and confirmed delete use selected day. E1 tests today only.|Test previous day corrections and future rejection.|Existing nutrition / H misdating|
|Dynamic supplement creation and multiple daily occurrences|V P1|F/Supplements, E1 saves 08:00 and 16:00, marks first. R shows separate slots.|Preserve independent state.|Schedules and intakes / M slot changes|
|Custom units|P P1|F/Supplements:137–145 optional free-text dose only.|Unit can be typed but cannot be interpreted separately. Preserve legacy text when structuring amount and unit.|Dose fields / M conversion|
|Selected weekday scheduling|U P1|F/Supplements:110–161 day switches, deduplicated times, edits effective tomorrow. S/activity.ts selects latest applicable version.|Test subset and archive boundaries after reload.|Existing history / M past adherence|
|Training and recovery schedules, optional calorie linking|M P1|S/model.ts Schedule has days and times only. Intakes have no nutrition link.|Manual synchronization risks double counting. Derive day type and save or undo linked calories atomically.|Schedule mode and unique event link / H totals|
|Individual supplement graphs, adherence|V P1|R, F/Supplements:12–66 plots 14-day percentages and totals. F/Progress supports range. Unit checks previous schedule.|Preserve scheduled-slot denominator. Verify archived days separately.|Existing history / H denominator|
|Duplicate occurrence prevention|V P0|SQL1:165–176 unique owner/day/supplement/slot, composite owner FK, SQL3 whole minutes, DB rejects duplicate.|Retain constraints. Distinct supplements sharing names remain possible.|Existing key / H duplication|
|Full-screen running timer|M P1|F/Treadmill:50–137 scan/form and plots only.|Cannot time live run. Provide separate running timer with confirmed handoff and no rest countdown.|Reuse completed runs / M interruptions|
|Manual duration and calories|V P1|E1 saves 30 minutes, 120 kcal. F/Treadmill stores expenditure separately.|Keep manual path independent of camera.|Existing runs / M units|
|Optional distance, speed, incline and multiple daily sessions|U P1|F/Treadmill maps empty optional fields to null. SQL1:201–219 allows many rows. Weekly charts sum events.|Test two same-day saves, decimal values and negative incline.|Existing events / M precision|
|Image recognition with editable confirmation|P P1|E3 local synthetic image yields 123 kcal without save. B/recognition.ts parses labels and clocks. F/Treadmill uses editable defaults. Form keyed by status can reset manual draft on scan.|Verify corrected save, preserve drafts on failure, flag uncertain units.|None / H wrong values|
|Real camera capture and recognition|H P1|F/Treadmill file capture hint and photo fallback. Browser input injection only.|Test actual consoles, glare, denied permission and return from camera.|None / M privacy|
|Weight baseline, latest measurement, target, historical chart|V P1|F/Weight:12–36, S/activity.ts, unit suite, DB and R. Latest measured timestamp wins, baseline fallback, optional target and SVG series.|Keep distinct measurements. Address uneven time spacing in plots.|Existing weights / H chronology|
|Any-day weight logging|U P1|F/Weight date-time input capped at now. E1 logs today. No weekday constraint.|Test backdating, repeated day and timezone edits.|Existing weights / M midnight|
|Interactive ruler, scale recognition|M P1|F/Weight numeric sheet only. B/recognition.ts handles treadmill formats only.|No quick selection or scale scan. Keep manual correction, validate separate scale units and confirmation.|Reuse kg rows / H unit errors|
|Previous measurement comparison|D P1|F/Weight:17–24 compares with baseline only.|Recent change obscured. Compare adjacent measurements and retain separate baseline delta.|None / M ordering|
|Sunday recovery experience|P P1|F/Today inline recovery action, active count and Monday link. SQL1 one Sunday event.|Limited context. Keep explicit confirmation and provide dedicated recovery surface.|Existing event / H streak|
|Animated sleeping dumbbell, rest duration, optional feeling|M P1|F/Today uses Leaf. S/model.ts recoveries has no feature fields.|No qualitative review. Add still-capable mascot and optional inputs without invalidating previous logs.|Extend recovery payload / M old records|

### Progress, weekly report and identity

|Requirement|State|Evidence and gap|Impact and correction|DB / risk|
|---|---|---|---|---|
|Activity heatmap|P P1|F/Progress:42–70, R binary active calendar with future days excluded.|No graduated density or activity type. Define intensity and distinguish recovery, pre-join and absent data.|Existing event reads / M interpretation|
|Workout consistency|P P0|F/Progress counts all non-Sundays to date and finished sessions. S/activity.ts requires a done item for streak. All-skipped finals still count as workouts in Progress.|Totals differ from qualifying days. Label each measure, respect join and actual schedule.|Schedule history / H metrics|
|Running duration, running calories, body weight, food calories, water, supplements|P P1|F/Progress:74–116 and S/Chart, R with 60 days, E1 summary. Visible daily series with totals where additive, latest kg per day and occurrence percentages.|Retain separate units and source events. The overview rendered. Reconcile each plotted value against its source before sign-off.|Existing data / H range math|
|Lifting weight history|M P1|F/Progress no series from session loads.|Cannot see lift trends. Use confirmed per-movement working weights.|See session findings / H semantics|
|Recovery analytics|P P1|S/activity.ts merges recovery into active dates. F/Progress has no separate series.|No recovery trend. Separate counts and any newly collected duration/feeling.|Recovery data / M denominator|
|Date range filters|P P1|F/Progress:10–44 this week, last week, month picker. No arbitrary interval. Streak remains current.|Range exploration limited. Label lifetime values and maintain filter state for drill-down.|Bound reads / M timezone|
|Previous-period comparisons and individual full-screen analytics|M P1|F/Progress, A/Routes. Selecting last week replaces data. Charts embedded.|No side-by-side changes. Provide matched elapsed periods, separate detail views and zero-data handling.|Derive from events / H comparison|
|Sunday report notification|P P1|S/reminders.ts, unit test and Edge summarize distinct active days only. SW opens /today.|No link to report. Route by week, minimize lock-screen detail.|Delivery metadata / M deep link|
|Closed-app delivery|X P1|F/Notifications, B/push.ts, SQL2, Edge, supabase/schedule.sql require configured production worker, keys and scheduler. Linked status unknown.|Cannot certify delivery. Verify with staging subscriptions and denial cases.|Push configuration / H privacy|
|Dedicated weekly report route, historical reports, previous-week comparison|M P1|A/Routes and F/Progress have no report component or week-addressable route.|Cannot revisit a report. Derive by week and compare once dates and goals are trustworthy.|Bounded reads first / H historical drift|
|Weekly report workout summary, streak, running, calories, water, supplements, body weight and recovery|M P1|S/reminders.ts emits only active days. F/Progress contains some inputs, no report outputs.|No consolidated review. Share period calculations, define as-of streak and incomplete days.|Events and dated goals / H parity|
|Privacy-aware image export|M P1|No report/export path in A/Routes or F/Progress.|Cannot share selectively. Preview redactions, exclude identifiers by default and verify rendered pixels before explicit sharing.|None / H disclosure|
|Premium identity card, avatar, Fitreak branding|D P1|F/Profile:45–65 plain hero. F/Today initial link only. S/ui Brand absent on card.|Weak identity. Provide branded card and accessible avatar fallback.|Avatar reference if uploaded / M privacy|
|Member-since date|P P1|F/Profile prints raw profiles[0].day, first profile save may differ from signup.|Potential wrong date. Choose authoritative membership date and format locally.|Verify join source / M timezone|
|Starting weight, current weight, goal and streak|V P1|F/Profile, R confirm baseline, latest/fallback kg, objective and streak.|Preserve when moving preferences.|Existing fields / M fallback|
|Height, target weight and weekly schedule on card|P P1|F/Profile shows height and target only under Settings, schedule via link.|Important context hidden. Surface agreed details with optional blanks.|Existing fields / L layout|
|Experience and completed workouts on card|M P1|F/Profile lacks both, S/model.ts lacks experience.|Incomplete summary. Collect experience and derive qualifying completions.|Profile field / M counting|

### Sounds, haptics and installability

|Requirement|State|Evidence and gap|Impact and correction|DB / risk|
|---|---|---|---|---|
|Sound family, volume and preview|M P1|S/feedback.ts defines one sine family and fixed gain. F/Profile switches only.|No calibration. Add explicit preview and bounded volume, preserve opt-in.|Preference fields / M loudness|
|Independent sound and vibration switches|V P1|R, F/Profile, S/feedback.ts and ui.test.tsx confirm separate preferences and unavailable API fallback.|Retain visual status and independent opt-ins.|Existing flags / M consent|
|Exercise completion, skip, undo, water, meal, supplement, achievement and error cues|U P1|F/Session, Water, Nutrition, Supplements, Today and A/App call S/feedback.ts after save or on failure. Finish or milestone can replace last exercise cue. 160ms suppression.|Actual output unverified. Exercise each trigger, including silent fallback and repeated saves.|None / M duplicate feedback|
|Weight feedback|D P1|F/Weight uses generic action save. No distinct weight cue.|Ambiguous confirmation. Add event mapping and specific accessible status.|None / L consistency|
|Capability detection|P P1|S/feedback.ts catches AudioContext failures, optional vibrate. F/Profile does not expose unavailable state. stopFeedback wraps multiple operations in one try.|A thrown oscillator stop could skip close and cancellation. Isolate cleanup and show capability without promising playback.|None / M lifecycle|
|Physical sound and vibration|H P1|Browser fallback test cannot demonstrate perceived output.|Verify activation, mute, device limits, backgrounding and independent preferences.|None / M device variance|
|Original app icon, Apple Touch Icon, maskable declarations|V P1|scripts/icons.mjs, public/icons/{180,192,512}.png, index.html, public/manifest.webmanifest use project mark and any maskable entries.|Preserve mark. Verify OS crop and update baked colors.|None / M cached icons|
|Correct manifest and standalone configuration|P P1|Manifest id, start and scope /, standalone and PNGs. Background and theme still #090D0C. index.html repeats old colors.|Launch flash can disagree with palette. Align static defaults and check served files.|None / M installed updates|
|Safe areas|P P1|index.html viewport-fit=cover, CSS body, dialog, nav and water insets. Fixed nav lacks lateral inset padding.|Test rotated phones and keyboard placement. Resolve §6 intersections.|None / M edges|
|Installation experience and real standalone launch|H P1|F/Profile details gives manual instructions. No guided prompt. Manifest alone cannot prove OS behavior.|Check browser menu, iOS home screen, cold start, navigation and masks.|None / M platform|
|Update behavior|U P1|A/Updates and SW offer waiting worker activation and reload on controller change. No two-version test.|Potential unsaved draft loss. Test deferral, multi-tab changes, stale chunks and active workout recovery.|None / H reload|
|No Internet screen and automatic reconnection|V P0|E4 offline reload, E1 offline/online draft, A/App:222–272 hides and inerts workspace. Online event and HEAD retry.|Keep draft. Separately validate captive portal and API-only outage since probe checks origin and ignores HTTP status.|None / H unsaved work|
|No private offline DB, persistent fitness cache or offline mutation queue|V P0|B/db.ts no-store, A/App memory-only QueryClient and online guard, scripts/shell.mjs allowlist, SW GET only, E4 Cache Storage inspection. SDK session and theme are separate.|Preserve static-only cache. Recheck browser storage after real account switch.|None / H privacy|

### Athletic Minimalism and accessibility

|Requirement|State|Evidence and gap|Impact and correction|DB / risk|
|---|---|---|---|---|
|Mint Pulse #27F2BE on #090C0B, Volt #FFDC24|D P1|CSS:13–40. Computed Mint accent #70F5BC, hero rgb(112,245,188), background rgb(9,13,12). Volt accent #E4FF36, background rgb(9,10,8). index.html, manifest and scripts/icons.mjs also bake old values.|Mismatch across launch, brand and app. Update shared sources and test contrast.|None / M contrast|
|Glacier, Ember, Orchid, Carbon|M P1|F/Profile:70–84, S/model.ts and SQL1 theme check permit only mint and volt.|Four choices impossible. Extend validated enum and tokens together.|Profile check / M older clients|
|Dark, light, system on all six|P P1|Two dark palettes rendered under simulated light preference. CSS:46 forces dark. No mode field or system appearance listener.|Only 2 of 18 theme/mode combinations selectable. Store mode independently and test live system changes.|Profile mode / M flash|
|Barlow Condensed ExtraBold or Black numbers|V P1|CSS:1–6,260–272 Score loads Barlow Condensed Latin 800. Computed 390 tally uses Score.|Retain tabular large digits. Keep units secondary, including Profile kg and Progress days currently at score size.|None / L wraps|
|Space Grotesk headings and Manrope UI|D P1|CSS:7–12,45–55,115–133. Computed h1 and body Inter. No requested display/UI fonts.|Weak role differentiation. Verify font licenses, fallback metrics, hierarchy and line breaks.|None / M reflow|
|Premium rounded access, distinct illustrations, selective glass, independent tracking|P P1|R Today uses six repeated two-column icon tiles, flat hero, duplicated Progress link. Water has translucent readout. Session and Water omit nav, most trackers retain it.|Features hard to distinguish. Prioritize task-specific illustration and immersive tracking, avoid adding decorative glass by default.|None / M recognizability|
|Consistent spacing, desktop widths, useful empties|P P1|CSS:67–84,250–256,380–386,674–678 mixes 720/1140 max widths via :has(.wide), 12/16/20/24/32 gaps. R empty Workout repeats Plan workout and Edit plan above blank area. F/Workout filters finished rows but checks all sessions for empty state.|Unclear next step and abrupt alignment. Give one primary empty action, check filtered list and reserve a coherent content frame.|None / M layout|
|Readable dates and graphs|P P2|R Profile, Water and S/Chart:84–105 show ISO dates alongside local dates. Weight uses zero-based scale and equal sample spacing. R 375 shows nearly flat line.|Actual changes and gaps hard to read. Format dates consistently and expose precise change, timestamps and sampling gaps.|None / M interpretation|
|Touch targets, focus, accessible status|P P1|S/ui, CSS:209–220,600–605. E3 restores Escape focus, E2 selected axe rules pass. Plan Browse demonstrations measured 351×23 at 390. Sunday Monday link and no-session Back also under 44px. Switch inputs 48×28 have enlarged wrapping labels. Repeated bars named Progress, no skip link, multiple h1s on Today and Session.|Enlarge actual link targets, use contextual names, coherent heading levels and skip access. Test keyboard under bar and with assistive technology.|None / M navigation|
|No clipping, overflow or shifts|P P1|§10 no document overflow or confirmed text truncation on sampled fixtures. Desktop loads shift. Fixed bar masks content.|Reserve route skeleton width and verify long data, zoom and intermediate focus.|None / M layout|

### Motion review

|Priority and state|Category and source|Evidence, impact and action|DB / risk|
|---|---|---|---|
|P1 P|Interruption and physicality, S/ui:200–260|Native sheets restore focus, but header dismissal is based on vertical displacement without a velocity decision or tracked sheet. Check cancellation and multi-touch before changing gesture handling.|None / M accidental dismissal|
|P1 P|Performance, A/Routes and CSS:69–74,377–385|Suspense skeleton and .wide can change main width. Desktop shifts correlate with wide routes. Record shifted nodes before assigning causality, reserve dimensions.|None / M layout|
|P1 P|Accessibility, S/Demo and CSS:426–440,750–755|Reduced motion stops diagrams but leaves a focusable Play/Pause control with hidden overlay. Clarify static state. Test live preference change and keyboard activation.|None / M focus|
|P2 P|Purpose, frequency, easing and cohesion, CSS:13–32,154–158,418–440,541–551,584–590, S/ui Metric|Frequent presses use 140ms scale, occasional forward routes and onboarding 280ms, per-card fade 240ms, progress 420ms, rare celebration and liquid 800ms. CSS tokens consistent. Counter uses separate 240ms JS interpolation. Keep cancellable updates, verify that rapid switches do not replay distracting motion.|None / L polish|
|P2 U|Direct manipulation, F/Session:92–122|Motion x and color values avoid per-frame React position state. Buttons available. Short drag, right and left pass. Profile reversals, snap-back and background fills under throttling before claiming smoothness.|None / M frame pacing|

Missing opportunities include a meaningful profile reveal, a short next-card transition when previews exist, and a still-capable Sunday mascot. Reduced motion should always reveal the same information immediately.

## 10. Screenshot evidence and verification

[Mint empty](audit-screens/mint-empty/) · [Mint history](audit-screens/mint-history/) · [Volt empty](audit-screens/volt-empty/) · [Volt history](audit-screens/volt-history/)

**336 actual viewport PNGs** = 14 screens × 6 sizes × 2 account states × 2 themes. Each folder uses WIDTH-SCREEN.png. The table links representative files directly. The 390×844 viewport is primary. Empty means a completed synthetic profile with focuses and no events or plans. History spans Nov 1–Dec 30, 2026, with six illustrative plans, prior workouts and skips, an active four-movement Wednesday, recovery, repeated water/food events, a saved meal, two daily supplement times, weekly weights and treadmill logs. Sunday advances to Jan 3, 2027 with the same records. Fixture values are illustrative HTTP responses independent of SQL. They are deliberately distinct from the required starter. Light OS preference was emulated throughout.

|Existing screen|390 Mint empty|390 Mint history|390 Volt history|1440 Mint history|
|---|---|---|---|---|
|today|[Empty](audit-screens/mint-empty/390-today.png)|[History](audit-screens/mint-history/390-today.png)|[Volt](audit-screens/volt-history/390-today.png)|[Desktop](audit-screens/mint-history/1440-today.png)|
|workout|[Empty](audit-screens/mint-empty/390-workout.png)|[History](audit-screens/mint-history/390-workout.png)|[Volt](audit-screens/volt-history/390-workout.png)|[Desktop](audit-screens/mint-history/1440-workout.png)|
|workout-plan|[Empty](audit-screens/mint-empty/390-workout-plan.png)|[History](audit-screens/mint-history/390-workout-plan.png)|[Volt](audit-screens/volt-history/390-workout-plan.png)|[Desktop](audit-screens/mint-history/1440-workout-plan.png)|
|exercises|[Empty](audit-screens/mint-empty/390-exercises.png)|[History](audit-screens/mint-history/390-exercises.png)|[Volt](audit-screens/volt-history/390-exercises.png)|[Desktop](audit-screens/mint-history/1440-exercises.png)|
|workout-session|[Empty](audit-screens/mint-empty/390-workout-session.png)|[History](audit-screens/mint-history/390-workout-session.png)|[Volt](audit-screens/volt-history/390-workout-session.png)|[Desktop](audit-screens/mint-history/1440-workout-session.png)|
|water|[Empty](audit-screens/mint-empty/390-water.png)|[History](audit-screens/mint-history/390-water.png)|[Volt](audit-screens/volt-history/390-water.png)|[Desktop](audit-screens/mint-history/1440-water.png)|
|nutrition|[Empty](audit-screens/mint-empty/390-nutrition.png)|[History](audit-screens/mint-history/390-nutrition.png)|[Volt](audit-screens/volt-history/390-nutrition.png)|[Desktop](audit-screens/mint-history/1440-nutrition.png)|
|supplements|[Empty](audit-screens/mint-empty/390-supplements.png)|[History](audit-screens/mint-history/390-supplements.png)|[Volt](audit-screens/volt-history/390-supplements.png)|[Desktop](audit-screens/mint-history/1440-supplements.png)|
|treadmill|[Empty](audit-screens/mint-empty/390-treadmill.png)|[History](audit-screens/mint-history/390-treadmill.png)|[Volt](audit-screens/volt-history/390-treadmill.png)|[Desktop](audit-screens/mint-history/1440-treadmill.png)|
|weight|[Empty](audit-screens/mint-empty/390-weight.png)|[History](audit-screens/mint-history/390-weight.png)|[Volt](audit-screens/volt-history/390-weight.png)|[Desktop](audit-screens/mint-history/1440-weight.png)|
|progress|[Empty](audit-screens/mint-empty/390-progress.png)|[History](audit-screens/mint-history/390-progress.png)|[Volt](audit-screens/volt-history/390-progress.png)|[Desktop](audit-screens/mint-history/1440-progress.png)|
|sunday|[Empty](audit-screens/mint-empty/390-sunday.png)|[History](audit-screens/mint-history/390-sunday.png)|[Volt](audit-screens/volt-history/390-sunday.png)|[Desktop](audit-screens/mint-history/1440-sunday.png)|
|profile|[Empty](audit-screens/mint-empty/390-profile.png)|[History](audit-screens/mint-history/390-profile.png)|[Volt](audit-screens/volt-history/390-profile.png)|[Desktop](audit-screens/mint-history/1440-profile.png)|
|settings|[Empty](audit-screens/mint-empty/390-settings.png)|[History](audit-screens/mint-history/390-settings.png)|[Volt](audit-screens/volt-history/390-settings.png)|[Desktop](audit-screens/mint-history/1440-settings.png)|

Workout and workout-plan are the Routine substitutes, exercises shows inline details, workout-session shows Back to workouts for an empty account. Nutrition represents calories and treadmill represents running. Sunday is a dated Today. No route exists for Weekly Report.

|Viewport|Examples|Initial nav intersections / 56|End / 56|Document overflow / 56|Largest fixed-size load shift sum|
|---|---|---:|---:|---:|---|
|320 × 700|[Today](audit-screens/volt-empty/320-today.png) · [Weight](audit-screens/mint-history/320-weight.png)|28|0|0|0.00362 Today|
|375 × 812|[Today](audit-screens/volt-empty/375-today.png) · [Weight](audit-screens/mint-history/375-weight.png)|30|0|0|0.00436 Today|
|390 × 844|[Today](audit-screens/volt-empty/390-today.png) · [Weight](audit-screens/mint-history/390-weight.png)|30|0|0|0.00440 Today|
|430 × 932|[Today](audit-screens/volt-empty/430-today.png) · [Weight](audit-screens/mint-history/430-weight.png)|28|0|0|0.00517 Today|
|768 × 1024|[Today](audit-screens/volt-empty/768-today.png) · [Weight](audit-screens/mint-history/768-weight.png)|24|0|0|0.02834 Today|
|1440 × 900|[Today](audit-screens/volt-empty/1440-today.png) · [Weight](audit-screens/mint-history/1440-weight.png)|22|0|0|0.11562 Progress|

Intersection means at least one visible-size main link, button, input, select or summary rectangle overlapped nav at scroll top, including partial edges. It is not a count of permanently unreachable controls. At 390, Today’s second tile row, the plan controls, meal reuse, treadmill incline and Profile installation area are examples. Scroll-end checks were clear. The only horizontal clipping candidates from non-visible overflow containers were 12 populated Water views, consistent with intentional 200% SVG wave masking. Screenshots were generated and geometry checked automatically, with representative visual inspection. No claim of exhaustive pixel review or arbitrary text-size coverage.

Separate fixed-size Playwright navigation runs used the small ready fixture plus an active session on all 14 routes at each size. PerformanceObserver summed layout-shift entries without recent input through font readiness plus 410ms. Wide Exercises and Treadmill also reached 0.11545 at 1440. These are local observations, not field Core Web Vitals. CSS:73 expands main once a .wide descendant mounts.

### Execution record

- Ran in a disposable copy of current source and configs without local environment files, using existing node_modules, Node 25.8.1 (docs recommend 24). Existing staged work, built outputs and user test-results in the project were preserved. Only this report and screenshots were added in the workspace.
- npm run typecheck, npm run lint, npm test and npm run build all exited 0. Vitest passed 23/23 in four suites (17 activity/calendar/OCR, one reminders, four jsdom component tests, one in-memory PGlite test). DB executes all three schema files against disposable synthetic roles only. No linked migration actions. Vite main 308.18 kB / 98.94 gzip and Supabase 218.68 / 56.64.
- npm run test:e2e initially hit a sandbox localhost restriction, then the default Playwright browser revision 1260 was missing. Using a temporary executable override to installed Chromium headless shell 1259, the unchanged six tests passed in 47.7s. No installation. E2 checks 13 routes at seven widths with fixed 844 height and selected desktop axe tags. Its mouse drag test alone does not establish touch.
- Additional npm run dev fixture passes used localhost and intercepted synthetic Supabase requests. Four screenshot cases passed, followed by eight additional checks (six fixed-size sweeps, size probe, one onboarding/touch flow). The initial touch locator matched six mounted editors. Selecting the visible button by role resolved the test ambiguity. At 390 actual simulated touch events advanced right then left, saving done then skip and showing summary.
- Deno was unavailable, so no fresh Edge typecheck. No hosted email, SMS, RLS, delivery, standalone install, camera hardware, physical haptics, iPhone, Android, screen reader, long-task trace or memory profile was claimed.

## 11. Database and performance findings

|Requirement or question|State|Evidence and consequence|Recommended correction|DB / risk|
|---|---|---|---|---|
|Does every mutation reload the account?|V P0|**No.** A/App:96–153 cancels conflicting reads, B/db.ts:28–50 writes one row with select().single(), filters and re-sorts the affected collection in memory. Failure refetches the whole snapshot. Manual retry and stale query lifecycle can refetch. Push subscription writes are separate.|Preserve acknowledged writes and optimistic versions. Avoid introducing full re-fetches per swipe.|None / H cache consistency|
|Bounded launch and history pagination|M P1|**All eleven account collections** aggregate every owned row at launch, SQL1:221–237. No LIMIT or cursor. Profile and plans constrained. Sessions with items, water, nutrition, meals, supplements with histories, intakes, weights, recoveries and treadmill grow. Synthetic JSON ~177k characters vs 562 empty, not measured network transfers.|Separate essential current state, active session and recent pages. Measure payload and latency by history size. Page older lists with deterministic dates and IDs.|Bounded RPCs / H partial state|
|Relevant indexes|P P1|SQL1 creates user_id/day desc indexes, unique owner/weekday, partial one unfinished session, recovery and intake uniqueness. Snapshot sorts by created_at desc,id. SQL2 indexes owners and claims. Date indexes cannot bound unfiltered history.|Use query plans on realistic staging data before adding cursor-specific indexes. Keep uniqueness.|Conditional indexes / M write cost|
|Date-bounded analytics|M P1|F/Progress and Treadmill filter client-side, S/activity.ts repeatedly filters intakes per slot. F/Progress calls doses across supplements per series. F/Nutrition builds recent names from full history. Edge Sunday already bounds dates.|Group by day once, use bounded reads/aggregates and retain true lifetime streak and baseline. Check missing data vs zero.|Read functions / H lost context|
|Swipe rendering and deck mounts|P P2|F/Session:16–48,92–122 mounts one keyed motion card. Each save copies items, rewrites session JSON, reorders session list. A/App busy, messages and fresh context invalidate consumers. F/Plan mounts six hidden/visible editors. No frame trace.|Keep one interactive card, cap previews, measure rerenders and acknowledgment latency before memoizing. Keep unsaved day drafts safe.|None initially / M staleness|
|OCR off main thread and release|P P2|B/recognition.ts:36–57 dynamically creates local Tesseract worker. Recognition in worker, text parsing and UI on main thread. F/Treadmill aborts after 45s or unmount. finally terminates worker, but abort listener attaches after async creation. Timeout can precede initialization completion.|Measure decode stalls and heap after repeated success, failure and cancellation. Handle late initialization and stale results. No proof of leak or complete reclamation.|None / M resource use|
|Stop hidden feedback and animation|P P2|A/App visibilitychange sets data-hidden and calls stopFeedback. S/Demo gates video/SVG. CSS:438 pauses animations, not all transitions, JS frames or Motion springs. S/ui Metric cancels on cleanup. Foreground reminder interval checks visibility.|Test actual tab transitions and reactivation. Stop pending hidden work where observed. Preserve silent fallback.|None / M resume|
|Validation and data longevity|P P0|SQL3 validates numeric movement shapes and result prefix. Schedule and meal checks largely validate outer arrays. Profile alerts only checked as object. S/activity.ts assumes valid nested fields. S/model.ts has no runtime decoder. SQL permits fractional set counts while editor requires integers.|Malformed owned data can break rendering or calculations. Validate nested data at writes and read boundaries. Test legacy variants before tightening constraints.|Compatible checks / H legacy rejection|
|Reliable reminder scaling|P P2|Edge pages devices 100 at a time, processes serially, queries profile per device, removes expired endpoints and claims before send. SQL2 prevents duplicate minute claims. Failed sends after claim can be missed. Deleting while offset paging can shift rows.|Test duplicate jobs and slow sends, use stable cursor and measured retry policy. Avoid sensitive notification bodies.|Delivery state if required / M duplicate push|

**Keep the consolidated model where it fits.** Per-event rows, version checks, account ownership, copied meal contents, ordered session JSON and dated supplement schedules support current atomic workflows. Normalizing every movement, food and schedule would add migration cost without resolving missing product behavior. Stable movement identity, durable initialization decisions, dated goals, configurable schedule history and actual working loads are the important missing facts. Derive reports, recent activity and frequency from authoritative events first. Any new persistence needs a concrete invariant, retention or measured access need.

## 12. External configuration and release gates

- **X P0** — docs/SETUP.md, docs/SECURITY.md, A/Auth and SQL1. Verify email delivery/redirects, token renewal, expiration, revocation, API permissions and cross-user CRUD in authorized staging. The user reports signup and login working. Phone enrollment, verification and linking require product work plus provider configuration. Missing code cannot be solved through configuration alone. Auth and RLS impact, high account-loss risk.
- **X P1** — docs/DEPLOYMENT.md, supabase/config.toml, supabase/schedule.sql, Edge, B/push.ts and SQL2. Confirm HTTPS production build, matching VAPID configuration, protected scheduled calls, Vault, Cron and network extension, opt-in, cleanup and expired endpoints. Function platform JWT verification is off and the handler checks POST and its dedicated secret. Actual deployment status unknown. Operational configuration and subscription data, high notification privacy risk.
- **U P1** — scripts/shell.mjs, SW, A/Updates, docs/DEPLOYMENT.md. Confirm root SPA rewrites, correct static MIME and OCR compression handling, worker revalidation, updates and offline cold start on the target host. No DB impact, high stale-client risk. Provider preview terms reviewed, bundled author notices still need inspection before use.

## 13. Physical-device verification

**H P1 for each row.** No schema change implied. Chromium touch simulation cannot establish real device behavior.

|Surface and source|Acceptance check and regression risk|
|---|---|
|A/Routes, CSS, F/Session, S/ui|iPhone Safari and installed mode plus Android Chrome. Test home indicator, landscape, browser chrome, keyboard, large text, interruptible gestures, vertical scrolling, focus return, VoiceOver and TalkBack. High risk of unreachable actions.|
|S/Demo, F/Water, S/feedback.ts|Check visibility, stills, reduced motion changes, long sessions, frame pacing, audio activation, blocked playback and supported/unsupported vibration. Medium battery and accessibility risk.|
|F/Treadmill, B/recognition.ts|Camera denial, glare, rotated photos, ambiguous decimals, low memory, background return, manual correction and cancellation. High data quality risk.|
|F/Notifications, B/push.ts, SW, manifest and A/Updates|Install, icon crop, standalone cold start, permission refusal, closed-app delivery, sign-out cleanup, multi-version update and offline reconnection. High privacy and recovery risk.|

## 14. Recommended corrections and open decisions

Separate onboarding completion from step numbering before expanding the questionnaire. Confirm the starter prescription policy, what a configurable Sunday means for eligibility, and how treadmill targets relate to completed run logs. Agree on privacy defaults for exports and which additional personal fields are optional. Keep baseline and historical event semantics independent from current preferences. Avoid treating a blank plan or a missed notification as permission to change user data.

## 15. Prioritized implementation batches

|Batch|Priority|Independent scope and dependency|
|---|---|---|
|1|P0|Starter definitions, initialization and safe adoption. Exact boundary below.|
|2|P0|Identity, recovery, device logout and deletion, isolation and retry safety. Preserve existing user IDs.|
|3|P0|Membership boundary, effective goals, calendar consistency, overnight resume, validated historic data. Settle schedule rules before changing Sunday constraints.|
|4|P1|Five destinations, desktop sidebar, mobile clearance, accessible controls, typography, six themes and three modes.|
|5|P1|Expanded optional onboarding and identity reveal, profile and preferences after identity and step migration design.|
|6|P1|Weekly editor, copy and custom movements, accurate media, Today art, queue, actual lifting progression and elapsed time.|
|7|P1|Intake and trackers, food reuse, supplements, water, running, scale, Saturday and recovery experiences.|
|8|P1|Bounded data access, shared analytics, historical weekly reports, protected export and Sunday links.|
|9|P1–P2|Feedback settings, delivery, PWA and device release checks. Motion and load refinements follow measurement.|

P3 optional — add retained visual comparison baselines or larger synthetic performance scenarios after required behavior stabilizes. No dependency or new product surface is required for this audit.

## 16. Components to preserve

Keep A/Routes lazy feature boundaries, per-account cache teardown, the online gate, no-store requests, RLS and version checks, the baseline trigger, one active session, copied snapshots and rejection-before-advance behavior. Retain S/activity.ts pure date logic where compatible, manual button alternatives, S/ui native dialogs and feedback regions, S/Chart keyboard range alternative, S/Demo visibility pattern, manual OCR fallback, private static shell allowlist and the isolated test infrastructure.

## 17. Regression risks

Highest risks are silently repopulating intentionally cleared days, splitting identities, unlocking baseline through step renumbering, double-counting uncertain saves, recalculating history from today's schedule or goals, and substituting an incorrect demonstration. Track old snapshot compatibility, account switching, time-zone and midnight boundaries, rapid repeated input, push after logout and cache invalidation across all batches. Avoid freezing a partial snapshot as an all-time streak. Treat destructive account actions and irreversible data changes as separate reviewed releases.

## 18. Acceptance criteria by batch

1. **Starter** — exact §8 sequence, 34 assignments, 22 identities, 6/6/5/6/6/5/0, two independent owners, Wednesday 0/5 with Start workout. Interrupted completion rolls back. Retrying or concurrent completion produces one set. Existing empty, customized, deleted and partially scheduled cases remain unchanged without explicit adoption.
2. **Identity and safety** — one verified phone/email user ID retains history. Test recovery links, invalid/expired challenges, password reveal, session renewal, local/global sign-out, cancellation and confirmed deletion. Prove owner isolation and idempotent retry with lost responses on disposable accounts.
3. **Dates and integrity** — neutral pre-join dates, consistent denominators, unchanged historical goals after edits, overnight card matches resumed session, no duplicate streak dates. Validate malformed payload handling and historical schedule boundaries.
4. **Shell and design** — exactly five ordered tabs and equivalent collapsible desktop navigation. Preserve deep links. Validate computed colors, fonts, all 18 mode combinations, zoom, keyboard focus, safe areas, no obscured actions and fixed-size shift checks across six sizes.
5. **Onboarding and profile** — map all 20 requested stages, resume legacy drafts, skip optional fields, preserve existing completed accounts and locked baseline. Verify all listed profile details, avatar fallback and reveal.
6. **Training** — seven editable days under agreed rules, copy only selected days, no shared mutations. Exact reviewed clips with credit and reduced-motion stills, no incorrect fallback. Verify queue, load history, increments, chart, resume, undo and elapsed time. No rest timer.
7. **Tracking** — dated intake feed matches source logs. Verify serving history and water motion, reusable and favourite foods, historical calories, day-type supplements and atomic linked undo, two daily runs, manual and camera confirmation, weight comparison, ruler and optional recovery fields.
8. **Analytics** — reconcile each series and weekly section to dated fixtures including gaps and prior periods. Verify historical navigation, redacted export, correct notification destination and bounded query sizes without losing lifetime totals.
9. **Release** — exercise every cue with independent preferences and unavailable hardware. Pass §12–13 gates, two-version updates, static-cache inspection, offline/reconnect tests and repeated OCR/gesture profiling. Keep unsupported devices fully usable.

## Recommended first implementation batch — restore a usable starter week

Limit the first change to the **22 stable exercise definitions and exact ordered starter template**, a one-time owner-scoped initialization decision, atomic new-onboarding provisioning, explicit preview and opt-in for missing days on existing accounts, consistent Today/Workout counts and start actions, and the batch 1 regression tests. Keep Sunday as the existing explicit recovery day for this initial template. Preserve the existing nine definitions and all saved names. Use honest unavailable media where exact approved assets are absent. Confirm unspecified sets, reps, loads and run targets before assigning values. Exclude bulk backfill, account changes, navigation redesign, new analytics, vendor imports and rest timers. No correction has been applied.
