// The eye: one fragment shader, after the replicants in the film. Light glows back out of its pupil, brighter when the pointer comes near.
const frag = `precision highp float;
uniform vec2 size,look,at;uniform float t,lid,wide,zoom,glow;
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
void main(){
 vec2 p=(gl_FragCoord.xy-at*size)/zoom; // 1 is the edge of the iris
 vec2 c=look*.1,q=p-c; float r=length(q); vec2 d=q/max(r,.0001);
 float edge=wide+.014*fbm(vec3(d*3.,t*.15)),k=clamp((r-edge)/(1.-edge),0.,1.);
 // the iris: pale threads over dark blue, with the gaps between them
 vec3 bend=vec3(d*9.+.35*fbm(vec3(d*4.,k*3.)),k*1.5);
 float fib=fbm(bend),fine=fbm(vec3(d*34.,k*2.2+3.)),gap=fbm(vec3(d*7.,k*4.2+9.));
 vec3 deep=vec3(.03,.075,.12),blue=vec3(.2,.37,.49),ice=vec3(.7,.84,.91),gold=vec3(1.,.66,.2);
 vec3 col=mix(deep,blue,smoothstep(.28,.6,fib)); col=mix(col,ice,smoothstep(.46,.74,fine*.6+fib*.45)*.8);
 col=mix(col,deep,smoothstep(.5,.68,gap)*smoothstep(.12,.35,k)*smoothstep(.95,.7,k)*.85);
 col=mix(col,deep*.5,smoothstep(.74,1.,k));
 // light comes back out of the pupil, as in a camera that is lit along its lens
 float shine=.82+.3*glow,warm=exp(-k*5.2);
 col=mix(col,gold*(.35+1.3*fine),warm*.85*shine); col+=gold*exp(-k*2.6)*.24*shine;
 float in_=r/edge; vec3 pupil=mix(vec3(1.,.97,.86),vec3(1.,.7,.2),smoothstep(.1,.95,in_))*shine;
 pupil*=1.-.07*sin(in_*34.)*smoothstep(.25,.6,in_); // the faint rings of the glass
 col=mix(pupil,col,smoothstep(.9,1.14,in_));
 col*=.8+.3*dot(d,normalize(vec2(-.4,.7)))*k;
 vec3 white=vec3(.3,.34,.37)*(.75+.2*p.y)*smoothstep(2.3,.95,length(p)); col=mix(col,white,smoothstep(.95,1.09,r));
 // a soft window in the wet surface
 vec2 w=p-vec2(.5,.4)-look*.03; float win=smoothstep(.2,.02,length(max(abs(w+vec2(w.y*.2,0.))-vec2(.1,.17),0.))*2.4);
 col+=vec3(.86,.95,1.)*win*.62;
 // lids, far out of focus
 float up=.93-.2*p.x*p.x-1.75*lid,lo=-.95+.17*p.x*p.x; float open=smoothstep(-.1,.16,up-p.y)*smoothstep(-.1,.16,p.y-lo);
 vec3 skin=vec3(.2,.115,.085)*(.55+.45*smoothstep(1.7,.9,abs(p.y)))*smoothstep(2.3,.7,length(p));
 col=mix(skin,col*mix(.4,1.,smoothstep(.0,.5,up-p.y)),open);
 // the lens: bloom, a streak, and ghosts on the line through its middle
 col+=gold*(.34*exp(-r*2.3)+.5*exp(-abs(q.y)*34.)*exp(-abs(q.x)*1.15))*shine*(1.-lid);
 vec2 axis=(vec2(.5)-at)*size/zoom-c;
 for(int i=0;i<4;i++){float f=float(i);vec2 g=c+axis*(.75+f*.52);float R=.07+.055*mod(f*2.,3.),e=length(p-g);
  col+=mix(gold,vec3(.35,.7,1.),mod(f,2.))*(smoothstep(R,R-.03,e)*.05+smoothstep(.02,.0,abs(e-R))*.05)*shine*(1.-lid);}
 float far=smoothstep(2.5,.9,length(p*vec2(.85,.8)));
 col=mix(vec3(.043,.051,.047),pow(max(col,0.),vec3(.9)),far); col+=(h(vec3(gl_FragCoord.xy,fract(t)*9.))-.5)*.028;
 gl_FragColor=vec4(col,1.);}`;

export function eye(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return;
  const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, make(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
  gl.attachShader(prog, make(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error('the eye stays shut:', gl.getProgramInfoLog(prog)); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['size', 'look', 'at', 't', 'lid', 'wide', 'zoom', 'glow'].map((k) => [k, gl.getUniformLocation(prog, k)]));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let want = [-0.25, -0.1], look = [...want], wide = 0.32, glow = 0.3, near = 0, moved = -9, seen = true, blink = 4, going = 0, at = [0.5, 0.5], zoom = 1;

  const fit = () => {
    const box = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.25);
    canvas.width = box.width * dpr; canvas.height = box.height * dpr;
    const narrow = box.width < 760;
    at = narrow ? [0.5, 0.71] : [0.69, 0.53];
    zoom = (narrow ? Math.min(box.width * 0.5, box.height * 0.25) : Math.min(box.width * 0.27, box.height * 0.5)) * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (still) draw(1);
  };
  const draw = (t) => {
    const lid = t > blink ? Math.sin(Math.min((t - blink) / 0.45, 1) * Math.PI) : 0;
    if (t > blink + 0.45) blink = t + 9 + Math.random() * 9;
    gl.uniform2f(u.size, canvas.width, canvas.height); gl.uniform2f(u.look, ...look); gl.uniform2f(u.at, ...at);
    gl.uniform1f(u.t, t); gl.uniform1f(u.lid, still ? 0 : lid); gl.uniform1f(u.wide, wide); gl.uniform1f(u.zoom, zoom); gl.uniform1f(u.glow, glow);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tick = (ms) => {
    going = 0; const t = ms / 1000;
    // nobody there: it looks around by itself
    if (t - moved > 4) { const k = Math.floor(t / 5); want = [Math.sin(k * 12.9) * 0.8, Math.sin(k * 7.3) * 0.4]; near = 0; }
    look = look.map((v, i) => v + (want[i] - v) * 0.035);
    wide += (0.32 - 0.04 * near + 0.012 * Math.sin(t * 0.7) - wide) * 0.04; glow += (near + 0.2 * Math.sin(t * 0.5) - glow) * 0.04;
    draw(t); if (seen) going = requestAnimationFrame(tick);
  };
  new ResizeObserver(fit).observe(canvas); fit();
  if (still) return;
  addEventListener('pointermove', (e) => {
    const b = canvas.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - at[0], y = 1 - (e.clientY - b.top) / b.height - at[1];
    const far = Math.hypot(x, y); want = [x, y].map((v) => Math.max(-1, Math.min(1, v * 2.2))); near = Math.max(0, 1 - far * 2.5); moved = performance.now() / 1000;
  }, { passive: true });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !going) going = requestAnimationFrame(tick); }).observe(canvas);
}
