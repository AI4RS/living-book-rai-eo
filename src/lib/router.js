import { useEffect, useState } from "react";
import { CHAPTERS, MAIN_NAV, PAGES } from "../config/navigation";

// Resolve a hash like "#/principles/fairness" into a valid { page, chapter }.
// Unknown pages fall back to Home. For a part, a missing or unknown chapter
// gives chapter: null, which opens the part's landing page.
export function parseHash(hash) {
  const [page, id] = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const known = MAIN_NAV.some((p) => p.id === page);
  if (!known) return { page: PAGES.home.id, chapter: null };

  return { page, chapter: CHAPTERS[page]?.some((c) => c.id === id) ? id : null };
}

export function useHashRoute() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return route;
}
