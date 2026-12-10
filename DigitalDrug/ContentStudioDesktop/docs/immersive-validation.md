# Immersive journeys verification

Validated on December 10, 2026 against `zenwave-studio-v0.7.1` (`5ffb9c5`). Subsequent documentation commits do not change the tested runtime.

- **71 automated tests passed**, covering audio/export contracts, legacy settings, the eight permanent identities, bounded controls, saved LIVE/Shorts settings and full-library playlists.
- **Eight scenes × three shapes** rendered successfully: portrait, square and landscape. Checks cover distinct visible output, movement in silence, frozen repeated timestamps, and movement at 900/1200-second timeline samples.
- Every scene passed the six-palette, speed/depth/movement, Light-detail, disabled-response and narration-isolation checks.
- Native UI checks passed in the actual packaged Apple Silicon application: all eight selections, controls, saved settings, immersive playlist, session save/open, mixed-engine LIVE transitions, pause/resume/restart, Shorts drafts, three-shape queue and narrow layout.
- **Eight real MP4 exports per platform path** encoded and decoded successfully: Apple Silicon package, Intel package through Rosetta, and Windows CI. The corpus includes all three shapes and both 30/60 fps. Installer CPU architectures, code signatures on Mac, app version and GitHub SHA-256 digests were verified. The Windows archive contains its installer, app archive, x64 executable and x64 FFmpeg.
- **Actual 20-minute LIVE rehearsals completed:** physical Apple Silicon Mac, 1201.329 wall seconds; Windows CI, 1229.452 wall seconds. Each produced 40 / 40 state/pixel samples, traversed all eight scenes with background audio and crossfades, and finished naturally at session time 1200. Both reported zero renderer errors.
- The separately generated **48-second labeled preview** contains six seconds of each scene and passed full FFmpeg decode.

[Release build and packaging checks](https://github.com/CLOVETHEDESTROYER/digitaldrugs/actions/runs/48485058143), [Windows rendering/export/LIVE checks](https://github.com/CLOVETHEDESTROYER/digitaldrugs/actions/runs/48485054015), [published installers and preview](https://github.com/CLOVETHEDESTROYER/digitaldrugs/releases/tag/zenwave-studio-v0.7.1).

These checks prove the tested Mac/Windows paths, not a frame-rate guarantee on other GPUs. Intel rendering/encoding was exercised through Rosetta on Apple Silicon; an actual older Intel GPU and actual TikTok LIVE Studio capture still need destination-device checks. The LIVE rehearsal uses Light detail; Balanced detail is covered by the render/export corpus.

The installed Mac app was updated from 0.3.5 to 0.7.1 through its real updater. A private profile snapshot was retained, the new version confirmed startup, and existing stored setting/session/draft values were verified after installation. The updater retained the previous application. Unrelated local iOS changes and staged assets were preserved.

See [the library guide](immersive-library.md) for controls, commands and the process for adding future scenes.
