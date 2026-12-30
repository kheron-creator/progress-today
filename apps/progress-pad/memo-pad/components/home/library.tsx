/** The left column: your memos, search, categories and listening ring. */
export function Library() {
  return (
    <>
      <aside className="side" id="side">
        <div className="rz" id="rzL" title="Drag to resize" />
        <div className="brand">
          <img className="blogo" src="/memo-pad/favicon-64.png" alt="" />
          <b className="bname">MemoPad</b>
          <div className="bicons">
            <button
              className="ib"
              id="libSearchBtn"
              type="button"
              title="Search"
              aria-label="Search titles and transcripts"
            >
              <svg
                viewBox="0 0 24 24"
                width="19"
                height="19"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16 16l4.5 4.5" />
              </svg>
            </button>{" "}
            <button className="ib" id="favBtn" type="button" title="Your favourites" aria-label="Your favourites">
              <svg
                viewBox="0 0 24 24"
                width="19"
                height="19"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              >
                <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
              </svg>
            </button>{" "}
            <button className="ib add" id="chooseBtn" data-ff="create" type="button" title="Add audio" aria-label="Add audio">
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>{" "}
            <button className="closeside" id="closeSide" title="Close">✕</button>
          </div>
        </div>
        <div className="tagban">Did you get the message? <span>✓</span></div>
        <nav className="mknav" data-ff="create" aria-label="Make something new">
          <a id="readerLink" href="/memo-pad/reader"><b>📖 Reader</b><small>write or read, then send</small></a>
          <a id="playLink" href="/memo-pad/mix"><b>♪ Play</b><small>over YouTube</small></a>
        </nav>
        <button className="recmemo" id="recMemoBtn" data-ff="record_memo" type="button">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
          </svg>
          <b>Record a memo</b>
        </button>
        <div className="drop" id="drop" data-ff="create" hidden />
        <input
          type="file"
          id="file"
          accept="audio/*,video/*,.m4a,.mp3,.wav,.aac,.mov,.mp4,.docx,.pdf,.rtf,.txt,.md,application/pdf,text/plain"
          multiple
          hidden
        />{" "}
        <button className="sdash" id="statRow" data-ff="listen_ring" type="button" aria-label="Open your listening dashboard">
          <svg className="ring" viewBox="0 0 64 64" width="64" height="64">
            <circle cx="32" cy="32" r="26" fill="none" stroke="#2a2a30" strokeWidth="7" />
            <circle id="ringArc" cx="32" cy="32" r="26" fill="none" stroke="#25DD5F" strokeWidth="7" strokeLinecap="round" strokeDasharray="0 164" transform="rotate(-90 32 32)" />
            <text id="ringTxt" x="32" y="37" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff" fontFamily="Poppins">0</text>
          </svg>{" "}
          <span className="sdtxt">
            <b id="statTxt">0 of 20 min today</b>
            <small id="statSub">Start your streak</small>
          </span>{" "}
          <span className="minibars" id="miniBars" />
        </button>
        <div className="libsearch" id="libSearch" hidden>
          <input id="libq" type="search" placeholder="Search titles and transcripts" autoComplete="off" />
          <button type="button" className="libx" id="libSearchX" title="Close search" aria-label="Clear and close search">✕</button>
        </div>
        <h2 className="libtitle">My Affirmations</h2>
        <div className="cats" id="cats" />
        <div className="selbar" id="selBar" hidden>
          <span id="selN">0 selected</span>
          <button type="button" id="selAll">Select all</button>
          <button type="button" className="go" id="selAdd">Add to playlist</button>
          <button type="button" id="selX" aria-label="Stop selecting">✕</button>
        </div>
        <div className="lib" id="lib" />
        <div className="ptby">
          <a className="pplink" data-ff="left_pp_link" href="/progress-pad/home">Open Progress Pad <span aria-hidden>↗</span></a>
          <span className="acct"><span id="whoSide" /><button id="signOut2" type="button">Sign out</button>
            <button className="acctmore" id="acctMore" type="button" aria-label="More account options" title="More" aria-haspopup="menu" aria-expanded="false" aria-controls="acctMenu">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>
            </button>
          </span>
          <div className="acctmenu" id="acctMenu" role="menu" hidden>
            <button id="setOpen" type="button" role="menuitem">Settings</button>
            <button className="del" id="delAcct" type="button" role="menuitem">Delete account</button>
          </div>
        </div>
      </aside>
      <div className="scrim" id="scrim" />
    </>
  );
}
