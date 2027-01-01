// Metres. One cell spans two of the largest bodies plus look-ahead.
const cell=.17
const buckets=new Map()
const key=(x,z)=>x+1024*z // table spans fewer than ten cells
export function indexBodies(items){
 buckets.clear()
 for(const a of items){
  a.near.length=0
  const p=a.body.translation()
  a.location=p
  const x=Math.floor(p.x/cell),z=Math.floor(p.z/cell)
  for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
   // Only earlier entries are in the grid, so each pair is visited once.
   for(let b=buckets.get(key(i,j));b;b=b.nextInCell){
    const q=b.location
    if((p.x-q.x)**2+(p.z-q.z)**2>cell*cell)continue
    a.near.push(b);b.near.push(a)
   }
  }
  const k=key(x,z)
  a.nextInCell=buckets.get(k)
  buckets.set(k,a)
 }
}

// Check the closest point along the proposed stride. A fruit that is
// already touching another must still be able to walk away from it.
export function obstructed(item,p,dir,length){
 for(const other of item.near){
  const q=other.location
  if(q.y-other.height>.087)continue
  const dx=q.x-p.x,dz=q.z-p.z
  const along=dx*dir.x+dz*dir.z
  if(along<=0)continue
  const t=Math.min(length,along)
  if((dx-dir.x*t)**2+(dz-dir.z*t)**2<(item.radius+other.radius+.006)**2)return true
 }
 return false
}
