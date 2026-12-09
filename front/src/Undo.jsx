import { createContext, useContext, useEffect, useRef, useState } from "react";

// Asks before deleting. Shown as a modal over the page; Escape or a click outside cancels.
export function ConfirmDialog({ title, text, onConfirm, onCancel }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => { if (d.open) d.close(); };
  }, []);
  return (
    <dialog
      ref={ref}
      className="confirm"
      aria-labelledby="confirm-title"
      onCancel={(e) => { e.preventDefault(); onCancel(); }}
      onClick={(e) => { if (e.target === ref.current) onCancel(); }}
    >
      <div className="confirm-box">
        <h2 id="confirm-title">{title}</h2>
        <p>{text}</p>
        <div className="confirm-actions">
          <button className="btn btn-white" onClick={onCancel} autoFocus>Cancel</button>
          <button className="btn btn-red" onClick={onConfirm}>Delete</button>
        </div>
      </div>
    </dialog>
  );
}

// After a delete, a bar offers Undo for a few seconds. It stays visible across pages.
const UndoContext = createContext(() => {});
export const useUndo = () => useContext(UndoContext);

export function UndoProvider({ children }) {
  const [bar, setBar] = useState(null); // { key, message, seconds, onUndo } or { key, message } once done
  const [left, setLeft] = useState(0);

  const show = ({ message, seconds = 5, onUndo }) => {
    setBar({ key: Date.now(), message, seconds, onUndo });
    setLeft(seconds);
  };

  // Count down, then hide the bar
  useEffect(() => {
    if (!bar) return;
    if (!bar.onUndo) { const t = setTimeout(() => setBar(null), 2500); return () => clearTimeout(t); }
    if (left <= 0) { setBar(null); return; }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [bar, left]);

  const undo = async () => {
    const { onUndo } = bar;
    setBar((b) => ({ ...b, onUndo: null, message: "Restoring…" }));
    try {
      await onUndo();
      setBar({ key: Date.now(), message: "Match restored" });
    } catch (e) {
      setBar({ key: Date.now(), message: e.message });
    }
  };

  return (
    <UndoContext.Provider value={show}>
      {children}
      <div className="undo-bar-slot" role="status" aria-live="polite">
        {bar && (
          <div className="undo-bar" key={bar.key}>
            <span>{bar.message}</span>
            {bar.onUndo && (
              <button className="btn btn-yellow" onClick={undo}>Undo ({left})</button>
            )}
            {bar.onUndo && <i className="undo-timer" style={{ animationDuration: `${bar.seconds}s` }} aria-hidden="true" />}
          </div>
        )}
      </div>
    </UndoContext.Provider>
  );
}
