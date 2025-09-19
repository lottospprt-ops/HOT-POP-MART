// ...existing code removed...
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useOnClickOutside } from '../../hooks/useOnClickOutside';

export interface SearchFilters {
  minPrice: number;
  maxPrice: number;
  categories: string[];
  conditions: string[];
  provinces: string[];
  minRating: number;
  features: string[];
  dateFrom?: Date;
  dateTo?: Date;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

interface AdvancedSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSearch: (filters: SearchFilters) => void;
}

export function AdvancedSearchModal({ isOpen, onClose, onSearch }: AdvancedSearchModalProps) {
  const router = useRouter();
  const modalRef = useRef<HTMLDivElement>(null);
  const [filters, setFilters] = useState<SearchFilters>({
    minPrice: 0,
    maxPrice: 50000,
    categories: [],
    conditions: [],
    provinces: [],
    minRating: 0,
    features: [],
    sortBy: 'recent',
    sortOrder: 'desc',
  });

  // ปิด Modal อัตโนมัติเมื่อมีการเปลี่ยน route
  useEffect(() => {
    const handleRouteChange = () => {
      onClose();
    };
    router.events.on('routeChangeStart', handleRouteChange);
    return () => {
      router.events.off('routeChangeStart', handleRouteChange);
    };
  }, [router, onClose]);

  useOnClickOutside(modalRef, () => {
    if (isOpen) onClose();
  });

  const handleSearch = () => {
    onClose();
    onSearch(filters);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div ref={modalRef} className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4"/>
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800">ค้นหาขั้นสูง</h2>
              <p className="text-sm text-gray-500">ค้นหาสินค้าด้วยเกณฑ์ที่ละเอียด</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>
        {/* ...existing code for modal content, filters, etc... */}
        <div className="border-t border-gray-200 p-4">
          <div className="flex items-center justify-end">
            <button
              onClick={handleSearch}
              className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              ค้นหา
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
