from pathlib import Path
import html, re, json, csv

root = Path('index.html')
scenes = Path('compositions')
rows = Path('storyboard.md').read_text().splitlines()[4:]
def seconds(value):
    minute, second = value.split(':')
    return int(minute)*60 + float(second)
timeline = []
for row in rows:
    a,b = row.split('|')[1].strip().split(' – ')
    timeline.append((seconds(a),seconds(b)))
duration = timeline[-1][1]
def timing(start,end,track):
    return f'class="clip" data-start="{start:.3f}" data-duration="{end-start:.3f}" data-track-index="{track}"'
def scene(name,first,last,content,style,script,track=1,kind='graphics'):
    start,end = timeline[first][0],timeline[last][1]
    hosts.append(f'<div id="{name}" {timing(start,end,track)} data-track-kind="{kind}" data-composition-id="{name}" data-composition-src="compositions/{name}.html" data-width="1920" data-height="1080"></div>')
    (scenes/f'{name}.html').write_text(f'''<template>
<style>
#{name} {{position:absolute;inset:0;overflow:hidden;font-family:Inter,sans-serif}}
{style}
</style>
<div id="{name}" data-composition-id="{name}" data-width="1920" data-height="1080">
{content}
</div>
<script>
(()=>{{
  const tl=gsap.timeline({{paused:true}})
  {script}
  window.__timelines["{name}"]=tl
}})()
</script>
</template>''')

hosts, videos, moves = [], [], []
with open('recordings/case.csv') as file:
    records = list(csv.DictReader(file))
messages = [r['Value'] for r in records if r['Type']=='Counterpart']
match = next(r['Value'] for r in records if r['Record type']=='Association' and r['Status']=='Approved')
quotes = [html.escape(m).replace(match, f'<em>{match}</em>') for m in messages if match in m]
assert len(quotes)==2
scene('opening',0,1,f'''
<div class="paper" data-layout-allow-overlap data-layout-allow-occlusion>
  <div class="tag">INVESTMENT FRAUD &nbsp; / &nbsp; FICTIONAL CASE</div>
  <div class="quote first"><b>Demo Desk A</b>{quotes[0]}</div>
  <div class="quote second"><b>Demo Desk B</b>{quotes[1]}</div>
  <div class="question">Where do the stories connect?</div>
</div>
<div class="identity" data-layout-allow-overflow>
  <div class="brand">CASE TRACE</div>
  <div class="accentLine"></div>
  <div class="tagline">Follow the evidence back to the message.</div>
  <div class="team">TN CYBER CRIME WING</div>
</div>''','''
#opening .paper,#opening .identity{position:absolute;inset:0 0 910px;height:910px;background:#f6f3e9;color:#17287c}
#opening .tag{margin:105px 180px 48px;font-weight:700;font-size:30px;letter-spacing:4px}
#opening .quote{margin:0 180px 30px;padding:40px 56px;background:white;border-left:8px solid #17287c;color:#16203a;font-size:46px;line-height:1.38;box-shadow:0 6px 24px #16203a0d}
#opening b{display:block;font-size:31px;margin-bottom:15px;color:#5c6684}
#opening em{font-style:normal;background:linear-gradient(#f6dc80,#f6dc80) left center / 0% 100% no-repeat}
#opening .question{font-size:64px;font-weight:700;margin:58px 180px;letter-spacing:-2px}
#opening .identity{background:#17287c;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center}
#opening .brand{font-size:154px;letter-spacing:-6px;font-weight:900}
#opening .accentLine{width:780px;height:5px;background:#f6dc80;margin:25px 0 45px}
#opening .tagline{font-size:52px}
#opening .team{margin-top:90px;font-size:29px;letter-spacing:7px;color:#f6dc80}
''','''
tl.fromTo("#opening .first",{x:-70},{x:0,duration:.65,ease:"power4.out"},0)
tl.fromTo("#opening .second",{x:100,opacity:0},{x:0,opacity:1,duration:.65,ease:"power4.out"},.65)
tl.to("#opening em",{backgroundSize:"100% 100%",duration:.55,stagger:.22,ease:"power2.inOut"},1.48)
tl.fromTo("#opening .question",{y:40,opacity:0},{y:0,opacity:1,duration:.6,ease:"power4.out"},3.3)
tl.fromTo("#opening .identity",{y:920},{y:0,duration:.72,ease:"power3.inOut"},6.67)
tl.fromTo("#opening .brand",{y:28},{y:0,duration:.55,ease:"power4.out"},7.18)
tl.fromTo("#opening .accentLine",{scaleX:0},{scaleX:1,duration:.72,ease:"power3.out"},7.4)
tl.fromTo("#opening .tagline",{opacity:0,y:26},{opacity:1,y:0,duration:.5},8.05)
tl.fromTo("#opening .team",{opacity:0},{opacity:1,duration:.6},9.45)
tl.to("#opening .paper",{y:-920,duration:.72,ease:"power3.inOut"},6.67)
tl.to("#opening .identity",{scale:1.06,duration:3.4,ease:"sine.inOut"},11.4)
''')
# Each camera move targets a real coordinate in the 1440 x 810 recording.
camera = {
    2:[(0,1,720,405),(1.2,1.4,1100,340),(2.5,1,720,405),(3.5,1.25,990,475),(6.2,1,720,405)],
    3:[(0,1,720,405),(1.2,1.55,355,408),(3.55,1,720,405),(4.45,1.7,1080,374)],
    4:[(0,1.55,690,518),(2.4,1.12,520,350),(3.9,1.44,335,448),(6.5,1.62,330,492)],
    5:[(0,1.12,520,350),(1.35,1.15,440,360),(2.65,1.72,1060,455)],
    6:[(0,1.2,570,385),(1.45,1.53,385,390),(4.3,1.75,370,365),(5.5,1.04,720,405)],
    7:[(0,1.04,725,375),(1.25,1.25,625,472),(3.72,1.78,1090,238),(5.8,1,720,405)],
    8:[(0,1.28,480,485),(2.12,1,720,405),(3.38,1.75,1060,320)],
    9:[(0,1,720,405),(1.7,1.48,720,319),(4.75,1.24,750,446),(6.6,1.3,706,400)],
    12:[(0,1.02,725,400),(1.05,1.35,530,361),(3.4,1.05,725,365),(4.75,1.35,1100,332),(6.8,1.12,630,354)],
    13:[(0,1.15,790,400),(2.36,1,720,405),(3.72,1.43,475,402),(5.3,1.03,720,405),(6.75,1.28,803,620)]
}
for index,targets in camera.items():
    s,e = timeline[index]
    videos.append(f'<video id="view{index}" {timing(s,e,0)} src="assets/view{index}.mp4" muted playsinline data-layout-allow-overflow></video>')
    for k,(time,scale,cx,cy) in enumerate(targets):
        # Keep the edge of the app inside the picture even for a close-up.
        x = max(-960*(scale-1),min(960*(scale-1),(720-cx)*scale*4/3))
        y = max(910-540*(scale+1),min(540*(scale-1),455-540+(405-cy)*scale*4/3))
        fn = 'to' if k else 'set'
        moves.append(f'tl.{fn}("#view{index}",{{scale:{scale},x:{x:.1f},y:{y:.1f},duration:{.56 if k else 0},ease:"power2.inOut"}},{s+time:.3f})')
