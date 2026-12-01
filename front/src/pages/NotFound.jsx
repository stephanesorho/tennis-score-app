import { Link } from "react-router-dom";
export default function NotFound() {
  return (
    <section className="narrow">
      <h1>Error 404</h1>
      <h2 className="bar">Page not found</h2>
      <Link className="btn btn-navy" to="/">Back to scores</Link>
    </section>
  );
}
