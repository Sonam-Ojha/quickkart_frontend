import { useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

/** useState for a filter, kept in the URL: links can open a page already filtered and refresh keeps it. */
export function useUrlState(key: string, fallback = ''): [string, (value: string) => void] {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const set = useCallback((value: string) => {
    // Read the live URL, so two setters called together don't undo each other.
    const next = new URLSearchParams(window.location.search);
    if (value && value !== fallback) next.set(key, value); else next.delete(key);
    navigate({ search: next.toString() }, { replace: true });
  }, [key, fallback, navigate]);
  return [params.get(key) ?? fallback, set];
}
