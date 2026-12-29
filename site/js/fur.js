/* Wild Rabbit: blană WebGL2.
   Primește o formă (litere sau urechi), o acoperă cu fire de păr și le poate
   tunde de-a lungul unei linii. Fără biblioteci. */
(function () {
  'use strict';

  var COLS = 48;   // coloane de-a lungul tăieturii, fiecare cu starea ei
  var SEG = 5;     // segmente per fir

  var VS = [
    '#version 300 es',
    'precision highp float;',
    'layout(location=0) in vec2 aStrip;',   // t (0..1), latura (-1..1)
    'layout(location=1) in vec4 aRoot;',    // x, y, unghi, lungime
    'layout(location=2) in vec4 aProp;',    // samanta, ton, grosime, pozitie pe axa taieturii
    'uniform vec2 uRes; uniform float uTime; uniform float uWind; uniform float uGrow;',
    'uniform vec3 uMouse; uniform vec2 uMouseV; uniform float uFallH;',
    'uniform vec2 uCol[' + COLS + '];',     // x = cat e crescut (0..1), y = cat a cazut (0..1)
    'uniform vec3 uDark; uniform vec3 uLight;',
    'out vec4 vCol;',
    'vec2 gRoot; float gLen; vec2 gDir; float gSeed; vec2 gPush; float gFall;',
    'vec2 at(float t){',
    '  float t2=t*t; vec2 p=gRoot+gDir*gLen*t;',
    '  p+=vec2(-gDir.y,gDir.x)*gLen*.42*sin(gSeed*6.283)*t2;',
    '  p.y+=gLen*.30*t2;',
    '  float w=sin(uTime*1.5+gRoot.x*.011+gSeed*1.7)*.6+sin(uTime*.8+gRoot.y*.017)*.4;',
    '  p.x+=gLen*uWind*w*t2;',
    '  p+=gPush*gLen*t2;',
    '  return p;',
    '}',
    'void main(){',
    '  float c=clamp(aProp.w,0.,1.)*float(' + (COLS - 1) + ');',
    '  int i=int(floor(c)); int j=min(i+1,' + (COLS - 1) + ');',
    '  vec2 s=mix(uCol[i],uCol[j],fract(c));',
    '  gSeed=aProp.x; gRoot=aRoot.xy;',
    '  float grow=clamp(uGrow*1.6-gSeed*.6,0.,1.)*clamp(s.x*1.5-gSeed*.5,0.,1.);',
    '  gLen=aRoot.w*grow; gDir=vec2(cos(aRoot.z),sin(aRoot.z)); gFall=s.y;',
    '  vec2 m=gRoot-uMouse.xy; float d=length(m)+.001;',
    '  float k=exp(-(d*d)/(uMouse.z*uMouse.z));',
    '  gPush=(m/d*.9+uMouseV)*k*(1.-step(.001,gFall));',
    '  float t=aStrip.x; vec2 p=at(t); vec2 q=at(t+.06); vec2 tan=normalize(q-p+vec2(1e-4));',
    '  float wd=aProp.z*(1.-t*.86);',
    '  p+=vec2(-tan.y,tan.x)*aStrip.y*wd*.5;',
    '  if(gFall>0.){',                       // firul taiat se roteste si cade
    '    float f=gFall; float a=f*(gSeed-.5)*9.; vec2 r=p-gRoot;',
    '    r=vec2(r.x*cos(a)-r.y*sin(a),r.x*sin(a)+r.y*cos(a));',
    '    float sp=.55+fract(gSeed*17.3)*.9;',
    '    p=gRoot+r+vec2((fract(gSeed*7.7)-.5)*150.*f+sin(f*7.+gSeed*20.)*12.*f,uFallH*f*f*sp-26.*f*(1.-f)*4.*fract(gSeed*3.1));',
    '  }',
    '  gl_Position=vec4(p/uRes*2.-1.,0.,1.); gl_Position.y*=-1.;',
    '  vec3 col=mix(uDark,uLight,clamp(aProp.y*.75+t*.45,0.,1.));',
    '  float al=smoothstep(0.,.08,grow)*(1.-smoothstep(.72,1.,gFall));',
    '  vCol=vec4(col,al);',
    '}'
  ].join('\n');

  var FS = [
    '#version 300 es',
    'precision mediump float; in vec4 vCol; out vec4 o;',
    'void main(){ o=vec4(vCol.rgb*vCol.a,vCol.a); }'
  ].join('\n');

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function hex(h) {
    var n = parseInt(h.slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }

  function shader(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  /* opt: canvas, paint(ctx,w,h) deseneaza forma, spacing (px intre fire), length, width,
          dark, light, wind, dpr, axis 'x' | 'y' sau pos(x, y) -> 0..1, groom (unghi de baza), mouseRadius */
  function Fur(opt) {
    this.o = opt;
    this.canvas = opt.canvas;
    var gl = this.gl = opt.canvas.getContext('webgl2', {
      alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance'
    });
    if (!gl) throw new Error('webgl2');
    this.grow = opt.grow == null ? 1 : opt.grow;
    this.wind = opt.wind == null ? 0.16 : opt.wind;
    this.mouse = [-9999, -9999];
    this.mv = [0, 0];
    this.cut = 9;                        // pozitia liniei, 0..1; peste 1 nimic nu e taiat
    this.cols = new Float32Array(COLS * 2);
    for (var i = 0; i < COLS; i++) this.cols[i * 2] = 1;
    this.count = 0;
    this.time = Math.random() * 20;
    this._init();
  }

  Fur.prototype._init = function () {
    var gl = this.gl, p = this.prog = gl.createProgram(), self = this;
    gl.attachShader(p, shader(gl, gl.VERTEX_SHADER, VS));
    gl.attachShader(p, shader(gl, gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    this.u = {};
    ['uRes', 'uTime', 'uWind', 'uGrow', 'uMouse', 'uMouseV', 'uFallH', 'uCol', 'uDark', 'uLight'].forEach(function (n) {
      self.u[n] = gl.getUniformLocation(p, n);
    });
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    var strip = [];
    for (var i = 0; i <= SEG; i++) strip.push(i / SEG, -1, i / SEG, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.inst = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
    for (var a = 1; a < 3; a++) {
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 32, (a - 1) * 16);
      gl.vertexAttribDivisor(a, 1);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.dead = true; });
  };

  /* Reconstruieste firele pentru dimensiunea curenta */
  Fur.prototype.build = function () {
    if (this.dead) return;
    var c = this.canvas, o = this.o, w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    var dpr = Math.min(window.devicePixelRatio || 1, o.dpr || 1.5);
    this.w = w; this.h = h;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);

    // masca formei, la jumatate de rezolutie
    var k = 0.5, mw = Math.ceil(w * k), mh = Math.ceil(h * k);
    var m = document.createElement('canvas'); m.width = mw; m.height = mh;
    var x = m.getContext('2d', { willReadFrequently: true });
    x.scale(k, k); x.fillStyle = '#fff';
    o.paint(x, w, h);
    var A = x.getImageData(0, 0, mw, mh).data;

    // varianta neclara: din panta ei aflam unde e marginea si incotro pleaca firele
    var B = 6, bw = Math.ceil(mw / B) + 2, bh = Math.ceil(mh / B) + 2, L = new Float32Array(bw * bh), i, j;
    for (j = 0; j < mh; j++) for (i = 0; i < mw; i++) L[((j / B | 0) + 1) * bw + (i / B | 0) + 1] += A[(j * mw + i) * 4 + 3] / 255 / (B * B);
    for (var pass = 0; pass < 2; pass++) {
      var N = new Float32Array(L.length);
      for (j = 1; j < bh - 1; j++) for (i = 1; i < bw - 1; i++) {
        var q = j * bw + i;
        N[q] = (L[q] * 4 + (L[q - 1] + L[q + 1] + L[q - bw] + L[q + bw]) * 2 + L[q - bw - 1] + L[q - bw + 1] + L[q + bw - 1] + L[q + bw + 1]) / 16;
      }
      L = N;
    }
    function soft(px, py) {
      var gx = Math.max(0, Math.min(bw - 2, px * k / B + 0.5)), gy = Math.max(0, Math.min(bh - 2, py * k / B + 0.5));
      var ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy, q = iy * bw + ix;
      return (L[q] * (1 - fx) + L[q + 1] * fx) * (1 - fy) + (L[q + bw] * (1 - fx) + L[q + bw + 1] * fx) * fy;
    }

    var S = o.spacing, out = [], y, xx, groom = o.groom == null ? Math.PI * 0.62 : o.groom;
    var vertical = o.axis === 'y';
    // de jos in sus, ca firele de sus sa cada peste cele de jos
    for (y = h; y > -S; y -= S) for (xx = -S; xx < w; xx += S) {
      var rx = xx + Math.random() * S, ry = y + Math.random() * S;
      var ax = rx * k | 0, ay = ry * k | 0;
      if (ax < 0 || ay < 0 || ax >= mw || ay >= mh || A[(ay * mw + ax) * 4 + 3] < 128) continue;
      var e = 7, gx = soft(rx + e, ry) - soft(rx - e, ry), gy = soft(rx, ry + e) - soft(rx, ry - e);
      var g = Math.hypot(gx, gy), edge = Math.min(1, g * 2.2);
      var n = Math.sin(rx * 0.013 + ry * 0.021) * 0.55 + Math.sin(rx * 0.031 - ry * 0.017) * 0.35;
      var gd = groom + n, dx = Math.cos(gd) * (1.05 - edge), dy = Math.sin(gd) * (1.05 - edge);
      if (g > 1e-4) { dx -= gx / g * edge * 1.15; dy -= gy / g * edge * 1.15; }
      var ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.7;
      var seed = Math.random();
      var len = o.length * (0.8 + edge * 0.2) * (0.55 + Math.random() * 0.75) * (seed > 0.985 ? 1.7 : 1);
      var ton = Math.pow(Math.random(), 0.8);
      if (g > 1e-4) ton *= 1 - edge * clamp01(0.3 - (gx * 0.55 + gy * 0.83) / g * 0.85) * 0.95;
      var pos = o.pos ? o.pos(rx, ry) : vertical ? ry / h : rx / w;
      out.push(rx, ry, ang, len, seed, ton, o.width * (0.7 + Math.random() * 0.7), pos + (Math.random() - 0.5) * 0.012);
    }
    this.count = out.length / 8;
    var gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
    this.draw(0);
  };

  /* Linia de taiere: tot ce are pozitia > cut cade, restul creste la loc */
  Fur.prototype._step = function (dt) {
    var c = this.cols, cut = this.cut, busy = false;
    for (var i = 0; i < COLS; i++) {
      var p = i / (COLS - 1), off = p > cut, a = c[i * 2], f = c[i * 2 + 1];
      if (off) {
        if (a > 0 && f < 1) { f = Math.min(1, f + dt / 1.15); busy = true; if (f >= 1) a = 0; }
      } else {
        if (f > 0) { f = 0; a = 0; }
        if (a < 1) { a = Math.min(1, a + dt / 0.7); busy = true; }
      }
      c[i * 2] = a; c[i * 2 + 1] = f;
    }
    return busy;
  };

  /* Aseaza direct starea finala, fara animatie (pentru miscare redusa) */
  Fur.prototype.fixeaza = function (cut) {
    this.cut = cut;
    for (var i = 0; i < COLS; i++) { this.cols[i * 2] = i / (COLS - 1) > cut ? 0 : 1; this.cols[i * 2 + 1] = 0; }
    this.draw(0);
  };

  Fur.prototype.draw = function (dt) {
    if (this.dead || !this.count) return;
    var gl = this.gl, u = this.u, o = this.o;
    dt = Math.min(dt || 0, 0.05);
    this.time += dt;
    this._step(dt);
    this.mv[0] *= 0.9; this.mv[1] *= 0.9;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog);
    gl.bindVertexArray(this.vao);
    gl.uniform2f(u.uRes, this.w, this.h);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1f(u.uWind, this.wind);
    gl.uniform1f(u.uGrow, this.grow);
    gl.uniform3f(u.uMouse, this.mouse[0], this.mouse[1], o.mouseRadius || 90);
    gl.uniform2f(u.uMouseV, this.mv[0], this.mv[1]);
    gl.uniform1f(u.uFallH, o.fall || this.h * 0.8);
    gl.uniform2fv(u.uCol, this.cols);
    var d = o._d || (o._d = hex(o.dark)), l = o._l || (o._l = hex(o.light));
    gl.uniform3f(u.uDark, d[0], d[1], d[2]);
    gl.uniform3f(u.uLight, l[0], l[1], l[2]);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, this.count);
  };

  Fur.prototype.point = function (x, y, vx, vy) {
    this.mouse[0] = x; this.mouse[1] = y;
    var c = function (v) { return Math.max(-1.6, Math.min(1.6, v)); };
    this.mv[0] = c(this.mv[0] + vx * 0.02); this.mv[1] = c(this.mv[1] + vy * 0.02);
  };

  window.Fur = Fur;
})();
