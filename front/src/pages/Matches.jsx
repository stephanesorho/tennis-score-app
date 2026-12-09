import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, useSlowFlag } from "../api.js";
import { ConfirmDialog, useUndo } from "../Undo.jsx";
import ServeBall from "../ServeBall.jsx";

export default function Matches() {
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(null); // match waiting for confirmation
  const slow = useSlowFlag(matches === null && !error);
  const showUndo = useUndo();

  const load = () => { setError(""); api.list().then(setMatches).catch((e) => setError(e.message)); };
  useEffect(load, []);

  const remove = async (m) => {
    setConfirming(null);
    try {
      const { undoSeconds } = await api.remove(m.id);
      setMatches((all) => all.filter((x) => x.id !== m.id));
      showUndo({
        message: "Match deleted",
        seconds: undoSeconds,
        onUndo: async () => { await api.restore(m.id); load(); },
      });
    } catch (e) { setError(e.message); }
  };

  return (
    <section>
      <h1>Tennis Scoreboard</h1>

      {error && (
        <div className="alert" role="alert">
          <p>{error}</p>
          <button className="btn btn-navy" onClick={load}>Try again</button>
        </div>
      )}

      {matches === null && !error && (
        <p className="loading" aria-live="polite">
          {slow ? "Waking up the server. The first visit after a while can take up to a minute." : "Loading matches…"}
        </p>
      )}

      {matches && (
        <div className="scoretable">
          <div className="st-head" aria-hidden="true">
            <span>Players</span><span>Sets</span><span>Status</span><span>Actions</span>
          </div>
          {matches.length === 0 && <p className="st-empty">No matches yet. Add one to start keeping score.</p>}
          {matches.map((m) => {
            const s = m.score;
            const sets = s.sets.length ? s.sets : [];
            return (
              <div className="st-row" key={m.id}>
                <div className="st-players">
                  {[["A", m.playerA], ["B", m.playerB]].map(([side, name]) => (
                    <span key={side} className={s.winner === side ? "won" : ""}>
                      {name}
                      {s.server === side && <ServeBall />}
                    </span>
                  ))}
                </div>
                <div className="st-sets" aria-label="Set scores">
                  {sets.length === 0 && !s.games.a && !s.games.b
                    ? <span className="chip chip-dim">0 0</span>
                    : [...sets.map((x, i) => <span className="chip" key={i}>{x.a} {x.b}</span>),
                       ...(!s.winner ? [<span className="chip chip-live" key="g">{s.games.a} {s.games.b}</span>] : [])]}
                </div>
                <div className="st-status">
                  {s.winner ? `${s.winner === "A" ? m.playerA : m.playerB} won` : m.pointsPlayed ? "In progress" : "Not started"}
                </div>
                <div className="st-actions">
                  <Link className="btn btn-navy" to={`/match/${m.id}`}>{s.winner ? "View" : "Score"}</Link>
                  <button className="btn btn-red" onClick={() => setConfirming(m)}>Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Link className="btn btn-navy btn-lg" to="/new">Add match</Link>

      {confirming && (
        <ConfirmDialog
          title="Delete this match?"
          text={`${confirming.playerA} vs ${confirming.playerB} and its whole score will be deleted.`}
          onConfirm={() => remove(confirming)}
          onCancel={() => setConfirming(null)}
        />
      )}
    </section>
  );
}
