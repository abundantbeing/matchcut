import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'

import {art,faceMargin,paperBoundary} from './label.mjs'

export const aperture={x:0,y:art.y+art.h/2,width:art.w,height:art.h}
export const smooth=x=>x<=0?0:x>=1?1:x*x*x*(10+x*(6*x-15))
export const register=(frame,format={w:1920,h:1080})=>{
  const {w,h}=format
  const settle=smooth((frame-958)/166)
  const drift=smooth((frame-1100)/350)
  const s=Math.exp(Math.log(1920/art.w)+(Math.log(1.165)-Math.log(1920/art.w))*settle)
  const x=960+(430+25*drift)*settle
  const y=540+(75-8*drift)*settle
  const pageScale=Math.min(w/1920,h/1080)
  const imageWidth=aperture.width*s*pageScale
  const imageHeight=aperture.height*s*pageScale
  const centerX=w/2+(x-960)*pageScale
  const centerY=h/2+(y-540)*pageScale
  return {x:centerX,y:centerY-aperture.y*s*pageScale,s:s*pageScale,centerX,centerY,imageWidth,imageHeight}
}

export const printPoint=(u,v,a)=>[a.centerX+(u-.5)*a.imageWidth,a.centerY+(v-.5)*a.imageHeight]
export const paperPoint=(u,v,a)=>[a.x+(aperture.x+(u-.5)*aperture.width)*a.s,a.y+(aperture.y+(v-.5)*aperture.height)*a.s]

export function verifyVisibleFit(){
 let minimum=Infinity
 let checked=0
 let worst=0
 const poses=Array.from({length:482},(_,i)=>i+958).map(f=>[f,register(f),smooth((f-958)/131)])
 poses.push([0,{x:849,y:671,s:1.107},1],[159,{x:849-159*.54,y:671,s:1.107},1],[1440,{x:1392,y:521,s:1.26},1])
 for(const [f,{x,y,s},b] of poses){
  for(const p of paperBoundary(b)){
   const [u,v]=[x+p[0]*s,y+p[1]*s]
   if(u<0||u>=1920||v<0||v>=1080)continue
   const gap=faceMargin(p)
   if(gap<minimum){minimum=gap;worst=f}
   checked++
  }
 }
 assert(minimum>=14,`Label crosses visible front panel at frame ${worst}: ${minimum} units clear`)
 return {checked,minimum,worst}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  let error=0
  let tests=0
  for(const [w,h] of [[1920,1080],[1280,720],[854,480],[640,360]]){
    let prev=Infinity
    for(let frame=958;frame<1440;frame++){
      const a=register(frame,{w,h})
      assert(a.imageWidth<=prev)
      prev=a.imageWidth
      assert(Math.abs(a.imageWidth/a.imageHeight-16/9)<1e-8)
      for(const [u,v] of [[0,0],[1,1],[.5,.5],[.58,.44],[.125,.34]]){
        const p=printPoint(u,v,a)
        const q=paperPoint(u,v,a)
        const gap=Math.hypot(p[0]-q[0],p[1]-q[1])
        error=Math.max(gap,error)
        tests++
      }
    }
  }
  assert(error<.5)
  console.log(tests,'registration checks. Max drift in pixels:',error)
 console.log('Projected face fit:',verifyVisibleFit())
}
