# Fitreak · PRODUCT

Sign up or restore email access, answer one question at a time, set personal goals and choose training focuses. Today leads to an editable Mon–Sat plan, searchable demonstrations, a resumable session with swipe or buttons and undo, then summary. Sunday requires explicit recovery. No rest timer, recommendations, social features or monetization.

Log water by event, personal calories by portion including reusable meals, scheduled supplement occurrences, weekly kg measurements and treadmill minutes and kcal. Confirm local OCR suggestions before saving. Keep expenditure separate. Review dated progress, manage profile, opt into feedback and reminders. All private records require connectivity. See TASKS for acceptance checks.

## Journeys and acceptance

- Email signup, sign-in or recovery leads to one authenticated account. Restore the session on reload. Reject private routes before sign-in. Sign-out clears account memory.
- Welcome → name → height (cm) → original weight (kg) → objective → optional target (kg) → water (ml) → food energy (kcal) → six optional training focuses → reminder preferences → confirmation. Back carries entered answers. Save each step online. No automatic target or dosage.
- Today shows date, name, streak, Monday–Sunday status, the current plan and six live shortcuts. Sunday offers Log Recovery, a weekly total and Monday preview. Never infer recovery.
- Plan each weekday separately. Choose movements from the local catalog. Configure sets, optional reps, load or seconds. Reorder with buttons. Starting a session snapshots the plan. Confirm right swipe or Done, left swipe or Skip. Keep position until saved. Resume, undo the latest action, review skipped movements and elapsed time, or confirm deletion. See DECISIONS for streak rules.
- Scan or select a treadmill image, inspect local candidates, correct and explicitly confirm minutes and kcal. Optional km, km/h and incline percent. Always allow manual entry. No image storage.
- Add 100, 250, 500 or custom ml, undo the most recent entry or edit a dated log. Cap the graphic at full while displaying actual intake. Give one cue on crossing a personal target.
- Enter the total calories for a named portion, unit and optional category. Duplicate, edit or delete a dated entry. Save selected foods as a meal and reuse from shortcuts. Do not infer nutrition values or a deficit.
- Schedule named supplements with optional dose labels, weekdays, one or more times and independent reminder flags. Take or undo individual occurrences and review historical adherence. Archive preserves intake history.
- Record kg weekly, correct any timestamp or weight and compare latest with the locked initial value. Keep changes neutral.
- Review current week, previous week or calendar month. Show active dates, training completion, streaks, logged calories and water, treadmill records, weight measurements and supplement adherence. Missing samples stay absent. Zero log totals mean no recorded amount.
- Profile links to editable goals, plan, reminder times, device opt-in, theme, motion, sound and vibration. Never require audio, vibration or a camera.
- An offline launch must show a reconnect action. Keep drafts in memory during network loss. Save only after server acknowledgement. No private offline browsing or background write queue.

## Starter routine

The final onboarding action creates six independently editable owner plans from the approved 34-slot schedule in src/features/starterRoutine.ts. Sunday is recovery. Monday through Saturday contain 6, 6, 5, 6, 6 and 5 exercises respectively. The 28 resistance slots are repetition-based. Pull-Up, Glute Bridge, Single-Leg Box Squat and Banded Lateral Walk use bodyweight or band resistance without kg. Each set starts at 12 reps and loaded movements start with unspecified kg. Each treadmill entry starts at 15 minutes with optional speed and incline. Expenditure comes from actual treadmill logs.

Members may edit each set in Plan or in the active session. Starting a workout copies its prescription and suggests previously recorded kg for blank strength sets. Completed history and future plan values remain independent. Workout offers legacy accounts a confirmed choice of missing weekdays.
