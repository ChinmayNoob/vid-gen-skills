"""Draws terminal's sounds in sfx/ (no licence needed, needs numpy). Run it in the work folder or in styles/terminal/kit. A small dry desk: no room, no sub.
key1..key24 = that many letters typed, at the times in scenes/terminal.js   enter = the last key   tick, tick-2, tick-3 = a row prints
stream = many rows, loudest on the last (0.8 s)   pass = two soft notes   fail = one dull one   lock = the camera arrives   feed = the sheet moves up"""
import numpy as np, re, wave
R=48000; rng=np.random.default_rng(7)
T=lambda s: np.arange(int(s*R))/R
def band(x,lo,hi): f=np.fft.rfftfreq(len(x),1/R); g=1/(1+(f/hi)**4)*(1-1/(1+(f/max(lo,1e-3))**4)); return np.fft.irfft(np.fft.rfft(x)*g,len(x))
def noise(t,lo,hi,k): x=band(rng.uniform(-1,1,len(t)),lo,hi); return x/abs(x).max()*np.exp(-t*k)
sin=lambda f,t: np.sin(2*np.pi*f*t)
def save(n,x,top,rate=R):
    x=x[::R//rate]; e=int(.006*rate); x[-e:]*=np.linspace(1,0,e); x=x/abs(x).max()*top
    w=wave.open(f'sfx/{n}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
def put(x,at,y): k=int(at*R); y=y[:len(x)-k]; x[k:k+len(y)]+=y

def key(first):
    t=T(.12); x=noise(t,1800,5200,520)+.8*sin(rng.uniform(310,390),t)*np.exp(-t*160); put(x,.055,.18*noise(T(.05),2400,6000,600)); return x/abs(x).max()*(1 if first else rng.uniform(.5,.62))
GAPS=[int(q) for q in re.search(r'GAPS = \[([\d,]+)\]',open('scenes/terminal.js',encoding='utf-8').read())[1].split(',')]; K=np.cumsum(GAPS)/1000
ALL=[key(i==0) for i in range(len(K))]
for n in range(1,len(K)+1):       # the first key is the loudest: build.py puts the start of a sound's loudest moment on the cue
    x=np.zeros(int((K[n-1]+.13)*R))
    for i in range(n): put(x,K[i],ALL[i])
    assert abs(x).argmax()<.01*R, n
    save(f'key{n}',band(x,60,9000),.6,24000)
t=T(.22); x=noise(t,900,3200,300)+.9*sin(196,t)*np.exp(-t*60); put(x,.08,.25*noise(T(.05),2400,6000,600)); save('enter',x,.7)
def tick(p,a=1): t=T(.06); return a*(noise(t,3000,8000,600)+.22*sin(1760*p,t)*np.exp(-t*170))
for n,p in (('tick',1),('tick-2',.88),('tick-3',1.12)): save(n,tick(p),.5)
x=np.zeros(int(.95*R))
for i in range(8): put(x,i*.1,tick(rng.uniform(.9,1.1),.25+.35*i/8))
t=T(.14); put(x,.8,tick(1)+.7*sin(220,t[:int(.06*R)])*np.exp(-t[:int(.06*R)]*60)); save('stream',x,.55)
def note(f,s,a): t=T(s); return a*(sin(f,t)+.2*sin(2*f,t))*np.minimum(1,t/.006)*np.exp(-t*(4.2/s))**.8*np.minimum(1,(s-t)/.02)
x=np.zeros(int(.4*R)); put(x,0,note(659.26,.16,1)); put(x,.09,note(880,.3,.82)); save('pass',x,.6)
t=T(.24); f=220-24*np.minimum(1,t/.22); x=np.tanh(1.6*np.sin(2*np.pi*np.cumsum(f)/R))*np.minimum(1,t/.004)*np.exp(-t*7)*np.minimum(1,(.24-t)/.03); save('fail',band(x,60,1200),.55)
t=T(.3); x=sin(110,t)*np.exp(-t*26)+.5*noise(t,1500,5000,380)+.1*sin(1760,t)*np.exp(-t*14); save('lock',x,.65)
t=T(.42); b=np.clip(1-t/.36,0,1)**1.6; x=.5*band(rng.uniform(-1,1,len(t)),500,2500)*b; x=x/abs(x).max()*.4; put(x,0,tick(.8)); put(x,.34,tick(1.1,.35)); save('feed',x,.6)
