const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const ALLOWED_MODELS = new Set(['gemini-3.8-flash', 'gemini-4-hydrogen', 'gemini-4-neon']);
const ALLOWED_VOICES = new Set(['Kore', 'Aoede', 'Zephyr', 'Leda', 'Charon', 'Fenrir', 'Puck']);
const TTS_STYLES = {
  meditative: 'calm, warm, unhurried meditative voice with soft natural pauses',
  explainer: 'clear, grounded, engaging narrator with steady pacing and subtle warmth',
  whisper: 'soft, soothing, gentle whisper-like calm voice for relaxation',
  bold: 'confident, crisp, compelling short-form hook delivery with clean pauses',
};

function buildPrompt(input) {
  const duration = Math.min(90, Math.max(15, Math.round(Number(input.duration) || 40)));
  const template = String(input.template || 'explainer');
  const pillar = String(input.pillar || 'frequency');
  const tone = String(input.tone || 'scientific');
  const topic = String(input.topic || '').trim().slice(0, 200);
  if (!topic) throw new Error('Enter a topic before generating with AI.');

  const sceneRules = template === 'explainer'
    ? `For "script", output 5 to 7 scenes summing to ~${duration} seconds using this exact syntax per scene:
> prop | backdrop | short handwritten note | Xs | transition=kind
Caption sentence with *one* or *two* key words wrapped in *asterisks*.

Allowed props: fork, scale (optional value=20..700), figure, checklist (include items=step 1;step 2;step 3), magnifier, oscilloscope, wave, statement.
Allowed backdrops: charcoal, kraft, chalkboard, blueprint.
Allowed transitions: cut, fade, slide, zoom, iris, whip.
Keep each caption crisp (8-16 words) for vertical mobile reading.`
    : `Leave "script" as an empty string "".`;

  return [
    `You are writing a high-retention vertical social video (TikTok / Reels / YouTube Shorts) for ZenWave, a calm frequency, breathwork, and nervous-system brand.`,
    `Topic: "${topic}"`,
    `Template: ${template}`,
    `Pillar: ${pillar}`,
    `Tone: ${tone}`,
    `Target duration: ${duration}s`,
    sceneRules,
    `Return ONLY a JSON object with keys: title, hookText (use *word* for 1-2 highlighted words), ctaText, ctaSubtext, endQuestion, endPrompt, script, voiceover (clean spoken narration without > headers or *asterisks*).`,
  ].join('\n');
}

async function generateShortsScript(input) {
  if (!input || typeof input !== 'object') throw new Error('Invalid script generator request.');
  const apiKey = typeof input.apiKey === 'string' ? input.apiKey.trim() : '';
  if (!apiKey || apiKey.length > 200) throw new Error('Enter a valid Gemini API key.');
  const model = ALLOWED_MODELS.has(input.model) ? input.model : 'gemini-3.8-flash';
  const prompt = buildPrompt(input);

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(45000),
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.7,
        },
      }),
    },
  );

  if (!response.ok) {
    const detail = (await response.text().catch(() => '')).slice(0, 300);
    throw new Error(`Gemini API ${response.status}: ${detail || 'Request failed.'}`);
  }
  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof text !== 'string' || !text.trim()) throw new Error('Gemini returned an empty response.');
  return { raw: text };
}

function buildTtsRequest(input) {
  if (!input || typeof input !== 'object') throw new Error('Invalid voiceover request.');
  const text = typeof input.text === 'string' ? input.text.trim() : '';
  if (text.length < 3 || text.length > 4000) throw new Error('Enter between 3 and 4,000 characters of voiceover text.');
  const rawVoice = typeof input.voice === 'string' ? input.voice.trim() : 'Kore';
  const voice = ALLOWED_VOICES.has(rawVoice) || /^voice_[a-zA-Z0-9_-]{4,80}$/.test(rawVoice) ? rawVoice : 'Kore';
  const styleKey = typeof input.style === 'string' && Object.hasOwn(TTS_STYLES, input.style) ? input.style : 'explainer';
  const style = TTS_STYLES[styleKey];
  return {
    voice,
    styleKey,
    body: {
      model: 'gemini-3.8-flash-tts',
      input: [{
        type: 'user_input',
        content: [{
          type: 'text',
          text,
          annotations: [{ type: 'speech_metadata', style }],
        }],
      }],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [{ voice }],
      },
    },
  };
}

