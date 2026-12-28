import { useEffect, useState } from "react";
import { percentOfDay, presence } from "./presence";

function hueFor(uid: string) {
  let hue = 0;
  for (const char of uid) hue = (31 * hue + char.charCodeAt(0)) % 360;
  return hue;
}

export function PresenceBar({
  start,
  end,
  uid,
}: {
  start: Date;
  end: Date;
  uid: string;
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (end <= now) return;
    const delay = start > now ? +start - +now : 60000 - (+now % 60000);
    const timer = window.setTimeout(
      () => setNow(new Date()),
      Math.min(delay, +end - +now, 86400000),
    );
    return () => window.clearTimeout(timer);
  }, [start, end, now]);

  const { active, segments, repeatedHour } = presence(start, end, now);
  const hue = hueFor(uid);
  return (
    <span className="presence">
      {active && <small>En cours</small>}
      <span className="presence-scale" aria-hidden="true">
        {[0, 6, 12, 18, 24].map((h) => (
          <span key={h}>{h} h</span>
        ))}
      </span>
      {segments.map(([from, to], index) => (
        <span key={index}>
          {index > 0 && (
            <small>
              {repeatedHour && index === segments.length - 1
                ? "Après le retour à 2 h"
                : "Lendemain"}
            </small>
          )}
          <span className="presence-track" aria-hidden="true">
            <span
              className="presence-fill"
              style={{
                left: percentOfDay(from),
                width: percentOfDay(Math.max(0, to - from)),
                backgroundColor: `hsl(${hue} 52% 42%)`,
              }}
            />
          </span>
        </span>
      ))}
    </span>
  );
}
