import { useCallback, useEffect, useState } from "react";
import { api, type Session } from "./api";

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<unknown>(null);

  const reload = useCallback(async () => {
    try {
      setSession(await api.session());
      setError(null);
    } catch (err) {
      setError(err);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { session, error, reload };
}
