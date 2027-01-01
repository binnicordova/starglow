import { themeFor } from '../domain/pass';
import { useStarglow } from '../store/useStarglow';

/** The sky theme to draw right now (Pass themes only while the Pass is owned). */
export function useSkyTheme() {
  const id = useStarglow((s) => s.skyTheme);
  const passOwned = useStarglow((s) => s.passOwned);
  return themeFor(id, passOwned);
}
