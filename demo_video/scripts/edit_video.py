from pathlib import Path
import json, math, wave, subprocess
import numpy as np

assets = Path("assets")
recording = Path("recordings/raw_application_recording.mp4")
times = json.loads(Path("recordings/times.json").read_text())
fps, rate = 30, 24000
titles = [
    'Two accounts share one payment ID', 'CASE TRACE and the fictional investment offer',
    'The investigator authorizes automatic replies', 'Test Sender submits the payment ID and phone number',
    'The investigator pauses intake', 'The wallet changes the follow-up question',
    'A second account uses the same ID', 'Review the source and accept the indicator',
    'Compare the original messages in the graph', 'Approve the association and record the reason',
    'The local server saves the case and updates both views', 'The classifier chooses an approved question',
    'Verify the chain, detect a change and reset the test copy', 'Download the report and check the export history',
    'Trace the decision back to the original messages'
]
cues, sections, speech = [], [], []
frame = 0
for i, title in enumerate(titles):
    stem = assets / 'voice' / f'{i:02}'
    with wave.open(str(stem.with_suffix('.wav'))) as wav:
        samples = np.frombuffer(wav.readframes(wav.getnframes()), dtype='<i2').astype(float)/32768
    length = math.ceil((len(samples)/rate + (.95 if i==14 else .28))*fps)
    start = frame/fps
    sections.append((start,length/fps))
    for begin,end,caption in json.loads(stem.with_suffix('.json').read_text()):
        cues.append((start+begin+.12,start+end+.15,caption))
    speech.append(np.pad(samples,(2880,length*800-len(samples)-2880)))
    frame += length
duration = frame/fps
def stamp(seconds, srt=False):
    millis = round(1000*seconds)
    return f'{millis//3600000:02}:{millis//60000%60:02}:{millis//1000%60:02}{"," if srt else "."}{millis%1000:03}'
Path('storyboard.md').write_text('# CASE TRACE\n\n| Time | Picture |\n|---|---|\n'+''.join(
    f'| {stamp(s)[3:]} – {stamp(s+d)[3:]} | {title} |\n' for (s,d),title in zip(sections,titles)))
Path('subtitles.srt').write_text(''.join(f'{n}\n{stamp(s,True)} --> {stamp(e,True)}\n{line}\n\n' for n,(s,e,line) in enumerate(cues,1)))
assert ' '.join(c[2] for c in cues) == ' '.join(Path('narration.txt').read_text().split())

def write_wav(path, values):
    with wave.open(str(path),'wb') as file:
        file.setparams((1,2,rate,0,'NONE',''))
        file.writeframes((np.clip(values,-1,1)*32767).astype('<i2').tobytes())

voice = np.concatenate(speech)
write_wav(assets/'speech.wav',voice)
# Original instrumental bed. A soft electric piano plays above a slowly changing bass line.
bed, effects = np.zeros_like(voice), np.zeros_like(voice)
rng = np.random.default_rng(945)
beat = 60/96
def tone(track,at,pitch,length,level,attack,decay,partials):
    offset = round(at*rate)
    t = np.arange(min(round(length*rate),len(track)-offset))/rate
    freq = 440*2**((pitch-69)/12)
    envelope = np.minimum(t/attack,1)*np.exp(-t/decay)*np.minimum(1,(length-t)*10)
    signal = sum(gain*np.sin(2*np.pi*freq*harmonic*t) for harmonic,gain in partials)
    track[offset:offset+len(t)] += level*signal*envelope

