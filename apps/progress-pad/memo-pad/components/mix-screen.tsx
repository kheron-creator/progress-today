/** Play: your affirmations over a beat. */
export function PlayScreen() {
  return (
    <>
      <main className="cp">
        <header className="top">
          <a href="/memo-pad" className="brand">
            <img src="/memo-pad/favicon-64.png" alt="" />
            <span><b>MemoPad</b><i>Did you get the message?</i></span>
          </a>
          <nav className="tabs">
            <a href="/memo-pad">Home</a>
            <a href="/memo-pad/reader">Reader</a>
            <a href="/memo-pad/mix" className="on">Play</a>
            <a href="/memo-pad?fav=1" className="favtab">★ Favourites</a>
          </nav>
        </header>
        <h1>Play over music</h1>
        <p className="sub">
          Your affirmations on top, your favourite beat underneath.{" "}
          <span className="pilot">Pilot</span>
        </p>
        <div className="rp cap" id="rp">
          <canvas id="vizC" />
          <div className="lsw" id="viewSw" role="group" aria-label="View style">
            <button type="button" data-v="cap" className="on">Captions</button>
            <button type="button" data-v="bars">Bars</button>
            <button type="button" data-v="time">Time</button>
          </div>
          <div className="ych" id="rCh" />
          <div className="vtime" id="vTime" hidden><b id="vClock">0:00</b><small id="vSub">of this track</small></div>
          <div className="lsent" id="vCap">
            <span className="in">Pick your affirmations below, add a beat, then press Play both.</span>
          </div>
        </div>
        <div className="row prog">
          <span id="tNow">0:00</span>
          <input id="seek" type="range" min="0" max="1000" defaultValue="0" />
          <span id="tDur">0:00</span>
        </div>
        <div className="savebar">
          <button id="play" className="go">PLAY BOTH</button>
          <button id="saveMp3" className="ghost" type="button">💾 Save as MP3</button>
          <button
            id="mSet"
            className="setic"
            type="button"
            aria-label="Voice, beat and speed"
            title="Voice, beat and speed"
          >
            <svg viewBox="0 0 24 24"><path d="M4 7h10v2H4zM17 6h3v4h-3zM4 15h3v2H4zM10 14h10v4H10z" /></svg>
          </button>
        </div>
        <button id="saveVid" className="ghost wide" type="button">🎬 Save as video</button>
        <div className="vidopts">
          <label>
            Look{" "}
            <select id="vidLook">
              <option value="glass">🌧 Rain on glass</option>
              <option value="neon">🌃 Neon message</option>
              <option value="path">🌄 The forward path</option>
              <option value="boat">⛵ Paper boat</option>
              <option value="breathe">🫧 Breathe</option>
              <option value="bars">Bars</option>
              <option value="circle">Circle</option>
              <option value="cap">Plain dark</option>
            </select>
          </label>
          <label>
            Size{" "}
            <select id="vidSize">
              <option value="wide">Wide · YouTube</option>
              <option value="tall">Tall · Shorts, Reels, TikTok</option>
            </select>
          </label>
          <label id="vidPartL" hidden>
            Part{" "}
            <select id="vidPart"><option value="all">Whole track</option></select>
          </label>
        </div>
        <p className="hint" id="saveInfo" />
        <div className="vidouts" id="vidOut" hidden />
        <section className="step">
          <h2><b>1</b> Affirmations</h2>
          <div className="chips" id="aMode">
            <button data-a="memo" className="on">My MemoPad</button>{" "}
            <button data-a="file">A file</button>{" "}
            <button data-a="paste">Paste words</button>{" "}
            <button data-a="write">✦ Write for me</button>
          </div>
          <div className="row" data-ap="memo">
            <select id="memo" style={{ flex: 1 }}><option value="">Loading your memos…</option></select>
          </div>
          <div className="row" data-ap="file" hidden>
            <input id="aFile" type="file" accept="audio/*" />
            <span className="hint">e.g. an MP3 from ElevenLabs or from the Reader.</span>
          </div>
          <div data-ap="paste" hidden>
            <textarea
              id="pasteText"
              rows={6}
              placeholder="Paste your affirmations here, one per line. Lines starting with # become chapter titles."
              style={{ width: "100%", boxSizing: "border-box" }}
            />
            <p className="fq">Voice</p>
            <div className="vrow" id="pVoices" />
            <div className="row">
              <button id="pasteRead" className="go small" type="button">▶ Read it in this voice</button>
              <button id="pasteStop" className="ghost" type="button" hidden>Stop</button>
            </div>
            <p className="hint" id="pasteInfo">
              Tap a voice to hear it. Then it reads your words here, so you can play it over a beat and Save as MP3.
            </p>
            <p className="hint">
              Want a free voice instead?{" "}
              <button type="button" className="lnk" id="pasteReader">Open it in the Reader</button>
            </p>
          </div>
          <div data-ap="write" hidden>
            <input
              id="wGoal"
              type="text"
              maxLength={300}
              placeholder="What do you want? e.g. feel calm and confident at work"
              autoComplete="off"
              style={{ width: "100%", boxSizing: "border-box" }}
            />
            <p className="fq">Writing style</p>
            <div className="chips small" id="wStyle">
              <button data-s="mixed" className="on">Mixed</button>
              <button data-s="simple">Simple</button>
              <button data-s="vivid">Vivid</button>
              <button data-s="coach">Coach</button>
            </div>
            <p className="fq">How many lines?</p>
            <div className="chips small" id="wMany">
              <button data-n="25" className="on">25</button>
              <button data-n="50">50</button>
              <button data-n="100">100</button>
              <button data-n="500">500</button>
              <button data-n="750">750</button>
              <button data-n="1000">1,000</button>
            </div>
            <p className="fq">Start with an introduction?</p>
            <div className="chips small" id="wIntro">
              <button data-i="1" className="on">Yes</button>
              <button data-i="0">No</button>
            </div>
            <input
              id="wIntroHow"
              type="text"
              maxLength={300}
              placeholder="Introduction your way (optional), e.g. short and upbeat, mention my kids"
              autoComplete="off"
              style={{ width: "100%", boxSizing: "border-box", marginTop: "6px" }}
            />
            <p className="hint" style={{ marginTop: "4px" }}>
              Leave it blank for the basic one: &quot;Thank you for pressing play, let&apos;s make progress today&quot;, the title, what it&apos;s about and how it helps.
            </p>
            <div className="row"><button id="wGo" className="go small" type="button">✦ Write it for me</button></div>
            <p className="hint" id="wInfo">
              Sign in on the MemoPad home page first. Over 50 lines come in titled chapters of 50. Then pick a voice and it reads them here.
            </p>
          </div>
        </section>
        <section className="step">
          <h2><b>2</b> Music</h2>
          <div className="chips" id="mMode">
            <button data-m="mp" className="on">MemoPad beats</button>{" "}
            <button data-m="yt">YouTube</button>{" "}
            <button data-m="file">My own file</button>
          </div>
          <div className="moods" data-mp="mp" id="mpBeats" />
          <div className="moods" data-mp="yt" id="presets" hidden />
          <div className="row" data-mp="yt" hidden>
            <input id="yt" type="text" placeholder="Paste a YouTube link (song or playlist)" autoComplete="off" />
            <button id="ytLoad" className="ghost">Load</button>
          </div>
          <div className="row" data-mp="file" hidden><input id="mFile" type="file" accept="audio/*" /></div>
          <div className="ytrec" id="ytRec" hidden>
            <h5>Recently played <button type="button" id="ytRecClr" className="lnk">Clear</button></h5>
            <div id="ytRecList" />
          </div>
          <p className="hint" id="bothNote" hidden />
          <div className="ytbox" id="ytBox" hidden><div id="ytPlayer" /></div>
        </section>
        <section className="step">
          <h2><b>3</b> Balance</h2>
          <label className="vol big">
            <span>Affirmations</span>{" "}
            <input id="aVol" type="range" min="0" max="200" defaultValue="100" />
          </label>{" "}
          <label className="vol big">
            <span>Music</span>{" "}
            <input id="mVol" type="range" min="0" max="100" defaultValue="30" />
          </label>{" "}
          <label className="vol big" id="bVolRow" hidden>
            <span>Beat</span>{" "}
            <input id="bVol" type="range" min="0" max="100" defaultValue="30" />
          </label>
          <div className="row opts">
            <label><input type="checkbox" id="loopM" defaultChecked /> Loop the music</label>{" "}
            <label><input type="checkbox" id="loopA" /> Loop the affirmations</label>
          </div>
          <div className="row opts">
            <label>
              Speed{" "}
              <select id="aRate" defaultValue="0.9">
                <option>0.8</option>
                <option>0.9</option>
                <option>1</option>
                <option>1.1</option>
                <option>1.25</option>
                <option>1.5</option>
              </select>
            </label>{" "}
            <label>
              Say each{" "}
              <select id="aEach">
                <option value="1">once</option>
                <option value="2">twice</option>
                <option value="3">3×</option>
              </select>
            </label>{" "}
            <label>
              Pause{" "}
              <select id="aGap">
                <option value="0">flowing</option>
                <option value="1">short</option>
                <option value="2">medium</option>
                <option value="4">long</option>
              </select>
            </label>
          </div>
          <p className="hint" id="msg" />
        </section>
        <footer>
          <b>MemoPad</b>{" "}
          by Progress Today ·{" "}
          <a href="/memo-pad/reader">Reader</a>{" "}
          ·{" "}
          <a href="/memo-pad">Open MemoPad</a>
        </footer>
      </main>
      <div className="sheet" id="mSheet" hidden>
        <div className="shbox" role="dialog" aria-label="Voice, beat and speed">
          <div className="shead">
            <b>Voice, beat and speed</b>
            <button type="button" id="mSheetClose">Done</button>
          </div>
          <div id="mSheetBody" />
        </div>
      </div>
      <audio id="aud" playsInline crossOrigin="anonymous" preload="auto" />
      <audio id="mus" playsInline preload="auto" />
    </>
  );
}
