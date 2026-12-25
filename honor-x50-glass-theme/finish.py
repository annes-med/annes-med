# 16-bit render -> 8-bit with dither, so the smooth gradients do not band
import cv2,numpy as np
r=np.random.default_rng(3)
for n in('lock','home'):
    i=np.dstack([cv2.imread(f'out/{n}.png.{k}.png',-1)[:,:,2-k] for k in(2,1,0)]).astype(float)/257
    i+=(r.random(i.shape[:2]+(1,))+r.random(i.shape[:2]+(1,))-1)*1.2
    cv2.imwrite(f'out/{n}.png',np.clip(np.round(i),0,255).astype('uint8'))
