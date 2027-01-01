// The eye: one fragment shader. It looks at the pointer, its pupil breathes, signals run along the iris, and now and then it blinks.
const frag = `precision highp float;
uniform vec2 size,look,at;uniform float t,lid,wide,zoom;
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
void main(){
 vec2 p=(gl_FragCoord.xy-at*size)/zoom; // 1 is the edge of the iris
 vec2 c=look*.2,q=p-c; float r=length(q); vec2 d=q/max(r,.0001);
 float pr=wide+.012*fbm(vec3(d*3.,t*.2));
 float k=clamp((r-pr)/(1.-pr),0.,1.);
 float fib=fbm(vec3(d*15.,k*1.3)),fine=fbm(vec3(d*46.,k*2.5+3.)),crypt=fbm(vec3(d*5.,k*5.+9.));
 vec3 amber=vec3(1.,.47,.12),gold=vec3(1.,.77,.36),teal=vec3(.04,.47,.45),deep=vec3(.01,.13,.15);
 vec3 col=mix(amber,teal,smoothstep(.16,.62,k+(fib-.5)*.75));
 col=mix(col,gold,smoothstep(.5,.78,fine)*(1.-k)*.95);
 col=mix(col,deep,smoothstep(.66,1.02,k+(fib-.5)*.18));
 col*=.28+1.55*pow(fib*.62+fine*.55,1.7); col*=1.-.6*smoothstep(.52,.72,crypt)*smoothstep(.1,.4,k);
 float a=atan(d.y,d.x)*25.46,id=floor(a),s=fract(sin(id*91.7)*4375.5),run=fract(t*(.05+.1*s)+s*9.);
 col+=mix(gold,vec3(.5,1.,.92),s)*exp(-pow((k-run)*13.,2.))*exp(-pow((fract(a)-.5)*5.,2.))*step(.58,s)*1.5*sin(run*3.14);
 col*=smoothstep(0.,.07,k); col*=.72+.5*dot(d,normalize(vec2(-.5,-.8)))*k+.2;
 float ball=length(p/vec2(2.35,1.9));
 vec3 white=mix(vec3(.72,.66,.6),vec3(.25,.13,.11),smoothstep(.25,1.,ball)); white*=.5+.3*p.y+.16*fbm(vec3(p*3.,1.));
 float vein=smoothstep(.06,.0,abs(fbm(vec3(p*vec2(1.5,4.),4.))-.5))*smoothstep(1.1,2.1,abs(p.x)); white=mix(white,vec3(.42,.08,.06),vein*.4);
 col=mix(col,white,smoothstep(.975,1.05,r));
 vec2 w=p-vec2(-.34,.42)-look*.06; w.x+=w.y*.15; float win=smoothstep(.02,.0,max(abs(w.x)-.15,abs(w.y)-.19)); win*=smoothstep(.0,.016,abs(w.x+.01)); 
 col+=vec3(1.,.95,.88)*win*.88; col+=vec3(.5,.8,.85)*.16*smoothstep(.5,.0,length(p-vec2(.42,-.5)));
 float x=p.x/2.25,up=(1.02-.1*p.x)*(1.-x*x)*(1.-lid)-.34*lid*(1.-x*x),lo=-.86*(1.-x*x)*(1.-.35*lid);
 up=min(up,1.06); float open=smoothstep(-.012,.02,up-p.y)*smoothstep(-.012,.02,p.y-lo)*step(abs(x),1.);
 col*=mix(.16,1.,smoothstep(0.,.48,up-p.y))*mix(.55,1.,smoothstep(0.,.16,p.y-lo));
 float over=p.y-up,under=lo-p.y; float grain=.8+.4*fbm(vec3(p*26.,2.));
 vec3 skin=vec3(.2,.083,.055)*grain;
 float crease=exp(-pow((over-.3+.05*p.x)*9.,2.));
 float light=.2+.75*smoothstep(.0,.22,over)*smoothstep(1.3,.22,over)-.55*crease+.5*smoothstep(0.,.05,under)*smoothstep(.55,.04,under);
 skin*=max(light,.03)*smoothstep(3.1,.9,length(p*vec2(.86,1.15))); skin+=vec3(.05,.2,.19)*smoothstep(.07,0.,under)*step(0.,under)*smoothstep(1.,.8,abs(x));
 float lash=0.; if(over>0.&&over<.5){float g=p.x*15.+over*p.x*9.;float j=fract(sin(floor(g)*12.9)*43758.5);lash=smoothstep(.36*(1.-over/(.24+.2*j)),.0,abs(fract(g)-.5)*.9)*step(over,(.24+.2*j)*(1.-.75*x*x))*smoothstep(1.,.8,abs(x));}
 skin*=1.-.9*lash; vec3 o=mix(skin,col,open); o=pow(o,vec3(.86)); 
 float far=smoothstep(2.9,1.5,length(p*vec2(.8,1.)));
 gl_FragColor=vec4(mix(vec3(.043,.051,.047),o,far),1.);}`;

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
  const u = Object.fromEntries(['size', 'look', 'at', 't', 'lid', 'wide', 'zoom'].map((k) => [k, gl.getUniformLocation(prog, k)]));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let want = [-0.25, -0.1], look = [...want], wide = 0.34, near = 0, moved = -9, seen = true, blink = 4, going = 0, at = [0.5, 0.5], zoom = 1;

  const fit = () => {
    const box = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.25);
    canvas.width = box.width * dpr; canvas.height = box.height * dpr;
    const narrow = box.width < 760;
    at = narrow ? [0.5, 0.7] : [0.66, 0.56];
    zoom = (narrow ? Math.min(box.width * 0.34, box.height * 0.2) : Math.min(box.width * 0.19, box.height * 0.37)) * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (still) draw(1);
  };
  const draw = (t) => {
    const lid = t > blink ? Math.sin(Math.min((t - blink) / 0.26, 1) * Math.PI) : 0;
    if (t > blink + 0.26) blink = t + 3 + Math.random() * 6;
    gl.uniform2f(u.size, canvas.width, canvas.height); gl.uniform2f(u.look, ...look); gl.uniform2f(u.at, ...at);
    gl.uniform1f(u.t, t); gl.uniform1f(u.lid, still ? 0 : lid); gl.uniform1f(u.wide, wide); gl.uniform1f(u.zoom, zoom);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tick = (ms) => {
    going = 0; const t = ms / 1000;
    // nobody there: it looks around by itself
    if (t - moved > 4) { const k = Math.floor(t / 2.6); want = [Math.sin(k * 12.9) * 0.8, Math.sin(k * 7.3) * 0.4]; near = 0; }
    look = look.map((v, i) => v + (want[i] - v) * 0.11);
    wide += (0.33 + 0.1 * near + 0.018 * Math.sin(t * 0.9) - wide) * 0.05;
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
