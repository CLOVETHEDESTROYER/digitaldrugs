import { useState } from 'react';
import type { Recording } from '../core/model';
import {
  BREATH_RHYTHMS,
  breathRhythmCycleDuration,
  FREQUENCY_PROFILES,
  NUMEROLOGY_PATHS,
  VIRAL_FREQUENCY_STACKS,
  type BreathRhythmId,
} from './contentCatalog';
import type { ShortTemplateId } from './model';
import {
  buildBreathTimerShort,
  buildFrequencyCompareShort,
  buildFrequencyShort,
  buildMoonPhaseShort,
  buildNumerologyShort,
  buildSleepSubliminalShort,
  buildViralStackShort,
  buildZodiacShort,
  CONTENT_PILLARS,
  extractVoiceoverFromScript,
  generateShortDraft,
  IDEA_SPARKS,
  parseAiShortDraft,
  type ContentPillarId,
  type GeneratedShortDraft,
  type ScriptTone,
} from './scriptGenerator';
import { FREQUENCY_COMPARE_PAIRS, MOON_PHASES, ZODIAC_SIGNS } from './zodiacCatalog';

type GeneratorTab = 'frequency' | 'breather' | 'numerology' | 'zodiac' | 'custom';

export function ScriptGeneratorModal({
  initialTemplate,
  onApply,
  onNarrated,
  onClose,
}: {
  initialTemplate: ShortTemplateId;
  onApply: (draft: GeneratedShortDraft, narrationId?: string) => void;
  onNarrated: (recording: Recording) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<GeneratorTab>(initialTemplate === 'breath-timer' ? 'breather' : 'frequency');

  // Sound frequency controls
  const [selectedHz, setSelectedHz] = useState(888);
  const [secondaryHz, setSecondaryHz] = useState(0);
  const [freqFormat, setFreqFormat] = useState<'frequency-loop' | 'vortex-affirmation' | 'explainer'>('frequency-loop');

  // Guided breather controls
  const [rhythmId, setRhythmId] = useState<BreathRhythmId>('box');
  const [cycles, setCycles] = useState(3);

  // Numerology & Zodiac controls
  const [lifePath, setLifePath] = useState(9);
  const [numFocus, setNumFocus] = useState<'full' | 'strengths' | 'shadow'>('full');
  const [zodiacId, setZodiacId] = useState('scorpio');
  const [zodiacFocus, setZodiacFocus] = useState<'full' | 'superpowers' | 'blindspots'>('full');

  // Custom / AI controls
  const [topic, setTopic] = useState(IDEA_SPARKS[0].topic);
  const [template, setTemplate] = useState<ShortTemplateId>(initialTemplate);
  const [pillar, setPillar] = useState<ContentPillarId>('nervous-system');
  const [duration, setDuration] = useState(40);
  const [tone, setTone] = useState<ScriptTone>('scientific');

  const [draft, setDraft] = useState<GeneratedShortDraft>(() =>
    initialTemplate === 'breath-timer' ? buildBreathTimerShort('box', 3) : buildFrequencyShort(888, 'frequency-loop', 0),
  );

  // Optional Gemini AI
  const [apiKey, setApiKey] = useState(() => {
    try { return localStorage.getItem('zenwave.geminiKey.v1') ?? ''; } catch { return ''; }
  });
  const [rememberKey, setRememberKey] = useState(() => {
    try { return !!localStorage.getItem('zenwave.geminiKey.v1'); } catch { return false; }
  });
  const [model, setModel] = useState('gemini-3.8-flash');
  const [geminiVoice, setGeminiVoice] = useState('Kore');
  const [geminiStyle, setGeminiStyle] = useState<'meditative' | 'explainer' | 'whisper' | 'bold'>('explainer');

  // Optional local Content Engine TTS
  const [engineUrl, setEngineUrl] = useState('http://127.0.0.1:8000');
  const [engineKey, setEngineKey] = useState('');
  const [engineConnected, setEngineConnected] = useState(false);
  const [ttsProvider, setTtsProvider] = useState('gemini');
  const [ttsVoice, setTtsVoice] = useState('default');

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const activeFreq = FREQUENCY_PROFILES.find(f => f.hz === selectedHz) ?? FREQUENCY_PROFILES[5];
  const activeRhythm = BREATH_RHYTHMS[rhythmId];
  const activePath = NUMEROLOGY_PATHS.find(p => p.number === lifePath) ?? NUMEROLOGY_PATHS[8];
  const activeZodiac = ZODIAC_SIGNS.find(s => s.id === zodiacId) ?? ZODIAC_SIGNS[7];

  function applyGenerated(next: GeneratedShortDraft, msg: string) {
    setError('');
    setNotice(msg);
    setDraft(next);
  }

  async function generateWithAi() {
    if (!window.studio?.generateShortScript) {
      setError('AI generation requires the desktop app.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      try {
        if (rememberKey && apiKey.trim()) localStorage.setItem('zenwave.geminiKey.v1', apiKey.trim());
        else localStorage.removeItem('zenwave.geminiKey.v1');
      } catch { /* ignore storage issues */ }

      const input = { topic, template, pillar, duration, tone };
      const res = await window.studio.generateShortScript({ ...input, apiKey, model });
      setDraft(parseAiShortDraft(res.raw, input));
      setNotice(`Generated with ${model}. Review and apply to Shorts Studio.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function generateGeminiVoice() {
    if (!window.studio?.generateShortVoice) {
      setError('Gemini voiceover requires the desktop app.');
      return;
    }
    const voiceText = draft.voiceover.trim() || extractVoiceoverFromScript(draft.script);
    if (voiceText.length < 3) {
      setError('Enter voiceover text before generating audio.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      try {
        if (rememberKey && apiKey.trim()) localStorage.setItem('zenwave.geminiKey.v1', apiKey.trim());
        else localStorage.removeItem('zenwave.geminiKey.v1');
      } catch { /* ignore storage issues */ }

      const imported = await window.studio.generateShortVoice({
        apiKey,
        title: draft.title,
        text: voiceText,
        voice: geminiVoice,
        style: geminiStyle,
      });
      onNarrated(imported);
      onApply(draft, imported.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function connectAndNarrate() {
    if (!window.studio?.storyEngine) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (!engineConnected) {
        await window.studio.storyEngine({ action: 'connect', url: engineUrl, key: engineKey });
        setEngineConnected(true);
      }
      const voiceText = draft.voiceover.trim() || extractVoiceoverFromScript(draft.script);
      if (voiceText.length < 15) throw new Error('Add at least a short voiceover line before narrating.');
      const imported: Recording = await window.studio.storyEngine({
        action: 'narrate',
        title: draft.title,
        text: voiceText,
        provider: ttsProvider,
        voice: ttsVoice,
        author: 'ZenWave Studio',
        rights: 'Original ZenWave Shorts script',
        sources: [],
        storyMode: 'original',
      });
      onNarrated(imported);
      onApply(draft, imported.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="story-overlay">
      <section className="story-dialog shorts-gen-dialog" role="dialog" aria-modal="true" aria-label="Shorts script generator">
        <div className="shorts-gen-head">
          <div>
            <h2>Shorts script generator</h2>
            <p>Build Sound Frequency explainers, real-time Breath Timers, Numerology Life Path videos, or custom AI scripts.</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy}>Close</button>
        </div>

        <nav className="shorts-gen-tabs" aria-label="Content generator category">
          <button
            type="button"
            aria-pressed={tab === 'frequency'}
            onClick={() => { setTab('frequency'); applyGenerated(buildFrequencyShort(selectedHz, freqFormat, secondaryHz), `Loaded ${selectedHz} Hz short.`); }}
          >
            Sound Frequencies
          </button>
          <button
            type="button"
            aria-pressed={tab === 'breather'}
            onClick={() => { setTab('breather'); applyGenerated(buildBreathTimerShort(rhythmId, cycles), `Loaded ${BREATH_RHYTHMS[rhythmId].title}.`); }}
          >
            Guided Breathers
          </button>
          <button
            type="button"
            aria-pressed={tab === 'numerology'}
            onClick={() => { setTab('numerology'); applyGenerated(buildNumerologyShort(lifePath, numFocus), `Loaded Life Path ${lifePath}.`); }}
          >
            Numerology Paths
          </button>
          <button
            type="button"
            aria-pressed={tab === 'zodiac'}
            onClick={() => { setTab('zodiac'); applyGenerated(buildZodiacShort(zodiacId, zodiacFocus), `Loaded ${activeZodiac.name}.`); }}
          >
            Zodiac &amp; Moon
          </button>
          <button
            type="button"
            aria-pressed={tab === 'custom'}
            onClick={() => setTab('custom')}
          >
            Custom / AI
          </button>
        </nav>

        <fieldset disabled={busy}>
          <legend>1 · Choose content</legend>

          {tab === 'frequency' && (
            <>
              <p className="shorts-gen-summary"><strong>1-Click Viral Combos:</strong></p>
              <div className="shorts-sparks" aria-label="Viral frequency stacks">
                {VIRAL_FREQUENCY_STACKS.map(stack => (
                  <button
                    key={stack.id}
                    type="button"
                    className="shorts-spark-chip"
                    onClick={() => {
                      setSelectedHz(stack.hz);
                      setSecondaryHz(stack.secondaryHz);
                      setFreqFormat(stack.template);
                      applyGenerated(buildViralStackShort(stack.id), `Loaded viral stack: ${stack.title}`);
                    }}
                  >
                    {stack.title}
                  </button>
                ))}
                {FREQUENCY_COMPARE_PAIRS.map(pair => (
                  <button
                    key={pair.id}
                    type="button"
                    className="shorts-spark-chip"
                    onClick={() => applyGenerated(buildFrequencyCompareShort(pair.id), `Loaded live A/B test: ${pair.title}`)}
                  >
                    A/B: {pair.hzA} vs {pair.hzB} Hz
                  </button>
                ))}
                <button
                  type="button"
                  className="shorts-spark-chip"
                  onClick={() => applyGenerated(buildSleepSubliminalShort(432, 'Deep Sleep Reset'), 'Loaded midnight 432 Hz + 3 Hz Delta sleep subliminal.')}
                >
                  Deep Sleep · 432 Hz + 3 Hz Delta
                </button>
              </div>
              <div className="shorts-sparks" aria-label="Sound frequencies">
                {FREQUENCY_PROFILES.map(f => (
                  <button
                    key={f.hz}
                    type="button"
                    className={`shorts-spark-chip${selectedHz === f.hz ? ' active' : ''}`}
                    onClick={() => {
                      setSelectedHz(f.hz);
                      applyGenerated(buildFrequencyShort(f.hz, freqFormat, secondaryHz), `Generated ${f.hz} Hz short paired with live ${f.hz} Hz audio.`);
                    }}
                  >
                    {f.hz} Hz · {f.name.split(' ')[0]}
                  </button>
                ))}
              </div>
              <p className="shorts-gen-summary">
                <strong>{activeFreq.hz} Hz — {activeFreq.name}:</strong> {activeFreq.tagline}. Benefits: {activeFreq.claims.join(' · ')}.
              </p>
              <div className="shorts-gen-grid">
                <label>
                  Visual style
                  <select
                    value={freqFormat}
                    onChange={e => {
                      const next = e.target.value as 'frequency-loop' | 'vortex-affirmation' | 'explainer';
                      setFreqFormat(next);
                      applyGenerated(buildFrequencyShort(selectedHz, next, secondaryHz), `Updated ${selectedHz} Hz style.`);
                    }}
                  >
                    <option value="frequency-loop">Cosmic Frequency Hook (Waveform + Glowing Motif)</option>
                    <option value="vortex-affirmation">Binaural Vortex + Cycling Affirmations</option>
                    <option value="explainer">Diagram Explainer (Props + Checklist)</option>
                  </select>
                </label>
                <label>
                  Stack 2nd frequency (optional)
                  <select
                    value={secondaryHz}
                    onChange={e => {
                      const next = Number(e.target.value);
                      setSecondaryHz(next);
                      applyGenerated(buildFrequencyShort(selectedHz, freqFormat, next), next ? `Stacked ${selectedHz} Hz + ${next} Hz.` : `Set single ${selectedHz} Hz tone.`);
                    }}
                  >
                    <option value={0}>None (single frequency)</option>
                    {FREQUENCY_PROFILES.filter(f => f.hz !== selectedHz).map(f => (
                      <option key={f.hz} value={f.hz}>+ {f.hz} Hz ({f.name})</option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          )}

          {tab === 'breather' && (
            <>
              <div className="shorts-sparks" aria-label="Breathing rhythms">
                {Object.values(BREATH_RHYTHMS).map(r => (
                  <button
                    key={r.id}
                    type="button"
                    className={`shorts-spark-chip${rhythmId === r.id ? ' active' : ''}`}
                    onClick={() => {
                      setRhythmId(r.id);
                      setCycles(r.defaultCycles);
                      applyGenerated(buildBreathTimerShort(r.id, r.defaultCycles), `Generated ${r.title} real-time timer.`);
                    }}
                  >
                    {r.title}
                  </button>
                ))}
              </div>
              <p className="shorts-gen-summary">
                <strong>{activeRhythm.title}:</strong> {activeRhythm.subtitle} · {breathRhythmCycleDuration(rhythmId) * cycles}s total ({cycles} cycles) paired with {activeRhythm.pairedHz} Hz calm bed.
              </p>
              <div className="shorts-gen-grid">
                <label>
                  Cycles ({cycles} × {breathRhythmCycleDuration(rhythmId)}s = {breathRhythmCycleDuration(rhythmId) * cycles}s)
                  <input
                    type="range"
                    min="2"
                    max="6"
                    step="1"
                    value={cycles}
                    onChange={e => {
                      const next = Number(e.target.value);
                      setCycles(next);
                      applyGenerated(buildBreathTimerShort(rhythmId, next), `Updated real-time timer to ${next} cycles.`);
                    }}
                  />
                </label>
                <div className="shorts-gen-align">
                  <button
                    type="button"
                    className="primary-gen-btn"
                    onClick={() => applyGenerated(buildBreathTimerShort(rhythmId, cycles), `Generated ${activeRhythm.title} (${cycles} cycles).`)}
                  >
                    Generate Real-Time Breather
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === 'numerology' && (
            <>
              <div className="shorts-sparks" aria-label="Life path numbers">
                {NUMEROLOGY_PATHS.map(p => (
                  <button
                    key={p.number}
                    type="button"
                    className={`shorts-spark-chip${lifePath === p.number ? ' active' : ''}`}
                    onClick={() => {
                      setLifePath(p.number);
                      applyGenerated(buildNumerologyShort(p.number, numFocus), `Generated Life Path ${p.number} (${p.archetype}) short.`);
                    }}
                  >
                    Path {p.number} · {p.archetype.replace(/^The /, '')}
                  </button>
                ))}
              </div>
              <p className="shorts-gen-summary">
                <strong>Life Path {activePath.number} — {activePath.archetype}:</strong> Excels at {activePath.excelsAt.slice(0, 3).join(', ')}. Struggles with {activePath.strugglesWith.join(', ')}. Paired with {activePath.pairedHz} Hz.
              </p>
              <div className="shorts-gen-grid">
                <label>
                  Video focus
                  <select
                    value={numFocus}
                    onChange={e => {
                      const next = e.target.value as 'full' | 'strengths' | 'shadow';
                      setNumFocus(next);
                      applyGenerated(buildNumerologyShort(lifePath, next), `Updated Life Path ${lifePath} (${next}).`);
                    }}
                  >
                    <option value="full">Full Breakdown (Excels At + Blind Spots)</option>
                    <option value="strengths">What Path {lifePath} Excels At</option>
                    <option value="shadow">What Path {lifePath} Struggles With</option>
                  </select>
                </label>
                <div className="shorts-gen-align">
                  <button
                    type="button"
                    className="primary-gen-btn"
                    onClick={() => applyGenerated(buildNumerologyShort(lifePath, numFocus), `Generated Life Path ${lifePath} short.`)}
                  >
                    Generate Life Path {lifePath} Short
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === 'zodiac' && (
            <>
              <div className="shorts-sparks" aria-label="Zodiac signs">
                {ZODIAC_SIGNS.map(sign => (
                  <button
                    key={sign.id}
                    type="button"
                    className={`shorts-spark-chip${zodiacId === sign.id ? ' active' : ''}`}
                    onClick={() => {
                      setZodiacId(sign.id);
                      applyGenerated(buildZodiacShort(sign.id, zodiacFocus), `Generated ${sign.name} (${sign.archetype}) short.`);
                    }}
                  >
                    {sign.symbol} {sign.name}
                  </button>
                ))}
              </div>
              <p className="shorts-gen-summary">
                <strong>{activeZodiac.symbol} {activeZodiac.name} — {activeZodiac.archetype} ({activeZodiac.dates}):</strong> Superpowers: {activeZodiac.superpowers.slice(0, 3).join(', ')}. Paired with {activeZodiac.pairedHz} Hz.
              </p>
              <div className="shorts-gen-grid">
                <label>
                  Zodiac focus
                  <select
                    value={zodiacFocus}
                    onChange={e => {
                      const next = e.target.value as 'full' | 'superpowers' | 'blindspots';
                      setZodiacFocus(next);
                      applyGenerated(buildZodiacShort(zodiacId, next), `Updated ${activeZodiac.name} focus (${next}).`);
                    }}
                  >
                    <option value="full">Full Breakdown (Superpowers + Blind Spots)</option>
                    <option value="superpowers">What {activeZodiac.name} Dominates At</option>
                    <option value="blindspots">{activeZodiac.name} Hidden Blind Spots</option>
                  </select>
                </label>
                <div className="shorts-gen-align">
                  <button
                    type="button"
                    className="primary-gen-btn"
                    onClick={() => applyGenerated(buildZodiacShort(zodiacId, zodiacFocus), `Generated ${activeZodiac.name} Short.`)}
                  >
                    Generate {activeZodiac.name} Short
                  </button>
                </div>
              </div>
              <p className="shorts-gen-summary"><strong>Moon Phase Resets:</strong></p>
              <div className="shorts-sparks" aria-label="Moon phase resets">
                {MOON_PHASES.map(moon => (
                  <button
                    key={moon.id}
                    type="button"
                    className="shorts-spark-chip"
                    onClick={() => applyGenerated(buildMoonPhaseShort(moon.id), `Generated ${moon.name} (${moon.pairedHz} Hz).`)}
                  >
                    {moon.name}
                  </button>
                ))}
              </div>
            </>
          )}

          {tab === 'custom' && (
            <>
              <div className="shorts-sparks" aria-label="Idea sparks">
                {IDEA_SPARKS.map(spark => (
                  <button
                    key={spark.topic}
                    type="button"
                    className="shorts-spark-chip"
                    onClick={() => {
                      setTopic(spark.topic);
                      setTemplate(spark.template);
                      setPillar(spark.pillar);
                      setDuration(spark.duration);
                      applyGenerated(generateShortDraft({ topic: spark.topic, template: spark.template, pillar: spark.pillar, duration: spark.duration, tone }), 'Generated ready-to-render Short draft.');
                    }}
                  >
                    {spark.topic}
                  </button>
                ))}
              </div>

              <label>
                Topic or hook idea
                <input value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. Why your nervous system fights calm" />
              </label>

              <div className="shorts-gen-grid">
                <label>
                  Template
                  <select value={template} onChange={e => setTemplate(e.target.value as ShortTemplateId)}>
                    <option value="explainer">Explainer · Scene timeline</option>
                    <option value="breath-timer">Breath Timer · Real-Time Guide</option>
                    <option value="breath-challenge">Breath Challenge · Hold &amp; Rise</option>
                    <option value="frequency-spine">Frequency Spine · 7 Chakras</option>
                    <option value="sacred-short">Sacred Short · Library Visual</option>
                  </select>
                </label>
                <label>
                  Content pillar
                  <select value={pillar} onChange={e => setPillar(e.target.value as ContentPillarId)}>
                    {CONTENT_PILLARS.map(p => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Target length
                  <select value={duration} onChange={e => setDuration(Number(e.target.value))}>
                    <option value={25}>25 seconds · Fast</option>
                    <option value={35}>35 seconds · Standard</option>
                    <option value={40}>40 seconds · Explainer</option>
                    <option value={60}>60 seconds · Deep</option>
                  </select>
                </label>
                <label>
                  Tone
                  <select value={tone} onChange={e => setTone(e.target.value as ScriptTone)}>
                    <option value="scientific">Scientific / Diagram</option>
                    <option value="calm">Calm / Editorial</option>
                    <option value="bold">Bold / Hook-first</option>
                  </select>
                </label>
              </div>

              <div className="shorts-gen-actions">
                <button
                  type="button"
                  className="primary-gen-btn"
                  onClick={() => applyGenerated(generateShortDraft({ topic, template, pillar, duration, tone }), 'Generated ready-to-render Short draft.')}
                >
                  Generate offline (instant)
                </button>
              </div>

              <details className="shorts-gen-ai">
                <summary>Optional: generate custom script with Gemini AI</summary>
                <div className="shorts-gen-grid">
                  <label>
                    Gemini API key
                    <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="AIza..." />
                  </label>
                  <label>
                    Model
                    <select value={model} onChange={e => setModel(e.target.value)}>
                      <option value="gemini-3.8-flash">Gemini 3.8 Flash (Fast)</option>
                      <option value="gemini-4-hydrogen">Gemini 4 Hydrogen</option>
                      <option value="gemini-4-neon">Gemini 4 Neon</option>
                    </select>
                  </label>
                </div>
                <label className="check">
                  <input type="checkbox" checked={rememberKey} onChange={e => setRememberKey(e.target.checked)} />
                  Remember API key on this computer
                </label>
                <button type="button" disabled={!apiKey.trim() || !topic.trim()} onClick={() => void generateWithAi()}>
                  {busy ? 'Generating…' : 'Generate with Gemini'}
                </button>
              </details>
            </>
          )}
        </fieldset>

        <fieldset disabled={busy}>
          <legend>2 · Review &amp; send to pipeline</legend>
          <label>
            Title
            <input value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} />
          </label>
          <div className="shorts-gen-grid">
            <label>
              Opening hook (*word* = accent)
              <input value={draft.hookText} onChange={e => setDraft({ ...draft, hookText: e.target.value })} />
            </label>
            <label>
              CTA banner
              <input value={draft.ctaText} onChange={e => setDraft({ ...draft, ctaText: e.target.value })} />
            </label>
          </div>
          {draft.template === 'explainer' && (
            <label>
              Scene script
              <textarea
                rows={8}
                className="explainer-script"
                value={draft.script}
                onChange={e => {
                  const script = e.target.value;
                  setDraft({ ...draft, script, voiceover: extractVoiceoverFromScript(script) });
                }}
              />
            </label>
          )}
          <label>
            Voiceover script (for TTS or live recording)
            <textarea rows={3} value={draft.voiceover} onChange={e => setDraft({ ...draft, voiceover: e.target.value })} />
          </label>

          <div className="shorts-gen-ai">
            <strong>Direct Gemini Voiceover (gemini-3.8-flash-tts · lowest cost)</strong>
            <div className="shorts-gen-grid">
              <label>
                Gemini API key
                <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="AIza..." />
              </label>
              <label>
                Voice
                <select value={geminiVoice} onChange={e => setGeminiVoice(e.target.value)}>
                  <option value="Kore">Kore · Clear &amp; balanced</option>
                  <option value="Aoede">Aoede · Warm &amp; breezy</option>
                  <option value="Leda">Leda · Soft &amp; serene</option>
                  <option value="Zephyr">Zephyr · Bright &amp; gentle</option>
                  <option value="Charon">Charon · Deep &amp; grounded</option>
                  <option value="Fenrir">Fenrir · Resonant &amp; bold</option>
                  <option value="Puck">Puck · Engaging &amp; upbeat</option>
                </select>
              </label>
              <label>
                Delivery style
                <select value={geminiStyle} onChange={e => setGeminiStyle(e.target.value as 'meditative' | 'explainer' | 'whisper' | 'bold')}>
                  <option value="explainer">Grounded Explainer</option>
                  <option value="meditative">Calm Meditative (slow pauses)</option>
                  <option value="whisper">Soft Whisper / Sleep</option>
                  <option value="bold">Bold Short-Form Hook</option>
                </select>
              </label>
              <div className="shorts-gen-align">
                <button
                  type="button"
                  className="primary-gen-btn"
                  disabled={!apiKey.trim() || !window.studio?.generateShortVoice}
                  onClick={() => void generateGeminiVoice()}
                >
                  {busy ? 'Generating voice…' : 'Generate Voice & Attach'}
                </button>
              </div>
            </div>
            <label className="check">
              <input type="checkbox" checked={rememberKey} onChange={e => setRememberKey(e.target.checked)} />
              Remember Gemini API key on this computer
            </label>
          </div>

          <details className="shorts-gen-ai">
            <summary>Alternative: synthesize voiceover with local Content Engine</summary>
            <div className="shorts-gen-grid">
              <label>
                Local engine URL
                <input value={engineUrl} onChange={e => setEngineUrl(e.target.value)} />
              </label>
              <label>
                Engine API key
                <input type="password" value={engineKey} onChange={e => setEngineKey(e.target.value)} />
              </label>
              <label>
                Provider
                <select value={ttsProvider} onChange={e => setTtsProvider(e.target.value)}>
                  <option value="gemini">Gemini</option>
                  <option value="openai">OpenAI</option>
                  <option value="elevenlabs">ElevenLabs</option>
                </select>
              </label>
              <label>
                Voice
                <input value={ttsVoice} onChange={e => setTtsVoice(e.target.value)} />
              </label>
            </div>
            <button type="button" disabled={!window.studio?.storyEngine} onClick={() => void connectAndNarrate()}>
              {busy ? 'Narrating…' : 'Narrate & attach to Short'}
            </button>
          </details>
        </fieldset>

        {(error || notice) && (
          <p role={error ? 'alert' : 'status'} className={error ? 'shorts-gen-error' : 'shorts-gen-notice'}>
            {error || notice}
          </p>
        )}

        <div className="shorts-gen-footer">
          <button type="button" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="export-button" disabled={busy} onClick={() => onApply(draft)}>
            Apply to Shorts Studio
          </button>
        </div>
      </section>
    </div>
  );
}
