"""Draws shonen's sounds in sfx/ (no licence needed, needs numpy). Tuned to A; drums, wood and air, no samples.
don, don-2 = the strike   rise = the half second before it (ends on the cue)   ka, ka-2, ka-3 = type lands   clack = wooden clappers, the title
whip = the brush crosses   shing = a picture or the split arrives   roar = flames   bed = a plain 120 bpm drum loop for drafts; use a real track in the end"""
import numpy as np, wave
R=48000; rng=np.random.default_rng(11)
T=lambda s: np.arange(int(s*R))/R
def band(x,lo,hi): f=np.fft.rfftfreq(len(x),1/R); g=1/(1+(f/hi)**4)*(1-1/(1+(f/max(lo,1e-3))**4)); return np.fft.irfft(np.fft.rfft(x)*g,len(x))
def noise(t,lo,hi): x=band(rng.uniform(-1,1,len(t)),lo,hi); return x/abs(x).max()
sin=lambda f,t: np.sin(2*np.pi*f*t); sweep=lambda f: np.sin(2*np.pi*np.cumsum(f)/R)
def save(n,x,top,ms=10):
    e=int(ms*R/1000)
    if e: x=x.copy(); x[-e:]*=np.linspace(1,0,e)
    x=x/abs(x).max()*top; w=wave.open(f'sfx/{n}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
def put(x,at,y): k=int(at*R); y=y[:len(x)-k]; x[k:k+len(y)]+=y
def don(p=1,sec=1.2):
    t=T(sec); f=p*(55+95*np.exp(-t*22)); return np.tanh(1.8*(sweep(f)*np.exp(-t*5.5)+.35*sweep(f*1.59)*np.exp(-t*14)+.6*noise(t,800,4000)*np.exp(-t*60)+.25*noise(t,90,500)*np.exp(-t*8)))
save('don',don(),.92,60); save('don-2',don(.92),.92,60)
# rise: swells, holds its breath for 12 ms, and the click at the end is its loudest moment, which build.py puts on the cue
t=T(.5); p=t/.5; x=.75*noise(t,3000,9000)*p**3+.3*sweep(220+220*p)*p**2; x[-int(.012*R):]=0; c=T(.02); save('rise',np.r_[x,1.0*noise(c,2000,7000)*np.exp(-c*300)*1.3],.6)
for i,p in enumerate((1,.9,1.1)):
    t=T(.14); save('ka'+('' if not i else f'-{i+1}'),(sin(1180*p,t)*.6+sin(1730*p,t)*.4)*np.exp(-t*90)+.8*noise(t,4000,10000)*np.exp(-t*420)+.6*sin(210*p,t)*np.exp(-t*55),.6)
wood=lambda a: a*((sin(1050,t)+.5*sin(2400,t))*np.exp(-t*45)+.7*noise(t,2500,8000)*np.exp(-t*350))
t=T(.3); x=np.zeros(int(.5*R)); put(x,0,wood(.55)); put(x,.11,wood(1)); save('clack',x,.7)
t=T(.26); p=t/.26; x=sum(noise(t,c*.7,c*1.4)*np.exp(-((p-q)/.16)**2) for c,q in zip((600,1000,1700,2900,5000),(.15,.35,.55,.7,.8)))*np.where(p<.7,(p/.7)**1.5,((1-p)/.3)); save('whip',x,.6)
t=T(.8); save('shing',(sin(2637,t)+.7*sin(3520,t)+.5*sin(4186,t))*np.exp(-t*7)*.5+1.1*noise(t,3000,11000)*np.exp(-t*70),.45,40)
t=T(1.9); env=np.minimum(1,t/.3)*np.minimum(1,(1.9-t)/.9); save('roar',(noise(t,150,900)*(.7+.3*sin(14,t))+.35*noise(t,900,3500)*(.6+.4*sin(9,t))+.5*sin(55,t))*env,.6,40)
n=8*R; x=np.zeros(2*n); hat=lambda a: a*noise(T(.05),6000,11000)*np.exp(-T(.05)*110)
for b in range(16):
    put(x,b*.5,(.9 if b%4==0 else .55 if b%4==2 else .0)*don(1 if b%4==0 else 1.25,.6)); put(x,b*.5+.25,hat(.16)); put(x,b*.5,hat(.08))
    if b%8==7: put(x,b*.5+.25,.4*don(1.5,.4)); put(x,b*.5+.375,.45*don(1.5,.4))
save('bed',x[:n]+x[n:],.7,0)
