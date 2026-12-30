"""Material made in rest space. Each variant shares UVs, bone weights and gait.
Noise lives in object coordinates, so the grain stays on the surface in motion.
No texture sampling from Quality or from web images."""
import numpy as np
from numba import njit
import math
from math import sin,cos,pi,sqrt

@njit(inline="always")
def ramp(a,b,x):
    t=min(1.,max(0.,(x-a)/(b-a)))
    return t*t*(3.-2.*t)
@njit(inline="always")
def linear(a,b,t):
    return a+(b-a)*t
@njit(inline="always")
def mix(a,b,t):
    return (linear(a[0],b[0],t),linear(a[1],b[1],t),linear(a[2],b[2],t))
@njit(inline="always")
def mul(a,f):
    return (a[0]*f,a[1]*f,a[2]*f)
@njit(inline="always")
def hash1(i):
    x=(i^(i>>16))*0x7feb352d & 0xffffffff
    x=(x^(x>>15))*0x846ca68b & 0xffffffff
    return ((x^(x>>16))&0xffff)/32767.5-1.
@njit
def noise(x,y,z):
    i=math.floor(x);j=math.floor(y);k=math.floor(z)
    u=x-i;v=y-j;w=z-k
    u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w)
    t=i+1777*j+190871*k+150901
    a=linear(linear(hash1(t),hash1(t+1),u),linear(hash1(t+1777),hash1(t+1778),u),v)
    t+=190871
    b=linear(linear(hash1(t),hash1(t+1),u),linear(hash1(t+1777),hash1(t+1778),u),v)
    return linear(a,b,w)

@njit
def grain(x,y,z):
    # Separate vein, patch, pit and grain scales. No per-frame random numbers.
    b=noise(x*6.2,y*6.2,z*6.2)
    m=noise(39.1+16.*z,19.1*y,17.*x)
    f=noise(49*x+.49*m,48*z-.26*b,53*y)
    g=noise(137*y-.42*f,132*z,143*x)
    h=noise(362*z,398*x,408*y)
    d=noise(852*x,894*z,833*y)
    return b,m,f,g,h,d

@njit
def mosaic(u,v):
    # Staggered scutes in a travelling local frame. Return the distance to a cell
    # margin and a stable hue per scale. Perturbation is shared on both sides.
    best=20.;second=20.;unit=0.
    oy=math.floor(v)
    for j in range(oy-1,oy+2):
        ox=math.floor(u-.5*(j%2))
        for i in range(ox-1,ox+2):
            ident=i*3721+j*29741+431
            x=i+.5*(j%2)+.46+.162*hash1(ident)
            y=j+.5+.162*hash1(ident+77)
            d=(x-u)**2+.897*(y-v)**2
            if d<best:
                second=best;best=d;unit=hash1(ident+76)
            elif d<second:second=d
    return math.sqrt(second)-math.sqrt(best),unit

