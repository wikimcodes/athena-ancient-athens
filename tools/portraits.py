"""Original sculpted faces, in metres. All local details share the head bone.
Only the lower neck transfers to the neck and chest. No screen-space projection.
"""
from math import sin, cos, pi, tau, exp, sqrt, atan2, acos
from mathutils import Vector

SKIN, HAIR, BRONZE, EYE, BROW, LASH, LIP, MOUTH, NOSTRIL, FOLD, LID, BEARD = range(4,16)

def sat(t):
    return min(1.,max(0.,t))

def blend(a,b,t):
    return a+(b-a)*t

def smooth(a,b,x):
    t=sat((x-a)/(b-a))
    return t*t*(3-2*t)

def head(ident, pts, faces, uv, weights, slots):
    female=ident>=4
    elder=ident in (2,6)
    bearded=ident in (0,2)
    width=(1.035,.966,.98,1.045,.936,.987,.958,.97)[ident]
    nose=(1.04,.95,1.13,1.06,.90,.99,1.02,.925)[ident]
    chin=(1.08,1.04,.99,1.12,.87,.98,.93,.9)[ident]
    brow=(1.1,.92,1.14,1.12,.87,.96,.84,1.02)[ident]
    eyeX=(.033,.032,.0325,.034,.031,.0315,.032,.033)[ident]
    eyeZ=1.603
    eyeW=.0167 if female else .0163
    smile=(.0012,.002,.0008,.0009,.0029,.0021,.0014,.0027)[ident]
    lipW=(.028,.026,.028,.027,.025,.027,.024,.027)[ident]
    def vertex(p,tex=(0,0),w=None):
        pts.append(tuple(p));uv.append(tex);weights.append(w or {'head':1})
    def grid(cols,rows,slot,surface,loop=False,reverse=False):
        start=len(pts);stride=cols if loop else cols+1
        for j in range(rows+1):
            for i in range(stride):
                surface(i/cols,j/rows)
                if j<rows and i<cols:
                    a=start+j*stride+i;c=start+j*stride+(i+1)%stride
                    face=[a,c,c+stride,a+stride]
                    faces.append(face[::-1] if reverse else face);slots.append(slot)
    def sweep(path,radius,slot,steps=12,n=7,flatten=1,axis=(0,-1,0)):
        # Transport the cross-section around the curve, even over the crown.
        rings=[];normal=Vector(axis)
        # Filter the centreline, not the silhouette of the lock. Tangents from
        # neighbouring samples avoid sudden twists as the braid rounds the ear.
        points=[Vector(path(j/steps)) for j in range(steps+1)]
        if slot==HAIR:
            for _ in range(2):
                points=[points[0]]+[(a+2*b+c)*.25 for a,b,c in zip(points,points[1:],points[2:])]+[points[-1]]
        for j in range(steps+1):
            t=j/steps
            d=(points[min(j+1,steps)]-points[max(0,j-1)]).normalized()
            across=d.cross(normal).normalized();normal=across.cross(d).normalized()
            rings.append((points[j],normal.copy(),across,radius(t)))
        def sample(u,t):
            p,n1,n2,r=rings[round(t*steps)]
            vertex(p+r*(n1*(cos(tau*u)*flatten)+n2*sin(tau*u)),(2*t-1,1) if slot==LASH else (u,t))
        grid(n,steps,slot,sample,True)
    def oval(center,rx,ry,rz,slot):
        def point(u,t):
            a=u*tau;b=(t-.5)*pi
            vertex((center[0]+rx*cos(b)*sin(a),center[1]-ry*cos(b)*cos(a),center[2]+rz*sin(b)),(u,t))
        grid(12,7,slot,point,True)
    # A single uninterrupted surface from the collar to the crown. In front,
    # the underside of the chin advances out of the throat before the jaw.
    rings=[
     (1.365,.136,-.105,.094),(1.394,.127,-.091,.089),(1.418,.102,-.077,.081),
     (1.438,.075,-.066,.074),(1.46,.057,-.056,.070),(1.479,.055,-.055,.071),
     (1.484,.055,-.067,.072),(1.485,.057,-.093,.073),(1.489,.059,-.106,.074),
     (1.496,.062,-.110,.076),(1.505,.066,-.109,.08),(1.513,.069,-.106,.084),
     (1.522,.072,-.107,.088),(1.53,.075,-.11,.092),(1.537,.077,-.109,.095),
     (1.545,.079,-.107,.098),(1.552,.082,-.106,.101),(1.557,.084,-.105,.104),
     (1.562,.086,-.105,.106),(1.567,.087,-.105,.108),(1.572,.088,-.105,.109),
     (1.579,.089,-.105,.111),(1.587,.09,-.105,.112),(1.596,.09,-.104,.113),
     (1.603,.09,-.104,.114),(1.61,.09,-.104,.115),(1.616,.09,-.105,.116),
     (1.623,.091,-.108,.117),(1.631,.091,-.109,.118),(1.641,.091,-.108,.117),
     (1.658,.092,-.105,.115),(1.679,.09,-.10,.11),(1.697,.084,-.091,.1),
     (1.715,.071,-.076,.087),(1.732,.05,-.053,.066),(1.742,.03,-.032,.043),
     (1.748,0,.004,.004)]
    if female:
        # Taper the throat and round the underside of the jaw into the cheeks.
        rings=[(z,r*(.87+.13*smooth(1.486,1.522,z)),a*(.91+.09*smooth(1.465,1.484,z)),b*(.83+.17*smooth(1.476,1.535,z))) for z,r,a,b in rings]
    def front(x,z):
        # Same function drives the face, lid rims, brows, lips and facial hair.
        for i in range(1,len(rings)):
            if z<=rings[i][0]:break
        h1,r1,a1,b1=rings[i-1];h2,r2,a2,b2=rings[i];t=sat((z-h1)/(h2-h1))
        r=blend(r1,r2,t)*width*blend(chin,1,smooth(1.50,1.57,z))
        a=blend(a1,a2,t);b=blend(b1,b2,t)
        nx=min(.99999,abs(x)/max(r,.0001))
        v=sqrt(1.-nx*nx)
        jaw=smooth(1.484,1.516,z)*(1-smooth(1.598,1.669,z))
        y=.5*(b+a)-.5*(b-a)*v*(1.+.18*nx*nx*jaw)
        def sculpt(x0,z0,rx,rz):
            return exp(-((abs(x)-x0)/rx)**2-((z-z0)/rz)**2)
        bridge=.018*sculpt(0,1.586,.012,.038)+.007*sculpt(0,1.574,.010,.022)
        tip=.014*sculpt(0,1.566,.012,.009)+.009*sculpt(.012,1.56,.007,.006)
        ala=.004*sculpt(0,1.557,.006,.006)
        orbit=.0072*sculpt(eyeX,eyeZ,.022,.013)-.005*brow*sculpt(eyeX,1.622,.024,.009)
        cheeks=.007*sculpt(.046,1.581,.029,.021)+.003*sculpt(.02,1.54,.026,.02)
        lips=.0042*sculpt(0,1.531,.023,.013)+.0014*sculpt(.004,1.544,.0025,.006)
        jawline=.005*sculpt(0,1.498,.028,.011)+.003*sculpt(.04,1.511,.018,.014)
        return y+(orbit-nose*(bridge+tip+ala)-cheeks-lips-jawline)*smooth(0,.52,v)
    def skull(u,t):
        z,r,a,b=rings[round(t*(len(rings)-1))]
        # Sample most densely around the nose and mouth.
        ang=tau*(u-.5);ang-=.61*sin(ang)
        x=r*sin(ang)*width*blend(chin,1,smooth(1.50,1.57,z))
        y=front(x,z) if cos(ang)>0 else (a+b-(b-a)*cos(ang))*.5
        if z<1.485:
            # Follow the collar at its base, and the head beneath the jaw.
            w=smooth(1.386,1.451,z);h=smooth(1.438,1.485,z)
            wt={'chest':1-w,'neck':w*(1-h),'head':w*h}
        else:wt={'head':1}
        vertex((x,y,z),(u,t),wt)
    grid(92,len(rings)-1,SKIN,skull,True)
    for side in [-1,1]:
        # Curved almond-shaped eye, lids and lash edge use the exact same arcs.
        def eye(t):
            u=2*t-1
            x=side*(eyeX+eyeW*u)
            fall=max(0,1-u*u)**.75
            baseline=eyeZ+.0018*u
            return x,baseline,fall
        def opening(t,v):
            x,z,f=eye(t)
            z+=f*blend(-.0046,.0068,v)
            vertex((x,front(x,z)-.0009-.0041*f*(.68+.32*sin(pi*v)),z),(2*t-1,v))
        grid(20,6,EYE,opening,reverse=side<0)
        for upper in [False,True]:
            sign=1 if upper else -1
            def lid(t,v):
                x,z,f=eye(t)
                z+=sign*(f*((.0068 if upper else .0046)+(.006 if upper else .0044)*v))
                raised=(.0009+.00279*f)*(1-v)+.0022*sin(pi*v)*f-.0016*v
                vertex((x,front(x,z)-raised,z),(2*t-1,sign*(1-v)))
            grid(20,4,LID,lid,reverse=side*sign<0)
        def lash(t):
            x,z,f=eye(t);z+=.0068*f
            return (x,front(x,z)-.00124-.00284*f,z)
        sweep(lash,lambda t:.0002+.00096*sin(t*pi)**.5,LASH,20,5)
        def arch(t):
            x=side*(eyeX-.023+.046*t)
            z=1.619+.0074*sin(pi*t*.94)-.0018*t+(.002 if female else 0)
            return (x,front(x,z)-.0008,z)
        sweep(arch,lambda t:.0003+.00345*brow*sat(10*t)**.44*(1-t**2.6)**.62,BROW,19,7,.54)
        # Nasal opening is recessed into the rounded wing.
        x=side*.0105
        oval((x,front(x,1.557)-.0006,1.557),.0036,.00142,.00138,NOSTRIL)
        # Relief of the outer ear, with a recessed concha and softer lobe.
        def ear(t,v):
            a=t*tau;ang=sin(a)
            d=v*(1+.12*ang)
            z=1.581+.031*d*ang
            y=.006+.018*cos(a)*d+.005*ang*d
            x=.087*width+.009*exp(-((v-.78)/.20)**2)+.005*(1-v)-.010*v**9
            vertex((side*x,y,z),(t,v))
        grid(24,9,SKIN,ear,True,reverse=side>0)
        def ridge(t):
            a=-1.15+3.97*t
            return (side*(.089*width+.004),.006+.009*cos(a),1.584+.016*sin(a))
        sweep(ridge,lambda t:.0028*sin(pi*t)**.43,SKIN,10,5,1,(side,0,0))
    # The mouth recess opens from the same lip line, with no projected mouth texture.
    def mouth(t,v):
        u=t*2-1;x=lipW*u;f=1-u*u
        z=1.53+smile*u*u-.00065*cos(2*pi*u)+.00105*(2*v-1)*f
        vertex((x,front(x,z)-.0024*f-.00085,z),(u,v))
    grid(22,2,MOUTH,mouth)
    for sign in [-1,1]:
        def lip(t,v):
            u=t*2-1;x=lipW*u;f=1-u*u
            h=.006+.0022*exp(-((abs(u)-.25)/.19)**2) if sign>0 else .0082
            z=1.53+smile*u*u-.00065*cos(2*pi*u)+sign*(.00105+h*v)*f
            y=front(x,z)-(.00265+.0026*sin(pi*v))*f*(1-v*v)-.0009+.0018*v**4
            vertex((x,y,z),(u,sign*(1-v)))
        grid(22,5,LIP,lip,reverse=sign<0)
    # Waves sweep away from the part and merge into the hair behind the ear.
    # All paths are in the original head's bind coordinates.
    def hairline(a):
        f=max(0,cos(a))
        return 1.585+.104*f**.66-.040*max(0,-cos(a))+.006*sin(5*a+ident)-.007*exp(-(a/.20)**2)
    def scalp(a,t,rise=0):
        h=hairline(a)
        theta=acos((h-1.628)/.148)*(1-t)
        ripple=.0016*sin(15*a+7*t+sin(12*t+ident))+.0006*sin(32*a-10*t)
        rr=sin(theta)
        return ((.104*width+rise+ripple)*rr*sin(a),.009-(.128+rise+ripple)*rr*cos(a),1.628+(.139+rise+ripple)*cos(theta))
    def cap(t,v):
        a=(t-.5)*tau
        vertex(scalp(a,v,-.019*(1-smooth(0,.162,v))),(t,v))
    grid(74,16,HAIR,cap,True)
    if female:
        for side in [-1,1]:
            for row in range(6):
                def wave(t):
                    a=side*(.006+2.52*t+.048*sin(t*4*pi+row*.6))
                    h=(.016+.154*row)*(1-t)+(.19+.074*row)*t+.059*sin(t*4*pi+row*.48)
                    return scalp(a,h,.003+.005*sin(4*t*pi+row*.78))
                sweep(wave,lambda t:.001+.019*sin(pi*t)**.42,HAIR,29,9,.74,(0,0,1))
            # Small temple curl leaves the cheek and ear visible.
            def curl(t):
                return (side*width*(.084+.006*sin(t*10)), -.054+.011*sin(11.4*t)-.012*t,1.665-.136*t)
            sweep(curl,lambda t:.0052*(1-t)**.8,HAIR,20,7,.78)
        bunZ=[1.577,1.618,1.564,1.651][ident-4]
        oval((0,.133,bunZ),.070,.061,.062,HAIR)
        for i in range(10):
            def braid(t):
                a=t*pi+.035;v=tau*i/10+1.12*t+.25*sin(t*pi)
                return (.066*cos(v)*sin(a),.133-.058*cos(a),bunZ+.057*sin(v)*sin(a))
            sweep(braid,lambda t:.004+.014*sin(pi*t)**.55,HAIR,12,7,.9,(0,0,1))
        for i in [0,1]:
            def tie(t):
                a=t*tau
                return (.074*sin(a),.121+i*.006,bunZ+.067*cos(a))
            sweep(tie,lambda t:.00245,BRONZE,32,5)
    else:
        count=[23,18,15,26][ident]
        for i in range(count):
            a=tau*i/count-pi
            def curl(t):
                return scalp(a+(.11+.032*sin(i))*sin(t*8+i*.55)+.2*t,.75-.81*t+.048*sin(7*t+i*22),.008+.006*sin(t*9+i))
            sweep(curl,lambda t:.002+.019*sin(pi*t)**.56,HAIR,16,7,.78,(0,0,1))
        if ident in (0,1,3):
            for i in range(10):
                def fringe(t):
                    return scalp(-1+.21*i+.124*sin(5.1*t+.7*i),.48-.521*t+.044*sin(5*t+i),.016+.003*cos(13*t))
                sweep(fringe,lambda t:.002+.014*sin(t*pi)**.54,HAIR,14,7,.8,(0,0,1))
    if bearded:
        # Fitted beard, leaving mouth open for speech.
        drop=.022 if elder else .008
        # Lay the beard on the same jaw rings as the skin, curving up to
        # the hairline in front of the ear. Sink the perimeter into the skin.
        def whisker(u,t):
            side=2*u-1
            edge=abs(side)
            z0=1.516+.052*smooth(.13,.86,edge)+.086*smooth(.68,.92,edge)
            z1=1.483+.008*edge+.052*edge**3
            z=blend(z0,z1,t)
            for i in range(1,len(rings)):
                if rings[i][0]>=z:break
            h,r,*_=rings[i-1];h2,r2,*_=rings[i]
            x=sin(1.425*side)*blend(r,r2,(z-h)/(h2-h))*width*blend(chin,1,smooth(1.50,1.57,z))
            y=front(x,z)
            vol=(.001+.008*sin(pi*t)**.48+.002*sin(169*u+3*t))*smooth(1.,.94,edge)
            return (x+vol*sin(1.43*side),y-vol*cos(1.43*side),z-drop*t**2*(1-edge))
        grid(76,15,BEARD,lambda u,t:vertex(whisker(u,t),(u,t)),reverse=True)
        for side in (-1,1):
            def moustache(t):
                x=side*(.001+.029*t);z=1.545-.016*t**1.8
                return (x,front(x,z)-.002,z)
            sweep(moustache,lambda t:.003+.003*sin(pi*t),BEARD,11,6)
