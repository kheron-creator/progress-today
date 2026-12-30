/** The settings menu that opens from the player. */
export function SettingsMenu() {
  return (
    <div className="pop" id="pop">
      <h5>Storage</h5>
      <div className="store">
        <div className="storebar"><i id="storeBar" /></div>
        <div className="storetxt" id="storeTxt">Checking…</div>
      </div>
      <button className="act own" id="orphBtn" hidden />
      <h5>Waveform colours</h5>
      <div className="seg" id="theme">
        <button data-v="pt" className="on">PT Bold</button>
        <button data-v="cool">PT Cool</button>
        <button data-v="rainbow">Rainbow</button>
      </div>
      <h5 style={{ marginTop: "10px" }}>Speech model</h5>
      <div className="seg" id="model">
        <button data-v="Xenova/whisper-tiny.en">Fast</button>
        <button data-v="Xenova/whisper-base.en" className="on">Balanced</button>
        <button data-v="Xenova/whisper-small.en">Best</button>
      </div>
      <button className="act" id="offBtn">Save for offline listening</button>{" "}
      <button className="act" id="readBtn">Read-along mode</button>{" "}
      <button className="act" id="blackBtn">Blackout screen</button>{" "}
      <button className="act" id="installBtn" hidden>Install MemoPad on this device</button>
      <h5>Progress Pad</h5>
      <div className="row">
        <span>Add finished listens to my Done list</span>
        <input type="checkbox" id="ppLog" defaultChecked />
      </div>
      <div className="row">
        <span>Count them toward a trigger</span>
        <select id="ppTrig" className="ppsel"><option value="">None</option></select>
      </div>
      <button className="act" id="convBtn">Make an MP3 from a file</button>{" "}
      <button className="act own" id="editMenu" data-ff="edit_memo">Edit memo (cut, remove silence, chapters, record more)</button>{" "}
      <button className="act own" id="txMenu" data-ff="transcribe">Make captions (transcribe)</button>{" "}
      <button className="act own" id="vfxMenu" data-ff="voice_fx">Voice: optimise and EQ</button>{" "}
      <button className="act own" id="pasteBtn">Paste your written script</button>{" "}
      <button className="act own" id="srtBtn">Import transcript (SRT)</button>{" "}
      <button className="act own" id="rechapBtn">Rebuild chapters from transcript</button>{" "}
      <button className="act" id="expTxt">Download transcript (.txt)</button>{" "}
      <button className="act" id="expSrt">Download captions (.srt)</button>{" "}
      <button className="act own danger" id="delBtn">Delete this memo</button>{" "}
      <input type="file" id="srtFile" accept=".srt,.vtt" hidden />
      <div className="who"><span id="whoTxt" /><button id="signOut" type="button">Sign out</button></div>
    </div>
  );
}