@njit
def tortoise(a,biome):
    x,y,z,nx,ny,nz,occ,cr,wide,cap,neck,belly,growth=a
    ax=abs(x)
    b,m,f,g,h,d=grain(x,y,z)
    tone=.44*b+.28*m+.17*f+.14*g+.11*h+.063*d
    lip=-.080+.077*ramp(.060,.253,z)+.042*ramp(.290,.462,-z)
    slope=y-lip
    # The lighter growth bands stop at the actual grooves of the scutes.
    gd=growth+.00045*f+.00021*g+.00096*m
    rings=.5+.5*sin(469.*gd+.78*sin(131*gd+.22*b)+.092*h)
    annual=(rings**3.4)*ramp(.001,.012,growth)*ramp(.085,.055,growth)
    seam=max(ramp(-.014,-.40,.63*cr+.37*wide),ramp(.0032,-.006,growth)*.52)
    amber=ramp(.007,.057,gd)
    rim=ramp(.052,.008,slope+.003*tone)
    abrasion=ramp(.12,.53,cr*.85+wide*.15+g*.065+h*.07+d*.05)
    if biome==0: # warm horn, flecked olive-black
        stone=(58.,51.,40.); horn=(186.,134.,62.); edge=(223.,186.,123.)
        hide=(108.,83.,66.); plate=(182.,145.,108.); cheek=(245.,193.,81.)
    elif biome==1: # willow river, water-darkened shell
        stone=(24.,53.,55.); horn=(106.,148.,99.); edge=(213.,194.,109.)
        hide=(52.,80.,75.);plate=(138.,162.,107.);cheek=(227.,204.,115.)
    elif biome==2: # chalk and frost on dark plates
        stone=(42.,54.,68.); horn=(118.,138.,148.);edge=(211.,220.,209.)
        hide=(74.,83.,94.);plate=(169.,178.,179.);cheek=(221.,205.,164.)
    else: # coast, oxidised red horn bleached at the edges
        stone=(95.,43.,34.);horn=(194.,98.,52.);edge=(248.,211.,145.)
        hide=(104.,75.,62.);plate=(189.,155.,115.);cheek=(250.,208.,129.)
    track=.21*b+.094*m+.054*f+.026*g
    streak=sin(98.*z+19.*x+5.1*m+.71*f+.23*g)
    shell=mix(stone,horn,ramp(-.15,1.,.78*amber+.14*wide+track+.092*streak+.058*h+.19))
    shell=mix(shell,edge,.37*annual+.09*amber+.16*abrasion)
    crown_light=ramp(.046,.065,gd)*ramp(.088,.082,gd+.002*m)
    shell=mix(shell,edge,.19*crown_light)
    shell=mix(shell,mix(horn,edge,.26+.11*streak+.08*f+.06*h),.94*rim)
    shell=mul(shell,(1.-.52*seam)*(1.+.044*g+.044*h+.031*d+.042*f))
    # Extremity keratin, softer feet and throat. Crests of individual scales pick up wear.
    fold=ramp(-.24,.56,cr*.55+.45*wide+.17*tone)
    skin=mix(hide,plate,.15+.69*fold)
    skin=mul(skin,1.+.144*tone+.024*h+.039*d-.167*ramp(-.025,-.49,cr))
    under=mix((125.,95.,67.),(210.,180.,128.),.47+.21*cr+.19*tone)
    skin=mix(skin,under,belly*(1.-neck)*.9)
    claw=ramp(-.226,-.257,y+.003*tone)*ramp(-.13,.28,nz+.22*abs(nx))
    skin=mix(skin,mul((176.,143.,102.),.85+.16*ny+.08*m+.05*f+.05*h+.085*cr),.88*claw)
    # Align the cheek scales to the throat, leaving the beak and eye untouched.
    skinRelief=0.;orbit=0.;beak=0.
    if neck>.002:
        theta=math.atan2(y-.030-.290*(z-.426),ax)
        uu=theta*5.44+.066*m+.032*f+.014*g
        vv=(z-.405)*54.+.36*cos(theta*2.)+.074*m+.041*f+.013*g
        gap,pig=mosaic(uu,vv)
        bridge=ramp(.244,.325,z)*ramp(.474,.421,z)*ramp(-.045,.018,y)
        scale=ramp(.006,.124,gap)
        crest=ramp(.03,.12,gap)*ramp(.28,.09,gap)
        channel=(1.-scale)*bridge
        muzzle=mix(hide,plate,.34+.38*ramp(.027,.089,y+.022*tone))
        muzzle=mul(muzzle,(1.+.109*tone+.035*f+.036*h+.036*d+.15*cr+.065*pig*bridge+.072*crest*bridge)*(1.-.22*channel))
        # A broad suborbital mark and a smaller stripe terminate at the jaw hinge.
        cheekU=(z-.394)/.021
        cheekV=(y-.029+.18*(z-.394)+.0013*f)/.0093
        spot=math.hypot(cheekU,cheekV)
        stripe=ramp(1.20,.87,spot)*ramp(.026,.044,ax)
        line=ramp(.005,.002,abs(y-.011+.009*sin(39*z)+.00095*f))*ramp(.319,.39,z)*ramp(.46,.411,z)
        cream=ramp(.025,-.004,y+.008*tone)
        muzzle=mix(muzzle,mul((222.,193.,146.),.92+.14*cr+.03*m),.63*cream)
        muzzle=mul(muzzle,1.-.23*ramp(.28,.0,abs(spot-1.05))*ramp(.026,.044,ax))
        muzzle=mix(muzzle,cheek,.83*stripe+.199*line)
        jawcut=(y-.026)-.44*(z-.429)
        beak=ramp(.440,.466,z-.004*abs(b))*ramp(.014,.006,jawcut)
        muzzle=mix(muzzle,mul((219.,191.,145.),.90+.049*m+.021*h+.13*cr),beak)
        nose=ramp(.0047,.0017,math.hypot(ax-.018,y-.046))*ramp(.468,.480,z)
        muzzle=mix(muzzle,(28.,21.,18.),nose)
        u=(ax-(.049 if x>0 else .0525))*.54-(z-(.4317 if x>0 else .4310))*.842
        v=y-(.0477 if x>0 else .0472)-.10*u
        r=math.hypot(u,1.15*v)
        orbit=ramp(.0147,.0123,r)*ramp(.033,.042,ax)*ramp(.408,.423,z)
        pupil=ramp(.0096,.0082,r)
        iris=ramp(.0118,.0100,r)*(1.-pupil)*(.59+.13*sin(40.*math.atan2(v,u)+.28*h)-14.*v)
        eye=mix((12.,10.,9.),(178.,116.,49.),max(0.,min(1.,iris)))
        glint=ramp(.0018,.00042,math.hypot(u+.0039,v-.0031))
        eye=mix(eye,(244.,231.,201.),.71*glint)
        lid=ramp(.020,.015,r)*ramp(.035,.043,ax)
        muzzle=mix(muzzle,mul(hide,.65+.21*cr),.82*lid)
        muzzle=mix(muzzle,eye,orbit)
        mouth=ramp(-.114,-.34,cr)*ramp(.397,.456,z)*ramp(.023,.014,y)
        muzzle=mul(muzzle,1.-.43*mouth)
        skin=mix(skin,muzzle,neck)
        skinRelief=neck*(1.-orbit)*(1.-beak)*(.81*(1.-channel)+.14*crest*bridge+.17*stripe-.70)
    col=mix(skin,shell,cap)
    rough=.603-.126*cap+.068*occ+.053*f+.025*d
    rough-=.13*claw+.043*neck+.055*fold*(1-cap)
    micro=(.206*h+.137*d+.118*g+.32*annual*cap+.068*f+skinRelief)
    if biome==1:
        wet=ramp(.053,-.066,y+.012*tone)
        veg=ramp(.12,.50,tone+.09*g+.19*ny+.33*seam-.18)*cap
        col=mix(col,mul((83.,106.,54.),1.+.30*h+.13*d),.85*veg)
        col=mul(col,1.-.26*wet)
        rough=linear(rough,.255+.043*g,.85*wet+.12*cap)
    elif biome==2:
        snow=ramp(.44,.71,.58*ny+.61*y+.68*tone+.13*g+.13*h+.096*d-.26*seam)*cap
        ice=ramp(-.11,.55,wide+.47*g+.21*d+.13*ny)*ramp(-.223,-.296,y)*.64
        frost=max(snow,ice)
        col=mix(col,mul((227.,232.,225.),.96+.063*h+.051*d+.06*g),frost)
        rough=linear(rough,.84+.065*g,frost)
        micro+=frost*(.32*d+.18*h)
    elif biome==3:
        salt=ramp(.37,.67,.60*rim+.29*cr+.14*wide+.64*tone+.29*g+.27*h+.12*d)*cap
        col=mix(col,mul((233.,205.,162.),.99+.084*d+.098*h),salt)
        rough=linear(rough,.78,salt)
        micro+=.29*d*salt
    rough=linear(rough,.167,orbit*neck)
    return col,rough,0.,micro*(1-orbit*neck),0.

