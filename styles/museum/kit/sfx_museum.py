"""Draws museum's sounds in sfx/ (no licence needed, needs numpy). A felt piano in D, two soft steps, and the air of a large room; no samples.
note x3 = an object appears (D, A, F#)   low = under the two that matter   step = the walk   pin = the red dot   tone = a 16 s loop of room tone"""
import numpy as np, wave
R=48000; rng=np.random.default_rng(9); T=lambda s: np.arange(int(s*R))/R; sin=lambda f,t: np.sin(2*np.pi*f*t)
def band(x,lo,hi): f=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(np.fft.rfft(x)/(1+(f/hi)**4)*(1-1/(1+(f/lo)**4)),len(x))
def noise(t,lo,hi): x=band(rng.uniform(-1,1,len(t)),lo,hi); return x/abs(x).max()
def room(x,sec,wet): t=T(sec); h=band(rng.normal(0,1,len(t))*np.exp(-t*6.9/sec),200,3000); h/=np.sqrt((h**2).sum()); n=len(x)+len(h); return np.r_[x,np.zeros(len(h))]+wet*np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(h,n),n)
def save(n,x,top,out=.3):
    e=int(out*R)
    if e: x=x.copy(); x[-e:]*=np.linspace(1,0,e)**2
    x=x/abs(x).max()*top; w=wave.open(f'sfx/{n}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
def key(f,sec): t=T(sec); a=.5-.5*np.cos(np.pi*np.minimum(1,t/.008)); return a*sum(n**-1.6*sin(n*f*np.sqrt(1+.0004*n*n),t)*np.exp(-t*(1.2+.5*n)) for n in range(1,9))+.1*noise(t,400,2500)*np.exp(-t*90)
for i,f in enumerate((293.66,440,369.99)): save('note'+('' if not i else f'-{i+1}'),room(key(f,2.6),1.8,.25),.6)
save('low',room(key(73.42,3.6)+.8*key(146.83,3.6),1.8,.2),.7,.6)
x=np.zeros(int(.9*R))
for at,a in ((0,1),(.45,.6)): t=T(.3); k=int(at*R); x[k:k+len(t)]+=a*(noise(t,80,600)*np.exp(-t*35)+.15*noise(t,1500,4000)*np.exp(-t*120))
save('step',room(x,.9,.2),.5)
t=T(.08); save('pin',sin(1200,t)*np.exp(-t*110)+.4*noise(t,2000,6000)*np.exp(-t*500),.4,.01)
n=16*R; t=np.arange(n)/R; f=np.fft.rfftfreq(n,1/R)      # noise made in whole turns of 16 s, so the loop has no seam
def loop(lo,hi): x=np.fft.irfft(np.exp(2j*np.pi*rng.random(len(f)))/(1+(f/hi)**4)*(1-1/(1+(f/lo)**4)),n); return x/abs(x).max()
save('tone',loop(60,400)*(.6+.4*sin(2/16,t))+.03*loop(2000,6000)+.02*sin(120,t),.5,0)
