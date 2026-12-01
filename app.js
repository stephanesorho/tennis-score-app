import express from "express";
import path, { dirname } from "path";
import logger from "morgan";
import { fileURLToPath } from "url";

import apiRouter from "./routes/api.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const buildDir = path.join(__dirname, "front/build");

const app = express();

app.use(logger("dev"));
app.use(express.json({ limit: "20kb" }));

app.use("/api", apiRouter);
app.use(express.static(buildDir));

// Let the React router handle every other page (so /match/123 survives a reload).
app.get("*", (req, res) => res.sendFile(path.join(buildDir, "index.html")));

export default app;
