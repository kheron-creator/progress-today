/** The right column: chapters of the memo you are playing, your notes, or the Pad in a window of its own. */
export function Chapters() {
  return (
    <aside className="chaps">
      <div className="rz" id="rzR" title="Drag to resize" />
      <div className="sidetabs" id="sideTabs" role="tablist" aria-label="Side panel">
        <button type="button" role="tab" data-st="mix" id="mixTab" className="on">Mix</button>
        <button type="button" role="tab" data-st="ch">Chapters</button>
        <button type="button" role="tab" data-st="notes" data-ff="side_notes">Notes</button>
        <button type="button" role="tab" data-st="soon" id="notesSoon" className="stsoon" data-ff="notes_soon">Notes <small>Coming soon</small></button>
        <button type="button" role="tab" data-st="pad" className="stpad" data-ff="side_pad">Pad</button>
      </div>
      <div className="sidech" id="sideCh">
        <div className="hint" id="chHint">Touch points through the track. Tap to jump, double tap a name to rename.</div>
        <div className="overview" id="ovWrap"><canvas id="ov" /></div>
        <div className="clist" id="clist" />
        <button className="addch" id="addch" data-ff="create">＋ Add chapter here (C)</button>
      </div>
      <div className="sidenotes" id="sideNotes" data-ff="side_notes" hidden>
        <div className="pntop">
          <input type="search" className="pnq" id="sideNoteQ" placeholder="Search notes" autoComplete="off" aria-label="Search notes" />
          <button type="button" className="pncx" data-sncx="1" data-ff="note_content" aria-label="Make content or open the teleprompter" title="Make content (script, reel, caption, post) or read a script on the teleprompter">✦ Content</button>
          <button type="button" className="pnnew" data-sopen="new" aria-label="New note">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
            </svg>
          </button>
        </div>
        <div className="sidenlist" id="sideNoteList" />
        <div className="sidedock" id="sideDock" />
      </div>
      {/* a taste of Notes while its switch is off: everything listed here is already built */}
      <div className="sidesoon" id="sideSoon" data-ff="notes_soon" hidden>
        <div className="snpeek" aria-hidden="true">
          <div><b>The line I needed today</b><i /><i /></div>
          <div><b>Before Monday</b><i className="ck" /><i className="ck" /></div>
          <div><b>Things I&apos;m proud of</b><i /><i /></div>
        </div>
        <span className="snpill">Coming soon</span>
        <h4>A home for the words that stay with you</h4>
        <p>A line lands. A thought turns up. Soon you&apos;ll catch it right here, without pausing what you&apos;re listening to.</p>
        <ul>
          <li><span aria-hidden="true">✍️</span>Write while you listen</li>
          <li><span aria-hidden="true">✅</span>Turn a thought into a checklist</li>
          <li><span aria-hidden="true">📌</span>Pin the words you want to see again</li>
          <li><span aria-hidden="true">🔎</span>Find any note in seconds</li>
        </ul>
        <p className="snend">Keep listening. Something good is on its way.</p>
      </div>
      <div className="sidepad" id="sidePad" data-ff="side_pad" hidden />
      <div className="sidemix" id="sideMix" hidden />
    </aside>
  );
}
