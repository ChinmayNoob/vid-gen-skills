"""script.json + style.json + vo/ + capture/  ->  scenes/timeline.js + out/audio.wav (+ out/sfx.wav, the effects alone)
   python3 build.py          a line without a voice yet gets an estimated length and silence, so a draft can be watched first

script.json: {"music": {...}, "lines": [...]}. Each line: {id, beat, say, cap, v} plus, when wanted:
  "hold": 1.5      on a line with no `say`: how long the picture plays without a voice
  "pause": 0.6     silence kept after this line
  "cut": "fade"    how this line's picture arrives (cut | fade | flash | through | slide-left | slide-right | slide-up), instead of the style's
  "sfx": [["click", 0.4], ["impact", "approved", -6]]    [name in sfx/ or a file path, at, dB]
v is one of
  {"type":"card","card":"name"}
  {"type":"clip","clip":"c1","from":"open","to":"filtered+0.3","cam":[[0,[0,0,1600,900]],[0.5,[x,y,w,h]]],"spot":{"r":[x,y,w,h],"from":0.3,"to":0.9}}
  {"type":"still","src":"../capture/name.png","cam":[...]}
`at` (sfx, cam, spot, data-a in scene.html) is a fraction of the line 0..1, or a spoken word: "approved", or "invoice#2" for its second use.
from/to of a clip take seconds or a mark name from the recording, with an optional +/- offset. cam rects are 16:9 in CSS px.
In scene.html, data-sfx="thud" (or "thud:-12", or two names) on a cued element plays that sound at the element's own cue, and
data-sfx-end when its motion ends (data-dur, else 0.9 s for a .bar, 0.8 s for the rest), so picture and sound share one cue.
A sound with siblings name-2.wav, name-3.wav takes turns with them.
music: {"file": "music.mp3", "from": 12.5, "db": -20, "drop": ["b07"]}    `drop`: lines that play with no music under them."""
import array, json, os, re, subprocess, sys
from html.parser import HTMLParser
def run(*a): return subprocess.check_output(a)
def dur(p): return float(run('ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p))
S=json.load(open('script.json')); S=S if isinstance(S,dict) else {'lines':S}; L=S['lines']; ST=json.load(open('style.json'))
G=ST['gaps']; SND=ST.get('sound') or {}; words=json.load(open('vo/words.json')) if os.path.exists('vo/words.json') else {}
if len({x['id'] for x in L})!=len(L): sys.exit('two lines share an id')
clips={}; marks={}
def load(c):
    if c in clips: return
    d=json.load(open(f'capture/{c}/index.json')); t0=d['frames'][0]['t']
    clips[c]=[[round(f['t']-t0,3),f['f']] for f in d['frames']]
    marks[c]={m['m']:m['t']-t0 for m in d['marks']}; marks[c]['start']=0; marks[c]['last']=clips[c][-1][0]
def when(c,x):
    if isinstance(x,(int,float)): return x
    m=re.fullmatch(r'(\w+)\s*([+-]\s*[\d.]+)?',x)
    if not m or m.group(1) not in marks[c]: sys.exit(f"clip {c} has no mark '{x}'; it has {list(marks[c])}")
    return round(marks[c][m.group(1)]+float((m.group(2) or '0').replace(' ','')),3)
NUM={w:str(i) for i,w in enumerate('zero one two three four five six seven eight nine ten eleven twelve'.split())}   # the transcriber writes small numbers as digits
def clean(w): w=re.sub(r'[^a-z0-9]','',w.lower()); return NUM.get(w,w)
draft=[]; t=0.4; prev=None; lines=[]
for x in L:
    w=f"vo/wav/{x['id']}.wav"
    if not x.get('say'): d=x['hold']; w=None
    elif os.path.exists(w): d=dur(w)
    else: n=x['say'].split(); d=len(n)/(3.0*ST['voice']['tempo']); w=None; draft.append(x['id']); words[x['id']]=[[q,i*d/len(n),(i+1)*d/len(n)] for i,q in enumerate(n)]
    if prev is not None: t+=G['chapter'] if x.get('beat')!=prev.get('beat') else G['line']; t+=prev.get('pause',0)
    v=dict(x['v'])
    if v['type']=='clip': load(v['clip']); v['from']=when(v['clip'],v['from']); v['to']=when(v['clip'],v['to'])
    lines.append({'id':x['id'],'beat':x.get('beat',''),'cap':x.get('cap',x.get('say','')),'start':round(t,3),'end':round(t+d,3),'v':v,'wav':w,'new':prev is not None and x.get('beat')!=prev.get('beat')})
    t+=d; prev=x
total=round(t+ST.get('tail',1.2),3)
shows=lambda v: v.get('card') or v.get('clip') or v.get('src')
for i,l in enumerate(lines): l['vs']=0 if i==0 else round(l['start']-min(.12,l['start']-lines[i-1]['end']),3)
for i,l in enumerate(lines):
    l['ve']=lines[i+1]['vs'] if i+1<len(lines) else total
    same=i>0 and shows(lines[i-1]['v'])==shows(l['v'])
    l['cut']=L[i].get('cut') or ('cut' if i==0 or same else ST['cut']['chapter' if l['new'] else 'picture'])
def at(i,a):
    """-> fraction of the line's picture time"""
    l=lines[i]
    if not isinstance(a,str): return a
    w,_,n=a.partition('#'); hits=[q for q in words.get(l['id'],[]) if clean(q[0])==clean(w)]
    if len(hits)<int(n or 1): sys.exit(f"line {l['id']}: cue '{a}' was not heard. Heard: {' '.join(q[0] for q in words.get(l['id'],[]))}")
    return round((l['start']+hits[int(n or 1)-1][1]-l['vs'])/(l['ve']-l['vs']),4)
for i,l in enumerate(lines):
    v=l['v']; l['words']=[[clean(q[0]),round(l['start']+q[1],3)] for q in words.get(l['id'],[])]
    if 'cam' in v: v['cam']=[{'at':at(i,k),'r':r} for k,r in v['cam']]
    if 'spot' in v: v['spot']={**v['spot'],'from':at(i,v['spot'].get('from',0)),'to':at(i,v['spot'].get('to',1))}
open('scenes/timeline.js','w').write('window.TL='+json.dumps({'duration':total,'style':ST,'lines':[{k:q for k,q in l.items() if k!='wav'} for l in lines],'clips':clips})+';')

# ---- sound: voice, then effects whose loudest moment lands on the cue, then music that ducks under the voice
def peak(p):
    s=array.array('h',run('ffmpeg','-v','error','-i',p,'-ac','1','-ar','8000','-f','s16le','-')); w=80
    return max(range(0,max(1,len(s)-w),w),key=lambda i:sum(abs(q) for q in s[i:i+w]))/8000
def attack(p):
    """seconds from the start of the file to where its loudest moment begins: a hit is felt when it starts, not when it peaks"""
    s=array.array('h',run('ffmpeg','-v','error','-i',p,'-ac','1','-ar','8000','-f','s16le','-')); w=16
    e=[max(map(abs,s[i:i+w]),default=0) for i in range(0,len(s),w)]; k=int(peak(p)*8000/w); top=max(e); j=min(range(max(0,k-3),min(len(e),k+8)),key=lambda i:-e[i]); lo=max(0,j-40)
    while j>lo and max(e[max(0,j-3):j],default=0)>.3*top: j-=1
    return j*w/8000
fx=[]; turn={}
def add(name,when_,db,sync=peak):
    p=name if os.path.exists(name) else f'sfx/{name}.wav'
    if not os.path.exists(p): sys.exit(f"no sound '{name}' in sfx/")
    alt=[p]+[q for n in (2,3) if os.path.exists(q:=p[:-4]+f'-{n}.wav')]; turn[p]=turn.get(p,-1)+1
    fx.append((alt[turn[p]%len(alt)],when_,db,sync))
class Cues(HTMLParser):
    """the data-sfx elements of scene.html, each with the card and the line it belongs to (same rule as engine.js)"""
    VOID=set('area base br col embed hr img input link meta source track wbr'.split())
    def __init__(s): super().__init__(); s.up=[]; s.found=[]
    def handle_startendtag(s,tag,at): s.see(dict(at))
    def handle_starttag(s,tag,at):
        c=s.see(dict(at))
        if tag not in s.VOID: s.up.append((tag,*c))
    def handle_endtag(s,tag):
        while any(u[0]==tag for u in s.up) and s.up.pop()[0]!=tag: pass
    def see(s,a):
        card,line=s.up[-1][1:] if s.up else (None,None)
        if (a.get('id') or '').startswith('card-'): card=a['id'][5:]
        line=a.get('data-l') or line
        if card and ('data-sfx' in a or 'data-sfx-end' in a): s.found.append((card,line,a))
        return card,line
page=Cues(); page.feed(open('scenes/scene.html',encoding='utf-8').read())
ids=[l['id'] for l in lines]
for card,line,a in page.found:
    own=[l['id'] for l in lines if l['v'].get('card')==card]
    if not own: continue   # a card no line uses
    if line and line not in ids: sys.exit(f'card {card}: data-l="{line}" is not a line')
    i=ids.index(line or own[0]); l=lines[i]; c=a.get('data-a') or '0'
    c=float(c) if re.fullmatch(r'[01]?(\.\d+)?',c) and float(c)<=1 else c
    t0=l['vs']+at(i,c)*(l['ve']-l['vs'])
    for key,late in (('data-sfx',0),('data-sfx-end',float(a.get('data-dur') or (.9 if a.get('data-w') else .8)))):
        for q in (a.get(key) or '').split(): name,_,db=q.partition(':'); add(name,t0+late,float(db or SND.get('hit_db',SND.get('db',-16))),attack)
for i,l in enumerate(lines):
    if i and l['new'] and SND.get('chapter'): add(SND['chapter'],l['vs'],SND.get('db',-16))
    elif i and l['cut']!='cut' and SND.get('picture'): add(SND['picture'],l['vs']+(.2 if l['cut']=='through' else 0),SND.get('db',-16))
    for c in L[i].get('sfx',[]): add(c[0],l['vs']+at(i,c[1])*(l['ve']-l['vs']),c[2] if len(c)>2 else SND.get('db',-16))
peaks={(p,f):f(p) for p,f in {(q[0],q[3]) for q in fx}}
os.makedirs('out',exist_ok=True); FMT='aresample=48000,aformat=channel_layouts=stereo'
def mix(items,out,post):
    """items: [(file, start, dB)]"""
    a=['ffmpeg','-v','error','-y','-f','lavfi','-t',str(total),'-i','anullsrc=r=48000:cl=stereo']; f=[]
    for i,(p,s,db) in enumerate(items):
        skip=max(0,-s); a+=['-i',p]; f.append(f"[{i+1}:a]atrim={skip:.3f},asetpts=PTS-STARTPTS,{FMT},volume={db}dB,adelay={int(max(0,s)*1000)}:all=1[a{i}]")
    f.append('[0:a]'+''.join(f'[a{i}]' for i in range(len(items)))+f'amix=inputs={len(items)+1}:normalize=0:duration=first{post}[o]')
    subprocess.check_call(a+['-filter_complex',';'.join(f),'-map','[o]','-t',str(total),out])
vo=[(l['wav'],l['start'],0) for l in lines if l['wav']]
mix(vo,'out/vo.wav',',loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000' if vo else '')
mix([(p,s-peaks[p,f],db) for p,s,db,f in fx],'out/sfx.wav','')
M=S.get('music'); inp=['-i','out/vo.wav','-i','out/sfx.wav']
if M:
    drops=[l for l in lines if l['id'] in M.get('drop',[])]
    if len(drops)!=len(M.get('drop',[])): sys.exit('music.drop names a line that does not exist')
    inp+=['-stream_loop','-1','-ss',str(M.get('from',0)),'-i',M['file']]
    env=''.join(f"*(1-clip(min((t-{l['vs']})/.25,({l['ve']}-t)/.6),0,1))" for l in drops)
    g=f"[0:a]asplit[v][k];[2:a]atrim=0:{total},{FMT},loudnorm=I=-16:TP=-2,aresample=48000,volume={M.get('db',SND.get('music_db',-20))+6}dB,volume='1{env}':eval=frame,afade=t=in:d=0.6,afade=t=out:st={total-1.5}:d=1.5[m];"\
      "[m][k]sidechaincompress=threshold=.02:ratio=4:attack=40:release=450[md];[v][1:a][md]amix=inputs=3:normalize=0,alimiter=limit=.84:level=0[o]"
else: g='[0:a][1:a]amix=inputs=2:normalize=0,alimiter=limit=.84:level=0[o]'
subprocess.check_call(['ffmpeg','-v','error','-y',*inp,'-filter_complex',g,'-map','[o]','-t',str(total),'-ar','48000','out/audio.wav'])

# ---- report
for l in lines:
    v=l['v']; note=''
    if v['type']=='clip': k=(v['to']-v['from'])/(l['ve']-l['vs']); note=f"{v['from']}-{v['to']}"+(f'  x{k:.1f}' if k>1.25 else '')+('  TOO FAST: split out the wait' if k>3 else '')
    print(f"{'#' if l['new'] else ' '} {l['id']:>4} {l['vs']:7.2f} {l['ve']-l['vs']:5.1f}s {l['cut']:<11} {v['type']} {shows(v)} {note}")
chap=[l for i,l in enumerate(lines) if i==0 or l['new']]
print('chapters: '+'  '.join(f"{int(l['vs']//60)}:{int(l['vs']%60):02d} {l['beat']}" for l in chap))
print(f"total {int(total//60)}:{int(total%60):02d}"+(f"   DRAFT: {len(draft)} lines have an estimated length and no voice" if draft else ''))
