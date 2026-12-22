import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {register,smooth} from './register.mjs'
import {stock,art,mount,fit} from './label.mjs'

const file=process.argv[2]
assert(file,'Usage: node decoded-fit.mjs <film.mp4> [--expect-old]')

function run(bin,args){
 const r=spawnSync(bin,args,{maxBuffer:180*1024*1024})
 assert.equal(r.status,0,r.stderr?.toString()||String(r.error))
 return r.stdout
}

const ff=JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',file]))
const video=ff.streams.find(x=>x.codec_type==='video'&&!x.disposition?.attached_pic)
assert(video,'Missing moving picture')
const [num,den]=video.avg_frame_rate.split('/').map(Number)
const fps=num/den, {width:w,height:h}=video
const natives=[0,24,46,74,128,154,1038,1056,1084,1160,1280,1408]
const selections=natives.map(n=>Math.round(n*fps/60))
const signal=selections.map(n=>'eq(n\\,'+n+')').join('+')
const buf=run('ffmpeg',['-hide_banner','-v','error','-threads','2','-i',file,'-map','0:'+video.index,
 '-filter_threads','1','-vf','select='+signal,'-fps_mode','passthrough',
 '-pix_fmt','rgb24','-c:v','rawvideo','-threads:v','1','-f','rawvideo','-'])
assert.equal(buf.length,natives.length*w*h*3)
const probes=[]
const blue=([r,g,b])=>b>r*1.25&&b>g*1.05
const light=([r,g,b])=>r>=164&&g>=145&&b>=114&&r>b+8
for(let k=0;k<natives.length;k++){
 const f=natives[k]
 const q=f<160?{x:849-f*.54,y:671,s:1.107}:register(f)
 const bend=f<160?1:smooth((f-958)/(1089-958))
 if(bend>=.65)assert(fit({bend}).pass,'Mounted paper violates declared face inset')
 const center=(x,y)=>[Math.round((q.x+x*q.s)*w/1920),Math.round((q.y+y*q.s)*h/1080)]
 const windows=(xy,d)=>{
  const [x,y]=xy
  const p=[]
  for(let dy=-d;dy<=d;dy++)for(let dx=-d;dx<=d;dx++){
   assert(x+dx>=0&&x+dx<w&&y+dy>=0&&y+dy<h)
   const z=(k*h*w+(y+dy)*w+x+dx)*3
   p.push([buf[z],buf[z+1],buf[z+2]])
  }
  return p
 }
 const positions=[
  ['paper inside left',mount(-198,112,bend),light],
  ['paper inside right',mount(198,112,bend),light],
  ['ink inside left',mount(-172,153,bend),blue],
  ['ink inside right',mount(172,153,bend),blue],
  ['paper below art',mount(127,192,bend),light],
  ['glass left',[-226,109],blue],
  ['glass right',[226,109],blue],
  ['glass above left',[-188,-103],blue],
  ['glass above right',[188,-103],blue],
  ['glass below',[0,254],blue],
 ]
 for(const [name,xy,match] of positions){
  const p=windows(center(...xy),w>=1280?2:1)
  const score=p.filter(match).length/p.length
  probes.push({frame:f,label:name,pass:score>=.75,pixels:p[(p.length-1)/2]})
 }
}
const misses=probes.filter(x=>!x.pass)
const rejecting=process.argv.includes('--expect-old')
if(rejecting){
 assert(misses.filter(x=>x.label.includes('above')).length>=10,'Old panel was expected to hide the blue shoulder')
 console.log(misses.length+' of '+probes.length+' checks detected the misfit',JSON.stringify(misses.slice(0,8),null,2))
}else{
 assert.equal(misses.length,0,JSON.stringify(misses,null,2))
 console.log(probes.length+' decoded pixel checks passed on '+natives.length+' opening, pullback and end-card frames')
}
