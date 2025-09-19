import { useRouter } from 'next/router';

interface ListingTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ListingTypeModal({ isOpen, onClose }: ListingTypeModalProps) {
  const router = useRouter();

  const handleSelectType = (type: 'sell' | 'buy') => {
    onClose();
    router.push(`/create-listing?type=${type}`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
        
        <div className="p-8">
          <div className="text-center mb-8">
            <div className="text-2xl font-bold bg-gradient-to-r from-red-600 to-red-700 bg-clip-text text-transparent mb-2">
              HOT POP MART
            </div>
            <h2 className="text-xl font-semibold text-gray-800">เลือกประเภทประกาศ</h2>
            <p className="text-gray-600 mt-2">คุณต้องการลงประกาศแบบไหน?</p>
          </div>
          
          <div className="space-y-4">
            <button
              onClick={() => handleSelectType('sell')}
              className="w-full p-6 border-2 border-gray-200 rounded-xl hover:border-red-600 hover:bg-red-50 transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"/>
                  </svg>
                </div>
                <div className="text-left">
                  <div className="text-lg font-semibold text-gray-800 group-hover:text-red-600">ขายสินค้า</div>
                  <div className="text-sm text-gray-600">ลงประกาศขายของสะสมของคุณ</div>
                </div>
              </div>
            </button>

            <button
              onClick={() => handleSelectType('buy')}
              className="w-full p-6 border-2 border-gray-200 rounded-xl hover:border-red-600 hover:bg-red-50 transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                  </svg>
                </div>
                <div className="text-left">
                  <div className="text-lg font-semibold text-gray-800 group-hover:text-red-600">รับซื้อสินค้า</div>
                  <div className="text-sm text-gray-600">ประกาศหาซื้อสินค้าที่ต้องการ</div>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}