/*! liquid-glass: effetto vetro stile Apple Liquid Glass (WebGL). Istruzioni in README.md */
(function () {
  'use strict';
  if (window.LiquidGlass) return;

  const script = document.currentScript;
  const MAX = 8; // limite dello shader: elementi .glass visibili nello stesso momento
  const VIDEO_RE = /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i;
  // larghezza e altezza le imposta resize() in pixel esatti: su iPhone/Android 100vh e' piu' alto dell'area visibile (barre del browser) e il vetro risultava spostato
  const CANVAS_CSS = 'position:fixed;left:0;top:0;z-index:-1;pointer-events:none';

  // ---------- shader (identico alla demo liquid-glass-demo.html) ----------
  const VS = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
  const FS = `
precision highp float;
uniform sampler2D uT;uniform vec2 uSize;uniform float uDpr;
uniform vec4 uR[8];uniform float uRad[8];uniform int uN;
float sd(vec2 p,vec4 R,float r){vec2 c=R.xy+R.zw*.5,b=R.zw*.5;vec2 q=abs(p-c)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 tx(vec2 p){return texture2D(uT,clamp(p/uSize,0.,1.)).rgb;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uSize.y*uDpr-gl_FragCoord.y)/uDpr;
  vec3 col=tx(p);
  for(int i=0;i<8;i++){
    if(i>=uN)break;
    vec4 R=uR[i];float r=uRad[i];
    float d=sd(p,R,r);
    if(d>0.) col*=1.-.12*exp(-d/6.);
    if(d>1.)continue;
    float e=.5;
    vec2 n=normalize(vec2(sd(p+vec2(e,0.),R,r)-sd(p-vec2(e,0.),R,r),sd(p+vec2(0.,e),R,r)-sd(p-vec2(0.,e),R,r))+1e-5);
    float ins=max(-d,0.),bez=min(16.,r*.8),t=clamp(ins/bez,0.,1.);
    float D=bez*.95*pow(1.-t,2.2);
    vec3 g=vec3(tx(p+n*D).r,tx(p+n*D*1.04).g,tx(p+n*D*1.08).b);
    float l=dot(g,vec3(.299,.587,.114));g=mix(vec3(l),g,1.12);
    g=g*1.05+.04;
    vec2 L=normalize(vec2(-.55,-.85));float dl=dot(n,L);
    float rim=smoothstep(1.8,.2,ins);
    g+=rim*(.14+.55*pow(max(dl,0.),1.3)+.35*pow(max(-dl,0.),1.6));
    g+=pow(1.-t,4.)*.07*max(dl,0.);
    col=mix(col,g,clamp(.5-d*uDpr,0.,1.));
  }
  gl_FragColor=vec4(col,1.);
}`;

  // ---------- stato ----------
  const cfg = { color: '#000' };
  const els = document.getElementsByClassName('glass'); // lista viva: vale anche per gli elementi aggiunti dopo
  const html = document.documentElement;
  const bg = document.createElement('canvas'); // sfondo "cover" 2D: diventa texture, oppure sfondo visibile nel fallback
  const bc = bg.getContext('2d');
  bg.setAttribute('aria-hidden', 'true');
  bg.style.cssText = CANVAS_CSS;

  let cv = null, gl = null, U = null, useGL = false;
  let DPR = 1, TS = 1, W = 0, H = 0;
  let source = null, owned = null, lastT = -1, lastV = null;
  let dirty = true, lastSig = '', raf = 0, started = false, drag = null;

  // ---------- WebGL ----------
  function initGL(g) {
    const sh = (t, s) => {
      const o = g.createShader(t);
      g.shaderSource(o, s);
      g.compileShader(o);
      if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw g.getShaderInfoLog(o);
      return o;
    };
    try {
      const pg = g.createProgram();
      g.attachShader(pg, sh(g.VERTEX_SHADER, VS));
      g.attachShader(pg, sh(g.FRAGMENT_SHADER, FS));
      g.linkProgram(pg);
      g.useProgram(pg);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
      g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      const al = g.getAttribLocation(pg, 'a');
      g.enableVertexAttribArray(al);
      g.vertexAttribPointer(al, 2, g.FLOAT, false, 0, 0);
      g.bindTexture(g.TEXTURE_2D, g.createTexture());
      [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER].forEach((k) => g.texParameteri(g.TEXTURE_2D, k, g.LINEAR));
      [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach((k) => g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE));
      const u = (n) => g.getUniformLocation(pg, n);
      U = { size: u('uSize'), dpr: u('uDpr'), R: u('uR'), rad: u('uRad'), n: u('uN') };
      g.uniform1i(u('uT'), 0);
      return true;
    } catch (e) {
      console.warn('[liquid-glass] shader non valido, uso il fallback CSS:', e);
      return false;
    }
  }

  function buildGL() {
    const c = document.createElement('canvas');
    let g = null;
    try {
      g = c.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    } catch (e) { /* WebGL non disponibile */ }
    if (!g || !initGL(g)) return false;
    c.style.cssText = CANVAS_CSS;
    c.setAttribute('aria-hidden', 'true');
    // contesto perso (succede su telefono quando la scheda va in background): CSS finche' non torna
    c.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
      if (c !== cv) return; // un canvas gia' distrutto non deve cambiare lo stato di quello nuovo
      useGL = false;
      setMode(false);
    });
    c.addEventListener('webglcontextrestored', () => {
      if (c !== cv) return;
      if (!initGL(g)) return;
      useGL = true;
      setMode(true);
    });
    cv = c;
    gl = g;
    return true;
  }

  // WebGL: lo shader disegna sfondo e vetro. CSS: lo sfondo e' il canvas 2D, il vetro e' backdrop-filter
  function setMode(webgl) {
    useGL = webgl;
    if (webgl) {
      bg.remove();
      cv.style.display = '';
      if (!cv.isConnected) document.body.prepend(cv);
    } else {
      if (cv) cv.style.display = 'none';
      if (!bg.isConnected) document.body.prepend(bg);
    }
    html.classList.toggle('lg-webgl', webgl);
    html.classList.toggle('lg-fallback', !webgl);
    resize();
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, window.matchMedia('(pointer: coarse)').matches ? 1.5 : 2); // sul telefono meno pixel: il vetro pesa meno
    W = window.innerWidth;
    H = window.innerHeight;
    bg.style.width = W + 'px';
    bg.style.height = H + 'px';
    if (cv) {
      cv.style.width = W + 'px';
      cv.style.height = H + 'px';
    }
    const max = useGL ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 16384;
    TS = Math.min(DPR, max / W, max / H);
    bg.width = Math.round(W * TS);
    bg.height = Math.round(H * TS);
    if (cv) {
      cv.width = Math.round(W * DPR);
      cv.height = Math.round(H * DPR);
      if (useGL) {
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform2f(U.size, W, H);
        gl.uniform1f(U.dpr, DPR);
      }
    }
    dirty = true;
    lastSig = '';
  }

  // ---------- sfondo ----------
  const sameOrigin = (u) => {
    try { return new URL(u, location.href).origin === location.origin; } catch (e) { return true; }
  };

  function clearSource() {
    if (owned) owned.remove();
    owned = null;
    source = null;
    lastT = -1;
    lastV = null;
  }

  // src: URL di immagine o video, oppure un <img>/<video> gia' nella pagina (o il suo selettore "#id")
  function setBackground(src, opts = {}) {
    clearSource();
    let el = typeof src === 'string' && src[0] === '#' ? document.querySelector(src) : src;
    if (typeof el === 'string') {
      const video = opts.type ? opts.type === 'video' : VIDEO_RE.test(el);
      if (video) {
        const v = document.createElement('video');
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.preload = 'auto';
        v.setAttribute('muted', '');
        v.setAttribute('aria-hidden', 'true');
        v.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
        if (!sameOrigin(el)) v.crossOrigin = 'anonymous';
        v.src = el;
        document.body.appendChild(v);
        owned = v;
        el = v;
      } else {
        const im = new Image();
        im.decoding = 'async';
        if (!sameOrigin(el)) im.crossOrigin = 'anonymous';
        im.onerror = () => console.error('[liquid-glass] immagine non caricata:', src);
        im.src = el;
        el = im;
      }
    }
    if (!el) {
      if (src) console.error('[liquid-glass] sfondo non trovato:', src);
      dirty = true;
      return;
    }
    source = el;
    if (el.tagName === 'VIDEO') {
      // con "riduci movimento" il video resta sul primo fotogramma
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const p = el.play();
        if (p) p.catch(() => {});
      }
    } else if (el.tagName === 'IMG' && !el.complete) {
      el.addEventListener('load', () => { dirty = true; }, { once: true });
    }
    dirty = true;
  }

  function drawBackground() {
    bc.setTransform(TS, 0, 0, TS, 0, 0);
    bc.fillStyle = cfg.color;
    bc.fillRect(0, 0, W, H);
    const s = source;
    if (!s) return;
    const sw = s.videoWidth || s.naturalWidth || s.width;
    const sh = s.videoHeight || s.naturalHeight || s.height;
    if (!sw || !sh || (s.tagName === 'VIDEO' && s.readyState < 2)) return;
    const k = Math.max(W / sw, H / sh); // "cover"
    bc.drawImage(s, (W - sw * k) / 2, (H - sh * k) / 2, sw * k, sh * k);
  }

  function upload() {
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bg);
      return true;
    } catch (e) {
      console.error('[liquid-glass] lo sfondo non e\' utilizzabile da WebGL (serve la stessa origine o CORS; con file:// non funziona, usa un server locale). Passo al fallback CSS.', e);
      setMode(false);
      return false;
    }
  }

  // ---------- ciclo di disegno ----------
  function radius(el, b, k) {
    const v = getComputedStyle(el).borderTopLeftRadius;
    let r = parseFloat(v) || 0;
    if (v.endsWith('%')) r = (Math.min(el.offsetWidth, el.offsetHeight) * r) / 100;
    return Math.min(r * k, b.width / 2, b.height / 2);
  }

  function frame() {
    raf = requestAnimationFrame(frame);
    draw();
  }

  // disegna adesso con le posizioni attuali degli elementi .glass (la pagina lo chiama subito dopo aver mosso gli elementi, cosi' vetro e pagina non sono sfasati)
  function draw() {
    if (!started) return;
    if (source && source.tagName === 'VIDEO' && source.readyState >= 2 && source.currentTime !== lastT) {
      lastT = source.currentTime;
      dirty = true;
    }
    // sfondo <canvas> disegnato dalla pagina: lo riscarico solo quando cambia data-v
    if (source && source.tagName === 'CANVAS' && source.dataset.v !== lastV) {
      lastV = source.dataset.v;
      dirty = true;
    }
    let redraw = false;
    if (dirty) {
      dirty = false;
      drawBackground();
      if (useGL && !upload()) return;
      redraw = true;
    }
    if (!useGL) return;

    const R = [], Rad = [];
    for (const el of els) {
      if (Rad.length >= MAX) break;
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height || b.bottom < -40 || b.top > H + 40 || b.right < -40 || b.left > W + 40) continue;
      const k = b.width / el.offsetWidth || 1;
      R.push(b.left, b.top, b.width, b.height);
      Rad.push(radius(el, b, k));
    }
    const sig = R.join() + '|' + Rad.join();
    if (!redraw && sig === lastSig) return; // niente e' cambiato: il canvas resta com'e'
    lastSig = sig;
    const n = Rad.length;
    while (R.length < 32) R.push(0);
    while (Rad.length < 8) Rad.push(0);
    gl.uniform4fv(U.R, R);
    gl.uniform1fv(U.rad, Rad);
    gl.uniform1i(U.n, n);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // ---------- trascinamento (.glass-drag) ----------
  function onDown(e) {
    const el = e.target.closest && e.target.closest('.glass-drag');
    if (!el || e.button > 0) return;
    el.setPointerCapture(e.pointerId);
    drag = {
      el, id: e.pointerId, sx: e.clientX, sy: e.clientY,
      ox: parseFloat(el.style.getPropertyValue('--lg-x')) || 0,
      oy: parseFloat(el.style.getPropertyValue('--lg-y')) || 0,
    };
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag.el.style.setProperty('--lg-x', drag.ox + e.clientX - drag.sx + 'px');
    drag.el.style.setProperty('--lg-y', drag.oy + e.clientY - drag.sy + 'px');
  }
  function onUp(e) {
    if (drag && e.pointerId === drag.id) drag = null;
  }

  // ---------- API ----------
  function init(opts = {}) {
    if (started) return;
    started = true;
    if (opts.color) cfg.color = opts.color;
    setMode(opts.fallback ? false : buildGL()); // fallback: vetro fatto dal browser (backdrop-filter), che si muove insieme alla pagina
    if (opts.bg) setBackground(opts.bg, opts);
    window.addEventListener('resize', resize);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
    raf = requestAnimationFrame(frame);
  }

  function destroy() {
    if (!started) return;
    started = false;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    document.removeEventListener('pointerdown', onDown);
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onUp);
    clearSource();
    bg.remove();
    if (gl) { const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } // libera subito il contesto WebGL (il browser ne tiene pochi)
    if (cv) cv.remove();
    cv = gl = null;
    useGL = false;
    html.classList.remove('lg-webgl', 'lg-fallback');
  }

  window.LiquidGlass = {
    init, setBackground, destroy, MAX, sync: draw,
    get mode() { return !started ? null : useGL ? 'webgl' : 'css'; },
  };

  if (!script || script.dataset.auto !== 'false') {
    const go = () => init({
      bg: script && script.dataset.bg,
      type: script && script.dataset.bgType,
      color: script && script.dataset.color,
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
    else go();
  }
})();
