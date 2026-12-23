import { useEffect, useState } from "react";

/**
 * Pending state for a button that sends the browser to another site. Browsers
 * can restore the old page as it was on "Back", so it is reset when that happens.
 */
export function useLeaving() {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    function reset(event: PageTransitionEvent) {
      if (event.persisted) setLeaving(false);
    }
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  return [leaving, setLeaving] as const;
}
