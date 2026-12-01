import { NavLink, Outlet, Link } from "react-router-dom";
import ball from "./assets/ball.png";

export default function Layout({ children }) {
  return (
    <>
      <header className="navbar">
        <Link to="/" className="brand">Tennis Match</Link>
        <nav aria-label="Main">
          <NavLink to="/" end>Scores</NavLink>
          <NavLink to="/rules">Rules</NavLink>
        </nav>
      </header>
      <main className="page">{children ?? <Outlet />}</main>
      <footer className="footer">
        <img src={ball} alt="" width="24" height="24" />
        <span>Tennis score app by <a href="https://stephanesorho.github.io" target="_blank" rel="noopener">Stephane</a></span>
      </footer>
    </>
  );
}
