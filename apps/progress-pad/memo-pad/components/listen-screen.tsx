/** The public player for a shared memo. No sign-in needed. */
export function ListenScreen() {
  return (
    <>
      <main className="lp">
        <header><img src="/memo-pad/logo.png" alt="Progress Today" className="lplogo" /></header>
        <div className="yt" id="yt">
          <canvas className="lviz" id="lViz" />
          <div className="lsw" id="lSw" role="group" aria-label="View style">
            <button type="button" data-v="captions">Captions</button>
            <button type="button" data-v="wave">Waves</button>
            <button type="button" data-v="bars">Bars</button>
            <button type="button" data-v="circle">Circle</button>
            <button type="button" data-v="lofi">Lofi</button>
          </div>
          <div className="lsw lscn" id="lScn" role="group" aria-label="Lofi scene" hidden />
          <div className="lsw lscn lcst" id="lCst" role="group" aria-label="Caption style" hidden />
          <div className="ych" id="lCh" />
          <div className="lcap cs-drift cc-green" id="lCap">
            <div className="lclt" id="lListen" title="Time spent listening to this link on this device">
              <i aria-hidden="true" />
              <span id="lListenT">0 min</span>
              <small>listened</small>
            </div>
            <div className="lcring" aria-hidden="true" />
            <div className="lcpv" id="lCapPv" />
            <div className="lccard" id="lCapCard">
              <div className="lccnt" id="lCapCnt" />
              <div className="lcline" id="lCapLine" />
            </div>
            <div className="lcnx" id="lCapNx" />
          </div>
          <div className="lsent" id="lSent" />
          <div className="ytap" id="ytap">
            <span className="yl" id="yl">-15</span>
            <span className="yr" id="yr">+15</span>
          </div>
          <button className="ybig" id="ybig" aria-label="Play">
            <svg viewBox="0 0 24 24">
              <path className="ip" d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
              <path className="ipa" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
            </svg>
          </button>
          <div className="ybar">
            <div className="lbar" id="lBar">
              <div className="ltrack"><i id="lFill" /></div>
              <b id="lDot" />
              <div className="lticks" id="lTicks" />
            </div>
            <div className="yrow">
              <button id="lPlay" className="yb" aria-label="Play" title="Play (k)">
                <svg viewBox="0 0 24 24">
                  <path className="ip" d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
                  <path className="ipa" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
                </svg>
              </button>{" "}
              <button
                id="lPrevCh"
                className="yb"
                aria-label="Previous affirmation"
                title="Previous affirmation (press twice for chapter)"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M6 5h2.5v14H6zM19 5.9v12.2a.8.8 0 0 1-1.2.7L9.6 12.7a.8.8 0 0 1 0-1.4l8.2-6.1a.8.8 0 0 1 1.2.7z" />
                </svg>
              </button>{" "}
              <button
                id="lNextCh"
                className="yb"
                aria-label="Next affirmation"
                title="Next affirmation (press twice for chapter)"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M15.5 5H18v14h-2.5zM5 5.9v12.2a.8.8 0 0 0 1.2.7l8.2-6.1a.8.8 0 0 0 0-1.4L6.2 5.2A.8.8 0 0 0 5 5.9z" />
                </svg>
              </button>{" "}
              <button id="lBack" className="yb ysk" aria-label="Back 15 seconds" title="Back 15 seconds (j)">
                <svg viewBox="0 0 24 24">
                  <path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z" />
                  <text x="12" y="16.3" textAnchor="middle">15</text>
                </svg>
              </button>{" "}
              <button id="lFwd" className="yb ysk" aria-label="Forward 15 seconds" title="Forward 15 seconds (l)">
                <svg viewBox="0 0 24 24">
                  <path d="M12 5V2l5 4-5 4V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z" />
                  <text x="12" y="16.3" textAnchor="middle">15</text>
                </svg>
              </button>{" "}
              <button id="lRep" className="yb" aria-label="Repeat this memo" title="Repeat this memo (r)" aria-pressed="false">
                <svg viewBox="0 0 24 24">
                  <path d="M7 7h10v3l4-4-4-4v3H5v6h2zM17 17H7v-3l-4 4 4 4v-3h12v-6h-2z" />
                </svg>
              </button>{" "}
              <span className="ytime"><span id="lNow">0:00</span> / <span id="lDur">0:00</span></span>{" "}
              <span className="ychn" id="lChn" />{" "}
              <span className="ysp" />{" "}
              <button id="lLight" className="yb" aria-label="Light mode" title="Light mode">
                <svg viewBox="0 0 24 24">
                  <path className="sun" d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v3h-2zM11 20h2v3h-2zM1 11h3v2H1zM20 11h3v2h-3zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4zM16.3 17.7l1.4-1.4 2.1 2.1-1.4 1.4zM4.2 18.4l2.1-2.1 1.4 1.4-2.1 2.1zM16.3 6.3l2.1-2.1 1.4 1.4-2.1 2.1z" />
                  <path className="moon" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
                </svg>
              </button>{" "}
              <button id="lBlack" className="yb" aria-label="Blackout" title="Blackout">
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="5" width="18" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
                  <rect x="6" y="8" width="12" height="6" rx=".5" />
                  <path d="M8 20h8v2H8z" />
                </svg>
              </button>{" "}
              <button id="lFull" className="yb" aria-label="Full screen" title="Full screen (f)">
                <svg viewBox="0 0 24 24">
                  <path className="fin" d="M3 3h6v2H5v4H3zM15 3h6v6h-2V5h-4zM3 15h2v4h4v2H3zM19 15h2v6h-6v-2h4z" />
                  <path className="fout" d="M7 3h2v6H3V7h4zM15 3h2v4h4v2h-6zM3 15h6v6H7v-4H3zM15 15h6v2h-4v4h-2z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
        <h1 id="lTitle">Loading…</h1>
        <div className="lby">
          <img src="/memo-pad/favicon-64.png" alt="" />
          <span><b>MemoPad</b><br />Did you get the message?</span>
        </div>
        <div className="lmix" id="lMix" role="group" aria-label="Shared settings" hidden>
          <small>Shared the way they listen</small>
          <button type="button" id="lBeatTog" aria-pressed="true" hidden />
          <button type="button" id="lGapTog" aria-pressed="true" hidden />
          <button type="button" id="lRateTog" aria-pressed="true" hidden />
        </div>
        <h2 className="lchh" id="lChh" hidden>Chapters</h2>
        <section className="lchaps" id="lChaps" />
        <footer>
          <b>MemoPad</b>{" "}
          by Progress Today · Did you get the message?
          <br />
          <a href="/memo-pad">Make your own on MemoPad</a>
        </footer>
      </main>
      <div className="blackout" id="blackout" hidden>
        <div className="bhint" id="bHint">Audio keeps playing. Double tap to come back.</div>
      </div>
      <audio id="lAudio" preload="metadata" playsInline />
    </>
  );
}
