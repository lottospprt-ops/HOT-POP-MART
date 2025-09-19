import React, { createContext, useContext, useState, useCallback } from 'react';
import { SearchFilters } from '../components/ui/AdvancedSearchModal';

interface SearchContextType {
  showAdvancedSearchModal: boolean;
  advancedFilters: SearchFilters | null;
  openAdvancedSearch: () => void;
  closeAdvancedSearch: () => void;
  setAdvancedFilters: (filters: SearchFilters | null) => void;
}

const SearchContext = createContext<SearchContextType | undefined>(undefined);

export function SearchProvider({ children }: { children: React.ReactNode }) {
  const [showAdvancedSearchModal, setShowAdvancedSearchModal] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<SearchFilters | null>(null);

  const openAdvancedSearch = useCallback(() => {
    setShowAdvancedSearchModal(true);
  }, []);

  const closeAdvancedSearch = useCallback(() => {
    setShowAdvancedSearchModal(false);
  }, []);

  return (
    <SearchContext.Provider
      value={{
        showAdvancedSearchModal,
        advancedFilters,
        openAdvancedSearch,
        closeAdvancedSearch,
        setAdvancedFilters,
      }}
    >
      {children}
    </SearchContext.Provider>
  );
}

export function useSearch() {
  const context = useContext(SearchContext);
  if (context === undefined) {
    throw new Error('useSearch must be used within a SearchProvider');
  }
  return context;
}
