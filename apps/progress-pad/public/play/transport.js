/* Progress Today Play: transport. Live = Supabase Realtime broadcast; Demo = in-page bus (+ BroadcastChannel across tabs). */
(function () {
  'use strict';
  var LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js';
  var STAGING = { url: 'https://ytcxewmdzpmhoqueydfr.supabase.co', key: 'sb_publishable_H3Hmijn6ZxQIvAH1o6_rkw_N1YW1Q_4' };
  var live = false, client = null, forcedDemo = false;
  var qs = new URLSearchParams(location.search);
  if (qs.get('demo') === '1' || qs.get('live') === '0' || window.PT_PLAY_DEMO) forcedDemo = true;

  function loadScript(src, ms) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); var done = false;
      var to = setTimeout(function () { if (!done) { done = true; rej(new Error('timeout')); } }, ms || 6000);
      s.src = src; s.async = true;
      s.onload = function () { if (!done) { done = true; clearTimeout(to); res(); } };
      s.onerror = function () { if (!done) { done = true; clearTimeout(to); rej(new Error('load')); } };
      document.head.appendChild(s);
    });
  }
  function getConfig() {
    if (window.PT_PLAY_CONFIG && window.PT_PLAY_CONFIG.url) return Promise.resolve(window.PT_PLAY_CONFIG);
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var t = setTimeout(function () { ctl && ctl.abort(); }, 2500);
    return fetch('/play/config.json', ctl ? { signal: ctl.signal, cache: 'no-store' } : {})
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (c) { clearTimeout(t); return c && c.url && c.key ? c : STAGING; })
      .catch(function () { clearTimeout(t); return STAGING; });
  }
  function subscribe(ch, ms) {
    return new Promise(function (res, rej) {
      var done = false;
      var to = setTimeout(function () { if (!done) { done = true; rej(new Error('subscribe timeout')); } }, ms || 6000);
      try {
        ch.subscribe(function (status) {
          if (done) return;
          if (status === 'SUBSCRIBED') { done = true; clearTimeout(to); res(); }
          else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') { done = true; clearTimeout(to); rej(new Error(status)); }
        });
      } catch (e) { done = true; clearTimeout(to); rej(e); }
    });
  }

  var ready = (forcedDemo ? Promise.resolve(false) : getConfig().then(function (cfg) {
    return (window.supabase ? Promise.resolve() : loadScript(LIB, 6000)).then(function () {
      client = window.supabase.createClient(cfg.url, cfg.key, { realtime: { params: { eventsPerSecond: 30 } } });
      var probe = client.channel('ptplay-probe-' + Math.random().toString(36).slice(2, 8), { config: { broadcast: { self: false, ack: false } } });
      return subscribe(probe, 6000).then(function () {
        client.removeChannel(probe); return true;
      }, function () { try { client.removeChannel(probe); } catch (e) {} return false; });
    });
  })).catch(function () { return false; }).then(function (ok) { live = !!ok; return live; });

  /* ---- demo bus ---- */
  var bus = {}; // code -> {conns:Set, bc}
  function demoOpen(code, role, onMessage) {
    var b = bus[code];
    if (!b) {
      b = bus[code] = { conns: new Set(), bc: null };
      try {
        b.bc = new BroadcastChannel('ptplay-' + code);
        b.bc.onmessage = function (e) { b.conns.forEach(function (c) { c.deliver(e.data); }); };
      } catch (e) { b.bc = null; }
    }
    var conn = {
      deliver: function (m) { try { onMessage(m); } catch (e) { console.warn(e); } },
      send: function (msg) {
        var data = JSON.parse(JSON.stringify(msg));
        b.conns.forEach(function (c) { if (c !== conn) setTimeout(function () { if (b.conns.has(c)) c.deliver(data); }, 15 + Math.random() * 25); });
        if (b.bc) try { b.bc.postMessage(data); } catch (e) {}
      },
      close: function () { b.conns.delete(conn); if (!b.conns.size) { if (b.bc) try { b.bc.close(); } catch (e) {} delete bus[code]; } }
    };
    b.conns.add(conn);
    return Promise.resolve({ send: conn.send, close: conn.close, live: false });
  }

  function liveOpen(code, role, onMessage) {
    var ch = client.channel('ptplay-' + code, { config: { broadcast: { self: false, ack: false } } });
    ch.on('broadcast', { event: 'm' }, function (p) { try { onMessage(p.payload); } catch (e) { console.warn(e); } });
    return subscribe(ch, 6000).then(function () {
      return {
        live: true,
        send: function (msg) { try { ch.send({ type: 'broadcast', event: 'm', payload: msg }); } catch (e) {} },
        close: function () { try { client.removeChannel(ch); } catch (e) {} }
      };
    }, function (e) { try { client.removeChannel(ch); } catch (x) {} throw e; });
  }

  window.PTTransport = {
    ready: ready,
    isLive: function () { return live; },
    isForcedDemo: function () { return forcedDemo; },
    goDemo: function () { live = false; },
    open: function (code, role, onMessage) {
      if (live) return liveOpen(code, role, onMessage).catch(function () { live = false; return demoOpen(code, role, onMessage); });
      return demoOpen(code, role, onMessage);
    },
    openDemo: demoOpen,
    loadScript: loadScript
  };
})();
