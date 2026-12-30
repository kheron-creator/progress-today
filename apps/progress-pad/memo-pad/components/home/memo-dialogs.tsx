/** Dialogs for one memo: category, script, converter, sharing and listening stats. */
export function MemoDialogs() {
  return (
    <>
      <div className="cv" id="catDlg">
        <div className="box small">
          <h3>Category</h3>
          <div className="catpick" id="catPick" />
          <div className="newcat">
            <input id="newCat" placeholder="New category" maxLength={30} />
            <button id="newCatGo" type="button">Add</button>
          </div>
          <div className="acts"><button id="catClose" type="button">CLOSE</button></div>
        </div>
      </div>
      <div className="cv" id="scriptDlg">
        <div className="box">
          <h3>Paste your written script</h3>
          <p className="lead">
            Your exact words become the transcript, timed to the voice. Put each heading on its own line (for example &quot;An organised kitchen and meals 201–250&quot;) and it becomes a chapter.
          </p>
          <textarea id="scriptTxt" className="scripttxt" placeholder="Paste the script here" spellCheck={false} />
          <div className="acts">
            <button id="scriptClose" type="button">CLOSE</button>
            <button className="go" id="scriptGo" type="button">USE THIS SCRIPT</button>
          </div>
        </div>
      </div>
      <div className="cv" id="cv">
        <div className="box">
          <h3>Convert and compress</h3>
          <p className="lead" id="cvLead" />
          <div className="pick" id="cvPick">Choose or drop an audio or video file</div>
          <input type="file" id="cvFile" accept="audio/*,video/*,.m4a,.mp3,.wav,.mov,.mp4" hidden />
          <div className="info" id="cvInfo" />
          <h5>Quality</h5>
          <div className="presets" id="cvPresets">
            <div className="pre" data-p="voice">
              <b>Voice memo</b>
              <small>Mono, 64 kbps · about 0.5 MB a minute</small>
            </div>
            <div className="pre on" data-p="standard">
              <b>Standard</b>
              <small>Mono, 96 kbps · about 0.7 MB a minute</small>
            </div>
            <div className="pre" data-p="music">
              <b>Music</b>
              <small>Stereo, 128 kbps · about 1 MB a minute</small>
            </div>
            <div className="pre" data-p="high">
              <b>High quality</b>
              <small>Stereo, 192 kbps · about 1.4 MB a minute</small>
            </div>
          </div>
          <h5>Options</h5>
          <div className="opt">
            <span>Format</span>
            <span className="seg" style={{ margin: 0, width: "150px" }} id="cvFmt">
              <button data-v="mp3" className="on">MP3</button>
              <button data-v="wav">WAV</button>
            </span>
          </div>
          <div className="opt">
            <span>Fit under a size (MB)</span>
            <span>
              <input type="checkbox" id="cvFitOn" />{" "}
              <input type="number" id="cvFit" defaultValue="20" min="1" step="1" />
            </span>
          </div>
          <div className="opt">
            <span>Trim silence at start and end</span>
            <input type="checkbox" id="cvTrim" defaultChecked />
          </div>
          <div className="opt">
            <span>Even out the volume</span>
            <input type="checkbox" id="cvNorm" defaultChecked />
          </div>
          <div className="est"><span id="cvEstL">Estimated size</span><b id="cvEst">-</b></div>
          <div className="acts">
            <button id="cvCancel">CLOSE</button>{" "}
            <button id="cvGo" disabled>COMPRESS + DOWNLOAD</button>{" "}
            <button className="go" id="cvAdd" disabled>COMPRESS + ADD</button>
          </div>
          <div className="bar2" id="cvBar"><i /></div>
          <div className="msg" id="cvMsg" />
        </div>
      </div>
      <div className="toast" id="toast" />
      <div className="cv" id="shDlg">
        <div className="box small" role="dialog" aria-modal="true" aria-labelledby="shHead">
          <button type="button" className="dlgx" id="shClose" title="Close" aria-label="Close">✕</button>
          <h3 id="shHead">Share with someone</h3>
          <div className="shcard">
            <i aria-hidden="true">♪</i>
            <span><b id="shTitle" /><small id="shSub" /></span>
          </div>
          <div className="pmlab" id="shPick">Start the link</div>
          <div id="shList" role="radiogroup" aria-labelledby="shPick" />
          <label className="shpub" id="pubRow">
            <span>
              <b>Public link</b>
              <small id="pubTxt">Anyone with the link can listen, no sign-up.</small>
            </span>
            <input type="checkbox" id="pubTog" />
          </label>
          <label className="shpub shviz" id="shVizRow" hidden>
            <span>
              <b>Opens with</b>
              <small>The look they see first. They can still switch.</small>
            </span>
            <select id="shViz" aria-label="Opens with" />
          </label>
          <label className="shpub" id="shSetRow" hidden>
            <span>
              <b>Same settings</b>
              <small id="shSetTxt" />
            </span>
            <input type="checkbox" id="shSetTog" defaultChecked />
          </label>
          <p className="shlead" id="shSetLeft" hidden />
          <p className="shlead" id="shLead" />
          <div className="acts">
            <button id="shCopy" type="button">Copy link</button>
            <button className="go" id="shSend" type="button">Share</button>
          </div>
        </div>
      </div>
      <div className="cv" id="dash">
        <div className="box">
          <h3>Your listening</h3>
          <div className="dgrid" id="dGrid" />
          <h5 className="dh">Last 14 days</h5>
          <div className="dbars" id="dBars" />
          <h5 className="dh">Most played</h5>
          <div className="dtop" id="dTop" />
          <p className="dnote">Counted on this device while audio plays.</p>
          <div className="acts"><button id="dClose" type="button">CLOSE</button></div>
        </div>
      </div>
    </>
  );
}
