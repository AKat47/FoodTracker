import { useState, useCallback } from "react";

/** Lightweight self-clearing toast state */
export function useToast(duration = 2500) {
  const [message, setMessage] = useState(null);

  const show = useCallback((msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), duration);
  }, [duration]);

  return { message, show };
}
