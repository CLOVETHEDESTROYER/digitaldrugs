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
2. Choose a visual from ZenWave space journeys, MilkDrop classics, or the Three.js story collection. Emerald Spiral and Liquid Light are available in recording preview, MP4 export and each LIVE block. See the [narrated story and LIVE implementation plan](docs/story-live-plan.md).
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

On Windows, the unpacked application is `release/win-unpacked/ZenWave Studio.exe`. Keep the whole folder together. For Mac, use a native arm64 Node installation on Apple Silicon or native x64 Node on Intel; Electron and FFmpeg must have the same architecture. Build separately on each architecture rather than changing only Electron's target architecture. Mac releases use ad-hoc signatures and verified personal app updates. Developer ID notarization is not configured.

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

Next: actual LIVE Studio capture checks, long-session soak tests, live-session movie export, spoken breathing cues, complete Metal effect translations, imported background audio, randomized batches/history, and Developer ID notarization. Single recordings are limited to ten minutes. The exported recording `project.json` remains a settings receipt; reopening it is not implemented yet. LIVE session JSON save/open is implemented separately.

## Third-party notices

The original Butterchurn and preset MIT notices and attribution are copied unchanged into `studio/Butterchurn` in every build. See `../ContentStudio/Sources/ZenWaveStudio/Resources/Butterchurn/THIRD-PARTY.md`. The application bundles `ffmpeg-static`; its FFmpeg binary license and source/build information ship beside the executable in `node_modules/ffmpeg-static`. Preserve those files and satisfy the included license's source-distribution requirements before distributing installers publicly. Electron's own notices ship with the runtime.

## Stories and books

Open **Stories & books** from Recordings. Import an MP3/WAV chapter with its title, author and reuse notes, or import a version 1 JSON story manifest beside its audio file. The imported library is stored in the desktop app's user-data folder. Audio is normalized locally and repeated imports of the same content reuse the recording ID. Chapters support up to ten minutes. Open a recording's **Story sources & credits** to save a portable story package.

A minimal manifest looks like this. Timed captions are optional and must fit inside the audio.

```json
{
  "schemaVersion": 1,
  "title": "A chapter",
  "audio": "chapter.mp3",
  "storyMode": "public_domain",
  "author": "Author",
  "narrator": "Reader",
  "edition": "Edition and translation",
  "rights": "Source and reuse details",
  "sources": ["https://example.org/book"],
  "cues": [{"start": 0, "end": 3, "text": "The chapter begins."}]
}
```

For topic research or AI narration, start **Start ZenWave Story Engine.command** in the TikTokDownloader repository. In ZenWave, open **Stories & books**, connect to `http://127.0.0.1:8000`, and enter the service's API key if required. Provider credentials stay in that repository's `app/api/.env`. OpenAI and Gemini use their existing configuration. ElevenLabs uses `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` and optionally `ELEVENLABS_TTS_MODEL`.

Create a 90-second topic project, research it, refresh progress, review the script and claims, approve the saved script, then generate narration. Import the completed narration into the library. Alternatively, paste approved book text and choose a provider and voice to generate narration directly. Generated narration is cached by text, model and voice. Supply an effective character rate to estimate cost with your current provider pricing. Generated audio currently imports without timed captions. Import a manifest with aligned cues for captioned output.

In **Live sessions**, add a **Story** block and select an imported chapter. Story blocks play once by default and support pause, complete-chapter Next, narration level, visual choice and saved sessions. Fiction and speculation labels appear in the displayed story title. The current LIVE limits remain ten unique recordings, twenty minutes of unique decoded audio, and one hour per session pass, with looping available.

`node scripts/verify-stories.mjs` exercises story import, duplicate imports, persistence after restart, playback, real MP4 export with metadata/SRT and Story playback through the clean LIVE output.

## Explain source material

In **Stories & books**, connect to the local engine and open **Explain source material**. Choose pasted text, an article link, or a YouTube video. **Load source material** saves a local snapshot and exposes the extracted article or timestamped captions for review. YouTube tries creator captions first, then automatic captions in the selected language. If a website blocks access or captions are unavailable, paste the text or transcript and retain the original link in Source credit.

Choose a clear explainer, points and commentary, or a narrative retelling, with a one-to-five-minute target and optional focus questions. **Distill into a draft** uses the configured text model to produce a summary, source claims with anchors, interpretations and verification notes, and an editable narration. Source-anchor matching checks that a quoted passage or timestamp appears in the extracted text. Review the actual claim against that passage before approval.

**Use this narration draft** fills the title, narration, attribution and source credit below. Choose a voice and generate/import narration, then select a Three.js visual or add a Story block in LIVE. The original source link is preserved in the imported recording and portable story package. Drafting and speech synthesis incur the configured providers' usage charges. Source extraction itself makes no AI generation request.

Run the backend source checks with `python -m unittest discover -s tests -p test_source_material.py` from TikTokDownloader's `app/api`. `node scripts/verify-sources.mjs` checks the desktop workflow with a local test server and incurs no provider charges.

## Timed animation transitions

Enable **Rotate animations automatically** in the recording Visual settings or LIVE's Animation rotation section. The default starts a transition every four minutes with a twelve-second crossfade. Choose other timings and open **Choose animations** to select the sequence. The starting visual plays first, followed by the selected animations in selection order, repeating throughout playback.

