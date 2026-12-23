"""Draws ember's sounds in sfx/ (no licence needed, needs numpy). Everything is tuned to D, so hits, swells and the drone agree.
Each hit has three layers: a click (heard on a phone), a knock near 150-200 Hz (felt on a laptop), a sub drop to about 40 Hz (felt on speakers).
tick, tick-2, tick-3 = a small part lands   latch = it locks   thud = a word lands   slam = the one that matters
servo = a machine moves   spool = something fills (loudest at its end)   keys = typing   dive = through a cut   swell = a slam is coming   drone = the bed"""
import numpy as np, wave
R=48000; rng=np.random.default_rng(4)
T=lambda s: np.arange(int(s*R))/R
def band(x,lo,hi):
    """smooth band-pass, done in the frequency domain (so noise that goes in periodic stays periodic)"""
    f=np.fft.rfftfreq(len(x),1/R); g=1/(1+(f/hi)**4)*(1-1/(1+(f/max(lo,1e-3))**4)); return np.fft.irfft(np.fft.rfft(x)*g,len(x))
noise=lambda n: rng.uniform(-1,1,n)
sweep=lambda f: np.sin(2*np.pi*np.cumsum(f)/R)
def save(n,x,top=.8):
    x=x/abs(x).max()*top; w=wave.open(f'sfx/{n}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
def out(x,ms=8): n=int(ms*R/1000); x[-n:]*=np.linspace(1,0,n); return x
def click(t,lo=2500,hi=9000,k=700): return band(noise(len(t)),lo,hi)*np.exp(-t*k)
def room(x,sec,lo,hi,wet):
    t=T(sec); h=band(noise(len(t)),lo,hi)*np.exp(-t*5/sec); h/=np.sqrt((h**2).sum()); n=len(x)+len(h)
    return np.pad(x,(0,len(h)))+wet*np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(h,n),n)

for i,p in enumerate((1.0,.84,1.13)):
    t=T(.12); save('tick'+('' if i==0 else f'-{i+1}'),out(click(t,4000,10000,420)*1.6+.35*np.sin(2*np.pi*2937*p*t)*np.exp(-t*260)+.5*np.sin(2*np.pi*220*p*t)*np.exp(-t*110)),.6)
t=T(.3); x=.45*click(t,1800,7000,500); k=int(.055*R); u=t[:-k]
x[k:]+=click(u,1200,6000,260)*1.3+.7*np.sin(2*np.pi*165*u)*np.exp(-u*48)+.16*np.sin(2*np.pi*1468*u)*np.exp(-u*40)+.1*np.sin(2*np.pi*2203*u)*np.exp(-u*55); save('latch',out(x),.7)
for i,p in enumerate((1.0,.94)):
    t=T(.7); x=1.25*sweep(p*(39+85*np.exp(-t*26)))*np.exp(-t*7.5)+.55*np.sin(2*np.pi*185*p*t)*np.exp(-t*42)+.7*click(t,1500,7000,380)
    save('thud'+('' if i==0 else f'-{i+1}'),out(np.tanh(2.1*x),40))
t=T(1.5); x=1.5*sweep(36.7+100*np.exp(-t*20))*np.exp(-t*3.1)+.7*np.sin(2*np.pi*147*t)*np.exp(-t*20)+1.6*click(t,900,8000,130)+1.1*band(noise(len(t)),60,700)*np.exp(-t*9)
for f,d,a in ((294,7,.16),(467,9,.13),(711,11,.11),(1093,13,.09),(1571,16,.07),(2310,20,.05)): x+=a*np.sin(2*np.pi*f*t+f)*np.exp(-t*d)
x=np.tanh(1.7*x); save('slam',out(room(x,1.6,90,2600,.16)[:int(2.4*R)],300),.92)
t=T(.6); p=t/.6; f=88+70*np.sin(np.pi*np.minimum(1,p*1.2)); saw=2*((np.cumsum(f)/R)%1)-1
save('servo',(band(saw,120,1100)+.5*band(noise(len(t)),900,3500)*(.5+.5*np.sign(np.sin(2*np.pi*46*t))))*np.sin(np.pi*np.clip(p,0,1))**.7,.55)
t=T(.95); x=np.zeros(len(t)); at=.8*np.linspace(0,1,17)**.72
for i,a in enumerate(at[:-1]):
    k=int(a*R); u=t[:len(t)-k]; q=i/16; x[k:]+=(.18+.45*q**1.6)*(click(u,3000,9000,600)*1.3+.5*np.sin(2*np.pi*(1468*2**q)*u)*np.exp(-u*170))
q=np.clip(t/.8,0,1); x+=.28*q**2*sweep(147*2**q)*(t<.8); k=int(.8*R); u=t[:len(t)-k]; x[k:]+=1.5*click(u,1200,7000,300)+.9*np.sin(2*np.pi*165*u)*np.exp(-u*45); save('spool',out(x),.7)
t=T(.7); x=np.zeros(len(t))
for i,a in enumerate(np.cumsum(np.r_[0,rng.uniform(.035,.07,11)])):
    k=int(a*R); u=t[:len(t)-k]; g=1 if i==0 else rng.uniform(.4,.8); x[k:]+=g*(click(u,2000,8000,420)+.4*np.sin(2*np.pi*rng.uniform(180,260)*u)*np.exp(-u*90))
save('keys',out(x),.5)
t=T(.95); b=np.where(t<.34,np.sin(np.pi/2*np.clip(t/.34,0,1))**3,np.exp(-(t-.34)*6.5)); n=noise(len(t)); lo,mi,hi=band(n,120,600),band(n,500,2200),band(n,2000,6000); q=b**1.5
save('dive',out((lo*2.2+mi*1.5*q+hi*.8*q*q)*b+.55*sweep(38+95*b)*b,60),.7)
t=T(2.0); p=t/2; x=sum(a*band(2*((f*(1+d)*t)%1)-1,40,500+1500*.6) for f,a in ((73.42,1),(110,.7),(146.8,.6),(220,.3)) for d in (-.004,.005))*p**2.6*.5+band(noise(len(t)),400,5000)*p**4*1.3
save('swell',out(x,14),.7)
S=16; t=T(S); q=lambda f: round(f*S)/S      # every part repeats exactly after S seconds, so the loop has no seam
lfo=lambda n,ph=0: .5+.5*np.sin(2*np.pi*n*t/S+ph)
x=sum(a*np.sin(2*np.pi*q(f)*t+f)*(.55+.45*lfo(n,f)) for f,a,n in ((36.7,.7,3),(73.4,.9,2),(73.7,.7,5),(110,.45,3),(110.3,.35,4),(146.8,.22,5),(220.2,.1,7),(293.7,.05,6)))
x=np.tanh(.8*x)+.35*band(noise(len(t)),70,420)*(.4+.6*lfo(2,1))+.05*band(noise(len(t)),1500,5000)*lfo(3,2)
save('drone',x,.6)
