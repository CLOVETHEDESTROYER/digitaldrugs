"""Optional local transcription worker. Install faster-whisper separately; no cloud API."""
import json
import subprocess
import sys

try:
    import numpy as np
    from faster_whisper import WhisperModel
except ImportError:
    sys.exit('Local timing needs Python with faster-whisper. Install with: python -m pip install faster-whisper (python3 on macOS). You can also import Whisper word-timing JSON without installing anything.')

audio, ffmpeg = sys.argv[1:3]
decoded = subprocess.run([ffmpeg, '-v', 'error', '-i', audio, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], check=True, capture_output=True)
samples = np.frombuffer(decoded.stdout, np.int16).astype(np.float32) / 32768.0
# First use downloads the small model; subsequent runs reuse its local cache.
model = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=2)
segments, _ = model.transcribe(samples, word_timestamps=True, beam_size=5)
words = []
for segment in segments:
    for w in segment.words or []:
        start = max(words[-1]['end'] if words else 0, w.start)
        if round(w.end, 3) > round(start, 3) and w.word.strip():
            words.append({'word': w.word.strip(), 'start': round(start, 3), 'end': round(w.end, 3)})
print(json.dumps({'words': words}, ensure_ascii=False))
