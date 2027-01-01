// The original apple and onion were built together in the studio scene.
export function modelLink(slug){
 const shared=slug==='wool0'||slug==='wool1'
 const path=shared?'Felt Studio.blend':`sources/${slug}.blend`
 return {
  href:'https://github.com/sarinali/felt-friends/blob/main/'+encodeURI(path),
  label:shared?'Apple & onion on GitHub':'3D model on GitHub'
 }
}
