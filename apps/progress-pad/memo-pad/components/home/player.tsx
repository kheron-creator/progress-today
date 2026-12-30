import { SettingsMenu } from "@/memo-pad/components/home/settings-menu";

/** The middle column: the memo you are playing, its visuals, the Pad and the controls. */
export function Player() {
  return (
    <section className="card" id="card">
      <div className="emptycard" id="emptycard">
        <img className="emptymark" src="/memo-pad/icon-192.png" alt="" />
        <h2>Welcome to MemoPad</h2>
        <p className="tagline">Did you get the message?</p>
        <p>
          Add an MP3 or voice memo. You&apos;ll get a colourful waveform, chapters, and a transcript that lights up word by word.
        </p>
        <button className="pill" id="browse" data-ff="create">CHOOSE AUDIO</button>{" "}
        <button className="pill" id="recEmpty" data-ff="record_memo" type="button">RECORD A MEMO</button>
      </div>
      <div className="grab" />
      <div className="top">
        <button className="circ" id="moreBtn" title="Your affirmations" aria-label="Your affirmations">
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="#fff"
            strokeWidth="2.2"
            strokeLinecap="round"
          >
            <path d="M4 6h16M4 12h16M4 18h10" />
          </svg>
        </button>{" "}
        <button
          type="button"
          className="toplogo"
          id="logoPad"
          title="Open your Progress Pad"
          aria-label="Open your Progress Pad"
        >
          <img src="/memo-pad/logo.png" alt="Progress Today" />
        </button>{" "}
        <span className="topr">
          <a
            className="circ"
            id="ppTop"
            data-ff="pp_icon"
            href="/progress-pad/home"
            title="Open Progress Pad"
            aria-label="Open Progress Pad"
          >
            <svg
              viewBox="0 0 24 24"
              width="21"
              height="21"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="5" y="4" width="14" height="17" rx="2.5" />
              <path d="M9 4V2.8M15 4V2.8" />
              <path d="M8.5 12.5l2.3 2.3 4.7-4.7" />
            </svg>
          </a>{" "}
          <button
            className="circ"
            id="sweepPop"
            data-ff="sweep_pop"
            type="button"
            title="Pop out your Mind Sweep"
            aria-label="Pop out your Mind Sweep"
          >
            <svg
              viewBox="0 0 24 24"
              width="21"
              height="21"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="6" width="14" height="14" rx="2.5" />
              <path d="M13 3h8v8M21 3l-9 9" />
            </svg>
          </button>{" "}
          <button className="circ" id="shareBtn" title="Share" aria-label="Share">
            <svg
              viewBox="0 0 24 24"
              width="21"
              height="21"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" />
              <path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12" />
            </svg>
          </button>
        </span>
      </div>
      <div className="title">
        <h1 id="ttl" contentEditable suppressContentEditableWarning spellCheck={false}>Untitled</h1>
        <div className="subrow">
          <div className="sub" id="sub" />
          <button type="button" className="betatag" id="betaTag" data-ff="beta_notice" title="MemoPad is in beta. If anything looks off, just refresh the page.">Beta</button>
        </div>
        <div className="meta" id="meta">
          <button className="chip" id="catBtn" type="button" data-ff="add_category">Add category</button>{" "}
          <span className="plays" id="playsTag" hidden />{" "}
          <label
            className="share"
            id="shareWrap"
            data-ff="share_memopad"
            title="Other signed-in Progress Today users can play it, but not edit it"
          >
            <input type="checkbox" id="shareTog" />
            <span>Share to MemoPad</span>
          </label>{" "}
          <span className="ro" id="roTag">Shared with you · play only</span>
        </div>
      </div>
      <div className="view" id="view">
        <div id="waveWrap">
          <canvas id="wave" />
          <canvas id="ruler" />
          <div className="vizsw" id="vizSw" role="group" aria-label="View style">
            <button type="button" data-v="viz" className="vizbtn" title="Tap again for the next look">
              Visualiser
            </button>
            <button type="button" data-v="pad" className="padbtn" data-ff="pad_view">Pad</button>
            <button type="button" data-v="lofi" data-ff="lofi">🌧 Lofi</button>
          </div>
          <div className="vizsub" id="vizSub" role="group" aria-label="Visualiser look" hidden />
          <div className="capv" id="capView" hidden>
            <div className="capch" id="capCh" />
            <div className="capring" id="capRing" aria-hidden="true" />
            <div className="cappv" id="capPv" />
            <div className="capcard" id="capCard">
              <div className="capcnt" id="capCnt" hidden><span id="capCntT" /><i><b id="capCntB" /></i></div>
              <div className="capline" id="capLine" />
            </div>
            <div className="capnx" id="capNx" />
            <button type="button" className="captx" id="capTx" data-ff="transcribe" hidden>Make captions</button>
            <button type="button" className="captx capvfx" id="capVfx" data-ff="voice_fx" hidden>🎚 Voice</button>
            <button type="button" className="caphint" id="capHint" data-ff="beta_notice">Captions out of sync? <u>Refresh the page</u></button>
            <div className="lofisc capst" id="capSt" role="group" aria-label="Caption style" />
          </div>
          <div className="lofisc" id="lofiSc" data-ff="lofi" hidden role="group" aria-label="Lofi scene" />
          <div className="lofic" id="lofiCards" data-ff="lofi" hidden tabIndex={0} role="group" aria-label="Lines: swipe or use the arrow keys" />
          <div className="lofinudge" id="lofiNudge" data-ff="lofi" hidden>
            <span className="lnt"><b>🌧 Try Lofi</b> Calm rain scenes while you listen</span>
            <button type="button" id="lnTry">Try it</button>
            <button type="button" id="lnNo" aria-label="Not now">✕</button>
          </div>
          <div className="padv" id="padView" data-ff="pad_view" hidden>
            <div className="padsec" id="padSec" role="group" aria-label="Progress Pad section" />
            <div className="padlist" id="padList" />
          </div>
          <button
            className="vizfs"
            id="vizFs"
            type="button"
            title="Full screen visualiser"
            aria-label="Full screen visualiser"
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </svg>
          </button>
        </div>
        <div id="tx" />
        <button className="readic" id="readIc" title="Read-along mode" aria-label="Read-along mode">
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </svg>
        </button>
        <div className="repbar" id="repbar" hidden />
        <div className="searchbar mini" id="sbar">
          <button className="sopen" id="sOpen" title="Search the transcript" aria-label="Search the transcript">
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5" />
            </svg>
          </button>{" "}
          <input id="q" placeholder="Search" autoComplete="off" />{" "}
          <span className="cnt" id="qc" />{" "}
          <button id="qp" title="Previous">▲</button>
          <button id="qn" title="Next">▼</button>
          <button id="sClose" title="Close search" aria-label="Close search">✕</button>
        </div>
      </div>
      <div className="status" id="status" />
      <div className="prog" id="prog"><i /></div>
      <div className="nowrow">
        <div className="nowt" id="nowT" />
        <button className="love" id="loveBtn" type="button" aria-pressed="false">Love</button>
      </div>
      <div className="nowsub" id="nowSub" />
      <div className="clock" id="clock">00:00.00</div>
      {/* how far along the track is (Kheron 26 Dec): tap or drag to jump; small marks show where chapters start */}
      <div className="tline" id="tline" role="slider" aria-label="How far along the track is" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} tabIndex={0}>
        <div className="tlbar"><i /><b /></div>
        <div className="tlt"><span id="tlA">0:00</span><span id="tlB">0:00</span></div>
      </div>
      <div className="chapnow" id="chapnow" />
      <div className="plnow" id="plnow" data-ff="pl_line" hidden />
      <div className="lanes" id="lanes" data-ff="lanes" hidden />
      <button type="button" className="besthint" id="bestHint" hidden />
      <div className="vbsw" id="vbSwitch" hidden role="tablist" aria-label="Buttons move">
        <button type="button" id="vbVoice" className="on" role="tab">🎙 Voice</button>
        <button type="button" id="vbBeat" role="tab">♪ Beat · <span id="vbBeatName" /></button>
      </div>
      <div className="bctl" id="beatCtl">
        <div className="bcline">
          <input type="range" id="bcSeek" min="0" max="1000" defaultValue="0" aria-label="Move through the beat" />
          <div className="bctimes"><span id="bcNow">0:00</span><span id="bcDur">0:00</span></div>
        </div>
        <div className="bcrow">
          <button type="button" id="bcRestart" title="Start the beat again" aria-label="Start the beat again">
            <svg
              viewBox="0 0 24 24"
              width="24"
              height="24"
              fill="none"
              stroke="#fff"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12a7 7 0 1 0 2.1-5" />
              <path d="M4 4v4.5h4.5" />
            </svg>
          </button>{" "}
          <button type="button" id="bcPrev" title="Previous beat" aria-label="Previous beat">
            <svg viewBox="0 0 32 32" width="28" height="28" fill="#fff">
              <rect x="6" y="7" width="3.4" height="18" rx="1.2" />
              <path d="M26 7.5v17a1 1 0 0 1-1.5.9L11 16.9a1 1 0 0 1 0-1.8l13.5-8.5a1 1 0 0 1 1.5.9z" />
            </svg>
          </button>{" "}
          <button type="button" id="bcPlay" className="bcbig" aria-label="Pause the beat">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="#0a0a0c" id="bcPlayIc" />
          </button>{" "}
          <button type="button" id="bcNext" title="Next beat" aria-label="Next beat">
            <svg viewBox="0 0 32 32" width="28" height="28" fill="#fff">
              <rect x="22.6" y="7" width="3.4" height="18" rx="1.2" />
              <path d="M6 7.5v17a1 1 0 0 0 1.5.9L21 16.9a1 1 0 0 0 0-1.8L7.5 6.6A1 1 0 0 0 6 7.5z" />
            </svg>
          </button>{" "}
          <button type="button" id="bcShuf" title="Shuffle" aria-label="Shuffle beats">
            <svg
              viewBox="0 0 24 24"
              width="24"
              height="24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 7h3.5c2 0 3 1 4 3l1 2c1 2 2 3 4 3H20M4 17h3.5c1.4 0 2.3-.5 3-1.4M14 8.4c.7-.9 1.6-1.4 3-1.4H20M17.5 4.5 20 7l-2.5 2.5M17.5 12.5 20 15l-2.5 2.5" />
            </svg>
          </button>
        </div>
      </div>
      <button type="button" className="padnow" id="padNow" title="Your affirmations" aria-label="Open your affirmations">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M4 6h16M4 12h16M4 18h10" />
        </svg>
        <span id="padNowT">Untitled</span>
      </button>
      <div className="ctrls">
        <button
          className="chskip"
          id="prevCh"
          title="Previous affirmation. Press twice for chapter, three times or hold for previous memo"
          aria-label="Previous affirmation"
        >
          <svg viewBox="0 0 32 32" fill="#fff">
            <rect x="6" y="7" width="3.4" height="18" rx="1.2" />
            <path d="M26 7.5v17a1 1 0 0 1-1.5.9L11 16.9a1 1 0 0 1 0-1.8l13.5-8.5a1 1 0 0 1 1.5.9z" />
          </svg>
        </button>{" "}
        <button className="skip" id="back" title="Back 15s (←)">
          <svg viewBox="0 0 52 52" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round">
            <path d="M26 9a17 17 0 1 1-15.6 10.2" />
            <path d="M26 3v12l-8-6z" fill="#fff" stroke="none" />
            <text x="26" y="33" fontSize="15" fontWeight="800" textAnchor="middle" fill="#fff" stroke="none" fontFamily="Poppins">15</text>
          </svg>
        </button>{" "}
        <button className="play" id="play" title="Play (Space)">
          <svg viewBox="0 0 64 64">
            <path id="playIcon" d="M18 10 L54 32 L18 54 Z" fill="#fff" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
          </svg>
        </button>{" "}
        <button className="skip" id="fwd" title="Forward 15s (→)">
          <svg viewBox="0 0 52 52" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round">
            <path d="M26 9a17 17 0 1 0 15.6 10.2" />
            <path d="M26 3v12l8-6z" fill="#fff" stroke="none" />
            <text x="26" y="33" fontSize="15" fontWeight="800" textAnchor="middle" fill="#fff" stroke="none" fontFamily="Poppins">15</text>
          </svg>
        </button>{" "}
        <button
          className="chskip"
          id="nextCh"
          title="Next affirmation. Press twice for chapter, three times or hold for next memo"
          aria-label="Next affirmation"
        >
          <svg viewBox="0 0 32 32" fill="#fff">
            <rect x="22.6" y="7" width="3.4" height="18" rx="1.2" />
            <path d="M6 7.5v17a1 1 0 0 0 1.5.9L21 16.9a1 1 0 0 0 0-1.8L7.5 6.6A1 1 0 0 0 6 7.5z" />
          </svg>
        </button>
      </div>
      <div className="ytcard" id="ybBox" data-ff="youtube" hidden>
        <div className="ythd">
          <span>▶ YouTube beat <small>plays under your voice</small></span>
          <button type="button" id="ybStop" aria-label="Stop the YouTube beat">✕</button>
        </div>
        <div className="ytvid"><div id="ybPlayer" /></div>
      </div>
      <div className="bottom">
        <button className="round" id="txBtn" title="Transcript (T)" aria-label="Transcript" data-ff="transcript_btn">
          <svg viewBox="0 0 28 28" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round">
            <path d="M5 6h18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
            <path d="M10 11.5h2.5v2.5c0 1.4-.8 2.3-2 2.6M15.5 11.5H18v2.5c0 1.4-.8 2.3-2 2.6" strokeWidth="2" />
          </svg>
        </button>{" "}
        <button className="round favstar" id="mainBtn" aria-label="Favourite this line">☆</button>{" "}
        <button className="round" id="setBtn" title="Voice, beat and speed" aria-label="Voice, beat and speed">
          <svg viewBox="0 0 24 24" className="slid">
            <path d="M4 7h10v2H4zM17 6h3v4h-3zM4 15h3v2H4zM10 14h10v4H10z" />
          </svg>
        </button>{" "}
        <div className="beatrow" data-ff="beat_chip"><button type="button" className="beatchip" id="beatBtn">♪ Add a beat</button></div>{" "}
      <div className="muterow" id="muteRow">
          <span className="mwrap">
          <button type="button" className="mute" id="muteV" title="Mute the voice" aria-label="Mute the voice" aria-pressed="false">
            <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff" />
              <path className="on" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
              <path className="off" d="M16 9l6 6M22 9l-6 6" />
            </svg>
          </button>
          <span className="mvolw"><input type="range" className="mvol" id="muteVol" min="0" max="100" defaultValue="100" aria-label="Voice volume" /></span>
          </span>
      </div>
      </div>
      <div className="favgo"><button type="button" id="favGo">★ My favourites <span id="favGoN" /> ›</button></div>
      <SettingsMenu />
    </section>
  );
}
