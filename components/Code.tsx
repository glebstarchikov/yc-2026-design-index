"use client";

import { useState } from "react";

export function copy(text: string) {
  return navigator.clipboard?.writeText(text).catch(() => undefined);
}

export default function Code({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="codebox">
      <button className="cp" onClick={() => { copy(text); setDone(true); setTimeout(() => setDone(false), 1200); }}>{done ? "Copied" : "Copy"}</button>
      <pre><code>{text}</code></pre>
    </div>
  );
}
