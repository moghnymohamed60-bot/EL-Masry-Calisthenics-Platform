import express from "express";
import cors from "cors";
import path from "path";
import { apiRouter } from "./routes";
import { errorHandler } from "./middleware";

export const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));

// Serve static media assets (videos and coach photos)
const publicDir = path.resolve(__dirname, "../../frontend/public");
app.use("/videos", express.static(path.join(publicDir, "videos")));
app.use("/images", express.static(path.join(publicDir, "images")));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "el-masry-calisthenics-backend" });
});

app.use("/api", apiRouter);
app.use(errorHandler);

