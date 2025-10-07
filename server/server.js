import { WebSocketServer } from "ws";

const PORT = process.env.PORT || 8080;
const wss = new WebSocketServer({ port: PORT });

let sharedContent = ""; 
let lastLogTime = 0; // track last log timestamp
const LOG_INTERVAL = 2000; // ms (2 seconds between log messages)

function broadcast(data, except) {
  const msg = JSON.stringify(data);
  for (const client of wss.clients) {
    if (client.readyState === 1 && client !== except) {
      client.send(msg);
    }
  }
}

function timestamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

wss.on("connection", (ws) => {
  // Send the latest note content
  ws.send(JSON.stringify({ type: "update", content: sharedContent }));
  // Send a connection log
  const connectMsg = `User connected at ${timestamp()}`;
  ws.send(JSON.stringify({ type: "log", message: connectMsg }));
  broadcast({ type: "log", message: connectMsg }, ws);

  ws.on("message", (raw) => {
    try {
      const data = JSON.parse(raw);
      if (data?.type === "update") {
        sharedContent = String(data.content ?? "");

        // Always broadcast updated content
        broadcast({ type: "update", content: sharedContent });

        // Throttle log messages
        const now = Date.now();
        if (now - lastLogTime > LOG_INTERVAL) {
          lastLogTime = now;
          broadcast({ type: "log", message: `User edited at ${timestamp()}` });
        }
      }
    } catch {
      // ignore malformed messages
    }
  });

  ws.on("close", () => {
    const disconnectMsg = `User disconnected at ${timestamp()}`;
    broadcast({ type: "log", message: disconnectMsg });
  });
});

console.log(`✅ WebSocket server running on ws://localhost:${PORT}`);
