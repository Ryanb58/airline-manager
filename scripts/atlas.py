"""Build the game atlas. Run from a data directory as described in atlas.md."""
from pathlib import Path
import sys, pickle

import numpy as np
import shapefile
from PIL import Image
import cv2 as cv
cv.setNumThreads(1)
Image.MAX_IMAGE_PIXELS=None
OUT=Path(__file__).resolve().parent.parent/'public/atlas'

# Vector data are indexed and projected once into a 16x16 Web Mercator world.
def paths():
    cache=Path('vectors.pkl')
    if cache.exists():
        return pickle.loads(cache.read_bytes())
    data=[]
    for layer,file in [('land','land'),('lake','lakes'),('river','rivers_lake_centerlines'),('state','admin_1_states_provinces_lines'),('country','admin_0_boundary_lines_land'),('road','roads')]:
        for feature in shapefile.Reader('ne_10m_'+file).iterShapeRecords():
            category=layer
            r=feature.record
            if layer=='road':
                if 'Ferry' in r.type or r.scalerank>7: continue
                if r.type=='Major Highway' and r.scalerank<6: category='highway'
                elif r.scalerank>4: category='secondary'
            if layer=='river' and r.scalerank>7: continue
            if layer=='country' and 'Water' in r.TYPE: continue
            shape=feature.shape
            if len(shape.points)<2: continue
            coords=np.array(shape.points)
            coords[:,0]=8+coords[:,0]/22.5
            coords[:,1]=8-np.arcsinh(np.tan(np.deg2rad(coords[:,1].clip(-89,89))))*8/np.pi
            for p in np.split(coords.astype(np.float32),list(shape.parts[1:])):
                if len(p)<2: continue
                x,y=p.min(0); u,v=p.max(0)
                data.append((category,float(x),float(y),float(u),float(v),p))
    cache.write_bytes(pickle.dumps(data,protocol=5))
    return data


