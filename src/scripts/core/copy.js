/* Copies text to the clipboard; resolves to true or false, never throws. Call it directly inside the click handler.
   Inside a frame the older method goes first: the Google Sites embed is given no "clipboard-write" permission, so there
   navigator.clipboard always refuses and Chrome logs a message each time. It also has to run before any await: Safari
   allows it only while the tap itself is being handled. */
export const framed = () => { try { return window.self !== window.top; } catch { return true; } };

function legacy(text) {
  const back = document.activeElement, t = document.createElement('textarea');
  t.value = text; t.readOnly = true; t.setAttribute('aria-hidden', 'true');
  t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; // 16px: a smaller size makes iOS zoom in
  // an open <dialog> makes the rest of the page inert: the field must be inside it to be selected
  (document.querySelector('dialog[open]') || document.body).append(t);
  t.focus({ preventScroll: true }); t.select(); t.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* false */ }
  t.remove(); back?.focus?.({ preventScroll: true });
  return ok;
}
const modern = async text => { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } };

export async function copyText(text) {
  return framed() ? legacy(text) || modern(text) : await modern(text) || legacy(text);
}

/* The address to share. Inside the embed location.href is Google's private frame address, which opens nothing for the
   reader: there the published address (og:url) carries the hash instead. */
export function shareUrl(hash = location.hash) {
  const base = framed() ? document.querySelector('meta[property="og:url"]')?.content : '';
  return (base || location.href.split('#')[0]) + hash;
}
