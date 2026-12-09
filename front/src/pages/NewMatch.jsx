import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";

export default function NewMatch() {
  const nav = useNavigate();
  const [playerA, setA] = useState("");
  const [playerB, setB] = useState("");
  const [bestOf, setBestOf] = useState(3);
  const [firstServer, setFirstServer] = useState("A");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!playerA.trim()) errs.a = "Player 1 field is required!";
    if (!playerB.trim()) errs.b = "Player 2 field is required!";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try { const m = await api.create({ playerA, playerB, bestOf, firstServer }); nav(`/match/${m.id}`); }
    catch (err) { setErrors({ form: err.message }); setSaving(false); }
  };

  return (
    <section className="narrow">
      <h1>New Match</h1>
      <form onSubmit={submit} className="card form" noValidate>
        <label>
          <span className="label">Player 1</span>
          <input value={playerA} onChange={(e) => setA(e.target.value)} maxLength={40} placeholder="Enter player" autoComplete="off" autoFocus />
        </label>
        {errors.a && <p className="field-error">{errors.a}</p>}
        <label>
          <span className="label">Player 2</span>
          <input value={playerB} onChange={(e) => setB(e.target.value)} maxLength={40} placeholder="Enter player" autoComplete="off" />
        </label>
        {errors.b && <p className="field-error">{errors.b}</p>}
        <fieldset className="segmented">
          <legend className="label">Match format</legend>
          {[3, 5].map((n) => (
            <label key={n} className={bestOf === n ? "on" : ""}>
              <input type="radio" name="bestOf" checked={bestOf === n} onChange={() => setBestOf(n)} />
              Best of {n} sets
            </label>
          ))}
        </fieldset>
        <fieldset className="segmented">
          <legend className="label">Serves first</legend>
          {[["A", playerA.trim() || "Player 1"], ["B", playerB.trim() || "Player 2"]].map(([side, name]) => (
            <label key={side} className={firstServer === side ? "on" : ""}>
              <input type="radio" name="firstServer" checked={firstServer === side} onChange={() => setFirstServer(side)} />
              <span className="seg-name">{name}</span>
            </label>
          ))}
        </fieldset>
        {errors.form && <p className="field-error">{errors.form}</p>}
        <div className="form-actions">
          <button className="btn btn-navy" disabled={saving}>{saving ? "Starting…" : "Start match"}</button>
          <button type="button" className="btn btn-red" onClick={() => nav("/")}>Cancel</button>
        </div>
      </form>
    </section>
  );
}
