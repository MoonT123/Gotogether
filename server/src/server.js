import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import placesRouter from "./routes/places.routes.js";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "GoTogether backend is running ♡" });
});
app.use("/api/places", placesRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ success: false, message: "Internal server error" });
});

app.listen(PORT, () => console.log(`GoTogether API running at http://localhost:${PORT}`));
