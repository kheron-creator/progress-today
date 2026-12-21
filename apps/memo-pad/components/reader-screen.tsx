/** Reader: paste affirmations and hear them read aloud. */
export function ReaderScreen() {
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
            <a href="/memo-pad/reader" className="on">Reader</a>
            <a href="/memo-pad/mix">Play</a>
            <a href="/memo-pad?fav=1" className="favtab">★ Favourites</a>
          </nav>
        </header>
        <h1>Reader</h1>
        <p className="sub">
          Paste or upload up to 1,000 affirmations. Pick a voice, add a beat, press play.{" "}
          <span className="pilot">Pilot</span>
        </p>
        <section className="step" id="stVoice">
          <h2><b>1</b> Voice</h2>
          <div className="vrow" id="vRow" />
          <p className="hint" id="voiceHint" />
        </section>
        <section className="step" id="stText">
          <h2><b>2</b> Affirmations <span className="cnt" id="cnt" /></h2>
          <div id="editBox">
            <details className="wfm" id="wfm">
              <summary>✦ Write for me <small>tell MemoPad what you want</small></summary>
              <label className="fl">
                What do you want?
                <input
                  id="goal"
                  type="text"
                  placeholder="e.g. speak up with confidence at work"
                  autoComplete="off"
                  maxLength={300}
                />
              </label>
              <p className="fq">How should it feel?</p>
              <div className="chips small" id="tone">
                <button data-t="calm and steady" className="on">Calm</button>
                <button data-t="bold and powerful">Bold</button>
                <button data-t="soft and gentle">Gentle</button>
                <button data-t="faith-filled">Faith</button>
              </div>
              <p className="fq">Writing style</p>
              <div className="chips small" id="wStyle">
                <button data-s="mixed" className="on">Mixed</button>
                <button data-s="simple">Simple</button>
                <button data-s="vivid">Vivid</button>
                <button data-s="coach">Coach</button>
              </div>
              <p className="fq">How many lines?</p>
              <div className="chips small" id="howMany">
                <button data-n="25" className="on">25</button>
                <button data-n="50">50</button>
                <button data-n="100">100</button>
                <button data-n="500">500</button>
                <button data-n="750">750</button>
                <button data-n="1000">1,000</button>
              </div>
              <p className="fq">Start with an introduction?</p>
              <div className="chips small" id="intro">
                <button data-i="1" className="on">Yes</button>
                <button data-i="0">No</button>
              </div>
              <input
                id="introHow"
                type="text"
                maxLength={300}
                placeholder="Introduction your way (optional), e.g. short and upbeat, mention my kids"
                autoComplete="off"
                style={{ width: "100%", boxSizing: "border-box", marginTop: "6px" }}
              />
              <p className="hint" style={{ marginTop: "4px" }}>
                Leave it blank for the basic one: &quot;Thank you for pressing play, let&apos;s make progress today&quot;, the title, what it&apos;s about and how it helps.
              </p>
              <div className="row"><button id="write" className="go small" type="button">✦ Write for me</button></div>
              <p className="hint" id="writeInfo">
                Sign in on the MemoPad home page first. You can edit any line afterwards.
              </p>
            </details>
            <textarea
              id="text"
              rows={8}
              placeholder="Paste your affirmations here, one per line. Lines starting with # become section titles. Already made your affirmations as audio (e.g. in ElevenLabs)? Upload the MP3s instead."
            />
            <div className="row">
              <label className="ghost btn">
                <input id="file" type="file" multiple hidden />
                Upload Word, PDF, text or audio
              </label>{" "}
              <button id="load" className="ghost grad-text">Ready to read ✓</button>{" "}
              <button id="saveMp3" className="go small" type="button">💾 Save as MP3</button>
            </div>
            <p className="hint" id="upInfo" role="status" />
          </div>
          <div id="readBox" hidden>
            <div className="rp" id="rp">
              <canvas id="vizC" />
              <div className="lsw" id="viewSw" role="group" aria-label="View style">
                <button type="button" data-v="words">Captions</button>
                <button type="button" data-v="wave">Waves</button>
                <button type="button" data-v="bars">Bars</button>
                <button type="button" data-v="circle">Circle</button>
                <button type="button" data-v="time">Listen Time</button>
                <button type="button" data-v="lofi">Lofi</button>
              </div>
              <div className="ych" id="rCh" />
              <div className="vtime" id="vTime" hidden>
                <b id="vClock">0:00</b>
                <small id="vSub">listened today</small>
              </div>
              <div className="lsent" id="vCap" />
              <div className="ybar">
                <div className="lbar" id="rBar"><div className="ltrack"><i id="rFill" /></div></div>
                <div className="yrow">
                  <button type="button" className="yb" id="rPlay" aria-label="Play or pause">
                    <svg viewBox="0 0 24 24">
                      <path className="ip" d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
                      <path className="ipa" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
                    </svg>
                  </button>{" "}
                  <button type="button" className="yb" id="rPrev" aria-label="Previous affirmation">
                    <svg viewBox="0 0 24 24">
                      <path d="M6 5h2.5v14H6zM19 5.9v12.2a.8.8 0 0 1-1.2.7L9.6 12.7a.8.8 0 0 1 0-1.4l8.2-6.1a.8.8 0 0 1 1.2.7z" />
                    </svg>
                  </button>{" "}
                  <button type="button" className="yb" id="rNext" aria-label="Next affirmation">
                    <svg viewBox="0 0 24 24">
                      <path d="M15.5 5H18v14h-2.5zM5 5.9v12.2a.8.8 0 0 0 1.2.7l8.2-6.1a.8.8 0 0 0 0-1.4L6.2 5.2A.8.8 0 0 0 5 5.9z" />
                    </svg>
                  </button>{" "}
                  <span className="ytime" id="rPos">1 / 1</span>
                  <span className="ysp" />{" "}
                  <button type="button" className="yb" id="rChap" aria-label="Chapters" title="Chapters" hidden>
                    <svg viewBox="0 0 24 24">
                      <path d="M4 5h3v3H4zM9 5.5h11v2H9zM4 10.5h3v3H4zM9 11h11v2H9zM4 16h3v3H4zM9 16.5h11v2H9z" />
                    </svg>
                  </button>{" "}
                  <button
                    type="button"
                    className="yb"
                    id="rSet"
                    aria-label="Voice, beat and speed"
                    title="Voice, beat and speed"
                  >
                    <svg viewBox="0 0 24 24"><path d="M4 7h10v2H4zM17 6h3v4h-3zM4 15h3v2H4zM10 14h10v4H10z" /></svg>
                  </button>{" "}
                  <button
                    type="button"
                    className="yb"
                    id="rMini"
                    aria-label="Minimise to a banner"
                    title="Minimise to a banner"
                  >
                    <svg viewBox="0 0 24 24">
                      <rect x="3" y="4" width="18" height="5" rx="2" />
                      <path d="M5 13h14v2H5zM5 17h10v2H5z" opacity=".45" />
                    </svg>
                  </button>{" "}
                  <button type="button" className="yb" id="rFull" aria-label="Full screen">
                    <svg viewBox="0 0 24 24">
                      <path className="fin" d="M3 3h6v2H5v4H3zM15 3h6v6h-2V5h-4zM3 15h2v4h4v2H3zM19 15h2v6h-6v-2h4z" />
                      <path className="fout" d="M7 3h2v6H3V7h4zM15 3h2v4h4v2h-6zM3 15h6v6H7v-4H3zM15 15h6v2h-4v4h-2z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
            <div className="sendbox" id="sendBox">
              <div className="sendpair">
                <button type="button" className="sendbtn" id="sendFull">💾 Save as MP3</button>
                <button type="button" className="sendbtn ghostbtn" id="another">＋ New one</button>
              </div>
              <div className="sendrow" id="sendRow" hidden>
                <input id="sendName" maxLength={120} aria-label="Track name" />
                <button type="button" id="sendGo">Make MP3 and send</button>
                <button type="button" className="lnk" id="sendCancel">Cancel</button>
              </div>
              <p className="hint" id="sendMsg" role="status">
                Save puts the whole track on your MemoPad main page. New one clears this so you can paste the next.
              </p>
            </div>
            <h3 className="allh">All affirmations</h3>
            <div className="lines" id="lines" />
            <div className="row"><button id="edit" className="ghost">Edit text</button></div>
          </div>
        </section>
        <section className="step" id="stBeat">
          <h2><b>3</b> Beat</h2>
          <p className="hint">MemoPad beats loop and keep playing when you leave the app.</p>
          <div className="moods" id="mpBeats" />
          <p className="hint">YouTube beats (these stop when you leave the app)</p>
          <div className="moods" id="presets" />
          <div className="row">
            <input id="ytQ" type="search" placeholder="Search YouTube, e.g. lofi rain" autoComplete="off" />
            <button id="ytFind" className="ghost">Search</button>
          </div>
          <div className="ytres" id="ytRes" />
          <div className="row">
            <input
              id="yt"
              type="text"
              placeholder="Or paste any YouTube link (song or playlist)"
              autoComplete="off"
            />
            <button id="ytLoad" className="ghost">Load</button>
          </div>
          <div className="row">
            <button className="go small beatBtn" type="button">♪&nbsp;<span>Play beat</span></button>
            <span className="hint">The beat and the voice each have their own play button.</span>
          </div>
          <div className="ytbox" id="ytBox" hidden><div id="ytPlayer" /></div>
        </section>
        <footer><b>MemoPad</b> by Progress Today · Did you get the message?</footer>
      </main>
      <div className="dock" id="dock">
        <canvas id="miniC" className="minic" aria-hidden />
        <div className="now" id="now">Press ▶ for the voice and ♪ for the beat</div>
        <div className="dctl">
          <button className="db" id="prev" aria-label="Previous">
            <svg viewBox="0 0 24 24">
              <path d="M6 5h2.5v14H6zM19 5.9v12.2a.8.8 0 0 1-1.2.7L9.6 12.7a.8.8 0 0 1 0-1.4l8.2-6.1a.8.8 0 0 1 1.2.7z" />
            </svg>
          </button>{" "}
          <button className="db big" id="play" aria-label="Play or pause the voice">
            <svg viewBox="0 0 24 24">
              <path className="ip" d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
              <path className="ipa" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
            </svg>
          </button>{" "}
          <button className="db" id="next" aria-label="Next">
            <svg viewBox="0 0 24 24">
              <path d="M15.5 5H18v14h-2.5zM5 5.9v12.2a.8.8 0 0 0 1.2.7l8.2-6.1a.8.8 0 0 0 0-1.4L6.2 5.2A.8.8 0 0 0 5 5.9z" />
            </svg>
          </button>{" "}
          <span className="pos" id="pos">0 / 0</span>{" "}
          <button className="bb beatBtn" type="button" aria-label="Play or pause the beat">
            ♪&nbsp;
            <span>Play beat</span>
          </button>{" "}
          <button className="db" id="mini" aria-label="Show captions" title="Captions">
            <svg viewBox="0 0 24 24">
              <path d="M6 9.5l6 6 6-6" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>{" "}
          <button className="db" id="more" aria-label="Settings">
            <svg viewBox="0 0 24 24">
              <path d="M4 7h10v2H4zM17 6h3v4h-3zM4 15h3v2H4zM10 14h10v4H10z" opacity=".9" />
            </svg>
          </button>
        </div>
        <div className="dset" id="dset" hidden>
          <label>Voice <input id="aVol" type="range" min="0" max="100" defaultValue="100" /></label>{" "}
          <label>Beat <input id="mVol" type="range" min="0" max="100" defaultValue="30" /></label>
          <div className="row">
            <label>
              Speed{" "}
              <select id="rate" defaultValue="1">
                <option>0.8</option>
                <option>0.9</option>
                <option>1</option>
                <option>1.1</option>
                <option>1.25</option>
              </select>
            </label>{" "}
            <label>
              Say each{" "}
              <select id="rep">
                <option value="1">once</option>
                <option value="2">twice</option>
                <option value="3">3×</option>
              </select>
            </label>{" "}
            <label>
              Pause{" "}
              <select id="gap" defaultValue="0.3">
                <option value="0.3">flowing</option>
                <option value="0.8">short</option>
                <option value="2">medium</option>
                <option value="4">long</option>
              </select>
            </label>{" "}
            <label><input type="checkbox" id="loopAll" /> Loop</label>{" "}
            <label>
              Sleep timer{" "}
              <select id="sleep">
                <option value="0">off</option>
                <option value="10">10 min</option>
                <option value="20">20 min</option>
                <option value="30">30 min</option>
                <option value="45">45 min</option>
                <option value="60">1 hour</option>
              </select>
            </label>
          </div>
        </div>
      </div>
      <div className="sheet" id="chSheet" hidden>
        <div className="shbox" role="dialog" aria-label="Chapters">
          <div className="shead"><b>Chapters</b><button type="button" id="chClose">Done</button></div>
          <div className="chlist" id="chList" />
        </div>
      </div>
      <div className="sheet" id="sheet" hidden>
        <div className="shbox" role="dialog" aria-label="Voice, beat and speed">
          <div className="shead"><b>Voice, beat and speed</b><button type="button" id="shClose">Done</button></div>
          <div id="shBody" />
        </div>
      </div>
      <audio id="aud" playsInline />
      <audio id="bAud" playsInline loop crossOrigin="anonymous" preload="none" />
    </>
  );
}
