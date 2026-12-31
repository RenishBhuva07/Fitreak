# Fitreak · Exercise Media Attribution & Licensing Manifest

## 1. Evaluated Third-Party Sources

| Source | Evaluation Outcome | Reason |
| --- | --- | --- |
| **RepDB** (`repdb.co/exercise-animations/`) | Excluded | Published under CC BY-NC 4.0 (NonCommercial); incompatible with commercial distribution without a separate paid license. |
| **free-exercise-db** (`yuhonas/free-exercise-db`) | Excluded | JSON metadata is Unlicense, but repository explicitly warns that bundled images originate from an upstream source and cannot be assumed public domain for commercial use. |
| **wger** (`wger-project/wger`) | Excluded | Mixed community/Wikipedia image uploads under CC-BY-SA 3.0/4.0 with inconsistent illustration styles and ShareAlike obligations. |

## 2. Shipped Exercise Media Inventory

All **31** catalog exercises (the **22** unique starter routine movements plus **9** legacy catalog movements) use **Fitreak Original** project-controlled vector key-pose diagrams (`src/features/catalog.ts`, `src/shared/Demo.tsx`).

- **Creator / Copyright Holder**: Fitreak
- **License**: Project-controlled (first-party)
- **Redistribution & Commercial Use**: Unrestricted for Fitreak builds and offline Service Worker caching
- **Modifications**: Authored directly as inline SVG key-pose paths with equipment silhouettes and primary muscle-region highlights
- **File Size / Bundle Impact**: Vector coordinates only (no external GIF/MP4/PNG binary bloat; zero network dependency)

### Covered Exercises (31 / 31)

- **Starter Routine (22 / 22)**: `front-squat`, `barbell-reverse-lunge`, `glute-bridge`, `side-lying-lateral-raise`, `ez-bar-upright-row`, `treadmill-run`, `reverse-grip-lat-pulldown`, `bent-over-dumbbell-row`, `kneeling-cable-row`, `dumbbell-biceps-curl`, `cross-body-hammer-curl`, `incline-dumbbell-press`, `machine-chest-fly`, `decline-dumbbell-fly`, `single-arm-tricep-pushdown`, `smith-machine-front-squat`, `single-leg-box-squat`, `banded-lateral-walk`, `pull-up`, `one-arm-kettlebell-row`, `incline-dumbbell-curl`, `concentration-curl`.
- **Legacy Catalog (9 / 9)**: `push-up`, `bent-over-row`, `overhead-press`, `curl`, `overhead-extension`, `squat`, `crunch`, `jumping-jack`, `high-knees`.

## 3. Adding Future Exercise Demonstrations

1. Add the exercise entry to `RAW_EXERCISES` in `src/features/catalog.ts` with `id`, `name`, `group`, `primaryMuscles`, `secondaryMuscles`, `equipment`, `prop`, `trackingKind`, `instructions`, `guidance`, and `poseIndex`.
2. If incorporating a self-hosted still image (`.webp`/`.png`) or controllable video (`.mp4`/`.webm`), populate `still` and `video` paths and record the exact source URL, creator, license version, attribution text, redistribution rights, and modifications in this manifest and in `docs/ASSETS.md`.
3. Never use animated GIFs where pause/resume controls are presented, and never hotlink external URLs.