scene('system',10,11,'''
<div class="pipeline" data-layout-allow-overlap data-layout-allow-occlusion>
  <div class="header">How a message reaches the investigator</div>
  <div class="flow">
    <div class="origin"><strong>Test Sender</strong><span>Fictional message</span></div>
    <div class="rail"><i></i></div>
    <div class="server"><strong>Node.js server</strong><span>Check permissions</span><span>Extract identifiers</span><span>Save the JSON case</span></div>
    <div class="rail"><i></i></div>
    <div class="target"><strong>Both views</strong><span>Live updates</span></div>
  </div>
  <div class="detail">Server-sent events deliver each saved update.</div>
</div>
<div class="model">
  <div class="header">How the next question gets chosen</div>
  <div class="explain">Offline Naive Bayes classifier</div>
  <div class="context">Recent messages + extracted identifiers</div>
  <div class="rule"></div>
  <div class="answer">“Which network does that wallet reference use?”</div>
  <div class="detail">An approved question from the recorded exchange</div>
</div>''','''
#system .pipeline,#system .model{position:absolute;inset:0 0 auto;height:910px;background:#f6f3e9;color:#17287c;padding:120px 160px;box-sizing:border-box}
#system .header{font-weight:700;font-size:72px;letter-spacing:-2.5px}
#system .flow{margin-top:115px;display:flex;align-items:center;justify-content:space-between}
#system strong{display:block;font-weight:700;font-size:46px;margin-bottom:26px}
#system span{display:block;font-size:33px;line-height:1.6;color:#414c6d}
#system .server{background:#17287c;color:#fff;padding:58px 65px}
#system .server span{color:#fff}
#system .rail{flex:1;height:5px;background:#c6bda2;margin:0 24px;position:relative}
#system .rail i{position:absolute;top:-8px;left:0;background:#c99a2e;width:21px;height:21px;border-radius:50%}
#system .detail{font-size:33px;margin-top:94px;color:#414c6d}
#system .model{color:white;background:#17287c}
#system .explain{font-size:40px;margin-top:92px;color:#f6dc80}
#system .context{font-size:50px;margin-top:25px}
#system .rule{height:5px;margin:52px 0;background:#f6dc80;transform-origin:left}
#system .answer{font-size:56px;font-weight:700}
#system .model .detail{color:#e4e8f7;margin-top:55px}
''','''
tl.fromTo("#system .origin",{x:-85,opacity:0},{x:0,opacity:1,duration:.5,ease:"power3.out"},.45)
tl.fromTo("#system .server",{y:40,opacity:0},{y:0,opacity:1,duration:.58},1.3)
tl.fromTo("#system .server span",{opacity:.25},{opacity:1,duration:.4,stagger:1.2},3.3)
tl.to("#system .rail:first-of-type i",{x:105,duration:1},1)
tl.fromTo("#system .target",{opacity:0,x:50},{opacity:1,x:0,duration:.55},6.8)
tl.fromTo("#system .detail",{opacity:0},{opacity:1,duration:.5},7)
tl.to("#system .pipeline",{x:-1920,duration:.67,ease:"power3.inOut"},9.45)
tl.fromTo("#system .model",{x:1920},{x:0,duration:.67,ease:"power3.inOut"},9.45)
tl.to("#system .rail:nth-child(4) i",{x:215,duration:1.1,ease:"power2.inOut"},7.1)
tl.fromTo("#system .explain",{opacity:0},{opacity:1,duration:.48},10.3)
tl.fromTo("#system .context",{y:34,opacity:0},{y:0,opacity:1,duration:.5},12)
tl.fromTo("#system .rule",{scaleX:0},{scaleX:1,duration:.65,ease:"power2.inOut"},14.05)
tl.fromTo("#system .answer",{y:32,opacity:0},{y:0,opacity:1,duration:.5},14.6)
tl.fromTo("#system .model .detail",{opacity:0},{opacity:1,duration:.5},15.8)
'''.replace('#system .rail:first-of-type i','#system .rail:nth-child(2) i'))
scene('closing',14,14,'''
<div class="sheet" data-layout-allow-occlusion>
  <img src="assets/report.png" alt="Downloaded investigation report" data-layout-allow-overflow>
  <div class="line"></div>
</div>
<div class="endplate">
  <div class="name">CASE TRACE</div>
  <div class="rule"></div>
  <div class="last">Every link leads back to the evidence.</div>
</div>''','''
#closing .sheet{position:absolute;inset:0 0 auto;height:910px;background:#f6f3e9;overflow:hidden}
#closing img{position:absolute;left:0;top:0;width:1920px;transform-origin:center top}
#closing .line{position:absolute;left:150px;top:651px;width:1610px;height:5px;background:#c99a2e;transform-origin:left}
#closing .endplate{position:absolute;inset:0 0 auto;height:910px;color:white;background:#17287c;display:flex;flex-direction:column;align-items:center;justify-content:center}
#closing .name{font-size:126px;font-weight:900;letter-spacing:-4px}
#closing .rule{width:650px;height:6px;background:#f6dc80;margin:30px 0 48px}
#closing .last{font-size:52px}
''','''
tl.fromTo("#closing img",{y:-30},{y:-1695,duration:3.5,ease:"power2.inOut"},.65)
tl.fromTo("#closing .line",{scaleX:0},{scaleX:1,duration:.7},3.98)
tl.fromTo("#closing .endplate",{y:920},{y:0,duration:.63,ease:"power3.inOut"},5.02)
tl.fromTo("#closing .rule",{scaleX:0},{scaleX:1,duration:.5},5.52)
tl.fromTo("#closing .last",{opacity:0,y:25},{opacity:1,y:0,duration:.55},5.78)
''')
captions = []
for n, block in enumerate(Path('subtitles.srt').read_text().strip().split('\n\n')):
    _,times,text = block.split('\n')
    start,end = [seconds(t[3:].replace(',','.')) for t in times.split(' --> ')]
    captions.append(f'<div id="caption{n}" {timing(start,end,0)} data-layout-allow-caption-zone>{html.escape(text)}</div>')
