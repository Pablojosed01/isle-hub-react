import { useState, useEffect, useRef } from "react";

export function useTypewriter(
  phrases: string[],
  { typingMs = 95, deletingMs = 50, pauseMs = 2400, startDelayMs = 1600 } = {}
) {
  const [displayText, setDisplayText] = useState("");

  const textRef      = useRef("");
  const phraseIdx    = useRef(0);
  const deleting     = useRef(false);
  const timer        = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive        = useRef(true);

  useEffect(() => {
    alive.current = true;

    function step() {
      if (!alive.current) return;

      const phrase = phrases[phraseIdx.current];

      if (deleting.current) {
        const next = textRef.current.slice(0, -1);
        textRef.current = next;
        setDisplayText(next);

        if (next.length === 0) {
          deleting.current  = false;
          phraseIdx.current = (phraseIdx.current + 1) % phrases.length;
          timer.current = setTimeout(step, 350);
        } else {
          timer.current = setTimeout(step, deletingMs);
        }
      } else {
        const next = phrase.slice(0, textRef.current.length + 1);
        textRef.current = next;
        setDisplayText(next);

        if (next.length === phrase.length) {
          deleting.current = true;
          timer.current = setTimeout(step, pauseMs);
        } else {
          timer.current = setTimeout(step, typingMs);
        }
      }
    }

    timer.current = setTimeout(step, startDelayMs);

    return () => {
      alive.current = false;
      if (timer.current) clearTimeout(timer.current);
      // Reset so StrictMode double-mount starts clean
      textRef.current   = "";
      phraseIdx.current = 0;
      deleting.current  = false;
      setDisplayText("");
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return displayText;
}
