# Fitreak · DATABASE

Use auth.users ownership, RLS and local dates. Plans and sessions own ordered immutable-by-copy item snapshots. Separate baseline and dated weights. Keep supplement schedule versions.

## Apply in lexical order

1. 202612300001_core.sql creates profiles, plans, sessions, recoveries, water, nutrition, meals, supplements, intakes, weights and treadmill. Each row belongs to auth.users with cascading deletion. UTC instants accompany local calendar dates. A per-table user/date index supports scoped history. The security-invoker snapshot RPC returns arrays of the caller's rows.
2. 202612300002_push.sql creates authenticated owner-only device subscriptions and service-only notification_deliveries with one claim per subscription and minute.
3. 202612300003_validation.sql validates ordered items, status prefixes, plan names, focus count, schedule structure, slots and meal contents.

One profile owns the onboarding step, baseline, goals and preferences. Lock the baseline and completed step after onboarding. Plans are unique by owner and weekday (Monday 0 through Saturday 5). Only one unfinished session per owner. Recovery is unique by owner and Sunday. A composite key keeps intake owners aligned with supplements. Each supplement/day/slot can be logged once.

Independent events are rows. Ordered plan items, copied session details, selected meal foods and schedule versions are bounded aggregates stored as JSONB to make each dependent write atomic. Catalog metadata lives in the versioned app bundle. There is no public writable catalog. Update the TypeScript model and migration tests with schema changes.

The optional schedule.sql is operational configuration. Run it separately after Vault setup. Never run it in PGlite. Review retention of delivery records before scaling.

Batch 01 adds a local fourth migration, 202612300004_starter_routine.sql. The authenticated invoker function locks the caller’s profile and inserts selected missing weekday plans in one transaction. It records adopted weekdays to prevent recreation after removal. New-onboarding mode advances step 10 to 11 atomically. Existing-account mode requires a completed profile and explicit selection by the caller. Sessions are outside this write path.
