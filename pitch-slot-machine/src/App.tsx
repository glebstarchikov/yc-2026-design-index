import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TWIST, WHAT, WHO } from "./data";
import {
  buildPitch,
  decodeSpin,
  encodeSpin,
  isJackpot,
  randomSpin,
  shareText,
  type Spin,
} from "./generate";
import Reel from "./Reel";

const WHO_WORDS = WHO.map((item) => item.reel);
const WHAT_WORDS = WHAT.map((item) => item.reel);
const TWIST_WORDS = TWIST.map((item) => item.reel);
const TOTAL = 30_000;
const COLORS = ["#FFE14A", "#FF4D1C", "#F4F1E8"];

function readInitial(): Spin | null {
  const params = new URLSearchParams(window.location.search);
  return decodeSpin(params.get("s"));
}

function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* some browsers throw if vibration is blocked */
  }
}

function formatTime(ms: number) {
  const seconds = Math.min(30, Math.max(0, Math.ceil(ms / 1000)));
  return `0:${String(seconds).padStart(2, "0")}`;
}

async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-999px";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export default function App() {
  const reduced = useReducedMotion();
  const initial = useMemo(readInitial, []);
  const [shown, setShown] = useState<Spin | null>(initial);
  const [phase, setPhase] = useState<"idle" | "spin" | "show">(initial ? "show" : "idle");
  const [spinId, setSpinId] = useState(0);
  const [landed, setLanded] = useState(initial ? 3 : 0);
  const [burst, setBurst] = useState(0);
  const [left, setLeft] = useState(TOTAL);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState<"copy" | "share" | null>(null);
  const [status, setStatus] = useState("");
  const pending = useRef<Spin | null>(initial);
  const stops = useRef(initial ? 3 : 0);
  const finished = useRef(false);
  const acc = useRef(0);
  const startedAt = useRef<number | null>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const pitchBox = useRef<HTMLDivElement>(null);
  const copyTimer = useRef(0);
  const seenJackpot = useRef<string | null>(null);

  const pitch = useMemo(() => (shown ? buildPitch(shown) : null), [shown]);
  const indices = pending.current ?? shown ?? { who: 0, what: 0, twist: 0, salt: 0 };

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const next = pending.current;
    if (next) {
      const url = new URL(window.location.href);
      url.searchParams.set("s", encodeSpin(next));
      history.replaceState(null, "", url);
    }
    setShown(next);
    setPhase("show");
    setLanded(3);
    setRunning(false);
    acc.current = 0;
    startedAt.current = null;
    setLeft(TOTAL);
    if (bar.current) bar.current.style.transform = "scaleX(1)";
    if (next && isJackpot(next)) buzz([18, 36, 18, 36, 48]);
  }, []);

  const onReelStop = useCallback(() => {
    buzz(10);
    stops.current += 1;
    setLanded(stops.current);
    if (stops.current >= 3) finish();
  }, [finish]);

  useEffect(() => {
    if (phase !== "spin") return;
    const timer = window.setTimeout(() => finish(), 3400);
    return () => window.clearTimeout(timer);
  }, [phase, spinId, finish]);

  useEffect(() => {
    if (phase === "show" && pitch) setStatus(`${pitch.name}. ${pitch.tagline}`);
  }, [phase, pitch]);

  useEffect(() => {
    if (phase !== "show" || !shown || reduced || !isJackpot(shown)) return;
    const key = encodeSpin(shown);
    if (seenJackpot.current === key) return;
    seenJackpot.current = key;
    setBurst((n) => n + 1);
  }, [phase, shown, reduced]);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const tick = (now: number) => {
      if (startedAt.current == null) startedAt.current = now;
      const elapsed = acc.current + (now - startedAt.current);
      const remain = Math.max(0, TOTAL - elapsed);
      if (bar.current) bar.current.style.transform = `scaleX(${remain / TOTAL})`;
      const second = Math.ceil(remain / 1000);
      setLeft((prev) => (Math.ceil(prev / 1000) === second ? prev : remain));
      if (remain <= 0) {
        setLeft(0);
        setRunning(false);
        setStatus("Time is up.");
        buzz(24);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);

  useEffect(() => {
    const el = pitchBox.current;
    if (!el) return;
    const check = () => {
      const overflow = el.scrollHeight > el.clientHeight + 8;
      const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 8;
      el.classList.toggle("more", overflow && !atEnd);
    };
    check();
    el.addEventListener("scroll", check, { passive: true });
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", check);
      observer.disconnect();
    };
  }, [shown, phase]);

  function spin() {
    if (phase === "spin") return;
    const next = randomSpin();
    pending.current = next;
    finished.current = false;
    stops.current = 0;
    setLanded(0);
    setPhase("spin");
    setSpinId((n) => n + 1);
    setRunning(false);
    setStatus("Spinning.");
    buzz(12);
  }

  function toggleTimer() {
    if (!pitch) return;
    if (running) {
      if (startedAt.current != null) acc.current += performance.now() - startedAt.current;
      startedAt.current = null;
      const remain = Math.max(0, TOTAL - acc.current);
      setLeft(remain);
      if (bar.current) bar.current.style.transform = `scaleX(${remain / TOTAL})`;
      setRunning(false);
      return;
    }
    if (left <= 0) {
      acc.current = 0;
      setLeft(TOTAL);
      if (bar.current) bar.current.style.transform = "scaleX(1)";
    }
    startedAt.current = null;
    setRunning(true);
  }

  async function copyPitch() {
    if (!pitch) return;
    const url = window.location.href;
    const ok = await writeClipboard(`${shareText(pitch)}\n${url}`);
    setCopied(ok ? "copy" : null);
    setStatus(ok ? "Pitch copied." : "Copy failed. Select the pitch and copy it.");
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(null), 1600);
  }

  async function sharePitch() {
    if (!pitch) return;
    const url = window.location.href;
    const data = { title: pitch.name, text: shareText(pitch), url };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    const ok = await writeClipboard(`${shareText(pitch)}\n${url}`);
    setCopied(ok ? "share" : null);
    setStatus(ok ? "Link copied." : "Copy failed. Select the pitch and copy it.");
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(null), 1600);
  }

  const timerLabel = running ? "Stop" : left <= 0 ? "Again" : left < TOTAL ? "Resume" : "Rehearse";
  const machineClass = [
    "machine",
    phase === "idle" ? "idle" : "",
    phase === "spin" ? "spinning" : "",
    pitch?.jackpot && phase === "show" ? "jackpot" : "",
  ].filter(Boolean).join(" ");

  const pieces = Array.from({ length: 16 }, (_, i) => {
    const spread = ((i * 47 + burst * 13) % 100) / 100;
    return {
      x: `${(spread - 0.5) * 260}px`,
      y: `${120 + (i % 5) * 28}px`,
      r: `${(i * 53) % 360}deg`,
      d: `${(i % 7) * 28}ms`,
      c: COLORS[i % COLORS.length],
      w: `${7 + (i % 3) * 3}px`,
      h: `${i % 2 === 0 ? 7 : 11}px`,
    };
  });

  return (
    <main className={machineClass}>
      <div className={burst ? "flash go" : "flash"} key={burst} />
      {burst > 0 && !reduced && (
        <div className="burst" key={`b${burst}`} aria-hidden="true">
          {pieces.map((piece, i) => (
            <i
              key={i}
              style={{
                background: piece.c,
                width: piece.w,
                height: piece.h,
                animationDelay: piece.d,
                ["--x" as string]: piece.x,
                ["--y" as string]: piece.y,
                ["--r" as string]: piece.r,
              }}
            />
          ))}
        </div>
      )}
      <p className="sr" role="status">{status}</p>

      <header className="marquee">
        <h1>Pitch</h1>
        <div className="lamps" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className={i < landed || (phase !== "spin" && phase !== "idle") ? "lamp on" : "lamp"} />
          ))}
        </div>
      </header>

      <div className="bank">
        <div className="windows" aria-hidden="true">
          <Reel words={WHO_WORDS} index={indices.who} spinId={spinId} loops={4} duration={1250} reduced={reduced} spinning={phase === "spin"} onStop={onReelStop} />
          <Reel words={WHAT_WORDS} index={indices.what} spinId={spinId} loops={6} duration={1750} reduced={reduced} spinning={phase === "spin"} onStop={onReelStop} />
          <Reel words={TWIST_WORDS} index={indices.twist} spinId={spinId} loops={8} duration={2300} reduced={reduced} spinning={phase === "spin"} onStop={onReelStop} />
          <div className="payline" />
        </div>
        <div className="captions">
          <span>Who</span>
          <span>What</span>
          <span>Twist</span>
        </div>
      </div>

      <section className="ticket" aria-live="off">
        <div key={shown ? encodeSpin(shown) : "idle"} className={phase === "spin" ? "copy dim" : "copy in"}>
          <div className="ticket-top">
            <h2 className="name">{pitch ? pitch.name : "Pull the lever"}</h2>
            <p className="sticker">{pitch ? pitch.batch : "YC W27"}</p>
          </div>
          <p className="tagline">
            {pitch ? pitch.tagline : "A customer, a borrowed model, and one twist nobody requested."}
          </p>
          <div className="pitch" ref={pitchBox}>
            <p>
              {pitch
                ? pitch.pitch
                : "Spin the reels. The machine prints a name, a one-line pitch, and about seventy-five words you can read out loud before the half-minute runs out."}
            </p>
          </div>
        </div>

        <div className="meta">
          <div className={pitch?.jackpot ? "stamp hot" : "stamp"} aria-label={pitch ? `Demo Day score ${pitch.score}, ${pitch.verdict}` : "Demo Day score, empty"}>
            <b>{pitch ? pitch.score : "–.–"}</b>
            <span>{pitch ? pitch.verdict : "spin"}</span>
          </div>
          <div className="timer">
            <div className="time-row">
              <span className="time">{formatTime(left)}</span>
              <button type="button" className="rehearse" onClick={toggleTimer} disabled={!pitch || phase === "spin"}>
                {timerLabel}
              </button>
            </div>
            <div className="track" aria-hidden="true">
              <span ref={bar} />
            </div>
          </div>
        </div>
        <p className="fine">A toy. Not affiliated with Y Combinator.</p>
      </section>

      <div className="dock">
        <button type="button" className="dock-btn" onClick={copyPitch} disabled={!pitch || phase === "spin"}>
          {copied === "copy" ? "Copied" : "Copy"}
        </button>
        <button type="button" className="dock-btn" onClick={sharePitch} disabled={!pitch || phase === "spin"}>
          {copied === "share" ? "Copied" : "Share"}
        </button>
        <button
          type="button"
          className={phase === "idle" ? "spin hint" : phase === "spin" ? "spin pulled" : "spin"}
          onClick={spin}
          disabled={phase === "spin"}
          aria-label={phase === "spin" ? "Reels are spinning" : "Spin the reels"}
        >
          <span className="cup">
            <span className="ball">Spin</span>
          </span>
        </button>
      </div>
    </main>
  );
}
