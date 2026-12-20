"""Narração com Piper + "dobra de tempo" do vídeo.

Cada fala tem uma âncora no tempo ORIGINAL da animação. Se a fala anterior ainda não
terminou quando a próxima âncora chega, o trecho de animação entre as âncoras é
desacelerado (nunca acelerado) para a voz caber. Gera:
  narr/vX.wav      narração já posicionada no tempo final
  narr/vX.warp.js  window.WARP = [[t_original, t_final], ...] (lido por common.js)

uso: python3 narrate.py v1 modelo.onnx DURACAO_ORIGINAL [length_scale]
"""
import json, os, subprocess, sys, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly

v, model, DUR = sys.argv[1], sys.argv[2], float(sys.argv[3])
LS = sys.argv[4] if len(sys.argv) > 4 else '0.9'
here = os.path.dirname(os.path.abspath(__file__))
lines = json.load(open(os.path.join(here, 'narr', f'{v}.json')))
SR = 44100; GAP = 0.18; TAIL = 1.2

clips = []
EXT = os.environ.get('NARR_AUDIO')  # áudio pronto (ex.: ElevenLabs) + NARR_SEGS: [[início, fim], ...] por fala
if EXT:
    segs = json.load(open(os.environ['NARR_SEGS']))
    assert len(segs) == len(lines), f'{len(segs)} cortes para {len(lines)} falas'
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', EXT, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    full = np.frombuffer(raw, np.float32).astype(np.float64)
    for i, (a, b) in enumerate(segs):
        nxt = segs[i + 1][0] if i + 1 < len(segs) else len(full) / SR
        prev_b = segs[i - 1][1] if i else 0.0
        a0 = max(0, prev_b + 0.04, a - 0.25); b0 = min(nxt - 0.12, b + 0.18)
        x = full[int(a0 * SR):int(b0 * SR)].copy()
        f = int(0.015 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
        clips.append(x)
else:
  with tempfile.TemporaryDirectory() as td:
      for i, (_, text) in enumerate(lines):
          f = os.path.join(td, f'{i}.wav')
          subprocess.run([sys.executable, '-m', 'piper', '-m', model, '-f', f, '--length-scale', LS, '--sentence-silence', '0.15'],
                         input=text.encode(), check=True, capture_output=True)
          sr, x = wavfile.read(f); x = x.astype(np.float64) / 32768
          if x.ndim > 1: x = x.mean(1)
          if sr != SR: x = resample_poly(x, SR, sr)
          idx = np.where(np.abs(x) > 0.01)[0]
          if len(idx): x = x[max(0, idx[0] - 300): idx[-1] + 1500]
          clips.append(x)

# nós da dobra: (t_original, t_final)
knots = [(0.0, 0.0)]; placed = []; prev_end = -GAP
for (anchor, text), x in zip(lines, clips):
    a0, t0 = knots[-1]
    natural = t0 + (anchor - a0)
    tau = max(natural, prev_end + GAP)
    knots.append((anchor, tau))
    placed.append((tau, x, text))
    prev_end = tau + len(x) / SR
# final: a animação restante na velocidade normal, mas sem cortar a última fala
a0, t0 = knots[-1]
end = max(t0 + (DUR - a0), prev_end + TAIL)
knots.append((DUR, end))

buf = np.zeros(int(SR * (end + 1)))
for tau, x, _ in placed:
    i0 = int(tau * SR); buf[i0:i0 + len(x)] += x
vv = sosfilt(butter(2, 90, 'high', fs=SR, output='sos'), buf)
vv = vv + (0.0 if EXT else 0.25) * sosfilt(butter(2, [2500, 5000], 'band', fs=SR, output='sos'), vv)
pk = np.max(np.abs(vv)) or 1
vv = (vv / pk * 0.9) if EXT else np.tanh(vv / pk * 1.6) / np.tanh(1.6) * 0.9
vv = vv[:int(SR * end)]
os.makedirs(os.path.join(here, 'narr'), exist_ok=True)
wavfile.write(os.path.join(here, 'narr', f'{v}.wav'), SR, (vv * 32767).astype(np.int16))
open(os.path.join(here, 'narr', f'{v}.warp.js'), 'w').write('window.WARP=' + json.dumps([[round(a, 3), round(b, 3)] for a, b in knots]) + ';')

for (tau, x, text), (a, _) in zip(placed, knots[1:]):
    print(f'{tau:6.2f}–{tau + len(x) / SR:6.2f}  (âncora {a:5.2f})  {text}')
segs = [(knots[i + 1][1] - knots[i][1]) / max(1e-6, knots[i + 1][0] - knots[i][0]) for i in range(len(knots) - 1)]
print(f'duração: {DUR:.1f}s → {end:.1f}s · desaceleração máx. {max(segs):.2f}x')
