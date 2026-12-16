import { memo, useLayoutEffect, useRef, type CSSProperties } from "react";

const ITEM = 68;
const PEEK = 16;

type Props = {
  words: string[];
  index: number;
  spinId: number;
  loops: number;
  duration: number;
  reduced: boolean;
  spinning: boolean;
  onStop: () => void;
};

function Reel({ words, index, spinId, loops, duration, reduced, spinning, onStop }: Props) {
  const mover = useRef<HTMLDivElement>(null);
  const landed = useRef(index);
  const onStopRef = useRef(onStop);
  onStopRef.current = onStop;

  const count = (loops + 2) * words.length;
  const items = [];
  for (let i = 0; i < count; i++) items.push(words[i % words.length]);

  useLayoutEffect(() => {
    const el = mover.current;
    if (!el) return;
    const end = loops * words.length + index;
    const from = landed.current;
    const yEnd = PEEK - end * ITEM;
    const yFrom = PEEK - from * ITEM;
    const y = (value: number) => `translate3d(0, ${value}px, 0)`;

    if (reduced || spinId === 0) {
      el.style.transform = y(yEnd);
      landed.current = index;
      if (reduced && spinId > 0) onStopRef.current();
      return;
    }

    el.style.transform = y(yFrom);
    let dead = false;
    const anim = el.animate(
      [
        { transform: y(yFrom), offset: 0 },
        { transform: y(yFrom + (yEnd - yFrom) * 0.82), offset: 0.42 },
        { transform: y(yEnd - 18), offset: 0.84 },
        { transform: y(yEnd + 8), offset: 0.93 },
        { transform: y(yEnd), offset: 1 },
      ],
      { duration, easing: "linear", fill: "forwards" },
    );
    anim.onfinish = () => {
      if (dead) return;
      el.style.transform = y(yEnd);
      landed.current = index;
      anim.cancel();
      onStopRef.current();
    };
    return () => {
      dead = true;
      anim.cancel();
    };
  }, [duration, index, loops, reduced, spinId, words.length]);

  const style = { "--spin": `${duration}ms` } as CSSProperties;

  return (
    <div className={spinning ? "reel go" : "reel"} style={style}>
      <div className="window">
        <div className="mover" ref={mover}>
          <div className="col">
            {items.map((word, i) => (
              <div className="cell" key={i}>
                <span>{word}</span>
              </div>
            ))}
          </div>
          <div className="col ghost" aria-hidden="true">
            {items.map((word, i) => (
              <div className="cell" key={i}>
                <span>{word}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(Reel, (a, b) => (
  a.words === b.words &&
  a.index === b.index &&
  a.spinId === b.spinId &&
  a.loops === b.loops &&
  a.duration === b.duration &&
  a.reduced === b.reduced &&
  a.spinning === b.spinning
));