def vectorize(data,x,y,n,pad):
    # Supersample linework and coastlines, including a bleeding edge for filters.
    shape=(n+2*pad,)*2
    a={k:[] for k in ('land','lake','country','state','river','highway','road','secondary')}
    extent=pad/n
    for dx in ([0,-16] if x==0 else [0,16] if x==15 else [0]):
        for key,l,t,r,b,p in data:
            if t>y+1+extent or b<y-extent or l+dx>x+1+extent or r+dx<x-extent: continue
            v=(p-np.array([x-dx,y],np.float32))*n+pad
            a[key].append((v*2).astype(np.int32))
    result={}
    for k,seg in a.items():
        if not seg: continue
        buf=np.zeros((shape[0]*2,)*2,'uint8')
        if k in ('land','lake'):
            cv.fillPoly(buf,seg,255,lineType=cv.LINE_AA)
        else:
            cv.polylines(buf,seg,False,255,max(1,n//1024),cv.LINE_AA)
        result[k]=cv.resize(buf,shape,interpolation=cv.INTER_AREA).astype('f')/255
    return result


def clip(a): return np.clip(a,0,1)
def blur(a,s): return cv.GaussianBlur(a,(0,0),s)
def blend(im,c,alpha):
    for j,v in enumerate(c): im[j]+=(v-im[j])*alpha


def render(data,dem,earth,x,y,n,local=None):
    ratio=n/1024
    pad=round(196*ratio)
    layers=vectorize(data,x,y,n,pad)
    u=(np.arange(-pad,n+pad,dtype='f')+.5)/n
    mx,my=np.meshgrid((x+u)/16, .5-np.arctan(np.sinh(np.pi*(1-(y+u)/8)))/np.pi)
    z=cv.remap(dem,mx*21600-.5,my*10800-.5,cv.INTER_CUBIC,borderMode=cv.BORDER_WRAP)
    if local is not None:
        west=mx*86400-10800
        north=my*43200-7200
        inset=cv.remap(local,west-.5,north-.5,cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT)
        alpha=clip(np.minimum(np.minimum(west,10800-west),np.minimum(north,10800-north))/240)
        z+=(inset-z)*alpha
        del west,north,alpha,inset
    land=layers.get('land', np.zeros_like(z))
    ground=land*(1-layers.get('lake',0))
    sea=(land<.45).astype('uint8')
    rng=np.random.default_rng(x*16+y)
    texture=rng.standard_normal(z.shape,dtype=np.float32)
    color=[np.full_like(z,c) for c in (219,225,178)]
    if np.max(land)>0:
        # Green/red chroma tracks vegetation. Roads, lakes and rivers are
        # composited separately so their chroma cannot bias this palette.
        base=cv.remap(earth,mx*16200-.5,my*8100-.5,cv.INTER_CUBIC,borderMode=cv.BORDER_WRAP)
        r,g,b=cv.split(base.astype('f'))
        lush=g-r
        lush=blur(lush,.6*ratio)
        shade=clip((lush+.8)/13)
        blend(color,(144,193,149),shade)
        blend(color,(98,164,132),clip((lush-13)/24))
        blend(color,(245,220,171),clip((-lush+1)/8))
        blend(color,(235,194,152),clip((-lush-9)/13))
        # Icefields and high peaks.
        snow=clip((blur(r,ratio)-203)/27)*clip((15-(r-b))/12)
        snow=np.maximum(snow,clip((z-1350-1950*np.cos((my-.5)*np.pi)**2)/1100))
        blend(color,(243,244,233),snow)
        # Combine light on small ridges with wider shadow slopes at atlas scale.
        height=np.maximum(z,0)
        light=np.zeros_like(z)
        for size,strength in ((.38,.84),(1.5,.70),(5,.52)):
            level=blur(height,size*ratio)
            grad=cv.Sobel(level,cv.CV_32F,1,0)+cv.Sobel(level,cv.CV_32F,0,1)
            light+=strength*np.tanh(grad*(ratio*size**.43/(1700 if local is not None else 1450)))
        for j,c in enumerate(color):
            c+=np.minimum(light,0)*[44,35,24][j]+np.maximum(light,0)*[34,32,34][j]
            c+=texture*2.3
        # Channels, roads, and the occasional gold-edged highway.
        if 'river' in layers: blend(color,(80,163,192),clip(layers['river']*1.4))
        for k,weight in [('secondary',.46),('road',.74),('highway',1.08)]:
            if k not in layers: continue
            mask=layers[k]
            if k=='highway':
                edge=cv.dilate(mask,np.ones((5,5) if ratio>=2 else (3,3),'uint8'))
                blend(color,(200,151,79),edge*.53)
            blend(color,(255,253,231),clip(mask*weight*1.38))
        for k,f in [('state',.8),('country',1.1)]:
            if k not in layers: continue
            mask=layers[k]
            blend(color,(255,249,231),blur(mask,.93)*f*1.7)
            blend(color,(128,110,98),clip(mask*f))
        # A raised cream keyline on shore.
        edge=cv.dilate(sea,np.ones((3,3),'uint8')).astype('f')
        blend(color,(255,249,227),edge*.7)
    if np.min(ground)<1:
        # Washes of turquoise pigment following both the continental shelf
        # and the denser, more intricate contours inshore.
        dist=np.minimum(cv.distanceTransform(sea,cv.DIST_L2,5),200*ratio)/ratio
        # Soften bathymetric discontinuities (e.g. Mendocino fracture zone).
        shape=len(z)//8
        broad=cv.resize(z,(shape,shape),interpolation=cv.INTER_AREA)
        depth=clip(-cv.resize(blur(broad,3.5*ratio),z.shape,interpolation=cv.INTER_CUBIC)/5300)
        band=np.minimum(dist,145)*(.56+.62*depth)
        water=[np.full_like(z,c) for c in (135,205,229)]
        blend(water,(105,179,214),clip((depth-.52)*1.5))
        for limit,feather,c,mix in [
            (100,18,(141,211,229),.38), (55,4,(149,218,230),.55),
            (30,1.8,(153,224,233),.63), (16,1.2,(163,230,232),.65),
            (8,1,(189,239,230),.84), (3,.9,(225,248,231),.9)]:
            blend(water,c,clip((limit-band)/feather+.5)*mix)
        blend(water,(124,202,219),land)
        blend(water,(58,147,163),clip((1.45-dist)*ratio)*sea*.78)
        seafloor=blur(z,ratio)-blur(z,5*ratio)
        for c in water: c+=np.clip(seafloor/135,-3,3)*depth+texture*1.35
        blend(color,water,1-ground)
    return Image.fromarray(np.stack([c[pad:-pad,pad:-pad] for c in color],axis=2).clip(0,255).astype('uint8'))


def publish(img,name,quality):
    temp=OUT/(name+'.partial')
    img.save(temp,format='WEBP',quality=quality)
    temp.replace(OUT/(name+'.webp'))


def build(xy):
    x,y=xy
    file=Path(f'raw/{x}-{y}.png')
    if not file.exists():
        n=512 if y in (0,1,2,12,13,14,15) else 1024
        img=render(data,dem,earth,x,y,n)
        img.save(file,compress_level=1)
    img=Image.open(file)
    publish(img,f'{x}-{y}',84 if x in (2,3) and y in (5,6) else 72)
    return img.resize((256,256),Image.Resampling.LANCZOS).tobytes()


def western():
    # The home region has a second plate with more precise illumination.
    import rasterio
    west=np.zeros((10800,10800),dtype='f')
    for lat in (60,45,30):
        for lon in (135,120,105):
            i=(135-lon)*240
            j=(60-lat)*240
            with rasterio.open(f'ETOPO_2022_v1_15s_N{lat}W{lon}_surface.tif') as src:
                west[j:j+3600,i:i+3600]=src.read(1)
    for x,y in ((2,6),(2,5),(3,6),(3,5)):
        file=Path(f'raw/h{x}-{y}.png')
        if not file.exists():
            img=render(data,dem,earth,x,y,2048,west)
            img.save(file,compress_level=1)
        # Feather the outer four sides into the coarser global illumination.
        p=np.arange(2048)
        u=p if x==2 else p[::-1]
        v=p if y==5 else p[::-1]
        edge=clip(np.minimum(u[None,:],v[:,None])/180)
        feather=Image.fromarray((255*edge**2*(3-2*edge)).astype('uint8'))
        standard=Image.open(f'raw/{x}-{y}.png').resize((2048,2048),Image.Resampling.BILINEAR)
        img=Image.composite(Image.open(file),standard,feather)
        for j in range(2):
            for i in range(2):
                tile=img.crop((1024*i,1024*j,1024*i+1024,1024*j+1024))
                publish(tile,f'h{2*x+i}-{2*y+j}',83)
        print('Western plate',x,y,flush=True)


def main():
    from multiprocessing import get_context
    global data,dem,earth
    OUT.mkdir(exist_ok=True)
    Path('raw').mkdir(exist_ok=True)
    dem=np.memmap('etopo1_ice_c_f4.flt',dtype='<f4',mode='r',shape=(10800,21600))
    earth=np.array(Image.open('NE1_LR_LC.tif'))
    data=paths()
    if '--west' in sys.argv: return western()
    overview=Image.new('RGB',(4096,4096))
    jobs=[(x,y) for y in range(16) for x in range(16)]
    jobs.sort(key=lambda pt:(pt[0]-2.5)**2+(pt[1]-5.85)**2)
    with get_context('fork').Pool(2) as pool:
        for i,(xy,pixels) in enumerate(zip(jobs,pool.imap(build,jobs))):
            x,y=xy
            overview.paste(Image.frombytes('RGB',(256,256),pixels),(256*x,256*y))
            if i%32==31: print('Tiles:',i+1,flush=True)
    overview.save('overview.png')
    publish(overview.resize((1280,1280),Image.Resampling.LANCZOS),'world',82)
    for y in range(4):
        for x in range(4):
            img=overview.crop((x*1024,y*1024,(x+1)*1024,(y+1)*1024))
            publish(img,f'm{x}-{y}',80)

if __name__=='__main__': main()
