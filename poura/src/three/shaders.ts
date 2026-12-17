import * as THREE from 'three'

const noise = /* glsl */ `
  vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
  float snoise(vec2 v){
    const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
    vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
    vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
    vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod289(i);
    vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
    vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0);
    m=m*m; m=m*m;
    vec3 x=2.0*fract(p*C.www)-1.0; vec3 h=abs(x)-0.5; vec3 ox=floor(x+0.5); vec3 a0=x-ox;
    m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
    vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw;
    return 130.0*dot(m,g);
  }
  float fbm(vec2 p){ float f=0.0; float a=0.5; for(int i=0;i<5;i++){ f+=a*snoise(p); p*=2.03; a*=0.5; } return f; }
`

/**
 * Stylised glass: almost clear in the middle, bright at grazing angles,
 * with two soft vertical studio-light streaks. Reads well over any DOM backdrop.
 */
export function makeGlassMaterial(tint = '#ffffff', strength = 1) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTint: { value: new THREE.Color(tint) }, uStrength: { value: strength }, uOpacity: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        vW = (modelMatrix * vec4(position,1.0)).xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTint; uniform float uStrength; uniform float uOpacity;
      varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){
        vec3 n = normalize(vN);
        if(!gl_FrontFacing) n = -n;
        float f = 1.0 - abs(dot(n, normalize(vV)));
        float fres = pow(f, 2.6);
        float s1 = smoothstep(0.38,0.46,n.x)*smoothstep(0.66,0.5,n.x);
        float s2 = smoothstep(-0.78,-0.72,n.x)*smoothstep(-0.6,-0.66,n.x);
        float top = smoothstep(0.6,0.95,n.y)*0.35;
        float hl = s1*0.75 + s2*0.35 + top;
        float a = 0.05 + fres*0.6 + hl*0.55;
        vec3 col = mix(uTint, vec3(1.0), clamp(hl + fres*0.5, 0.0, 1.0));
        float back = gl_FrontFacing ? 1.0 : 0.55;
        gl_FragColor = vec4(col, a * uStrength * back * uOpacity);
        #include <colorspace_fragment>
      }`,
  })
}

/** Rising steam column: billboard plane, fbm scrolled upward, soft shape mask. */
export function makeSteamMaterial(seed = 0) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uSeed: { value: seed }, uColor: { value: new THREE.Color('#fff8ee') } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uOpacity; uniform float uSeed; uniform vec3 uColor;
      varying vec2 vUv;
      ${noise}
      void main(){
        vec2 uv = vUv;
        float t = uTime*0.22 + uSeed*7.0;
        // sway increases with height
        float sway = snoise(vec2(uv.y*1.6 - t*0.8, uSeed)) * 0.22 * uv.y;
        float x = uv.x - 0.5 - sway;
        float width = mix(0.07, 0.32, pow(uv.y, 0.8));
        float column = smoothstep(width, 0.0, abs(x));
        float n = fbm(vec2(x*4.0 + uSeed, uv.y*2.6 - t*1.7));
        float wisps = smoothstep(-0.15, 0.65, n);
        float fade = smoothstep(0.0, 0.18, uv.y) * smoothstep(1.0, 0.45, uv.y);
        float a = column * wisps * fade * uOpacity * 0.55;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
  })
}

/**
 * Pour stream: a unit cylinder (y 0..1) bent along a quadratic Bézier from
 * uP0 → uP2 through uP1 in the vertex shader. uHead/uTail reveal it.
 */
export function makeStreamMaterial(color = '#f2e2cc') {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uP0: { value: new THREE.Vector3() },
      uP1: { value: new THREE.Vector3() },
      uP2: { value: new THREE.Vector3() },
      uR0: { value: 0.03 },
      uR1: { value: 0.018 },
      uHead: { value: 0 },
      uTail: { value: 0 },
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      uniform vec3 uP0; uniform vec3 uP1; uniform vec3 uP2; uniform float uR0; uniform float uR1; uniform float uTime;
      varying float vT; varying vec3 vN; varying vec3 vV;
      void main(){
        float t = position.y;
        vec3 b = mix(mix(uP0,uP1,t), mix(uP1,uP2,t), t);
        float wob = 1.0 + 0.18*sin(t*40.0 - uTime*18.0);
        float r = mix(uR0, uR1, t) * wob;
        vec3 p = b + vec3(position.x * r, 0.0, position.z * r);
        vT = t;
        vec4 mv = viewMatrix * vec4(p,1.0);
        vN = normalize(mat3(viewMatrix) * vec3(position.x, 0.0, position.z));
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uHead; uniform float uTail; uniform float uTime; uniform vec3 uColor; uniform float uOpacity;
      varying float vT; varying vec3 vN; varying vec3 vV;
      void main(){
        if (vT > uHead || vT < uTail) discard;
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float core = 0.35 + 0.65*pow(f, 1.5);
        float streak = 0.5 + 0.5*sin(vT*80.0 - uTime*30.0);
        float hl = smoothstep(0.25, 0.4, vN.x) * smoothstep(0.7, 0.45, vN.x);
        vec3 col = mix(uColor, vec3(1.0), hl*0.8 + streak*0.12);
        gl_FragColor = vec4(col, (core*0.65 + hl*0.4) * uOpacity);
        #include <colorspace_fragment>
      }`,
  })
}
