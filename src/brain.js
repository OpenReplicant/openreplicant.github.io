// A graph in the shape of a brain, turning in space. A thing that fires passes it on along its links, and each link lights as the signal runs through.
const rand = Math.random, mix = (a, b, k) => a + (b - a) * k;
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y, z) => {
  const i = [x, y, z].map(Math.floor), [u, v, w] = [x - i[0], y - i[1], z - i[2]].map((f) => f * f * (3 - 2 * f)), c = (a, b, d) => hash(i[0] + a, i[1] + b, i[2] + d);
  return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v), mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w);
};

// z is front, y is up, and x is the side. Each thing: place, way out, and how near the surface it lies.
function things(count) {
  const out = [], way = () => { const y = rand() * 2 - 1, a = rand() * 6.283, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  const inside = (p, c, r) => Math.hypot(...p.map((v, i) => (v - c[i]) / r[i])) < 0.93;
  const cortex = [0, 0.1, 0], big = [0.6, 0.57, 0.86], lobe = [0.4, -0.27, 0.16], lobeR = [0.2, 0.19, 0.46], small = [0.17, -0.42, -0.56], smallR = [0.29, 0.2, 0.25];
  while (out.length < count) {
    const d = way(), side = rand() < 0.5 ? -1 : 1, pick = rand(); let p;
    if (pick < 0.7) {
      p = d.map((v, i) => cortex[i] + v * big[i]); p[0] = Math.abs(p[0]);
      if (p[1] < -0.16) p[1] = -0.16 + (p[1] + 0.16) * 0.35; // flat below
      p[1] -= 0.1 * Math.max(0, p[2]) ** 2; p[0] = 0.035 + p[0] * (1 - 0.14 * p[2]);
      if (inside(p, lobe, lobeR)) continue;
    } else if (pick < 0.86) { p = d.map((v, i) => lobe[i] + v * lobeR[i]); if (inside([p[0], p[1] - 0.1, p[2]], [0, 0, 0], big)) continue; }
    else if (pick < 0.97) { p = d.map((v, i) => small[i] + v * smallR[i]); if (p[0] < 0.01) continue; }
    else { const k = rand(); p = [Math.abs(d[0]) * 0.085 * (1.2 - k * 0.5), -0.3 - k * 0.6, -0.3 - 0.12 * k + d[2] * 0.085]; }
    // nothing lies in the furrows, so the folds can be seen
    const f = pick < 0.86 ? 5.2 : 3, fold = pick < 0.86 ? Math.abs(noise(p[0] * f + side * 9, p[1] * f + 20, p[2] * f + 40) - 0.5) : pick < 0.97 ? Math.abs(Math.sin(p[1] * 52)) * 0.2 : 1;
    if (fold < 0.045) continue;
    const q = 0.94 + Math.min(fold, 0.2) * 0.4; out.push({ p: [side * p[0] * q, p[1] * q, p[2] * q], d: [side * Math.abs(d[0]), d[1], d[2]], links: [] });
  }
  return out;
}

const vert = (body) => `#version 300 es
precision highp float; uniform vec2 at; uniform vec3 zoom; uniform vec2 turn; uniform float t;
in vec3 p,d; in float fired; out vec3 tint; out float shine,age,along,seen;
vec3 spin(vec3 v){float c=cos(turn.x),s=sin(turn.x);v=vec3(c*v.x+s*v.z,v.y,c*v.z-s*v.x);c=cos(turn.y);s=sin(turn.y);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
void main(){ vec3 v=spin(p),o=spin(d); float far=3.4/(3.4-v.z); gl_Position=vec4(at*2.-1.+v.xy*far*zoom.xy,0,1);
 seen=mix(.1,1.,smoothstep(-.45,.55,o.z))*mix(.45,1.,smoothstep(-.8,.7,v.z));
 tint=mix(mix(vec3(.45,.36,.85),vec3(.30,.62,.95),smoothstep(-.7,.6,p.z)),vec3(.80,.93,1.),smoothstep(.1,.8,v.y*.7+o.z*.45)); age=t-fired; ${body} }`;
const frag = (body) => `#version 300 es
precision highp float; in vec3 tint; in float shine,age,along,seen; out vec4 o; const vec3 gold=vec3(1.,.69,.25);
void main(){ ${body} }`;

export function brain(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false }); if (!gl) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, narrow = innerWidth < 760;
  const all = things(narrow ? 2000 : 3700), links = [];
  const link = (a, b, long) => { const l = { a, b, n: links.length, long, size: Math.hypot(...all[a].p.map((v, i) => v - all[b].p[i])) }; links.push(l); all[a].links.push(l); all[b].links.push(l); };
  all.forEach((one, a) => {
    const near = []; all.forEach((two, b) => { const s = (one.p[0] - two.p[0]) ** 2 + (one.p[1] - two.p[1]) ** 2 + (one.p[2] - two.p[2]) ** 2; if (b !== a && s < 0.03) near.push([s, b]); });
    near.sort((x, y) => x[0] - y[0]).slice(0, 4).forEach(([, b]) => { if (!all[b].links.some((l) => l.a === a || l.b === a)) link(a, b, 0); });
  });
  for (let i = 0; i < 130; i++) link(Math.floor(rand() * all.length), Math.floor(rand() * all.length), 1); // and some that reach far

  const program = (v, f) => {
    const p = gl.createProgram(), u = {};
    for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); }
    gl.linkProgram(p); for (const k of ['at', 'zoom', 'turn', 't']) u[k] = gl.getUniformLocation(p, k); return { p, u };
  };
  const shape = (v, f, parts) => {
    const { p, u } = program(v, f), vao = gl.createVertexArray(), buf = {}; gl.bindVertexArray(vao);
    for (const [name, size, data] of parts) { const n = gl.getAttribLocation(p, name); buf[name] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf[name]); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); if (n >= 0) { gl.enableVertexAttribArray(n); gl.vertexAttribPointer(n, size, gl.FLOAT, false, 0, 0); } }
    return { p, u, vao, buf };
  };
  const never = -99, flat = (k, list) => new Float32Array(list.flatMap((x) => x[k]));
  const ends = links.flatMap((l) => [all[l.a], all[l.b]]), dotAt = new Float32Array(all.length).fill(never), lineAt = new Float32Array(ends.length).fill(never);
  const dots = shape(
    vert('shine=exp(-max(age,0.)*2.2)*step(0.,age); along=0.; gl_PointSize=zoom.z*(.0125+.04*shine)*far;'),
    frag('float r=length(gl_PointCoord-.5)*2.; float core=smoothstep(1.,.0,r); o=vec4(mix(tint,gold,shine)*(pow(core,1.6)*.95*seen+shine*(pow(core,3.)*1.5)*max(seen,.35)),1.);'),
    [['p', 3, flat('p', all)], ['d', 3, flat('d', all)], ['fired', 1, dotAt]]);
  const lines = shape(
    vert('shine=reach; along=end;').replace('in float fired;', 'in float fired,end,reach;'),
    // the signal runs from one end to the other; `along` is turned round by the sign of the time
    frag('float k=age*4.,run=exp(-pow((along-k)*2.2,2.))*step(0.,age),after=exp(-max(age-.1,0.)*2.6)*step(0.,age); float quiet=shine>.5?.035:.3; o=vec4(tint*quiet*seen+gold*(run*1.2+after*.55)*max(seen,.3)*(shine>.5?.6:1.),1.);'),
    [['p', 3, flat('p', ends)], ['d', 3, flat('d', ends)], ['fired', 1, lineAt], ['end', 1, new Float32Array(ends.length)], ['reach', 1, new Float32Array(links.flatMap((l) => [l.long, l.long]))]]);
  const set = (b, where, ...values) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, where * 4, new Float32Array(values)); };

  let at = [0.5, 0.5], zoom = [1, 1, 1], turn = [0.95, 0.2], lean = [0, 0], want = [0, 0], now = 0, next = 0.2, seen = true, going = 0, last = 0, due = [];
  const fire = (n, when, left) => {
    if (when - dotAt[n] < 2.2) return; // it rests first
    dotAt[n] = when; set(dots.buf.fired, n, when);
    for (const l of all[n].links) {
      if (rand() > (l.long ? 0.9 : 0.7) || left <= 0) continue;
      const to = l.a === n ? l.b : l.a; if (when - dotAt[to] < 2.2) continue;
      set(lines.buf.fired, l.n * 2, when, when); set(lines.buf.end, l.n * 2, ...(l.a === n ? [0, 1] : [1, 0]));
      due.push([when + 0.07 + l.size * (l.long ? 0.35 : 0.8), to, left - 1]);
    }
  };
  const live = (t) => {
    if (t > next) { fire(Math.floor(rand() * all.length), t, 17); next = t + 0.5 + rand() * 1.1; }
    const ready = due.filter((x) => x[0] <= t); due = due.filter((x) => x[0] > t); ready.forEach(([, n, left]) => fire(n, t, left));
  };
  const draw = (t) => {
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0.043, 0.051, 0.047, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (const [s, kind, count] of [[lines, gl.LINES, ends.length], [dots, gl.POINTS, all.length]]) {
      gl.useProgram(s.p); gl.bindVertexArray(s.vao); gl.uniform2f(s.u.at, ...at); gl.uniform3f(s.u.zoom, ...zoom); gl.uniform2f(s.u.turn, turn[0] + lean[0], turn[1] + lean[1]); gl.uniform1f(s.u.t, t); gl.drawArrays(kind, 0, count);
    }
  };
  const fit = () => {
    const box = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2), slim = box.width < 760;
    canvas.width = box.width * dpr; canvas.height = box.height * dpr; at = slim ? [0.5, 0.72] : [0.69, 0.54];
    const r = slim ? Math.min(box.width * 0.53, box.height * 0.29) : Math.min(box.width * 0.325, box.height * 0.6);
    zoom = [r / box.width * 2, r / box.height * 2, r * dpr]; draw(now);
  };
  const tick = (ms) => {
    going = 0; now += last ? Math.min((ms - last) / 1000, 0.05) : 0; last = ms; live(now);
    turn[0] = 0.95 + 0.55 * Math.sin(now * 0.11); turn[1] = 0.2 + 0.07 * Math.sin(now * 0.17); lean = lean.map((v, i) => v + (want[i] - v) * 0.05); draw(now);
    if (seen) going = requestAnimationFrame(tick);
  };
  while (now < 2.4) { now += 0.016; live(now); } // it is awake when you arrive
  new ResizeObserver(fit).observe(canvas); fit(); if (still) return;
  addEventListener('pointermove', (e) => {
    const b = canvas.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 2 - 1, y = 1 - ((e.clientY - b.top) / b.height) * 2; want = [x * 0.35, -y * 0.2];
    // what is under the pointer fires
    const [c, s, k, m] = [Math.cos(turn[0] + lean[0]), Math.sin(turn[0] + lean[0]), Math.cos(turn[1] + lean[1]), Math.sin(turn[1] + lean[1])]; let best = 0.03, hit = -1;
    all.forEach(({ p }, n) => { const X = c * p[0] + s * p[2], Z = c * p[2] - s * p[0], Y = k * p[1] - m * Z, D = m * p[1] + k * Z, f = 3.4 / (3.4 - D); if (D < 0) return;
      const r = Math.hypot((x - (at[0] * 2 - 1 + X * f * zoom[0])) / zoom[0], (y - (at[1] * 2 - 1 + Y * f * zoom[1])) / zoom[1]); if (r < best) { best = r; hit = n; } });
    if (hit >= 0) fire(hit, now, 9);
  }, { passive: true });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; if (seen && !going) going = requestAnimationFrame(tick); }).observe(canvas);
}
