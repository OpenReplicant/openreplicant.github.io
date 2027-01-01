// A brain that grows: a cellular automaton of N by N cells, run on the graphics card.
// r, g: two substances that react and spread (Gray and Scott's form of Turing's morphogens), and fold into something like a cortex.
// b, a: an excitable layer (Barkley's model): a cell that fires wakes its neighbours, then rests. That is the light running over the folds.
const N = 300;
const head = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D cells; out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// above 0 inside the brain, seen from above: two halves, narrower in front
float body(vec2 p){float w=.8-.1*p.y-.05*cos(p.y*5.); float r=length(vec2(p.x/w,p.y/.95))+.03*(n(p*5.)-.5);
 float cleft=abs(p.x+.02*sin(p.y*7.))-.016-.05*smoothstep(.6,.95,abs(p.y)); float a=1.-r,b=cleft*1.5,k=max(.13-abs(a-b),0.)/.13; return min(a,b)-k*k*.033;}
`;
const step = head + `uniform vec3 touch,spark; uniform float seed,fire;
vec4 at(ivec2 c){return texelFetch(cells,clamp(c,ivec2(0),ivec2(${N - 1})),0);}
void main(){
 ivec2 c=ivec2(gl_FragCoord.xy); vec2 p=gl_FragCoord.xy/${N}.*2.-1.; float in_=body(p);
 if(seed>=0.){float s=step(.8,n(p*17.+seed))*step(0.,in_)*step(.35,n(p*3.+seed*2.)); o=vec4(1.-.5*s,.3*s,0,0); return;}
 vec4 s=at(c),e=at(c+ivec2(1,0)),w=at(c-ivec2(1,0)),u=at(c+ivec2(0,1)),d=at(c-ivec2(0,1));
 vec4 x=at(c+ivec2(1,1))+at(c+ivec2(-1,1))+at(c+ivec2(1,-1))+at(c+ivec2(-1,-1));
 vec4 lap=.2*(e+w+u+d)+.05*x-s; float A=s.r,B=s.g,E=s.b,R=s.a,abb=A*B*B;
 float F=.037+.004*(n(p*2.5)-.5),K=.0598;
 A+=.52*lap.r-abb+F*(1.-A); B+=.26*lap.g+abb-(F+K)*B;
 if(in_<0.)B*=.8;
 B*=1.-.05*smoothstep(touch.z,0.,distance(p,touch.xy));
 if(fire>0.){
  float fold=smoothstep(.03,.2,B),th=(R+.012+.03*n(p*6.)+.03*(1.-fold))/.75,k=.06/.02;
  E=E<th?E/(1.-k*(1.-E)*(E-th)):(k*E*(E-th)+E)/(1.+k*E*(E-th));
  E+=.85*(.45+.55*fold)*lap.b; R+=.06*(s.b-R);
  E=max(E,step(distance(p,spark.xy),spark.z)); if(in_<0.)E=0.;
 }
 o=vec4(clamp(A,0.,1.),clamp(B,0.,1.),clamp(E,0.,1.),clamp(R,0.,1.));
}`;
const show = head + `uniform vec2 size,at; uniform float zoom,turn,t;
vec4 soft(vec2 u){ // smooth between the cells
 u=u*${N}.-.5; vec2 f=fract(u); u-=f; vec2 f2=f*f,f3=f2*f,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;
 vec2 a=w0+w1,b=w2+w3,l=(u-.5+w1/a)/${N}.,g=(u+1.5+w3/b)/${N}.;
 return a.y*(a.x*texture(cells,l)+b.x*texture(cells,vec2(g.x,l.y)))+b.y*(a.x*texture(cells,vec2(l.x,g.y))+b.x*texture(cells,g));}
