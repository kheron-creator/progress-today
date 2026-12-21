/** The right column: chapters of the memo you are playing. */
export function Chapters() {
  return (
    <aside className="chaps">
      <div className="rz" id="rzR" title="Drag to resize" />
      <h3>Chapters</h3>
      <div className="hint">Touch points through the track. Tap to jump, double tap a name to rename.</div>
      <div className="overview" id="ovWrap"><canvas id="ov" /></div>
      <div className="clist" id="clist" />
      <button className="addch" id="addch">＋ Add chapter here (C)</button>
    </aside>
  );
}
