# Desktop studio sync verification

Verified November 26, 2026, on Windows after fast-forwarding `content-studio` to upstream commit `8fcac73` (Mac studio v0.17 showcase work and installed playback notes). All other fetched remote branches were already ancestors of this branch; none contained additional unmerged work. The desktop app remains version 0.2.0 and exposes its existing ten browser visual presets; pulling the Mac showcase work does not add those presets to the desktop selector.

- `npm test`: all 14 tests passed, including real FFmpeg encoding and cancellation. An initial sandbox run failed renaming an encoded temporary file; the normal Windows run passed.
- `npm run build`: TypeScript and production Vite build passed with refreshed shared resources. Existing classic-script warnings for the copied Butterchurn bundles remain nonfatal.
- `npm run verify:desktop`: recording playback, real 10-second portrait MP4 export with audio/captions/receipt, cancellation cleanup and responsive layouts passed without renderer errors.
- `npm run verify:live`: queue editing, session save/open, isolated output, breathing interruption/resume, complete-cycle and complete-mantra advancement, completion/looping, pause, guides, output close/reopen and responsive layouts passed without renderer errors.

These checks launched the development Electron application from the production web build. Previously packaged builds were not rebuilt in this sync. Mac hardware playback, the GitHub Actions matrix, actual TikTok LIVE Studio capture and a long broadcast soak remain unverified in this checkout. The older `verification.md` and `windows-qa.json` describe the original recording milestone.
