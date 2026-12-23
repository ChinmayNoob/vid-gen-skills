"""Draws arcade's sounds in sfx/ (no licence needed, needs numpy). Square, triangle and noise only, in 16 loudness steps, tuned to C; own melodies, no samples.
blip x3 = a label arrives   jump, land = the robot   gem = a platform is won   cut = steps go out   count = a meter fills (its last note is on the cue)
levelup = the banner (its last chord is on the cue)   tune = an 8 s loop at 120 bpm to put under the voice"""
import numpy as np, wave
R=48000; rng=np.random.default_rng(5); T=lambda s: np.arange(int(s*R))/R
def low(x,hi): f=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(np.fft.rfft(x)/(1+(f/hi)**4),len(x))
def save(n,x,top,loop=False):
    x=low(np.round(x/abs(x).max()*8)/8,9000)
    if not loop: x[-240:]*=np.linspace(1,0,240)
    x=x/abs(x).max()*top; w=wave.open(f'sfx/{n}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
def put(x,at,y): k=int(at*R); y=y[:len(x)-k]; x[k:k+len(y)]+=y
sq=lambda f,t,d=.25: np.where((np.cumsum(np.broadcast_to(f,t.shape))/R)%1<d,1.,-1.)
tri=lambda f,t: 4*abs((np.cumsum(np.broadcast_to(f,t.shape))/R)%1-.5)-1
N=lambda n: 440*2**(('C C# D D# E F F# G G# A A# B'.split().index(n[:-1])-9)/12+int(n[-1])-4)
for i,m in enumerate((1,.89,1.12)): t=T(.09); save('blip'+('' if not i else f'-{i+1}'),sq(988*m,t)*np.exp(-t*40),.35)
t=T(.18); save('jump',sq(260+520*t/.18,t,.125)*np.exp(-t*6),.4)
t=T(.1); save('land',low(rng.uniform(-1,1,len(t)),1200)*4*np.exp(-t*45)+.8*sq(110,t,.5)*np.exp(-t*45),.6)
x=np.zeros(int(.34*R)); t=T(.03); put(x,0,.8*sq(N('G5'),t)); put(x,.03,.8*sq(N('C6'),t)); t=T(.28); put(x,.06,sq(N('E6'),t)*np.exp(-t*13)); save('gem',x,.4)
x=np.zeros(int(.34*R))
for i,f in enumerate((660,587,494,440)): t=T(.06); put(x,i/15,sq(f,t)*(1 if i==0 else .6)*np.exp(-t*12))
save('cut',x,.45)
x=np.zeros(int(.75*R))
for i in range(9): t=T(.05); put(x,i/15,.45*sq(659*2**(i/12),t)*np.exp(-t*15))
t=T(.2); put(x,9/15-.04,sq(659*2**(20/12),t)*np.exp(-t*14)); save('count',x,.4)
x=np.zeros(int(1.3*R))
for i,n in enumerate('C5 E5 G5 C6 E6'.split()): t=T(.08); put(x,i*.08,.32*(sq(N(n),t)+tri(N(n)/2,t))*np.exp(-t*8))
t=T(.85); v=1+.004*np.sin(2*np.pi*6*t); put(x,.4,sum(sq(N(n)*v,t)*a for n,a in (('C6',.6),('E6',.5),('G6',.4)))*np.exp(-t*3)+.8*tri(N('C4'),t)*np.exp(-t*3)); save('levelup',x,.6)
L=8*R; x=np.zeros(2*L); near=lambda f: round(f*8)/8
for b in range(4):
    for e in range(8): t=T(.23); put(x,b*2+e*.25,.8*tri(near(N(('C2','G2','A2','F2')[b])*(2 if e%4==2 else 1)),t)*np.exp(-t*3))
    for e in range(8): t=T(.03); put(x,b*2+e*.25+.125,.08*rng.uniform(-1,1,len(t))*np.exp(-t*120))
for s,n in ((0,'C5'),(.75,'D5'),(1,'E5'),(1.75,'G5'),(2.5,'D5'),(3,'G5'),(4,'A5'),(4.75,'G5'),(5,'E5'),(5.75,'D5'),(6.5,'C5'),(7,'A4')): t=T(.42); put(x,s,.28*sq(near(N(n)),t,.125)*np.exp(-t*5))
save('tune',x[:L]+x[L:],.6,True)
