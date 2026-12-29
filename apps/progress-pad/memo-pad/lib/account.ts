// The ⋮ beside Sign out: Settings (your genres and beats, factory reset) and Delete account.
import { $, HOME } from './base';

type Opts = {
  /** Signed in with an email and password (false: Google only, so there is no password to ask for). */
  hasPassword: () => boolean;
  editBeats: () => void;
  factoryReset: () => void;
  /** The account is gone: stop, forget everything on this device and leave. */
  onDeleted: () => Promise<void>;
};

export function initAccount({ hasPassword, editBeats, factoryReset, onDeleted }: Opts) {
  const more = $('acctMore'), menu = $('acctMenu');
  // it sits behind the ⋮, so nobody presses Delete by accident
  const showMenu = (v: boolean) => { menu.hidden = !v; more.setAttribute('aria-expanded', String(v)); };
  more.onclick = () => { showMenu(menu.hidden); if (!menu.hidden) $('setOpen').focus(); };
  document.addEventListener('click', e => { if (!menu.hidden && !(e.target as HTMLElement).closest('#acctMenu,#acctMore')) showMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { showMenu(false); more.focus(); } });

  let busy = false;
  const open = (id: string, first?: string) => { $(id).classList.add('open'); $(first || id).focus(); };
  const close = (id: string) => { if (!busy) $(id).classList.remove('open'); };
  ['setDlg', 'resetDlg', 'delAcctDlg'].forEach(id => {
    $(id).addEventListener('click', e => { if (e.target === $(id)) close(id); });
    $(id).addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(id); } });
  });

  // ---------- settings ----------
  $('setOpen').onclick = () => { showMenu(false); open('setDlg', 'setX'); };
  $('setX').onclick = () => close('setDlg');
  $('setBeats').onclick = () => { close('setDlg'); editBeats(); };

  // ---------- factory reset: typed, so it also works for people who signed in with Google ----------
  const typed = (id: string, word: string) => $(id).value.trim().toUpperCase() === word;
  $('setReset').onclick = () => { close('setDlg'); $('resetTxt').value = ''; $('resetGo').disabled = true; open('resetDlg', 'resetTxt'); };
  $('resetTxt').oninput = () => { $('resetGo').disabled = !typed('resetTxt', 'CONFIRM'); };
  $('resetNo').onclick = () => close('resetDlg');
  $('resetGo').onclick = () => { close('resetDlg'); factoryReset(); };

  // ---------- delete account: a reason, and the password (or the word DELETE for a Google account) ----------
  const why = $('delAcctWhy'), pw = $('delAcctPw'), txt = $('delAcctTxt'), go = $('delAcctGo'), msg = $('delAcctMsg');
  const check = () => { go.disabled = busy || !why.value.trim() || !(hasPassword() ? pw.value : typed('delAcctTxt', 'DELETE')); };
  [why, pw, txt].forEach(x => { x.oninput = check; });
  $('delAcct').onclick = () => {
    showMenu(false); why.value = pw.value = txt.value = ''; msg.textContent = '';
    $('delAcctPwRow').hidden = !hasPassword(); $('delAcctTxtRow').hidden = hasPassword(); check(); open('delAcctDlg', 'delAcctWhy');
  };
  $('delAcctNo').onclick = () => close('delAcctDlg');
  go.onclick = async () => {
    busy = true; go.disabled = true; msg.textContent = 'Deleting your account…';
    const status = await fetch(HOME + '/api/account', {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: why.value.trim(), password: pw.value, confirm: txt.value.trim() }),
    }).then(r => r.status, () => 0);
    if (status === 200) { pw.value = ''; await onDeleted(); return; }
    busy = false; check();
    msg.textContent = status === 409 ? "This is an admin account, and MemoPad's shared tracks may belong to it, so it can't be deleted here."
      : status === 403 ? "That password isn't right. Please try again."
      : status === 401 ? 'Please sign in again, then try once more.'
      : status === 429 ? 'Too many tries. Please wait a few minutes, then try again.'
      : "Couldn't delete your account. Please try again.";
  };
}
