// Accurate viewport caret coordinate calculation for <input>, <textarea>, and contenteditable
export interface CaretCoords {
  x: number;
  y: number;
}

const TRACKABLE_INPUT_TYPES = new Set([
  '',
  'text',
  'search',
  'url',
  'email',
  'tel',
  'password',
]);

const MIRROR_STYLE_PROPS = [
  'direction',
  'boxSizing',
  'width',
  'height',
  'overflowX',
  'overflowY',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderStyle',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'fontStyle',
  'fontVariant',
  'fontWeight',
  'fontStretch',
  'fontSize',
  'lineHeight',
  'fontFamily',
  'textAlign',
  'textTransform',
  'textIndent',
  'textDecoration',
  'letterSpacing',
  'wordSpacing',
  'tabSize',
] as const;

let mirrorDiv: HTMLDivElement | null = null;

function getMirrorDiv(): HTMLDivElement {
  if (!mirrorDiv || !mirrorDiv.isConnected) {
    mirrorDiv = document.createElement('div');
    mirrorDiv.className = 'rubber-hose-caret-mirror';
    mirrorDiv.setAttribute('aria-hidden', 'true');
    mirrorDiv.style.position = 'fixed';
    mirrorDiv.style.top = '-9999px';
    mirrorDiv.style.left = '-9999px';
    mirrorDiv.style.visibility = 'hidden';
    mirrorDiv.style.pointerEvents = 'none';
    mirrorDiv.style.contain = 'layout style';
    document.body.appendChild(mirrorDiv);
  }
  return mirrorDiv;
}

export function destroyCaretMirror(): void {
  if (mirrorDiv) {
    mirrorDiv.remove();
    mirrorDiv = null;
  }
}

export function isTrackableNativeInput(el: Element | null): el is HTMLInputElement | HTMLTextAreaElement {
  if (!el) return false;
  if (el instanceof HTMLTextAreaElement) {
    return !el.disabled && !el.readOnly;
  }
  if (el instanceof HTMLInputElement) {
    const type = (el.type || 'text').toLowerCase();
    return TRACKABLE_INPUT_TYPES.has(type) && !el.disabled && !el.readOnly;
  }
  return false;
}

export function isTrackableContentEditable(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (!el.isContentEditable) return false;
  // CodeMirror 6 handles its own caret tracking via ViewPlugin
  if (el.closest('.cm-editor')) return false;
  return true;
}

export function getNativeInputCaretCoords(
  el: HTMLInputElement | HTMLTextAreaElement
): CaretCoords | null {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const isTextarea = el instanceof HTMLTextAreaElement;
  const style = window.getComputedStyle(el);
  const mirror = getMirrorDiv();

  for (const prop of MIRROR_STYLE_PROPS) {
    mirror.style[prop] = style[prop];
  }

  mirror.style.whiteSpace = isTextarea ? 'pre-wrap' : 'pre';
  mirror.style.wordWrap = isTextarea ? 'break-word' : 'normal';
  mirror.style.overflow = 'hidden';
  mirror.style.width = `${rect.width}px`;

  const rawValue = el.value;
  const isPassword = el instanceof HTMLInputElement && el.type === 'password';
  let selPos = rawValue.length;
  try {
    if (typeof el.selectionStart === 'number') {
      selPos = el.selectionStart;
    }
  } catch {
    selPos = rawValue.length;
  }

  const before = isPassword ? '•'.repeat(selPos) : rawValue.slice(0, selPos);
  mirror.textContent = before;

  const marker = document.createElement('span');
  marker.textContent = '\u200b';
  mirror.appendChild(marker);

  const markerLeft = marker.offsetLeft - el.scrollLeft;
  const markerTop = marker.offsetTop - el.scrollTop;
  const markerHeight = marker.offsetHeight || parseFloat(style.fontSize) || 16;

  const padLeft = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.borderLeftWidth) || 0);
  const padRight = (parseFloat(style.paddingRight) || 0) + (parseFloat(style.borderRightWidth) || 0);

  const rawX = rect.left + markerLeft;
  const x = Math.min(Math.max(rawX, rect.left + padLeft), Math.max(rect.left + padLeft, rect.right - padRight));

  let y: number;
  if (isTextarea) {
    y = rect.top + markerTop + markerHeight * 0.85;
    if (y < rect.top || y > rect.bottom + 8) return null;
  } else {
    // Sit neatly on the text baseline of single-line inputs
    const fontSize = parseFloat(style.fontSize) || 16;
    y = rect.top + rect.height / 2 + fontSize * 0.36;
  }

  return { x, y };
}

export function getContentEditableCaretCoords(el: HTMLElement): CaretCoords | null {
  const elRect = el.getBoundingClientRect();
  if (elRect.width <= 0 || elRect.height <= 0) return null;

  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  if (!el.contains(range.startContainer)) return null;

  const collapsed = range.cloneRange();
  collapsed.collapse(false);

  const rects = collapsed.getClientRects();
  if (rects.length > 0) {
    const r = rects[rects.length - 1];
    if (r.height > 0) {
      return { x: r.left, y: r.bottom - Math.min(3, r.height * 0.12) };
    }
  }

  const br = collapsed.getBoundingClientRect();
  if (br.height > 0) {
    return { x: br.left, y: br.bottom - Math.min(3, br.height * 0.12) };
  }

  // Fallback for empty contenteditable (e.g., blank note title)
  const style = window.getComputedStyle(el);
  const padLeft = parseFloat(style.paddingLeft) || 0;
  const padTop = parseFloat(style.paddingTop) || 0;
  const fontSize = parseFloat(style.fontSize) || 20;
  return {
    x: elRect.left + padLeft + 2,
    y: elRect.top + padTop + fontSize * 0.95,
  };
}
