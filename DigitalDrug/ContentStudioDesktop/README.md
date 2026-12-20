# ZenWave Studio · Mac and Windows

[Read the operator guide](ZenWave-Studio-Guide.md)

A shared offline desktop studio for macOS and Windows, built alongside the original Swift app in `../ContentStudio`. It includes recording exports, Shorts Studio and hosted LIVE sessions. The two studios have separate release channels and settings; the shared studio does not yet have full feature parity with the Swift studio. See the [immersive library guide](docs/immersive-library.md) for current visual controls and verification scope.

### Cinematic light

Choose **Solar Halo**, **Tidal Light**, **Lotus Bloom** or **Energy Body** from the Cinematic light group in Recordings, LIVE and Shorts. These four Three.js scenes bring the shared library to 39 visuals. The immersive controls adjust their palette, speed, depth, movement, sound response and detail. Quick Relax includes them in its rotation.

### Cinematic timeline in Shorts Studio

Open a preset and select **Create scene timeline** under the preview. The studio uses word timings or captions for narrated clips, script scenes for silent explainers, reading phases for Quantum Codes, and tone or breathing cues for timed practices. It spaces scenes evenly when timing cues are unavailable. The waveform represents the full audio mix. Gold marks show cue starts.

- Click a scene to preview its midpoint. Click the waveform or scrub the playback slider and choose **Split here**. Each scene needs at least half a second, with up to 24 scenes.
- Drag scenes or use **Earlier** and **Later** to move their looks between time slots. The sound and captions stay in place. Set **Start (s)** or **Align start** to adjust a boundary.
- Pick a visual, camera move and travel amount. Immersive and cinematic scenes also support palette overrides. Choose a cut, crossfade, zoom dissolve or dip to black on the incoming scene. Dissolves use at most half of either neighboring scene.
- **Dissolve back to opening** blends the background back into the first scene at the end. The audio and overlays keep their normal timing. **Disable** returns to the original backdrop and retains edits for **Resume scene timeline**.
- Save a draft to keep the timeline. Preview, MP4 and queued renders use the same scene settings. After a narration or script change, use **Rebuild scenes from timing** to replace existing edits. Scenes after the audio ends stay saved and are skipped.

### Radiant chakra figure

In **Live sessions**, open Chakra Journey or add a **+ Chakra** queue segment. Choose **Chakra figure → Radiant · flowing light and lotuses** for the seated figure with breathing motion, colored petals, traveling light and ripples on each tone. **Animation strength** adjusts motion. The guided ritual observes the tone entry delay and illuminates all seven centers during integration. **Classic** restores the labeled artwork.

In **Shorts studio**, the **7 Chakra Bija Sounds** and **7 Chakra Breath Challenge** presets offer Radiant and their original Classic designs. Create a timeline for synchronized backgrounds. Changing duration keeps unmodified chakra boundaries aligned with the tones. Manually retimed scenes retain their absolute start times.

### Immersive journeys (0.7.1)

Eight new original scenes bring the library to **35 visuals**: Gravitational Cathedral, Aurora River, Crystal Observatory, Stellar Nursery, Liquid Opal, Infinite Mosaic, Silk Galaxy and Resonance Garden. They combine GLSL, Three.js and original Butterchurn feedback artwork. All work in Recordings, LIVE and Shorts backgrounds, with six palettes and shared speed, depth, movement, sound-response and Light-detail controls. Narration remains excluded from visual analysis. Use **Use immersive journey playlist** for all eight with editable timed crossfades. Existing saved selections stay intact. See [controls, renderer contract and verification](docs/immersive-library.md).

### Windows setup and recovery (0.3.6)

Version 0.3.6 adds single-instance startup, an installed-version label, visible recovery controls, diagnostics, and a Windows installation helper. Opening the same studio profile again restores the existing window. Separate test profiles can still run independently. Old pre-0.3.6 builds do not participate in this protection: close them before using the new build.

After extracting the entire Windows ZIP, run `Install ZenWave Studio.ps1` with PowerShell. From source, build with `npm run package`, then run `npm run install:win`. The helper copies the complete app to `%LOCALAPPDATA%\Programs\ZenWave Studio` and creates **ZenWave Content Studio** on the desktop. It uses a normal visible window and keeps the same shortcut target on subsequent installs. Close the installed app before updating. The helper stages the copy, verifies the application archive hash, and retains a previous installation beside the installed folder when replacing it. It does not delete your older development builds or reset your profile.

Windows updates remain manual: **Updates → View releases**, download/extract the Windows x64 ZIP, close the installed studio, then rerun the helper. Mac packaged builds retain their existing in-app update flow. This helper is not a signed Windows installer or an automatic updater.

