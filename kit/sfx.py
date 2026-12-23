"""Draws the starter sounds in sfx/ (no licence needed). Drop any other .wav or .mp3 beside them and use it by file name.
whoosh = something moves, riser = something is coming (ends at its loudest), impact = this matters, click = a small thing lands, pad = a bed of tone."""
import math, random, struct, wave
R=48000; random.seed(4)
def save(n,s):
    k=.7/max(map(abs,s)); w=wave.open(f'sfx/{n}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
    w.writeframes(b''.join(struct.pack('<h',int(32767*k*x)) for x in s)); w.close()
def noise(sec,cut,amp):
    """noise through a two-pole low-pass whose cutoff (Hz) and level follow p = 0..1"""
    a=b=h=0; o=[]; n=int(sec*R)
    for i in range(n):
        p=i/n; k=1-math.exp(-2*math.pi*cut(p)/R); a+=k*(random.uniform(-1,1)-a); b+=k*(a-b); h+=.01*(b-h); o.append((b-h)*amp(p))
    return o
bell=lambda p,c: (math.sin(math.pi*min(1,p/c)/2)**3 if p<c else math.cos(math.pi*(p-c)/(1-c)/2)**2)
save('whoosh',noise(.55,lambda p:400+2600*bell(p,.5),lambda p:bell(p,.5)))
n=noise(1.8,lambda p:250+3500*p*p,lambda p:p**2.2); ph=0; o=[]
for i,x in enumerate(n): p=i/len(n); ph+=2*math.pi*(110+110*p)/R; o.append((x*3+.25*p*p*math.sin(ph))*min(1,(1-p)*60))
save('riser',o)
ph=0; o=[]; n=noise(1.1,lambda p:1800*(1-p)+80,lambda p:math.exp(-p*38))
for i,x in enumerate(n): t=i/R; ph+=2*math.pi*(46+60*math.exp(-t*22))/R; o.append(min(1,t*400)*math.sin(ph)*math.exp(-t*4.5)+x*2)
save('impact',o)
save('click',[(math.sin(2*math.pi*2100*i/R)*.5+random.uniform(-1,1)*.5)*math.exp(-i/R*260)*min(1,i/20) for i in range(int(.04*R))])
save('pad',[sum(math.sin(2*math.pi*f*(1+d)*i/R) for f in (110,164.8,220,277.2) for d in (-.0015,.0015))*(.8+.2*math.sin(2*math.pi*i/R/8)) for i in range(16*R)])
