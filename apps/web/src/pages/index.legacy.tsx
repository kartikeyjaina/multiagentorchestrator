import React, { useEffect, useState } from "react";

export default function Home() {
  const [status, setStatus] = useState<string>("loading");

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((j) => setStatus(j.status || "ok"))
      .catch(() => setStatus("unreachable"));
  }, []);

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: 24 }}>
      <h1>Deep Research Platform</h1>
      <p>
        Server health: <strong>{status}</strong>
      </p>
      <p>
        To use the full research UX, start the server and ensure authentication
        is configured.
      </p>
    </main>
  );
}