@njit
def golem(a,biome):
    x,y,z,nx,ny,nz,occ,cr,wide,core,palm,arm,leg=a
    b,m,f,g,h,d=grain(x,y,z)
    body=.345*b+.18*m+.12*f+.067*g+.060*h+.064*d
    wear=ramp(.17,.72,.43*wide+.66*cr+.22*g+.18*h+.11*d)
    grooves=ramp(.025,-.61,.42*wide+.58*cr)
    bed=31.*(y+.15*x-.14*z+.015*b+.007*m+.0029*f+.0012*g+.00061*h)
    quartz=ramp(.912,.995,sin(2.13*bed+.059*g))*(.40+.6*ramp(-.35,.35,f+.56*g))
    band=sin(bed*1.72)+.4*sin(bed*3.0+.3*g)+.29*sin(bed*8.4+.43*h)
    graininess=.24*h+.19*d+.174*g+.105*f
    pebbles=ramp(.58,.75,graininess+.14*f+.12*g)
    if biome==0:
        low=(54.,38.,33.);high=(147.,102.,75.);chip=(211.,151.,92.)
    elif biome==1:
        low=(51.,45.,36.);high=(125.,105.,78.);chip=(204.,153.,88.)
    else:
        low=(39.,48.,59.);high=(110.,130.,141.);chip=(196.,210.,209.)
    # Calcite beds curve round the wrists, then taper out on the belly.
    # On the hand, the band count and broad shape survive distant viewing.
    lac=y+.17*z+.086*x+.017*b+.0059*m+.0018*f+.00095*g+.00048*h+.014*sin(15*x+9*z+3.8*y)+.008*sin(21*y-12*z)
    depth=abs(((lac+.011+.076)% .152)-.076)
    seam_width=.0076+.0044*m+.00084*g+.0045*abs(nx)+.0050*palm
    flag=ramp(-.190,-.091,y)*.45+.65*ramp(.05,.29,abs(x))
    vein=ramp(seam_width+.002,seam_width-.002,depth)*min(1.,flag)
    vein*=ramp(.314,.226,y)*ramp(-.320,-.213,y)*(.36+.64*ramp(-.61,-.17,wide+.13*m))
    flank=ramp(.007,.001,abs(depth-seam_width))*min(1.,flag)*ramp(-.3,-.218,y)
    col=mix(low,high,.18+.67*ramp(-.55,.59,body+.145*band+.239*wide))
    col=mul(col,1.-.315*flank+.063*min(1.,flag)*sin(lac*254.))
    col=mix(col,mul(chip,.919+.073*m+.077*f+.044*g+.183*cr+.094*sin(depth*691)),.91*vein)
    graininess+=.57*vein-.63*flank
    col=mix(col,chip,.14*quartz+.148*wear+.47*pebbles)
    col=mul(col,(1.+.045*h+.056*d+.042*g+.026*band)*(1.-.47*grooves))
    damp=ramp(-.17,-.34,y+.043*body)
    rough=.59+.114*body-.20*damp-.126*wear+.042*g-.119*vein
    col=mul(col,1.-.31*damp)
    if biome==1:
        moss=ramp(.183,.48,.36*ny+.22*y+.85*body+.150*g+.114*h+.101*d+.085*grooves)
        col=mix(col,mul((111.,128.,55.),.91+.24*h+.176*d+.18*g+.19*m),moss)
        rough=linear(rough,.884,moss)
        graininess+=moss*(.34*d+.21*h)
    elif biome==2:
        frost=ramp(.34,.58,.52*ny+.42*y+.65*body+.11*g+.12*h+.095*d-.12*grooves)
        col=mix(col,mul((213.,223.,216.),.95+.09*g+.071*h+.065*d),frost)
        col=mix(col,(216.,225.,233.),.42*quartz)
        rough=linear(rough,.59,frost)
    # The original upper body has five deep slots and a narrow damaged sixth cut.
    # Restrict the emissive ceramic to the inset faces, leaving their sidewalls occluded.
    core=ramp(.43,.87,core)
    metal=0.;emit=0.
    if core>0.00001:
        aged=ramp(.18,.56,body+.21*g+.18*h+.34*grooves)
        brass=mix((116.,101.,79.),(209.,178.,122.),.30+.44*wear+.22*body)
        brass=mix(brass,(47.,88.,79.),.77*aged)
        brass=mul(brass,(1.+.055*g+.027*h+.026*d)*(1.-.35*grooves))
        xgap=min(abs(x+.0478)/.009,abs(x+.0140)/.010,abs(x-.041)/.0115,abs(x-.076)/.0083,abs(x-.112)/.0105)
        frame=ramp(1.26,.93,xgap)*ramp(.038,.031,abs(y-.194))*ramp(.029,.036,z)
        inset=ramp(.054,.046,z-.023*x)*ramp(.043,.030,abs(y-.194))*ramp(.45,.83,nz)
        deep=max(.0,min(1.,.87*inset+.28))
        metal=core*(.54-.31*aged)*(1.-frame*.91)
        emit=frame*core*deep*ramp(1.,.49,xgap)*ramp(.033,.019,abs(y-.193))*(.20+.68*ramp(.222,.166,y))
        brass=mix(brass,(15.,30.,31.),frame)
        brass=mix(brass,(113.,203.,184.),emit)
        col=mix(col,brass,core)
        rough=linear(rough,.43+.13*aged+.057*g-.12*wear,core)
        graininess*=1.-.72*core
    return col,rough,metal,graininess+.22*quartz*(1.-core),emit

