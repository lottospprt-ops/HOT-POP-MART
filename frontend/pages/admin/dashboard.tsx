import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';

interface DashboardStats {
  totalUsers: number;
  totalProducts: number;
  totalChats: number;
  totalReports: number;
  dailyUsers: number;
  dailyProducts: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalProducts: 0,
    totalChats: 0,
    totalReports: 0,
    dailyUsers: 0,
    dailyProducts: 0
  });

  // Check admin authentication
  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      window.location.href = '/admin/login';
    }
  }, []);

  // Load real-time statistics from Firebase
  useEffect(() => {
    console.log('AdminDashboard: Loading real-time statistics');
    
    // Load total users
    const usersUnsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
      setStats(prev => ({ ...prev, totalUsers: snapshot.size }));
    });

    // Load total products
    const productsUnsubscribe = onSnapshot(collection(db, 'products'), (snapshot) => {
      setStats(prev => ({ ...prev, totalProducts: snapshot.size }));
    });

    // Load total chats
    const chatsUnsubscribe = onSnapshot(collection(db, 'chats'), (snapshot) => {
      setStats(prev => ({ ...prev, totalChats: snapshot.size }));
    });

    // Load daily stats (today's data)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = Timestamp.fromDate(today);

    const dailyUsersQuery = query(
      collection(db, 'users'),
      where('createdAt', '>=', todayTimestamp)
    );
    const dailyUsersUnsubscribe = onSnapshot(dailyUsersQuery, (snapshot) => {
      setStats(prev => ({ ...prev, dailyUsers: snapshot.size }));
    });

    const dailyProductsQuery = query(
      collection(db, 'products'),
      where('createdAt', '>=', todayTimestamp)
    );
    const dailyProductsUnsubscribe = onSnapshot(dailyProductsQuery, (snapshot) => {
      setStats(prev => ({ ...prev, dailyProducts: snapshot.size }));
    });

    // Cleanup subscriptions
    return () => {
      usersUnsubscribe();
      productsUnsubscribe();
      chatsUnsubscribe();
      dailyUsersUnsubscribe();
      dailyProductsUnsubscribe();
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">ผู้ใช้ทั้งหมด</dt>
                  <dd className="text-lg font-medium text-gray-900">{stats.totalUsers.toLocaleString()}</dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 2a2 2 0 00-2 2v11a3 3 0 106 0V4a2 2 0 00-2-2H4z" clipRule="evenodd"/>
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">สินค้าทั้งหมด</dt>
                  <dd className="text-lg font-medium text-gray-900">{stats.totalProducts.toLocaleString()}</dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-yellow-500 rounded-md flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z"/>
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">แชททั้งหมด</dt>
                  <dd className="text-lg font-medium text-gray-900">{stats.totalChats.toLocaleString()}</dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-red-500 rounded-md flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">รายงานทั้งหมด</dt>
                  <dd className="text-lg font-medium text-gray-900">{stats.totalReports.toLocaleString()}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">ผู้ใช้ใหม่วันนี้</h3>
            </div>
            <div className="p-6">
              <div className="text-3xl font-bold text-blue-600">{stats.dailyUsers}</div>
              <p className="text-sm text-gray-500">เพิ่มขึ้น 12% จากเมื่อวาน</p>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">สินค้าใหม่วันนี้</h3>
            </div>
            <div className="p-6">
              <div className="text-3xl font-bold text-green-600">{stats.dailyProducts}</div>
              <p className="text-sm text-gray-500">เพิ่มขึ้น 8% จากเมื่อวาน</p>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-8 bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900">การจัดการด่วน</h3>
            <div className="flex gap-4">
              <a href="/" className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                กลับหน้าหลัก
              </a>
              <button 
                onClick={() => {
                  localStorage.removeItem('adminToken');
                  window.location.href = '/admin/login';
                }}
                className="text-red-600 hover:text-red-800 text-sm font-medium"
              >
                ออกจากระบบ
              </button>
            </div>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors">
                จัดการผู้ใช้
              </button>
              <button className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition-colors">
                จัดการสินค้า
              </button>
              <button className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors">
                จัดการรายงาน
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}