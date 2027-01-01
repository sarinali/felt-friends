// Measure only intervals between consecutive rendered frames. Never include
// intentional pauses, downloads, shader warmup or time in hidden tabs.
export class FrameGuard {
 constructor(onChange){
  this.notify=onChange
  this.baseline=0
  this.state='ready'
  this.reset()
 }
 reset(){
  this.previous=null
  this.frames=[]
  this.duration=0
  this.rates=[]
 }
 get threshold(){return Math.max(30,Math.min(40,this.baseline*.7))}
 get checking(){return this.state==='checking'||this.state==='retesting'}
 get allowsAdd(){return this.state==='ready'||this.state==='checking'}
 change(state){
  this.reset()
  this.state=state
  this.notify(this)
 }
 beginLoad(){
  // Keep accumulated frame samples across quick additions. Skip the download.
  this.previous=null
  this.state='loading'
  this.notify(this)
 }
 check(count){
  const resume=this.state==='loading'&&count>this.count
  const retest=this.state==='blocked'&&count===this.count
  this.count=count
  this.warmup=3
  if(resume){
   this.state='checking'
   this.notify(this)
  }else this.change(!count?'ready':retest?'retesting':'checking')
 }
 frame(time,drawn){
  if(!drawn){this.previous=null;return}
  if(!this.count||this.state==='blocked'||this.state==='loading')return
  const prev=this.previous
  this.previous=time
  if(prev===null||time<=prev)return
  if(this.warmup>0){this.warmup--;return}
  const delta=time-prev
  this.duration+=delta
  this.frames.push(delta)
  if(this.duration<550||this.frames.length<3)return
  // Ignore a single long stall per window.
  const max=Math.max(...this.frames)
  const rate=1000*(this.frames.length-1)/(this.duration-max)
  this.frames=[];this.duration=0
  this.rates.push(rate)
  if(this.rates.length<2)return
  const [a,b]=this.rates
  this.rates.shift()
  this.fps=Math.round((a+b)/2)
  if(Math.max(a,b)<this.threshold){this.change('blocked');return}
  if(this.checking){
   if(this.count<=2&&!this.baseline)this.baseline=Math.min(a,b)
   this.change('ready')
  }
 }
}