function extractInteractionAudio(data) {
  if (typeof data?.output_audio?.data === 'string' && data.output_audio.data) {
    return Buffer.from(data.output_audio.data, 'base64');
  }
  const steps = Array.isArray(data?.steps) ? data.steps : [];
  let audioData = null;
  for (const step of steps) {
    if (step?.type !== 'model_output' || !Array.isArray(step.content)) continue;
    for (const part of step.content) {
      if (part?.type === 'audio' && typeof part.data === 'string' && part.data) {
        audioData = part.data;
      }
    }
  }
  if (!audioData) throw new Error('Gemini TTS did not return audio data.');
  return Buffer.from(audioData, 'base64');
}

async function generateShortsVoice(input, library) {
  const apiKey = typeof input?.apiKey === 'string' ? input.apiKey.trim() : '';
  if (!apiKey || apiKey.length > 200) throw new Error('Enter a valid Gemini API key.');
  const { voice, styleKey, body } = buildTtsRequest(input);
  const title = (typeof input.title === 'string' && input.title.trim() ? input.title.trim() : 'ZenWave Voiceover').slice(0, 120);

  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(90000),
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const detail = (await response.text().catch(() => '')).slice(0, 300);
    throw new Error(`Gemini TTS ${response.status}: ${detail || 'Voice request failed.'}`);
  }
  const audioBuffer = extractInteractionAudio(await response.json());
  if (audioBuffer.length < 44) throw new Error('Gemini TTS returned an empty audio clip.');

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'zenwave-tts-'));
  try {
    const wavPath = path.join(tempDir, 'voiceover.wav');
    await fs.writeFile(wavPath, audioBuffer);
    return await library.importAudio(wavPath, {
      schemaVersion: 1,
      title,
      storyMode: 'original',
      author: `Gemini TTS · ${voice}`,
      narrator: `gemini-3.8-flash-tts · ${voice} (${styleKey})`,
      rights: 'Generated with Gemini TTS for ZenWave Studio',
      script: input.text.trim(),
      sources: [],
      cues: [],
    });
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

function buildImageRequest(input) {
  if (!input || typeof input !== 'object') throw new Error('Invalid backdrop image request.');
  const topic = typeof input.topic === 'string' && input.topic.trim() ? input.topic.trim().slice(0, 200) : 'sacred cosmic meditation energy';
  const shape = input.shape === 'square' ? '1:1' : input.shape === 'landscape' ? '16:9' : '9:16';
  let prompt = `Dark luxury vertical cosmic meditation background art for "${topic}". Deep obsidian and midnight indigo palette with subtle luminous gold and cyan ethereal nebula light. Minimalist, clean center composition with dark breathing room for typography. No text, no letters, no logos, no watermarks.`;
  const content = [];
  if(['depth-mask','clean-plate','head-mask','closed-eyes','expression'].includes(input.kind)){
    const ref=input.reference;
    if(typeof ref!=='string'||ref.length>8000000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(ref)) throw Error('A JPEG scene is required.');
    content.push({type:'image',mime_type:'image/jpeg',data:ref.split(',')[1]});
    const emotions={hope:'a warm hopeful smile',reflect:'a reflective downward gaze',surprise:'surprised raised eyebrows and wide eyes',concern:'concern with knitted brows and slightly downturned lips',calm:'a serene relaxed expression with lowered eyelids'};
    if(input.kind==='expression'&&!Object.hasOwn(emotions,input.emotion))throw Error('Choose a facial expression.');
    prompt='Edit this exact image, preserving camera position, aspect ratio, framing and pixel alignment. No text or borders. '+(input.kind==='expression'
      ? 'Change only the facial expression of the central subject to '+emotions[input.emotion]+'. Preserve identity, eye positions, head outline, posture, hairstyle and lighting.'
      : input.kind==='head-mask'
      ? 'Return ONLY a segmentation mask. Main person only. Color the full head including ears and hair above the chin pure white. Color the two visible eye shapes including eyelids solid red, without eyebrows. All other pixels solid black, including neck, shoulders, lower hair and background. No gradients, outlines or shading. Exact silhouettes.'
      : input.kind==='closed-eyes'
      ? 'Make one change only: gently close both eyes of the main person. Relaxed eyelids with subtle lash lines. Keep all other pixels unchanged, especially face position, expression, hair and lighting.'
      : input.kind==='depth-mask'
      ? 'Return ONLY a flat segmentation mask. Fill the main character or focal object, clothing and held items solid white (#FFFFFF). Fill separate nearest foreground framing objects along the edges solid red (#FF0000), if present. Everything else solid black (#000000). Exact silhouettes. No shading, outlines or detail.'
      : 'Return a clean background plate. Remove the main character or focal object, held items, and nearest foreground framing objects. Inpaint only the gaps using surrounding scenery, matching original lighting, color and style. Leave all other details in place.');
  } else if (input.kind === 'portrait' || input.kind === 'scene') {
    const character = String(input.character || '').trim().slice(0,500);
    if (!character) throw new Error('Describe the main character first.');
    prompt = `Create one original illustration. Character: ${character}. Art direction: ${String(input.style || '').slice(0,250)}. No text, lettering, borders, watermarks or panels. `;
    if (input.kind === 'portrait') {
      prompt += 'Clear three-quarter portrait from head to knees against a plain background. Show facial features, hair, clothing and accessories clearly.';
    } else {
      const ref = input.reference;
      if (typeof ref !== 'string' || ref.length > 8000000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(ref)) throw new Error('A valid character portrait is required.');
      content.push({ type:'image', mime_type:'image/jpeg', data:ref.split(',')[1] });
      prompt += `Use the supplied portrait as the identity reference. Preserve face, age, hair, skin tone, outfit and proportions. Follow the requested art direction even when its medium differs from the portrait. Change pose, expression and surroundings to tell this moment visually. Keep the character centered and the top and bottom quarters quiet for captions. Scene: ${String(input.scene || '').slice(0,400)}`;
    }
  }
  content.push({type:'text',text:prompt});
  return {
    aspectRatio: shape,
    body: {
      model: 'gemini-nano-banana-2.1',
      input: content,
      response_format: { type: 'image', aspect_ratio: shape, mime_type: 'image/jpeg' },
    },
  };
}

function extractInteractionImage(data) {
  const steps = Array.isArray(data?.steps) ? data.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step?.type !== 'model_output' || !Array.isArray(step.content)) continue;
    for (const part of step.content) {
      if (part?.type === 'image' && typeof part.data === 'string' && part.data) {
        const mime = typeof part.mime_type === 'string' && part.mime_type.startsWith('image/') ? part.mime_type : 'image/jpeg';
        return `data:${mime};base64,${part.data}`;
      }
    }
  }
  throw new Error('Gemini did not return an image.');
}

async function generateShortsImage(input) {
  const apiKey = typeof input?.apiKey === 'string' ? input.apiKey.trim() : '';
  if (!apiKey || apiKey.length > 200) throw new Error('Enter a valid Gemini API key.');
  const { body } = buildImageRequest(input);
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(90000),
    headers: {
      'Content-Type': 'application/json',
      'Api-Revision': '2026-05-20',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const detail = (await response.text().catch(() => '')).slice(0, 300);
    throw new Error(`Gemini Image ${response.status}: ${detail || 'Image request failed.'}`);
  }
  const dataUrl = extractInteractionImage(await response.json());
  return { dataUrl };
}

module.exports = {
  generateShortsScript,
  generateShortsVoice,
  generateShortsImage,
  buildPrompt,
  buildTtsRequest,
  buildImageRequest,
  extractInteractionAudio,
  extractInteractionImage,
};
