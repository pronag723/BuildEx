"use client";


import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "../auth/AuthContext";
import { addFavorite, listFavorites, removeFavorite } from "./api";

const FavoritesContext = createContext({
  favoriteIds: new Set(),
  favoriteCount: 0,
  ready: false,
  canFavorite: false,
  isFavorite: () => false,
  toggleFavorite: async () => ({ ok: false, reason: "unconfigured" }),
});

export function FavoritesProvider({ children }) {
  const { status, user } = useAuth();
  const meId = user?.id || null;

  const [favoriteIds, setFavoriteIds] = useState(() => new Set());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (status !== "authenticated" || !meId) {
      setFavoriteIds(new Set());
      setReady(status !== "loading");
      return undefined;
    }

    setReady(false);
    listFavorites().then(({ favoriteKeys, builderIds }) => {
      if (cancelled) return;
      setFavoriteIds(
        new Set(
          favoriteKeys?.length
            ? favoriteKeys
            : (builderIds || []).map((id) => `builder:${id}`)
        )
      );
      setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [status, meId]);

  const isFavorite = useCallback(
    (targetId, providerType = "builder") =>
      Boolean(targetId) && favoriteIds.has(`${providerType}:${targetId}`),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    async (targetId, providerType = "builder") => {
      if (!targetId) return { ok: false, reason: "invalid" };
      if (status !== "authenticated" || !meId) {
        return { ok: false, reason: "unauthenticated" };
      }

      const key = `${providerType}:${targetId}`;
      const wasFavorite = favoriteIds.has(key);

      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (wasFavorite) next.delete(key);
        else next.add(key);
        return next;
      });

      const { error } = wasFavorite
        ? await removeFavorite(meId, targetId, providerType)
        : await addFavorite(meId, targetId, providerType);

      if (error) {
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          if (wasFavorite) next.add(key);
          else next.delete(key);
          return next;
        });
        return { ok: false, reason: "error", error };
      }

      return { ok: true, favorited: !wasFavorite };
    },
    [status, meId, favoriteIds]
  );

  const value = useMemo(
    () => ({
      favoriteIds,
      favoriteCount: favoriteIds.size,
      ready,
      canFavorite: status === "authenticated" && Boolean(meId),
      isFavorite,
      toggleFavorite,
    }),
    [favoriteIds, ready, status, meId, isFavorite, toggleFavorite]
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  return useContext(FavoritesContext);
}
