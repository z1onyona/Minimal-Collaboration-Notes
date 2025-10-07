import React, { useEffect, useMemo, useRef, useState } from "react";

export default function App() {
  const [status, setStatus] = useState("Disconnected");
  const [content, setContent] = useState("");
  const [log, setLog] = useState([]);

  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);

  const WS_URL = useMemo(() => {
    // Change if your server lives elsewhere
    return "ws://localhost:8080";
  }, []);

  const connect = () => {
    // Clean up any existing connection
    if (wsRef.current) {
      try { wsRef.current.close(); } catch {}
    }

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.addEventListener("open", () => {
      setStatus("Connected");
    });

    ws.addEventListener("close", () => {
      setStatus("Disconnected");
      // try to reconnect after a short delay
      clearTimeout(reconnectTimer.current);
      reconnectTimer.current = setTimeout(connect, 1000);
    });

    ws.addEventListener("message", (evt) => {
      try {
        const data = JSON.parse(evt.data);
        if (data?.type === "update") {
          setContent(String(data.content ?? ""));
        } else if (data?.type === "log") {
          setLog((prev) => [
            { id: crypto.randomUUID(), message: String(data.message ?? "") },
            ...prev,
          ]);
        }
      } catch (e) {
        // ignore malformed messages
      }
    });
  };

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimer.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [WS_URL]);

  // Broadcast local edits
  const onChange = (e) => {
    const next = e.target.value;
    setContent(next);
    const msg = JSON.stringify({ type: "update", content: next });
    try {
      wsRef.current?.send(msg);
    } catch {}
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">📝 Collaborative Notes</div>
        <div className={`status ${status === "Connected" ? "ok" : "bad"}`}>
          {status}
        </div>
      </header>

      <main className="grid">
        <section className="panel editor">
          <h2>Shared Note</h2>
          <textarea
            value={content}
            onChange={onChange}
            placeholder="Start typing… your teammates will see it live."
          />
        </section>

        <aside className="panel log">
          <h2>Edit Log</h2>
          {log.length === 0 ? (
            <p className="muted">No updates yet.</p>
          ) : (
            <ul>
              {log.map((item) => (
                <li key={item.id}>{item.message}</li>
              ))}
            </ul>
          )}
        </aside>
      </main>

      <footer className="foot">
        <span>Minimal demo • React + WebSocket</span>
      </footer>
    </div>
  );
}
