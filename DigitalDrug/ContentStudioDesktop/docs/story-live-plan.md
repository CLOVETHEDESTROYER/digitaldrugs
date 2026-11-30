# ZenWave narrated stories for TikTok LIVE

A host should be able to enter “antediluvian flood myths,” choose how closely to follow the sources, audition a chapter, and queue it with a visual for a hosted LIVE. The same approved recording should also export as a captioned portrait MP4. A second entry point should accept a public-domain audiobook chapter or the host’s own recording.

## Architecture and current implementation

ZenWave Desktop owns the library, playback clock, audio mix, visual selection, clean LIVE window, and MP4 export. TikTokDownloader’s Python Content Engine owns research, writing, voice generation and optional image sourcing. Run generation before a show. Once media is imported, playback and export should work offline, including when the provider account or production service is unavailable.

The first implementation adds two selectable Three.js scenes to the shared recording, export and LIVE renderer. Emerald Spiral projects rows of luminous dots toward a vanishing point. Liquid Light adapts the GLSL current from TikTokDownloader’s local AudioReactiveVisualizer. Both use playback time and the studio’s existing background waveform. The native Mac studio has its own Metal catalog. The cross-platform desktop implementation is the target for this plan.

## Delivery sequence

| Milestone | Implementation and reuse | Acceptance check |
| --- | --- | --- |
| 1. Establish visual playback | Bundle Three.js offline. Register stable scene IDs alongside the Butterchurn catalog. Use identical shader inputs in preview, capture output and frame-by-frame export. | Select each scene, seek and replay. Save and reopen a session with the new ID. Inspect a 720p portrait export and a clean LIVE window. |
| 2. Bring one finished story into ZenWave | Add a versioned story package exporter to the existing Python engine and an **Import story** action to Electron. Start with an approved short project already generated in the engine. Also support importing an MP3/WAV chapter manually with title, author, narrator and source. | On a second machine, import a package, disconnect the network, play it, restart, then export it with captions and credits. Re-importing the same revision should preserve saved sessions. |
| 3. Generate from a topic | Connect an optional local Content Engine through Electron’s main process. Reuse Idea Scout, web research, claim ledger, four story modes, script review and paced narration. Surface progress and review in ZenWave. Keep provider credentials in the generation service. | Produce two short versions of the same flood episode. In the documentary version each factual assertion maps to a source. In the fictional retelling the editorial label is visible in the show and export. |
| 4. Build the narration library | Import eligible book texts by chapter, or import existing recordings. Keep the edition, translation, recording source, rights territory and reader credit. Audition the same passage using the existing OpenAI and Gemini adapters, then add ElevenLabs through the same provider interface. Cache approved audio per passage, model, voice, text and direction. | Preview cost before generation, record actual usage, retry a single changed passage, and export twice with no new synthesis. Verify pronunciation of names and align captions against the actual voice track. |
| 5. Schedule chapters for LIVE | Add a story block to the current queue with chapter ID, start/end, optional title and visual. Upgrade saved sessions with a backward-compatible reader. Preserve host mic, pause, next, narration level and safe margins. Add optional softened voice response separately from the background response. | Play a 3–5 minute episode, pause for the host, resume at the saved position, and move to the next chapter without duplicate audio or a black frame. Test missing media before opening the output. |
| 6. Qualify longer shows | Decode the active and next chapters in a bounded buffer. Stream long exports in segments with one audio clock. Begin with short chapters under today’s ten-minute recording limit. | Rehearse a 60-minute queue on Mac and Windows. Measure drift, dropped frames and peak memory. Check speech, stereo bed, comment overlays and capture margins on a phone using the host’s TikTok capture setup. |

## Handoff between the two repositories

Use the existing project detail and artifact APIs in TikTokDownloader. The project already carries its story mode and narrator selection. The job manager writes narration as MP3 or WAV and stores pacing metadata. Fetch the approved script, source notes, claim ledger and optional images by project and revision. Use the script/voice approval state when deciding which revision ZenWave offers for playback.

The proposed portable package contains a manifest and relative media files. Give each chapter a stable ID, title, approved script, audio filename, measured duration and optional timed cues. Record source URLs, author/translator, edition, rights notes, narrator/provider, disclosure and story mode in the manifest. Keep generated artwork and source imagery individually credited. On import, validate the schema, media types, paths, checksums and cue bounds, then copy into application storage and atomically register the revision. A missing chapter should identify the file that needs repair.

The existing four modes are strict factual, factual with labeled speculation, historical fiction, and pure fiction. For the pilot, use a named passage in a verified edition of a flood narrative as the documentary anchor. Cite what that specific story says. Use historical fiction for a separately labeled narrator imagining the rising water. The researcher and editor should preserve the distinction when sources disagree. The current script prompts target 60–90 seconds. Extend them with chapter outlines, transitions and pronunciation notes before generating a long audiobook.

## First rehearsal

1. Use one approved 60–90 second narrated episode and one imported book excerpt with documented reuse rights. Audition the voice with the ambient bed muted, then bring the bed up beneath it.
2. Queue the episode over Emerald Spiral and the excerpt over Liquid Light. Check titles and captions at phone size. Use the existing clean portrait output as the capture source.
3. Record a private local rehearsal of window audio and the host microphone. Watch the recording for duplicate voice, clipped words and competing onscreen text. Then validate the actual host capture setup and applicable TikTok LIVE format before scheduling a public show.

The finished-story handoff is implemented in the desktop library and local engine bridge.

## Implementation status

The desktop now implements chapter/audio and manifest import, stable content IDs, persistent storage, portable package export, source metadata, exact imported cues, rendered fiction labels and dedicated LIVE Story blocks. The local engine connection exposes project creation, research, script editing and approval, narration generation and narration import. A standalone text-narration endpoint supports OpenAI, Gemini and ElevenLabs, with identical requests reusing saved audio. The local engine includes a desktop-focused startup module and launcher.

On this Mac the OpenAI narration endpoint successfully generated a short original test passage. Gemini and ElevenLabs credentials are not configured. Existing unit checks plus import/persistence/export/LIVE checks pass. Automatic caption alignment, measured token-cost accounting, waveform-band controls, lazy buffering for longer libraries, Windows verification and a full TikTok capture rehearsal remain follow-up milestones. Chapter import and queue playback retain the existing bounded duration limits.
