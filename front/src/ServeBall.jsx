// Tennis ball in the scoreboard's yellow, shown next to the player who is serving.
export default function ServeBall({ className = "serve-ball" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" role="img" aria-label="Serving">
      <title>Serving</title>
      <circle cx="12" cy="12" r="11" fill="var(--yellow)" stroke="var(--black)" strokeWidth="1.5" />
      <path d="M3.2 6.5c3.6 2.2 3.6 8.8 0 11M20.8 6.5c-3.6 2.2-3.6 8.8 0 11" fill="none" stroke="var(--black)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
