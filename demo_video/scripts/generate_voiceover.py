from pathlib import Path
import os, json, wave
import numpy as np
from kokoro_onnx import Kokoro

model = Path(os.environ.get('KOKORO_DIR', '/private/tmp'))
engine = Kokoro(str(model/'kokoro-v1.0.onnx'), str(model/'voices-v1.0.bin'))
dest = Path('assets/voice')
dest.mkdir(exist_ok=True)
lines = Path('narration.txt').read_text().strip().split('\n\n')
# Split at natural pauses to give each caption a measured speech interval.
breaks = [
    [3,6,12], [7,15], [4,10], [4,13], [6,11],
    [3,6], [7,12], [7,11,15], [6,12], [4,11,16],
    [4,9,16], [5,8,12], [8,12,15], [4,8,12], [6,11,16]
]
for index, line in enumerate(lines):
    words = line.split()
    boundaries = [0, *breaks[index], len(words)]
    cues, samples = [], []
    offset = 0
    for first, last in zip(boundaries, boundaries[1:]):
        phrase = ' '.join(words[first:last])
        assert phrase
        spoken = phrase.replace('ID','I D').replace('PDF','P D F')
        if last < len(words) and spoken[-1] not in '.,?!':
            spoken += ','
        audio, rate = engine.create(spoken, voice='bm_george', speed=1.12, lang='en-gb')
        assert rate == 24000
        active = np.flatnonzero(abs(audio)>0.004)
        audio = audio[max(0,active[0]-850):active[-1]+1400]
        audio = audio * (.88 / np.max(abs(audio)))
        audio[:120] *= np.linspace(0,1,120)
        audio[-120:] *= np.linspace(1,0,120)
        pause = 0.18 if phrase[-1] in '.?!' else 0.065
        cues.append([offset/rate,(offset+len(audio))/rate,phrase])
        samples.extend([audio,np.zeros(round(rate*pause))])
        offset += len(audio)+round(rate*pause)
    stem = dest/f'{index:02}'
    with wave.open(str(stem.with_suffix('.wav')),'wb') as file:
        file.setparams((1,2,rate,0,'NONE',''))
        file.writeframes((np.concatenate(samples)*32767).astype('<i2').tobytes())
    stem.with_suffix('.json').write_text(json.dumps(cues))
    print(index,round(offset/rate,2),flush=True)
