/* Progress Today Play: engine. Host authority state machine, big screen, player phone UI, demo bots. */
(function () {
  'use strict';
  var T = window.PTTransport;
  /* Colours are CSS variables so every look (data-look on <html>) can restyle them. */
  var COL = ['var(--a0)', 'var(--a1)', 'var(--a2)', 'var(--a3)'];
  var ROOMC = ['var(--a0)', 'var(--a1)', 'var(--a2)', 'var(--a3)', 'var(--a4)', 'var(--a5)'];
  function ink(c) { var m = /^var\(--a(\d)\)$/.exec(c || ''); return m ? 'var(--a' + m[1] + 't)' : 'var(--gtx)'; }
  function txc(c) { var m = /^var\(--a(\d)\)$/.exec(c || ''); return m ? 'var(--a' + m[1] + 'x)' : (c || 'var(--tx)'); }
  /* ---------- looks ---------- */
  var LOOKS = [
    { id: 'gamenight', name: 'Game night', d: 'Violet glow, floating shapes', f: 'Chakra+Petch:wght@600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800', bg: '#120a35' },
    { id: 'glow', name: 'Glow', d: 'Glossy MemoPad dark', f: 'Dosis:wght@500;600;700&family=Poppins:wght@600;700;800', bg: '#0c0c0f' },
    { id: 'neon', name: 'Neon silk', d: 'Blue and pink ribbons', f: 'Outfit:wght@500;600;700;800', bg: '#070a1a' },
    { id: 'pearl', name: 'Pearl day', d: 'Light glass for bright rooms', f: 'Plus+Jakarta+Sans:wght@500;600;700;800', bg: '#F3F4F7' },
    { id: 'chrome', name: 'Liquid chrome', d: 'Graphite, silver, one lime', f: 'Sora:wght@600;700;800&family=Manrope:wght@500;600;700', bg: '#16181c' },
    { id: 'cards', name: 'Living cards', d: 'Warm stacked glass cards', f: 'Bricolage+Grotesque:wght@600;700;800&family=DM+Sans:wght@500;600;700', bg: '#15110e' },
    { id: 'sunset', name: 'Lofi sunset', d: 'Coral, amber and teal dusk', f: 'Fredoka:wght@500;600;700&family=Nunito:wght@500;600;700;800', bg: '#1a2f33' }];
  var lookFonts = {};
  function lookById(k) { for (var i = 0; i < LOOKS.length; i++) if (LOOKS[i].id === k) return LOOKS[i]; return null; }
  function loadLookFont(k) {
    var l = lookById(k); if (!l || lookFonts[k] || k === 'gamenight') return;
    lookFonts[k] = 1; var el = document.createElement('link'); el.rel = 'stylesheet';
    el.href = 'https://fonts.googleapis.com/css2?family=' + l.f + '&display=swap'; document.head.appendChild(el);
  }
  var lsLook = { get: function () { try { return localStorage.getItem('ptplay_look'); } catch (e) { return null; } }, set: function (v) { try { localStorage.setItem('ptplay_look', v); } catch (e) { } } };
  function curLook() { return document.documentElement.getAttribute('data-look') || 'gamenight'; }
  function applyLook(k, save) {
    var l = lookById(k); if (!l) return false;
    loadLookFont(k);
    if (curLook() !== k) document.documentElement.setAttribute('data-look', k);
    var mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute('content', l.bg);
    if (save) lsLook.set(k);
    return true;
  }
  (function initLook() { var u = null; try { u = new URLSearchParams(location.search).get('look'); } catch (e) { } if (!applyLook(u)) applyLook(lsLook.get()) || applyLook('gamenight'); })();
  function cssVar(n) { try { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#fff'; } catch (e) { return '#fff'; } }
  var REACT = ['👏', '🔥', '😂', '❤️', '😮'];
  var GLY = ['<circle cx="12" cy="12" r="7"/>', '<rect x="3" y="8.5" width="18" height="7" rx="3.5"/>',
    '<circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" stroke-width="3.5"/>',
    '<path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z"/>'];
  var MODES = [
    { id: 'solo', name: 'Everyone', d: 'One big leaderboard' },
    { id: 'team', name: 'Teams', d: 'Fair even when uneven' },
    { id: 'room', name: 'Room vs room', d: 'Halls, classes, online' },
    { id: 'duel', name: 'Head to head', d: '1 v 1 every round' },
    { id: 'last', name: 'Last one standing', d: 'Miss and you\'re out' }];
  var TL = { mc: 'Multiple choice', tf: 'True or false', poll: 'Poll', slider: 'Slider', cloud: 'Word cloud', order: 'Put in order', tug: 'Tug of war', buzz: 'Buzzer round',
    clock: 'Stop the clock', hold: 'Hold it', react: 'Reaction', catch: 'Colour catch', rps: 'Rock paper scissors', count: 'Count it' };
  /* phone-as-remote party games: timing is measured ON the phone (performance.now) and sent as a result */
  var PARTY = { clock: 1, hold: 1, react: 1, catch: 1, rps: 1, count: 1 };
  function isParty(q) { return !!(q && PARTY[q.type || q.ty]); }
  var STC = ['Pink', 'Orange', 'Mint', 'White'], SHP = ['Circle', 'Triangle', 'Square', 'Star'], RPSE = ['✊', '✋', '✌️'], RPSN = ['Rock', 'Paper', 'Scissors'];
  var CATCH_FL = 1700, CATCH_GAP = 700, RPS_PICK = 5000, RPS_SHOW = 2800;
  function rpsOut(a, b) { if (a == null || a < 0) return 0; if (b == null || b < 0) return 1; return a === b ? .5 : (a - b + 3) % 3 === 1 ? 1 : 0; }
  var SHPD = ['<circle cx="50" cy="50" r="46"/>', '<path d="M50 5 97 92H3z"/>', '<rect x="7" y="7" width="86" height="86" rx="6"/>', '<path d="M50 3l13.8 30.4 33.2 3.6-24.8 22.4 7 32.6L50 75.3 20.8 92l7-32.6L3 37l33.2-3.6z"/>'];
  function shp(i) { return '<svg viewBox="0 0 100 100" aria-hidden="true">' + SHPD[i] + '</svg>'; }
  /* catch flash: colour word in another ink, or (shapes variant, colour-blind friendly) a shape with another shape's name on it */
  function stroopHTML(w, ink, sh, sm) { return sh ? '<div class="shpf' + (sm ? ' sm' : '') + '" data-ink="' + ink + '">' + shp(ink) + '<span>' + SHP[w] + '</span></div>' : '<div class="stroop' + (sm ? ' sm' : '') + '" data-ink="' + ink + '" style="color:var(--st' + ink + ')">' + STC[w] + '</div>'; }
  function wdTxt(x) { x = x || [0, 0]; return plural(x[0], 'win') + (x[1] ? ' · ' + plural(x[1], 'draw') : ''); }
  function deco(on) { document.documentElement.toggleAttribute('data-deco', !!on); }
  function secs(ms) { return (ms / 1000).toFixed(2); }
  function vib(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) { } }
  var TALK = ['Turn to a partner: why might someone pick a different answer?', 'What would you say to a friend who got this wrong?',
    'Where might this show up in real life this week?', 'Hands up if that surprised you. Why?', 'What is one thing you would add to the answer?'];
  var CHEER = ['Shake it off, the next one is yours.', 'Good thinking. Stay with it.', 'Every answer teaches you something.', 'Close call. Keep going.'];
  var BOTN = 'Amara Leo Isla Oliver Freya Arjun Ruby Kai Poppy Zain Maisie Theo Aisha Harry Evie Kofi Grace Finn Priya Alfie Sienna Jacob Layla Reuben Imogen Yusuf Chloe Ellis Nia Callum Hana Oscar Esme Rhys Zara Tomasz Orla Dev Millie Jayden Ffion Samir Bea Lewis'.split(' ');
  var WORDS = ['kind', 'honest', 'funny', 'loyal', 'listens', 'trust', 'caring', 'brave', 'respect', 'kind', 'trust', 'patient', 'fun', 'calm', 'honest', 'supportive'];
  var BAD = ['fuck', 'shit', 'cunt', 'bitch', 'dick', 'cock', 'piss', 'wank', 'twat', 'bastard', 'slut', 'whore', 'nigg', 'fag', 'prick', 'tits', 'arse', 'rape', 'nazi', 'porn'];
  var TEAMN = ['Sparks', 'Comets', 'Waves', 'Peaks'];

  /* ---------- utils ---------- */
  function $(r, s) { return r.querySelector(s); }
  function $$(r, s) { return Array.prototype.slice.call(r.querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fmt(n) { return Math.round(n || 0).toLocaleString('en-GB'); }
  function ordn(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function uid() { var c = 'abcdefghjkmnpqrstuvwxyz23456789', o = ''; for (var i = 0; i < 10; i++) o += c[rnd(31)]; return o; }
  var ss = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } } };
  function glyph(i) { return '<svg class="gl" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + GLY[i % 4] + '</svg>'; }
  function badge(i) { return '<span class="badge" style="--c:' + COL[i] + ';--ct:' + ink(COL[i]) + '">' + 'ABCD'[i] + glyph(i) + '</span>'; }
  function isBad(s) { s = String(s).toLowerCase().replace(/[^a-z]/g, ''); return BAD.some(function (b) { return s.indexOf(b) >= 0; }); }
  function cleanName(n) { n = String(n || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); if (!n || isBad(n)) n = 'Player'; return n; }
  function toast(msg) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2400); }
  function after2(f) { requestAnimationFrame(function () { requestAnimationFrame(f); }); }
  function animTo(r) { after2(function () { $$(r, '[data-w]').forEach(function (e) { e.style.width = e.dataset.w; }); $$(r, '[data-h]').forEach(function (e) { e.style.height = e.dataset.h; }); $$(r, '[data-top]').forEach(function (e) { e.style.top = e.dataset.top; }); }); }
  function tfOpts() { return ['True', 'False']; }
  function plural(n, w) { return fmt(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function isScored(q) { return q.type === 'mc' || q.type === 'tf' || q.type === 'order' || (q.type === 'slider' && q.answer != null) || isParty(q); }
  function copyText(text) {
    function fb() { try { var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; } }
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { return true; }, fb); } catch (e) { }
    return Promise.resolve(fb());
  }
  var Snd = {
    on: false, ctx: null,
    beep: function (f, d, type, v) {
      if (!this.on) return;
      try {
        this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
        var c = this.ctx, o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine'; o.frequency.value = f || 660; g.gain.setValueAtTime(v || .06, c.currentTime);
        g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + (d || .08)); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + (d || .08) + .02);
      } catch (e) { }
    },
    chord: function () { var s = this; [523, 659, 784].forEach(function (f, i) { setTimeout(function () { s.beep(f, .3, 'triangle', .05); }, i * 90); }); }
  };
  var reduced = false; try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
  function okQ(q) {
    if (!q || !TL[q.type]) return false;
    var o = q.options, n = o && o.length;
    switch (q.type) {
      case 'mc': return n >= 2 && n <= 4 && q.answer >= 0 && q.answer < n;
      case 'poll': return n >= 2 && n <= 4;
      case 'tf': return typeof q.answer === 'boolean';
      case 'slider': return typeof q.min === 'number' && typeof q.max === 'number' && q.max > q.min;
      case 'order': return q.items && q.items.length >= 2 && q.items.length <= 5;
      case 'clock': case 'hold': return typeof q.target === 'number' && q.target >= .5 && q.target <= 30;
      case 'count': return typeof q.min === 'number' && typeof q.max === 'number' && q.max > q.min && q.max <= 120;
      default: return typeof q.q === 'string';
    }
  }
  var TAGS = { 'pshe: emotions': 'PSHE', 'pshe: relationships': 'PSHE', 'careers and productivity': 'Careers', 'financial education': 'Money', 'leadership and student voice': 'Leadership', 'general knowledge': 'Quiz', 'icebreakers': 'Icebreaker', 'game night': 'Party' };
  function shortTag(p) { var t = p.tag || p.topic || 'Pack'; return TAGS[t.toLowerCase()] || t; }
  function packs() {
    return (Array.isArray(window.PT_PACKS) ? window.PT_PACKS : []).map(function (p) {
      if (!p || !Array.isArray(p.questions)) return null;
      var qs = p.questions.filter(okQ); if (qs.length < p.questions.length && window.console) console.warn('PT Play: skipped ' + (p.questions.length - qs.length) + ' invalid question(s) in ' + p.id);
      return qs.length ? Object.assign({}, p, { questions: qs }) : null;
    }).filter(Boolean);
  }

  /* ---------- home ---------- */
  var pendingCode = '';
  function Home(app) {
    deco(1);
    app.innerHTML = '<div class="home"><div class="logo"><i></i>Progress Today Play</div>' +
      '<h1>Game night,<br><span>live.</span></h1>' +
      '<p class="q">Your phone is the remote.</p>' +
      '<div class="cards"><div class="card glass"><h2>Host</h2><p class="q">Put it on the big screen.</p><button class="btn big" data-a="host">Host a game</button></div>' +
      '<div class="card glass"><h2>Join</h2><input class="codein" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="Game code" aria-label="Game code"><button class="btn big ghost" data-a="join">Join</button></div></div>' +
      '<div class="hst"><span class="tag">Connecting…</span></div></div>';
    var inp = $(app, '.codein');
    function join() { var c = inp.value.replace(/\D/g, ''); if (c.length !== 6) { toast('Enter the 6-digit code from the big screen'); return; } pendingCode = c; location.hash = '#join'; }
    app.onclick = function (e) { var b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'host') location.hash = '#host'; else join(); };
    inp.onkeydown = function (e) { if (e.key === 'Enter') join(); };
    T.ready.then(function (l) { var h = $(app, '.hst'); if (h) h.innerHTML = l ? '<span class="tag live">Live</span>' : '<span class="tag demo">Demo with practice players</span>'; });
    return { destroy: function () { app.onclick = null; } };
  }

  /* ---------- bots (demo) ---------- */
  function Bots(code, n, getG, saved) {
    var timers = new Set(), ivs = new Set(), conn = null, lastKey = '', dead = false;
    var g = getG(), ng = g.grp.length;
    var w = []; for (var i = 0; i < ng; i++) w.push(1 / Math.pow(i + 1, 1.2));
    var wsum = w.reduce(function (a, b) { return a + b; }, 0);
    function pickG() { var r = Math.random() * wsum; for (var i = 0; i < ng; i++) { r -= w[i]; if (r <= 0) return i; } return ng - 1; }
    var list = saved || shuffle(BOTN).slice(0, n).map(function (nm) { return { id: 'bot' + uid(), name: nm, skill: .5 + Math.random() * .42, g: ng ? pickG() : -1 }; });
    var byJn = {};
    function later(f, ms) { var t = setTimeout(function () { timers.delete(t); if (!dead) f(); }, ms); timers.add(t); }
    function send(m) { if (conn && !dead) conn.send(m); }
    T.openDemo(code, 'bots', onMsg).then(function (c) {
      conn = c;
      list.forEach(function (b, i) { b.jn = uid(); byJn[b.jn] = b; later(function () { send({ t: 'join', id: b.id, jn: b.jn, name: b.name, team: b.g, room: b.g }); }, saved ? 50 + rnd(300) : 500 + i * (3000 / n) + rnd(400)); });
    });
    function onMsg(m) {
      if (!m) return;
      if (m.t === 'welcome' && byJn[m.jn]) { byJn[m.jn].slot = m.sl; return; }
      if (m.t !== 'state') return;
      var s = m.s, key = s.ph + ':' + s.qi + ':' + (s.rd ? 1 : 0);
      if (s.ph === 'question' && s.fl && s.fl[1]) catchFlash(s);
      if (s.ph === 'question' && s.rp && s.rp[1] === 0) rpsThrow(s);
      if (key === lastKey) return; lastKey = key;
      if (s.ph === 'question' && !s.rd) act(s);
      if (s.ph === 'reveal' || s.ph === 'podium') list.forEach(function (b) { if (Math.random() < .3) later(function () { send({ t: 'react', id: b.id, e: rnd(5) }); }, 300 + rnd(3500)); });
    }
    function players(s) { return list.filter(function (b) { return !(s.sp && !s.sp.some(function (x) { return x[0] === b.slot; })); }); }
    var seenFl = '', seenRp = '';
    function catchFlash(s) {
      var k = s.qi + ':' + s.fl[0]; if (k === seenFl) return; seenFl = k;
      players(s).forEach(function (b) {
        if (b.catQ !== s.qi) { b.catQ = s.qi; b.cat = []; }
        if (Math.random() < .12) return; // missed it
        var c = Math.random() < b.skill + .05 ? s.fl[3] : (s.fl[3] + 1 + rnd(3)) % 4, ms = Math.round(430 + (1 - b.skill) * 700 + rnd(320)), fk = s.fl[0];
        later(function () { b.cat[fk] = [c, ms]; send({ t: 'answer', id: b.id, q: s.qi, a: b.cat.slice() }); }, ms);
      });
    }
    function rpsThrow(s) {
      var k = s.qi + ':' + s.rp[0]; if (k === seenRp) return; seenRp = k;
      players(s).forEach(function (b) { later(function () { send({ t: 'answer', id: b.id, q: s.qi, a: [s.rp[0], rnd(3)] }); }, 500 + rnd(2600)); });
    }
    function act(s) {
      var G = getG(); if (!G) return;
      var q = G.qs[s.qi], lim = s.lf, qi = s.qi;
      list.forEach(function (b) {
        var ok = Math.random() < b.skill, d = Math.min(lim - 500, lim * (.12 + Math.random() * .55 * (1.25 - b.skill)));
        var spot = s.sp && !s.sp.some(function (x) { return x[0] === b.slot; });
        function ans(a) { later(function () { send({ t: 'answer', id: b.id, q: qi, a: a }); }, Math.max(600, d)); }
        if (spot) return ans(rnd(2));
        switch (q.type) {
          case 'mc': ans(ok ? q.answer : (q.answer + 1 + rnd(q.options.length - 1)) % q.options.length); break;
          case 'tf': ans(ok === !!q.answer ? 0 : 1); break;
          case 'poll': ans(Math.min(q.options.length - 1, Math.floor(Math.pow(Math.random(), 1.4) * q.options.length))); break;
          case 'slider': {
            var R = q.max - q.min, v;
            if (q.answer != null) v = ok ? q.answer + (Math.random() - .5) * 2 * (q.tolerance != null ? q.tolerance : R * .05) : q.min + Math.random() * R;
            else v = q.min + R * (.2 + Math.random() * .6);
            ans(Math.round(Math.max(q.min, Math.min(q.max, v)))); break;
          }
          case 'cloud': ans(WORDS[rnd(WORDS.length)]); break;
          case 'order': { var perm = G.perm, nn = q.items.length, right = []; for (var k = 0; k < nn; k++) right.push(perm.indexOf(k)); ans(ok ? right : shuffle(right)); break; }
          case 'tug': {
            var end = Date.now() + lim, pace = 2 + b.skill * 4;
            later(function () { var iv = setInterval(function () { if (dead || Date.now() > end) { clearInterval(iv); ivs.delete(iv); return; } send({ t: 'tap', id: b.id, n: Math.max(1, Math.round((pace + Math.random() * 2 - 1) * 1.6)) }); }, 1000); ivs.add(iv); }, 300 + rnd(900));
            break;
          }
          case 'buzz': if (Math.random() < .35) later(function () { send({ t: 'buzz', id: b.id }); }, 900 + rnd(4000)); break;
          case 'clock': case 'hold': {
            /* misses of roughly 0.05-0.6 s, better players closer */
            var tg = G.pty.tg, err = (Math.random() * 2 - 1) * (50 + (1 - b.skill) * 1100), v = Math.max(300, Math.round(tg + err)), sd = 400 + rnd(3200);
            later(function () { send({ t: 'answer', id: b.id, q: qi, a: v }); }, sd + v); break;
          }
          case 'react': {
            var gd = G.pty.gd, fs = Math.random() < .07, rt = Math.round(220 + (1 - b.skill) * 380 * Math.random() + rnd(60));
            later(function () { send({ t: 'answer', id: b.id, q: qi, a: fs ? -1 : rt }); }, fs ? 400 + rnd(Math.max(200, gd - 500)) : gd + rt); break;
          }
          case 'count': {
            var n = G.pty.n, gz = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
            later(function () { send({ t: 'answer', id: b.id, q: qi, a: Math.max(1, Math.round(n + gz * n * .35 * (1.3 - b.skill))) }); }, 2600 + rnd(5000)); break;
          }
        }
      });
    }
    return { list: list, stop: function () { dead = true; timers.forEach(clearTimeout); ivs.forEach(clearInterval); if (conn) conn.close(); } };
  }

  /* ---------- host ---------- */
  function Host(app) {
    var PK = packs(), READMS = 4000, SAVEK = 'ptplay_host', saveT = 0;
    var S = { step: 'pack', pack: 0, mode: 'solo', more: false, calm: null, shapes: false, tmul: 1, nt: 2, teams: TEAMN.slice(), rooms: ['Hall', 'Room 12', 'Online'], bots: 18, phone: true };
    var G = null, conn = null, live = false, bots = null, phone = null, tickT = 0, hbT = 0, pushT = 0, dead = false, lastLobby = 0, armed = null, endArm = 0, peek = false;
    app.innerHTML = '<div class="host"><header class="hbar"><div class="logo"><i></i>Progress Today Play</div><span class="q htl"></span><span class="sp"></span>' +
      '<span class="hcode"></span><span class="cnt"></span><span class="tag hbadge">Connecting…</span></header>' +
      '<main class="hmain"><section class="stage"></section><aside class="phonewrap" hidden><span class="lbl">Play along on this phone</span><div class="phone"></div></aside></main>' +
      '<footer class="ctrl"></footer><aside class="drawer glass" hidden role="dialog" aria-label="Players"></aside></div>';
    var stage = $(app, '.stage'), ctrl = $(app, '.ctrl'), pw = $(app, '.phonewrap'), dw = $(app, '.drawer'), drawerOpen = false;
    function setBadge() { var b = $(app, '.hbadge'); b.className = 'tag hbadge ' + (live ? 'live' : 'demo'); b.textContent = live ? 'Live' : 'Demo'; }
    var ready = false, saved = loadSaved();
    T.ready.then(function (l) { if (dead) return; ready = true; live = l; setBadge(); if (!G) renderSetup(); });
    renderSetup();

    /* ---- setup ---- */
    function renderSetup() {
      stage.className = 'stage'; pw.hidden = true; deco(0);
      var h = '<div class="setup' + (S.step === 'mode' && !saved ? ' mstep' : '') + '">';
      if (saved) {
        var sg = saved.G, sp = sg.ph === 'lobby' ? 'in the lobby' : sg.ph === 'podium' ? 'on the final results' : 'on round ' + (sg.qi + 1) + ' of ' + sg.qs.length;
        stage.innerHTML = '<div class="center resume"><span class="tag">Game in progress</span><h2>Resume game ' + sg.code.slice(0, 3) + ' ' + sg.code.slice(3) + '?</h2><p class="q">' + esc(sg.pack.title) + ' · ' + plural(sg.order.length, 'player') + ' · ' + sp + '</p>' +
          '<div class="foot"><button class="btn ghost" data-a="fresh">Start new</button><button class="btn big" data-a="resume"' + (ready ? '' : ' disabled') + '>Resume</button></div></div>';
        ctrl.innerHTML = '<button class="btn ghost sm" data-a="exit">Home</button><span class="sp"></span><span class="hint">' + (!ready ? 'Checking connection…' : live ? 'Live: phones reconnect by themselves.' : 'Demo mode') + '</span>';
        return;
      }
      if (S.step === 'pack') {
        var card = function (p, i) {
          var party = p.questions.some(isParty);
          return '<button class="pack glass' + (party ? ' party' : '') + (i === S.pack ? ' on' : '') + '" data-a="pack" data-i="' + i + '"><span class="tag">' + esc(shortTag(p)) + '</span><h3>' + esc(p.title) + '</h3><span class="q blurb">' + esc(p.blurb || '') + '</span><span class="meta"><span class="tag">' + p.questions.length + ' rounds</span>' + (p.minutes ? '<span class="tag">' + esc(p.minutes) + ' min</span>' : '') + (p.calm ? '<span class="tag live">Calm</span>' : '') + '</span></button>';
        };
        var pI = [], qI = []; PK.forEach(function (p, i) { (p.questions.some(isParty) ? pI : qI).push(i); });
        h += '<h2>Pick a game</h2>' + (pI.length ? '<h3 class="prow">Party games <span>· your phone is the remote</span></h3><div class="packs">' + pI.map(function (i) { return card(PK[i], i); }).join('') + '</div>' : '') +
          (qI.length ? '<h3 class="prow">Quiz packs</h3><div class="packs">' + qI.map(function (i) { return card(PK[i], i); }).join('') + '</div>' : '');
        if (!PK.length) h += '<p class="q">No packs found.</p>';
      } else {
        var p = PK[S.pack], calm = S.calm == null ? !!p.calm : S.calm;
        h += '<h2>' + esc(p.title) + '</h2><p class="q lead">How do you want to play?</p><div class="modes">' +
          MODES.map(function (m) { return '<button class="mode glass' + (m.id === S.mode ? ' on' : '') + '" data-a="mode" data-m="' + m.id + '"><b>' + m.name + '</b><span class="q">' + m.d + '</span></button>'; }).join('') + '</div>';
        if (S.mode === 'team') h += '<div class="inl"><span class="q">Teams</span><div class="seg">' + [2, 3, 4].map(function (n) { return '<button data-a="nt" data-n="' + n + '" class="' + (S.nt === n ? 'on' : '') + '">' + n + '</button>'; }).join('') + '</div></div>';
        if (S.mode === 'room') {
          h += '<div class="opt glass rooms"><h4>Rooms</h4>' + S.rooms.map(function (t, i) { return '<label class="grpin" style="color:' + txc(ROOMC[i]) + '"><i></i><input data-room="' + i + '" maxlength="16" value="' + esc(t) + '" aria-label="Room ' + (i + 1) + ' name">' + (S.rooms.length > 2 ? '<button class="btn ghost sm ico" data-a="rmroom" data-i="' + i + '" aria-label="Remove room">✕</button>' : '') + '</label>'; }).join('') +
            (S.rooms.length < 6 ? '<button class="btn ghost sm" data-a="addroom">Add a room</button>' : '') + '</div>';
        }
        h += '<button class="morebtn" data-a="more" aria-expanded="' + S.more + '">More options <span aria-hidden="true">' + (S.more ? '▴' : '▾') + '</span></button><div class="more"' + (S.more ? '' : ' hidden') + '><div class="opts">';
        if (S.mode === 'team') h += '<div class="opt glass"><h4>Team names</h4>' + S.teams.slice(0, S.nt).map(function (t, i) { return '<label class="grpin" style="color:' + txc(COL[i]) + '"><i></i><input data-team="' + i + '" maxlength="16" value="' + esc(t) + '" aria-label="Team ' + (i + 1) + ' name"></label>'; }).join('') + '</div>';
        h += '<div class="opt glass"><h4>Pace</h4><div class="seg">' + [.5, 1, 1.5, 2].map(function (m) { return '<button data-a="tmul" data-m="' + m + '" class="' + (S.tmul === m ? 'on' : '') + '">×' + m + '</button>'; }).join('') + '</div>' +
          '<button class="switch' + (calm ? ' on' : '') + '" data-a="calm"><span class="k"></span><span><b>Calm mode</b><br><span class="q">No speed points, no public ranks.</span></span></button>' +
          (p.questions.some(function (q) { return q.type === 'catch'; }) ? '<button class="switch' + (S.shapes || calm ? ' on' : '') + '" data-a="shapes"' + (calm ? ' disabled' : '') + '><span class="k"></span><span><b>Shapes in Colour catch</b><br><span class="q">Colour-blind friendly' + (calm ? ' (on in Calm mode)' : '') + '</span></span></button>' : '') + '</div>';
        if (!live && ready) h += '<div class="opt glass"><h4>Practice players</h4><input type="range" min="6" max="40" value="' + S.bots + '" data-bots aria-label="Number of practice players"><span class="q"><b class="nb">' + S.bots + '</b> practice players join</span></div>';
        h += '</div><div class="opt glass lookbox"><h4>Look</h4><div class="looks" role="radiogroup" aria-label="Screen look">' + LOOKS.map(function (l) {
          var on = l.id === curLook();
          return '<button class="look' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-a="look" data-k="' + l.id + '" data-look="' + l.id + '"><span class="mini"><s>Ready?</s><u>' +
            [0, 1, 2, 3].map(function (i) { return '<i style="--c:var(--a' + i + ');--ct:var(--a' + i + 't)">' + 'ABCD'[i] + '</i>'; }).join('') + '</u><em>Start</em></span><b>' + esc(l.name) + '</b></button>';
        }).join('') + '</div></div></div>';
        if (S.more) LOOKS.forEach(function (l) { loadLookFont(l.id); });
        h += '<div class="foot"><button class="btn ghost" data-a="back">Back</button><button class="btn big" data-a="open">Open lobby</button></div>';
      }
      stage.innerHTML = h + '</div>';
      $$(stage, '[data-team]').forEach(function (e) { e.oninput = function () { S.teams[+e.dataset.team] = e.value; }; });
      $$(stage, '[data-room]').forEach(function (e) { e.oninput = function () { S.rooms[+e.dataset.room] = e.value; }; });
      var r = $(stage, '[data-bots]'); if (r) r.oninput = function () { S.bots = +r.value; $(stage, '.nb').textContent = r.value; };
      ctrl.innerHTML = '<button class="btn ghost sm" data-a="exit">Home</button><span class="sp"></span><span class="hint">' + (!ready ? 'Checking connection…' : live ? 'Live: players join on their phones.' : 'Demo: practice players and a phone you can play on.') + '</span>';
    }

    /* ---- game core ---- */
    function P() { return Object.keys(G.P).map(function (k) { return G.P[k]; }); }
    function cq() { return G.qs[G.qi]; }
    function qText(q) { return q.type === 'tug' && !G.grp.length ? 'Fastest fingers: tap as fast as you can!' : q.type === 'catch' && G.shapes ? 'Tap the SHAPE you see, not the word' : q.q; }
    function count() { return G.order.length; }
    function inQ(p) { return p.from <= G.qi; }
    function actives() { return P().filter(function (p) { return !(G.mode === 'last' && p.out); }); }
    function left() { return G.reading ? G.limit : G.paused ? G.pauseLeft : Math.max(0, G.endAt - Date.now()); }
    function sorted() { return P().sort(function (a, b) { return b.score - a.score || b.nc - a.nc || a.name.localeCompare(b.name); }); }
    function ranks() { sorted().forEach(function (p, i) { p.prank = p.rank || i + 1; p.rank = i + 1; }); }
    function send(m) { if (conn && G) { m.hn = G.hn; conn.send(m); } }
    function push() { if (pushT) return; pushT = setTimeout(function () { pushT = 0; if (G) { send({ t: 'state', s: snap() }); save(); } }, 90); }
    /* ---- persistence: a host reload can resume the same game on the same channel ---- */
    function save() {
      if (!G) return;
      try { G.botList = bots ? bots.list.map(function (b) { return { id: b.id, name: b.name, skill: b.skill, g: b.g }; }) : G.botList; localStorage.setItem(SAVEK, JSON.stringify({ at: Date.now(), S: S, G: G })); } catch (e) { }
    }
    function saveSoon() { if (!saveT) saveT = setTimeout(function () { saveT = 0; save(); }, 400); }
    function unsave() { try { localStorage.removeItem(SAVEK); } catch (e) { } }
    function loadSaved() {
      try { var o = JSON.parse(localStorage.getItem(SAVEK) || 'null'); if (o && o.G && o.G.code && Date.now() - o.at < 3 * 3600e3 && o.G.ph !== 'podium') return o; } catch (e) { }
      unsave(); return null;
    }
    function resume() {
      var o = saved; saved = null; if (!o) return renderSetup();
      S = Object.assign(S, o.S); G = o.G;
      stage.innerHTML = '<div class="center"><div class="spinner"></div><p class="q">Reconnecting to game ' + esc(G.code) + '…</p></div>';
      connectGame(function () {
        var late = false;
        /* An open question carries on with the time it had left (endAt is absolute); a read phase restarts; a question
           whose time ran out while the host was away goes straight to its reveal. */
        if (G.ph === 'question') { if (G.reading) G.rdEnd = Date.now() + READMS; else if (!G.paused && G.endAt - Date.now() < 1000) late = true; }
        G.dirty = 1; render(); push();
        if (late) reveal();
        toast('Game resumed');
      });
    }
    function groupsFor() {
      if (S.mode === 'team') return S.teams.slice(0, S.nt).map(function (n, i) { return { name: (n || '').trim().slice(0, 16) || TEAMN[i], color: COL[i] }; });
      if (S.mode === 'room') return S.rooms.map(function (n) { return (n || '').trim().slice(0, 16); }).filter(Boolean).map(function (n, i) { return { name: n, color: ROOMC[i] }; });
      return [];
    }
    function openLobby() {
      var pack = PK[S.pack], code = String(100000 + rnd(900000));
      unsave();
      G = { code: code, hn: uid(), pack: pack, qs: pack.questions, mode: S.mode, calm: S.calm == null ? !!pack.calm : S.calm, shapes: S.shapes || (S.calm == null ? !!pack.calm : S.calm), tmul: S.tmul, ph: 'lobby', qi: -1, rn: 1, nslot: 0, P: {}, order: [], kicked: {}, ans: {}, taps: {}, bz: [], bzi: 0, words: {}, grp: groupsFor(), revived: false, spotNext: null, spot: null };
      G.grp.forEach(function (g) { g.score = 0; g.prev = 0; g.n = 0; });
      stage.innerHTML = '<div class="center"><div class="spinner"></div><p class="q">' + (ready ? 'Opening lobby…' : 'Connecting…') + '</p></div>';
      connectGame(function () { render(); push(); });
    }
    function connectGame(then) {
      var code = G.code;
      T.ready.then(function () { return T.open(code, 'host', onMsg); }).then(function (c) {
        if (dead || !G || G.code !== code) { c.close(); return; }
        conn = c; live = !!c.live; setBadge();
        if (!live) {
          bots = Bots(code, S.bots, function () { return G; }, G.botList);
          if (S.phone) showPhone();
        }
        hbT = setInterval(function () { if (G) { send({ t: 'state', s: snap() }); save(); } }, 2000);
        tickT = setInterval(tick, 100);
        then();
      });
    }
    function showPhone() {
      pw.hidden = false;
      G.phoneId = G.phoneId || 'you' + uid();
      phone = Player($(app, '.phone'), { code: G.code, embedded: true, id: G.phoneId, name: 'You' });
    }
    function clean() {
      drawer(false); clearInterval(hbT); clearInterval(tickT); hbT = tickT = 0;
      if (bots) bots.stop(); bots = null;
      if (phone) phone.destroy(); phone = null;
      if (conn) { send({ t: 'state', s: { c: G && G.code, ph: 'closed' } }); var c = conn; setTimeout(function () { c.close(); }, 300); } conn = null;
    }
    function uniq(n) {
      var taken = {}; P().forEach(function (p) { taken[p.name.toLowerCase()] = 1; });
      if (!taken[n.toLowerCase()]) return n;
      for (var i = 2; ; i++) { var s = String(i), c = n.slice(0, 14 - s.length) + s; if (!taken[c.toLowerCase()]) return c; }
    }
    function smallest() { var best = 0, bn = 1e9; G.grp.forEach(function (g, i) { var n = P().filter(function (p) { return p.g === i; }).length; if (n < bn) { bn = n; best = i; } }); return best; }
    /* Players send intents with their SECRET id (only the host hears the -up topic). Everything the host broadcasts
       uses the public slot number instead, and replies to a join/hello are keyed by the one-time join nonce. */
    function onMsg(m) {
      if (!m || !G || !m.id || typeof m.id !== 'string' || m.id.length > 16) return;
      var p = G.P[m.id], jn = typeof m.jn === 'string' ? m.jn.slice(0, 16) : '';
      if (p && G.qi >= 0 && m.t !== 'hello' && m.t !== 'leave') p.lastQ = G.qi;
      switch (m.t) {
        case 'hello': if (p) welcome(p, jn); else if (G.kicked[m.id] && jn) send({ t: 'kick', jn: jn }); push(); break;
        case 'join': join(m, jn); break;
        case 'answer': answer(m); break;
        case 'react': if (p && REACT[m.e]) floatReact(m.e); break;
        case 'tap': if (p && G.ph === 'question' && !G.reading && cq().type === 'tug' && inQ(p)) { G.taps[m.id] = (G.taps[m.id] || 0) + Math.max(0, Math.min(30, m.n | 0)); G.dirty = 1; } break;
        case 'buzz': if (p && G.ph === 'question' && !G.reading && cq().type === 'buzz' && inQ(p) && !(G.mode === 'last' && p.out) && G.bz.indexOf(m.id) < 0) { G.bz.push(m.id); Snd.beep(990, .15, 'square', .04); G.dirty = 1; push(); } break;
        case 'leave': if (p && G.ph === 'lobby') remove(m.id, false); break;
      }
    }
    function welcome(p, jn) { if (jn) send({ t: 'welcome', jn: jn, sl: p.slot, name: p.name, g: p.g }); }
    function join(m, jn) {
      if (G.kicked[m.id]) { if (jn) send({ t: 'kick', jn: jn }); return; }
      var p = G.P[m.id], ng = G.grp.length, gi = ng ? (G.mode === 'room' ? m.room : m.team) : -1;
      gi = typeof gi === 'number' && gi >= 0 && gi < ng ? gi : -1;
      if (!p) {
        if (count() >= 300) return;
        p = G.P[m.id] = { id: m.id, slot: ++G.nslot, lastQ: -1, name: uniq(cleanName(m.name)), g: ng ? (gi >= 0 ? gi : smallest()) : -1, score: 0, gain: 0, streak: 0, cor: -1, nc: 0, na: 0, out: false, w: 0, l: 0, rank: 0, prank: 0, from: G.ph === 'question' ? G.qi + 1 : (G.ph === 'lobby' ? 0 : G.qi + 1), at: Date.now() };
        if (G.ph === 'reveal' || G.ph === 'board') p.from = G.qi + 1;
        if (G.mode === 'last' && G.qi >= 0) p.out = true;
        G.order.push(m.id); Snd.beep(880, .06);
        if (G.ph === 'lobby') lobbyNames(); updCount();
      } else if (G.ph === 'lobby' && gi >= 0) { p.g = gi; lobbyNames(); }
      welcome(p, jn); push();
    }
    function remove(id, kick) {
      var p = G.P[id]; if (!p) return;
      delete G.P[id]; delete G.ans[id]; delete G.taps[id];
      G.order = G.order.filter(function (x) { return x !== id; });
      var bi = G.bz.indexOf(id); if (bi >= 0) { G.bz.splice(bi, 1); if (bi < G.bzi) G.bzi--; }
      if (kick) { G.kicked[id] = 1; send({ t: 'kick', sl: p.slot }); }
      lobbyNames(); updCount(); G.dirty = 1; push(); drawer();
      if (G.ph === 'question') allIn();
    }
    /* A player counts for team/room averages only if they were in the game for this question and their phone has sent
       something in the last 2 questions (a dead or abandoned phone should not drag a team down). */
    function absent(p) { return G.qi - p.from >= 1 && (p.lastQ == null ? -1 : p.lastQ) < G.qi - 1; }
    function counts(p) { return inQ(p) && !absent(p); }
    function allIn() {
      if (G.ph !== 'question' || G.reading) return;
      var t = cq().type; if (t === 'tug' || t === 'buzz' || t === 'catch' || t === 'rps') return;
      var need = actives().filter(inQ);
      if (need.length && need.every(function (p) { return G.ans[p.id]; })) setTimeout(reveal, 400);
    }
    function answer(m) {
      if (G.ph !== 'question' || G.reading || m.q !== G.qi) return;
      var p = G.P[m.id], q = cq(); if (!p || !inQ(p) || q.type === 'tug' || q.type === 'buzz') return;
      var a = m.a, spot = G.spot && G.spot.indexOf(m.id) < 0;
      if (!spot && (q.type === 'catch' || q.type === 'rps')) { partyMulti(p, q, a); return; }
      if (G.ans[m.id]) return;
      if (spot) { if (a !== 0 && a !== 1) return; }
      else switch (q.type) {
        case 'mc': case 'poll': if (!(a >= 0 && a < q.options.length && a % 1 === 0)) return; break;
        case 'tf': if (a !== 0 && a !== 1) return; break;
        case 'slider': a = Number(a); if (!isFinite(a)) return; a = Math.max(q.min, Math.min(q.max, a)); break;
        case 'cloud': a = String(a || '').toLowerCase().replace(/[^a-z0-9'\- \u00c0-\u024f]/g, '').trim().split(' ')[0].slice(0, 18); if (!a) return; if (isBad(a)) a = ''; break;
        case 'order': if (!Array.isArray(a) || a.length !== q.items.length) return; a = a.map(function (k) { return G.perm[k]; }); if (a.some(function (x) { return x == null; })) return; break;
        case 'clock': case 'hold': a = Math.round(Number(a)); if (!(a >= 50 && a <= 90000)) return; break;
        case 'react': a = Math.round(Number(a)); if (!isFinite(a)) return; if (a < 100) a = -1; if (a > 5000) return; break; /* < 100 ms is a guess, not a reaction */
        case 'count': a = Math.round(Number(a)); if (!(a >= 0 && a <= 999)) return; break;
      }
      G.ans[m.id] = { a: a, t: G.limit - left(), s: spot };
      /* cheap anti-cheat: flag superhuman reactions and dead-on clock scores for the CSV */
      if (q.type === 'react' && a >= 0 && a < 120) (p.chk = p.chk || []).push('R' + (G.qi + 1) + ' reaction ' + a + ' ms');
      if ((q.type === 'clock' || q.type === 'hold') && G.pty && Math.abs(a - G.pty.tg) < 5) (p.chk = p.chk || []).push('R' + (G.qi + 1) + ' perfect ' + secs(a) + ' s');
      if (q.type === 'cloud' && a) G.words[a] = (G.words[a] || 0) + 1;
      G.dirty = 1; saveSoon(); allIn();
    }
    function startQ(i) {
      var q = G.qs[i];
      G.qi = i; G.ans = {}; G.taps = {}; G.bz = []; G.bzi = 0; G.bzWin = null; G.bzWrong = []; G.words = {}; G.rv = null; G.lastSec = null; G.dirty = 1;
      G.limit = Math.round((q.type === 'tug' ? (q.seconds || q.time || 10) : (q.time || 20) * G.tmul) * 1000);
      G.endAt = Date.now() + G.limit; G.paused = false;
      /* read phase: the question alone for a few seconds before options and the timer (not for tap/buzz/word rounds) */
      G.reading = !(q.type === 'tug' || q.type === 'buzz' || q.type === 'cloud' || isParty(q)); G.rdEnd = Date.now() + READMS;
      G.pty = null; G.rpsPts = {}; G.rpsWD = {};
      if (isParty(q)) { G.pty = partyInit(q); G.limit = partyLimit(q); G.endAt = G.pty.t0 + G.limit; }
      G.perm = null;
      if (q.type === 'order') { var idx = q.items.map(function (_, k) { return k; }); do { G.perm = shuffle(idx); } while (q.items.length > 1 && G.perm.join() === idx.join()); }
      G.pairs = null; G.bye = null; G.spot = null;
      if (G.mode === 'duel' && isScored(q)) {
        var act = actives().filter(inQ);
        if (G.spotNext && G.spotNext.every(function (id) { return G.P[id]; })) { G.spot = G.spotNext; G.spotNext = null; }
        else {
          var ids = shuffle(act.map(function (p) { return p.id; })); G.pairs = [];
          for (var k = 0; k + 1 < ids.length; k += 2) G.pairs.push([ids[k], ids[k + 1]]);
          if (ids.length % 2) G.bye = ids[ids.length - 1];
        }
      }
      G.ph = 'question'; render(); push();
    }
    /* ================= party games (host side) ================= */
    function partyInit(q) {
      var o = { t0: Date.now() };
      if (q.type === 'clock' || q.type === 'hold') o.tg = Math.round(q.target * 1000);
      if (q.type === 'react') o.gd = 1500 + rnd(2500);
      if (q.type === 'count') {
        var mn = q.min, mx = q.max; o.n = mn + rnd(mx - mn + 1);
        /* jittered grid so dots never pile up */
        var cols = Math.ceil(Math.sqrt(o.n * 1.9)), rows = Math.ceil(o.n * 1.35 / cols) + 1, cells = [];
        for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) cells.push([r, c]);
        o.dots = shuffle(cells).slice(0, o.n).map(function (rc) { return [+((rc[1] + .2 + Math.random() * .6) / cols * 100).toFixed(1), +((rc[0] + .2 + Math.random() * .6) / rows * 100).toFixed(1), +(.7 + Math.random() * .6).toFixed(2), rnd(4)]; });
      }
      if (q.type === 'catch') { o.n = q.flashes || 5; o.seq = []; for (var k = 0; k < o.n; k++) { var w = rnd(4); o.seq.push([w, (w + 1 + rnd(3)) % 4]); } }
      if (q.type === 'catch') o.sh = G.shapes ? 1 : 0;
      if (q.type === 'rps') {
        o.j = 0; o.st = 0; o.until = o.t0 + RPS_PICK; o.hp = [rnd(3), rnd(3), rnd(3)]; o.res = [];
        /* Everyone / Last one standing: pair people up like duels; odd one out plays the screen */
        if (!G.grp.length && !G.pairs && !G.spot) { var pl = shuffle(actives().filter(inQ).map(function (p) { return p.id; })); o.prs = []; for (var k2 = 0; k2 + 1 < pl.length; k2 += 2) o.prs.push([pl[k2], pl[k2 + 1]]); o.bye = pl.length % 2 ? pl[pl.length - 1] : null; }
      }
      return o;
    }
    function partyLimit(q) {
      switch (q.type) {
        case 'react': return G.pty.gd + 4500;
        case 'catch': return G.pty.n * (CATCH_FL + CATCH_GAP) + CATCH_GAP + 900;
        case 'rps': return 3 * (RPS_PICK + RPS_SHOW);
        case 'count': return Math.round(Math.max(10, q.time || 15) * G.tmul * 1000);
        default: return Math.round((q.time || q.target + 8) * G.tmul * 1000);
      }
    }
    function flashAt(now) {
      var o = G.pty, per = CATCH_FL + CATCH_GAP, e = now - o.t0 - CATCH_GAP;
      if (e < 0) return { k: 0, on: false };
      var k = Math.floor(e / per), on = e - k * per < CATCH_FL;
      if (k >= o.n) return { k: o.n, on: false, done: e > (o.n - 1) * per + CATCH_FL + 900 };
      return { k: k, on: on, done: false };
    }
    function rpsPlayers() { return G.spot ? G.spot.map(function (id) { return G.P[id]; }).filter(Boolean) : actives().filter(inQ); }
    function rpsPick(p, j) { var A = G.ans[p.id]; return A && A.a && A.a[j] != null ? A.a[j] : -1; }
    function rpsAllPicked() { var j = G.pty.j, pl = rpsPlayers(); return pl.length > 0 && pl.every(function (p) { return rpsPick(p, j) >= 0; }); }
    function partyMulti(p, q, a) {
      /* catch: cumulative array of [colour, ms] per flash; rps: [throw, pick] */
      var o = G.pty, A = G.ans[p.id] || (G.ans[p.id] = { a: [], t: G.limit - left(), s: false }), fresh = !A.a.length;
      if (q.type === 'catch') {
        if (!Array.isArray(a)) return;
        var f = flashAt(Date.now());
        for (var k = 0; k < Math.min(o.n, a.length); k++) {
          var e = a[k]; if (!e || A.a[k] || k > f.k) continue;
          var c = e[0] | 0, ms = Math.round(Number(e[1])); if (c < 0 || c > 3 || !(ms >= 80 && ms <= CATCH_FL + 800)) continue;
          A.a[k] = [c, ms];
        }
      } else {
        if (!Array.isArray(a)) return;
        var j = a[0] | 0, c2 = a[1] | 0; if (j !== o.j || o.st !== 0 || c2 < 0 || c2 > 2 || A.a[j] != null) return;
        A.a[j] = c2;
      }
      p.lastQ = G.qi; G.dirty = 1; saveSoon();
      if (fresh || q.type === 'rps') push();
    }
    function rpsResolve() {
      var o = G.pty, j = o.j, r = { j: j };
      function add(p, v) { G.rpsPts[p.id] = (G.rpsPts[p.id] || 0) + v; var wd = G.rpsWD[p.id] || (G.rpsWD[p.id] = [0, 0]); if (v === 1) wd[0]++; else if (v === .5) wd[1]++; }
      if (G.grp.length) {
        var maj = G.grp.map(function (g, gi) {
          var c = [0, 0, 0]; P().forEach(function (p) { if (p.g === gi && inQ(p)) { var k = rpsPick(p, j); if (k >= 0) c[k]++; } });
          var mx = Math.max.apply(null, c); if (!mx) return -1; var top = [0, 1, 2].filter(function (k) { return c[k] === mx; }); return top[rnd(top.length)];
        });
        var out = maj.map(function (m, gi) { var s = 0, n = 0; maj.forEach(function (m2, gj) { if (gj !== gi && (m >= 0 || m2 >= 0)) { s += rpsOut(m, m2); n++; } }); return n ? s / n : 0; });
        P().forEach(function (p) { if (p.g >= 0 && inQ(p) && rpsPick(p, j) >= 0) add(p, out[p.g]); });
        r.gp = maj.map(function (m, gi) { return [m, Math.round(out[gi] * 100) / 100]; });
      } else if (G.pairs || G.spot || o.prs) {
        var prs = G.spot ? [G.spot] : G.pairs || o.prs, byeId = G.pairs ? G.bye : o.bye, seen = {}; r.opp = {};
        prs.forEach(function (pr) {
          var a = G.P[pr[0]], b = G.P[pr[1]]; if (!a || !b) return; seen[a.id] = seen[b.id] = 1;
          var pa = rpsPick(a, j), pb = rpsPick(b, j); add(a, rpsOut(pa, pb)); add(b, rpsOut(pb, pa)); r.opp[a.slot] = pb; r.opp[b.slot] = pa;
        });
        var by = byeId && G.P[byeId]; if (by) { seen[by.id] = 1; add(by, rpsOut(rpsPick(by, j), o.hp[j])); r.opp[by.slot] = o.hp[j]; }
        /* late joiners in Everyone mode play the screen too */
        if (o.prs) actives().filter(inQ).forEach(function (p) { if (!seen[p.id] && rpsPick(p, j) >= 0) { add(p, rpsOut(rpsPick(p, j), o.hp[j])); r.opp[p.slot] = o.hp[j]; } });
        r.hp = o.hp[j];
        var best = prs[0] && G.P[prs[0][0]] && G.P[prs[0][1]] ? [G.P[prs[0][0]].name, rpsPick(G.P[prs[0][0]], j), G.P[prs[0][1]].name, rpsPick(G.P[prs[0][1]], j)] : null;
        r.big = best;
      } else {
        var w = 0, d = 0, l = 0;
        actives().filter(inQ).forEach(function (p) { var k = rpsPick(p, j); if (k < 0) return; var v = rpsOut(k, o.hp[j]); add(p, v); if (v === 1) w++; else if (v) d++; else l++; });
        r.hp = o.hp[j]; r.wdl = [w, d, l];
      }
      o.res[j] = r;
    }
    function partyTick() {
      var q = cq(), o = G.pty, now = Date.now();
      if (q.type === 'catch') {
        var f = flashAt(now), k2 = f.k + (f.on ? 'on' : 'off');
        if (k2 !== o.fkey) { o.fkey = k2; o.cur = f; G.dirty = 1; partyDraw(); push(); }
        if (f.done) reveal();
        return true;
      }
      if (q.type === 'rps') {
        if (o.st === 0 && (now >= o.until || rpsAllPicked())) { rpsResolve(); o.st = 1; o.until = now + RPS_SHOW; G.dirty = 1; partyDraw(); push(); }
        else if (o.st === 1 && now >= o.until) { if (o.j >= 2) { reveal(); return true; } o.j++; o.st = 0; o.until = now + RPS_PICK; G.dirty = 1; partyDraw(); push(); }
        return true;
      }
      if (q.type === 'react' && !o.went && now >= o.t0 + o.gd) { o.went = 1; partyDraw(); }
      if (q.type === 'count' && !o.hid && now >= o.t0 + 2200) { o.hid = 1; G.dirty = 1; partyDraw(); push(); }
      return false;
    }
    function partyScore(q, rv, all) {
      var o = G.pty, t = q.type, got = [];
      all.filter(inQ).forEach(function (p) {
        var A = G.ans[p.id]; p.pv = null; p.pv2 = null; p.pl = 0; p.pm = Infinity; p.tie = 0; p.pt = A ? A.t : 0;
        if (A && A.s) return;
        var m = Infinity, g = 0, v = null;
        if (A) switch (t) {
          case 'clock': case 'hold': { var err = Math.abs(A.a - o.tg); v = A.a; m = err; g = 1000 * Math.max(0, 1 - err / Math.max(1500, o.tg * .35)); break; }
          case 'react': v = A.a; if (A.a >= 0) { m = A.a; g = 1000 * Math.max(.1, Math.min(1, 1 - (A.a - 160) / 900)); } break;
          case 'count': v = A.a; m = Math.abs(A.a - o.n); g = 1000 * Math.max(0, 1 - m / Math.max(4, o.n * .5)); break;
          case 'catch': { var c = 0, ms = 0; A.a.forEach(function (e, k) { if (e && e[0] === o.seq[k][1]) { c++; ms += e[1]; g += 200 * (1 - Math.min(1, e[1] / CATCH_FL) / 2); } }); v = c; p.pv2 = c ? Math.round(ms / c) : 0; m = c ? -c * 1e5 + ms / c : Infinity; break; }
          case 'rps': { var pts = G.rpsPts[p.id] || 0; v = pts; p.pv2 = G.rpsWD[p.id] || [0, 0]; m = -pts; g = 1000 * pts / 3; break; }
        }
        p.gain = G.calm ? (m === Infinity ? 0 : 500) : Math.round(g); p.pv = v; p.pm = m;
        if (m !== Infinity) got.push(p);
      });
      /* ties break by earliest submission; still tied = shared place ("=1st") */
      got.sort(function (a, b) { return a.pm - b.pm || a.pt - b.pt; });
      got.forEach(function (p, i) { var pr = got[i - 1]; if (pr && pr.pm === p.pm && pr.pt === p.pt) { p.pl = pr.pl; p.tie = pr.tie = 1; } else p.pl = i + 1; });
      var n = got.length, cut = G.mode === 'last' ? n - (n >= 2 ? Math.max(1, Math.floor(n / 3)) : 0) : Math.max(1, Math.ceil(n / 2));
      all.filter(inQ).forEach(function (p) { var A = G.ans[p.id]; if (A && A.s) return; p.cor = p.pm !== Infinity && p.pl <= cut ? 1 : 0; });
      rv.pty = t; rv.talk = ''; rv.why = '';
      var show = function (k) { return got.slice(0, k).map(function (p) { return [p.name, p.pv, p.pv2, p.pl, p.tie]; }); };
      if (t === 'clock' || t === 'hold') { rv.tg = o.tg; rv.vals = show(150); }
      if (t === 'react') { rv.vals = show(8); rv.fs = all.filter(function (p) { var A = G.ans[p.id]; return A && !A.s && A.a < 0; }).length; }
      if (t === 'count') { rv.n = o.n; rv.vals = show(150); }
      if (t === 'catch') { rv.vals = show(8); rv.nf = o.n; }
      if (t === 'rps') { rv.vals = show(8); rv.rps = o.res; }
      if (G.grp.length) {
        /* team / room result is the hero: average per group (lower miss/time is better; catch and rps higher is better) */
        var hi = t === 'catch' || t === 'rps';
        rv.gv = G.grp.map(function (g, gi) {
          if (t === 'rps') { var sc = 0, w = 0, d = 0, any = false; o.res.forEach(function (r) { var x = r.gp && r.gp[gi]; if (x && x[0] >= 0) { any = true; sc += x[1]; if (x[1] === 1) w++; else if (x[1] === .5) d++; } }); return any ? [sc, [w, d]] : null; }
          var mem = got.filter(function (p) { return p.g === gi; }); if (!mem.length) return null;
          var avg = mem.reduce(function (a, p) { return a + (t === 'catch' ? p.pv : p.pm); }, 0) / mem.length;
          return [t === 'catch' ? Math.round(avg * 10) / 10 : Math.round(avg)];
        });
        var vs = rv.gv.map(function (x) { return x ? x[0] : null; }).filter(function (x) { return x != null; });
        var best = vs.length ? (hi ? Math.max.apply(null, vs) : Math.min.apply(null, vs)) : null;
        var nb = rv.gv.filter(function (x) { return x && x[0] === best; }).length;
        rv.gwin = best == null || nb > 1 ? -1 : rv.gv.map(function (x) { return x ? x[0] : null; }).indexOf(best); rv.ghi = hi;
      }
    }
    /* ---- party big screen ---- */
    function dotsHTML(o) { return '<div class="dotf">' + o.dots.map(function (d) { return '<i style="left:' + d[0] + '%;top:' + d[1] + '%;--s:' + d[2] + ';--c:var(--a' + d[3] + ')"></i>'; }).join('') + '</div>'; }
    function handsHTML(a, b, la, lb) { return '<div class="hands"><div><span class="hand slam">' + (a >= 0 ? RPSE[a] : '·') + '</span><small>' + esc(la) + '</small></div><b class="vs">vs</b><div><span class="hand slam">' + (b >= 0 ? RPSE[b] : '·') + '</span><small>' + esc(lb) + '</small></div></div>'; }
    function partyInner() {
      var q = cq(), o = G.pty, t = q.type;
      switch (t) {
        case 'clock': return '<div class="bigtg num">' + secs(o.tg) + '<small>s</small></div><div class="ptip">Start. Count in your head. Stop.</div>';
        case 'hold': return '<div class="bigtg num">' + secs(o.tg) + '<small>s</small></div><div class="ptip">Hold the button. Let go on time.</div>';
        /* never show GO here: the big screen is a network hop ahead of the phones */
        case 'react': return '<div class="bigword">Eyes on your phone</div><div class="ptip">Tap when it turns green.</div>';
        case 'count': return o.hid ? '<div class="bigword">How many?</div><div class="ptip">Guess on your phone</div>' : dotsHTML(o);
        case 'catch': {
          var f = o.cur || flashAt(Date.now());
          if (f.on) { var e = o.seq[f.k]; return stroopHTML(e[0], e[1], o.sh) + '<div class="ptip">' + (o.sh ? 'Tap the shape' : 'Tap the ink colour') + ' · ' + (f.k + 1) + ' / ' + o.n + '</div>'; }
          return '<div class="bigword dim">' + (f.k >= o.n ? 'Done!' : f.k ? 'Next…' : 'Get ready…') + '</div><div class="ptip">' + (o.sh ? 'Tap the SHAPE you see, not the word' : 'Tap the INK colour, not the word') + '</div>';
        }
        case 'rps': {
          var hd = '<div class="ptip">Throw ' + (o.j + 1) + ' of 3</div>';
          if (o.st === 0) return '<div class="hands"><div><span class="hand shake">✊</span></div><b class="vs">vs</b><div><span class="hand shake">✊</span></div></div>' + hd.replace('</div>', ' · pick on your phone</div>');
          var r = o.res[o.j] || {};
          if (r.gp) return '<div class="gph">' + r.gp.map(function (x, gi) { return '<div style="--c:' + G.grp[gi].color + '"><span class="hand slam">' + (x[0] >= 0 ? RPSE[x[0]] : '·') + '</span><b style="color:' + txc(G.grp[gi].color) + '">' + esc(G.grp[gi].name) + '</b><small>' + (x[1] === 1 ? 'wins' : x[1] === 0 ? 'loses' : x[1] === .5 ? 'draw' : Math.round(x[1] * 100) + '%') + '</small></div>'; }).join('') + '</div>' + hd;
          if (r.big) return handsHTML(r.big[1], r.big[3], r.big[0], r.big[2]) + hd;
          if (r.hp != null) return '<div class="hands one"><div><span class="hand slam">' + RPSE[r.hp] + '</span><small>The screen threw ' + RPSN[r.hp] + '</small></div></div><div class="ptip">' + r.wdl[0] + ' won · ' + r.wdl[1] + ' drew · ' + r.wdl[2] + ' lost</div>';
          return hd;
        }
      }
      return '';
    }
    function partyDraw() { var el = $(stage, '.pty'); if (el) el.innerHTML = partyInner(); }
    function plc(r) { return (r[4] ? '=' : '') + ordn(r[3]); }
    function rankRows(rows, fmtv) { return '<div class="rlist">' + rows.map(function (r, i) { return '<div class="glass' + (r[3] === 1 ? ' first' : '') + '"><span class="rk">' + plc(r) + '</span><span class="nmm">' + esc(r[0]) + '</span><span class="sc num">' + fmtv(r) + '</span></div>'; }).join('') + '</div>'; }
    function partyReveal(rv) {
      var t = rv.pty, none = '<div class="big-hint">Missed it: no results this time</div>', vals = rv.vals || [];
      var lab = function (v) { return t === 'count' ? String(v) : secs(v) + ' s'; };
      var fv = function (r) { return t === 'react' ? r[1] + ' ms' : t === 'catch' ? r[1] + ' / ' + rv.nf + ' <small>' + secs(r[2]) + ' s</small>' : t === 'rps' ? wdTxt(r[2]) : lab(r[1]); };
      var rpsSum = '';
      if (t === 'rps' && !G.grp.length) { var hp = rv.rps.map(function (r) { return r.hp; }); var byN = G.pairs ? G.bye : G.pty && G.pty.bye; if ((byN && G.P[byN]) || (!G.pairs && !G.spot && !(G.pty && G.pty.prs))) rpsSum = '<div class="rthrew">The screen threw ' + hp.map(function (x) { return x == null ? '·' : RPSE[x]; }).join(' ') + (byN && G.P[byN] ? ' against ' + esc(G.P[byN].name) : '') + '</div>'; }
      /* teams / rooms: the group result is the hero, individuals second */
      if (rv.gv) {
        var gvs = rv.gv, vv = gvs.map(function (x) { return x ? x[0] : null; }), nn = vv.filter(function (x) { return x != null; });
        var mx = Math.max.apply(null, nn.concat([1])), mn = Math.min.apply(null, nn.concat([Infinity]));
        var gl = function (x) { return x == null ? '–' : t === 'rps' ? wdTxt(x[1]) : t === 'catch' ? x[0] + ' / ' + rv.nf + ' avg' : t === 'react' ? x[0] + ' ms avg' : t === 'count' ? '±' + x[0] + ' avg' : '±' + secs(x[0]) + ' s avg'; };
        var frac = function (v) { return v == null ? 0 : rv.ghi ? Math.max(.06, v / (mx || 1)) : Math.max(.06, (mn || 1) / Math.max(v, 1)); };
        var hero = '<div class="center gwin"><span class="q">' + (rv.gwin >= 0 ? 'Round won by' : 'Neck and neck') + '</span><div class="hero"' + (rv.gwin >= 0 ? ' style="color:' + txc(G.grp[rv.gwin].color) + '"' : '') + '>' + (rv.gwin >= 0 ? esc(G.grp[rv.gwin].name) : 'It\'s a draw') + '</div></div>';
        var bars = '<div class="gbars">' + G.grp.map(function (g, gi) { return '<div class="gbar' + (gi === rv.gwin ? ' win' : '') + '"><b style="color:' + txc(g.color) + '">' + esc(g.name) + '</b><span class="bt"><i style="width:' + Math.round(frac(vv[gi]) * 100) + '%;background:' + g.color + '"></i></span><span class="num">' + gl(gvs[gi]) + '</span></div>'; }).join('') + '</div>';
        var minor = vals.length ? '<div class="minor">' + (t === 'react' ? 'Fastest' : t === 'catch' || t === 'rps' ? 'Top' : 'Closest') + ': ' + vals.slice(0, 3).map(function (r) { return '<span><b>' + esc(r[0]) + '</b> ' + fv(r) + '</span>'; }).join('') + '</div>' : '';
        return hero + bars + minor;
      }
      if (t === 'clock' || t === 'hold' || t === 'count') {
        var c = t === 'count' ? rv.n : rv.tg;
        var Rr = Math.max(t === 'count' ? 5 : 800, vals.reduce(function (a, v) { return Math.max(a, Math.abs(v[1] - c)); }, 0)) * 1.1;
        var pos = function (v) { return Math.max(1, Math.min(99, 50 + (v - c) / Rr * 50)); };
        var line = '<div class="nline"><div class="track">' + vals.map(function (v) { return '<span class="pin" style="left:' + pos(v[1]) + '%"></span>'; }).join('') + '<span class="ans" style="left:50%"><span>' + lab(c) + '</span></span></div><div class="ends"><span>' + lab(t === 'count' ? Math.max(0, Math.round(c - Rr)) : Math.max(0, c - Rr)) + '</span><span>' + lab(t === 'count' ? Math.round(c + Rr) : c + Rr) + '</span></div></div>';
        var top = vals.slice(0, 3);
        return (t === 'count' ? '<div class="center cnth"><span class="q">There were</span><div class="hero">' + c + '</div></div>' : '') + line + (top.length ? '<div class="top3">' + top.map(function (v) { return '<div class="glass"><span class="rk">' + plc(v) + '</span><b>' + esc(v[0]) + '</b><span class="num">' + lab(v[1]) + '</span></div>'; }).join('') + '</div>' : none);
      }
      if (t === 'react') return (vals.length ? rankRows(vals.slice(0, 5), fv) : none) + (rv.fs ? '<div class="ptip">' + plural(rv.fs, 'false start') + '</div>' : '');
      if (t === 'catch') return vals.length ? rankRows(vals.slice(0, 5), fv) : none;
      if (t === 'rps') return rpsSum + (vals.length ? rankRows(vals.slice(0, 5), fv) : none);
      return '';
    }
    function endRead() {
      if (!G || G.ph !== 'question' || !G.reading) return;
      G.reading = false; G.endAt = Date.now() + G.limit; G.dirty = 1; render(); push();
    }
    function tugAvg() {
      var all = P();
      return G.grp.map(function (g, gi) { var mem = all.filter(function (p) { return p.g === gi && (counts(p) || G.taps[p.id]); }); var s = mem.reduce(function (a, p) { return a + (G.taps[p.id] || 0); }, 0); return mem.length ? s / mem.length : 0; });
    }
    function duelWin(w, l, both, m) {
      /* winner 700-1000 by speed (party games: by how good the result was), loser +300 if also in it */
      var A = G.ans[w.id]; w.gain = G.calm || !A ? 1000 : isParty(cq()) ? 700 + Math.round(.3 * Math.min(1000, w.gain || 0)) : 700 + Math.round(300 * (1 - Math.min(1, A.t / G.limit)));
      l.gain = both ? 300 : 0; w.w++; l.l++;
      w.du = [1, Math.round(m / 100), l.name]; l.du = [0, Math.round(m / 100), w.name];
    }
    function duelOf(a, b) {
      if (isParty(cq())) {
        var ma = a.pm == null ? Infinity : a.pm, mb = b.pm == null ? Infinity : b.pm;
        if (ma === Infinity && mb === Infinity) return null;
        if (ma === mb) return { draw: true };
        var wp = ma < mb ? a : b, timed = /clock|hold|react/.test(cq().type);
        return { w: wp, l: wp === a ? b : a, m: timed && ma !== Infinity && mb !== Infinity ? Math.abs(ma - mb) : 0, both: ma !== Infinity && mb !== Infinity };
      }
      var A = G.ans[a.id], B = G.ans[b.id];
      var ta = a.cor === 1 ? A.t : Infinity, tb = b.cor === 1 ? B.t : Infinity;
      if (ta === Infinity && tb === Infinity) return null;
      var w = ta <= tb ? a : b;
      return { w: w, l: w === a ? b : a, m: Math.abs(ta - tb), both: ta !== Infinity && tb !== Infinity };
    }
    function reveal() {
      if (!G || G.ph !== 'question') return;
      var q = cq(), type = q.type, L = G.limit, all = P(), rv = { type: type }, ci = -1;
      function spd(t) { return G.calm ? 1000 : Math.round(1000 * (1 - Math.min(1, t / L) / 2)); }
      all.forEach(function (p) { p.prevScore = p.score; p.gain = 0; p.cor = -1; p.du = null; p.wasOut = G.mode === 'last' && p.out; p.pv = p.pl = null; });
      var party = isParty(q); if (party) partyScore(q, rv, all);
      if (type === 'mc') ci = q.answer; if (type === 'tf') ci = q.answer ? 0 : 1;
      if (type === 'mc' || type === 'tf' || type === 'poll') {
        var nopt = type === 'tf' ? 2 : q.options.length, dist = []; for (var i = 0; i < nopt; i++) dist.push(0);
        Object.keys(G.ans).forEach(function (id) { var A = G.ans[id]; if (!A.s && dist[A.a] != null) dist[A.a]++; });
        rv.dist = dist; rv.ci = ci;
      }
      all.filter(inQ).forEach(function (p) {
        var A = G.ans[p.id]; if (A && A.s) return;
        switch (type) {
          case 'mc': case 'tf': p.cor = A && A.a === ci ? 1 : 0; if (p.cor) p.gain = spd(A.t); break;
          case 'order': p.cor = A && A.a.join() === q.items.map(function (_, k) { return k; }).join() ? 1 : 0; if (p.cor) p.gain = spd(A.t); break;
          case 'slider':
            if (q.answer != null) {
              if (!A) { p.cor = 0; break; }
              var R = (q.max - q.min) || 1, tol = q.tolerance != null ? q.tolerance : R * .05, d = Math.abs(A.a - q.answer);
              p.cor = d <= tol ? 1 : 0; p.gain = p.cor ? spd(A.t) : Math.round(500 * Math.max(0, 1 - d / (R / 4)));
            } else if (A) p.gain = 100;
            break;
          case 'poll': case 'cloud': if (A) p.gain = 100; break;
          case 'buzz': if (G.bzWin === p.id) { p.cor = 1; p.gain = 1000; } else if (G.bzWrong.indexOf(p.id) >= 0) p.cor = 0; break;
        }
      });
      if (type === 'tug') {
        if (G.grp.length) {
          var avg = tugAvg();
          var best = avg.indexOf(Math.max.apply(null, avg));
          all.filter(inQ).forEach(function (p) { if (p.g === best && G.taps[p.id]) p.gain = 1000; else if (G.taps[p.id]) p.gain = 100; });
          rv.tug = avg.map(function (v) { return Math.round(v * 10) / 10; }); rv.win = best;
        } else {
          var mx = 0; all.forEach(function (p) { mx = Math.max(mx, G.taps[p.id] || 0); });
          all.filter(inQ).forEach(function (p) { var t = G.taps[p.id] || 0; if (t) p.gain = t === mx ? 1000 : Math.round(600 * t / mx); });
          rv.top = all.filter(function (p) { return G.taps[p.id]; }).sort(function (a, b) { return G.taps[b.id] - G.taps[a.id]; }).slice(0, 3).map(function (p) { return [p.name, G.taps[p.id]]; });
        }
      }
      all.filter(inQ).forEach(function (p) {
        if (p.wasOut) { p.gain = p.cor === 1 ? 100 : 0; return; }
        if (p.cor === 1) { p.streak++; if (!G.calm && type !== 'buzz' && !party) p.gain += Math.min(500, 100 * (p.streak - 1)); }
        else if (p.cor === 0) p.streak = 0;
      });
      if (G.mode === 'last' && isScored(q)) {
        var act = all.filter(function (p) { return inQ(p) && !p.wasOut; }), miss = act.filter(function (p) { return p.cor === 0; });
        if (miss.length && miss.length < act.length) { miss.forEach(function (p) { p.out = true; }); rv.ko = miss.map(function (p) { return p.name; }).slice(0, 8); rv.kon = miss.length; }
        else if (miss.length) rv.saved = 1;
        rv.al = act.length - (rv.kon || 0);
      }
      if (G.pairs) {
        var cands = [];
        G.pairs.forEach(function (pr) {
          var a = G.P[pr[0]], b = G.P[pr[1]]; if (!a || !b) return;
          var r = duelOf(a, b);
          if (!r) { a.gain = b.gain = 0; a.du = [3, 0, b.name]; b.du = [3, 0, a.name]; return; }
          if (r.draw) { a.gain = b.gain = 400; a.du = [4, 0, b.name]; b.du = [4, 0, a.name]; return; }
          duelWin(r.w, r.l, r.both, r.m);
          cands.push(r);
        });
        var by = G.bye && G.P[G.bye]; if (by) { by.gain = party ? Math.round(by.gain / 2) : by.cor === 1 ? 500 : 0; by.du = [2, 0, '']; }
        cands.sort(function (x, y) { return (y.both - x.both) || (x.both ? x.m - y.m : 0) || (y.w.score + y.l.score) - (x.w.score + x.l.score); });
        if (cands[0]) rv.dor = [cands[0].w.name, cands[0].l.name, Math.round(cands[0].m / 100) / 10, cands[0].both ? 1 : 0];
      }
      if (G.spot) {
        var sa = G.P[G.spot[0]], sb = G.P[G.spot[1]];
        if (sa && sb) {
          var sr = duelOf(sa, sb); if (sr && sr.draw) sr = null;
          var wi = sr ? (sr.w === sa ? 0 : 1) : -1;
          if (sr) duelWin(sr.w, sr.l, sr.both, sr.m);
          var right = 0;
          all.forEach(function (p) { var A = G.ans[p.id]; if (A && A.s) { p.cor = A.a === wi ? 1 : 0; p.gain = p.cor ? 200 : 0; right += p.cor; } });
          rv.spot = [sa.name, sb.name, wi, right, sr ? Math.round(sr.m / 100) / 10 : 0];
        }
      }
      all.forEach(function (p) { p.score += p.gain; if (p.cor === 1) p.nc++; if (G.ans[p.id] || G.taps[p.id] || G.bz.indexOf(p.id) >= 0) p.na++; });
      G.grp.forEach(function (g, gi) {
        var mem = all.filter(function (p) { return p.g === gi && counts(p); }); g.prev = g.score; g.n = mem.length;
        if (!mem.length) { g.la = 0; g.lp = 0; return; }
        var sum = mem.reduce(function (a, p) { return a + p.gain; }, 0);
        var took = mem.filter(function (p) { return type === 'tug' ? G.taps[p.id] > 0 : type === 'buzz' ? G.bz.indexOf(p.id) >= 0 : !!G.ans[p.id]; }).length;
        g.la = Math.round(sum / mem.length); g.lp = type === 'buzz' ? 0 : Math.round(took / mem.length * 100); g.score += g.la + g.lp;
      });
      ranks();
      rv.why = party ? '' : q.why || ''; rv.talk = type === 'tug' || type === 'buzz' || party ? '' : q.talk || TALK[G.qi % TALK.length];
      if (isScored(q) && !party) { var judged = all.filter(function (p) { return inQ(p) && !p.wasOut && p.cor >= 0 && !(G.ans[p.id] && G.ans[p.id].s); }); rv.pr = judged.length ? Math.round(judged.filter(function (p) { return p.cor === 1; }).length / judged.length * 100) : null; }
      if (type === 'cloud') rv.words = topWords(36);
      if (type === 'slider') {
        /* stats only from real slider answers: spotlight predictions (A.s) are 0/1 picks, not values */
        var sids = Object.keys(G.ans).filter(function (id) { return !G.ans[id].s && G.P[id]; });
        rv.ans = q.answer; var vals = sids.map(function (id) { return G.ans[id].a; });
        rv.avg = vals.length ? Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length) : null;
        if (q.answer != null) { var cl = null; sids.forEach(function (id) { var d = Math.abs(G.ans[id].a - q.answer); if (!cl || d < cl[2]) cl = [G.P[id].name, G.ans[id].a, d]; }); rv.cl = cl; }
      }
      if (type === 'buzz') { rv.ans = q.answer; rv.bw = G.bzWin && G.P[G.bzWin] ? G.P[G.bzWin].name : ''; }
      G.rv = rv; G.ph = 'reveal'; Snd.chord(); render(); push();
    }
    function topWords(n) { return Object.keys(G.words).map(function (w) { return [w, G.words[w]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, n); }
    function board() { G.ph = 'board'; render(); push(); }
    function podium() { ranks(); G.ph = 'podium'; render(); push(); Snd.chord(); }
    function advance() { var al = actives().length; if (G.qi + 1 >= G.qs.length || (G.mode === 'last' && G.qi >= 0 && al <= 1)) podium(); else startQ(G.qi + 1); }
    function next() {
      if (!G) return;
      if (G.ph === 'lobby') { if (count()) startQ(0); else toast('Waiting for players to join'); }
      else if (G.ph === 'question') { if (G.reading) endRead(); else reveal(); }
      else if (G.ph === 'reveal') { var t = cq().type; if (t === 'poll' || t === 'cloud') advance(); else board(); }
      else if (G.ph === 'board') advance();
    }
    function judge(ok) {
      if (!G || G.ph !== 'question' || cq().type !== 'buzz') return;
      var id = G.bz[G.bzi]; if (!id) return;
      if (ok) { G.bzWin = id; reveal(); } else { G.bzWrong.push(id); G.bzi++; G.dirty = 1; render(); push(); }
    }
    function playAgain() {
      P().forEach(function (p) { p.score = p.gain = p.streak = p.nc = p.na = p.w = p.l = p.rank = p.prank = 0; p.cor = -1; p.out = false; p.from = 0; p.du = null; });
      G.grp.forEach(function (g) { g.score = g.prev = 0; });
      G.ph = 'lobby'; G.qi = -1; G.rn = (G.rn || 1) + 1; G.revived = false; G.spot = G.spotNext = null; G.rv = null; render(); push();
    }
    function csv() {
      var gl = G.mode === 'room' ? 'Room' : 'Team', rows = [['Rank', 'Name', gl, 'Score', 'Correct', 'Took part', 'Duel wins', 'Duel losses', 'Status', 'Check']];
      sorted().forEach(function (p) { rows.push([p.rank, p.name, p.g >= 0 ? G.grp[p.g].name : '', p.score, p.nc, p.na, p.w, p.l, p.out ? 'Out' : 'In', (p.chk || []).join('; ')]); });
      if (G.grp.length) { rows.push([]); rows.push([gl, 'Members', 'Score']); G.grp.forEach(function (g) { rows.push([g.name, g.n || 0, g.score]); }); }
      return rows.map(function (r) { return r.map(function (c) { c = String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
    }
    function snap() {
      var s = { c: G.code, m: G.mode, k: G.calm ? 1 : 0, lk: curLook(), ph: G.ph, qi: G.qi, rn: G.rn, qn: G.qs.length, n: count(), tl: G.pack.title };
      function sl(id) { return G.P[id] ? G.P[id].slot : 0; }
      if (G.grp.length) s.gr = G.grp.map(function (g, i) { return [g.name, g.color, P().filter(function (p) { return p.g === i; }).length, g.score]; });
      if (G.qi >= 0 && G.ph !== 'lobby' && G.ph !== 'podium') {
        var q = cq(), o = { ty: q.type, q: qText(q) };
        if (q.options) o.o = q.options;
        if (q.type === 'slider') { o.mn = q.min; o.mx = q.max; }
        if (q.type === 'order') o.it = G.perm.map(function (k) { return q.items[k]; });
        if (G.pty && G.pty.tg) o.tg = G.pty.tg;
        s.q = o;
      }
      if (G.ph === 'question') {
        s.lf = left(); s.lm = G.limit; if (G.paused) s.ps = 1; if (G.reading) s.rd = 1;
        if (cq().type === 'buzz') { s.bz = G.bz.slice(G.bzi).filter(function (id) { return G.P[id]; }).slice(0, 40).map(function (id) { return [sl(id), G.P[id].name]; }); }
        if (G.pairs) { s.du = {}; G.pairs.forEach(function (pr) { if (G.P[pr[0]] && G.P[pr[1]]) { s.du[sl(pr[0])] = G.P[pr[1]].name; s.du[sl(pr[1])] = G.P[pr[0]].name; } }); if (G.bye && G.P[G.bye]) s.du[sl(G.bye)] = ''; }
        if (G.spot) s.sp = G.spot.map(function (id) { return [sl(id), G.P[id] ? G.P[id].name : '']; });
        s.lt = {}; P().forEach(function (p) { if (p.from > G.qi) s.lt[p.slot] = 1; });
        /* answered slots = an ack, so a phone whose answer got lost (flaky signal, host reload) sends it again */
        var pt = G.pty, qt = cq().type, now = Date.now();
        if (pt) {
          s.pe = now - pt.t0;
          if (qt === 'react') s.gd = pt.gd;
          if (qt === 'catch') { var f = flashAt(now); s.fl = f.on ? [f.k, 1, pt.seq[f.k][0], pt.seq[f.k][1], pt.n, pt.sh] : [f.k, 0, -1, -1, pt.n, pt.sh]; }
          if (qt === 'count' && pt.hid) s.ch = 1;
          if (qt === 'rps') {
            s.rp = [pt.j, pt.st, Math.max(0, pt.until - now)];
            if (pt.prs) { s.rpv = {}; pt.prs.forEach(function (pr) { if (G.P[pr[0]] && G.P[pr[1]]) { s.rpv[sl(pr[0])] = G.P[pr[1]].name; s.rpv[sl(pr[1])] = G.P[pr[0]].name; } }); }
            var rr = pt.st === 1 && pt.res[pt.j];
            if (rr) { if (rr.opp) s.rpo = rr.opp; if (rr.hp != null) s.rph = rr.hp; if (rr.gp) s.rpg = rr.gp; }
          }
        }
        if (!G.reading && qt !== 'tug' && qt !== 'buzz' && qt !== 'catch' && qt !== 'rps') s.aq = P().filter(function (p) { return G.ans[p.id]; }).slice(0, 300).map(function (p) { return p.slot; });
      }
      if (G.ph === 'reveal' && G.rv) s.rv = { ci: G.rv.ci, ans: G.rv.ans, why: G.rv.why, spot: G.rv.spot, ty: G.rv.type, pty: G.rv.pty, tg: G.rv.tg, n: G.rv.n, nf: G.rv.nf };
      if (G.ph === 'reveal' || G.ph === 'board' || G.ph === 'podium') {
        s.res = {}; var dr = G.mode === 'duel' ? (s.dr = {}) : null;
        P().slice(0, 300).forEach(function (p) { s.res[p.slot] = [p.gain, p.rank, p.cor, p.streak, p.out ? 1 : 0, p.score]; if (G.ph === 'reveal' && G.rv && G.rv.pty) s.res[p.slot].push(p.pv, p.pl, p.pv2, p.tie || 0); if (dr && p.du && G.ph === 'reveal') dr[p.slot] = p.du; });
        if (!G.calm) s.top = sorted().slice(0, 10).map(function (p) { return [p.name, p.score]; });
      }
      if (G.mode === 'last') s.al = actives().length;
      return s;
    }

    /* ---- players drawer: remove anyone, in any phase ---- */
    function drawer(open) {
      if (open != null) drawerOpen = !!open && !!G;
      dw.hidden = !drawerOpen; if (!drawerOpen) { dw.innerHTML = ''; return; }
      var list = G.order.map(function (id) { return G.P[id]; }).filter(Boolean);
      dw.innerHTML = '<div class="dhead"><h3>' + plural(list.length, 'player') + '</h3><button class="btn ghost sm ico" data-a="dclose" aria-label="Close">✕</button></div><div class="dlist">' +
        (list.length ? list.map(function (p) {
          var st = G.mode === 'last' && p.out ? 'Out' : G.qi >= 0 && absent(p) ? 'Away' : '';
          return '<div class="drow"><span class="dn">' + esc(p.name) + '<small>' + (p.g >= 0 && G.grp[p.g] ? esc(G.grp[p.g].name) + ' · ' : '') + fmt(p.score) + ' pts' + (st ? ' · <b>' + st + '</b>' : '') + '</small></span><button class="btn ghost sm" data-a="kick" data-id="' + esc(p.id) + '">Remove</button></div>';
        }).join('') : '<p class="q">Nobody has joined yet.</p>') + '</div><p class="q dnote">"Away" phones have sent nothing for 2 questions and are left out of team averages.</p>';
    }

    /* ---- rendering ---- */
    function updCount() { var n = G ? count() : 0; $(app, '.cnt').textContent = G ? plural(n, 'player') : ''; var lc = $(stage, '.lc'); if (lc) lc.textContent = n; if (drawerOpen && dw.childElementCount && !$(dw, '.arm')) drawer(); }
    function header() {
      $(app, '.htl').textContent = G ? G.pack.title : '';
      $(app, '.hcode').innerHTML = G && G.ph !== 'lobby' ? '<span class="chip">' + G.code + '</span>' : '';
      updCount();
    }
    function scr(cls, html) {
      stage.className = 'stage glass';
      stage.innerHTML = '<div class="scr ' + (cls || '') + '">' + html + '</div><div class="reacts"></div>';
      animTo(stage);
    }
    function render() {
      if (!G) return renderSetup();
      deco(G.ph === 'lobby' || G.ph === 'podium');
      header(); renderCtrl(); peek = false;
      ({ lobby: rLobby, question: rQuestion, reveal: rReveal, board: rBoard, podium: rPodium })[G.ph]();
    }
    function rLobby() {
      var url = location.origin + location.pathname, shown = (location.host + location.pathname).replace(/index\.html$/, '');
      var jurl = url + '?code=' + G.code + (T.isForcedDemo() ? '&demo=1' : '');
      var body = G.grp.length ? '<div class="gcols" style="grid-template-columns:repeat(' + Math.min(G.grp.length, 3) + ',1fr)">' + G.grp.map(function (g, i) { return '<div class="gcol glass" style="--c:' + g.color + '"><h3><span>' + esc(g.name) + '</span><b class="gn' + i + '">0</b></h3><div class="names" data-g="' + i + '"></div></div>'; }).join('') + '</div>'
        : '<div class="names" data-g="-1"></div>';
      var su = shown.replace(/\/$/, ''), n = Math.max(8, su.length);
      scr('lobby', '<div class="joinbox glass"><div class="jt"><div class="q jl">Go to</div><div class="bigurl num" style="--n:' + n + '">' + esc(su) + '</div><div class="q jl">and enter the code</div><div class="bigcode num" style="--n:' + n + '">' + G.code.slice(0, 3) + ' ' + G.code.slice(3) + '</div></div><div class="qrw"><div class="qr"></div><div class="url">or scan</div></div></div>' +
        '<div class="lobright"><h2><span class="lc">' + count() + '</span> in the game</h2>' + body + '<div class="wait q">' + (G.grp.length && G.mode === 'team' ? 'Players pick a team or get auto-balanced. ' : G.mode === 'room' ? 'Players pick their room on join. ' : '') + 'Tap a name twice to remove it. Press Start when everyone is in.</div></div>');
      drawQR(jurl); lobbyNames();
    }
    function drawQR(text) {
      var box = $(stage, '.qr'); if (!box) return;
      function draw() { try { var qr = window.qrcode(0, 'M'); qr.addData(text); qr.make(); box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) { (box.closest('.qrw') || box).remove(); } }
      if (window.qrcode) draw(); else T.loadScript('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', 5000).then(draw, function () { (box.closest('.qrw') || box).remove(); });
    }
    function lobbyNames() {
      if (!G || G.ph !== 'lobby') return;
      var now = Date.now();
      $$(stage, '.names').forEach(function (box) {
        var gi = +box.dataset.g;
        var list = G.order.map(function (id) { return G.P[id]; }).filter(function (p) { return p && (gi < 0 || p.g === gi); });
        box.innerHTML = list.slice(-80).map(function (p) { return '<button class="nm' + (now - p.at < 2500 ? ' new' : '') + (armed === p.id ? ' arm' : '') + '" data-a="nm" data-id="' + esc(p.id) + '" title="Tap twice to remove">' + esc(p.name) + '</button>'; }).join('');
        var gn = $(stage, '.gn' + gi); if (gn) gn.textContent = list.length;
      });
      updCount();
    }
    function ringHTML() { return '<div class="ring"><svg viewBox="0 0 100 100"><circle class="bgc" cx="50" cy="50" r="44"/><circle class="fg" cx="50" cy="50" r="44" stroke-dasharray="276.5" stroke-dashoffset="0"/></svg><b></b></div>'; }
    function tiles(opts, rv, tot) {
      return '<div class="opts4' + (opts.length === 2 ? ' two' : '') + '">' + opts.map(function (o, i) {
        var c = rv && rv.dist ? rv.dist[i] : null, pc = tot ? Math.round((c || 0) / tot * 100) : 0;
        var cls = rv ? (rv.ci < 0 ? '' : rv.ci === i ? ' win' : ' dim') : '';
        return '<div class="ot' + cls + '" style="--c:' + COL[i] + '">' + badge(i) + '<span>' + esc(o) + '</span>' + (rv ? '<span class="ct">' + (c || 0) + '</span><span class="bar" data-w="' + pc + '%"></span>' : '') + '</div>';
      }).join('') + '</div>';
    }
    function qTag() {
      var q = cq(), extra = '';
      if (G.mode === 'duel' && G.pairs) extra = ' · Duels';
      if (G.spot) extra = ' · Spotlight duel';
      if (G.mode === 'last') extra = ' · ' + actives().length + ' standing';
      return '<span class="tag">' + (G.qi + 1) + ' / ' + G.qs.length + ' · ' + (q.type === 'tug' && !G.grp.length ? 'Fastest fingers' : q.type === 'catch' && G.shapes ? 'Shape catch' : TL[q.type]) + extra + '</span>';
    }
    function rQuestion() {
      var q = cq(), t = q.type, body = '';
      if (t === 'mc' || t === 'poll') body = tiles(q.options);
      else if (t === 'tf') body = tiles(tfOpts());
      else if (t === 'slider') body = '<div class="scale"><div class="track live"></div><div class="ends"><span>' + esc(q.min) + '</span><span class="q" style="font-size:.7em">Slide and lock in on your phone</span><span>' + esc(q.max) + '</span></div></div>';
      else if (t === 'cloud') body = '<div class="cloud live"><span class="q" style="font-size:max(18px,3.4cqh)">Type one word on your phone</span></div>';
      else if (t === 'order') body = '<div class="olist">' + G.perm.map(function (k, i) { return '<div class="glass"><b>' + 'ABCDE'[i] + '</b>' + esc(q.items[k]) + '</div>'; }).join('') + '</div>';
      else if (t === 'tug') body = '<div class="tugbox live"></div>';
      else if (t === 'buzz') body = '<div class="buzzq live"></div>';
      if (isParty(q)) body = '<div class="pty ' + t + '">' + partyInner() + '</div>';
      if (G.spot) body = '<div class="duo"><div class="p glass">' + esc(G.P[G.spot[0]] ? G.P[G.spot[0]].name : '') + '<small>in the spotlight</small></div><span class="vs">VS</span><div class="p glass">' + esc(G.P[G.spot[1]] ? G.P[G.spot[1]].name : '') + '<small>in the spotlight</small></div></div>' + body;
      if (G.reading) {
        scr('readq', '<div class="qtop">' + qTag() + '</div><div class="qtext">' + esc(qText(q)) + '</div><div class="readit"><span class="mark" aria-hidden="true"></span>Read it</div>');
        return;
      }
      scr('qs' + (t === 'cloud' || t === 'buzz' || t === 'tug' || isParty(q) ? ' free' : ''), '<div class="qtop">' + qTag() + ringHTML() + '</div><div class="qtext">' + esc(qText(q)) + '</div>' + body +
        '<div class="answered"><span class="ac" aria-live="polite"></span><div class="dots"></div></div>');
      G.dirty = 1; tickRing(true); liveUpd();
    }
    function tickRing() {
      var r = $(stage, '.ring'); if (!r || G.reading) return;
      var l = left(), f = G.limit ? l / G.limit : 0, sec = Math.ceil(l / 1000);
      if (G.pty && cq().type === 'rps') { l = G.pty.st === 0 ? Math.max(0, G.pty.until - Date.now()) : 0; f = l / RPS_PICK; sec = Math.ceil(l / 1000); }
      $(r, '.fg').style.strokeDashoffset = String(276.5 * (1 - f));
      r.classList.toggle('hot', sec <= 5 && !G.paused); r.classList.toggle('paused', !!G.paused);
      $(r, 'b').textContent = G.paused ? 'Paused' : sec;
      if (sec !== G.lastSec && sec <= 5 && sec > 0 && !G.paused) Snd.beep(sec === 1 ? 880 : 620, .07);
      G.lastSec = sec;
    }
    function liveUpd() {
      if (!G.dirty || G.reading) return; G.dirty = 0;
      var q = cq(), t = q.type, el = $(stage, '.live');
      var need = actives().filter(inQ), n = need.length, na = need.filter(function (p) { return G.ans[p.id] || G.taps[p.id] || G.bz.indexOf(p.id) >= 0; }).length;
      if (t === 'rps') { need = rpsPlayers(); n = need.length; na = need.filter(function (p) { return rpsPick(p, G.pty.j) >= 0; }).length; }
      var verb = { clock: 'stopped', hold: 'done', react: 'tapped', count: 'guessed', catch: 'playing', rps: 'picked' }[t] || 'answered';
      var ac = $(stage, '.ac'), txt = t === 'tug' ? na + ' / ' + n + ' tapping' : t === 'buzz' ? G.bz.length + ' buzzed' : na + ' / ' + n + ' ' + verb;
      if (ac && ac.textContent !== txt) ac.textContent = txt;
      var dots = $(stage, '.dots'); if (dots) { var k = Math.min(n, 80), on = Math.round(n ? na / n * k : 0), h = ''; for (var i = 0; i < k; i++) h += '<i' + (i < on ? ' class="on"' : '') + '></i>'; dots.innerHTML = h; }
      if (!el) return;
      if (t === 'slider') el.innerHTML = Object.keys(G.ans).slice(0, 150).map(function (id) { var a = G.ans[id]; if (a.s) return ''; return '<span class="pin" style="left:' + ((a.a - q.min) / ((q.max - q.min) || 1) * 100) + '%"></span>'; }).join('');
      if (t === 'cloud') { var w = topWords(36); if (w.length) el.innerHTML = cloudHTML(w); }
      if (t === 'tug') el.innerHTML = tugHTML();
      if (t === 'buzz') {
        var id = G.bz[G.bzi];
        el.innerHTML = id ? '<span class="q">Buzzed first</span><div class="first">' + esc(G.P[id] ? G.P[id].name : '') + '</div><div class="next">' + (G.bz.length > G.bzi + 1 ? 'Next: ' + G.bz.slice(G.bzi + 1, G.bzi + 4).map(function (x) { return esc(G.P[x] ? G.P[x].name : ''); }).join(', ') : 'Answer out loud. Host marks it.') + '</div>'
          : '<div class="big-hint">Hit BUZZ on your phone' + (G.bzWrong.length ? '<br><span style="font-size:.7em">Still open, have another go</span>' : '') + '</div>';
      }
    }
    function cloudHTML(w) {
      var mx = w[0][1]; var cs = ['var(--tx)', 'var(--g)', 'var(--m)', 'var(--o)', 'var(--y)'];
      return shuffle(w.map(function (x, i) { return '<span style="font-size:max(' + Math.round(14 + 20 * x[1] / mx) + 'px,' + (2.4 + 7 * x[1] / mx).toFixed(1) + 'cqh);color:' + cs[i % 5] + ';opacity:' + (.55 + .45 * x[1] / mx).toFixed(2) + '">' + esc(x[0]) + '</span>'; })).join('');
    }
    function tugHTML() {
      var all = P();
      if (G.grp.length) {
        var avg = tugAvg();
        if (G.grp.length === 2) {
          var d = avg[0] + avg[1] ? (avg[1] - avg[0]) / (avg[0] + avg[1]) : 0, pos = 50 + d * 45;
          return '<div class="tugsides"><span style="color:' + txc(G.grp[0].color) + '">' + esc(G.grp[0].name) + '</span><span style="color:' + txc(G.grp[1].color) + '">' + esc(G.grp[1].name) + '</span></div><div class="rope"><span class="mid"></span><span class="knot" style="left:' + pos.toFixed(1) + '%"></span></div><div class="tugsides q" style="font-size:max(14px,2.4cqh)"><span>' + avg[0].toFixed(1) + ' taps each</span><span>' + avg[1].toFixed(1) + ' taps each</span></div>';
        }
        var mx = Math.max.apply(null, avg.concat([1]));
        return '<div class="hbars">' + G.grp.map(function (g, i) { return '<div class="hb" style="--c:' + g.color + '"><span>' + esc(g.name) + '</span><div class="tr"><div class="fl" style="transition:width .3s;width:' + (avg[i] / mx * 100).toFixed(1) + '%"></div></div><span>' + avg[i].toFixed(1) + '</span></div>'; }).join('') + '</div>';
      }
      var top = all.filter(function (p) { return G.taps[p.id]; }).sort(function (a, b) { return G.taps[b.id] - G.taps[a.id]; }).slice(0, 5), m2 = top.length ? G.taps[top[0].id] : 1;
      return '<div class="hbars">' + (top.length ? top.map(function (p, i) { return '<div class="hb" style="--c:' + COL[i % 4] + '"><span>' + esc(p.name) + '</span><div class="tr"><div class="fl" style="transition:width .3s;width:' + (G.taps[p.id] / m2 * 100).toFixed(1) + '%"></div></div><span>' + G.taps[p.id] + '</span></div>'; }).join('') : '<div class="big-hint">Tap, tap, tap!</div>') + '</div>';
    }
    function rReveal() {
      var q = cq(), rv = G.rv, t = q.type, body = '', side = '';
      if (t === 'mc' || t === 'poll' || t === 'tf') { var tot = rv.dist.reduce(function (a, b) { return a + b; }, 0); body = tiles(t === 'tf' ? tfOpts() : q.options, rv, tot); }
      else if (t === 'slider') {
        var R = (q.max - q.min) || 1;
        body = '<div class="scale"><div class="track">' + Object.keys(G.ans).slice(0, 150).map(function (id) { var a = G.ans[id]; return a.s ? '' : '<span class="pin" style="left:' + ((a.a - q.min) / R * 100) + '%"></span>'; }).join('') +
          (q.answer != null ? '<span class="ans" style="left:' + ((q.answer - q.min) / R * 100) + '%"><span>' + esc(q.answer) + '</span></span>' : '') + '</div><div class="ends"><span>' + esc(q.min) + '</span><span class="q" style="font-size:.75em">' + (rv.avg != null ? 'Room average ' + rv.avg : 'No answers') + (rv.cl ? ' · Closest: ' + esc(rv.cl[0]) + ' (' + rv.cl[1] + ')' : '') + '</span><span>' + esc(q.max) + '</span></div></div>';
      }
      else if (t === 'cloud') { var w = topWords(36); body = '<div class="cloud">' + (w.length ? cloudHTML(w) : '<span class="q">No words this time</span>') + '</div>'; }
      else if (t === 'order') body = '<div class="olist">' + q.items.map(function (it, i) { return '<div class="glass"><b>' + (i + 1) + '</b>' + esc(it) + '</div>'; }).join('') + '</div>';
      else if (t === 'tug') {
        if (G.grp.length) body = '<div class="center"><span class="q">Tug of war won by</span><div class="hero" style="color:' + txc(G.grp[rv.win].color) + '">' + esc(G.grp[rv.win].name) + '</div><span class="q">' + G.grp.map(function (g, i) { return esc(g.name) + ': ' + rv.tug[i] + ' taps each'; }).join(' · ') + '</span></div>';
        else body = '<div class="center"><span class="q">Fastest fingers</span><div class="hero">' + (rv.top[0] ? esc(rv.top[0][0]) : 'No taps') + '</div><span class="q">' + rv.top.map(function (x) { return esc(x[0]) + ' ' + x[1]; }).join(' · ') + '</span></div>';
      }
      else if (rv.pty) body = '<div class="pres ' + t + '">' + partyReveal(rv) + '</div>';
      else if (t === 'buzz') body = '<div class="center"><span class="q">Answer</span><div class="hero" style="font-size:max(28px,7cqh)">' + esc(q.answer) + '</div><span class="q" style="font-size:max(16px,2.8cqh)">' + (rv.bw ? esc(rv.bw) + ' takes +1,000' : 'Nobody got it this time') + '</span></div>';
      if (rv.dor) side = '<div class="glass" style="--x:0"><h4>Duel of the round</h4><b>' + esc(rv.dor[0]) + '</b> beat <b>' + esc(rv.dor[1]) + '</b>' + (rv.dor[3] && rv.dor[2] ? ' by ' + rv.dor[2] + ' s' : '') + '</div>';
      if (rv.spot) side = '<div class="glass"><h4>Spotlight duel</h4>' + (rv.spot[2] < 0 ? 'Neither got it. ' : '<b>' + esc(rv.spot[rv.spot[2]]) + '</b> wins. ') + rv.spot[3] + ' predicted right (+200)</div>';
      if (G.mode === 'last' && isScored(q)) side = '<div class="glass"><h4>Last one standing</h4>' + (rv.kon ? '<b>' + rv.kon + '</b> knocked out · ' : rv.saved ? 'Everyone missed, so everyone survives · ' : 'Nobody out · ') + '<b>' + rv.al + '</b> still standing</div>';
      var why = (rv.why ? '<div class="glass"><h4>Why</h4>' + esc(rv.why) + '</div>' : '') + side + (rv.talk ? '<div class="glass talk"><h4>Talk about it</h4>' + esc(rv.talk) + '</div>' : '');
      var pr = rv.pr != null && !G.spot ? '<span class="tag pr">' + rv.pr + '% got it right</span>' : '';
      scr('rvb', '<div class="qtop">' + qTag() + pr + '</div><div class="qtext sm">' + esc(qText(q)) + '</div>' + body + (why ? '<div class="why">' + why + '</div>' : ''));
    }
    function rBoard() {
      var gr = G.grp, h = '';
      if (gr.length && G.mode === 'team') {
        var mx = Math.max.apply(null, gr.map(function (g) { return g.score; }).concat([1]));
        h = '<div class="title2">Team race</div><div class="hbars race" style="margin:auto 0">' + gr.map(function (g) { return '<div class="hb" style="--c:' + g.color + '"><span>' + esc(g.name) + '<small>' + plural(g.n || 0, 'player') + ' · +' + fmt(g.la) + ' avg · ' + (g.lp || 0) + '% took part</small></span><div class="tr"><div class="fl" style="width:' + (g.prev / mx * 100) + '%" data-w="' + (g.score / mx * 100) + '%"></div></div><span class="num">' + fmt(g.score) + '</span></div>'; }).join('') + '</div><p class="q" style="text-align:center;margin-top:2cqh">Scores are averaged per player, so small teams can win.</p>';
      } else if (gr.length) {
        var mx2 = Math.max.apply(null, gr.map(function (g) { return g.score; }).concat([1]));
        h = '<div class="title2">Room vs room</div><div class="cols">' + gr.map(function (g) { return '<div class="col" style="--c:' + g.color + '"><b class="num">' + fmt(g.score) + '</b><div class="cv" style="height:' + Math.max(4, g.prev / mx2 * 100) * .7 + '%" data-h="' + Math.max(4, g.score / mx2 * 100) * .7 + '%"></div><span>' + esc(g.name) + '</span><small>' + plural(g.n || 0, 'player') + ' · ' + (g.lp || 0) + '% took part</small></div>'; }).join('') + '</div>';
      } else if (G.calm) {
        var all = P(), tot = all.reduce(function (a, p) { return a + p.nc; }, 0), ans = all.reduce(function (a, p) { return a + p.na; }, 0);
        h = '<div class="center"><span class="q" style="font-size:max(16px,3cqh)">Together so far</span><div class="hero">' + (ans ? Math.round(tot / ans * 100) : 0) + '%</div><span class="q" style="font-size:max(16px,3cqh)">of answers right · ' + plural(ans, 'answer') + ' from ' + plural(count(), 'player') + '</span></div>';
      } else {
        var s = sorted(), prev = P().sort(function (a, b) { return b.prevScore - a.prevScore; }).map(function (p) { return p.id; }), top = s.slice(0, 5);
        h = '<div class="title2">' + (G.mode === 'duel' ? 'Duel records' : G.mode === 'last' ? 'Still standing: ' + actives().length : 'Leaderboard') + '</div><div class="lb">' + top.map(function (p, i) {
          var pi = prev.indexOf(p.id); pi = pi < 0 || pi > 5 ? 5.5 : pi;
          return '<div class="lbr glass' + (i === 0 ? ' first' : '') + '" style="top:' + (pi * 11.5) + 'cqh" data-top="' + (i * 11.5) + 'cqh"><span class="rk">' + ordn(i + 1) + '</span><span class="nmm">' + esc(p.name) + (p.out ? ' <span class="q" style="font-size:.6em">out</span>' : '') + '</span>' + (G.mode === 'duel' ? '<span class="q" style="font-size:.7em">' + p.w + 'W ' + p.l + 'L</span>' : '') + (p.gain ? '<span class="gn">+' + fmt(p.gain) + '</span>' : '') + '<span class="sc num">' + fmt(p.score) + '</span></div>';
        }).join('') + '</div>';
      }
      scr('', h);
    }
    function rPodium() {
      var s = sorted(), gr = G.grp, h = '';
      if (gr.length) { var w = gr.slice().sort(function (a, b) { return b.score - a.score; })[0]; h += '<div class="banner glass" style="--c:' + w.color + '">' + (G.mode === 'room' ? 'Winning room' : 'Winning team') + ': <span>' + esc(w.name) + '</span> · ' + fmt(w.score) + '</div>'; }
      if (G.calm) h += '<div class="center"><div class="hero">Well played, everyone</div><span class="q" style="font-size:max(16px,3cqh)">' + plural(count(), 'player') + ' · ' + plural(s.reduce(function (a, p) { return a + p.na; }, 0), 'answer') + ' shared</span></div>';
      else {
        var slot = [[1, 'p2'], [0, 'p1'], [2, 'p3']];
        h += '<div class="podium">' + slot.map(function (x) { var p = s[x[0]]; if (!p) return ''; return '<div class="pod ' + x[1] + '"><div class="who">' + esc(p.name) + '</div><div class="pts">' + fmt(p.score) + (G.mode === 'duel' ? ' · ' + p.w + 'W ' + p.l + 'L' : '') + '</div><div class="blk">' + (x[0] + 1) + '</div></div>'; }).join('') + '</div>';
      }
      scr('', '<div class="title2" style="margin-bottom:1cqh">' + esc(G.pack.title) + '</div>' + h);
      if (!reduced) confetti();
    }
    function confetti() {
      var c = document.createElement('canvas'); c.className = 'confetti'; stage.appendChild(c);
      var pal = COL.map(function (v, i) { return cssVar('--a' + i); }), W = c.width = stage.clientWidth, H = c.height = stage.clientHeight, x = c.getContext('2d'), parts = [], t0 = performance.now();
      if (!x) return;
      for (var i = 0; i < 140; i++) parts.push({ x: Math.random() * W, y: -Math.random() * H * .6, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3, r: Math.random() * 6.28, vr: (Math.random() - .5) * .3, c: pal[i % 4], s: 5 + Math.random() * 6 });
      (function f(now) {
        if (!c.isConnected) return; x.clearRect(0, 0, W, H);
        parts.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
        if (now - t0 < 5000) requestAnimationFrame(f); else c.remove();
      })(t0);
    }
    function floatReact(e) {
      var box = $(stage, '.reacts'); if (!box || box.childElementCount > 14) return;
      var s = document.createElement('span'); s.textContent = REACT[e]; s.style.left = rnd(70) + 'px'; box.appendChild(s);
      setTimeout(function () { s.remove(); }, 3300);
    }
    function renderCtrl() {
      var b = function (a, label, cls, title) { return '<button class="btn sm ' + (cls || 'ghost') + '" data-a="' + a + '"' + (title ? ' title="' + title + '" aria-label="' + title + '"' : '') + '>' + label + '</button>'; };
      var h = '', ph = G.ph, q = G.qi >= 0 ? cq() : null;
      if (ph === 'lobby') h = b('back', 'Change setup') + b('players', 'Players') + '<span class="sp"></span>' + b('next', 'Start game', ' ', 'Start (Space)');
      else if (ph === 'question' && G.reading) h = b('players', 'Players') + b('end', 'End game') + '<span class="sp"></span>' + b('next', 'Show answers', ' ', 'Show answers now (Space)');
      else if (ph === 'question') {
        var sched = q.type === 'catch' || q.type === 'rps' || q.type === 'react';
        h = (sched ? '' : b('pause', G.paused ? 'Resume' : 'Pause') + b('add', '+10 s')) + b('skip', 'Skip') + b('players', 'Players') + b('end', 'End game');
        if (q.type === 'buzz') h += '<span class="sp"></span>' + b('peek', 'Peek answer') + b('wrong', 'Wrong', 'ghost') + b('right', 'Correct', 'green');
        else h += '<span class="sp"></span>' + b('next', 'Reveal', ' ', 'Reveal (Space)');
      } else if (ph === 'reveal' || ph === 'board') {
        h = b('players', 'Players') + b('end', 'End game');
        if (ph === 'board' && G.mode === 'duel') h += b('spot', G.spotNext ? 'Spotlight set ✓' : 'Call up two players');
        if (ph === 'board' && G.mode === 'last' && !G.revived && P().some(function (p) { return p.out; })) h += b('revive', 'Bring everyone back');
        h += '<span class="sp"></span>' + b('next', G.qi + 1 >= G.qs.length && (ph === 'board' || (q.type === 'poll' || q.type === 'cloud')) ? 'Final results' : 'Next', ' ', 'Next (Space)');
      } else if (ph === 'podium') h = b('players', 'Players') + b('new', 'New game') + b('csv', 'Copy CSV') + '<span class="sp"></span>' + b('again', 'Play again with same players', ' ');
      h += b('snd', Snd.on ? '🔊' : '🔇', 'ghost ico', 'Sound') + b('fs', '⛶', 'ghost ico', 'Full screen (F)');
      if (!live) h += b('ph', '📱', 'ghost ico', 'Show or hide the demo phone');
      ctrl.innerHTML = h;
    }
    function tick() {
      if (G && G.ph === 'lobby' && Date.now() - lastLobby > 1200) { lastLobby = Date.now(); if (G.order.some(function (id) { var p = G.P[id]; return p && Date.now() - p.at < 4000; })) lobbyNames(); }
      if (!G || G.ph !== 'question') return;
      if (G.reading) { if (Date.now() >= G.rdEnd) endRead(); return; }
      if (G.pty && partyTick()) { if (G.ph === 'question') { tickRing(); liveUpd(); } return; }
      tickRing(); liveUpd();
      if (!G.paused && left() <= 0) reveal();
    }
    function act(a, el) {
      switch (a) {
        case 'pack': S.pack = +el.dataset.i; S.step = 'mode'; S.calm = null; if (PK[S.pack].mode) S.mode = PK[S.pack].mode; renderSetup(); stage.scrollTop = 0; break;
        case 'more': S.more = !S.more; renderSetup(); break;
        case 'mode': S.mode = el.dataset.m; renderSetup(); break;
        case 'nt': S.nt = +el.dataset.n; renderSetup(); break;
        case 'addroom': S.rooms.push('Room ' + (S.rooms.length + 1)); renderSetup(); break;
        case 'rmroom': S.rooms.splice(+el.dataset.i, 1); renderSetup(); break;
        case 'tmul': S.tmul = +el.dataset.m; renderSetup(); break;
        case 'look': if (applyLook(el.dataset.k, true)) { $$(stage, '.look').forEach(function (b) { var on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); if (G) push(); } break;
        case 'calm': S.calm = !(S.calm == null ? !!PK[S.pack].calm : S.calm); renderSetup(); break;
        case 'shapes': S.shapes = !S.shapes; renderSetup(); break;
        case 'back': if (G) { clean(); unsave(); G = null; header(); S.step = 'mode'; } else S.step = 'pack'; renderSetup(); break;
        case 'resume': resume(); break;
        case 'fresh': saved = null; unsave(); renderSetup(); break;
        case 'players': drawer(true); break;
        case 'dclose': drawer(false); break;
        case 'kick': { var kid = el.dataset.id, kp = G && G.P[kid]; if (!kp) break; if (el.classList.contains('arm')) { remove(kid, true); toast(kp.name + ' removed'); } else { el.classList.add('arm'); el.textContent = 'Tap again to remove'; setTimeout(function () { if (el.isConnected) { el.classList.remove('arm'); el.textContent = 'Remove'; } }, 3000); } break; }
        case 'open': openLobby(); break;
        case 'exit': location.hash = ''; break;
        case 'next': next(); break;
        case 'pause': if (G.paused) { G.endAt = Date.now() + G.pauseLeft; G.paused = false; } else { G.pauseLeft = left(); G.paused = true; } renderCtrl(); tickRing(); push(); break;
        case 'add': if (G.paused) G.pauseLeft += 10000; else G.endAt += 10000; G.limit += 10000; push(); break;
        case 'skip': G.ph = 'board'; P().forEach(function (p) { p.gain = 0; p.prevScore = p.score; }); advance(); break;
        case 'end': if (Date.now() - endArm < 3000) podium(); else { endArm = Date.now(); el.textContent = 'Tap again to end'; setTimeout(function () { if (el.isConnected) el.textContent = 'End game'; }, 3000); } break;
        case 'right': judge(true); break;
        case 'wrong': judge(false); break;
        case 'peek': peek = !peek; var pk = $(stage, '.peek'); if (pk) pk.remove(); if (peek) { var d = document.createElement('div'); d.className = 'peek glass'; d.textContent = 'Answer: ' + cq().answer; $(stage, '.scr').appendChild(d); } break;
        case 'spot': { var act2 = actives().filter(function (p) { return p.from <= G.qi + 1; }); if (act2.length < 3) { toast('Need at least 3 players for a spotlight duel'); break; } var two = shuffle(act2).slice(0, 2); G.spotNext = [two[0].id, two[1].id]; toast(two[0].name + ' vs ' + two[1].name + ' next. Everyone else predicts.'); renderCtrl(); break; }
        case 'revive': G.revived = true; P().forEach(function (p) { p.out = false; }); toast('Everyone is back in!'); render(); push(); break;
        case 'again': playAgain(); break;
        case 'csv': { var text = csv(); G.lastCSV = text; copyText(text).then(function (ok) { toast(ok ? 'Results copied as CSV' : 'Copy blocked here. Select and copy below.'); if (!ok) { var ta = document.createElement('textarea'); ta.value = text; ta.className = 'txtin'; ta.style.cssText = 'position:absolute;left:5%;right:5%;bottom:5%;height:40%;z-index:9;font-size:14px'; stage.appendChild(ta); ta.select(); } }); break; }
        case 'new': clean(); unsave(); G = null; header(); S.step = 'pack'; renderSetup(); break;
        case 'snd': Snd.on = !Snd.on; if (Snd.on) Snd.beep(660, .1); renderCtrl(); break;
        case 'fs': try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () { }); } catch (e) { } break;
        case 'ph': if (phone) { pw.hidden = !pw.hidden; } else if (G) showPhone(); break;
        case 'nm': { var id = el.dataset.id; if (armed === id) { armed = null; var p = G.P[id]; remove(id, true); if (p) toast(p.name + ' removed'); } else { armed = id; lobbyNames(); setTimeout(function () { if (armed === id) { armed = null; lobbyNames(); } }, 3000); } break; }
      }
    }
    function onClick(e) { var el = e.target.closest('[data-a]'); if (!el || !app.contains(el) || (phone && $(app, '.phone').contains(el))) return; act(el.dataset.a, el); }
    function onKey(e) {
      if (e.target.closest && e.target.closest('input,textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Space' || e.key === ' ') { if (G) { e.preventDefault(); if (e.repeat) return; if (G.ph === 'question' && !G.reading && cq().type === 'buzz' && G.bz[G.bzi]) return; next(); } }
      else if (e.key === 'Escape' && drawerOpen) drawer(false);
      else if (e.key === 'f' || e.key === 'F') act('fs');
      else if ((e.key === 'p' || e.key === 'P') && G && G.ph === 'question' && !G.reading && !/catch|rps|react/.test(cq().type)) act('pause');
    }
    app.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
    window.PTDebug = { get G() { return G; }, csv: function () { return G && csv(); }, next: next, judge: judge, act: act };
    return { destroy: function () { dead = true; clean(); app.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); } };
  }

  /* ---------- player ---------- */
  function Player(root, opts) {
    opts = opts || {};
    var emb = !!opts.embedded, code = String(opts.code || '').replace(/\D/g, '').slice(0, 6);
    var id = opts.id || ss.get('ptplay_id'); if (!id) { id = uid(); ss.set('ptplay_id', id); }
    /* id is SECRET (only the host hears it); the public slot comes back in a welcome keyed by a one-time join nonce */
    var me = { name: opts.name || ss.get('ptplay_name') || '', g: -1, slot: 0, joined: false, welcomed: false, kicked: false, late: -1, pick: -1 };
    var conn = null, s = null, key = '', lastMsg = 0, gotState = false, dead = false, tapN = 0, tapQ = 0, tapIv = 0, joinIv = 0, lastReact = 0, recvAt = 0, startAt = Date.now(), jn = '', hn = '';
    /* answered state survives a phone reload (sessionStorage, keyed by code + run + question) */
    var answered = {
      k: function (qi) { return 'ptplay_a_' + code + '_' + (s && s.rn || 1) + '_' + qi; },
      get: function (qi) { var v = ss.get(this.k(qi)); if (v == null || v === '') return null; try { return JSON.parse(v); } catch (e) { return null; } },
      set: function (qi, a) { ss.set(this.k(qi), JSON.stringify(a)); }
    };
    function lockHost(h) { if (!h) return false; if (!hn) { hn = ss.get('ptplay_hn_' + code) || h; ss.set('ptplay_hn_' + code, hn); } return h === hn; }
    root.innerHTML = '<div class="pl"><div class="ptop"><div class="logo"><i></i>' + (emb ? '' : 'Play') + '</div><span class="sp"></span><span class="me"></span><span class="sc"></span></div><div class="tbar" hidden><span class="tt"><i></i></span><b aria-hidden="true"></b></div><div class="pbody" aria-live="polite"></div>' +
      '<div class="rbar" hidden>' + REACT.map(function (r, i) { return '<button data-r="' + i + '" aria-label="React ' + r + '">' + r + '</button>'; }).join('') + '</div><div class="overlay" hidden></div></div>';
    var body = $(root, '.pbody'), ov = $(root, '.overlay');
    function send(m) { if (conn) conn.send(m); }
    function setBody(h, cls) { body.className = 'pbody' + (cls ? ' ' + cls : ''); body.innerHTML = h; }
    function gc() { return s && s.gr && me.g >= 0 && s.gr[me.g] ? s.gr[me.g][1] : 'var(--g)'; }
    function topbar() {
      var r = res();
      $(root, '.me').innerHTML = me.welcomed ? '<i style="--c:' + gc() + ';--ct:' + ink(gc()) + '"></i>' + esc(me.name) : '';
      $(root, '.sc').textContent = r ? fmt(r[5]) + ' pts' : '';
      $(root, '.rbar').hidden = !me.welcomed;
    }
    function codeScreen(msg) {
      key = 'code';
      setBody('<div class="center-p"><h2>Join a game</h2>' + (msg ? '<p class="q">' + esc(msg) + '</p>' : '<p class="q">Enter the code on the big screen.</p>') + '<div class="form"><input class="codein" inputmode="numeric" maxlength="7" placeholder="Game code" aria-label="Game code" value="' + esc(code) + '"><button class="btn big" data-a="code">Next</button></div></div>');
    }
    function connect() {
      key = 'conn'; setBody('<div class="center-p"><div class="spinner"></div><p class="q">Finding game ' + esc(code) + '…</p></div>');
      startAt = Date.now(); gotState = false;
      var p = emb ? T.openDemo(code, 'player', onMsg) : T.ready.then(function () { return T.open(code, 'player', onMsg); });
      p.then(function (c) {
        if (dead) { c.close(); return; }
        conn = c; jn = uid(); send({ t: 'hello', id: id, jn: jn });
        if (ss.get('ptplay_joined') === code && me.name && !emb) doJoin();
      }, function () { codeScreen('Could not connect. Check your signal and try again.'); });
    }
    function doJoin() {
      me.joined = true; ss.set('ptplay_name', me.name);
      jn = uid(); var m = { t: 'join', id: id, jn: jn, name: me.name }; if (me.pick >= 0) { m.team = me.pick; m.room = me.pick; }
      send(m); clearInterval(joinIv);
      joinIv = setInterval(function () { if (me.welcomed || dead) { clearInterval(joinIv); return; } send(m); }, 2500);
      render(true);
    }
    function onMsg(m) {
      if (!m || dead) return;
      if (!lockHost(m.hn)) return; // only the first host we hear for this code
      if (m.t === 'state') {
        if (!m.s || (m.s.c && m.s.c !== code)) return;
        lastMsg = Date.now();
        if (m.s.ph === 'closed') { s = null; ov.hidden = false; ov.innerHTML = '<div class="center-p"><h2>The host ended this game</h2><p class="q">Thanks for playing.</p></div>'; return; }
        s = m.s; recvAt = Date.now(); gotState = true; ov.hidden = true;
        if (s.lk && !emb && s.lk !== curLook()) applyLook(s.lk);
        render(); resendIfLost();
      } else if (m.t === 'welcome' && jn && m.jn === jn) {
        var first = !me.welcomed; me.welcomed = true; me.name = m.name; me.g = m.g; me.slot = m.sl; ss.set('ptplay_joined', code); if (first) render(true); else topbar();
      } else if (m.t === 'kick' && ((jn && m.jn === jn) || (me.slot && m.sl === me.slot))) {
        me.kicked = true; me.welcomed = false; me.joined = false; me.slot = 0; ss.set('ptplay_joined', ''); render(true);
      }
    }
    var wd = setInterval(function () {
      if (dead) return;
      if (conn && !gotState && Date.now() - startAt > 9000 && key === 'conn') { codeScreen('No game found with code ' + code + '. Check the code, or wait for the host to open the lobby.'); if (conn) conn.close(); conn = null; }
      if (gotState && Date.now() - lastMsg > 7000 && ov.hidden) { ov.hidden = false; ov.innerHTML = '<div class="center-p"><div class="spinner"></div><h2>Waiting for host</h2><p class="q">You will pick up where you left off.</p></div>'; if (conn) { jn = jn || uid(); send({ t: 'hello', id: id, jn: jn }); } }
      tbar();
    }, 250);
    function tbar() {
      var tb = $(root, '.tbar'); var on = me.welcomed && s && s.ph === 'question' && s.lm && !s.rd && !(s.lt && s.lt[me.slot]) && !(s.q && /catch|rps|react/.test(s.q.ty));
      tb.hidden = !on; if (!on) return;
      var l = s.ps ? s.lf : Math.max(0, s.lf - (Date.now() - recvAt)), sec = s.ps ? 'II' : String(Math.ceil(l / 1000));
      $(tb, 'i').style.width = (l / s.lm * 100).toFixed(1) + '%';
      var b = $(tb, 'b'); if (b.textContent !== sec) b.textContent = sec;
      tb.classList.toggle('hot', !s.ps && l <= 5000);
    }
    function res() { return s && s.res && me.slot ? s.res[me.slot] : null; }
    function kf() {
      if (me.kicked) return 'kick';
      if (!s) return key === 'code' ? 'code' : 'conn';
      if (!me.welcomed) return me.joined ? 'joining' : 'name';
      return s.ph + ':' + s.qi + ':' + (s.rd ? 'r' : '') + (s.ph === 'question' && answered.get(s.qi) != null ? 'a' : '') + (s.lt && s.lt[me.slot] ? 'l' : '') + (s.ph === 'question' ? partyKey() : '');
    }
    function partyKey() {
      var mine = answered.get(s.qi) || [];
      if (s.fl) return ':f' + s.fl[0] + s.fl[1] + (mine[s.fl[0]] ? 'x' : '');
      if (s.rp) return ':r' + s.rp[0] + s.rp[1] + (mine[s.rp[0]] != null ? 'x' : '');
      if (s.q && s.q.ty === 'count') return ':c' + (s.ch ? 1 : 0);
      return '';
    }
    function render(force) {
      topbar();
      var k = kf();
      if (k === 'code' || k === 'conn') return;
      if (!force && k === key) return partial();
      key = k; clearInterval(tapIv); tapIv = 0; clearTimeout(pp.tm); cancelAnimationFrame(pp.raf); pp = {};
      if (res()) me.outQ = !!res()[4];
      deco(k === 'kick' || k === 'name' || k === 'joining' || s.ph === 'lobby' || s.ph === 'podium');
      if (k === 'kick') return setBody('<div class="center-p"><h2>You were removed from this game</h2><p class="q">Ask the host if this was a mistake.</p><button class="btn" data-a="another">Join another game</button></div>');
      if (k === 'name') return nameScreen();
      if (k === 'joining') return setBody('<div class="center-p"><div class="spinner"></div><p class="q">Joining…</p></div>');
      ({ lobby: pLobby, question: pQuestion, reveal: pReveal, board: pBoard, podium: pPodium })[s.ph]();
    }
    function nameScreen() {
      var grp = s.gr && (s.m === 'team' || s.m === 'room');
      if (me.pick >= (s.gr ? s.gr.length : 0)) me.pick = -1;
      setBody('<div class="center-p" style="width:100%"><h2>' + esc(s.tl || 'Join') + '</h2><div class="form"><label for="nn' + id + '">Your nickname</label><input class="txtin" id="nn' + id + '" maxlength="14" autocomplete="off" value="' + esc(me.name) + '" placeholder="e.g. Sam">' +
        (grp ? '<label>' + (s.m === 'room' ? 'Where are you playing from?' : 'Pick your team') + '</label><div class="gpick">' + s.gr.map(function (g, i) { return '<button class="gbtn' + (me.pick === i ? ' on' : '') + '" data-g="' + i + '" style="--c:' + g[1] + '"><i></i>' + esc(g[0]) + '<span class="q" style="margin-left:auto">' + (g[2] || 0) + '</span></button>'; }).join('') + (s.m === 'team' ? '<button class="gbtn' + (me.pick < 0 ? ' on' : '') + '" data-g="-1" style="--c:var(--q)"><i></i>Put me anywhere</button>' : '') + '</div>' : '') +
        '<button class="btn big" data-a="join">I\'m in</button></div></div>');
      var inp = $(body, '.txtin'); inp.oninput = function () { me.name = inp.value; }; inp.onkeydown = function (e) { if (e.key === 'Enter') act('join'); };
    }
    function pLobby() {
      var g = s.gr && me.g >= 0 ? s.gr[me.g] : null;
      setBody('<div class="center-p"><div class="orb" style="--c:' + gc() + ';--ct:' + ink(gc()) + '">' + esc(me.name.charAt(0).toUpperCase()) + '</div><h2>You\'re in!</h2><p>' + esc(me.name) + (g ? ' · <b style="color:' + txc(g[1]) + '">' + esc(g[0]) + '</b>' : '') + '</p><p class="q">Watch the big screen. The game starts soon.</p></div>');
    }
    function qHead() { return '<div class="pq"><small>' + (s.qi + 1) + ' / ' + s.qn + ' · ' + (s.q.ty === 'tug' && !s.gr ? 'Fastest fingers' : TL[s.q.ty]) + '</small>' + esc(s.q.q) + '</div>'; }
    var sentAt = 0, pp = {};
    function lock(a) { answered.set(s.qi, a); sentAt = Date.now(); send({ t: 'answer', id: id, q: s.qi, a: a }); render(true); }
    function resendIfLost() {
      if (!s || s.ph !== 'question' || s.rd || !s.aq || !me.slot || s.aq.indexOf(me.slot) >= 0 || Date.now() - sentAt < 2500) return;
      var a = answered.get(s.qi); if (a == null) return;
      sentAt = Date.now(); send({ t: 'answer', id: id, q: s.qi, a: a });
    }
    function pQuestion() {
      var q = s.q, t = q.ty, h = qHead(), vs = '', mine = answered.get(s.qi);
      if (s.lt && s.lt[me.slot]) return setBody('<div class="center-p"><div class="orb" style="--c:' + gc() + ';--ct:' + ink(gc()) + '">✓</div><h2>You\'re in</h2><p class="q">Jump in on the next question.</p></div>');
      if (s.rd) return setBody(h + '<div class="center-p readit-p"><span class="mark" aria-hidden="true"></span><h2>Read it</h2><p class="q">Answers appear in a moment.</p></div>');
      var du = s.du && s.du[me.slot];
      if (du != null) vs = '<div class="vs">' + (du ? 'Duel: you vs <b>' + esc(du) + '</b>' : 'Bye this round: play for half points') + '</div>';
      if (s.sp) {
        var inSp = s.sp.some(function (x) { return x[0] === me.slot; });
        if (inSp) vs = '<div class="vs"><b>Spotlight duel!</b> Everyone is watching</div>';
        else {
          if (mine != null) return setBody(h + '<div class="center-p"><h2>Prediction locked</h2><p class="q">You picked ' + esc(s.sp[mine] ? s.sp[mine][1] : '') + '</p></div>');
          return setBody(h + '<div class="vs">Who wins the spotlight duel? +200 if you are right</div><div class="gpick">' + s.sp.map(function (x, i) { return '<button class="gbtn" data-pick="' + i + '" style="--c:' + COL[i ? 1 : 0] + '"><i></i>' + esc(x[1]) + '</button>'; }).join('') + '</div>');
        }
      }
      if (isParty(q)) return pParty(t, '<div class="pq ptl"><small>' + (s.qi + 1) + ' / ' + s.qn + '</small>' + (t === 'catch' && s.fl && s.fl[5] ? 'Shape catch' : TL[t]) + (q.tg ? ' · ' + secs(q.tg) + ' s' : '') + '</div>', vs, mine);
      if (s.m === 'last' && me.outQ && (t === 'mc' || t === 'tf' || t === 'order' || t === 'slider')) vs = '<div class="vs">You\'re spectating: predict for +100</div>';
      if (mine != null && t !== 'tug' && t !== 'buzz') return setBody(h + vs + '<div class="center-p"><div class="orb" style="--c:' + gc() + ';--ct:' + ink(gc()) + '">✓</div><h2>Locked in</h2><p class="q">' + (t === 'poll' || t === 'cloud' ? 'Thanks for sharing.' : 'Fingers crossed.') + '</p></div>');
      if (t === 'mc' || t === 'poll' || t === 'tf') {
        var o = t === 'tf' ? tfOpts() : q.o;
        return setBody(h + vs + '<div class="tiles">' + o.map(function (x, i) { return '<button class="tile" data-ans="' + i + '" style="--c:' + COL[i] + ';--ct:' + ink(COL[i]) + '"><span class="l">' + 'ABCD'[i] + glyph(i) + '</span>' + esc(x) + '</button>'; }).join('') + '</div>');
      }
      if (t === 'slider') {
        var mid = Math.round((q.mn + q.mx) / 2);
        setBody(h + vs + '<div class="center-p" style="width:100%"><div class="slv">' + mid + '</div><input type="range" min="' + q.mn + '" max="' + q.mx + '" value="' + mid + '" aria-label="Your answer"><div class="sl-ends" style="width:100%"><span>' + q.mn + '</span><span>' + q.mx + '</span></div><button class="btn big" data-a="slide">Lock in</button></div>');
        var r = $(body, 'input'); r.oninput = function () { $(body, '.slv').textContent = r.value; }; return;
      }
      if (t === 'cloud') {
        setBody(h + '<div class="form" style="margin:auto 0"><input class="txtin" maxlength="18" autocomplete="off" placeholder="One word" aria-label="Your word"><button class="btn big" data-a="word">Send</button></div>');
        var wi = $(body, 'input'); wi.onkeydown = function (e) { if (e.key === 'Enter') act('word'); }; return;
      }
      if (t === 'order') { me.ord = []; return orderUI(h + vs); }
      if (t === 'tug') {
        tapN = 0; tapQ = 0;
        setBody(h + '<div class="tapn">0 taps</div><button class="tap" style="--c:' + gc() + ';--ct:' + ink(gc()) + ';--grad2:linear-gradient(135deg,' + gc() + ',color-mix(in srgb,' + gc() + ' 60%,#000))">TAP</button><p class="q" style="text-align:center">' + (s.gr ? 'Pull for ' + esc(s.gr[me.g] ? s.gr[me.g][0] : 'your team') : 'Most taps wins') + '</p>');
        var tb = $(body, '.tap');
        tb.addEventListener('pointerdown', function (e) { e.preventDefault(); tapN++; tapQ++; $(body, '.tapn').textContent = tapN + ' taps'; });
        tapIv = setInterval(function () { if (tapQ) { send({ t: 'tap', id: id, n: tapQ }); tapQ = 0; } }, 1000);
        return;
      }
      if (t === 'buzz') {
        if (mine != null) { setBody(h + '<div class="center-p buzzst"></div>'); return partial(true); }
        setBody(h + '<button class="tap buzz" data-a="buzz">BUZZ</button><p class="q" style="text-align:center">First to buzz answers out loud</p>');
      }
    }
    /* ================= party games (phone as remote; timing measured here with performance.now) ================= */
    function done(big, title, sub, bad) { return '<div class="center-p pdone"><div class="pbig num' + (bad ? ' bad' : '') + '">' + big + '</div><h2>' + title + '</h2>' + (sub ? '<p class="q">' + sub + '</p>' : '') + '</div>'; }
    function pParty(t, h, vs, mine) {
      var q = s.q, head = h + vs;
      if (t === 'clock' || t === 'hold') {
        if (mine != null) return setBody(head + done(secs(mine) + '<small>s</small>', t === 'clock' ? 'Stopped' : 'Let go', 'Target ' + secs(q.tg) + ' s'));
        setBody(head + '<div class="clk num">0.00</div><p class="q phint">' + (t === 'clock' ? 'The numbers vanish after 3 seconds' : 'Press and hold. The timer hides after 1 second') + '</p>' +
          '<button class="tap big1' + (t === 'hold' ? ' hold' : '') + '" data-pa="' + t + '">' + (t === 'clock' ? 'Start' : 'Hold') + '</button>');
        var btn = $(body, '.big1'), clk = $(body, '.clk'), hint = $(body, '.phint'), hideAt = t === 'clock' ? 3000 : 1000;
        var loop = function () { if (!pp.t0) return; var e = performance.now() - pp.t0; clk.textContent = secs(e); if (e > hideAt && !pp.hid) { pp.hid = 1; clk.classList.add('gone'); hint.textContent = t === 'clock' ? 'Keep counting…' : 'Keep holding…'; } pp.raf = requestAnimationFrame(loop); };
        var start = function () { pp.t0 = performance.now(); vib(15); pp.raf = requestAnimationFrame(loop); };
        var stop = function () { if (!pp.t0) return; var ms = Math.round(performance.now() - pp.t0); pp.t0 = 0; cancelAnimationFrame(pp.raf); vib(25); lock(ms); };
        if (t === 'clock') btn.addEventListener('pointerdown', function (e) { e.preventDefault(); if (!pp.t0) { start(); btn.textContent = 'Stop'; btn.classList.add('on'); } else stop(); });
        else {
          btn.addEventListener('pointerdown', function (e) { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (x) { } if (!pp.t0) { start(); btn.classList.add('on'); btn.textContent = 'Holding'; } });
          ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { btn.addEventListener(ev, stop); });
          btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        }
        return;
      }
      if (t === 'react') {
        if (mine != null) return setBody(head + (mine < 0 ? done('✕', 'False start', 'Wait for green next time', true) : done(mine + '<small>ms</small>', 'Nice reflexes')));
        setBody(head + '<button class="tap big1 react wait" data-pa="react">Wait for it…</button><p class="q phint">Tap when it turns green.</p>');
        var rb = $(body, '.big1'), goIn = Math.max(0, (s.gd || 2000) - (s.pe || 0) - (Date.now() - recvAt));
        pp.tm = setTimeout(function () { rb.classList.remove('wait'); rb.classList.add('go'); rb.textContent = 'TAP!'; pp.goT = performance.now(); requestAnimationFrame(function () { pp.goT = performance.now(); }); vib(30); }, goIn);
        rb.addEventListener('pointerdown', function (e) { e.preventDefault(); if (answered.get(s.qi) != null) return; clearTimeout(pp.tm); vib(20); lock(pp.goT ? Math.max(100, Math.round(performance.now() - pp.goT)) : -1); });
        return;
      }
      if (t === 'count') {
        if (mine != null) return setBody(head + done(String(mine), 'Locked in', 'Watch the big screen'));
        if (!s.ch) return setBody(head + '<div class="center-p"><div class="lookup">👀</div><h2>Look up at the big screen</h2><p class="q">Count the dots!</p></div>');
        pp.num = '';
        return setBody(head + '<p class="ptg">How many?</p><div class="kdisp num">?</div><div class="kpad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, 'OK'].map(function (k) { return '<button data-k="' + k + '"' + (k === 'OK' ? ' class="ok"' : '') + '>' + k + '</button>'; }).join('') + '</div>');
      }
      if (t === 'catch') {
        var fl = s.fl || [0, 0], arr = mine || [];
        if (!fl[1]) return setBody(head + '<div class="center-p"><div class="bigword dim">' + (fl[0] >= fl[4] ? 'Done!' : fl[0] ? 'Next…' : 'Get ready…') + '</div><p class="q">' + Math.min(fl[0], fl[4]) + ' / ' + fl[4] + (fl[5] ? ' · tap the SHAPE' : ' · tap the INK colour') + '</p></div>');
        var my = arr[fl[0]];
        setBody(head + stroopHTML(fl[2], fl[3], fl[5], true) + (my ? '<div class="center-p"><div class="orb' + (my[0] === fl[3] ? '' : ' bad') + '">' + (my[0] === fl[3] ? '✓' : '✕') + '</div><p class="q">' + secs(my[1]) + ' s</p></div>'
          : fl[5] ? '<div class="cpad shp">' + SHP.map(function (c, i) { return '<button data-cc="' + i + '">' + shp(i) + '<span>' + c + '</span></button>'; }).join('') + '</div>'
          : '<div class="cpad">' + STC.map(function (c, i) { return '<button data-cc="' + i + '" style="--c:var(--st' + i + ')">' + c + '</button>'; }).join('') + '</div>'));
        pp.fshow = performance.now(); pp.fk = fl[0];
        return;
      }
      if (t === 'rps') {
        var rp = s.rp || [0, 0], picks = mine || [], j = rp[0], me2 = picks[j];
        if (s.rpv) head = h + '<div class="vs">' + (s.rpv[me.slot] ? 'You vs <b>' + esc(s.rpv[me.slot]) + '</b>' : 'You vs <b>the screen</b>') + '</div>';
        var dots = '<div class="throws">' + [0, 1, 2].map(function (i) { return '<i class="' + (i < j ? 'was' : i === j ? 'on' : '') + '"></i>'; }).join('') + '</div>';
        if (rp[1] === 0) {
          if (me2 != null) return setBody(head + dots + done(RPSE[me2], 'Locked in', 'Waiting for the others'));
          return setBody(head + dots + '<div class="rpad">' + RPSE.map(function (e, i) { return '<button data-rp="' + i + '"><span>' + e + '</span>' + RPSN[i] + '</button>'; }).join('') + '</div>');
        }
        var opp = -1, who = 'the screen', out;
        if (s.rpg && me.g >= 0 && s.rpg[me.g]) { var gg = s.rpg[me.g], gn = s.gr && s.gr[me.g] ? s.gr[me.g][0] : 'Your team'; return setBody(head + dots + done(gg[0] >= 0 ? RPSE[gg[0]] : '·', esc(gn) + (gg[1] === 1 ? ' win the throw!' : gg[1] === 0 ? ' lose this one' : gg[1] === .5 ? ': draw' : ' · ' + Math.round(gg[1] * 100) + '%'), me2 != null ? 'You voted ' + RPSE[me2] : 'You didn\'t vote')); }
        if (s.rpo && s.rpo[me.slot] != null) { opp = s.rpo[me.slot]; who = (s.du && s.du[me.slot]) || (s.rpv && s.rpv[me.slot]) || (s.rpv ? 'the screen' : '') || (s.sp ? (s.sp.filter(function (x) { return x[0] !== me.slot; })[0] || [0, 'them'])[1] : 'them'); }
        else if (s.rph != null) opp = s.rph;
        out = rpsOut(me2, opp);
        return setBody(head + dots + '<div class="center-p pdone"><div class="hands sm"><span class="hand slam">' + (me2 != null ? RPSE[me2] : '·') + '</span><b class="vs">vs</b><span class="hand slam">' + (opp >= 0 ? RPSE[opp] : '·') + '</span></div><h2>' + (me2 == null ? 'Missed it' : out === 1 ? 'You win!' : out === .5 ? 'Draw' : 'You lose') + '</h2><p class="q">vs ' + esc(who) + '</p></div>');
      }
    }
    function partyTap(el) {
      var d = el.dataset;
      if (d.k != null) {
        vib(8);
        if (d.k === 'OK') { if (pp.num) lock(+pp.num); return; }
        pp.num = d.k === '⌫' ? (pp.num || '').slice(0, -1) : ((pp.num || '') + d.k).replace(/^0+(?=\d)/, '').slice(0, 3);
        $(body, '.kdisp').textContent = pp.num || '?'; return;
      }
      if (d.cc != null && s.fl && s.fl[1] && pp.fk === s.fl[0]) {
        var arr = (answered.get(s.qi) || []).slice(); if (arr[pp.fk]) return;
        arr[pp.fk] = [+d.cc, Math.max(80, Math.round(performance.now() - pp.fshow))]; answered.set(s.qi, arr); vib(15);
        send({ t: 'answer', id: id, q: s.qi, a: arr }); render(true); return;
      }
      if (d.rp != null && s.rp && s.rp[1] === 0) {
        var pk = (answered.get(s.qi) || []).slice(); if (pk[s.rp[0]] != null) return;
        pk[s.rp[0]] = +d.rp; answered.set(s.qi, pk); vib(20);
        send({ t: 'answer', id: id, q: s.qi, a: [s.rp[0], +d.rp] }); render(true);
      }
    }
    function partyResult(r, rv, sub) {
      var t = rv.pty, pv = r[6], pl = r[7], calm = !!s.k, big, line = '', title;
      var place = pl && !calm ? (r[9] ? '=' : '') + ordn(pl) + ({ clock: ' closest', hold: ' closest', count: ' closest', react: ' fastest' }[t] || ' place') : '';
      if (pv == null) { big = '–'; title = 'Missed it'; }
      else switch (t) {
        case 'clock': case 'hold': big = secs(pv) + '<small>s</small>'; line = 'Off by ' + secs(Math.abs(pv - rv.tg)) + ' s'; break;
        case 'react': big = pv < 0 ? '✕' : pv + '<small>ms</small>'; if (pv < 0) { title = 'False start'; place = ''; } break;
        case 'count': big = String(pv); line = 'It was ' + rv.n; break;
        case 'catch': big = pv + '<small>/' + rv.nf + '</small>'; line = r[8] ? 'Average ' + secs(r[8]) + ' s' : ''; break;
        case 'rps': { var wd = r[8] || [0, 0]; big = wd[0] + '<small>' + (wd[0] === 1 ? 'win' : 'wins') + '</small>'; line = wd[1] ? plural(wd[1], 'draw') : ''; break; }
      }
      title = title || place || (calm ? 'Nice one' : 'Round over');
      setBody('<div class="center-p pres-p"><div class="pbig num' + (pv == null || pv < 0 ? ' bad' : '') + '">' + big + '</div><h2>' + title + '</h2>' + (r[0] ? '<div class="pts">+' + fmt(r[0]) + '</div>' : '') + (line ? '<p class="q">' + line + '</p>' : '') + (sub ? '<p class="vs">' + sub + '</p>' : '') + '</div>');
    }
    function orderUI(pre) {
      var it = s.q.it;
      setBody(pre + '<div class="ord">' + it.map(function (x, i) { var n = me.ord.indexOf(i); return '<button class="' + (n >= 0 ? 'set' : '') + '" data-ord="' + i + '"><b>' + (n >= 0 ? n + 1 : '') + '</b>' + esc(x) + '</button>'; }).join('') + '</div><div style="display:flex;gap:10px;justify-content:center"><button class="btn ghost" data-a="oclr">Clear</button><button class="btn" data-a="olock"' + (me.ord.length === it.length ? '' : ' disabled') + '>Lock in</button></div>');
    }
    var lastBz = '';
    function partial(force) {
      if (!s || s.ph !== 'question' || s.q.ty !== 'buzz' || answered.get(s.qi) == null) return;
      var st = $(body, '.buzzst'); if (!st) return;
      var pos = s.bz ? s.bz.map(function (x) { return x[0]; }).indexOf(me.slot) : -1, k = pos + ':' + (s.bz && s.bz[0] ? s.bz[0][1] : '');
      if (!force && k === lastBz && st.firstChild) return; lastBz = k;
      st.innerHTML = pos === 0 ? '<div class="orb" style="--c:var(--m);--ct:var(--mtx)">!</div><h2>You\'re up!</h2><p>Say your answer out loud</p>'
        : pos > 0 ? '<div class="orb" style="--c:var(--y);--ct:var(--a3t)">' + (pos + 1) + '</div><h2>You\'re ' + ordn(pos + 1) + ' in the queue</h2><p class="q">' + esc(s.bz[0][1]) + ' is answering first.</p>'
        : '<div class="orb" style="--c:' + gc() + ';--ct:' + ink(gc()) + '">✓</div><h2>Buzzed</h2><p class="q">Watch the big screen.</p>';
    }
    function pReveal() {
      var r = res(), rv = s.rv || {}, t = s.q.ty, h = '';
      if (!r) return setBody('<div class="center-p"><h2>Watch the big screen</h2><p class="q">You will play from the next question.</p></div>');
      var dr = s.dr && s.dr[me.slot], calm = !!s.k, sub = '';
      if (dr) sub = dr[0] === 1 ? 'You beat ' + esc(dr[2]) + (dr[1] ? ' by ' + (dr[1] / 10).toFixed(1) + ' s' : '') : dr[0] === 0 ? esc(dr[2]) + ' took this duel' + (dr[1] && r[2] === 1 ? ' by ' + (dr[1] / 10).toFixed(1) + ' s' : '') : dr[0] === 2 ? 'Bye this round' : 'No winner in this duel';
      if (rv.spot && r[2] !== -1 && !s.dr) sub = rv.spot[2] < 0 ? 'Neither got it' : esc(rv.spot[rv.spot[2]]) + ' won the spotlight';
      if (s.m === 'last' && r[4] && r[2] === 0 && !me.wasOut) sub = 'You\'re out. Stay and predict for points.';
      else if (s.m === 'last' && !r[4] && r[2] === 1) sub = 'Still standing' + (s.al ? ' · ' + s.al + ' left' : '');
      if (dr && dr[0] === 4) sub = 'Draw with ' + esc(dr[2]);
      if (rv.pty) { partyResult(r, rv, sub); me.wasOut = !!r[4]; return; }
      var ansTxt = '';
      if (rv.ci != null && rv.ci >= 0) ansTxt = 'Answer: ' + esc((t === 'tf' ? tfOpts() : s.q.o)[rv.ci]);
      if (t === 'slider' && rv.ans != null) ansTxt = 'Answer: ' + esc(rv.ans);
      if (t === 'buzz') ansTxt = 'Answer: ' + esc(rv.ans);
      if (r[2] === 1) h = '<div class="orb">✓</div><h2>Correct</h2><div class="pts">+' + fmt(r[0]) + '</div>' + (r[3] >= 2 && !calm ? '<p><b style="color:var(--y)">' + r[3] + ' in a row</b></p>' : '');
      else if (r[2] === 0) h = '<div class="orb bad">✕</div><h2>Not this time</h2>' + (r[0] ? '<div class="pts">+' + fmt(r[0]) + '</div><p class="q">for getting close</p>' : '') + '<p class="q">' + CHEER[(s.qi + me.slot) % CHEER.length] + '</p>';
      else h = '<div class="orb" style="--c:' + gc() + ';--ct:' + ink(gc()) + '">' + (t === 'tug' ? '💪' : '★') + '</div><h2>' + (t === 'poll' || t === 'cloud' ? 'Thanks for sharing' : t === 'tug' ? (s.gr ? 'Tug over' : 'Time\'s up') : 'Round over') + '</h2>' + (r[0] ? '<div class="pts">+' + fmt(r[0]) + '</div>' : '');
      setBody('<div class="center-p">' + h + (sub ? '<p class="vs">' + sub + '</p>' : '') + (ansTxt && r[2] !== 1 ? '<p class="q">' + ansTxt + '</p>' : '') + (rv.why ? '<p class="q" style="font-size:.98rem">' + esc(rv.why) + '</p>' : '') + '</div>');
      me.wasOut = !!r[4];
    }
    function standing() {
      var r = res(), h = '';
      if (s.gr && me.g >= 0 && s.gr[me.g]) {
        var srt = s.gr.map(function (g, i) { return [g[3], i]; }).sort(function (a, b) { return b[0] - a[0]; }), gp = srt.map(function (x) { return x[1]; }).indexOf(me.g) + 1, g = s.gr[me.g];
        h += '<p><b style="color:' + txc(g[1]) + '">' + esc(g[0]) + '</b> ' + (gp === 1 ? 'is in the lead' : 'is ' + ordn(gp)) + ' · ' + fmt(g[3]) + '</p>';
      }
      return { r: r, h: h };
    }
    function pBoard() {
      var st = standing(), r = st.r;
      if (!r) return setBody('<div class="center-p"><h2>Watch the big screen</h2></div>');
      var calm = !!s.k;
      setBody('<div class="center-p"><div class="orb" style="--c:' + gc() + ';--ct:' + ink(gc()) + '">' + (calm ? '★' : r[1]) + '</div><h2>' + (calm ? 'Nice work so far' : 'You\'re ' + ordn(r[1])) + '</h2><p class="pts" style="font-size:1.8rem">' + fmt(r[5]) + '</p>' + st.h + (s.m === 'last' ? '<p class="q">' + (r[4] ? 'Spectating: keep predicting' : 'Still standing') + '</p>' : '') + '</div>');
    }
    function pPodium() {
      var st = standing(), r = st.r, calm = !!s.k;
      if (!r) return setBody('<div class="center-p"><h2>Game over</h2><p class="q">Thanks for playing.</p></div>');
      var c = r[1] === 1 ? 'var(--y)' : r[1] === 2 ? 'var(--a5)' : r[1] === 3 ? 'var(--o)' : gc(), ct = r[1] === 2 ? 'var(--a5t)' : r[1] > 3 ? ink(c) : '';
      var win = '';
      if (s.gr) { var best = s.gr.map(function (g, i) { return [g[3], i]; }).sort(function (a, b) { return b[0] - a[0]; })[0][1]; win = best === me.g ? '<p><b style="color:' + txc(s.gr[best][1]) + '">' + esc(s.gr[best][0]) + ' win!</b> Your ' + (s.m === 'room' ? 'room' : 'team') + ' took it.</p>' : '<p class="q">' + esc(s.gr[best][0]) + ' win this one.</p>'; }
      setBody('<div class="center-p"><div class="orb" style="--c:' + c + (ct ? ';--ct:' + ct : '') + '">' + (calm ? '★' : r[1]) + '</div><h2>' + (calm ? 'Thanks for playing' : r[1] <= 3 ? 'You finished ' + ordn(r[1]) + '!' : 'You finished ' + ordn(r[1])) + '</h2><p class="pts" style="font-size:1.8rem">' + fmt(r[5]) + ' pts</p>' + win + '</div>');
    }
    function act(a, el) {
      switch (a) {
        case 'code': { var v = $(body, '.codein').value.replace(/\D/g, ''); if (v.length !== 6) { toast('Enter the 6-digit code'); return; } code = v; connect(); break; }
        case 'join': {
          var n = cleanName(me.name); if (!me.name.trim()) { toast('Pick a nickname'); return; }
          if (s && s.m === 'room' && s.gr && me.pick < 0) { toast('Pick where you are playing from'); return; }
          me.name = n; doJoin(); break;
        }
        case 'another': me.kicked = false; s = null; code = ''; if (conn) conn.close(); conn = null; codeScreen(); break;
        case 'slide': lock(+$(body, 'input').value); break;
        case 'word': { var w = $(body, 'input').value.trim().split(/\s+/)[0]; if (!w) return; lock(w.slice(0, 18)); break; }
        case 'oclr': me.ord = []; orderUI(qHead()); break;
        case 'olock': lock(me.ord.slice()); break;
        case 'buzz': answered.set(s.qi, 1); send({ t: 'buzz', id: id }); render(true); break;
      }
    }
    function onClick(e) {
      var el = e.target.closest('button'); if (!el || !root.contains(el)) return;
      if (el.dataset.r != null) { if (Date.now() - lastReact < 350) return; lastReact = Date.now(); send({ t: 'react', id: id, e: +el.dataset.r }); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); return; }
      if (el.dataset.g != null) { me.pick = +el.dataset.g; $$(body, '.gbtn').forEach(function (b) { b.classList.toggle('on', b === el); }); return; }
      if (el.dataset.ans != null) { el.classList.add('pick'); vib(12); lock(+el.dataset.ans); return; }
      if (el.dataset.k != null || el.dataset.cc != null || el.dataset.rp != null) { partyTap(el); return; }
      if (el.dataset.pick != null) { lock(+el.dataset.pick); return; }
      if (el.dataset.ord != null) { var i = +el.dataset.ord, k = me.ord.indexOf(i); if (k >= 0) me.ord.splice(k, 1); else me.ord.push(i); var pre = body.innerHTML.split('<div class="ord">')[0]; orderUI(pre); return; }
      if (el.dataset.a) act(el.dataset.a, el);
    }
    root.addEventListener('click', onClick);
    if (code) connect(); else codeScreen();
    return {
      destroy: function () { dead = true; clearInterval(wd); clearInterval(tapIv); clearInterval(joinIv); root.removeEventListener('click', onClick); if (conn) { send({ t: 'leave', id: id }); conn.close(); } root.innerHTML = ''; },
      id: id
    };
  }

  /* ---------- router ---------- */
  var cur = null;
  function route() {
    if (cur && cur.destroy) cur.destroy(); cur = null;
    var app = document.getElementById('app'); app.innerHTML = ''; app.onclick = null;
    var p = new URLSearchParams(location.search), h = location.hash;
    if (h === '#host') cur = Host(app);
    else if (h === '#join' || p.get('code')) { cur = Player(app, { code: pendingCode || p.get('code') || '' }); pendingCode = ''; }
    else cur = Home(app);
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', function () { if (cur && cur.destroy && location.hash !== '#host') { } });
  window.PTPlay = { route: route, Player: Player };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', route); else route();
})();
