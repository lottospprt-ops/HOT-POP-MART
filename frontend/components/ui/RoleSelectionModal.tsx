import { useState } from 'react';
import { UserRole } from '../../lib/roles';

interface RoleSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRole: (role: UserRole) => void;
}

export default function RoleSelectionModal({ isOpen, onClose, onSelectRole }: RoleSelectionModalProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (selectedRole) {
      onSelectRole(selectedRole);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">เลือกประเภทบัญชี</h2>
          <p className="text-gray-600">คุณต้องการใช้งานในฐานะอะไร?</p>
        </div>

        <div className="space-y-4 mb-6">
          {/* Buyer Option */}
          <div 
            onClick={() => setSelectedRole('buyer')}
            className={`border-2 rounded-xl p-4 cursor-pointer transition-all ${
              selectedRole === 'buyer' 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-gray-200 hover:border-blue-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M8 11v6h8v-6M8 11H6a2 2 0 00-2 2v6a2 2 0 002 2h12a2 2 0 002-2v-6a2 2 0 00-2-2h-2"/>
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-800">🛒 ผู้ซื้อ (Buyer)</h3>
                <p className="text-sm text-gray-600">ซื้อสินค้าจากผู้ขายต่างๆ</p>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 ${
                selectedRole === 'buyer' 
                  ? 'border-blue-500 bg-blue-500' 
                  : 'border-gray-300'
              }`}>
                {selectedRole === 'buyer' && (
                  <svg className="w-3 h-3 text-white m-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                  </svg>
                )}
              </div>
            </div>
            <div className="mt-3 text-xs text-gray-500 ml-15">
              • ซื้อสินค้าได้ไม่จำกัด<br/>
              • แชทกับผู้ขายได้<br/>
              • ไม่สามารถขายสินค้าได้
            </div>
          </div>

          {/* Seller Option */}
          <div 
            onClick={() => setSelectedRole('seller')}
            className={`border-2 rounded-xl p-4 cursor-pointer transition-all ${
              selectedRole === 'seller' 
                ? 'border-green-500 bg-green-50' 
                : 'border-gray-200 hover:border-green-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-800">🏪 ผู้ขาย (Seller)</h3>
                <p className="text-sm text-gray-600">ขายสินค้าให้กับผู้ซื้อ</p>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 ${
                selectedRole === 'seller' 
                  ? 'border-green-500 bg-green-500' 
                  : 'border-gray-300'
              }`}>
                {selectedRole === 'seller' && (
                  <svg className="w-3 h-3 text-white m-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                  </svg>
                )}
              </div>
            </div>
            <div className="mt-3 text-xs text-gray-500 ml-15">
              • ขายสินค้าได้ 10 รายการ<br/>
              • แชทกับผู้ซื้อได้<br/>
              • ต้องยืนยันตัวตนก่อนขาย<br/>
              • ไม่สามารถซื้อสินค้าได้
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedRole}
            className={`flex-1 px-4 py-3 rounded-lg transition-colors ${
              selectedRole
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            ยืนยัน
          </button>
        </div>

        <div className="mt-4 text-center">
          <p className="text-xs text-gray-500">
            หมายเหตุ: คุณสามารถเปลี่ยนประเภทบัญชีได้ในภายหลัง
          </p>
        </div>
      </div>
    </div>
  );
}