scene('subtitles',0,14,'<div class="band"></div>\n'+'\n'.join(captions),'''
#subtitles{pointer-events:none}
#subtitles .band{position:absolute;inset:910px 0 0;background:#111b3a}
#subtitles .clip{position:absolute;top:926px;width:100%;text-align:center;font-size:40px;font-weight:400;line-height:58px;color:white}
''','tl.set("#subtitles .band",{opacity:1},0)',2,'captions')
root.write_text(f'''<!doctype html>
<html><head><meta charset="utf-8"><script src="assets/gsap.min.js"></script>
<style>body{{margin:0;background:#f6f3e9}}#main{{position:relative;overflow:hidden;width:1920px;height:1080px}}video{{position:absolute;inset:0;width:1920px;height:1080px;transform-origin:center}}#opening,#system,#closing{{z-index:1}}#subtitles{{z-index:2}}</style></head>
<body><div id="main" data-composition-id="main" data-start="0" data-duration="{duration:.3f}" data-width="1920" data-height="1080" data-fps="30">
{''.join(videos)}
{''.join(hosts)}
<audio id="mix" {timing(0,duration,3)} src="assets/mix.wav" data-volume="1"></audio>
</div><script>
window.__timelines=window.__timelines||{{}}
const tl=gsap.timeline({{paused:true}})
{chr(10).join(moves)}
window.__timelines.main=tl
</script></body></html>''')
