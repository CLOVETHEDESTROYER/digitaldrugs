# ZenWave Studio · Mac and Windows

A shared offline desktop studio built alongside the original Swift app in `../ContentStudio`. Version 0.2 adds hosted LIVE sessions to the recording/export workflow. Windows builds are tested locally; Mac builds still need native verification. This is not full feature parity with the Swift studio.

## Run locally

Use Node.js 24 LTS and npm. From this directory:

```sh
npm ci
npm run setup
npm run build
npm start
```

`setup` downloads the matching Electron runtime and copies the existing studio's recordings, captions, artwork, and licensed visuals into the ignored `public/studio` folder. FFmpeg's matching runtime is installed with the dependencies. The packaged app includes everything and runs offline, without Node, npm, accounts, or additional downloads.

For interface development, run `npm run dev` and open the local URL. That browser view supports playback and settings; MP4 export is available in the desktop app. Rebuild before restarting the desktop app to pick up changes.

## Make a video

1. Choose a recording. Search covers titles and subtitles.
2. Choose one of ten browser visuals: four original ZenWave space journeys and six attributed MilkDrop presets.
3. Optionally add Delta (100/103 Hz), Theta (200/207 Hz), or Alpha (400/410 Hz) stereo tones and one of seven nature sounds. Levels share a background gain budget; narration is kept separate from motion analysis.
4. Play, pause, or seek the preview. Enable captions and the wordmark as needed. Morning/evening captions are estimates and are identified in the interface.
5. Choose portrait, square, or landscape; 720p or 1080p; and the full recording or its first 10/30 seconds.
6. Click **Export MP4**, choose a destination, and wait for rendering. Each export gets a unique folder with `ZenWave.mp4`, `project.json`, and `captions.srt` when enabled. **Show video** reveals the file.

Preview follows the audio clock and can skip visual updates on slow GPUs. Export renders every frame sequentially at 30 fps through the same composition code, with backpressure to FFmpeg. Feedback effects after seeking can look different from an uninterrupted export. Export quality is independent of preview size and desktop scaling. Exports are H.264 video with stereo AAC audio. Cancelling removes only that job's temporary files. Settings persist locally.

## Host a LIVE session

1. Open **Live sessions**. The starter queue contains gentle breathing, abundance, reflection and love. Add, duplicate, reorder or remove blocks. Each mantra has complete repetitions and optional rests between them. Breathing supports gentle 4/4, longer-exhale 4/6, optional box 4/4/4/4 and custom timings, with complete cycles, a settling period and a natural-breathing finish.
2. Adjust a block's visual and the session's binaural/nature background. **Play recorded mantras** starts off so you can guide the session with your own live microphone. Breathing guidance is visual; this release does not play spoken breathing countdowns. Ambient level and recorded-mantra mute can change during playback.
3. Click **Prepare session**. This opens **ZenWave Live Output**, a clean portrait window with its own 720×1280 canvas, audio clock and audio playback. The editor shows a smaller monitor of that window; it does not play duplicate audio.
4. Click **Play session**. **Next block** finishes the current mantra repetition or breathing cycle before advancing. **Breathe naturally · pause now** interrupts immediately. Pausing any breathing phase clears the hold cue, and resuming starts that cycle with an inhale. **Restart** starts the queue again. Enable **Repeat the session** before preparing to loop it.
5. In TikTok LIVE Studio, configure a window capture of **ZenWave Live Output**, a source for the studio's audio, and your microphone. Check the picture, crop, audio and actual TikTok overlays before going public. The app does not start a TikTok broadcast or read TikTok comments.

**Save session** and **Open session** use a portable, versioned JSON file containing catalog IDs and settings. The draft also autosaves locally. Queue, rhythm, visual and background edits apply when you prepare again. While playing, those controls are locked; narration, ambient master level, margins and layout guides remain live controls. Right/bottom margins of 0–35% resize and reposition the text and breathing cues to leave room for TikTok's overlays. The default 8%/12% margins are a starting point, not TikTok specifications: check your actual phone view. Guides are visible in capture, so turn them off before broadcasting.

While the output window exists, global shortcuts are **Ctrl/Command + Alt + Space** for play/pause, **Ctrl/Command + Alt + N** for next, **Ctrl/Command + Alt + B** for natural breathing, and **Ctrl/Command + Alt + R** for restart. If another application owns a shortcut, the studio reports that host buttons remain available. Closing the output stops its audio and releases shortcuts; prepare again to reopen it. Switching back to Recordings pauses the LIVE session. Closing or losing the host renderer closes the clean output.