@njit
def paint(key,biome,points):
    res=np.empty((len(points),8),np.uint8)
    for i in range(len(points)):
        a=points[i]
        if key==0:col,rough,metal,grain,emit=tortoise(a,biome)
        else:col,rough,metal,grain,emit=golem(a,biome)
        for k in range(3):res[i,k]=min(255.,max(0.,col[k]))
        res[i,3]=min(255.,max(5.,255.*(1.-.82*a[6])))
        res[i,4]=min(255.,max(24.,255.*rough))
        res[i,5]=min(255.,max(0.,metal*255.))
        res[i,6]=min(255.,max(0.,128.+grain*99.))
        res[i,7]=min(255.,max(0.,emit*255.))
    return res

if __name__=='__main__':
    import os,sys
    from source import *
    from inspect_form import view
    from PIL import Image
    work=Path(os.environ['MW_RIG_SCRATCH'])
    for k in sys.argv[1:]:
        _,_,p,f=load(k)
        a=np.load(work/(k+'-features.npy'))
        for biome in [0]:
            q=paint(int(k=='02'),biome,a)
            col=q[:,:3]*(.58+.42*q[:,3:4]/255.)
            if k=='04A':cells=[([0,0,0],1.18,.76,.3),([0,.001,.36],.27,1.26,.055)]
            else:cells=[([0,0,0],1.36,.53,.24),([.03,.19,0],.46,.17,.04)]
            sheet=Image.new('RGB',(1480,560))
            for i,c in enumerate(cells):sheet.paste(view(p,f,*c,740,560,tint=col),(740*i,0))
            sheet.save(work/(k+'-swatch.jpg'),quality=95)
            print(k,biome,'ok',flush=True)
