import numpy as n
from scipy.ndimage import zoom,gaussian_filter
from PIL import Image
n.random.seed(331)
y,x=n.mgrid[-1:1:360j,-1:1:720j]
for i in range(3):
 z=x*0-5
 for j in range(70):
  a=n.random.uniform(-.74,.74); b=n.random.uniform(-.34,.34)+.14*n.cos(a*6); r=n.random.uniform(.08,.40)*(1-.45*abs(a));z=n.maximum(z,r-n.hypot(1.8*(x-a),y-b))
 z=gaussian_filter(z,5)
 for k in [7,16,30,65,120,260]:z+=zoom(n.random.randn(k,2*k),360/k)*.16/n.sqrt(k)
 a=n.clip(.66+z*4,0,1);v=gaussian_filter(z,3); c=n.clip(227+v*120+(n.gradient(v,axis=0)+n.gradient(v,axis=1))*3100,172,255);c=n.stack([c,c*.8+51,c*.5+127,a*255],2)
 Image.fromarray(c.astype('uint8')).save('public/cloud%d.webp'%i,quality=84)
