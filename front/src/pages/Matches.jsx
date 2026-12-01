import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, useSlowFlag } from "../api.js";

export default function Matches() {
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState("");
  const slow = useSlowFlag(matches === null && !error);

  const load = () => { setError(""); api.list().then(setMatches).catch((e) => setError(e.message)); };
  useEffect(load, []);

  const remove = async (m) => {
    if (!window.confirm(`Delete the match ${m.playerA} vs ${m.playerB}? This can’t be undone.`)) return;
    try { await api.remove(m.id); setMatches((all) => all.filter((x) => x.id !== m.id)); }
    catch (e) { setError(e.message); }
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
                  <span className={s.winner === "A" ? "won" : ""}>{m.playerA}</span>
                  <span className={s.winner === "B" ? "won" : ""}>{m.playerB}</span>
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
                  <button className="btn btn-red" onClick={() => remove(m)}>Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Link className="btn btn-navy btn-lg" to="/new">Add match</Link>
    </section>
  );
}
