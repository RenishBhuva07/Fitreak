# Fitreak · ASSETS

RepDB preview excluded under CC BY-NC 4.0. See https://repdb.co/exercise-animations/ . Use original schematic movement illustrations pending expert review.

## Shipped inventory

| Asset | Origin and author | License and redistribution | Location |
| --- | --- | --- | --- |
| Fitreak mark and app icons | Original work for this project | Project-controlled, no third-party attribution | src/shared/ui.tsx, scripts/icons.mjs, public/icons |
| Thirty-one movement diagrams | Original Fitreak SVG key poses, equipment silhouettes, muscle highlights, and guidance | Project-controlled. Illustrative only, no anatomical certification | src/features/catalog.ts, src/shared/Demo.tsx, docs/EXERCISE_MEDIA_MANIFEST.md |
| Liquid waves, score graphics, charts | Original Fitreak CSS and SVG | Project-controlled | src/features/Water.tsx, src/index.css, src/shared |
| Audio cues | Original synthesized Web Audio effects | Project-controlled, no samples or music | src/shared/feedback.ts |
| Inter Variable Latin | Inter Project Authors via Fontsource | SIL OFL 1.1, redistribute with notice | node_modules/@fontsource-variable/inter, public/licenses/inter.txt |
| Barlow Condensed Latin 800 | Barlow Project Authors via Fontsource | SIL OFL 1.1, redistribute with notice | node_modules/@fontsource/barlow-condensed, public/licenses/barlow.txt |
| Lucide icons | Lucide contributors | ISC and included upstream notices, retain license | lucide-react, public/licenses/lucide.txt |
| OCR runtime and English model | Tesseract.js contributors, Tesseract core, @tesseract.js-data/eng by Balearica and contributors | Apache 2.0 runtime, npm language package declares MIT. Preserve notices and review upstream model attribution before release | scripts/ocr.mjs generates public/ocr from npm, public/licenses/tesseract.txt |

Regenerate PNGs with node scripts/icons.mjs. OCR assets stage automatically before dev and build. CSS loads local WOFF2. The catalog has optional video and still fields for approved local MP4 or WebM clips. Fallback is a fixed-ratio SVG whose initial pose doubles as the still. Do not add third-party media without recording source, attribution, redistribution rights and review. RepDB commercial access would require a separate license. No purchased assets or vendor previews are bundled.
