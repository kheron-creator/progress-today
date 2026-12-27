/** The right column: chapters of the memo you are playing, your notes, or the Pad in a window of its own. */
export function Chapters() {
  return (
    <aside className="chaps">
      <div className="rz" id="rzR" title="Drag to resize" />
      <div className="sidetabs" id="sideTabs" role="tablist" aria-label="Side panel">
        <button type="button" role="tab" data-st="ch" className="on">Chapters</button>
        <button type="button" role="tab" data-st="mix" id="mixTab">Mix</button>
        <button type="button" role="tab" data-st="notes" data-ff="side_notes">Notes</button>
        <span className="stsoon">Notes <small>Coming soon</small></span>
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
      <div className="sidepad" id="sidePad" data-ff="side_pad" hidden />
      <div className="sidemix" id="sideMix" hidden />
    </aside>
  );
}
