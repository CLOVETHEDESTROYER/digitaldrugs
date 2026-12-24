# ZenWave Studio 0.11.0

Choose **Recordings** to build a video around an existing narration, **Shorts studio** for a timed social video, or **Live sessions** for continuous output. The desktop app renders videos locally. You choose when and where to publish them.

## Install or update

Save your session, finish exports and pause LIVE before installing. Keep the old version until the new one opens successfully.

- **Windows x64** — Open **Updates → View releases** and download `ZenWave-Studio-Windows-x64.zip`. Close the studio, extract the entire ZIP into a new folder and launch `ZenWave Studio.exe` from that folder. Keep all supporting files together. Update your shortcut if it points to the previous folder.
- **Intel Mac** — Use **Updates → Check for updates → Download update → Install & restart**. For manual installation, use `ZenWave-Studio-Mac-x64.zip`. Extract and place the app in a writable Applications folder.
- **Apple Silicon Mac** — Use the same in-app steps or download `ZenWave-Studio-Mac-arm64.zip`. Check About This Mac for the processor.
- **Original ZenWave Content Studio** — This older Mac app has a separate updater. Update it to 0.18.1, then use **App Updates → Install & open ZenWave Studio**. Keep the original app for its history and projects.

Get packages from the [official release](https://github.com/CLOVETHEDESTROYER/digitaldrugs/releases/tag/zenwave-studio-v0.11.0). Check the version in Updates after restarting. Each computer has its own library and settings. Copy session files and any locally imported source material separately when switching computers.

## Run a TikTok LIVE on Windows

1. Open **Live sessions**. For a randomized mix choose **Quick Relax**. This starts local playback. For a planned session, assemble a queue, set the sound layers and choose **Repeat the session** for continuous playback.
2. Under **Animation rotation**, pick a starting visual and additional scenes. Try Prism Wormhole, Nebula Drift and Golden Sanctum. Enable rotation and choose a four-minute interval with a 12-second fade. The first change starts at 4:00 and finishes at 4:12.
3. In **LIVE rendering**, leave **Adaptive rendering** enabled. Choose **Flow** for gentle zoom and audio-responsive light, or **Simple dissolve** for quieter transitions. Flow also respects zero movement.
4. Select **Prepare session** to open the clean output, then **Play session**. After editing the queue or rendering choices, prepare again. Save a session file to reuse the setup.
5. In your streaming software capture the **ZenWave Live Output** window. Select studio audio separately and add your microphone only if needed. Check both stereo channels, watch for duplicate audio and preview the vertical crop. Start the broadcast in your streaming software.
6. Monitor the operator window. It shows the current visual, transition progress, frame rate and left/right peaks. Pause freezes the visual clock. Restart returns to the beginning. End the broadcast in your streaming software before closing the output.

The target is 30 fps. Sustained slow rendering can reduce the background from 720 × 1280 to 540 × 960 or 432 × 768. The canvas and text remain full size. Detail returns gradually when performance stabilizes. If frame rate stays low, try Light detail or a quieter background and close other GPU-heavy apps.

### Chakra sessions

Use **Chakra Journey LIVE** for a full guided ritual, single-center focus or ambient journey. Choose **Radiant** for moving light, petals and trails. Adjust animation strength and the chakra background independently. The dedicated journey follows its own cue timing and disables standard visual rotation.

To mix chakra practice with other content, add **+ Chakra** in the queue. Set the mode, timing, tone volume and background for that segment. Preview the transition into the next block. Keep narration audible above nature sounds and tones. The schedule follows playback time even when rendering detail changes.

## Make a Short or Reel on an older Intel Mac

1. Open **Shorts studio** and select a preset. Start with portrait, 720p, 30 fps and Light detail. The 360p Intel preview saves resources. Export uses the selected output size.
2. For a chakra video, try **7 Chakra Bija Sounds**, the Radiant figure and a chakra background. Choose TikTok, Reels or Shorts in the safe-zone menu. Portrait chakra templates adjust the exported composition. The shaded guide itself appears only in preview.
3. For a Quantum Code video, choose **Create repeat-along**. Pick a sequence, intention, duration, voice and practice visual. Check each digit and repetition against the narration. Present the exercise as a focus practice and avoid medical promises.
4. Use **Create scene timeline** for more than one visual. Scrub to a cue, select **Split here**, then choose the next scene, camera move and transition. Moving a look between time slots leaves the narration in place. Preview the first and last seconds and each handoff.
5. Leave **Balance voice and output** enabled for automatic leveling. LUFS describes overall loudness. The sample peak shows the highest digital sample before encoding. Listen to the finished file for voice clarity and abrupt level changes.
6. Choose automatic encoding to try VideoToolbox on Mac or NVENC on Windows. If the hardware probe fails, the studio uses CPU encoding. Select CPU explicitly if an export fails during encoding.
7. Export the MP4 to a local folder. Use **Show video** to review it. Check the accompanying post text before publishing. Use **Add to queue** to prepare variants, and review each one before posting.

### Illustrated reels and narration

In **Shorts studio → Illustrated reels**, select **Illustrated story** for automatic artwork or choose one of the six fixed styles. Each sample starts a new project. Save your current work first. Use **Illustration style** under **Scene script** to keep your words when changing looks.

Keep the first style comment. Start each scene with a heading, duration and transition, then put the spoken words below it. For example

```
// reel: auto
> Candle | 5s | fade
A small light can fill a quiet room.
> Key | 5s | fade
You already hold the key.
> Door | 5s | fade
What will you open today?
```

The automatic style recognizes English words including candle, key, door, letter, hourglass, water, moon and lantern. It uses Ripple Body when there is no match. The final scene can contain a call to action.

Select **Narration audio**. Matching word timestamps drive highlights, scene boundaries and chimes. With matching caption cues, the studio estimates word timing within each cue. Otherwise it estimates timing from voice activity. That estimate cannot verify the spoken words. Check the timing status and preview the whole reel before export. Without narration, the script sets the pace.

### Repeatable workflow for Dots or Muse

Pick an approved preset, vary one visual or sound choice, and keep the source, intention and destination platform in the project notes. Check safe zones and listen to the voice. Export each variation into its own folder. Record the filename, caption and review status. Keep unreviewed work separate from approved posts to prevent duplicate or accidental publishing.

## Recordings, stories and source material

Select a recording, choose a visual and adjust the optional nature and stereo tone layers. Enable captions and branding as needed. Preview a short excerpt, then choose the full length and **Export MP4**. Each recording export gets a folder containing `ZenWave.mp4`, `project.json` and, when enabled, `captions.srt`. Review estimated caption timings manually.

For source-based explainers, use pasted text, a supported URL or a YouTube link with accessible captions. If extraction fails, paste the transcript. Review names, dates and quotations against the source. Label creative interpretations clearly. AI source and story generation requires the separately configured local story engine. Existing recordings and imported story packages can be used independently. Only publish material you have permission to use.

## Before a long broadcast or batch export

- Rehearse through at least two visual transitions and a queue boundary. Verify the streaming software receives the sound and the clean window.
- If a visual appears stuck, check Play, rotation, the interval and whether there are two distinct visuals. A dedicated chakra journey uses its own schedule.
- If an export stalls, check free disk space and try a short CPU-encoded sample. Keep the app open until the export completes.
- If an update is missing, verify the app name, installed version and processor, then check the official release page.
