/** Views that cover the whole screen, and the audio element that plays memos. */
export function FullScreenViews() {
  return (
    <>
      <div className="blackout" id="blackout" hidden>
        <div className="bhint" id="bHint">Audio keeps playing. Double tap to come back.</div>
      </div>
      <div className="vfull" id="vFull" hidden>
        <canvas id="vfCanvas" />
        <div className="vfsent" id="vfSent" />
        <div className="vftop">
          <div className="vizsw vfsw" id="vfSw">
            <button type="button" data-v="wave" data-ff="view_waves">Waves</button>
            <button type="button" data-v="bars" data-ff="view_bars">Bars</button>
            <button type="button" data-v="circle" data-ff="view_circle">Circle</button>
            <button type="button" data-v="time">Listen Time</button>
            <button type="button" data-v="cap" data-ff="view_captions">Captions</button>
            <button type="button" data-v="lofi" data-ff="lofi">🌧 Lofi</button>
          </div>
          <button className="rclose" id="vfClose" aria-label="Close full screen">✕</button>
        </div>
        <div className="rctl vfctl">
          <button id="vfPrev" aria-label="Previous affirmation">‹</button>
          <button className="rplay" id="vfPlay" aria-label="Play or pause" />
          <button id="vfNext" aria-label="Next affirmation">›</button>
        </div>
      </div>
      <div className="reader" id="reader" hidden>
        <button className="rclose" id="rClose" aria-label="Close read-along">✕</button>
        <div className="rtools">
          <button id="rFull" type="button">Full screen</button>
          <button id="rLight" type="button">Light mode</button>
          <button id="rBlack" type="button">Blackout</button>
        </div>
        <div className="rch" id="rCh" />
        <div className="rtext" id="rText" />
        <div className="rctl">
          <button id="rPrev" aria-label="Previous affirmation">‹</button>
          <button className="rplay" id="rPlay" aria-label="Play or pause" />
          <button id="rNext" aria-label="Next affirmation">›</button>
        </div>
      </div>
      <audio id="audio" preload="auto" playsInline crossOrigin="anonymous" />
    </>
  );
}
