import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type RecentlyViewedState = {
  recentlyViewedIds: number[];
  addRecentlyViewed: (sessionId: number) => void;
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
    }),
    {
      name: 'tutorhub-recently-viewed',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
