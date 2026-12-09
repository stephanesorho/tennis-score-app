import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { api, useSlowFlag } from "../api.js";
import { ConfirmDialog, useUndo } from "../Undo.jsx";
import ServeBall from "../ServeBall.jsx";
import { computeScore } from "../../../shared/score.js";

function callText(score, a, b) {
  const name = (s) => (s === "A" || s === "a" ? a : b);
  switch (score.call) {
    case "wonA": return `${a} wins the match`;
    case "wonB": return `${b} wins the match`;
    case "deuce": return "Deuce";
    case "advantageA": return `Advantage ${a}`;
    case "advantageB": return `Advantage ${b}`;
    case "tiebreak": return "Tiebreak";
    default: break;
  }
  if (score.lastEvent === "set") {
    const last = score.sets[score.sets.length - 1];
    return `Set ${name(last.a > last.b ? "a" : "b")}`;
  }
  if (score.lastEvent === "game") return "Game";
  return "";
}

export default function MatchPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const [match, setMatch] = useState(null);       // what we show (may be ahead of the server)
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const showUndo = useUndo();
  const queue = useRef(Promise.resolve());          // keeps taps in order
  const pending = useRef(0);
  const slow = useSlowFlag(match === null && !error);

  const load = useCallback(() => {
    return api.get(id).then((m) => { if (pending.current === 0) setMatch(m); }).catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Pick up changes made on another device while this page is open.
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible" && pending.current === 0) load(); }, 8000);
    return () => clearInterval(t);
  }, [load]);

  // Apply a change on screen right away, then confirm it with the server in order.
  const act = (localChange, serverCall) => {
    setNotice("");
    setMatch((m) => {
      const points = localChange(m.points);
      return { ...m, points, pointsPlayed: points.length, score: computeScore(points, m.bestOf, m.firstServer) };
    });
    pending.current += 1;
    queue.current = queue.current
      .then(serverCall)
      .then((m) => { pending.current -= 1; if (pending.current === 0) setMatch(m); })
      .catch((e) => {
        pending.current -= 1;
        setNotice(e.message);
        if (e.data?.match) setMatch(e.data.match); else load();
      });
  };

  const point = (side) => {
    if (!match || match.score.winner) return;
    act((p) => [...p, side], () => api.point(id, side));
  };
  const undo = () => {
    if (!match || match.points.length === 0) return;
    act((p) => p.slice(0, -1), () => api.undo(id));
  };

  const remove = async () => {
    setConfirming(false);
    try {
      const { undoSeconds } = await api.remove(id);
      showUndo({
        message: "Match deleted",
        seconds: undoSeconds,
        // Undo brings the user back to the match
        onUndo: async () => { await api.restore(id); nav(`/match/${id}`); },
      });
      nav("/");
    } catch (e) { setNotice(e.message); }
  };

  if (error) {
    return (
      <section className="narrow">
        <div className="alert" role="alert"><p>{error}</p></div>
        <Link className="btn btn-navy" to="/">Back to scores</Link>
      </section>
    );
  }
  if (!match) {
    return <p className="loading" aria-live="polite">{slow ? "Waking up the server. The first visit after a while can take up to a minute." : "Loading match…"}</p>;
  }

  const s = match.score;
  const over = Boolean(s.winner);
  const setCols = Math.max(s.sets.length + (over ? 0 : 1), 1);
  const cell = (i, side) => {
    if (i < s.sets.length) {
      const set = s.sets[i];
      const lost = set[side] < set[side === "a" ? "b" : "a"];
      return <>{set[side]}{set.tiebreak && lost && <sup>{set.tiebreak[side]}</sup>}</>;
    }
    return s.games[side];
  };
  const row = (side, name) => (
    <tr className={s.winner && s.winner.toLowerCase() === side ? "winner" : ""}>
      <th scope="row" className="sb-name">
        {name}
        {s.server && s.server.toLowerCase() === side && <ServeBall />}
      </th>
      {Array.from({ length: setCols }, (_, i) => (
        <td key={i} className={i === s.sets.length ? "sb-current" : "sb-set"}>{cell(i, side)}</td>
      ))}
      <td className="sb-points">{s.points[side]}</td>
    </tr>
  );

  return (
    <section className="match">
      <div className="match-meta">
        <Link to="/" className="back">All scores</Link>
        <span>Best of {match.bestOf} sets</span>
      </div>

      <div className="scoreboard" role="region" aria-label="Scoreboard">
        <table className={setCols >= 4 ? "many-sets" : undefined} style={{ "--cols": setCols }}>
          <thead>
            <tr>
              <th scope="col">Players</th>
              {Array.from({ length: setCols }, (_, i) => <th key={i} scope="col">Set {i + 1}</th>)}
              <th scope="col">Points</th>
            </tr>
          </thead>
          <tbody>
            {row("a", match.playerA)}
            {row("b", match.playerB)}
          </tbody>
        </table>
        <p className="call" aria-live="polite">{callText(s, match.playerA, match.playerB) || "\u00a0"}</p>
      </div>

      {notice && <div className="alert" role="status"><p>{notice}</p></div>}

      <div className="pads">
        <button className="pad" onClick={() => point("A")} disabled={over}>
          <span className="pad-plus" aria-hidden="true">+1</span>
          <span className="pad-name">{match.playerA}</span>
        </button>
        <button className="pad" onClick={() => point("B")} disabled={over}>
          <span className="pad-plus" aria-hidden="true">+1</span>
          <span className="pad-name">{match.playerB}</span>
        </button>
      </div>
      <button className="btn btn-white btn-lg undo" onClick={undo} disabled={match.points.length === 0}>
        <span aria-hidden="true">−1</span> Undo last point
      </button>

      <div className="match-tools">
        <button className="btn btn-navy" onClick={() => setEditing((v) => !v)} aria-expanded={editing}>Edit players</button>
        <button className="btn btn-red" onClick={() => setConfirming(true)}>Delete match</button>
      </div>

      {editing && <EditNames match={match} onSaved={(m) => { setMatch(m); setEditing(false); }} />}

      {confirming && (
        <ConfirmDialog
          title="Delete this match?"
          text={`${match.playerA} vs ${match.playerB} and its whole score will be deleted.`}
          onConfirm={remove}
          onCancel={() => setConfirming(false)}
        />
      )}
    </section>
  );
}

function EditNames({ match, onSaved }) {
  const [a, setA] = useState(match.playerA);
  const [b, setB] = useState(match.playerB);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    if (!a.trim() || !b.trim()) { setError("Enter a name for both players."); return; }
    setSaving(true);
    try { onSaved(await api.rename(match.id, { playerA: a, playerB: b })); }
    catch (err) { setError(err.message); setSaving(false); }
  };
  return (
    <form className="card form edit" onSubmit={save} noValidate>
      <label><span className="label">Player 1</span><input value={a} onChange={(e) => setA(e.target.value)} maxLength={40} /></label>
      <label><span className="label">Player 2</span><input value={b} onChange={(e) => setB(e.target.value)} maxLength={40} /></label>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button className="btn btn-navy" disabled={saving}>{saving ? "Updating…" : "Update"}</button>
    </form>
  );
}
