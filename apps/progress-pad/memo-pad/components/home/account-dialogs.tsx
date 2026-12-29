/** Settings, factory reset and delete account: all opened from the ⋮ beside Sign out (lib/account.ts). */
export function AccountDialogs() {
  return (
    <>
      <div className="cv" id="setDlg">
        <div className="box small acctbox" role="dialog" aria-modal="true" aria-labelledby="setH">
          <button className="dlgx" id="setX" type="button" aria-label="Close">✕</button>
          <h3 id="setH">Settings</h3>
          <section className="setrow" data-ff="own_beats">
            <b>Your genres and beats</b>
            <p>Rename, mute, archive or delete them. Only you see your changes.</p>
            <button id="setBeats" type="button">Edit genres and beats</button>
          </section>
          <section className="setrow">
            <b>Factory reset</b>
            <p>Go back to the genres, beats and playlists everyone starts with.</p>
            <button className="warn" id="setReset" type="button">Factory reset</button>
          </section>
        </div>
      </div>
      <div className="cv" id="resetDlg">
        <div className="box small acctbox" role="dialog" aria-modal="true" aria-labelledby="resetH">
          <h3 id="resetH">Are you sure?</h3>
          <p className="lead">
            Your genres, beats, their order and your playlists go back to how they were when you started. Playlists you made are deleted, and this can&apos;t be undone. Your loved tracks, notes, recordings and listening time stay.
          </p>
          <label className="aclab" htmlFor="resetTxt">Type CONFIRM to go ahead</label>
          <input className="acin" id="resetTxt" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          <div className="acts">
            <button id="resetNo" type="button">CANCEL</button>
            <button className="danger" id="resetGo" type="button" disabled>RESET</button>
          </div>
        </div>
      </div>
      <div className="cv" id="delAcctDlg">
        <div className="box small acctbox" role="dialog" aria-modal="true" aria-labelledby="delAcctH">
          <h3 id="delAcctH">Delete your account?</h3>
          <p className="lead">
            This permanently deletes your account and everything in it: your playlists, recordings, notes and listening history, and anything you saved in Progress Pad. It can&apos;t be undone.
          </p>
          <label className="aclab" htmlFor="delAcctWhy">Why are you leaving?</label>
          <textarea className="acin" id="delAcctWhy" rows={3} maxLength={1000} placeholder="Your answer helps us make MemoPad better" />
          <div id="delAcctPwRow">
            <label className="aclab" htmlFor="delAcctPw">Your password</label>
            <input className="acin" id="delAcctPw" type="password" autoComplete="current-password" />
          </div>
          <div id="delAcctTxtRow">
            <label className="aclab" htmlFor="delAcctTxt">Type DELETE to confirm</label>
            <input className="acin" id="delAcctTxt" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          </div>
          <p className="delmsg" id="delAcctMsg" role="alert" />
          <div className="acts">
            <button id="delAcctNo" type="button">CANCEL</button>
            <button className="danger" id="delAcctGo" type="button" disabled>DELETE ACCOUNT</button>
          </div>
        </div>
      </div>
    </>
  );
}
