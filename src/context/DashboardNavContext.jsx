import { createContext, useContext } from 'react';

const DashboardNavContext = createContext({
  isSidebarOpen: false,
  toggleSidebar: () => {},
  closeSidebar: () => {},
  openCrisisModal: () => {},
  openSettingsModal: () => {},
});

export function DashboardNavProvider({ children, value }) {
  return (
    <DashboardNavContext.Provider value={value}>
      {children}
    </DashboardNavContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDashboardNav() {
  return useContext(DashboardNavContext);
}
