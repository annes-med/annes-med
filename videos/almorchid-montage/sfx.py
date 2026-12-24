import numpy as np,re,wave
sr=48000;n=int(131.95*sr);o=np.zeros(n);rng=np.random.default_rng(3)
def bp(x,lo,hi):
    f=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/sr);f*=1/(1+(lo/np.maximum(q,1))**4)/(1+(q/hi)**4);return np.fft.irfft(f,len(x))
def add(t,x,g):
    i=int(t*sr);x=x/np.abs(x).max()*g;m=min(len(x),n-i);o[i:i+m]+=x[:m]
s=open('page.html').read()
tr=eval(re.search(r'const TR=(\[.*?\]);',s,re.S).group(1))
for a,b,t,d,k in tr:
    L=int(d*sr);u=np.linspace(0,1,L);w=rng.standard_normal(L)
    if k=='f': # paper rustle: grainy, two swells
        g=np.interp(u,np.linspace(0,1,60),rng.random(60)**2);add(t,bp(w,900,7000)*(np.exp(-((u-.35)/.16)**2)+.8*np.exp(-((u-.72)/.07)**2))*(.35+g),.17)
    else: add(t,bp(w,250,2200)*np.sin(np.pi*u)**3,.13)
for t in [float(x) for x in re.findall(r'card\(([\d.]+),',s)]:
    L=int(.12*sr);u=np.arange(L)/sr;add(t,np.sin(2*np.pi*620*u)*np.exp(-u*45),.05)
w=wave.open('sfx.wav','wb');w.setparams((1,2,sr,0,'NONE',''));w.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes())
