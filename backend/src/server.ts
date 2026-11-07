import { app } from "./app";
import { databaseRepository } from "./storage/databaseRepository";

const PORT = Number(process.env.PORT || 4000);

// Ensure initial seed data is ready on boot
databaseRepository.readState();

function startServer(retries = 10) {
  const server = app.listen(PORT, "127.0.0.1", () => {
    console.log(`🚀 EL Masry Calisthenics Express API Server running on http://127.0.0.1:${PORT}`);
  });
  server.on("error", (err: any) => {
    if (err.code === "EADDRINUSE" && retries > 0) {
      console.log(`Port ${PORT} in TIME_WAIT / busy, retrying in 2s... (${retries} left)`);
      setTimeout(() => startServer(retries - 1), 2000);
    } else {
      console.error("Server fatal error:", err);
    }
  });
}

startServer();

