import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type RecentlyViewedState = {
  recentlyViewedIds: number[];
  addRecentlyViewed: (sessionId: number) => void;
  removeRecentlyViewed: (sessionId: number) => void;
  clearRecentlyViewed: () => void;
};

export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set) => ({
      recentlyViewedIds: [],

      addRecentlyViewed: (sessionId: number) => {
        set((state) => ({
          recentlyViewedIds: [
            sessionId,
            ...state.recentlyViewedIds.filter((id) => id !== sessionId),
          ].slice(0, 5),
        }));
      },

      removeRecentlyViewed: (sessionId: number) => {
        set((state) => ({
          recentlyViewedIds: state.recentlyViewedIds.filter(
            (id) => id !== sessionId,
          ),
        }));
      },

      clearRecentlyViewed: () => {
        set({ recentlyViewedIds: [] });
      },
    }),
    {
      name: 'tutorhub-recently-viewed',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
