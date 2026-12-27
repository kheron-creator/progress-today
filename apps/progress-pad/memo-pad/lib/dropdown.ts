// A dropdown whose list opens up or down, whichever side has room, so it is never cut off.
// The <select> stays in the page as the source of truth: code can keep setting its value and
// listening for "change". This only replaces how it looks and how the list opens.
let closeOpen: (() => void) | null = null;

export function roomyDropdown(sel: HTMLSelectElement | null) {
  if (!sel || sel.dataset.dd) return; sel.dataset.dd = '1';
  const name = sel.getAttribute('aria-label') || sel.closest('label')?.firstChild?.textContent?.trim() || 'Options';
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'ddbtn'; btn.id = sel.id + 'Dd';
  btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<span></span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  sel.before(btn); sel.classList.add('ddsel'); sel.tabIndex = -1;

  const paint = () => { const t = sel.selectedOptions[0]?.text || ''; btn.firstElementChild.textContent = t; btn.setAttribute('aria-label', `${name}: ${t}`); };
  // the rest of the app sets sel.value directly, which fires no event, so repaint when that happens
  const native = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  Object.defineProperty(sel, 'value', { configurable: true, get: () => native.get.call(sel), set: v => { native.set.call(sel, v); paint(); } });
  sel.addEventListener('change', paint); paint();

  function open() {
    closeOpen?.();
    const menu = document.createElement('div'); menu.className = 'ddmenu'; menu.setAttribute('role', 'listbox'); menu.setAttribute('aria-label', name);
    [...sel.options].forEach(o => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(o.selected)); b.textContent = o.text;
      b.onclick = e => { e.stopPropagation(); close(true); if (sel.value !== o.value) { sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); } };
      menu.appendChild(b);
    });
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect(), GAP = 4, EDGE = 8, want = menu.scrollHeight + 2;
    const below = innerHeight - r.bottom - GAP - EDGE, above = r.top - GAP - EDGE, up = want > below && above > below;
    menu.style.minWidth = r.width + 'px'; menu.style.maxHeight = Math.max(80, up ? above : below) + 'px';
    if (up) menu.style.bottom = innerHeight - r.top + GAP + 'px'; else menu.style.top = r.bottom + GAP + 'px';
    menu.style.left = Math.max(EDGE, Math.min(r.left, innerWidth - menu.offsetWidth - EDGE)) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    const items = [...menu.children] as HTMLElement[]; (items[sel.selectedIndex] || items[0])?.focus({ preventScroll: true });
    menu.addEventListener('keydown', e => {
      e.stopPropagation(); const i = items.indexOf(document.activeElement as HTMLElement);
      const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
      if (to != null) { e.preventDefault(); items[Math.max(0, Math.min(items.length - 1, to))].focus(); }
      else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close(true); }
    });
    const away = (e: Event) => { if (!menu.contains(e.target as Node) && !btn.contains(e.target as Node)) close(false); };
    const moved = () => { const n = btn.getBoundingClientRect(); if (Math.abs(n.top - r.top) > 2 || Math.abs(n.left - r.left) > 2) close(false); }; // other parts of the page scroll by themselves; only follow our own button
    const resized = () => close(false);
    document.addEventListener('pointerdown', away, true); document.addEventListener('scroll', moved, true); addEventListener('resize', resized);
    function close(focus: boolean) {
      menu.remove(); btn.setAttribute('aria-expanded', 'false'); closeOpen = null;
      document.removeEventListener('pointerdown', away, true); document.removeEventListener('scroll', moved, true); removeEventListener('resize', resized);
      if (focus) btn.focus({ preventScroll: true });
    }
    closeOpen = () => close(false);
  }
  btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (btn.getAttribute('aria-expanded') === 'true') closeOpen?.(); else open(); });
  btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); open(); } });
}