float high(vec2 u){return smoothstep(-.02,.24,soft(u).g);}
void main(){
 vec2 q=(gl_FragCoord.xy-at*size)/zoom; float c=cos(turn),s=sin(turn); vec2 p=mat2(c,-s,s,c)*q,u=p*.5+.5;
 vec3 night=vec3(.043,.051,.047),gold=vec3(1.,.69,.25); float r=length(p/vec2(.86,.98));
 vec3 col=night+vec3(.05,.085,.12)*exp(-r*r*1.1);
 float halo=0.; for(int i=0;i<12;i++){float a=float(i)*2.4,R=.018*sqrt(float(i)+1.)*1.6; vec2 v=u+R*vec2(cos(a),sin(a)); if(all(greaterThan(v,vec2(0)))&&all(lessThan(v,vec2(1))))halo+=texture(cells,v).b/12.;}
 if(max(abs(p.x),abs(p.y))<1.){
  vec4 z=soft(u); float e=1.3/${N}.,H=high(u),dx=high(u+vec2(e,0))-high(u-vec2(e,0)),dy=high(u+vec2(0,e))-high(u-vec2(0,e));
  float in_=body(p),dome=sqrt(max(0.,1.-r*r)); vec2 half_=vec2(abs(p.x)-.38,p.y);
  vec3 nn=normalize(vec3(-vec2(dx,dy)*1.15+p*.7+vec2(sign(p.x)*half_.x*.5,0.),.5+.6*dome)); nn.xy=mat2(c,s,-s,c)*nn.xy;
  vec3 key=normalize(vec3(-.5,.65,.6)),rim=normalize(vec3(.85,-.5,.25));
  float lit=max(dot(nn,key),0.),spec=pow(max(dot(nn,normalize(key+vec3(0,0,1))),0.),42.),edge=pow(1.-max(nn.z,0.),2.);
  vec3 film=.5+.5*cos(6.28*(vec3(0.,.12,.3)+nn.x*.35+nn.y*.25+.55)); // the sheen turns with the surface
  vec3 skin=mix(vec3(.16,.13,.30),mix(vec3(.72,.74,.86),film,.45),H);
  vec3 b=skin*(.16+1.25*lit)*(.3+.7*H)+vec3(1.,.95,.9)*spec*.6*H+vec3(.35,.6,.95)*max(dot(nn,rim),0.)*edge*1.1*H;
  float E=smoothstep(.1,.9,z.b); b+=gold*E*(.12+1.5*H*H)+vec3(1.,.9,.7)*E*H*spec; b+=vec3(.75,.22,.2)*z.a*H*.45;
  col=mix(col,b,smoothstep(-.012,.03,in_));
 }
 col+=gold*halo*.55; col+=(h(gl_FragCoord.xy*.013+fract(t))-.5)*.02; o=vec4(pow(max(col,0.),vec3(.92)),1.);
}`;

export function brain(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return;
  const program = (text) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1),0,1);}'], [gl.FRAGMENT_SHADER, text]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p); const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  const live = program(step), view = program(show);
  let [from, to] = [0, 1].map(() => {
    const tex = gl.createTexture(), buf = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, N, N);
    for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, buf };
  });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let at, zoom, turn = -0.42, seen = true, going = 0, next = 0, last = 0, pace = 16, touch = [9, 9, 0.001], spark = [9, 9, 0];

  const run = (steps, seed = -1) => {
    gl.useProgram(live.p); gl.viewport(0, 0, N, N); gl.uniform1f(live.u.seed, seed); gl.uniform3f(live.u.touch, ...touch);
    for (let i = 0; i < steps; i++) {
      gl.uniform1f(live.u.fire, i % 5 ? 0 : 1); gl.uniform3f(live.u.spark, ...spark);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.buf); gl.bindTexture(gl.TEXTURE_2D, from.tex); gl.drawArrays(gl.TRIANGLES, 0, 3); [from, to] = [to, from];
    }
  };
  const draw = (t) => {
    gl.useProgram(view.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.bindTexture(gl.TEXTURE_2D, from.tex);
    gl.uniform2f(view.u.size, canvas.width, canvas.height); gl.uniform2f(view.u.at, ...at); gl.uniform1f(view.u.zoom, zoom); gl.uniform1f(view.u.turn, turn); gl.uniform1f(view.u.t, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const fit = () => {
    const box = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.5), narrow = box.width < 760;
    canvas.width = box.width * dpr; canvas.height = box.height * dpr;
    at = narrow ? [0.5, 0.72] : [0.72, 0.5];
    zoom = (narrow ? Math.min(box.width * 0.5, box.height * 0.25) : Math.min(box.width * 0.3, box.height * 0.5)) * dpr;
    draw(0);
  };
  const tick = (ms) => {
    going = 0;
    if (ms > next) { const a = Math.random() * 6.28, r = Math.random() * 0.7; spark = [Math.cos(a) * r * 0.75, Math.sin(a) * r, 0.03]; next = ms + 900 + Math.random() * 1500; }
    turn = -0.42 + 0.05 * Math.sin(ms / 7000);
    if (last) pace = Math.max(6, Math.min(24, pace + (ms - last > 24 ? -1 : 0.25))); last = ms; // fewer steps where the machine is slow
    run(Math.round(pace)); spark = [9, 9, 0]; touch[2] = 0.001; draw(ms / 1000);
    if (seen) going = requestAnimationFrame(tick);
  };
  run(1, Math.random() * 50); run(still ? 8000 : 700);
  if (still) { spark = [0.3, 0.3, 0.03]; run(1); spark = [9, 9, 0]; run(240); }
  new ResizeObserver(fit).observe(canvas); fit();
  if (still) return;
  addEventListener('pointermove', (e) => {
    const b = canvas.getBoundingClientRect(), k = zoom * b.width / canvas.width, x = (e.clientX - b.left - at[0] * b.width) / k, y = ((1 - at[1]) * b.height - e.clientY + b.top) / k;
    const c = Math.cos(turn), s = Math.sin(turn); touch = [c * x + s * y, -s * x + c * y, 0.07]; spark = [touch[0], touch[1], 0.02];
  }, { passive: true });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; if (seen && !going) going = requestAnimationFrame(tick); }).observe(canvas);
}
