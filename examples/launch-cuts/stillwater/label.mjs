import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'

export const stock={x:-209,y:-113,w:418,h:351,r:17}
export const art={x:-180,y:-26,w:360,h:202.5,r:0}
export const glass=[
 [-152,137],[-131,172],[-112,205],[-88,225],[-65,240],[-26,253],[10,255],[138,255],
 [194,252],[222,246],[240,231],[252,212],[262,193],[268,151]
]

export const mount=(x,y,k=1)=>{
 const bend=k*(x/stock.w*2)**2
 return [x*(1-.096*bend),y+(13-.178*(y-62))*bend]
}

export function roundedPoints(b,steps=12){
 const {x,y,w,h,r}=b
 const p=[]
 for(const [a,b,phi] of [[x+w-r,y+r,-90],[x+w-r,y+h-r,0],[x+r,y+h-r,90],[x+r,y+r,180]]){
  for(let i=0;i<=steps;i++){
   const t=(phi+i*90/steps)*Math.PI/180
   p.push([a+r*Math.cos(t),b+r*Math.sin(t)])
  }
 }
 return p.flatMap((p1,i)=>{
  const p2=p[(i+1)%p.length]
  return Array.from({length:Math.max(1,Math.ceil(Math.hypot(p1[0]-p2[0],p1[1]-p2[1])/3))},
   (_,n)=>[p1[0]+n*(p2[0]-p1[0])/Math.max(1,Math.ceil(Math.hypot(p1[0]-p2[0],p1[1]-p2[1])/3)),
    p1[1]+n*(p2[1]-p1[1])/Math.max(1,Math.ceil(Math.hypot(p1[0]-p2[0],p1[1]-p2[1])/3))])
 })
}

export const maskPath=(P,b,k=1)=>makePath(P,roundedPoints(b).map(([x,y])=>mount(x,y,k)))
export function makePath(P,coords){
 const p=new P()
 coords.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y))
 p.closePath()
 return p
}

export function safeX(y){
 if(y<glass[0][0]||y>glass.at(-1)[0])return -Infinity
 for(let i=1;i<glass.length;i++){
  const [a,b]=glass[i-1],[c,d]=glass[i]
  if(y<=c)return b+(d-b)*(y-a)/(c-a)
 }
 return -Infinity
}

export const faceMargin=([x,y])=>Math.min(safeX(y-8)-Math.abs(x),safeX(y+8)-Math.abs(x),y-glass[0][0],glass.at(-1)[0]-y)
export const paperBoundary=bend=>roundedPoints(stock).map(([x,y])=>mount(x,y,bend))

const dist=(a,b,p)=>{
 const x=b[0]-a[0],y=b[1]-a[1],t=Math.min(1,Math.max(0,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y)))
 return Math.hypot(a[0]+x*t-p[0],a[1]+y*t-p[1])
}

export function fit({panel=stock,print=art,bend=1,shift=[0,0]}={}){
 const b=roundedPoints(panel).map(([x,y])=>mount(x+shift[0],y+shift[1],bend))
 const a=roundedPoints(print).map(([x,y])=>mount(x+shift[0],y+shift[1],bend))
 const clearance=Math.min(...b.map(faceMargin))
 const artworkInset=Math.min(...a.map(p=>Math.min(...b.map((q,i)=>dist(q,b[(i+1)%b.length],p)))))
 const rectsValid=print.x>panel.x&&print.x+print.w<panel.x+panel.w&&print.y>panel.y&&print.y+print.h<panel.y+panel.h
 return {clearance,artworkInset,pass:clearance>=14&&artworkInset>=20&&rectsValid}
}

const check=()=>{
 const sweep=[.4,.5,.6,.7,.8,.9,1].map(bend=>fit({bend}))
 assert(sweep.every(x=>x.pass),JSON.stringify(sweep))
 const old=fit({panel:{x:-218,y:-111,w:436,h:360,r:11},print:{x:-200,y:-25.5,w:400,h:225,r:0},bend:0})
 const slipped=fit({shift:[53,-28]})
 const oversize=fit({print:{x:-204,y:-24,w:408,h:229,r:0}})
 assert(!old.pass&&!slipped.pass&&!oversize.pass)
 return {sweep,old,slipped,oversize}
}

export {check}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 console.log(JSON.stringify(check(),null,2))
}
