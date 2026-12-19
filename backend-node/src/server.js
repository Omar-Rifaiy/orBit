
import "dotenv/config";

import app from "./app.js";

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "127.0.0.1";

const server = app.listen(PORT, HOST, () => {
  console.log(`Node.js Backend running at http://${HOST}:${PORT}`);
  console.log(
    `Python Engine URL: ${process.env.PYTHON_ENGINE_URL}`,
  );
});

process.on("SIGINT", () => {
  console.log("\nShutting down Node.js Backend...");

  server.close(() => {
    console.log("Server closed.");
    process.exit(0);
  });
});

process.on("SIGTERM", () => {
  server.close(() => {
    process.exit(0);
  });
});
