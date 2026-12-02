// FLEET-24 #9 item 5 — Android Back handling for the APK wrapper.
// The native shell asks the page before exiting: it evaluates
// `window.__onepolyBack()` and acts on the returned string:
//   'handled' → the page consumed the press (closed a modal / went back a view)
//   'confirm' → the page wants the native "Leave game?" dialog shown
//   'exit'    → nothing to consume; the shell may finish the activity
// Components push handlers onto a stack; the most recently mounted wins.
// In a plain browser there is no shell asking, so this is inert there.

export type BackResult = 'handled' | 'confirm' | 'exit';
type BackHandler = () => BackResult;

const stack: BackHandler[] = [];

export function pushBackHandler(handler: BackHandler): () => void {
  stack.push(handler);
  return () => {
    const i = stack.lastIndexOf(handler);
    if (i >= 0) stack.splice(i, 1);
  };
}

export function installBackDispatcher() {
  const w = window as unknown as { __onepolyBack?: () => BackResult };
  if (w.__onepolyBack) return;
  w.__onepolyBack = () => {
    const top = stack[stack.length - 1];
    if (!top) return 'exit';
    try {
      return top();
    } catch {
      return 'exit';
    }
  };
}

// True when running inside the 1poly APK wrapper (UA token + bridge flag).
export function isApkShell(): boolean {
  const w = window as unknown as { __ONEPOLY_APK__?: boolean };
  return !!w.__ONEPOLY_APK__ || /OnePolyAPK/.test(window.navigator.userAgent);
}

// Share text through the APK's Android share sheet when available;
// returns false when the caller should fall back to share/clipboard.
export function bridgeShareText(text: string): boolean {
  const w = window as unknown as { OnePolyBridge?: { shareText?: (t: string) => void } };
  if (w.OnePolyBridge?.shareText) {
    w.OnePolyBridge.shareText(text);
    return true;
  }
  return false;
}
