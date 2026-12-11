'use client';

import { useEffect, useState } from 'react';

function parts(target: number, now: number) {
  const left = Math.max(0, target - now);
  const minutes = Math.floor(left / 60_000);
  return { days: Math.floor(minutes / 1440), hours: Math.floor((minutes % 1440) / 60), minutes: minutes % 60, over: left === 0 };
}

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Time left until registration closes, to the minute. The server renders the
 * time as it was then; the browser corrects it and keeps it current.
 */
export function Countdown({ until, label, serverNow }: { until: string; label: string; serverNow: number }) {
  const target = Date.parse(until);
  // Starts at the server's clock, so the first render matches the HTML.
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the browser's clock is only known after hydration.
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);
  const left = parts(target, now);
  if (left.over) return null;
  return (
    <div className="hk-countdown" role="timer" aria-label={`${left.days} days, ${left.hours} hours and ${left.minutes} minutes until ${label.toLowerCase()}`}>
      <span className="hk-countdown-label">{label}</span>
      <span className="hk-countdown-time" aria-hidden="true">
        <b>{left.days}</b><small>d</small><b>{pad(left.hours)}</b><small>h</small><b>{pad(left.minutes)}</b><small>m</small>
      </span>
    </div>
  );
}
