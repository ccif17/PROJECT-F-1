"""Draw art/owls/tall-owl.png, the reference sprite for the owl style (see art/STYLE.md).

Coordinates inside D(...) are measured on art/owls/tall-owl-scan.png (1140x2520);
the small text grids are hand-placed pixels. Needs Pillow.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import math

OUT=Path(__file__).resolve().parent.parent/'art/owls/tall-owl.png'
H='281830 483840 705858 908090 a898a0 c0b0b0 d8d0c0 f0e8d8 f8f8e8 384098 4060b8 4088d0 40b0d8 58d8e8 98f0e8 e0f8e8'.split()
C=[tuple(int(q[i:i+2],16) for i in(0,2,4)) for q in H]
K,BR,BR2,G5,G4,G3,G2,G1,W=C[:9];B0,B1,B2,B3,B4,B5,B6=C[9:]
RAMP=[W,G2,G3,G5]
w,h=104,174;g={}
def smooth(p,n=8):
  o=[];N=len(p)
  for i in range(N):
    a,b,c,d=[p[(i+k)%N] for k in(-1,0,1,2)]
    for j in range(n):
      t=j/n;o.append(tuple(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3) for k in(0,1)))
  return o
def poly(p):
  q=Image.new('L',(w*8,h*8));ImageDraw.Draw(q).polygon([((x+.5)*8,(y+.5)*8) for x,y in smooth(p)],fill=255)
  q=q.resize((w,h),Image.BOX);return {(x,y) for x in range(w) for y in range(h) if q.getpixel((x,y))>127}
def ell(cx,cy,rx,ry):return {(x,y) for x in range(w) for y in range(h) if ((x-cx)/rx)**2+((y-cy)/ry)**2<=1}
def edge(m):return {(x,y) for x,y in m if any((x+a,y+b) not in m for a,b in((1,0),(-1,0),(0,1),(0,-1)))}
def tone(v,x,y):        # v 0..3 (light..dark) with checker dither at the joins, as on the galaxy owl
  v+=.18 if (x+y)%2 else -.18
  return RAMP[max(0,min(3,int(v+.5)))]
def feather(b,t,wd,dark=0,line=G5):
  bx,by=b;tx,ty=t;L=math.hypot(tx-bx,ty-by);ux,uy=(tx-bx)/L,(ty-by)/L;m={}
  for x in range(w):
    for y in range(h):
      s=((x-bx)*ux+(y-by)*uy)/L
      if not 0<=s<=1:continue
      d=(x-bx)*-uy+(y-by)*ux      # + = left/lower side when pointing down
      hw=wd/2*(1 if s<.65 else math.sqrt(max(0,1-((s-.65)/.35)**2)))
      if abs(d)<=hw+.15:m[x,y]=(s,d,hw)
  for (x,y),(s,d,hw) in m.items():
    e=any((x+a,y+c) not in m for a,c in((1,0),(-1,0),(0,1)))
    if e and s>.3:c=line
    elif d<-hw+1.9 and s>.35 or s>.9:c=RAMP[min(3,1+dark)]
    else:c=RAMP[min(3,dark)]
    g[x,y]=c
  return set(m)
def outline(m,c=K):
  for q in edge(m):g[q]=c
def marks(m,pts,c=G2,f=1):   # the small curved feather strokes
  for i,(x,y) in enumerate(pts):
    sh=[(0,0),(1,1),(2,1),(3,0)] if i%3 else [(0,0),(0,1),(1,2),(2,2),(3,1)]
    for a,b in sh:
      if (x+a,y+b) in m:g[x+a,y+b]=c
U=14.5
def D(*p):return [(x/U+4,y/U) for x,y in p]
def D1(x,y):return D((x,y))[0]
def put(c,x,y):g[round(x),round(y)]=c
def under(m,fn):
  for x,y in m:g[x,y]=fn(x,y)
# squiggles: the sketch's looping tubes, traced along their centres
T=[[(460,125),(505,135),(570,80),(640,92),(625,62)],
[(345,212),(315,265),(355,320),(348,425)],
[(435,235),(458,285),(430,385),(475,432),(555,408),(580,360),(560,312),(537,325),(545,365)],
[(540,232),(600,190),(660,218),(640,285),(700,322),(690,345)],
[(780,305),(765,385),(745,450),(690,462),(630,425)]]
q=Image.new('L',(w*8,h*8));d=ImageDraw.Draw(q);q2=Image.new('L',(w*8,h*8));d2=ImageDraw.Draw(q2)
def openc(p):return [p[0]]+p+[p[-1]]
for t in T:
  p=D(*t);e=openc(p);pts=[]
  for i in range(1,len(e)-2):
    a,b,c,f=e[i-1:i+3]
    for j in range(20):
      s=j/20;pts.append(tuple(.5*(2*b[k]+(c[k]-a[k])*s+(2*a[k]-5*b[k]+4*c[k]-f[k])*s*s+(3*b[k]-a[k]-3*c[k]+f[k])*s**3) for k in(0,1)))
  for x,y in pts:
    x=(x+.5-43)*1.25+43;X,Y=x*8,(y+.5)*8
    d.ellipse((X-13,Y-13,X+13,Y+13),fill=255);d2.ellipse((X-6,Y-6,X+6,Y+6),fill=255)
q=q.resize((w,h),Image.BOX);q2=q2.resize((w,h),Image.BOX)
for x in range(w):
  for y in range(h):
    if q.getpixel((x,y))>110:
      u=y/33+(.06 if (x+y)%2 else -.06)
      g[x,y]=(B6 if u<.3 else B5 if u<.66 else B4) if q2.getpixel((x,y))>95 else (B3 if q.getpixel((x,y))>225 else B2 if u<.55 else B1)
def F(b,t,wd,dk=0,ln=G5):return feather(D1(*b),D1(*t),wd,dk,ln)
# --- wings
CL=poly(D((262,1425),(195,1530),(128,1632),(90,1735),(82,1830),(88,1930),(115,2060),(160,2180),(212,2300),(285,2395),(340,2440),(440,2440),(520,2250),(520,1900),(400,1600),(330,1430)))
CR=poly(D((840,1260),(862,1212),(880,1196),(908,1222),(938,1300),(990,1380),(1035,1475),(1062,1580),(1073,1690),(1067,1810),(1052,1920),(1045,2050),(1042,2200),(1040,2345),(960,2345),(900,2100),(850,1800),(820,1500)))
def clip(m,c):
  for q in m-c:g.pop(q,None)
  return m&c
def fan(rows,fill,dark):
  """rows drawn bottom-up; inside a row the outer feather goes down first, inner ones overlap it"""
  m=set(fill)
  for x,y in fill:g[x,y]=G3
  for wd,dk,ln,fs in rows:
    for i,(b,t) in enumerate(fs):m|=F(b,t,wd,min(3,dk+dark(i,len(fs))),ln)
  return m
# LEFT: shoulder behind the side tufts -> wrist at the outer bulge -> tip at the ankle
fillL=poly(D((275,1230),(215,1420),(130,1620),(88,1740),(84,1890),(115,2060),(205,2270),(330,2380),(385,2300),(390,2150),(410,2000),(400,1800),(320,1500)))
flight=[((118,1850),(222,2325)),((135,1850),(338,2440)),((170,1850),(428,2400)),((215,1820),(437,2262)),((255,1790),(452,2130)),((295,1760),(446,2020))]
greater=[((112,1750),(158,2120)),((145,1750),(232,2140)),((190,1740),(300,2110)),((235,1720),(352,2045)),((275,1690),(385,1960))]
median=[((115,1650),(128,1930)),((150,1640),(192,1940)),((195,1620),(255,1910)),((240,1590),(310,1850))]
L=fan([(8.5,0,G5,flight),(8.5,0,G5,greater),(8,0,G4,median)],fillL,lambda i,n:1 if i>=n-2 else 0)
arm=poly(D((285,1230),(235,1360),(165,1550),(105,1670),(82,1780),(88,1860),(125,1840),(175,1770),(235,1740),(290,1700),(330,1560),(330,1300)))
for x,y in arm:g[x,y]=tone(max(0,(x-19)/4),x,y)
L|=arm
L=clip(L,CL);outline(L)
marks(L-edge(L),[(15,105),(18,109),(13,111),(17,114),(12,117),(21,115),(20,106)],G2)
# RIGHT: same wing seen nearly edge-on, shoulder tucked against the body
fillR=poly(D((820,1250),(880,1190),(925,1215),(960,1310),(1035,1470),(1072,1650),(1066,1820),(1045,1950),(1030,2200),(985,2200),(950,2050),(915,1850),(860,1650),(830,1450)))
flight=[((1050,1800),(1036,2335)),((1020,1800),(990,2300)),((985,1780),(955,2190)),((950,1740),(930,2060))]
greater=[((1055,1650),(1052,2040)),((1020,1650),(1012,2060)),((980,1630),(970,1990)),((940,1600),(928,1900))]
median=[((1040,1520),(1060,1840)),((1000,1520),(1010,1850)),((955,1500),(962,1790))]
Rw=fan([(6,0,G5,flight),(6.5,0,G5,greater),(7,0,G4,median)],fillR,lambda i,n:1 if i>=n-2 else 0)
arm2=poly(D((815,1260),(880,1190),(928,1215),(962,1310),(1030,1460),(1068,1610),(1060,1700),(1010,1680),(955,1640),(890,1600),(830,1450)))
for x,y in arm2:
  a=(x-(61+(y-82)*.2));g[x,y]=tone(1.9-a*.36 if a<5 else .1,x,y)
Rw|=arm2;Rw=clip(Rw,CR);outline(Rw)
marks(Rw-edge(Rw),[(66,93),(69,99),(67,104),(71,107),(70,112)],G3)
# long thin legs
def leg(x0,x1,y0,y1,dk):
  a=round(x0/U+4);b=round(x1/U+4)
  for y in range(round(y0/U),round(y1/U)+1):
    j=[0,0,1,0,0,-1][y%6] if y>2080/U else 0
    for x in range(a-max(0,-j),b+1+max(0,j)):
      u=(x-a)/(b-a);g[x,y]=K if x in(a-max(0,-j),b+max(0,j)) else tone(dk+1.8*max(0,u-.3)+1.1*max(0,1-(y-y0/U)/9),x,y)
leg(552,655,1940,2290,.1);leg(718,848,1940,2290,.5)
# the column: head, neck and body in one line
body=poly(D((243,890),(262,780),(285,690),(325,625),(390,578),(480,545),(590,530),(680,538),(755,585),(808,660),(828,800),(832,970),(848,1140),(870,1400),(900,1620),(893,1760),(855,1960),(840,2040),(790,2035),(715,2000),(655,2000),(570,2035),(510,1990),(405,1900),(320,1770),(280,1610),(266,1400),(254,1200),(250,1040)))
rows={}
for x,y in body:rows.setdefault(y,[]).append(x)
for x,y in body:
  a,b=min(rows[y]),max(rows[y]);u=(x-(a+b)/2)/max(1,(b-a)/2);t=(y*U-530)/1500
  v=-.35+2.9*max(0,u-.35)**1.25+1.2*max(0,-u-.8)+2.0*max(0,t-.82)/.18*(.7+.3*u)
  # chin shadow falling on the neck
  r=((x-41.5)/20)**2+((y-52)/18.5)**2
  if y>60 and 1<r<1.13+.05*(x%3):v=max(v,1.2+.9*max(0,u))
  g[x,y]=tone(v,x,y)
E_=edge(body)
for x,y in E_:g[x,y]=K
# tufts that break the sides of the column, like feathers curling out
for cx,cy,f in [(250,1215,0),(262,1365,0),(834,975,1),(842,1055,1),(884,1475,1)]:
  X,Y=map(round,D1(cx,cy));ex=[x for x,y in E_ if y==Y+2];X=max(ex) if f else min(ex)
  for j_,r in enumerate(['...K','.KKw','KWWW','KWWW','KsWW','.KsK','..KK']):
    for i_,c in enumerate(r):
      if c!='.':g[X+(3-i_ if f else i_-3),Y+j_]={'K':K,'W':W,'w':W,'s':G2}[c]
# belly fluff runs straight into the legs
for x in list(range(43,49))+list(range(55,62)):
  for y in range(136,144):
    if g.get((x,y))==K and (x,y) in body:g[x,y]=G3 if (x+y)%2 else G2
def tick(x,y,c=G5,n=4):    # the pen's little u-shaped feathers
  X,Y=map(round,D1(x,y))
  s=[(0,0),(1,1),(2,1),(3,0)] if n==4 else [(0,0),(0,1),(1,2),(2,2),(3,2),(4,1),(4,0)]
  for a,b in s:
    if (X+a-n//2,Y+b) in body-E_:g[X+a-n//2,Y+b]=c
for i in range(30):            # solid cheek line on the left, loose ticks on the right, as drawn
  s=i/29;X,Y=map(round,D1(266+125*s,862+132*math.sin(s*1.57)))
  if (X,Y) not in E_:g[X,Y]=G5
for x,y in [(440,1000),(490,1008),(550,1008),(645,980),(700,955),(748,905),(772,850)]:tick(x,y)
tick(678,1205,G5,5);tick(446,1450,G5,5);tick(532,1455,G5,5)
for x,y in [(380,1120),(560,1130),(470,1230),(350,1310),(610,1340),(740,1380),(380,1600),(560,1610),(700,1570),(460,1720),(620,1740),(780,1690),(530,1850),(690,1860)]:tick(x,y,G3 if y>1500 else G2)
for x,y in [(600,2060),(620,2100),(600,2180),(765,2120),(785,2135),(805,2150),(780,2060)]:
  X,Y=map(round,D1(x,y))
  for k in(0,1,2):g[X,Y+k]=G4
# crown strokes
for x,y in [(38,40),(39,41),(44,40),(43,41),(41,39),(41,40),(33,41),(34,41),(35,42),(48,41),(49,41),(47,42)]:g[x,y]=G2
# crescents: two offset circles each, kept at the sketch's uneven heights
def cres(c,r,ci,ri,lim):
  c=D1(*c);ci=D1(*ci)
  for x in range(w):
    for y in range(h):
      if (x-c[0])**2+(y-c[1])**2<=(r/U)**2 and lim(x) and (x,y) in body-E_:
        if (x-ci[0])**2+(y-ci[1])**2>(ri/U)**2:g[x,y]=K
cres((442,748),139,(470,738),130,lambda x:x<=34);cres((648,728),139,(618,722),130,lambda x:x>=49)
def art(x0,y0,rs):
  M={'K':K,'W':W,'C':B3,'B':B1,'L':B5,'s':G2,'g':G5,'n':BR,'N':BR2,'h':G4}
  for j,r in enumerate(rs):
    for i,c in enumerate(r):
      if c!='.':g[x0+i,y0+j]=M[c]
art(27,45,['..ssssss..','...KKKKKK.','.KKWCBCWKK','KKWWLCCWK.','..KKKKKK..'])
art(45,44,['..sssssss..','.KKKKKKKKK.','KKWWCBCWWKK','.KWWLCCWWK.','..KKKKKKK..'])
art(37,46,['g','g','g','g']);art(43,44,['..g','.g.','g..','g..','g..'])
art(38,48,['..KK..','.KhNK.','KhNnNK','KhNnnK','KhNnnK','KNNnnK','KNnnnK','.KNnK.','.KNnK.','.KnnK.','..KK..','..K...'])
# feet: three padded toes each, hooked talons
# --- toon
LF='''..........KWWWWWWK..
........KKWWWWWWWKK.
.....KKKWWWWWWWWSSK.
..KKKWWWWWWWWWWWWSSK
.KWWWWWWWWsWWWWWWWSK
KWWWWWWWWSgWWWWWWWSK
KWWWWWWWSSgWWWWWWWSK
KWWKKKKWSSgWWKKKKWSK
KWKgnnNKSSgWKgnnNKSK
.KKgnnNKSKKKKgnnNKSK
..KgnnNKKK..KgnnNKK.
..KgnnNK....KgnnNK..
.KgnnNK.....KgnNK...
.KnnNK.....KgnNK....
KnNKK.....KgnNK.....
KKK......KnNKK......
.........KKK........'''
RF='''.KWWWWWWWSKK........
.KWWWWWWWWSSKK......
KWWWWWWWWWWWSSKKK...
KWWWWWWWWWWWWWSSSKK.
KWWWWWWWWsWWWWWWWSSK
KWWWWWWWSgWWWWWWWWSK
KWWWWWWWSgWWKKKKWWSK
KWWKKKKWSgWKgnnNKWSK
KWKgnnNKSgWKgnnNKSK.
KWKgnnNKSKKKgnnNKK..
.KKgnnNKK..KgnnNK...
..KgnnNK....KgnnNK..
...KgnNK....KKgnNK..
...KKgnNK.....KKnNK.
.....KgnNK......KKK.
......KKnK..........
........KK..........'''
MM={'K':K,'W':W,'S':G2,'s':G3,'g':G5,'n':BR2,'N':BR}
for x0,A in((32,LF),(53,RF)):
  for j,r in enumerate(A.split('\n')):
    assert len(r)==20,(r,len(r))
    for i,c in enumerate(r):
      if c!='.':g[x0+i,154+j]=MM['N' if c=='n' else c]
# --- tail
front=g;g={}
tm=set()
fs=[((52,121),(67,163)),((54,120),(76,164.5)),((56,119),(84,162.5)),((58,118),(90,157)),((60,117),(93.5,149))]
own={}
for i,(b,t) in enumerate(fs):
  m=feather(b,t,9,0,G5)
  L_=math.hypot(t[0]-b[0],t[1]-b[1])
  for q in m:own[q]=(i,((q[0]-b[0])*(t[0]-b[0])+(q[1]-b[1])*(t[1]-b[1]))/L_**2)
  tm|=m
for (x,y),(i,s) in own.items():
  if g[x,y]==G5:continue
  lit=g[x,y]==W
  c=W if lit else G2
  if .70<s<.745 or .86<s<.90:c=G3                 # two neat bars per feather
  near=min([d for d in range(1,6) if front.get((x-d,y)) is not None] or [9])
  if near<=2:c={W:G2,G2:G3,G3:G4}.get(c,c)         # soft shadow beside the wing
  if s<.62:c={W:G3,G2:G3,G3:G4}.get(c,c)
  if x<67 and y<160:c=G3 if s>.62 and lit else G4   # in shade between leg and wing
  g[x,y]=c
outline(tm)
for q,c in g.items():front.setdefault(q,c)
g=front
im=Image.new('RGBA',(w,h))
for (x,y),c in g.items():
  if 0<=x<w and 0<=y<h:im.putpixel((x,y),c+(255,))
im=im.crop(im.getbbox())
im.save(OUT);print(OUT,im.size,len(im.getcolors())-1,'colours')
