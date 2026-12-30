/** Dialogs for playlists, trigger links, beats and favourites. */
export function PlaylistDialogs() {
  return (
    <>
      <div className="cv" id="plDlg">
        <div className="box small" role="dialog" aria-labelledby="plHead">
          <button type="button" className="dlgx" id="plClose" title="Close" aria-label="Close">✕</button>
          <h3 id="plHead">Add to a playlist</h3>
          <div className="pllist" id="plList" />
          <div className="newcat">
            <input id="plNew" placeholder="New playlist name" maxLength={40} />
            <button className="go" id="plNewGo" type="button">Create</button>
          </div>
        </div>
      </div>
      <div className="cv" id="plMake">
        <form className="box small" id="pmForm" role="dialog" aria-labelledby="pmHead">
          <button type="button" className="dlgx" id="pmClose" title="Close" aria-label="Close">✕</button>
          <h3 id="pmHead">New playlist</h3>
          <label className="pmlab" htmlFor="pmName">Name</label>
          <input id="pmName" maxLength={40} placeholder="e.g. Morning routine" autoComplete="off" />
          <div className="pmlab" id="pmPick">
            Affirmations <span id="pmCount" aria-live="polite" />
          </div>
          <div id="pmList" role="group" aria-labelledby="pmPick" />
          <div className="acts"><button className="go" id="pmAdd" type="submit">Add playlist</button></div>
        </form>
      </div>
      <div className="cv" id="trgDlg">
        <div className="box small">
          <h3>Open from a trigger</h3>
          <p className="lead" id="trgLead">
            Pick a trigger. Tapping it in your Progress Pad brings you straight to this memo.
          </p>
          <input id="trgQ" className="trgq" type="search" placeholder="Find a trigger" autoComplete="off" />
          <div className="pllist" id="trgList" />
          <div className="newcat">
            <input id="trgNew" placeholder="Or name a new trigger" maxLength={80} />
            <button id="trgNewGo" type="button">Create</button>
          </div>
          <div className="acts"><button id="trgClose" type="button">CLOSE</button></div>
        </div>
      </div>
      <div className="cv sheetdlg" id="beatDlg">
        <div className="box" role="dialog" aria-label="Voice, beat and speed">
          <div className="shead"><b>Voice, beat and speed</b><button id="beatClose" type="button">Done</button></div>
          <div className="dsetm">
            <label className="vrow" id="vVolRow">
              Voice{" "}
              <input type="range" id="vVol" min="0" max="100" defaultValue="100" aria-label="Voice volume" />
            </label>{" "}
            <label className="vrow">
              <span id="beatVolLbl">Beat</span>{" "}
              <input type="range" id="beatVol" min="0" max="100" defaultValue="35" aria-label="Beat volume" />
              <b id="beatVolTxt" hidden>35%</b>
            </label>
            <div className="srow">
              <label>
                Speed{" "}
                <select id="speed" defaultValue="1">
                  <option value="0.8">0.8</option>
                  <option value="0.9">0.9</option>
                  <option value="1">1</option>
                  <option value="1.1">1.1</option>
                  <option value="1.25">1.25</option>
                  <option value="1.5">1.5</option>
                </select>
              </label>{" "}
              <span id="lineOpts" className="srow in">
                <label>
                  Say each{" "}
                  <select id="eachSeg">
                    <option value="1">once</option>
                    <option value="2">twice</option>
                    <option value="3">3×</option>
                  </select>
                </label>{" "}
                <label>
                  Pause{" "}
                  <select id="gapSeg">
                    <option value="0">flowing</option>
                    <option value="1">short</option>
                    <option value="2">medium</option>
                    <option value="4">long</option>
                  </select>
                </label>
              </span>
            </div>
            {/* Kheron 30 Dec: options to repeat memos, play next, shuffle */}
            <div className="srow endrow" data-ff="memo_ends">
              <label>
                When a memo ends{" "}
                <select id="endSeg" defaultValue="next">
                  <option value="next">→ Play next</option>
                  <option value="one">↻ Repeat memo</option>
                  <option value="ch">↻ Repeat chapter</option>
                  <option value="shuf">⤨ Shuffle</option>
                  <option value="stop">■ Stop</option>
                </select>
              </label>
            </div>
            <div className="srow" data-ff="mix_sleep">
              <label>
                Sleep timer{" "}
                <select id="sleep">
                  <option value="off">off</option>
                  <option value="15">15 min</option>
                  <option value="30">30 min</option>
                  <option value="60">1 hour</option>
                  <option value="ch">end of chapter</option>
                </select>
              </label>
              <span className="sleepleft" id="sleepLeft" />
            </div>
          </div>
          {/* Kheron 30 Dec: editing your own memo lives in Mix, as one clear strip (own memos only) */}
          <button className="mixedit own" id="editMemoBtn" type="button" data-ff="edit_memo" hidden>
            <span className="mxi" aria-hidden="true">✂</span>
            <span className="mxt"><b>Edit this memo</b><small>Cut, remove gaps, find my rhythm, volume, record more</small></span>
            <span className="mxa" aria-hidden="true">›</span>
          </button>
          <div id="beatModes" />
          <h5 id="beatTitle">Beat</h5>
          <p className="lead" id="beatLead">MemoPad beats loop and keep playing when you leave the app.</p>
          <div id="beatList" className="blist" />
          <h5 className="yth" data-ff="youtube">YouTube beats (these stop when you leave the app)</h5>
          <div className="moods" id="ybTiles" data-ff="youtube" />
          <div className="ybrow" data-ff="youtube">
            <input id="ybQ" type="search" placeholder="Search YouTube, e.g. lofi rain" autoComplete="off" />
            <button type="button" id="ybFind">Search</button>
          </div>
          <div className="ytres" id="ybRes" data-ff="youtube" />
          <div className="ybrow" data-ff="youtube">
            <input
              id="ybUrl"
              type="text"
              placeholder="Or paste any YouTube link (song or playlist)"
              autoComplete="off"
            />
            <button type="button" id="ybLoad">Load</button>
          </div>
          <div className="row shfoot">
            <a href="/memo-pad/reader" className="bmk" data-ff="make_new">✦ Make something new</a>
            <button type="button" className="bmk lnkbtn" id="moreSet" data-ff="more_settings">More settings</button>
          </div>
          <div className="bdock">
            <button type="button" className="round" id="bdTx" title="Transcript" aria-label="Transcript" data-ff="transcript_btn">
              <svg viewBox="0 0 28 28" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round">
                <path d="M5 6h18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
                <path d="M10 11.5h2.5v2.5c0 1.4-.8 2.3-2 2.6M15.5 11.5H18v2.5c0 1.4-.8 2.3-2 2.6" strokeWidth="2" />
              </svg>
            </button>
            <button
              type="button"
              className="round on"
              id="bdSet"
              title="Close voice, beat and speed"
              aria-label="Close voice, beat and speed"
            >
              <svg viewBox="0 0 24 24" className="slid">
                <path d="M4 7h10v2H4zM17 6h3v4h-3zM4 15h3v2H4zM10 14h10v4H10z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
      <div className="cv" id="favDlg">
        <div className="box fvbox">
          <div className="fvhd">
            <h3>Favourites</h3>
            <button id="favClose" type="button" className="fvx" aria-label="Close">✕</button>
          </div>
          <div className="fvring"><b id="favN">0</b><span id="favNw">favourites</span></div>
          <div className="fvpl">
            <div className="fvart">★</div>
            <div className="fvplt"><small>PLAYLIST</small><b>My favourites</b><span id="favPlMeta" /></div>
            <button type="button" id="favPlay" className="fvbig" aria-label="Play my favourites">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
              </svg>
            </button>
          </div>
          <div className="fvopts">
            <button type="button" id="favShuf">⤨ Shuffle</button>
            <button type="button" id="favLoop">↻ Loop</button>
            <button type="button" id="favSleep">☾ Sleep</button>
            <button type="button" id="favCopyAll" hidden>Copy all</button>
          </div>
          <div className="fvseg" role="tablist">
            <button type="button" data-ft="ch" role="tab" />
            <button type="button" data-ft="ln" role="tab" />
          </div>
          <p className="fvempty" id="favEmpty" hidden />
          <div className="fvlist" id="favList" />
          <div className="fvsheet" id="favSheet" hidden>
            <div className="fvsbg" data-fs="close" />
            <div className="fvsbox" role="dialog">
              <div className="fvgrab" />
              <b id="fsTitle" />
              <span id="fsSub" />
              <div id="fsActs" />
              <div className="fvsmall" id="fsMore" />
            </div>
          </div>
        </div>
      </div>
      <div className="cv" id="plEdit">
        <div className="box small" role="dialog" aria-labelledby="peHead">
          <button type="button" className="dlgx" id="peClose" title="Close" aria-label="Close">✕</button>
          <h3 id="peHead">Edit playlist</h3>
          <label className="pmlab" htmlFor="peName">Name</label>
          <input id="peName" maxLength={40} placeholder="Playlist name" autoComplete="off" />
          <div className="pmlab">
            <span id="peSub">Affirmations</span>
            <span className="pmacts">
              <button type="button" id="peUp" data-ff="create">Upload files</button>
              <button type="button" id="pePick">+ Add</button>
            </span>
          </div>
          <div id="peList" role="group" aria-labelledby="peSub" />
          <input type="file" id="plFile" accept="audio/*,video/*,.m4a,.mp3,.wav,.aac,.mov,.mp4" multiple hidden />
          <div className="acts" id="peActs">
            <button className="go" id="pePlay" type="button" data-ff="pl_edit_play">Play</button>
            <button id="peShare" type="button">Share</button>
            <button className="danger" id="peDel" type="button">Delete</button>
          </div>
          <div className="acts" id="pePickActs" hidden>
            <button className="go" id="pePickGo" type="button">Add to playlist</button>
          </div>
        </div>
      </div>
    </>
  );
}
