import { useState } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from '../../lib/translations';
import { registerUser } from '../../lib/auth';
import { UserRole } from '../../lib/roles';
import RoleSelectionModal from '../ui/RoleSelectionModal';
import Swal from 'sweetalert2';
import { signInWithPopup, GoogleAuthProvider, FacebookAuthProvider } from 'firebase/auth';
import { auth } from '../../lib/firebase';

interface RegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToLogin: () => void;
}

export function RegisterModal({ isOpen, onClose, onSwitchToLogin }: RegisterModalProps) {
  const router = useRouter();
  const { t } = useTranslation(router.locale);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('รหัสผ่านไม่ตรงกัน');
      return;
    }

    // Show role selection modal
    setShowRoleModal(true);
  };

  const handleRoleSelection = async (role: UserRole) => {
    setSelectedRole(role);
    setLoading(true);

    try {
      await registerUser(formData.email, formData.password, formData.firstName, formData.lastName, formData.phone, formData.username, role);
      await Swal.fire({
        icon: 'success',
        title: 'สมัครสมาชิกสำเร็จ!',
        text: `ยินดีต้อนรับเข้าสู่ HOT POP MART ในฐานะ${role === 'buyer' ? 'ผู้ซื้อ' : 'ผู้ขาย'}`,
        confirmButtonColor: '#dc2626'
      });
      onClose();
      setFormData({
        firstName: '',
        lastName: '',
        username: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: ''
      });
      setSelectedRole(null);
    } catch (error: any) {
      let errorMessage = 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง';
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'อีเมลนี้ถูกใช้งานแล้ว กรุณาใช้อีเมลอื่น';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'รูปแบบอีเมลไม่ถูกต้อง';
      }
      
      await Swal.fire({
        icon: 'error',
        title: 'ไม่สามารถสมัครสมาชิกได้',
        text: errorMessage,
        confirmButtonColor: '#dc2626'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    setLoading(true);
    try {
      const authProvider = provider === 'google' ? new GoogleAuthProvider() : new FacebookAuthProvider();
      await signInWithPopup(auth, authProvider);
      await Swal.fire({
        icon: 'success',
        title: 'สมัครสมาชิกสำเร็จ!',
        text: 'ยินดีต้อนรับเข้าสู่ C2C Marketplace',
        timer: 1500,
        showConfirmButton: false
      });
      onClose();
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'สมัครสมาชิกไม่สำเร็จ',
        text: 'ไม่สามารถสมัครสมาชิกด้วย ' + (provider === 'google' ? 'Google' : 'Facebook') + ' ได้',
        confirmButtonColor: '#dc2626'
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl relative overflow-hidden">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
        
        <div className="flex">
          {/* Left Side - Register Form */}
          <div className="w-1/2 p-8">
            <div className="mb-6">
              <div className="flex items-center mb-4">
                <svg className="w-6 h-6 text-gray-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/>
                </svg>
                <span className="text-gray-700 font-medium">สมัครสมาชิกเพื่อดำเนินการต่อ</span>
              </div>
            </div>

            <div className="mb-6">
              <div className="flex items-center mb-4">
                <svg className="w-5 h-5 text-red-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd"/>
                </svg>
                <span className="text-red-600 font-medium">สมัครสมาชิกง่าย</span>
              </div>
            </div>
            
            {error && (
              <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                {error}
              </div>
            )}
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                  <input 
                    type="text" 
                    name="firstName"
                    placeholder="ชื่อ"
                    value={formData.firstName}
                    onChange={handleChange}
                    autoComplete="given-name"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none" 
                    required 
                  />
                </div>
                <div className="relative">
                  <input 
                    type="text" 
                    name="lastName"
                    placeholder="นามสกุล"
                    value={formData.lastName}
                    onChange={handleChange}
                    autoComplete="family-name"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none" 
                    required 
                  />
                </div>
              </div>
              
              <div className="relative">
                <input 
                  type="text" 
                  name="username"
                  placeholder="ชื่อผู้ใช้ (Username)"
                  value={formData.username}
                  onChange={handleChange}
                  autoComplete="username"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none" 
                  required 
                />
              </div>
              
              <div className="relative">
                <input 
                  type="email" 
                  name="email"
                  placeholder="อีเมล"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none" 
                  required 
                />
              </div>
              
              <div className="relative">
                <input 
                  type="tel" 
                  name="phone"
                  placeholder="เบอร์โทรศัพท์ (08x-xxx-xxxx)"
                  value={formData.phone}
                  onChange={handleChange}
                  autoComplete="tel"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none" 
                  required 
                />
              </div>
              
              <div className="relative">
                <input 
                  type="password" 
                  name="password"
                  placeholder="รหัสผ่าน"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none" 
                  required 
                />
              </div>
              
              <div className="relative">
                <input 
                  type="password" 
                  name="confirmPassword"
                  placeholder="ยืนยันรหัสผ่าน"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none" 
                  required 
                />
              </div>
              
              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {loading ? 'กำลังสมัครสมาชิก...' : 'ดำเนินการต่อ'}
              </button>
            </form>
            
            <div className="my-6 flex items-center">
              <div className="flex-1 border-t border-gray-300"></div>
              <span className="px-4 text-gray-500 text-sm">หรือสมัครสมาชิกง่ายด้วย</span>
              <div className="flex-1 border-t border-gray-300"></div>
            </div>
            
            <div className="space-y-3">
              <button 
                type="button"
                onClick={() => handleSocialLogin('facebook')}
                disabled={loading}
                className="w-full flex items-center justify-center px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                <svg className="w-5 h-5 text-blue-600 mr-3" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
                Facebook
              </button>
              
              <button 
                type="button"
                onClick={() => handleSocialLogin('google')}
                disabled={loading}
                className="w-full flex items-center justify-center px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Google
              </button>
            </div>
            
            <div className="mt-6 text-center">
              <span className="text-gray-600">มีบัญชีอยู่แล้ว? </span>
              <button 
                onClick={onSwitchToLogin}
                className="text-red-600 hover:underline font-medium"
              >
                เข้าสู่ระบบ
              </button>
            </div>
          </div>
          
          {/* Right Side - Advertisement */}
          <div className="w-1/2 bg-gradient-to-br from-orange-400 to-red-500 p-8 flex flex-col justify-center items-center text-white relative overflow-hidden">
            <div className="text-center z-10">
              <div className="mb-4">
                <div className="text-sm font-medium mb-2">C2C</div>
                <div className="text-2xl font-bold mb-1">MARKETPLACE</div>
              </div>
              
              <div className="text-4xl font-bold mb-4">
                ซื้อ-ขาย-แลกเปลี่ยน
              </div>
              
              <div className="bg-red-500 text-white px-6 py-2 rounded-full text-lg font-medium mb-8">
                ทุกอย่างในที่เดียว
              </div>
              
              <div className="relative">
                <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4">
                  <div className="text-sm">🎮 ของเล่นและเกม</div>
                  <div className="text-sm mb-2">📱 อิเล็กทรอนิกส์</div>
                  <div className="text-sm mb-2">👕 เสื้อผ้าแฟชั่น</div>
                  <div className="text-sm mb-2">🏠 ของใช้ในบ้าน</div> 
                </div>
              </div>
              
              <div className="mt-6 text-lg font-bold">
                C2C MARKETPLACE
              </div>
            </div>
            
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-10 left-10 w-20 h-20 bg-white rounded-lg transform rotate-12"></div>
              <div className="absolute top-32 right-16 w-16 h-16 bg-white rounded-lg transform -rotate-6"></div>
              <div className="absolute bottom-20 left-20 w-24 h-24 bg-white rounded-lg transform rotate-45"></div>
              <div className="absolute bottom-32 right-8 w-12 h-12 bg-white rounded-lg transform -rotate-12"></div>
            </div>
          </div>
        </div>
      </div>

      <RoleSelectionModal
        isOpen={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        onSelectRole={handleRoleSelection}
      />
    </div>
  );
}