The incoming scene warms up before the fade. Both scenes render during the blend, while narration, beats, nature audio, captions and branding continue on their own timelines. The same transition schedule is used for recording preview and MP4 export. LIVE rotation uses a continuous playback timer across queue blocks and repeated passes, pauses with playback, and starts again from the beginning on Restart. With rotation enabled, LIVE uses the session starting visual and sequence in place of individual block visuals. Prepare the session after editing rotation settings.

Settings and saved sessions include the interval, crossfade duration and selected visuals. Existing saved files load with automatic rotation off. A fade is capped at half the interval to avoid overlapping transitions. The renderer holds at most two GPU scenes at once.

`node scripts/verify-rotation.mjs` exercises preview, a real thirty-second MP4 using accelerated six-second changes, LIVE transitions, pause/resume and repeated queues. Four-minute timing boundaries are covered by the rotation unit tests.

## Quick Relax LIVE

Open **Live sessions** and click **Quick Relax LIVE**. This picks a random binaural preset, nature sound and starting visual, shuffles the space/Three.js visual playlist, prepares the clean output and starts playback automatically. The visual interval defaults to four minutes with twelve-second crossfades. The sound mix is chosen once at startup and stays steady.

The session uses a one-hour Ambient block with repetition enabled. Nature loops and oscillators continue across pass boundaries, while visual rotation keeps its continuous timer. The clean output shows the animation with narration, story captions, prompts, guides and branding disabled. Audio and visuals run locally without an AI generation request.

Quick Relax enables **Binaural pop-ups in ambient scenes** under Host audio. The clean output briefly shows the active beat and a smaller listening theme: **3 Hz · Delta** / Wind-down & quiet rest, **7 Hz · Theta** / Meditation & reflective listening, or **10 Hz · Alpha** / Calm, attentive listening. These frequencies are the difference between the left and right tones. Themes describe the listening experience, without promising therapeutic effects. Pop-ups fade in and out over twelve seconds, repeat once per minute of playback, and hide when playback pauses or the binaural audio is muted. Toggle them during playback without preparing again; enabling the switch starts a fresh pop-up. Saved sessions preserve the switch; older sessions default to off.

Pause to adjust settings or start a new random mix. **Save session** preserves the selections and visual order for reuse. **+ Ambient** also adds a soundscape block to a custom session. Use the existing clean output window and studio audio in your broadcast capture setup.

`node scripts/verify-quick-relax.mjs` checks one-click autoplay, audible output, ambient loops, pause/resume, persistence, a narrow layout and restarting after the output is closed.

`node scripts/verify-beat-info.mjs --packaged` checks frequency/theme rendering, the live switch, muted audio, pause/resume and automatic hiding in the packaged app.

## App updates and installation on another Mac

The desktop release channel is `zenwave-studio-vX.Y.Z` on [GitHub releases](https://github.com/CLOVETHEDESTROYER/digitaldrugs/releases). Download **ZenWave-Studio-Mac-arm64.zip** for Apple Silicon, **ZenWave-Studio-Mac-x64.zip** for Intel, or **ZenWave-Studio-Windows-x64.zip** for Windows. Mac packages are personal ad-hoc-signed builds, without Developer ID notarization.

On Mac, open **Updates → Check for updates → Download update → Install & restart**. Downloads can run during playback. Installation requires LIVE to be paused and exports/story requests to finish; the app never starts installation on its own. The installer validates GitHub's SHA-256 digest, archive paths, app identity, version, CPU architecture and code signature. It retains the previous app beside the installed app and restores it if the new version fails to confirm startup. Settings, sessions and imported stories stay in the existing app profile. Keep the app in a writable Applications folder. Windows updates currently use **View releases** and manual replacement of the complete portable folder while the app is closed.

The original **ZenWave Content Studio** uses its own `content-studio-v` channel. Update that app to **0.18.0**, then open **App Updates → Install & open ZenWave Studio**. This installs the new desktop app beside it. Original SQLite history, agent exchange, imported backgrounds and export settings stay in Content Studio; they are not converted into desktop settings. Existing exports remain ordinary media files. The new studio's AI source/story features require the separately configured local story engine; Quick Relax, bundled soundscapes, visuals, recording exports and imported story packages work locally.

To release a new desktop version, bump `package.json` and the root package-lock versions, commit the source, and push a matching `zenwave-studio-vX.Y.Z` tag. `.github/workflows/studio-release.yml` builds Apple Silicon, Intel and Windows packages, then uploads them to a **draft** GitHub release. Review the checks and publish the draft. Only published stable releases with completed assets and GitHub digests appear in the app. Legacy bridge releases are built with `ContentStudio/Tools/build-app.sh --universal` and retain the original update contract.

`node scripts/verify-updates.mjs --packaged` verifies the update UI and failure recovery. On Mac, `node scripts/verify-update-install.mjs` exercises a real verified package replacement and relaunch using a disposable app/profile. `ZENWAVE_PACKAGED_APP` can point verification scripts at a signed app staged outside a synced folder.

Hosted Mac CI runners lack WebGL2. Mac release jobs validate unit tests, CPU architectures and code signatures. Intel CI also exercises update UI/error recovery and a real replacement/relaunch. Apple Silicon packages use the official arm64 Electron and FFmpeg binaries, assembled on Intel CI to avoid unavailable hosted ARM runners, and must be downloaded and tested on a physical Apple Silicon Mac before publishing the draft. Physical Mac playback/export, Quick Relax and overlay checks provide graphics validation; Windows CI also exercises recording/LIVE rendering.
