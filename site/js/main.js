/* Wild Rabbit Barbershop: comportamentul paginii. Fara biblioteci. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var calm = doc.classList.contains('calm');
  var portret = matchMedia('(max-width:860px) and (orientation:portrait)');
  var mic = matchMedia('(max-width:860px)');
  var fin = matchMedia('(hover:hover) and (pointer:fine)').matches;
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', function () { location.reload(); });

  /* ---------- bucla: ruleaza doar cat e nevoie ---------- */
  var pasi = [], peMasura = [], cerut = false, treazPana = 0, ultim = 0, y = window.scrollY;
  function treaz(ms) {
    treazPana = Math.max(treazPana, performance.now() + (ms || 250));
    if (!cerut) { cerut = true; ultim = 0; requestAnimationFrame(cadru); }
  }
  function cadru(t) {
    var dt = ultim ? Math.min((t - ultim) / 1000, 0.05) : 0.016;
    ultim = t; y = window.scrollY;
    var viu = false;
    for (var i = 0; i < pasi.length; i++) if (pasi[i](dt, t)) viu = true;
    if (viu || t < treazPana) requestAnimationFrame(cadru); else cerut = false;
  }
  addEventListener('scroll', function () { treaz(300); }, { passive: true });
  function topul(el) { return el.getBoundingClientRect().top + window.scrollY; }

  /* ---------- program: deschis sau inchis acum ---------- */
  var ORAR = {
    botanica: [[10, 22], [10, 22], [10, 22], [10, 22], [10, 22], [10, 22], [10, 22]],
    telecentru: [[10, 18], [10, 20], [10, 20], [10, 20], [10, 20], [10, 20], [10, 20]]   // duminica prima
  };
  function acum() {
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Chisinau', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { zi: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), h: +p.hour + p.minute / 60 };
  }
  function stare(salon, t) {
    var o = ORAR[salon][t.zi], m = ORAR[salon][(t.zi + 1) % 7];
    if (t.h >= o[0] && t.h < o[1]) return { deschis: true, text: 'Deschis acum, până la ' + o[1] + ':00' };
    if (t.h < o[0]) return { deschis: false, text: 'Închis acum, deschidem azi la ' + o[0] + ':00' };
    return { deschis: false, text: 'Închis acum, deschidem mâine la ' + m[0] + ':00' };
  }
  function programul() {
    try {
      var t = acum();
      $$('[data-stare]').forEach(function (el) { $('span', el).textContent = stare(el.dataset.stare, t).text; });
      $$('[data-stare-lunga]').forEach(function (el) {
        var s = stare(el.dataset.stareLunga, t);
        el.textContent = s.text; el.classList.toggle('deschis', s.deschis);
      });
    } catch (e) { /* ramane programul scris in pagina */ }
  }
  programul();
  setInterval(programul, 60000);

  /* ---------- hero: linia care tunde ---------- */
  var hero = $('.hero'), pin = $('#heroPin'), brici = $('#brici'), indiciu = $('#indiciu');
  var taie = $$('[data-taie]', pin), lasa = $$('[data-lasa]', pin), adapt = $$('[data-adapt]');
  var W = 1, H = 1, K = 0.16, T = 1, vert = false, taietura = 1.02, heroSus = 0, heroLung = 1, fata = 0.5;
  var blana = null, urechi = [], heroViu = true, cadre = [], redus = 0;

  // pozitia pe axa taieturii, 0..1, pentru un punct din hero
  function poz(px, py) { return vert ? (py + K * px) / T : (px + K * py) / T; }

  function trage(c) {
    var a = c * T, p, q, b;
    if (vert) {
      b = a - K * W;
      p = 'polygon(0 ' + a + 'px,' + W + 'px ' + b + 'px,' + W + 'px ' + (H + 200) + 'px,0 ' + (H + 200) + 'px)';
      q = 'polygon(0 -99px,' + W + 'px -99px,' + W + 'px ' + b + 'px,0 ' + a + 'px)';
      brici.style.transform = 'translate(0,' + a + 'px) rotate(' + (-Math.atan(K)) + 'rad)';
    } else {
      b = a - K * H;
      p = 'polygon(' + a + 'px 0,' + (W + 400) + 'px 0,' + (W + 400) + 'px ' + H + 'px,' + b + 'px ' + H + 'px)';
      q = 'polygon(-99px 0,' + a + 'px 0,' + b + 'px ' + H + 'px,-99px ' + H + 'px)';
      brici.style.transform = 'translate(' + a + 'px,0) rotate(' + Math.atan(K) + 'rad)';
    }
    taie.forEach(function (e) { e.style.clipPath = p; });
    lasa.forEach(function (e) { e.style.clipPath = q; });
    brici.style.visibility = c > -0.02 && c < 1.01 ? 'visible' : 'hidden';
  }

  // drumul liniei: intra, incetineste pe fata, iese
  function drum(q) {
    var f = fata, k = [[0, 0.992], [0.04, 0.985], [0.4, f + 0.03], [0.58, f - 0.03], [0.94, -0.03], [1, -0.03]];
    for (var i = 1; i < k.length; i++) if (q <= k[i][0]) {
      var u = (q - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
      return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * u;
    }
    return -0.03;
  }

  function vopseste(svgs, canvas) {
    return function (x) {
      var r = canvas.getBoundingClientRect();
      svgs().forEach(function (p) {
        var m = p.getScreenCTM();
        if (!m || !p.ownerSVGElement.clientWidth) return;
        x.save(); x.transform(m.a, m.b, m.c, m.d, m.e - r.left, m.f - r.top);
        x.fill(new Path2D(p.getAttribute('d'))); x.restore();
      });
    };
  }

  function faraBlana(zona) { zona.classList.add('fara-blana'); }

  function pornesteHero() {
    var tel = mic.matches;
    try {
      var cb = $('#blana');
      blana = new Fur({
        canvas: cb, paint: vopseste(function () { return $$('.cuvinte--wild path', pin); }, cb),
        pos: function (rx, ry) { return poz(rx, ry + H - cb.clientHeight); },
        spacing: tel ? 2.2 : 2.7, length: tel ? 11 : 17, width: tel ? 1.5 : 2,
        dark: '#7d7367', light: '#fffefb', dpr: tel ? 1.75 : 1.5, mouseRadius: tel ? 70 : 120, grow: calm ? 1 : 0, wind: 0.13
      });
      $$('.ureche', pin).forEach(function (u, i) {
        var c = $('canvas', u);
        var f = new Fur({
          canvas: c, paint: vopseste(function () { return [$('.u-plin', u)]; }, c),
          pos: function (rx, ry) { return poz(rx + f.ox, ry + f.oy); },
          spacing: tel ? 2 : 2.7, length: tel ? 10 : 18, width: tel ? 1.4 : 1.9, dark: '#6f665b', light: '#fffdf8',
          dpr: tel ? 1.75 : 1.5, groom: -Math.PI / 2 + (i ? 0.25 : -0.25), fall: 420, mouseRadius: 90, grow: calm ? 1 : 0, wind: 0.1
        });
        f.ox = f.oy = 0;
        urechi.push({ el: u, fur: f, a: 0, v: 0, tinta: 0, sus: calm ? 0 : 1, vs: 0, semn: i ? 1 : -1 });
      });
    } catch (e) { blana = null; urechi = $$('.ureche', pin).map(function (u, i) { return { el: u, fur: null, a: 0, v: 0, tinta: 0, sus: calm ? 0 : 1, vs: 0, semn: i ? 1 : -1 }; }); faraBlana(pin); }
  }

  function masoaraHero() {
    var r = pin.getBoundingClientRect(), nw = pin.clientWidth, nh = pin.clientHeight;
    vert = portret.matches; K = vert ? 0.13 : 0.16;
    var schimbat = nw !== W || Math.abs(nh - H) > 1;
    W = nw; H = nh; T = vert ? H + K * W : W + K * H;
    var o = $('.om', pin).getBoundingClientRect();
    fata = vert ? poz(W / 2, o.top - r.top + o.height * 0.42) : poz(o.left - r.left + o.width / 2, o.top - r.top + o.height * 0.5);
    heroSus = topul(hero); heroLung = Math.max(1, hero.offsetHeight - H);
    if (schimbat && blana) {
      blana.build();
      urechi.forEach(function (u) {
        var t = u.el.style.transform; u.el.style.transform = 'none';
        var c = u.fur.canvas.getBoundingClientRect(), p = pin.getBoundingClientRect();
        u.fur.ox = c.left - p.left; u.fur.oy = c.top - p.top;
        u.fur.build(); u.el.style.transform = t;
      });
    }
    if (calm) { taietura = fata; trage(taietura); if (blana) [blana].concat(urechi.map(function (u) { return u.fur; })).forEach(function (f) { f.fixeaza(taietura); }); urechi.forEach(function (u) { u.el.style.transform = 'none'; }); }
    adapteaza();
  }

  // antetul si textele isi schimba culoarea dupa ce e sub ele
  var cap = $('#cap'), teme = $$('[data-tema]'), inHero = null;
  var bara = $('meta[name=theme-color]'), culori = { negru: '#0c0b0a', alb: '#f4f2ed', morcov: '#ff4713' }, temaBara = 'morcov';
  function adapteaza() {
    var hr = hero.getBoundingClientRect(), peste = hr.bottom > 38;
    if (peste !== inHero) { inHero = peste; cap.classList.toggle('in-hero', peste); cap.classList.toggle('plin', !peste); }
    var tema = null;
    if (!peste) {
      for (var i = 0; i < teme.length; i++) {
        var b = teme[i].getBoundingClientRect();
        if (b.top <= 38 && b.bottom > 38) { tema = teme[i].dataset.tema; break; }
      }
      tema = tema || 'negru';
      cap.style.setProperty('--cap-f', 'var(--' + tema + ')');
    }
    // bara de stare a telefonului ia culoarea de sub ea
    var tb = tema || (vert && taietura * T < 30 ? 'negru' : 'morcov');
    if (tb !== temaBara) { temaBara = tb; bara.content = culori[tb]; }
    adapt.forEach(function (e) {
      var t = tema || 'morcov';
      if (peste) {
        var r = e.getBoundingClientRect();
        if (poz(r.left + r.width / 2, r.top + r.height / 2 - hr.top - Math.max(0, Math.min(y - heroSus, heroLung))) > taietura) t = 'negru';
      }
      if (e.dataset.t !== t) e.dataset.t = t;
    });
  }

  var mx = -9999, my = -9999, urmTic = 3.2, timp = 0, crestere = calm ? 1 : 0, tremur = 0;
  function pasHero(dt, t) {
    if (!heroViu || calm) return false;
    timp += dt;
    var q = clamp((y - heroSus) / heroLung, 0, 1), tinta = drum(q);
    taietura += (tinta - taietura) * (1 - Math.exp(-dt * 14));
    if (Math.abs(tinta - taietura) < 0.0004) taietura = tinta;
    trage(taietura); adapteaza();
    indiciu.classList.toggle('stins', q > 0.03);
    // intrarea: urechile duc, blana le urmeaza
    if (timp > 0.12) crestere = Math.min(1, crestere + dt / 1.5);
    var g = 1 - Math.pow(1 - crestere, 2.2);
    if (timp > urmTic) { tremur = 1; urmTic = timp + 5 + Math.random() * 3; var cine = urechi[Math.random() * 2 | 0]; if (cine) cine.v += cine.semn * 95; }
    for (var i = 0; i < urechi.length; i++) {
      var u = urechi[i];
      if (timp > 0.12 + i * 0.07) { u.vs += ((0 - u.sus) * 120 - u.vs * 13) * dt; u.sus += u.vs * dt; }
      u.v += ((u.tinta - u.a) * 130 - u.v * 11) * dt; u.a += u.v * dt;
      u.el.style.transform = 'translateY(' + (u.sus * 46).toFixed(2) + '%) rotate(' + u.a.toFixed(3) + 'deg)';
      if (u.fur) { u.fur.grow = g; u.fur.cut = taietura; u.fur.draw(dt); }
    }
    if (blana) {
      blana.grow = g; blana.cut = taietura; blana.draw(dt);
      // daca telefonul nu tine pasul, rarim firele o data sau de doua ori
      if (dt > 0 && timp > 0.6 && redus < 2) {
        cadre.push(dt);
        if (cadre.length >= 45) {
          var med = cadre.slice().sort()[22]; cadre = [];
          if (med > 0.029) {
            redus++;
            [blana].concat(urechi.map(function (u) { return u.fur; })).forEach(function (f) { f.o.spacing *= 1.45; f.o.width *= 1.3; f.o.dpr = 1; f.build(); });
          }
        }
      }
    }
    return true;
  }
  if (fin && !calm) pin.addEventListener('pointermove', function (e) {
    var r = pin.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, dx = mx < -999 ? 0 : px - mx, dy = mx < -999 ? 0 : py - my;
    mx = px; my = py;
    if (blana) blana.point(px, py - (H - blana.canvas.clientHeight), dx, dy);
    urechi.forEach(function (u) {
      u.tinta = clamp((px / W - 0.44) * 11, -6, 6);
      if (u.fur) u.fur.point(px - u.fur.ox, py - u.fur.oy, dx, dy);
    });
  }, { passive: true });
  pin.addEventListener('pointerleave', function () { mx = -9999; if (blana) blana.point(-9999, -9999, 0, 0); urechi.forEach(function (u) { u.tinta = 0; if (u.fur) u.fur.point(-9999, -9999, 0, 0); }); });

  pornesteHero(); peMasura.push(masoaraHero); pasi.push(pasHero);
  new IntersectionObserver(function (e) { heroViu = e[0].isIntersecting; if (heroViu) treaz(); }).observe(hero);

  /* ---------- antet: se ascunde la coborare ---------- */
  var ultimY = y;
  pasi.push(function () {
    if (!heroViu) adapteaza();
    var d = y - ultimY;
    if (Math.abs(d) > 6) { cap.classList.toggle('sus', d > 0 && !heroViu && !meniu.classList.contains('deschis')); ultimY = y; }
    return false;
  });

  /* ---------- meniu mobil ---------- */
  var meniu = $('#meniu'), btnM = $('#meniuBtn'), restul = [$('main'), $('footer'), $('.salt')];
  function meniul(da, focus) {
    meniu.classList.toggle('deschis', da);
    meniu.inert = !da;
    restul.forEach(function (e) { e.inert = da; });
    btnM.setAttribute('aria-expanded', da);
    $('span', btnM).textContent = da ? 'Închide' : 'Meniu';
    doc.style.overflow = da ? 'hidden' : '';
    cap.classList.toggle('meniu-d', da);
    if (!da && focus) btnM.focus();
  }
  btnM.addEventListener('click', function () { meniul(!meniu.classList.contains('deschis')); });
  meniu.addEventListener('click', function (e) { if (e.target.closest('a[href^="#"]')) meniul(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && meniu.classList.contains('deschis')) meniul(false, true); });
  mic.addEventListener('change', function () { if (!mic.matches) meniul(false); });

  /* ---------- despre: fraza se aprinde cuvant cu cuvant ---------- */
  var fraza = $('[data-cuvinte]'), cuv = [];
  if (!calm) {
    var text = fraza.textContent.trim().split(/\s+/);
    fraza.setAttribute('aria-label', text.join(' ')); fraza.setAttribute('role', 'heading'); fraza.setAttribute('aria-level', '2');
    fraza.textContent = '';
    text.forEach(function (c, i) {
      var s = document.createElement('span'); s.textContent = c; s.setAttribute('aria-hidden', 'true');
      if (i) fraza.append(' '); fraza.append(s); cuv.push(s);
    });
    pasi.push(function () {
      var r = fraza.getBoundingClientRect(), h = innerHeight;
      if (r.top > h * 1.1 || r.bottom < -h) return false;
      var p = clamp((h * 0.86 - r.top) / (r.height + h * 0.3), 0, 1), n = Math.ceil(p * (cuv.length + 1));
      cuv.forEach(function (s, i) { s.classList.toggle('da', i < n); });
      return false;
    });
    $$('[data-plimba]').forEach(function (el) {
      var f = +el.dataset.plimba;
      pasi.push(function () {
        var r = el.parentNode.getBoundingClientRect();
        if (r.top > innerHeight || r.bottom < 0) return false;
        el.style.transform = 'translateY(' + ((innerHeight / 2 - (r.top + r.height / 2)) * -f).toFixed(1) + 'px)';
        return false;
      });
    });
  }

  /* ---------- servicii: Top sau Grand ---------- */
  var CINE = { top: 'La Botanica, Top Barber sunt Vadim și Adriana.', grand: 'La Botanica, Grand Barber sunt Iulian și Dima.' };
  function cifre(b, v) {
    var vechi = b.textContent;
    if (vechi === v) return;
    b.textContent = '';
    v.split('').forEach(function (c, i) {
      var w = document.createElement('span'), s = document.createElement('span');
      w.className = 'cifra'; s.textContent = c; w.append(s); b.append(w);
      if (!calm && vechi[i] !== c) s.animate([{ transform: 'translateY(-105%)' }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.23,1,.32,1)' });
    });
  }
  $$('.nivel input').forEach(function (r) {
    r.addEventListener('change', function () {
      var n = r.value;
      $$('.rand').forEach(function (l) { cifre($('b', l), $('b', l).dataset[n]); var t = $('.rand-timp', l); t.textContent = t.dataset[n]; });
      $('.nivel-cine').textContent = CINE[n];
    });
  });

  /* fotografia din golul dintre nume si durata: urca si coboara dupa cursor, fara sa acopere textul */
  if (fin && !calm) (function () {
    var cutie = $('#pozaCursor'), img = $('img', cutie), lista = $('.lista'), mx = 0, ax = 0, ty = 0, cy = 0, gol = 0, da = false;
    function cutia(e) { var g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }
    function masoaraGol() {
      var st = 0, dr = innerWidth;
      $$('.rand').forEach(function (r) { st = Math.max(st, $('.rand-nume', r).offsetLeft + cutia($('.rand-nume', r)).width); dr = Math.min(dr, cutia($('.rand-timp', r)).left); });
      st += innerWidth * 0.022; gol = (st + dr) / 2;
      cutie.style.width = Math.min(innerWidth * 0.17, dr - st - 8).toFixed(0) + 'px';
    }
    lista.addEventListener('pointerover', function (e) {
      var r = e.target.closest('.rand'); if (!r) return;
      if (img.getAttribute('src') !== r.dataset.poza) img.src = r.dataset.poza;
    });
    lista.addEventListener('pointerenter', function (e) {
      $$('.rand').forEach(function (r) { new Image().src = r.dataset.poza; });
      masoaraGol(); mx = ax = e.clientX; cy = ty = e.clientY; da = true; cutie.classList.add('da'); treaz();
    });
    lista.addEventListener('pointermove', function (e) { mx = e.clientX; ty = e.clientY; treaz(500); }, { passive: true });
    lista.addEventListener('pointerleave', function () { da = false; cutie.classList.remove('da'); });
    pasi.push(function (dt) {
      if (!da && Math.abs(ty - cy) < 0.5) return false;
      var k = 1 - Math.exp(-dt * 9); ax += (mx - ax) * k; cy += (ty - cy) * k;
      cutie.style.transform = 'translate(' + gol.toFixed(1) + 'px,' + cy.toFixed(1) + 'px) rotate(' + clamp((mx - ax) * 0.03 + (ty - cy) * 0.04, -7, 7).toFixed(2) + 'deg)';
      return da;
    });
  })();

  /* ---------- lookbook: derulare orizontala ---------- */
  var look = $('#lookbook'), sina = $('#lookSina'), pieptan = $('#pieptan'), pozeLk = $$('.lk img', sina), lkSus = 0, lkLung = 0, lkX = 0, lat = false, centre = [];
  peMasura.push(function () {
    lat = !mic.matches && !calm;
    if (lat) {
      sina.style.transform = 'none'; sina.scrollLeft = 0;
      lkLung = Math.max(0, sina.offsetWidth - innerWidth);
      look.style.height = (lkLung + $('.look-pin').offsetHeight) + 'px';
      centre = pozeLk.map(function (i) { var r = i.parentNode.getBoundingClientRect(); return r.left + r.width / 2; });
      lkSus = topul(look); sina.removeAttribute('tabindex');
      sina.style.transform = 'translate3d(' + (-lkX) + 'px,0,0)';
    } else {
      look.style.height = ''; sina.style.transform = ''; sina.tabIndex = 0;
      pozeLk.forEach(function (i) { i.style.transform = ''; });
    }
  });
  pasi.push(function (dt) {
    if (!lat || y < lkSus - innerHeight || y > lkSus + lkLung + innerHeight) return false;
    var t = clamp(y - lkSus, 0, lkLung);
    lkX += (t - lkX) * (1 - Math.exp(-dt * 13));
    if (Math.abs(t - lkX) < 0.3) lkX = t;
    sina.style.transform = 'translate3d(' + (-lkX).toFixed(1) + 'px,0,0)';
    pieptan.style.setProperty('--p', (lkX / lkLung).toFixed(4));
    pozeLk.forEach(function (i, n) { i.style.transform = 'translateX(' + clamp((centre[n] - lkX - innerWidth / 2) / innerWidth * -9, -6, 6).toFixed(2) + '%)'; });
    return lkX !== t;
  });
  sina.addEventListener('scroll', function () {
    if (!lat) pieptan.style.setProperty('--p', (sina.scrollLeft / Math.max(1, sina.scrollWidth - sina.clientWidth)).toFixed(4));
  }, { passive: true });
  // cu Tab, o legatura din galerie trebuie sa fie vizibila
  sina.addEventListener('focusin', function () { if (lat) sina.parentNode.scrollLeft = 0; });

  /* ---------- echipa: nume care se intind ---------- */
  (function () {
    var corp = $('#echipaCorp'), art = $$('.om-echipa', corp), lista = document.createElement('div'), activ = 0, ceas;
    lista.className = 'nume'; lista.setAttribute('role', 'tablist'); lista.setAttribute('aria-label', 'Barberii noștri');
    if (!mic.matches) lista.setAttribute('aria-orientation', 'vertical');
    var but = art.map(function (a, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = a.dataset.nume; b.id = 't-' + a.id;
      b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', a.id);
      a.setAttribute('role', 'tabpanel'); a.setAttribute('aria-labelledby', b.id);
      b.addEventListener('click', function () { alege(i); });
      lista.append(b); return b;
    });
    corp.prepend(lista);
    function alege(n, rapid) {
      corp.classList.toggle('rapid', !!rapid);
      if (n !== activ) { art.forEach(function (a) { a.classList.remove('pleaca'); }); art[activ].classList.add('pleaca'); art[activ].classList.remove('activ'); }
      activ = n; art[n].classList.remove('pleaca'); art[n].classList.add('activ');
      but.forEach(function (b, i) { b.setAttribute('aria-selected', i === n); b.tabIndex = i === n ? 0 : -1; });
      clearTimeout(ceas);
      ceas = setTimeout(function () { art.forEach(function (a) { a.classList.remove('pleaca'); }); }, rapid ? 0 : 650);
    }
    lista.addEventListener('keydown', function (e) {
      var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], n = e.key === 'Home' ? 0 : e.key === 'End' ? art.length - 1 : d ? (activ + d + art.length) % art.length : -1;
      if (n < 0) return;
      e.preventDefault(); alege(n, true); but[n].focus();
    });
    alege(0, true);
  })();

  /* ---------- atmosfera: fasii ca pe pelerina ---------- */
  if (!calm) (function () {
    var sec = $('#atmosfera'), im = $$('.atm-img', sec), tx = $$('.atm-text > *', sec), sus = 0, lung = 1, ult = [-1, -1], text = -1;
    peMasura.push(function () { sus = topul(sec); lung = Math.max(1, sec.offsetHeight - innerHeight); ult = [-1, -1]; });
    function fasii(p) {
      if (p <= 0) return 'inset(0 100% 0 0)';
      if (p >= 1) return 'none';
      var w = sec.clientWidth, h = innerHeight, n = mic.matches ? 7 : 13, s = (w + h * 0.35) / n, d = '';
      for (var i = 0; i < n; i++) {
        var x = i * s, l = s * clamp(p * 1.7 - i / n * 0.7, 0, 1) + 0.6;
        if (l > 0.7) d += 'M' + x.toFixed(1) + ' 0h' + l.toFixed(1) + 'l' + (-h * 0.35).toFixed(1) + ' ' + h + 'h' + (-l).toFixed(1) + 'z';
      }
      return d ? 'path("' + d + '")' : 'inset(0 100% 0 0)';
    }
    pasi.push(function () {
      if (y < sus - innerHeight || y > sus + lung + innerHeight) return false;
      var p = clamp((y - sus) / lung, 0, 1);
      [[0.2, 0.42], [0.6, 0.82]].forEach(function (z, i) {
        var q = clamp((p - z[0]) / (z[1] - z[0]), 0, 1);
        if (q !== ult[i]) { ult[i] = q; im[i + 1].style.clipPath = fasii(q); }
      });
      var a = y < sus - innerHeight * 0.45 ? -1 : p < 0.16 ? 0 : p < 0.36 ? 1 : p < 0.68 ? 2 : 3;
      if (a !== text) { text = a; tx.forEach(function (e, i) { e.classList.toggle('da', i === a); }); }
      return false;
    });
  })();

  /* ---------- programare: salon, barber, calendar ---------- */
  var LOC = {
    botanica: { baza: 'https://n802082.alteg.io/company/753943/personal/', oameni: [['Dima', 'Grand Barber', '2226572', 'la Dima'], ['Vadim', 'Top Barber', '2666500', 'la Vadim'], ['Adriana', 'Top Barber', '3045001', 'la Adriana']] },
    telecentru: { baza: 'https://n745031.alteg.io/company/701420/personal/', oameni: [['Iulian Boss', 'Grand Barber', '2669214', 'la Iulian Boss']] }
  };
  var fisa = $('#fisa'), barberi = $('#barberi'), mergi = $('#mergi');
  function deseneaza(salon) {
    barberi.textContent = '';
    [['Oricare', 'care e liber', '', '']].concat(LOC[salon].oameni).forEach(function (o, i) {
      var l = document.createElement('label'), r = document.createElement('input'), s = document.createElement('span'), b = document.createElement('b'), m = document.createElement('small');
      r.type = 'radio'; r.name = 'barber'; r.value = o[2]; r.dataset.la = o[3]; r.checked = !i;
      b.textContent = o[0]; m.textContent = o[1]; s.append(b, m); l.append(r, s); barberi.append(l);
    });
  }
  function leaga() {
    var salon = fisa.elements.salon.value, r = $('input[name=barber]:checked', fisa), id = r ? r.value : '';
    mergi.href = LOC[salon].baza + 'menu?o=' + (id ? 'm' + id : '');
    $('span', mergi).textContent = 'Vezi orele libere ' + (r && r.dataset.la ? r.dataset.la : salon === 'botanica' ? 'la Botanica' : 'la Telecentru');
  }
  fisa.addEventListener('change', function (e) { if (e.target.name === 'salon') deseneaza(e.target.value); leaga(); });
  fisa.addEventListener('submit', function (e) { e.preventDefault(); window.open(mergi.href, '_blank', 'noopener'); });
  deseneaza(fisa.elements.salon.value); leaga();

  /* ---------- contact: harta si adresele se arata una pe alta ---------- */
  $$('.salon').forEach(function (s) {
    var ac = $('.ac[data-salon=' + s.dataset.salon + ']');
    s.addEventListener('pointerenter', function () { ac.classList.add('da'); });
    s.addEventListener('pointerleave', function () { ac.classList.remove('da'); });
    s.addEventListener('focusin', function () { ac.classList.add('da'); });
    s.addEventListener('focusout', function () { ac.classList.remove('da'); });
  });

  /* ---------- jos: parul creste la loc ---------- */
  (function () {
    var nume = $('#josNume'), c = $('canvas', nume), f = null, viu = false, cr = calm ? 1 : 0, lw = 0, gx = null, gy = 0;
    function porneste() {
      try {
        f = new Fur({
          canvas: c, paint: vopseste(function () { return $$('path', nume); }, c), spacing: mic.matches ? 2.3 : 2.8, length: mic.matches ? 9 : 15,
          width: mic.matches ? 1.5 : 2, dark: '#7d7367', light: '#fffefb', dpr: mic.matches ? 1.75 : 1.4, mouseRadius: 130, grow: cr, wind: 0.14
        });
        lw = 0; masoara();
      } catch (e) { faraBlana(nume); f = { dead: true }; }
    }
    function masoara() { if (f && !f.dead && nume.clientWidth !== lw) { lw = nume.clientWidth; f.build(); } }
    peMasura.push(masoara);
    new IntersectionObserver(function (e) { viu = e[0].isIntersecting; if (viu) { if (!f) porneste(); treaz(); } }, { rootMargin: '200px' }).observe(nume);
    pasi.push(function (dt) {
      if (!viu || !f || f.dead) return false;
      if (calm) return false;
      var r = nume.getBoundingClientRect(), tinta = clamp((innerHeight * 1.02 - r.top) / Math.min(r.height * 1.1, innerHeight * 0.6), 0, 1);
      if (y + innerHeight > doc.scrollHeight - 4) tinta = 1;
      cr += (tinta - cr) * (1 - Math.exp(-dt * 3.2)); f.grow = cr; f.draw(dt);
      return true;
    });
    if (fin && !calm) $('#jos').addEventListener('pointermove', function (e) {
      if (!f || f.dead) return;
      var r = c.getBoundingClientRect(), a = e.clientX - r.left, b = e.clientY - r.top;
      f.point(a, b, gx == null ? 0 : a - gx, gx == null ? 0 : b - gy); gx = a; gy = b;
    }, { passive: true });
  })();

  /* ---------- butoane magnetice ---------- */
  if (fin && !calm) $$('[data-magnet]').forEach(function (b) {
    var x = 0, z = 0, vx = 0, vz = 0, tx = 0, tz = 0, viu = false;
    addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect(), dx = e.clientX - (r.left - x + r.width / 2), dy = e.clientY - (r.top - z + r.height / 2);
      var aproape = Math.abs(dx) < r.width / 2 + 46 && Math.abs(dy) < r.height / 2 + 46;
      tx = aproape ? clamp(dx * 0.16, -16, 16) : 0; tz = aproape ? clamp(dy * 0.26, -12, 12) : 0;
      if (aproape || viu) { viu = true; treaz(); }
    }, { passive: true });
    pasi.push(function (dt) {
      if (!viu) return false;
      vx += ((tx - x) * 170 - vx * 17) * dt; vz += ((tz - z) * 170 - vz * 17) * dt; x += vx * dt; z += vz * dt;
      if (!tx && !tz && Math.abs(x) + Math.abs(z) + Math.abs(vx) + Math.abs(vz) < 0.1) { x = z = vx = vz = 0; viu = false; b.style.translate = ''; return false; }
      b.style.translate = x.toFixed(2) + 'px ' + z.toFixed(2) + 'px';
      return true;
    });
  });

  /* ---------- masuratori si pornire ---------- */
  var lw = 0, lh = 0;
  function masoara() { peMasura.forEach(function (f) { f(); }); treaz(400); }
  function laMarime() {
    // pe telefon bara browserului schimba doar inaltimea: nu reconstruim nimic
    if (innerWidth === lw && Math.abs(innerHeight - lh) < 140) return;
    lw = innerWidth; lh = innerHeight; masoara();
  }
  var cm; addEventListener('resize', function () { clearTimeout(cm); cm = setTimeout(laMarime, 120); });
  lw = innerWidth; lh = innerHeight; masoara();
  requestAnimationFrame(function () { urechi.forEach(function (u) { u.el.classList.add('gata'); }); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(masoara);
  addEventListener('load', function () {
    masoara();
    if (location.hash.length > 1) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView({ behavior: 'instant' }); }
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) treaz(); });
})();
