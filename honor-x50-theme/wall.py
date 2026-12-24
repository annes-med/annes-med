import numpy as np
from PIL import Image
W,H=1220,2652
X,Y=np.meshgrid(np.arange(W)/W,np.arange(H)/H)
h=lambda s:np.array([int(s[i:i+2],16) for i in(0,2,4)],float)
def grad(t,stops):
    t=np.clip(t,0,1);p=[s[0] for s in stops];c=np.array([h(s[1]) for s in stops])
    return np.stack([np.interp(t,p,c[:,k]) for k in range(3)],-1)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# peak x, peak y, left slope, right slope, crest drift, wave
D=[(.70,.600,.10,.13,.10,2.),(.22,.640,.16,.12,-.10,3.),(.80,.700,.17,.20,-.30,4.),(.30,.800,.20,.17,.42,5.)]
def scene(sky,layers,disc,stars,glow,moon):
    img=grad(Y/.68,sky); rng=np.random.default_rng(7)
    dx,dy,r,col=disc; d=np.hypot(X-dx,(Y-dy)*H/W)
    img+=h(glow)*(np.exp(-(d/.42)**1.3)*.38)[...,None]
    if stars:
        for _ in range(330):
            x=rng.random()*W;y=rng.random()**1.4*H*.56;s=rng.choice([.8,1.1,1.7],p=[.6,.32,.08]);a=rng.uniform(.25,.95)
            x0,y0=int(x),int(y);sl=np.s_[max(0,y0-6):y0+7,max(0,x0-6):x0+7]
            g=np.exp(-((X[sl]*W-x)**2+(Y[sl]*H-y)**2)/(2*s*s))*a
            img[sl]+=(h('fff1d8')-img[sl])*g[...,None]
    m=1-ss(r-.0015,r+.0015,d)
    if moon: m*=ss(r*.93-.0015,r*.93+.0015,np.hypot(X-dx-.036,(Y-dy)*H/W+.022))
    img+=(h(col)-img)*m[...,None]
    for (px,py,sl,sr,dr,wv),(lit,lit2,sh,sh2) in zip(D,layers):
        u=X-px
        ridge=py+np.where(u<0,sl*(1-np.exp(-(u/.42)**2)),sr*(1-np.exp(-(u/.38)**2)))+.004*np.sin(X*wv*3+px*9)-.022*np.exp(-np.abs(u)/.09)+.022
        a=ss(-.0004,.0004,Y-ridge); dep=np.clip((Y-ridge)/.34,0,1)
        v=np.clip(Y-py,0,1)
        crest=px+dr*(1-np.exp(-v*5))+.055*np.sin(v*17)*np.minimum(v*9,1)
        side=ss(-.002,.002+.10*v,X-crest)
        L=grad(dep,[(0,lit),(1,lit2)]);S=grad(dep,[(0,sh),(1,sh2)])
        rip=np.sin((Y*H*.055/(1+2.2*dep))*1.0+6*np.sin(X*5+Y*9)+X*11)
        L*=(1+.016*rip*np.clip(dep*4,0,1))[...,None]
        c=L*(1-side[...,None])+S*side[...,None]
        img=img*(1-a[...,None])+c*a[...,None]
    img+=rng.normal(0,1.5,(H,W,1))
    return Image.fromarray(np.clip(img,0,255).astype('uint8'))
lock=scene([(0,'1d2b4a'),(.35,'5a4a6b'),(.62,'c06a55'),(.85,'f0a562'),(1,'f8cf8c')],
 [('e59a62','cf7d55','a85a50','8f4b4b'),('dd8450','b9603f','8a4344','6b343d'),('cf6d3c','9c4630','652f38','48232f'),('b9552f','6f2c25','3f1c29','1d0f1a')],
 (.38,.545,.115,'ffe9bd'),0,'ff9a50',0)
home=scene([(0,'04070f'),(.5,'0b1730'),(.85,'1b3352'),(1,'2c4b69')],
 [('41617c','2c4760','1c3249','15273b'),('34536e','213a52','13263a','0e1c2d'),('27445e','152a3f','0b1828','070f1b'),('1b334a','0a1623','060d17','020408')],
 (.74,.17,.062,'f6e3bd'),1,'2a4a70',1)
lock.save('out/lock.png');home.save('out/home.png')
