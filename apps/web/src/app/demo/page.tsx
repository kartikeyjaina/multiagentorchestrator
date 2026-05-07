"use client";
import React, { useEffect, useState } from "react";

export default function DemoPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetch("/api/researches")
      .then((r) => r.json())
      .then(setData)
      .catch((e) => setData({ error: String(e) }));
  }, []);

  return (
    <main style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1>Researches (demo)</h1>
      <pre style={{ whiteSpace: "pre-wrap" }}>
        {JSON.stringify(data, null, 2)}
      </pre>
    </main>
  );
}
