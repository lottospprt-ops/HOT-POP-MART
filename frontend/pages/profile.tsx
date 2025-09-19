import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getUserProfile, UserProfile } from '../lib/auth';
import { useRouter } from 'next/router';
import { doc, updateDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import Swal from 'sweetalert2';

export default function Profile() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showKYCModal, setShowKYCModal] = useState(false);
  const [kycData, setKycData] = useState({
    profileImage: null as File | null,
    idType: 'national_id',
    idNumber: ''
  });
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [userProducts, setUserProducts] = useState({ active: 0, sold: 0, total: 0, totalViews: 0 });

  const handleEditProfile = () => {
    if (profile?.kyc.status === 'pending') {
      setShowKYCModal(true);
    } else {
      setActiveTab('settings');
    }
  };

  const handleKYCSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      // Update KYC status to verified immediately
      const updatedProfile = {
        ...profile!,
        kyc: {
          ...profile!.kyc,
          status: 'verified' as const,
          verifiedAt: new Date()
        },
        updatedAt: new Date()
      };
      
      await updateDoc(doc(db, 'users', user!.uid), updatedProfile);
      setProfile(updatedProfile);
      
      await Swal.fire({
        icon: 'success',
        title: 'ยืนยันตัวตนสำเร็จ!',
        text: 'บัญชีของคุณได้รับการยืนยันแล้ว สามารถใช้งานได้เต็มรูปแบบ',
        confirmButtonColor: '#dc2626'
      });
      setShowKYCModal(false);
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถยืนยันตัวตนได้ กรุณาลองใหม่อีกครั้ง',
        confirmButtonColor: '#dc2626'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const formData = new FormData(e.target as HTMLFormElement);
      const firstName = formData.get('firstName') as string;
      const lastName = formData.get('lastName') as string;
      const username = formData.get('username') as string;
      const phone = formData.get('phone') as string;
      const bio = formData.get('bio') as string;
      
      const updatedProfile = {
        ...profile,
        profile: {
          ...profile!.profile,
          name: `${firstName} ${lastName}`,
          username: username,
          phone: phone,
          bio: bio,
          avatar: previewImage || profile!.profile.avatar
        },
        updatedAt: new Date()
      };
      
      await updateDoc(doc(db, 'users', user!.uid), updatedProfile);
      setProfile(updatedProfile);
      setPreviewImage(null);
      
      await Swal.fire({
        icon: 'success',
        title: 'บันทึกสำเร็จ!',
        text: 'ข้อมูลโปรไฟล์ของคุณได้รับการอัปเดตแล้ว',
        timer: 2000,
        showConfirmButton: false
      });
      
    } catch (error) {
      console.error('Error updating profile:', error);
      await Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง',
        confirmButtonColor: '#dc2626'
      });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (authLoading) return; // รอให้ auth loading เสร็จก่อน
    
    if (!user) {
      router.push('/');
      return;
    }

    const loadProfile = async () => {
      try {
        const userProfile = await getUserProfile(user.uid);
        setProfile(userProfile);
      } catch (error) {
        console.error('Error loading profile:', error);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
    
    // Load user products count
    if (user) {
      const q = query(
        collection(db, 'products'),
        where('seller.uid', '==', user.uid)
      );
      
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        let active = 0, sold = 0, total = 0, totalViews = 0;
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          total++;
          if (data.status === 'active') active++;
          if (data.status === 'sold') sold++;
          totalViews += data.analytics?.views || 0;
        });
        setUserProducts({ active, sold, total, totalViews });
      });
      
      return () => unsubscribe();
    }
  }, [user, authLoading, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  if (!profile) return null;

  const tabs = [
    { id: 'overview', name: 'ภาพรวม', icon: '👤' },
    { id: 'products', name: 'สินค้าของฉัน', icon: '📦' },
    { id: 'orders', name: 'ดิล', icon: '🤝' },
    { id: 'reviews', name: 'รีวิว', icon: '⭐' },
    { id: 'settings', name: 'ตั้งค่า', icon: '⚙️' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <button 
              onClick={() => router.push('/')}
              className="flex items-center text-gray-600 hover:text-red-600 transition-colors"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/>
              </svg>
              กลับหน้าหลัก
            </button>
            <h1 className="text-xl font-semibold text-gray-900">โปรไฟล์ของฉัน</h1>
            <div className="w-20"></div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Profile Card */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
              <div className="bg-gradient-to-r from-red-500 to-red-600 h-24"></div>
              <div className="px-6 pb-6">
                <div className="flex flex-col items-center -mt-12">
                  <div className="w-24 h-24 bg-white rounded-full border-4 border-white shadow-lg flex items-center justify-center">
                    {previewImage ? (
                      <img src={previewImage} alt="Avatar" className="w-20 h-20 rounded-full object-cover" />
                    ) : profile.profile.avatar ? (
                      <img src={profile.profile.avatar} alt="Avatar" className="w-20 h-20 rounded-full object-cover" />
                    ) : (
                      <div className="w-20 h-20 bg-gradient-to-br from-red-400 to-red-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                        {profile.profile.name.charAt(0).replace(/[^a-zA-Zก-๙]/g, 'B')}
                      </div>
                    )}
                  </div>
                  
                  <h2 className="mt-4 text-xl font-bold text-gray-900">{profile.profile.name}</h2>
                  <p className="text-gray-500">@{profile.profile.username || 'username'}</p>
                  
                  <div className="mt-4 flex items-center space-x-4">
                    <div className="flex items-center">
                      <span className="text-yellow-400">⭐</span>
                      <span className="ml-1 text-sm font-medium">{profile.stats.rating.average.toFixed(1)}</span>
                      <span className="ml-1 text-xs text-gray-500">({profile.stats.rating.count})</span>
                    </div>
                    <div className="text-sm text-gray-500">
                      {profile.role === 'seller' ? '🏪 ผู้ขาย' : '🛒 ผู้ซื้อ'}
                    </div>
                  </div>

                  <div className="mt-6 w-full space-y-3">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="text-xs text-gray-500 mb-1">สถานะบัญชี</div>
                      <div className="flex items-center">
                        <div className={`w-2 h-2 rounded-full mr-2 ${profile.kyc.status === 'verified' ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
                        <span className="text-sm font-medium">
                          {profile.kyc.status === 'verified' ? 'ยืนยันแล้ว' : 'รอการยืนยัน'}
                        </span>
                      </div>
                    </div>
                    
                    <button 
                      onClick={handleEditProfile}
                      className="w-full bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                    >
                      {profile.kyc.status === 'pending' ? 'KYC ยืนยันตัวตน' : 'แก้ไขโปรไฟล์'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Tabs */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="border-b border-gray-200">
                <nav className="flex space-x-8 px-6">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                        activeTab === tab.id
                          ? 'border-red-500 text-red-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <span className="mr-2">{tab.icon}</span>
                      {tab.name}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="p-6">
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
                        <div className="flex items-center">
                          <div className="p-3 bg-blue-500 rounded-lg">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/>
                            </svg>
                          </div>
                          <div className="ml-4">
                            <p className="text-sm font-medium text-blue-600">ยอดขายทั้งหมด</p>
                            <p className="text-2xl font-bold text-blue-900">{profile.stats.sales.total}</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
                        <div className="flex items-center">
                          <div className="p-3 bg-green-500 rounded-lg">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                            </svg>
                          </div>
                          <div className="ml-4">
                            <p className="text-sm font-medium text-green-600">ขายสำเร็จ</p>
                            <p className="text-2xl font-bold text-green-900">{profile.stats.sales.completed}</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
                        <div className="flex items-center">
                          <div className="p-3 bg-purple-500 rounded-lg">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                            </svg>
                          </div>
                          <div className="ml-4">
                            <p className="text-sm font-medium text-purple-600">เวลาตอบกลับ</p>
                            <p className="text-2xl font-bold text-purple-900">{profile.stats.responseTime || 'N/A'}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Recent Activity */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">กิจกรรมล่าสุด</h3>
                      <div className="space-y-4">
                        <div className="flex items-center p-4 bg-white rounded-lg border border-gray-200">
                          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                            <span className="text-green-600">✓</span>
                          </div>
                          <div className="ml-4">
                            <p className="text-sm font-medium text-gray-900">ขายสินค้าสำเร็จ</p>
                            <p className="text-xs text-gray-500">2 ชั่วโมงที่แล้ว</p>
                          </div>
                        </div>
                        <div className="flex items-center p-4 bg-white rounded-lg border border-gray-200">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-blue-600">📦</span>
                          </div>
                          <div className="ml-4">
                            <p className="text-sm font-medium text-gray-900">เพิ่มสินค้าใหม่</p>
                            <p className="text-xs text-gray-500">1 วันที่แล้ว</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'products' && (
                  <div className="space-y-6">
                    {/* Product Stats */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
                        <div className="text-2xl font-bold text-green-600">{userProducts.active}</div>
                        <div className="text-sm text-gray-600">กำลังขาย</div>
                      </div>
                      <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
                        <div className="text-2xl font-bold text-gray-600">{userProducts.sold}</div>
                        <div className="text-sm text-gray-600">ขายแล้ว</div>
                      </div>
                      <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
                        <div className="text-2xl font-bold text-blue-600">{userProducts.totalViews}</div>
                        <div className="text-sm text-gray-600">ยอดดู</div>
                      </div>
                      <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
                        <div className="text-2xl font-bold text-red-600">{profile.stats.rating.count}</div>
                        <div className="text-sm text-gray-600">ลูกค้า</div>
                      </div>
                    </div>

                    {/* Sales Chart */}
                    <div className="bg-white border border-gray-200 rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4">สถิติการขาย (7 วันล่าสุด)</h4>
                      <div className="h-64 flex items-end justify-between space-x-2">
                        {[2, 1, 3, 0, 1, 2, 4].map((value, index) => (
                          <div key={index} className="flex-1 flex flex-col items-center">
                            <div 
                              className="w-full bg-gradient-to-t from-red-500 to-red-400 rounded-t-lg transition-all hover:from-red-600 hover:to-red-500"
                              style={{ height: `${(value / 4) * 100}%`, minHeight: value > 0 ? '8px' : '2px' }}
                            ></div>
                            <div className="text-xs text-gray-500 mt-2">
                              {['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'][index]}
                            </div>
                            <div className="text-xs font-medium text-gray-700">{value}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Category Performance */}
                    <div className="bg-white border border-gray-200 rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4">สินค้ายอดนิยมตามหมวดหมู่</h4>
                      <div className="space-y-3">
                        {[
                          { name: 'MOLLY', count: 8, color: 'bg-pink-500' },
                          { name: 'LABUBU', count: 5, color: 'bg-orange-500' },
                          { name: 'SKULLPANDA', count: 3, color: 'bg-purple-500' },
                          { name: 'อื่นๆ', count: 2, color: 'bg-gray-500' }
                        ].map((category, index) => (
                          <div key={index} className="flex items-center">
                            <div className="w-20 text-sm text-gray-600">{category.name}</div>
                            <div className="flex-1 bg-gray-200 rounded-full h-2 mx-3">
                              <div 
                                className={`h-2 rounded-full ${category.color}`}
                                style={{ width: `${(category.count / 8) * 100}%` }}
                              ></div>
                            </div>
                            <div className="w-8 text-sm font-medium text-gray-700">{category.count}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="text-center">
                      <button 
                        onClick={() => router.push('/my-products')}
                        className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg font-medium transition-colors mr-4"
                      >
                        จัดการสินค้า
                      </button>
                      <button 
                        onClick={() => router.push('/create-listing')}
                        className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
                      >
                        เพิ่มสินค้าใหม่
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'orders' && (
                  <div className="text-center py-12">
                    <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-4xl">🤝</span>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">ยังไม่มีดิล</h3>
                    <p className="text-gray-500">ดิลการซื้อขายของคุณจะแสดงที่นี่</p>
                  </div>
                )}

                {activeTab === 'reviews' && (
                  <div className="text-center py-12">
                    <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-4xl">⭐</span>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">ยังไม่มีรีวิว</h3>
                    <p className="text-gray-500">รีวิวจากลูกค้าจะแสดงที่นี่</p>
                  </div>
                )}

                {activeTab === 'settings' && (
                  <div className="space-y-6">
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h4 className="font-semibold text-gray-900 mb-6">แก้ไขข้อมูลส่วนตัว</h4>
                      <form onSubmit={handleSaveProfile} className="space-y-4">
                        {/* Profile Image Upload */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">รูปโปรไฟล์</label>
                          <div className="flex items-center space-x-4">
                            <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
                              {previewImage ? (
                                <img src={previewImage} alt="Profile" className="w-full h-full object-cover" />
                              ) : profile.profile.avatar ? (
                                <img src={profile.profile.avatar} alt="Profile" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center text-white text-xl font-bold">
                                  {profile.profile.name.charAt(0).replace(/[^a-zA-Zก-๙]/g, 'B')}
                                </div>
                              )}
                            </div>
                            <div>
                              <label className="bg-white border border-gray-300 rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer">
                                เลือกรูป
                                <input 
                                  type="file" 
                                  className="hidden" 
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0] || null;
                                    if (file) {
                                      const reader = new FileReader();
                                      reader.onload = (e) => setPreviewImage(e.target?.result as string);
                                      reader.readAsDataURL(file);
                                    }
                                  }}
                                />
                              </label>
                              <p className="text-xs text-gray-500 mt-1">PNG, JPG (MAX. 5MB)</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">ชื่อ</label>
                            <input 
                              type="text" 
                              name="firstName"
                              defaultValue={profile.profile.name.split(' ')[0]}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">นามสกุล</label>
                            <input 
                              type="text" 
                              name="lastName"
                              defaultValue={profile.profile.name.split(' ')[1] || ''}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none"
                              required
                            />
                          </div>
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">ชื่อผู้ใช้</label>
                          <input 
                            type="text" 
                            name="username"
                            defaultValue={profile.profile.username || ''}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">อีเมล</label>
                          <input 
                            type="email" 
                            defaultValue={profile.profile.email}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed" 
                            disabled
                          />
                          <p className="text-xs text-gray-500 mt-1">ไม่สามารถเปลี่ยนอีเมลได้</p>
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">เบอร์โทรศัพท์</label>
                          <input 
                            type="tel" 
                            name="phone"
                            defaultValue={profile.profile.phone || ''}
                            placeholder="08x-xxx-xxxx"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">เกี่ยวกับฉัน</label>
                          <textarea 
                            rows={3}
                            name="bio"
                            defaultValue={profile.profile.bio || ''}
                            placeholder="เขียนเกี่ยวกับตัวคุณ..."
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none resize-none"
                          />
                        </div>
                        
                        <div className="flex space-x-4 pt-4">
                          <button 
                            type="submit"
                            disabled={saving}
                            className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                          >
                            {saving ? 'กำลังบันทึก...' : 'บันทึกการเปลี่ยนแปลง'}
                          </button>
                          <button 
                            type="button"
                            className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-6 py-2 rounded-lg font-medium transition-colors"
                          >
                            ยกเลิก
                          </button>
                        </div>
                      </form>
                    </div>
                    
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h4 className="font-semibold text-gray-900 mb-4">การตั้งค่า</h4>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-sm font-medium text-gray-900">การแจ้งเตือน</span>
                            <p className="text-xs text-gray-500">รับการแจ้งเตือนเมื่อมีข้อความใหม่</p>
                          </div>
                          <button className="bg-red-600 w-12 h-6 rounded-full relative transition-colors">
                            <div className="w-5 h-5 bg-white rounded-full absolute right-0.5 top-0.5 transition-transform"></div>
                          </button>
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-sm font-medium text-gray-900">โหมดมืด</span>
                            <p className="text-xs text-gray-500">เปลี่ยนธีมเป็นโหมดมืด</p>
                          </div>
                          <button className="bg-gray-300 w-12 h-6 rounded-full relative transition-colors">
                            <div className="w-5 h-5 bg-white rounded-full absolute left-0.5 top-0.5 transition-transform"></div>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KYC Modal */}
      {showKYCModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md relative">
            <button 
              onClick={() => setShowKYCModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
            
            <div className="p-8">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">ยืนยันตัวตน (KYC)</h2>
                <p className="text-gray-600 text-sm">กรุณาอัปโหลดรูปโปรไฟล์และเอกสารยืนยันตัวตน</p>
              </div>
              
              <form onSubmit={handleKYCSubmit} className="space-y-6">
                {/* Profile Image Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">รูปโปรไฟล์</label>
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 relative overflow-hidden">
                      {previewImage ? (
                        <img src={previewImage} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                          <svg className="w-8 h-8 mb-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zM5.5 9.643a.75.75 0 00-.75.75v3.734a3 3 0 004.5 2.598V18a.75.75 0 001.5 0v-1.275a1.267 1.267 0 00-.71-1.118l-3.097-2.017a.75.75 0 00-.443-.143z"/>
                          </svg>
                          <p className="mb-2 text-sm text-gray-500">คลิกเพื่ออัปโหลดรูป</p>
                          <p className="text-xs text-gray-500">PNG, JPG (MAX. 5MB)</p>
                        </div>
                      )}
                      <input 
                        type="file" 
                        className="hidden" 
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setKycData({...kycData, profileImage: file});
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (e) => setPreviewImage(e.target?.result as string);
                            reader.readAsDataURL(file);
                          } else {
                            setPreviewImage(null);
                          }
                        }}
                        required
                      />
                    </label>
                  </div>
                </div>

                {/* ID Type Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">ประเภทเอกสาร</label>
                  <select 
                    value={kycData.idType}
                    onChange={(e) => setKycData({...kycData, idType: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none"
                  >
                    <option value="national_id">บัตรประชาชน</option>
                    <option value="visa">วีซ่า</option>
                    <option value="driving_license">ใบขับขี่</option>
                  </select>
                </div>

                {/* ID Number */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {kycData.idType === 'national_id' ? 'เลขบัตรประชาชน' : 
                     kycData.idType === 'visa' ? 'เลขวีซ่า' : 'เลขใบขับขี่'}
                  </label>
                  <input 
                    type="text" 
                    value={kycData.idNumber}
                    onChange={(e) => setKycData({...kycData, idNumber: e.target.value})}
                    placeholder={kycData.idType === 'national_id' ? '1-2345-67890-12-3' : 'กรอกหมายเลขเอกสาร'}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none"
                    required
                  />
                </div>

                <div className="flex space-x-4 pt-4">
                  <button 
                    type="submit"
                    disabled={saving}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg font-medium transition-colors disabled:opacity-50"
                  >
                    {saving ? 'กำลังส่ง...' : 'ส่งข้อมูล'}
                  </button>
                  <button 
                    type="button"
                    onClick={() => setShowKYCModal(false)}
                    className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2 px-4 rounded-lg font-medium transition-colors"
                  >
                    ยกเลิก
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}