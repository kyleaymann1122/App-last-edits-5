import React, { createContext, useContext, useState } from 'react';

interface SwipeTabContextType {
  pendingTabIdx: number | null;
  setPendingTabIdx: (idx: number | null) => void;
}

export const SwipeTabContext = createContext<SwipeTabContextType>({
  pendingTabIdx: null,
  setPendingTabIdx: () => {},
});

export function SwipeTabProvider({ children }: { children: React.ReactNode }) {
  const [pendingTabIdx, setPendingTabIdx] = useState<number | null>(null);
  return (
    <SwipeTabContext.Provider value={{ pendingTabIdx, setPendingTabIdx }}>
      {children}
    </SwipeTabContext.Provider>
  );
}

export function useSwipeTab() {
  return useContext(SwipeTabContext);
}
