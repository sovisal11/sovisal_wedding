import { useEffect, useState } from 'react';

interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

export function useWeddingCountdown(targetIso: string): CountdownParts {
  const [parts, setParts] = useState<CountdownParts>({
    days: '00',
    hours: '00',
    minutes: '00',
    seconds: '00',
  });

  useEffect(() => {
    const targetMs = Date.parse(targetIso);
    if (Number.isNaN(targetMs)) return;

    const update = () => {
      const distance = targetMs - Date.now();
      if (distance <= 0) {
        setParts({ days: '00', hours: '00', minutes: '00', seconds: '00' });
        return;
      }
      const days = Math.floor(distance / 86_400_000);
      const hours = Math.floor((distance % 86_400_000) / 3_600_000);
      const minutes = Math.floor((distance % 3_600_000) / 60_000);
      const seconds = Math.floor((distance % 60_000) / 1000);
      setParts({
        days: String(days).padStart(2, '0'),
        hours: String(hours).padStart(2, '0'),
        minutes: String(minutes).padStart(2, '0'),
        seconds: String(seconds).padStart(2, '0'),
      });
    };

    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [targetIso]);

  return parts;
}
