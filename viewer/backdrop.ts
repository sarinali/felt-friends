import * as T from 'three'
export function backdrop() {
  const plate = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `varying vec2 st;
 uniform float aspect;
 void main(){
 vec2 p=(st-.5)*vec2(aspect,1.);
 vec3 wall=mix(vec3(.008,.011,.014),vec3(.048,.095,.091),exp(-3.*length(p-vec2(-.48,.33))));
 vec3 color=wall;
 color*=1.-.58*smoothstep(.28,1.1,length(st-.5)*1.5);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>

 }`,
      uniforms: { aspect: { value: 1 } },
    }),
  )
  plate.frustumCulled = false
  plate.renderOrder = -100
  plate.onBeforeRender = (_r, _s, c) => {
    const u = plate.material.uniforms
    u.aspect.value = c instanceof T.PerspectiveCamera ? c.aspect : 1
  }
  return plate
}
