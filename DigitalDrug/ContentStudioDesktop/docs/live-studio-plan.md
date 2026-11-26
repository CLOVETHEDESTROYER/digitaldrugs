# ZenWave LIVE: research and implementation brief

Researched October 28, 2026 (America/Denver). The user broadcasts through **TikTok LIVE Studio on a computer**. Implementation update, October 29: version 0.2 now provides session queues, complete-cycle breathing, clean output, host controls/hotkeys, LIVE audio, saved sessions, adjustable output margins and layout guides. Windows source and packaged checks pass. Actual capture in the user's LIVE Studio, Mac hardware, a long-session soak and spoken breathing cues remain to be verified or built. The sections below retain the original research and feature outline.

## Direction

Keep manifestation practice at the center. Build a host-operated session queue combining complete mantra repetitions, short guided breathing blocks, reflection prompts and live conversation. Viewers should understand the current activity immediately, even if they join halfway through. Repeat the session structure while the host chooses themes and responds to viewers.

Use a separate clean **ZenWave Live Output** window as the picture source in TikTok LIVE Studio. Keep queue editing, playback controls and host notes in the studio control window. Capture the studio's audio and the host microphone as separate sources in LIVE Studio, with a single route for each to prevent doubling. Test the actual audio/capture options available in the user's installed LIVE Studio before documenting exact menu steps. OBS or a custom virtual camera is unnecessary for the first integration if native window/audio capture works.

## Existing code worth porting

The original Swift studio already provides:

- `LivePlan.swift`: ordered mantra chapters, complete recording repetitions, adjustable rests, chapter timing, evolving visuals and loop behavior.
- `LiveSessionView.swift`: host controls and separate clean output.
- `BreathPractice.swift`: named breathing presets, optional hold/pause phases, complete-cycle timelines, countdowns, settle-in and natural-breathing finish.
- `BreathRenderer.swift`: phase-driven visual pacing.
- `BreathPracticeView.swift`: rhythm/duration controls, looping playback and clean output.

These concepts have now been translated into the shared TypeScript LIVE timeline and renderer alongside single-recording preview/export. Existing mantra narration is prerecorded; the Mac breathing voice pack explicitly identifies itself as AI-generated. The new LIVE release defaults recorded mantras off and uses visual breathing cues. Do not assume prerecorded narration is appropriate for every TikTok LIVE context.

## Platform guidance that affects the design

TikTok's general [Accounts and Features / LIVE guidelines](https://www.tiktok.com/community-guidelines/en/accounts-features) identify repeated or prolonged actions without clear objectives or direct viewer interaction as ineligible for For You recommendation. They also make the host responsible for third-party tools, including comment display and text-to-speech. This supports an actively hosted, purposeful format; it does not establish a blanket ban on every repeated meditation sequence.

