"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); } catch { return; }
    setDone(true);
    setTimeout(() => setDone(false), 2000);
  };
  return <button type="button" onClick={copy} aria-label={label} className="btn btn-plain btn-small way-act">{done ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}<span aria-live="polite">{done ? "Tersalin" : "Salin"}</span></button>;
}
