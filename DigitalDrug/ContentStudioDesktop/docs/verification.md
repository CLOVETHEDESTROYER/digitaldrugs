# Windows milestone verification

Verified October 28, 2026 (America/Denver). Both the development application and packaged Windows x64 application were exercised through Playwright's Electron driver. Mac runtime/hardware checks and the new CI workflow have not been run.

## Functional checks

- Production TypeScript/Vite build passed.
- Eight Node unit/integration tests passed, including a real FFmpeg encoding job and cancellation cleanup.
- Library loads from the existing catalog; search and recording selection work.
- Play advances the audio clock; pause stops it. Seeking to the clip's end and replaying from the start work.
- All ten visual presets load without renderer errors.
- Square/portrait changes, Ocean decoding, captions, quality and clip-length controls work.
- Packaged application exported 300 frames to a 10-second 720×1280 portrait MP4 with stereo audio, SRT and versioned settings receipt.
- Packaged application also exported 300 frames to a 10-second 1920×1080 landscape MP4.
- The first exported MP4 was decoded end to end with FFmpeg: H.264, 30 fps, stereo AAC at 44.1 kHz, 10.00-second duration.
- Cancelling an export leaves no partial output folder. Malformed export requests and out-of-order frames are rejected.
- Desktop at 1536×1024 and narrow layout at 390×844 fit without horizontal overflow.
- No renderer errors were recorded during the successful packaged application checks. See `windows-qa.json`.

Generated sample videos are retained under ignored `release/samples/`. Temporary failed screenshots and duplicate QA exports were removed. The verification script can recreate its artifacts under ignored `output/`.

## Design review

Reference: [generated studio concept](studio-concept.png). Final implementation: [desktop screenshot](studio-preview.png) and [narrow screenshot](studio-narrow.png). All were inspected directly with `view_image`; the desktop comparison used the concept's native 1536×1024 dimensions. The Browser Use service returned `insufficient_credits`; local Playwright was the fallback and tested the real packaged application.

| Comparison point | Review and result |
|---|---|
| Layout | Shared three-column editor, top brand/export bar, recording rail, centered portrait canvas and right inspector retained. Inspector and rail use practical narrower widths to make room for the live canvas. |
| Typography | Explicit UI/control sizing, clear heading hierarchy, neutral interface text and serif video captions. Caption size was increased after the first screenshot review for legibility. |
| Color | Charcoal surfaces, fine gray dividers, off-white labels and sage selection/action color match the reference's direction. |
| Canvas | Portrait preview, title, lower caption, wordmark and playback controls retained. Live WebGL renders the actual ZenWave shader; the generated reference artwork is not used as a static substitute. |
| Spacing and controls | Flat sections, consistent input geometry, selected recording marker, circular playback button and bottom status line retained. Sliders use native accessible controls. |
| Responsive behavior | Narrow view stacks library, preview and inspector, with readable controls and no page overflow. The desktop application has a 900px minimum window width. |
| Copy | Product name, subtitle, main controls and section hierarchy retained. Library names, visual titles, durations and captions come from the actual catalog. Attribution and estimated-caption information were added where useful. |

Intentional adaptations from the generated concept: actual catalog titles and all morning/evening entries; the original preset name **Aurora Slipstream**; real-time shader imagery; 7% binaural and 15% nature defaults with bounded gain instead of the concept's illustrative levels; runtime status/cancel/show-video actions; narrower side panels; native operating-system title bar. No fixable clipping or horizontal-overflow issue remained in the checked layouts. The implementation was visually checked against the design reference for the points above; it does not claim pixel identity to the generated artwork.

## Remaining scope

This first milestone does not yet reopen saved project receipts, translate the remaining Metal effects, import external audio, generate randomized batches, provide live-session playlists, or install automatic updates. Recordings are limited to ten minutes. Preview may skip updates on slow GPUs; exports always render all frames. Feedback after a seek may differ from uninterrupted playback. The DMG target and native-architecture CI jobs are prepared, with Mac builds and hardware playback still requiring verification. Installer signing and notarization are not configured.