[TikTok Shop's LIVE quality requirements](https://seller-us.tiktok.com/university/essay?knowledge_id=4581457528243969) are a separate, stricter policy scope, including restrictions on prerecorded/AI audio and dominant still/animated visuals. Do not apply those Shop-specific rules to ordinary wellness LIVE by assumption, and do not promise that recorded mantra loops will qualify for Shop LIVE. Confirm whether any particular broadcast is shoppable before choosing its layout/audio preset.

Product consequences: provide a host-led preset with narration muted, readable affirmation/phase cues, room for the host camera, and immediate controls for conversation. Keep prerecorded narration configurable for other uses rather than automatically treating a looping MP4 as a universally suitable TikTok LIVE format. Never tie breath holds or breathing speed to Gifts or comment volume.

## Breathing library

These are proposed pacing tools, not medical treatment or promises about health outcomes. Counts in source techniques are not inherently mandatory seconds; the application's timed versions must be labeled as studio adaptations. Gentle breathing means comfortable breathing without forcing unusually large breaths.

| Practice | Starting studio pattern | Visual concept | Source and scope |
|---|---|---|---|
| Gentle equal breathing | 4 seconds in / 4 seconds out; optional 5/5; no holds | Circle expands and contracts, with a plainly labeled phase | [NHS gentle breathing](https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/) describes comfortable, unforced inhale/exhale with optional counting up to five. Fixed-second presets are adaptations. |
| Longer exhale | 4 seconds in / 6 seconds out; no hold | Slower outward release, soft fading rings | [VA Whole Health, breathing exercises](https://www.va.gov/wholehealthlibrary/passport/chapter-12.asp) explicitly describes 4-in/6-out counting. The studio's seconds are its pacing choice. |
| Box breathing | 4 in / 4 hold / 4 out / 4 pause, optional | A dot traces four equal sides; label both retention phases clearly | [Cleveland Clinic box breathing](https://health.clevelandclinic.org/box-breathing-benefits) describes four equal four-count phases. Give viewers a no-hold alternative. |
| 4-7-8 breathing | Optional later guided mode; preserve the count ratio and a comfortable pace | Phase ring; clear inhale/hold/exhale text | [Cleveland Clinic 4-7-8 guide](https://health.clevelandclinic.org/4-7-8-breathing) places eight counts on the **exhale**, and notes beginners can feel lightheaded or short of breath. Do not make a long hold the default for incoming viewers. |
| Alternate-nostril breathing / Nadi Shodhana | Later, host-demonstrated session; comfortable breathing without added retention by default | Left/right nostril diagrams and explicit switch cues | [Cleveland Clinic breathwork overview](https://health.clevelandclinic.org/breathwork) describes the practice and distinguishes traditional energy claims from scientific evidence. A countdown alone is insufficient instruction. |
| Gentle humming / Bhramari-inspired | Later, comfortable inhale and gentle humming exhale; no forced duration | Slowly spreading resonance rings | Government of India's [Common Yoga Protocol](https://y-break.ayush.gov.in/ckfinder/userfiles/files/CYPBrochure%28E%29%281%29.pdf) describes Bhramari's humming exhalation. A simplified studio exercise should be labeled as inspired by the practice, not a complete traditional lesson. |

For the first LIVE release, ship gentle equal breathing and 4/6 breathing; offer box breathing as an optional host-selected preset. Keep 4-7-8, nostril techniques and humming for a later guided release after instruction is reviewed. An eight-second inhale can be a custom timing option, but should not be the default cue for an unknown public audience.

Viewer-facing reminder: **“Breathe comfortably. You can breathe naturally at any time.”** For hold-based practice: **“Skip holds if uncomfortable.”** If someone becomes dizzy or short of breath, they should stop the exercise and return to normal breathing. [NCCIH's yoga safety guidance](https://www.nccih.nih.gov/health/yoga-effectiveness-and-safety) recommends beginners avoid forceful breathing. Exclude rapid hyperventilation, maximum breath-holding contests and forceful pranayama from the initial public LIVE presets.

## Example 15-minute hosted session

This is an editorial format proposal, not a research-tested treatment schedule.

| Time | Activity | Host/viewer interaction |
|---|---|---|
| 0:00–1:00 | Welcome, comfortable posture, choose an intention | “What are you making space for today?” |
| 1:00–3:00 | Gentle equal breathing | Host guides the first complete cycle; newcomers join on the next inhale. |
| 3:00–7:00 | Abundance or confidence mantra chapter | Full repetitions with 8–15 second reflection gaps; host can speak the affirmation instead of using recorded narration. |
| 7:00–8:00 | Reflection and live responses | Host reads selected intentions and chooses the next theme. |
| 8:00–10:00 | Optional 4/6 breathing block | Clear phase labels; participants can stay with natural breathing. |
| 10:00–14:00 | Self-love or confidence chapter | Call-and-response, complete repetitions, evolving low-motion visuals. |
| 14:00–15:00 | Check-in and next-session choice | Choose abundance / self-love / rest, then repeat the structure with a new theme. |

Round the selected breathing block to complete cycles and show its true duration. Do not silently truncate the last mantra or breathing cycle to fit a nominal chapter length. Use natural breathing/reflection to fill a remainder. Do not force a full session to repeat the exact same host script.

## Other formats to test

- **One-minute arrival:** a short gentle join-in sequence, followed by a spoken welcome and one affirmation. Keep the current step understandable without an earlier introduction.
- **Intention circle:** host-selected viewer intentions become moderated on-screen words, followed by an affirmation and one practical next step.
- **Focus room:** quiet working intervals, short movement/natural-breath breaks and a return-to-task affirmation.
- **Evening reflection:** gratitude question, softer visuals, a short body-awareness script and a closing self-kindness intention.
- **Breath plus phrase:** inhale cue such as “make room,” exhale cue such as “release tension”; avoid adding long spoken text that competes with counting.
- **Audience chooses the next chapter:** the host tallies comments in LIVE Studio and clicks the next theme. No chat API or automated poll integration is assumed.

Evaluate these as product experiments: how long people stay, whether they participate, which segments bring useful conversation, and whether transitions lose viewers. Do not treat engagement improvements as established facts.

## First implementation milestone

1. **Live Output window:** portrait composition only, no editor controls; optional layout guides for host-camera and TikTok overlay space. Overlay boundaries are adjustable and verified against the user's actual phone view rather than hard-coded as permanent TikTok dimensions.
2. **Session queue:** add mantra, breathing and reflection blocks; reorder, duplicate, set repeats/rests, save/load a session, and loop the queue. Finish a complete mantra/cycle before a scheduled transition.
3. **Breath renderer:** common phase clock drives animation, phase text and countdown. Use elapsed time for live playback and exact timestamps for exported frames. Include settling and return-to-natural-breathing states. Ambient visuals do not control breathing timing.
4. **Host controls:** play, pause, restart, next at the next complete boundary, explicit immediate **Breathe naturally** override, narration mute, ambient level and hotkeys. An interrupted hold must exit to natural breathing rather than freeze a countdown on-screen.
5. **Live layout:** current activity, short intention/affirmation, clear countdown where needed, and “next” information. Incoming viewers see **“Join on the next inhale”** instead of being asked to catch up to a hold. Use gentle transitions; do not make flashing effects part of phase cues.
6. **LIVE Studio check:** configure window capture, app audio and microphone; check for doubled audio, capture crop, readable text under actual TikTok overlays, stable output and intentional host transitions. Starting/stopping the public broadcast remains in TikTok LIVE Studio and with the host.

A suitable shared data model is a versioned `LiveSession` containing ordered `mantra`, `breathing`, and `reflection` blocks. Mantra blocks refer to catalog IDs; breathing blocks store phase timing and complete-cycle count; reflection blocks store a prompt and duration. Store timings/settings independently of windows and platform capture. This reuses the shared renderer and audio engine while keeping LIVE broadcasting controlled by LIVE Studio.

## Verification before a public trial

- Capture output and audio privately on the user's installed LIVE Studio; do not assume successful MP4 export proves successful live capture.
- Check both main-window and clean-output lifecycle: close, reopen, resize, pause and resume.
- Verify frame-rate variation never changes breath duration or drops a phase cue.
- Test transition/cancel during every phase, especially holds; test a late-joining viewer's instruction.
- Test a full repeated session for audio drift, discontinuities, CPU/GPU usage and memory growth.
- Confirm host voice is understandable over ambience, and a natural-breathing reset is immediate.
- Validate rights for any imported recordings/music and check rules applicable to the specific LIVE format. State wellbeing intentions without medical or guaranteed financial claims.