Renderer startup failures and crashes stop LIVE output and unfinished exports and offer **Reload studio**, **Open diagnostics**, or **Close studio**. React rendering failures show a recovery screen. Diagnostics are bounded logs under the existing profile's `logs` folder; recovery does not clear settings, sessions, imported stories, or Chromium caches. The Windows default profile is `%APPDATA%\zenwave-studio-desktop`. A `--user-data-dir` override uses its own isolated profile and diagnostics.

Run `npm run verify:windows` for version identification, duplicate-launch restoration, Windows update UI, React failure recovery, and native renderer-crash recovery. Set `ZENWAVE_WINDOWS_EXE` to a packaged Windows executable to run this check against that app. The existing recording, LIVE, story and source checks also run directly on Windows; their launch paths are normalized before passing them to Electron.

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
2. Choose from 42 visuals, including seven Cinematic light scenes, eight Immersive journeys, six sacred geometry scenes, eight ZenWave showcase effects, four space journeys, six MilkDrop classics, two Three.js story scenes and the dimensional ZenWave brand model. The same catalog is available in recording preview, MP4 export, each LIVE block and automatic rotation. See the [narrated story and LIVE implementation plan](docs/story-live-plan.md).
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

The GitHub Actions release workflow builds Windows x64, Mac arm64 and Mac Intel packages separately and retains installers and QA artifacts. Hosted Mac runners validate packaging, signatures, CPU architectures and updates; graphics checks run on a physical Mac. Windows CI also exercises actual rendering and exports. See the [verification commands and hardware limits](docs/immersive-library.md#verification-and-release-gates).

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

## Quantum Codes in Shorts Studio

Open **Shorts studio → Quantum Codes**. **Create repeat-along** offers eight sequences from the iOS app, the Gateway workbook's 55515 sequence and custom digits. Pick an intention and 30, 45 or 60 seconds. New practices start with Tidal Light. Use the four buttons above the preview to change cinematic scenes, or choose Ambient animation or Body outline under **Practice visual**. Energy Body and Body outline offer attention points for the head, shoulders, chest, hands and feet. In cinematic scenes each timed digit pulses with the light. In landscape the text sits beside the scene. The opening prompt leads into displayed digits and room to repeat them, then a short grounding cue. Preview and export use the same timing. Leading zeros and digit groups survive saved drafts.

Voice is off by default. Choose **ZenWave recorded guidance** for an iOS preset or **My narration** to attach a library story or import a clip. The voice plays once. Matching per-digit word timestamps from the recording's **Narration timing & scenes** editor drive individual highlights. Otherwise the whole sequence is highlighted while the clip plays. Choose a longer duration if your clip needs more room. The nature bed and recorded iOS guidance play offline.

**Open the 55515 explainer** loads a 35-second editable script about the Monroe Institute's 1977 workbook. It includes source credit in the video and post copy. The existing Explainer controls can attach or generate narration from that script. Quantum Codes are presented as reflection practices. The historical preset attributes the workbook's claim about pain and describes the evidence limits.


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

Create a 90-second topic project, research it, refresh progress, review the script and claims, approve the saved script, then generate narration. Import the completed narration into the library. Alternatively, paste approved book text and choose a provider and voice to generate narration directly. Generated narration is cached by text, model and voice. Supply an effective character rate to estimate cost with your current provider pricing. After import, select **Narration timing & scenes** in the recording library to add timing and layered scenes.

### Narration timing and layered scenes

1. Select an imported story, then open **Narration timing & scenes**. Import Whisper JSON (`words: [{word,start,end}]`, a word array, or `segments[].words`), or choose **Transcribe narration locally**. Times are seconds relative to this exact audio file. Local transcription requires Python 3 on PATH (`python3` on macOS, `python` on Windows) with `faster-whisper` installed in that interpreter. First use downloads the `small` model; subsequent runs use its cache. No narration is sent to a hosted transcription API. The dependency/model are optional and are not bundled in installers; JSON import needs neither. Install the optional dependency with `python3 -m pip install faster-whisper` (macOS) or `python -m pip install faster-whisper` (Windows).
2. Review the timed transcript. Rebuild captions as calm phrases (up to seven words) or short captions (two words). Actual speech gaps are preserved; narration is never silence-trimmed or regenerated by this editor.
3. **Draft scenes from captions** creates an editable plan, normally at least 24 seconds apart for relaxed pacing or nine seconds for story pacing, when enough captions are available. Choose river, temple, forest or cosmos landscapes and drift, push-in or lateral camera moves. These are original procedural landscapes with distant, middle and foreground layers; no external artwork or Remotion installation is needed. Choose landscapes to suit the topic; the draft cycles landscapes rather than researching their meaning.
4. Set each scene's spoken phrase and select **Align scene cues** to match word timings in order. Repeated phrases match forward; unmatched phrases produce an error. Alternatively edit start seconds directly. Saving uses each next scene start as the previous scene's end. Review the preview scrubber, then **Save timing & scenes**.

Recording preview and MP4 exports use the plan with smooth scene crossfades. LIVE Story blocks follow their chapter audio clock, including pauses, repeated chapters and session loops. Ambient/Quick Relax, breathing and chakra playback continue using their existing visuals and stereo audio. Turn off **Layered story scenes** in Recordings or LIVE visual settings to use the animation playlist for a story too. Captions can be disabled independently.

Timing edits are saved atomically beside the imported recording, preserving its audio and ID. Portable story packages and exported project receipts include `words` and `scenes`; older version 1 manifests remain compatible. Optional fields use this format:

```json
{
  "words": [{"word": "The", "start": 0.2, "end": 0.5}],
  "scenes": [{"id": "scene-1", "start": 0.2, "end": 30, "cue": "The river rose", "label": "", "theme": "river", "motion": "drift", "pace": "calm"}]
}
```

Words and scenes must have ordered, non-overlapping intervals within the audio. Scene IDs are bounded identifiers, never file paths. `npm run verify:story-timeline` exercises word import, phrase alignment, narrow layout, restart persistence, real MP4/SRT output, and LIVE transitions/pause/loop behavior in a separate test profile.

In **Live sessions**, add a **Story** block and select an imported chapter. Story blocks play once by default and support pause, complete-chapter Next, narration level, visual choice and saved sessions. Fiction and speculation labels appear in the displayed story title. The current LIVE limits remain ten unique recordings, twenty minutes of unique decoded audio, and one hour per session pass, with looping available.

### Chakra segments in the LIVE queue

Use **+ Chakra** to add a chakra practice alongside Ambient, Story, Mantra, Breath and Reflection blocks. A session can run **chakra practice → narrated story → relaxation → another chakra practice** automatically. Select a chakra card to edit its settings:

- **Guided ritual** retains its complete twenty-minute program, including opening, seven chakras, integration and closing. Spoken guidance is optional.
- **Single chakra focus** holds your selected chakra; its total segment duration is editable.
- **Ambient chakra journey** follows your direction and seconds-per-chakra settings for an editable total duration.
- Each segment retains its own tone volume, sustain, repetition, motion, background and journey captions. Nature and binaural selections remain shared across the session so the bed continues between blocks. Animation rotation also retains its continuous session clock outside the chakra view.

Playback switches the chakra column, tones and guidance on only for their segment. Short visual crossfades connect chakra and ordinary queue blocks. Recorded stories use their original audio/caption/scene clocks when their turn arrives. Timed mantra narration and global chakra chimes are suppressed inside queued chakra practice; timed narration is faded/cut at the segment boundary. The nature/binaural bed softens during queued ritual guidance. No paid generation or transcription API is required.

Pause freezes the segment's sound and motion; resume continues from the same point. **Next block** while playing finishes the current chakra section (or focus/ambient tone interval), then advances. While paused, Next selects the following block immediately. Restart returns to the first block. Repeating a session resets each chakra segment's local clock, tones and guidance for the new pass.

Existing full-session Chakra Journey files still load and play as before. Choose **Use chakra as queue segment** to convert a standard single-ambient-block journey while retaining its settings. Adding a block to one of those journeys also converts it first. Unusual legacy journeys with multiple blocks must be saved/reorganized before conversion; their existing playback is preserved. The **Chakra Journey LIVE** shortcut still opens a standalone ritual and retains the previous draft for restoration.

Queue segments are saved as an additional `kind: "chakra"` block in the version 1 session format, with `seconds`, `journey` and `tones` fields. Open these new mixed sessions in an updated desktop build; earlier builds do not recognize chakra blocks. The existing thirty-block and one-hour-per-pass limits apply. Tone buffers are shared across the queue, including duplicates and loops; guidance is decoded once.

`npm run verify:chakra-queue` uses a disposable profile to exercise legacy conversion, independent heart/crown settings, saved session data, narrow layout, real chakra/story/ambient audio and visuals, boundary timing, pause/resume, Next, Restart and looping. It also checks the queued guided opening and stopping guidance before an ambient block. `npm run verify:chakra` retains coverage for the original standalone journey.

`node scripts/verify-stories.mjs` exercises story import, duplicate imports, persistence after restart, playback, real MP4 export with metadata/SRT and Story playback through the clean LIVE output.

## Explain source material

In **Stories & books**, connect to the local engine and open **Explain source material**. Choose pasted text, an article link, or a YouTube video. **Load source material** saves a local snapshot and exposes the extracted article or timestamped captions for review. YouTube tries creator captions first, then automatic captions in the selected language. If a website blocks access or captions are unavailable, paste the text or transcript and retain the original link in Source credit.

Choose a clear explainer, points and commentary, or a narrative retelling, with a one-to-five-minute target and optional focus questions. **Distill into a draft** uses the configured text model to produce a summary, source claims with anchors, interpretations and verification notes, and an editable narration. Source-anchor matching checks that a quoted passage or timestamp appears in the extracted text. Review the actual claim against that passage before approval.

**Use this narration draft** fills the title, narration, attribution and source credit below. Choose a voice and generate/import narration, then select a Three.js visual or add a Story block in LIVE. The original source link is preserved in the imported recording and portable story package. Drafting and speech synthesis incur the configured providers' usage charges. Source extraction itself makes no AI generation request.

Run the backend source checks with `python -m unittest discover -s tests -p test_source_material.py` from TikTokDownloader's `app/api`. `node scripts/verify-sources.mjs` checks the desktop workflow with a local test server and incurs no provider charges.

## Timed animation transitions

Version 0.3.7 adds **Flower of Life, Seed of Life, Metatron’s Cube, Merkaba, Vesica Piscis and Octahedral Halo** as WebGL ports of the original studio's rigid sacred geometry constructions. It also loads the eight previously unused browser Showcase effects: Opal Ink, Velvet Vortex, Chromaflow, Neon Lace, Electric Tide, Mandala Echo, Spectral Petals and Aurora Memory. These browser showcase scenes differ from the original Mac Metal showcase scenes.

In LIVE's **Animation rotation**, click **Use sacred geometry playlist** to start with Flower of Life and replace the transition sequence with the other five geometry scenes. The current interval and crossfade duration are kept. Prepare the session to apply changes, then play. **Choose animations** groups all 26 effects by collection so you can mix geometry, space, showcase and story scenes. Existing saved sessions retain their selections. A new **Quick Relax LIVE** session shuffles all 20 original space, sacred, showcase and story visuals; MilkDrop classics remain manually selectable. `npm run verify:visuals` checks every added LIVE effect, the geometry playlist/save flow, mixed-engine transitions, pause/resume and narrow layouts.

Enable **Rotate animations automatically** in the recording Visual settings or LIVE's Animation rotation section. The default starts a transition every four minutes with a twelve-second crossfade. Choose other timings and open **Choose animations** to select the sequence. The starting visual plays first, followed by the selected animations in selection order, repeating throughout playback.

The incoming scene warms up before the fade. Both scenes render during the blend, while narration, beats, nature audio, captions and branding continue on their own timelines. The same transition schedule is used for recording preview and MP4 export. LIVE rotation uses a continuous playback timer across queue blocks and repeated passes, pauses with playback, and starts again from the beginning on Restart. With rotation enabled, LIVE uses the session starting visual and sequence in place of individual block visuals. Prepare the session after editing rotation settings.

Settings and saved sessions include the interval, crossfade duration and selected visuals. Existing saved files load with automatic rotation off. A fade is capped at half the interval to avoid overlapping transitions. The renderer holds at most two GPU scenes at once.

`node scripts/verify-rotation.mjs` exercises preview, a real thirty-second MP4 using accelerated six-second changes, LIVE transitions, pause/resume and repeated queues. Four-minute timing boundaries are covered by the rotation unit tests.

## Quick Relax LIVE

### Chakra Journey prototype (0.3.9)

**Chakra Journey LIVE** is a dedicated preset inside the existing LIVE studio. It prepares a paused preview using the original Chakra Column artwork, seven bundled recordings, a quiet ocean layer and an hour-long ambient block with repetition. It uses the normal clean output, microphone/audio routing, save/open, margins, and host transport. It does not start a broadcast.

The first design highlights one chakra at a time with a soft halo, rotating petals, gentle body motion, and travelling light along the spine. The next centre lights up exactly when its corresponding recording starts. The default ascends root → crown, then descends without doubling either endpoint. Thirty seconds per step makes a six-minute cycle; the tone plays once and the remaining time allows it to settle. Select ascent only, descent only, or both, and choose 20–180 seconds per chakra. Caption and level controls are in the Chakra Journey section at the top of the inspector. All seven original recordings fit inside the minimum twenty-second step. This is an audiovisual listening format, without treatment or health-effect claims.

Column animation and audio share the continuous playback clock. Pause freezes the sequence, resume continues from that point, and Restart returns to its first chakra. Normal visual rotation is disabled for this preset because the column has its own synchronized presentation; other LIVE presets retain their visual playlists. Disabling the column returns to the normal LIVE compositor. Geometry/recording MP4 exports are unchanged; this prototype is LIVE-only.

Run `npm run verify:chakra` for preset/save checks, all seven rendered lighting states, a real twenty-second transition with distinct corresponding recordings, pause/restart, and a narrow layout. Direction and complete up/down sequence boundaries are domain-tested. A full-hour broadcast soak and the visual direction remain to be reviewed with the host.

### LIVE sound schedules (0.3.8)

**Nature:** In Background layers, select a starting nature sound and enable **Rotate nature sounds automatically**. The default is 20 minutes with an eight-second crossfade. Choose the remaining sounds in selection order. For example, River → Forest → Ocean gives three sound sections during a one-hour LIVE. The list repeats for longer sessions. A nature level slider is available beside these controls. All seven entries decode and play; Continuous River and River Valley currently contain identical original PCM audio. Quiet nature/chakra recordings receive bounded level adjustment, retaining transient headroom. Source files are not modified.

**Mantras:** Enabling **Play recorded mantras** reveals and scrolls to **Mantra timing & rotation**. **Follow queue blocks** uses each block's full repetitions/rests; **Edit queue mantra settings** takes you to those controls. **Timed intervals** replaces queue narration with one complete selected recording at each interval, cycling in selection order alongside the ambient soundscape. Choose whether to play immediately or wait for the first interval. A session without mantra blocks automatically selects timed mode when narration is enabled while paused. The interval must fit the longest selected recording; preparation reports an error otherwise. The voice switch mutes/unmutes the running schedule. Restart begins with the first selection.

**Chakras:** Enable **Play scheduled chakra sounds**, choose recordings, set the interval (including one-minute/three-minute presets), and adjust the level. One selection repeats; several cycle in selection order. The seven original 13–16-second recordings are bundled offline. Choose whether the first cue plays immediately or after one interval. Each cue plays once with short fades. Intervals shorter than a recording trim/fade the cue to fit, preventing overlap; one-minute and three-minute intervals play these recordings in full.

All three schedules follow continuous audio playback time across queue blocks and repeated passes, independently of visual rotation. Pause freezes their clocks and stops scheduled voices/cues; resume continues at the paused position. Next block does not reset these sound clocks. Restart resets them. Structural edits require pausing and preparing again. Saved session JSON and local drafts preserve schedules; older files load with nature/chakra rotation off and queue narration unchanged. Selected nature sounds are preloaded before playback, buffers are reused and finished nodes are released without allocating an hour-long mix. The fixed seven-file nature catalog can use several hundred MB of decoded audio when all sounds are selected.

`npm run verify:sounds` checks all seven nature entries and all seven chakra recordings through real Web Audio output, timed rotation/pause/restart, visible settings, JSON save/open, and a real sixty-second interval between full mantra recordings. Twenty-minute nature and one-/three-minute chakra boundaries are also covered by domain tests. Accelerated rotation checks are not a one-hour hardware/broadcast soak. These schedules apply to LIVE output; single-recording MP4 exports retain their existing sound controls.

Open **Live sessions** and click **Quick Relax LIVE**. This picks a random binaural preset, nature sound and starting visual, shuffles the space/Three.js visual playlist, prepares the clean output and starts playback automatically. The visual interval defaults to four minutes with twelve-second crossfades. The sound mix is chosen once at startup and stays steady.

The session uses a one-hour Ambient block with repetition enabled. Nature loops and oscillators continue across pass boundaries, while visual rotation keeps its continuous timer. The clean output shows the animation with narration, story captions, prompts, guides and branding disabled. Audio and visuals run locally without an AI generation request.

Quick Relax enables **Binaural pop-ups in ambient scenes** under Host audio. The clean output briefly shows the active beat and a smaller listening theme: **3 Hz · Delta** / Wind-down & quiet rest, **7 Hz · Theta** / Meditation & reflective listening, or **10 Hz · Alpha** / Calm, attentive listening. These frequencies are the difference between the left and right tones. Themes describe the listening experience, without promising therapeutic effects. Pop-ups fade in and out over twelve seconds, repeat once per minute of playback, and hide when playback pauses or the binaural audio is muted. Toggle them during playback without preparing again; enabling the switch starts a fresh pop-up. Saved sessions preserve the switch; older sessions default to off.

Pause to adjust settings or start a new random mix. **Save session** preserves the selections and visual order for reuse. **+ Ambient** also adds a soundscape block to a custom session. Use the existing clean output window and studio audio in your broadcast capture setup.

`node scripts/verify-quick-relax.mjs` checks one-click autoplay, audible output, ambient loops, pause/resume, persistence, a narrow layout and restarting after the output is closed.

`node scripts/verify-beat-info.mjs --packaged` checks frequency/theme rendering, the live switch, muted audio, pause/resume and automatic hiding in the packaged app.

## App updates and installation on another Mac

The desktop release channel is `zenwave-studio-vX.Y.Z` on [GitHub releases](https://github.com/CLOVETHEDESTROYER/digitaldrugs/releases). Download **ZenWave-Studio-Mac-arm64.zip** for Apple Silicon, **ZenWave-Studio-Mac-x64.zip** for Intel, or **ZenWave-Studio-Windows-x64.zip** for Windows. Mac packages are personal ad-hoc-signed builds, without Developer ID notarization.

On Mac, open **Updates → Check for updates → Download update → Install & restart**. Downloads can run during playback. Installation requires LIVE to be paused and exports/story requests to finish; the app never starts installation on its own. The installer validates GitHub's SHA-256 digest, archive paths, app identity, version, CPU architecture and code signature. It retains the previous app beside the installed app and restores it if the new version fails to confirm startup. Settings, sessions and imported stories stay in the existing app profile. Keep the app in a writable Applications folder. Windows updates currently use **View releases** and manual replacement of the complete portable folder while the app is closed.

The original **ZenWave Content Studio** uses its own `content-studio-v` channel. Update that app to **0.18.1**, then open **App Updates → Install & open ZenWave Studio**. This installs the new desktop app beside it. Original SQLite history, agent exchange, imported backgrounds and export settings stay in Content Studio; they are not converted into desktop settings. Existing exports remain ordinary media files. The new studio's AI source/story features require the separately configured local story engine; Quick Relax, bundled soundscapes, visuals, recording exports and imported story packages work locally.

To release a new desktop version, bump `package.json` and the root package-lock versions, commit the source, and push a matching `zenwave-studio-vX.Y.Z` tag. `.github/workflows/studio-release.yml` builds Apple Silicon, Intel and Windows packages, then uploads them to a **draft** GitHub release. Review the checks and publish the draft. Only published stable releases with completed assets and GitHub digests appear in the app. Legacy bridge releases are built with `ContentStudio/Tools/build-app.sh --universal` and retain the original update contract.

`node scripts/verify-updates.mjs --packaged` verifies the update UI and failure recovery. On Mac, `node scripts/verify-update-install.mjs` exercises a real verified package replacement and relaunch using a disposable app/profile. `ZENWAVE_PACKAGED_APP` can point verification scripts at a signed app staged outside a synced folder.

Hosted Mac CI runners lack WebGL2. Mac release jobs validate unit tests, CPU architectures and code signatures. Intel CI also exercises update UI/error recovery and a real replacement/relaunch. Apple Silicon packages use the official arm64 Electron and FFmpeg binaries, assembled on Intel CI to avoid unavailable hosted ARM runners, and must be downloaded and tested on a physical Apple Silicon Mac before publishing the draft. Physical Mac playback/export, Quick Relax and overlay checks provide graphics validation; Windows CI also exercises recording/LIVE rendering.

### Chakra ritual modes (0.4.0)

Chakra Journey LIVE now opens a paused, single-pass 20-minute guided ritual: 2 minutes settling, seven 2-minute chakra stops, 2 minutes integration, and 2 minutes closing. Enable Repeat the session for consecutive rounds (three passes = one hour). Each chakra receives a brief recorded introduction, its original tone at 25 seconds, and quiet listening time. Sound repetition can be once per chakra, every minute, or every 30 seconds. Tones finish before the next spoken introduction. Guidance and captions have independent switches.

The mode selector also offers Single Chakra Focus (choose one of seven centres, repeat its tone every 30 seconds to 10 minutes) and Ambient Sound Journey (ascending, descending or both, 20–180 seconds per chakra). These modes start with a 20-minute ambient block, which can be adjusted. Existing journey files retain their former behavior. Switching modes replaces the chakra preset's queue; Return to previous session restores the draft backed up before entering Chakra Journey LIVE. Pause before editing and Prepare session to apply changes.

`resources/Ritual/*.wav` are bundled synthetic English narration, played through Web Audio on Windows and macOS without depending on installed voices, speech APIs, accounts or a network connection. Script text lives in `RITUAL_GUIDES` in `src/live/chakraJourney.ts`. Optional Windows authoring tool: `powershell -ExecutionPolicy Bypass -File scripts/generate-ritual-voice.ps1`; the generated assets must be committed along with script changes. Current clips were generated with the default Windows SAPI voice at rate -2. Replace these WAVs with human recordings later using the same names and keep introductions shorter than 25 seconds.

Validation covers full 20-minute tone scheduling with a simulated clock, all seven sound identities, quiet phases, looping, seek-like resume, legacy JSON, and rendered Electron mode selection, bundled audible narration, pause/resume and animation. Actual TikTok capture and a continuous 20-minute broadcast remain manual checks.

### Earlier and sustained ritual tones (0.4.1)

The guided ritual now starts with a root tone as soon as Play is pressed. New presets repeat every 60 seconds with up to 45 seconds of sustain, and each chakra tone enters 2 seconds after its spoken introduction begins. The opening tone can be disabled; entry delay can be 0, 2, 5 or the former 25 seconds. Sustain supports original length or 30/45/60/90 seconds, limited to finish before the next hit or section. Original recordings are unchanged: prepared buffers retain the initial strike and extend a steady middle section with overlapping seams and a soft release. Opening sounds stop before the root section; integration and closing retain their quieter design.

Nature and binaural selection and volume controls now appear directly in the chakra panel. Opening the chakra preset preserves the current nature/binaural choices and nature rotation; changing modes also preserves the mix. During spoken guidance, the background layers drop to 40% of their normal level and return afterwards. Pause and Prepare to apply structural mix changes. New sound options round-trip in saved sessions; previous journey files still load.

`npm run verify:sustain` verifies immediate onset, audible tone-only output after 23 real seconds, pause/resume within a held tone, all three binaural choices layered with nature and narration, preset mix preservation and session persistence.

### ElevenLabs ritual narration (0.4.2)

The ten guide WAVs in `resources/Ritual` now use the supplied Kyana Cook / Whispery and Calm ElevenLabs recording. The nine long pauses divide the recording into opening, root, sacral, solar plexus, heart, throat, third eye, crown, integration and closing. Clips preserve 120 ms before section speech and 220 ms after it, with tiny fades at file edges. The whole source is normalized together to -20 LUFS with a -3 dB true-peak target before splitting, keeping section levels consistent. All clips are mono 48 kHz PCM16, between 11.1 and 15.9 seconds long.

`resources/Ritual/narration.json` records the original source filename/hash, section boundaries, expected script, playback offsets, clip hashes and audio measurements. `node scripts/import-ritual-narration.mjs "path/to/source.mp3"` reproduces the cuts and refuses unexpected pause counts. Original synthetic files were retained locally under ignored `output/ritual-backup-<source hash>`. The SAPI authoring helper refuses to overwrite installed custom narration.

The ritual timing, immediate/sustained chakra tones and optional nature/binaural layers remain as in 0.4.1. Playback uses actual decoded clip duration for narration ducking. No cloud service is required to play these bundled files on Windows or macOS.

### Animated chakra symbols and cosmic background (0.4.3)

Chakra symbols are now separate feathered sprite layers extracted from the existing artwork. Each tone triggers a short expansion and expanding ring, then a gentle sustained pulse. At the first hit of a new chakra, its symbol travels from the preceding chakra to its location over 1.3 seconds. The visual envelope uses the same scheduled audio events and session clock as the tone player, so repetition, delayed entries, pause/resume and restart stay aligned.

A slow perspective wormhole of twisted rings, spokes and drifting star trails moves behind the figure using Canvas2D. Screen blending keeps the gold figure visible without an opaque artwork rectangle hiding the motion. Chakra visual background selects the wormhole or the previous quiet dark backdrop; Animation strength adjusts movement and expansion. These settings are saved with the session. The guided ritual keeps its voice, timing and layered sound controls.

Rendered QA checks that the actual symbol grows on onset, the incoming symbol moves between locations, background pixels evolve with time and a paused render is deterministic. It captures all seven symbols and records average rendering time over 60 frames.

### Audio audition while preparing LIVE (0.4.4)

Hear your audio appears in the LIVE workspace before the transport controls. Preview mix auditions the selected bed and enabled voice/chakra layers; individual Nature, Binaural, Chakra and Voice buttons isolate each source. Preview chakra chooses a tone without changing the LIVE playlist. Guided sessions can audition any of the ten ElevenLabs sections. Individual voice and chakra buttons allow hearing a selection even when that layer is disabled in the LIVE mix. Current levels apply; disabled nature/binaural selections must be chosen first.

Preview samples enter immediately, independent of session timing. Draft edits refresh the audition after a short debounce. Each audition stops after 30 seconds, on Stop audio preview, on Prepare/Quick Relax/Chakra Journey, on LIVE play, on navigation, and when the editor is hidden. Preparing asynchronous audio has cancellation guards, so cancelled loading cannot start an old preview later. Preview uses the editor's audio context and never opens or advances clean output. Sound heard locally may be included in any desktop/application audio capture already configured in streaming software.

`npm run verify:preview` exercises real audible nature, stereo binaural source creation, isolated chakra/voice, mixed layers, edit refresh, cancellation and transport handoff, automatic stop and narrow layout.

### Website triangle branding and real 3D visual (0.5.0)

The studio header now uses the same transparent cyan/violet triangle mark as the website header. The existing branding switch now controls a combined triangle and ZenWave wordmark on recording exports, ordinary LIVE output and Chakra Journey output, respecting LIVE right/bottom margins. Existing saved sessions retain their branding preference.

**ZenWave 3D Signal** appears under ZenWave brand visuals in every visual selector and rotation playlist, including Quick Relax (29 curated visuals and 35 total visuals as of 0.7.1). It uses the original website hero Blender mesh, exported to a 5.6 MB GLB with 32 meshes and 115,482 vertices. Runtime rotation, small surface movement and cyan/violet shading respond to background audio; narration remains excluded from visual analysis. Animation uses the session clock, supporting pause, resume and deterministic export.

The app bundles `resources/Brand/zenwave-triangle.png`, `zenwave-signal.glb` and `provenance.json`, so playback requires neither Blender nor the website checkout. The website source files are untouched. `scripts/export-brand-model.py` records the Blender export recipe; run from the repository root with Blender opening `zenwave-signal-ritual/blender/zenwave-logo-hero-flow.blend`. Mesh-only export preserves the front orientation and reduces the largest surfaces to 18% of their original density. The source filename and SHA256 are recorded in provenance.

`node scripts/verify-desktop.mjs --brand` performs a real 10-second 720p MP4 export with the 3D visual and logo overlay. `verify:visuals` covers the new model in LIVE, catalog/Quick Relax inclusion and cross-engine rotation. `verify:chakra` covers the shared logo on the chakra scene. Current Mac and Windows validation scope is documented in the [immersive library guide](docs/immersive-library.md).

Quick Relax now enables the triangle + wordmark by default; turn off ZenWave logo & wordmark for an unbranded output. Previously saved sessions keep their own switch setting.

### Dimensional rotating brand model (0.5.1)

The 3D Signal mesh now has eight times the original depth. Overlapping source surfaces are unified with a fine voxel remesh, smoothed and reduced for real-time playback, making the thickness visible without coincident-surface artifacts. The original website asset and flat logo are preserved. Directional front/rear lighting and edge highlights make depth readable throughout a 32-second full rotation, with extra framing space around the model.

The derived Blender authoring file is saved locally at `output/zenwave-signal-thick.blend`; the app uses the bundled GLB and does not require Blender. The export recipe and provenance record the source hash, thickness and remesh settings. `npm run verify:brand-depth` renders front, 45-degree, edge-on, rear, reverse-side and full-turn views and checks visible sidewall width. A structural asset test rejects flat or excessively large meshes.

The dimensional model uses a physical clear-coated material with cyan/violet vertex colors, front and rear studio lights, and anti-aliasing specifically for the brand visual. The unified final mesh has 180,843 vertices (8.7 MB GLB). The flat website/header logo is unchanged.

### Clean extruded sidewalls (0.5.2)

The thick brand model is rebuilt from a clean 2D projection of the original mesh. Boundary contours are simplified below a display pixel, smoothed, and extruded to 1.612 units of depth with rounded rims. Front and rear faces are parallel, with straight sidewalls and no voxel-remeshed roughness. The front wave motif and thickness are retained; the original website files and flat logo remain untouched. The resulting GLB is 6.6 MB with 125,592 authoring vertices.

`resources/Brand/profile.json` preserves the cleaned outline. The optional regeneration steps are: run Blender with `scripts/project-brand-outline.py` from the repository root, run `python scripts/build-brand-profile.py` from the desktop-app folder (requires NumPy/OpenCV), then run Blender with `scripts/export-brand-model.py`. The application only needs the bundled GLB and PNG. The editable derived file is `output/zenwave-signal-clean.blend`; the prior mesh is retained locally at `output/zenwave-signal-before-edge-cleanup.glb`.
