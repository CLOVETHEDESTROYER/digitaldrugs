# Immersive journeys · 0.7.0

Eight original scenes share the Mac/Windows recording, LIVE and Shorts-background renderer. They require WebGL2, run offline and do not change the original Swift/Metal studio. Existing visual IDs, saved-session schema 1, export destinations and original automation contracts remain intact.

| Permanent ID | Name | Engine |
| --- | --- | --- |
| immersive-cathedral | Gravitational Cathedral | GLSL perspective vault, ribs and tracery |
| immersive-aurora | Aurora River | GLSL layered curtains, reflected light and stars |
| immersive-crystal | Crystal Observatory | Three.js faceted crystal, lit surfaces, orbit cages and particles |
| immersive-nursery | Stellar Nursery | GLSL advected noise clouds and parallax stars |
| immersive-opal | Liquid Opal | Original Butterchurn marbling and advected frame memory |
| immersive-mosaic | Infinite Mosaic | Original Butterchurn folding tiles and rotating echoes |
| immersive-silk | Silk Galaxy | GLSL inclined spiral light sheets and luminous crests |
| immersive-garden | Resonance Garden | Original Butterchurn standing-wave-inspired nodes and blooming petals |

Resonance Garden is an artistic visualization, not a physical simulation or measurement of audio frequencies.

## Use

Choose **Immersive journeys · new** in a visual selector. In **Immersive journey controls**, choose Scene original, Aurora, Cosmic, Ember, Ocean or Rose quartz. Adjust Flow speed (25–250%), Scene depth (25–250%), Movement intensity (0–250%) and Sound response (0–200%). Zero response leaves time-driven motion running. Movement intensity changes deformation and drift; it does not freeze the entire scene. Reset journey controls restores the defaults.

Choose **Light · older computers** to reduce shader octaves/layers, feedback mesh resolution, and crystal particle/ring detail. It preserves export dimensions. It is a lower-work setting, not a guarantee of real-time 1080p playback on every GPU. The original collections retain their previous appearance; these controls apply only to the new eight scenes.

In Recordings or LIVE, **Use immersive journey playlist** selects all eight scenes, three minutes apart with twelve-second crossfades (24 minutes per round). Adjust Minutes between transitions and Crossfade seconds to fit a session; for example 2 minutes per scene gives a 16-minute round. Applying the playlist changes only visual selection and rotation. LIVE changes apply after pausing and preparing again. Quick Relax can include the new scenes. Shorts can select them as a Sacred Short background or a moving backdrop, and Shuffle Visual/Remix includes them. Save drafts or queue three shapes to retain the controls.

## Rendering contract

`visualDesign` is an optional, bounded settings object in recording settings, LIVE settings and Shorts projects. Older files without it retain their existing choices and default controls. IDs are additive and must never be reused for different artwork. The shared catalog contains 35 visuals, including 29 Quick Relax candidates.

GLSL/Three scenes use the session/export time. Feedback scenes use elapsed visual time and retain frame memory; repeated draws at the same timestamp do not advance their history. Export supplies actual frame deltas, including 60 fps. Feedback persistence is adjusted by frame rate. As with older MilkDrop effects, seeking, restarting, or entering a scene during a rotation can yield a different feedback history from uninterrupted playback.

Only `PreparedAudio.background` or LIVE's background-channel analyzers reach these renderers. The full narration mix is never analyzed. Motion continues in silence. Shader loops and particle counts are bounded. Transitions dispose obsolete GPU resources and keep at most two scene engines. New Three.js geometry/materials are disposed with each scene. All art is authored in code; no AI generation, microphone, network textures, or new runtime dependency is involved.

## Verification and release gates

- `npm test`: legacy and new settings, identity/engine count, bounded imports, LIVE save/open and Shorts multi-aspect controls.
- `npm run build`: TypeScript and production assets.
- `npm run verify:immersive`: all eight actual GPU renders in three shapes, distinct/visible output, silent movement, repeated-time freeze, 900/1200-second timeline samples, every palette, speed/depth/movement, Light detail, disabled response and narration isolation. Frame-time numbers in the report measure submission, not guaranteed GPU throughput.
- `npm run verify:immersive-ui`: actual selectors/controls, draft persistence, playlist/save/open, mixed-engine LIVE transitions/pause/resume/restart, Shorts three-shape queue and narrow layout.
- `npm run verify:immersive-export`: eight actual H.264/AAC exports, all three shapes and alternating 30/60 fps, full FFmpeg decode and settings-receipt checks.
- `npm run verify:immersive-soak`: the render/control suite followed by an actual twenty-minute LIVE session, all eight scenes changing every 150 seconds, Theta and forest audio, 30-second state/pixel samples and natural completion. This does not start a public broadcast.

Tests create disposable profiles and files under ignored `output/playwright/` (or `ZENWAVE_QA_DIR`), never the user's saved sessions. `scripts/immersive-review-entry.ts` is QA-only and is not imported by the shipping app. The Windows visual-QA workflow runs tests, exports, UI and the real twenty-minute rehearsal. Release CI also checks the new render/UI/export paths before producing its draft packages. Physical older Intel Mac/PC hardware and actual TikTok capture still need user-device checks; hosted Windows graphics checks cannot establish the performance of those computers.

Ship through the existing `zenwave-studio-v` release channel. Keep the previous app and the same user-data profile. An update adds scenes; it does not rewrite saved playlists to include them or migrate the separate Swift studio's history.
