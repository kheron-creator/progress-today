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

  /* Two topics per game: 'ptplay-CODE' (host -> phones, state) and 'ptplay-CODE-up' (phones -> host, intents).
     The host listens on -up and sends on the main topic; everyone else does the opposite, so phones never see each
     other's intents (scale + privacy). */
  function topics(code, role) { var dn = 'ptplay-' + code, up = dn + '-up'; return role === 'host' ? { listen: up, say: dn } : { listen: dn, say: up }; }
  /* ---- demo bus (same two-topic shape; BroadcastChannel carries it across tabs) ---- */
  var bus = {}; // topic -> {conns:Set, refs, bc}
  function topic(name) {
    var b = bus[name];
    if (!b) {
      b = bus[name] = { conns: new Set(), refs: 0, bc: null };
      try {
        b.bc = new BroadcastChannel(name);
        b.bc.onmessage = function (e) { b.conns.forEach(function (c) { c.deliver(e.data); }); };
      } catch (e) { b.bc = null; }
    }
    b.refs++; return b;
  }
  function untopic(name) { var b = bus[name]; if (b && --b.refs <= 0) { if (b.bc) try { b.bc.close(); } catch (e) {} delete bus[name]; } }
  function demoOpen(code, role, onMessage) {
    var tp = topics(code, role), L = topic(tp.listen), S = topic(tp.say), closed = false;
    var conn = {
      deliver: function (m) { if (!closed) try { onMessage(m); } catch (e) { console.warn(e); } },
      send: function (msg) {
        if (closed) return;
        var data = JSON.parse(JSON.stringify(msg));
        S.conns.forEach(function (c) { if (c !== conn) setTimeout(function () { if (S.conns.has(c)) c.deliver(data); }, 15 + Math.random() * 25); });
        if (S.bc) try { S.bc.postMessage(data); } catch (e) {}
      },
      close: function () { if (closed) return; closed = true; L.conns.delete(conn); untopic(tp.listen); untopic(tp.say); }
    };
    L.conns.add(conn);
    return Promise.resolve({ send: conn.send, close: conn.close, live: false });
  }

  function liveOpen(code, role, onMessage) {
    var tp = topics(code, role), cfg = { config: { broadcast: { self: false, ack: false } } };
    var ch = client.channel(tp.listen, cfg);
    /* Phones never join the send topic: supabase-js delivers broadcasts on an unjoined channel over HTTP, so a phone
       never receives the other phones' intents. */
    var out = client.channel(tp.say, cfg);
    ch.on('broadcast', { event: 'm' }, function (p) { try { onMessage(p.payload); } catch (e) { console.warn(e); } });
    /* The host sends state often, so it joins its send topic too (nobody else sends there, self:false = silent). */
    var ready = role === 'host' ? Promise.all([subscribe(ch, 6000), subscribe(out, 6000)]) : subscribe(ch, 6000);
    return ready.then(function () {
      return {
        live: true,
        send: function (msg) { try { var r = out.send({ type: 'broadcast', event: 'm', payload: msg }); if (r && r.catch) r.catch(function () {}); } catch (e) {} },
        close: function () { try { client.removeChannel(ch); } catch (e) {} try { client.removeChannel(out); } catch (e) {} }
      };
    }, function (e) { try { client.removeChannel(ch); client.removeChannel(out); } catch (x) {} throw e; });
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
