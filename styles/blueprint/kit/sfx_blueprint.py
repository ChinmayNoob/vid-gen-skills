"""Draws blueprint's sounds in sfx/ (no licence needed, needs numpy). Dry, close, no reverb: a pen, a pencil, plates of board.
pen x3 = a part draws itself   mark x3 = the red pencil   tick x3 = a label or a dimension lands   slide = parts come apart   seat = they stop   page = a new sheet"""
import numpy as np, wave
R=48000; rng=np.random.default_rng(3); T=lambda s: np.arange(int(s*R))/R
def band(x,lo,hi): f=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(np.fft.rfft(x)/(1+(f/hi)**4)*(1-1/(1+(f/lo)**4)),len(x))
def noise(t,lo,hi): x=band(rng.uniform(-1,1,len(t)),lo,hi); return x/abs(x).max()
sin=lambda f,t: np.sin(2*np.pi*f*t); three=lambda n,f: [save(n+('' if not i else f'-{i+1}'),*f(m)) for i,m in enumerate((1,.88,1.12))]
def save(n,x,top): x=x.copy(); x[-480:]*=np.linspace(1,0,480); x=x/abs(x).max()*top; w=wave.open(f'sfx/{n}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
def pen(m):      # nine strokes, one for each edge of a box
    t=T(.9); p=t/.9*9; e=abs(np.sin(np.pi*p))**.6*np.where(p<1,1,.45+.1*np.sin(p*7)); return e*(noise(t,1800*m,6000*m)+.12*noise(t,200,500)),.5
def mark(m): t=T(.32); return noise(t,900*m,3200*m)*(.55+.45*np.sin(2*np.pi*55*m*t))*np.minimum(1,t/.006)*np.exp(-t*7),.5
def tick(m): t=T(.06); return noise(t,3000,8000)*np.exp(-t*600)+.8*sin(1900*m,t)*np.exp(-t*200)+.5*sin(420*m,t)*np.exp(-t*90),.5
three('pen',pen); three('mark',mark); three('tick',tick)
t=T(.9); p=t/.9; save('slide',np.sin(np.pi*p)**2*((1-p)*noise(t,200,900)+p*noise(t,400,1600)),.4)
t=T(.3); save('seat',sin(140,t)*np.exp(-t*40)+.5*sin(82,t)*np.exp(-t*22)+.7*noise(t,1200,5000)*np.exp(-t*300),.8)
t=T(.45); save('page',noise(t,700,5000)*np.minimum(1,t/.03)*np.exp(-t*8)*(.6+.4*np.sin(2*np.pi*23*t)),.5)
