const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lang = 'en';

/* ---------- aurora: a small fragment shader ---------- */
function aurora() {
  const canvas = $('#aurora');
  const gl = canvas.getContext('webgl', { antialias: false });
  if (!gl) return null; // the CSS gradient stays
  const shader = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    uniform vec2 r; uniform float t;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.;a*=.5;}return v;}
    void main(){
      vec2 uv=gl_FragCoord.xy/r;
      vec2 p=vec2(uv.x*r.x/r.y*1.4,uv.y*2.);
      float q=fbm(p+vec2(t*.05,-t*.03));
      float f=fbm(p+q*1.8+vec2(-t*.04,t*.02));
      vec3 col=vec3(.047,.047,.043);
      col=mix(col,vec3(.17,.16,.14),smoothstep(.35,.8,f)*uv.y);
      col=mix(col,vec3(.30,.15,.08),smoothstep(.55,.9,q)*smoothstep(.4,1.,uv.y)*.55);
      col+=vec3(.05,.045,.035)*smoothstep(.62,.9,f*q*1.7)*uv.y;
      gl_FragColor=vec4(col,1.);
    }`));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const res = gl.getUniformLocation(program, 'r');
  const time = gl.getUniformLocation(program, 't');
  return (seconds) => {
    // Half resolution is enough for soft clouds, and much cheaper.
    const w = canvas.clientWidth >> 1, ht = canvas.clientHeight >> 1;
    if (canvas.width !== w || canvas.height !== ht) { canvas.width = w; canvas.height = ht; gl.viewport(0, 0, w, ht); }
    gl.uniform2f(res, w, ht);
    gl.uniform1f(time, seconds);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/* ---------- the gate: files fly in, risky ones shatter ---------- */
const files = [
  ['login.ts', 0], ['sk_live_••••', 1], ['README.md', 0], ['.env', 1], ['price.js', 0],
  ['test.only', 1], ['style.css', 0], ['console.log(user)', 1], ['cart.py', 0], ['<<<<<<< HEAD', 1],
];
const flow = $('#flow');
const ctx = flow.getContext('2d');
let W = 0, H = 0, chips = [], sparks = [], next = 0, wait = 0, flash = 0, flashColor = '217,213,203';
const totals = { stopped: 0, passed: 0 };

function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  W = flow.clientWidth; H = flow.clientHeight;
  flow.width = W * ratio; flow.height = H * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function spawn(x) {
  const [label, risky] = files[next % files.length];
  const lane = [0.24, 0.46, 0.68][next % 3];
  next++;
  chips.push({ label, risky, x, y: H * lane, passed: false });
}

function step(dt) {
  const gate = W / 2;
  const speed = Math.max(70, W * 0.11);
  const size = W < 600 ? 11 : 14;
  wait -= dt;
  if (wait <= 0) { spawn(-80); wait = (W < 600 ? 150 : 170) / speed; }
  flash = Math.max(0, flash - dt * 1.8);

  chips = chips.filter((c) => {
    c.x += speed * dt;
    c.w = c.label.length * size * 0.61 + 30;
    if (c.risky && c.x + c.w / 2 >= gate - 4) {
      for (let i = 0; i < 34; i++) {
        const a = Math.PI * (0.55 + Math.random() * 0.9), v = 60 + Math.random() * 260;
        sparks.push({ x: gate - 4, y: c.y + (Math.random() - 0.5) * 24, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 });
      }
      totals.stopped++; flash = 1; flashColor = '255,90,20';
      $('#stopped').textContent = totals.stopped;
      return false;
    }
    if (!c.risky && !c.passed && c.x >= gate) {
      c.passed = true; totals.passed++; flash = 0.6; flashColor = '242,239,232';
      $('#passed').textContent = totals.passed;
    }
    return c.x - c.w / 2 < W;
  });

  sparks = sparks.filter((s) => {
    s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 260 * dt; s.life -= dt * 1.1;
    return s.life > 0;
  });
}

function draw() {
  const gate = W / 2;
  const size = W < 600 ? 11 : 14;
  ctx.clearRect(0, 0, W, H);

  // the barrier
  const glow = ctx.createLinearGradient(gate - 130, 0, gate + 130, 0);
  glow.addColorStop(0, `rgba(${flashColor},0)`);
  glow.addColorStop(0.5, `rgba(${flashColor},${0.14 + flash * 0.3})`);
  glow.addColorStop(1, `rgba(${flashColor},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(gate - 130, 0, 260, H - 50);
  const beam = ctx.createLinearGradient(0, 0, 0, H - 50);
  beam.addColorStop(0, `rgba(${flashColor},0)`);
  beam.addColorStop(0.5, '#fff');
  beam.addColorStop(1, `rgba(${flashColor},0)`);
  ctx.shadowColor = `rgb(${flashColor})`;
  ctx.shadowBlur = 24 + flash * 30;
  ctx.fillStyle = beam;
  ctx.fillRect(gate - 1.5, 0, 3, H - 50);
  ctx.shadowBlur = 0;

  ctx.font = `500 ${size}px "Geist Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const c of chips) {
    const color = c.passed ? '242,239,232' : c.risky ? '255,90,20' : '157,153,143';
    const fade = Math.min(1, Math.max(0, Math.min((c.x + c.w / 2) / 160, (W - c.x + c.w / 2) / 160)));
    ctx.globalAlpha = fade;
    const trail = ctx.createLinearGradient(c.x - c.w / 2 - 70, 0, c.x - c.w / 2, 0);
    trail.addColorStop(0, `rgba(${color},0)`);
    trail.addColorStop(1, `rgba(${color},.5)`);
    ctx.fillStyle = trail;
    ctx.fillRect(c.x - c.w / 2 - 70, c.y - 1, 70, 2);
    ctx.beginPath();
    ctx.roundRect(c.x - c.w / 2, c.y - 19, c.w, 38, 12);
    ctx.fillStyle = 'rgba(21,21,19,.94)';
    ctx.fill();
    ctx.strokeStyle = `rgba(${color},.6)`;
    ctx.stroke();
    ctx.fillStyle = `rgb(${color})`;
    ctx.fillText(c.label, c.x, c.y + 1);
  }
  ctx.globalAlpha = 1;
  for (const s of sparks) {
    ctx.fillStyle = `rgba(255,90,20,${s.life})`;
    ctx.fillRect(s.x, s.y, 4, 4);
  }
}

const paint = aurora();
resize();
// Start mid-flight so the stage is never empty.
for (let i = 4; i >= 1; i--) spawn(W / 2 - i * 170);
addEventListener('resize', () => { resize(); chips.forEach((c, i) => { c.y = H * [0.24, 0.46, 0.68][i % 3]; }); if (still) { paint?.(8); draw(); } });

if (still) {
  step(0); paint?.(8); draw();
  document.fonts.ready.then(draw);
} else {
  let visible = true, last = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe($('.hero'));
  requestAnimationFrame(function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (visible) { paint?.(now / 1000); step(dt); draw(); }
    requestAnimationFrame(frame);
  });
}

/* ---------- text, marquee, spotlight ---------- */
function headline() {
  const h1 = $('h1');
  h1.replaceChildren(...h1.textContent.split(' ').flatMap((word, i) => {
    const el = document.createElement('i');
    el.textContent = word;
    el.style.animationDelay = i * 70 + 'ms';
    return [el, ' '];
  }));
}

const catches = [
  ['API keys', 'Clés API'], ['.env files', 'Fichiers .env'], ['private keys', 'Clés privées'], ['merge markers', 'Marqueurs de conflit'],
  ['debug logs', 'Logs de débogage'], ['skipped tests', 'Tests désactivés'], ['broken builds', 'Build cassé'], ['customer data', 'Données clients'],
];
function marquee() {
  // Twice the list, so the loop has no seam.
  $('#marquee').replaceChildren(...[...catches, ...catches].map((pair) => {
    const span = document.createElement('span');
    span.textContent = pair[lang === 'fr' ? 1 : 0];
    return span;
  }));
}

$$('.card').forEach((card) => card.addEventListener('pointermove', (e) => {
  const box = card.getBoundingClientRect();
  card.style.setProperty('--x', e.clientX - box.left + 'px');
  card.style.setProperty('--y', e.clientY - box.top + 'px');
}));

$('.lang').addEventListener('click', (e) => {
  lang = lang === 'en' ? 'fr' : 'en';
  document.documentElement.lang = lang;
  $$('[data-fr]').forEach((el) => {
    el.dataset.en ??= el.textContent.trim().replace(/\s+/g, ' ');
    el.textContent = el.dataset[lang];
  });
  e.target.textContent = lang === 'en' ? 'FR' : 'EN';
  e.target.setAttribute('aria-label', lang === 'en' ? 'Passer en français' : 'Switch to English');
  headline();
  marquee();
});

$('h1').dataset.en = $('h1').textContent;
headline();
marquee();