piano = [(1,1),(2.002,.27),(3.01,.09),(4.02,.04)]
chords = [(38,57,60,65,69),(34,53,60,62,65),(41,57,60,64,67),(36,55,58,62,65)]
for bar in range(math.ceil(duration/(beat*4))):
    t = bar*beat*4
    chord = chords[bar%4]
    tone(bed,t,chord[0],3.6,.33,.09,1.9,[(1,1),(2,.18)])
    for note in chord[1:]:
        tone(bed,t,note,3.9,.075,.55,2.25,[(1,1),(1.004,.4)])
    for j,k in enumerate([1,3,2,4,3,2]):
        if bar<3 and j%2: continue
        tone(bed,t+beat*[0,.75,1.5,2,2.75,3.5][j],chord[k]+12,1.45,.15,.012,.33,piano)
    if 3 <= bar and t < duration-5:
        for j in range(4):
            offset = round((t+j*beat)*rate)
            x = np.arange(min(rate//4,len(bed)-offset))/rate
            bed[offset:offset+len(x)] += .19*np.sin(2*np.pi*(47*x+1.1*(1-np.exp(-x*33))))*np.exp(-x*17)
            if j%2:
                noise = rng.normal(size=len(x))
                bed[offset:offset+len(x)] += .035*np.diff(noise,prepend=0)*np.exp(-x*55)
for i in [0,1,3,5,7,8,10,11,12,13,14]:
    t = sections[i][0]
    tone(effects,t,79,1.2,.08,.02,.25,piano)
    tone(effects,t+.13,86,1.2,.045,.018,.28,piano)
for i in [2,3,4,6,7,8,9,12,13]:
    t = sections[i][0]+sections[i][1]*.52
    tone(effects,t,91,.24,.045,.006,.04,piano)
bed *= np.minimum(1,np.arange(len(bed))/(rate*.8))*np.minimum(1,np.arange(len(bed))[::-1]/(rate*3))
write_wav('video_assets/music/score.wav',bed)
write_wav('video_assets/music/effects.wav',effects)
# Compress speech before adding the score. The final limiter catches summed peaks.
subprocess.run(['ffmpeg','-loglevel','error','-y','-i','assets/speech.wav','-i','video_assets/music/score.wav','-i','video_assets/music/effects.wav',
    '-filter_complex','[0:a]highpass=f=75,acompressor=threshold=0.12:ratio=3:attack=6:release=100:makeup=2,volume=0.84[v];[1:a]volume=0.12[m];[v][m][2:a]amix=inputs=3:normalize=0,alimiter=limit=0.89:latency=1[out]',
    '-map','[out]','-ar','48000','-ac','2','assets/mix.wav'],check=True)
print('Duration', duration,flush=True)
# Anchor the edits to the recorded actions so a new take can have different timings.
def at(name, delta):
    return round(times[name] + delta, 2)

cuts = {
  2:[(at('home',0),at('home',1.25),1.9),(at('approval',-.07),at('deskA',-.05),5.4)],
  3:[(at('deskA',.05),at('conversation',-.06),1)],
  4:[(at('conversation',-.05),at('paused',1.34),1)],
  5:[(at('paused',1.39),at('wallet',1.88),1)],
  6:[(at('wallet',1.9),at('indicators',-.8),1)],
  7:[(at('indicators',-.79),at('accepted',.82),1)],
  8:[(at('graph',-.45),at('comparison',2.96),1)],
  9:[(at('comparison',2.97),at('approved',1.31),1)],
  12:[(at('verified',-1.46),at('reset',1.26),1)],
  13:[(at('reloaded',-.66),at('reloaded',1.49),2.4),(at('reset',1.26),at('end',.04),5.6)]
}
for index, segments in cuts.items():
    length = sections[index][1]
    parts = []
    for n,(start,end,weight) in enumerate(segments):
        size = length*weight/sum(s[2] for s in segments)
        parts.append(f'[0:v]trim=start={start}:end={end},setpts=(PTS-STARTPTS)*{size/(end-start)},fps=30,tpad=stop_mode=clone:stop_duration=0.3,trim=duration={size}[v{n}]')
    chain = ';'.join(parts)+';'+''.join(f'[v{n}]' for n in range(len(parts)))+f'concat=n={len(parts)}:v=1:a=0[out]'
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(recording),'-filter_complex',chain,'-map','[out]','-frames:v',str(round(length*fps)),'-c:v','libx264','-preset','veryfast','-crf','14','-pix_fmt','yuv420p',str(assets/f'view{index}.mp4')],check=True)
    print('Footage',index,flush=True)
