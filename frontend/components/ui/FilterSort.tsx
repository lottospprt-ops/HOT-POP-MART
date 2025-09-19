interface FilterSortProps {
  onSortChange: (sort: string) => void;
  onCategoryChange: (category: string) => void;
  onClearFilters: () => void;
}

export function FilterSort({ onSortChange, onCategoryChange, onClearFilters }: FilterSortProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-4 mb-6 p-4 bg-white rounded-lg shadow-sm">
      <div className="flex-1">
        <label className="block text-sm font-medium text-gray-700 mb-2">เรียงตาม</label>
        <select 
          onChange={(e) => onSortChange(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
        >
          <option value="recent">เพิ่มล่าสุด</option>
          <option value="price-low">ราคาต่ำ - สูง</option>
          <option value="price-high">ราคาสูง - ต่ำ</option>
          <option value="popular">ยอดนิยม</option>
          <option value="rating">คะแนนสูงสุด</option>
        </select>
      </div>
      
      <div className="flex-1">
        <label className="block text-sm font-medium text-gray-700 mb-2">หมวดหมู่</label>
        <select 
          onChange={(e) => onCategoryChange(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
        >
          <option value="all">ทั้งหมด</option>
          <option value="toys">ของเล่น</option>
          <option value="electronics">อิเล็กทรอนิกส์</option>
          <option value="fashion">แฟชั่น</option>
          <option value="books">หนังสือ</option>
          <option value="sports">กีฬา</option>
        </select>
      </div>
      
      <div className="flex items-end gap-2">
        <button 
          onClick={onClearFilters}
          className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
          </svg>
        </button>
        
        <button className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.207A1 1 0 013 6.5V4z"/>
          </svg>
        </button>
      </div>
    </div>
  );
}