LIVE sessions support 1–30 blocks, at most one hour per pass, ten different recordings and at most 20 minutes of unique decoded recording material before repetitions. The background continues through rests and transitions. Voice never enters the background analysis path. Timing comes from the audio clock, independently of visual frame rate. Playback can repeat beyond one hour without building one ever-growing audio buffer.

The research/feature outline is in `docs/live-studio-plan.md`. Actual capture inside the user's TikTok LIVE Studio and a long broadcast soak test remain to be performed. Use the format appropriate to your LIVE account; Shop LIVE has different prerecorded-content requirements. No public broadcast was started during development.

## Build applications

```sh
npm run package    # unpacked app for the current operating system
npm run package:live # separate build under release/live-pass
npm run dist:win   # Windows x64 ZIP, run on Windows
npm run dist:mac   # macOS DMG for this Mac's architecture, run on a Mac
```

On Windows, the unpacked application is `release/win-unpacked/ZenWave Studio.exe`. Keep the whole folder together. For Mac, use a native arm64 Node installation on Apple Silicon or native x64 Node on Intel; Electron and FFmpeg must have the same architecture. Build separately on each architecture rather than changing only Electron's target architecture. Installer signing/notarization and public distribution are not configured in this development milestone.

The optional GitHub Actions workflow builds Windows x64, Mac arm64 and Mac Intel separately and retains installers and QA artifacts. It has not been run from this checkout. The native Mac build and playback still need verification on Mac hardware.

## Checks

```sh
npm test
npm run verify:desktop
npm run verify:live
node scripts/verify-live.mjs --packaged # after npm run package:live on Windows
node scripts/verify-desktop.mjs --packaged  # Windows packaged app after npm run package
```

The unit/integration checks cover PCM isolation, stereo frequencies, gain headroom, WAV encoding, caption trimming, settings validation, actual FFmpeg encoding, ordered frames and cleanup. The desktop check launches Electron and exercises search, selection, playback/pause, shapes, nature decoding, captions, a 10-second export, cancellation, and desktop/narrow layouts. It substitutes the native folder picker only within the test process. Set `ZENWAVE_QA_DIR` to put generated artifacts outside the repo.

The LIVE check uses a separate temporary profile and exercises queue editing, session file round-trip, restricted output/controller bridges, a hold interruption and inhale resume, Next at a complete breathing cycle and complete recording, non-looping completion, looping, pause, global shortcut registration/release, guides, invalid imports, output close/reopen, responsive layouts and returning to recording mode. LIVE screenshots default to a temporary directory or `ZENWAVE_QA_DIR`. This verifies the studio, not TikTok's actual capture or broadcast.

## Structure and next milestones

- `src/core`: shared audio synthesis/mixing, captions, project settings and WebGL composition.
- `src/components`, `src/hooks`: React editor and playback.
- `src/live`: session schema, complete-cycle timeline, LIVE audio scheduler, breathing/affirmation composition and host/output interfaces.
- `electron`: isolated desktop bridge, destination picker, encoder lifecycle and filesystem access. Renderers have no Node access; navigation and IPC callers are restricted.
- `scripts/prepare-assets.mjs`: copies resources from the existing Mac studio without changing it.
- `docs`: design reference and implementation/verification notes.

Next: actual LIVE Studio capture checks, long-session soak tests, live-session movie export, spoken breathing cues, complete Metal effect translations, imported background audio, randomized batches/history, and signed installers/updates. Single recordings are limited to ten minutes. The exported recording `project.json` remains a settings receipt; reopening it is not implemented yet. LIVE session JSON save/open is implemented separately.

## Third-party notices

The original Butterchurn and preset MIT notices and attribution are copied unchanged into `studio/Butterchurn` in every build. See `../ContentStudio/Sources/ZenWaveStudio/Resources/Butterchurn/THIRD-PARTY.md`. The application bundles `ffmpeg-static`; its FFmpeg binary license and source/build information ship beside the executable in `node_modules/ffmpeg-static`. Preserve those files and satisfy the included license's source-distribution requirements before distributing installers publicly. Electron's own notices ship with the runtime.
