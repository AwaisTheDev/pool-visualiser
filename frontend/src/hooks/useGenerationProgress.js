import { useEffect, useState } from 'react';
import { GENERATION_LOADING_MESSAGES } from '../constants.js';

export function useGenerationProgress(active) {
  const [progress, setProgress] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!active) {
      setProgress(0);
      setElapsedSec(0);
      return;
    }

    const startedAt = Date.now();
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setElapsedSec(elapsed);
      const estimated = Math.min(95, Math.round((1 - Math.exp(-elapsed / 12)) * 100));
      setProgress((prev) => Math.max(prev, estimated));
    }, 500);

    return () => clearInterval(interval);
  }, [active]);

  const messageIndex = Math.min(
    GENERATION_LOADING_MESSAGES.length - 1,
    Math.floor(elapsedSec / 6)
  );

  return {
    progress,
    elapsedSec,
    message: GENERATION_LOADING_MESSAGES[messageIndex],
    setProgress,
  };
}
