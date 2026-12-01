import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "./Layout.jsx";
import Matches from "./pages/Matches.jsx";
import NewMatch from "./pages/NewMatch.jsx";
import MatchPage from "./pages/MatchPage.jsx";
import Rules from "./pages/Rules.jsx";
import NotFound from "./pages/NotFound.jsx";
import "./styles.css";

const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <Layout><NotFound /></Layout>,
    children: [
      { path: "/", element: <Matches /> },
      { path: "/new", element: <NewMatch /> },
      { path: "/match/:id", element: <MatchPage /> },
      { path: "/rules", element: <Rules /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
