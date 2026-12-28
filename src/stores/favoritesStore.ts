
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type FavoritesState = {
  favoriteIds: number[];
  toggleFavorite: (sessionId: number) => void;
  isFavorite: (sessionId: number) => boolean;
};

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      favoriteIds: [],

      toggleFavorite: (sessionId: number) => {
        set((state) => ({
          favoriteIds: state.favoriteIds.includes(sessionId)
            ? state.favoriteIds.filter((id) => id !== sessionId)
            : [...state.favoriteIds, sessionId],
        }));
      },

      isFavorite: (sessionId: number) =>
        get().favoriteIds.includes(sessionId),
    }),
    {
      name: 'tutorhub-favorites',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
