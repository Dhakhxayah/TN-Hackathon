import json, subprocess, re
from pathlib import Path
from PIL import Image
import numpy as np

file = 'final_demo.mp4'
info = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',file]))
video, audio = [next(s for s in info['streams'] if s['codec_type']==kind) for kind in ('video','audio')]
assert (video['codec_name'], video['width'], video['height'], video['avg_frame_rate']) == ('h264',1920,1080,'30/1')
assert audio['codec_name']=='aac'
assert abs(float(video['duration'])-float(audio['duration']))<0.1
print('H.264',video['nb_frames'],'frames, AAC',audio['sample_rate'],'Hz, duration',video['duration'])
subprocess.run(['ffmpeg','-v','error','-xerror','-i',file,'-f','null','-'],check=True)
print('Full decode passed')
measure = subprocess.run(['ffmpeg','-hide_banner','-i',file,'-vn','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True)
print(measure.stderr.split('Summary:')[-1].strip())
cues = Path('subtitles.srt').read_text().strip().split('\n\n')
def seconds(t):
    h,m,s=t.replace(',','.').split(':')
    return int(h)*3600+int(m)*60+float(s)
times = []
for cue in cues:
    begin,end=cue.splitlines()[1].split(' --> ')
    times.append((seconds(begin)+seconds(end))/2)
# Read one frame at the midpoint of each caption, looking for the white lettering.
frames = [round(t*30) for t in times]
select = '+'.join(f'eq(n,{frame})' for frame in frames)
raw = subprocess.check_output(['ffmpeg','-v','error','-i',file,'-vf',f"select='{select}',crop=1920:100:0:910,scale=480:25,format=gray",'-fps_mode','passthrough','-f','rawvideo','-'])
pixels=np.frombuffer(raw,dtype=np.uint8).reshape(len(frames),25,480)
missing = [n+1 for n,p in enumerate(pixels) if (p>155).sum()<25]
assert not missing, missing
print('Burned-in caption checks passed for',len(frames),'cues')
# Contact sheets for the human visual review.
for n, start in enumerate([0,60]):
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(start),'-i',file,'-vf','fps=1,scale=320:180,tile=5x12','-frames:v','1',f'video_assets/graphics/review-{n+1}.jpg'],check=True)
