import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Header } from '../../components/ui/Header';
import { useTranslation } from '../../lib/translations';

interface Post {
  id: string;
  author: {
    name: string;
    avatar: string;
    verified?: boolean;
  };
  content: string;
  image?: string;
  timestamp: string;
  likes: number;
  comments: number;
  shares: number;
  pins?: number;
  type: 'text' | 'image' | 'promotion';
}

const mockPosts: Post[] = [
  {
    id: '1',
    author: {
      name: 'MOLLY Collector',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=40&h=40&fit=crop&crop=face',
      verified: true
    },
    content: 'กำลังมองหา MOLLY Zodiac Series ใหม่ล่าสุด! อยากได้ตัว Virgo และ Pisces มากๆ ราคาดีไม่แพง ครับ',
    image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=500&h=300&fit=crop',
    timestamp: '2 ชั่วโมงที่แล้ว',
    likes: 524,
    comments: 128,
    shares: 89,
    pins: 156,
    type: 'image'
  },
  {
    id: '2',
    author: {
      name: 'LABUBU_Lover',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=40&h=40&fit=crop&crop=face'
    },
    content: 'กำลังมองหา LABUBU The Monsters Tasty Macarons Series ราคาไม่เกิน 3,500 บาท สภาพดีมาก ครับ',
    timestamp: '4 ชั่วโมงที่แล้ว',
    likes: 489,
    comments: 92,
    shares: 34,
    pins: 134,
    type: 'text'
  },
  {
    id: '3',
    author: {
      name: 'POP MART Thailand',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face',
      verified: true
    },
    content: '🎉 พิเศษ! SKULLPANDA City of Night Series เข้ามาแล้ว! ลิมิเต็ด อิดิชั่น 500 ชิ้นเท่านั้น! ราคา 4,990 บาท สั่งซื้อออนไลน์ได้ที่ popmart.co.th',
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500&h=400&fit=crop',
    timestamp: '6 ชั่วโมงที่แล้ว',
    likes: 756,
    comments: 189,
    shares: 223,
    pins: 189,
    type: 'promotion'
  },
  {
    id: '4',
    author: {
      name: 'Figure Collector TH',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop&crop=face',
      verified: true
    },
    content: '🏆 Thailand Toy Expo 2024 🏆 กิจกรรมแลกเปลี่ยนฟิกเกอร์ใหญ่ที่สุดในปีนี้! มาพบปะกันและแลกเปลี่ยนคอลเลกชั่นหายาก วันที่ 15-17 มี.ค. ที่ Impact Arena',
    image: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=500&h=400&fit=crop',
    timestamp: '1 วันที่แล้ว',
    likes: 634,
    comments: 167,
    shares: 189,
    pins: 145,
    type: 'promotion'
  },
  {
    id: '5',
    author: {
      name: 'Blind Box Hunter',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=40&h=40&fit=crop&crop=face'
    },
    content: 'วันนี้ไปล่า Blind Box ที่ Central World ได้ HIRONO Little Daisy Secret! ดีใจมากๆ เก็บไว้ในคอลเลกชั่นแล้ว ครับ 🌸',
    image: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=500&h=300&fit=crop',
    timestamp: '2 วันที่แล้ว',
    likes: 378,
    comments: 95,
    shares: 56,
    pins: 123,
    type: 'image'
  },
  {
    id: '6',
    author: {
      name: 'Collectible Market',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face'
    },
    content: 'เทรนด์ราคาฟิกเกอร์ในตลาดมือสอง 2024: MOLLY ยังคงราคาแรง ขณะที่ LABUBU และ SKULLPANDA กำลังขึ้นอย่างรวดเร็ว!',
    timestamp: '3 วันที่แล้ว',
    likes: 295,
    comments: 78,
    shares: 45,
    pins: 89,
    type: 'text'
  }
];

export default function NewsPage() {
  // Mock favorites count for now
  useEffect(() => {
    setFavoritesCount(0);
  }, []);
  const router = useRouter();
  const { t } = useTranslation(router.locale);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [favoritesCount, setFavoritesCount] = useState(0);

  return (
    <div className="min-h-screen bg-gray-100">
      <style jsx global>{`
        .scrollbar-hide {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
        }
        .auto-scroll {
          animation: scroll 20s linear infinite;
        }
        .auto-scroll:hover {
          animation-play-state: paused;
        }
        @keyframes scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
      <Header 
        onLoginClick={() => setShowLoginModal(true)} 
        favoritesCount={favoritesCount}
        onAdvancedSearch={() => router.push('/products')}
      />
      
      {/* Header */}
      <div className="bg-white border-b border-gray-200 py-4">
        <div className="max-w-2xl mx-auto px-4">
          <h1 className="text-xl font-semibold text-gray-900">{t('news.title')}</h1>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto px-4 py-6">
      

        {/* Horizontal Scrolling Pin Cards */}
        <div className="mb-6 relative">
          <div className="overflow-hidden">
            <div className="flex gap-4 auto-scroll" style={{ width: 'calc(200% + 1rem)' }}>
            {[
              ...mockPosts.sort((a, b) => b.likes - a.likes).slice(0, 5),
              ...mockPosts.sort((a, b) => (b.pins || 0) - (a.pins || 0)).slice(0, 5)
            ]
              .filter((post, index, arr) => arr.findIndex(p => p.id === post.id) === index)
              .map((post) => (
                <div key={post.id} className="flex-shrink-0 w-80 bg-white rounded-lg shadow-sm border-2 border-transparent hover:border-red-300 p-4 transition-all">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <img 
                          src={post.author.avatar} 
                          alt={post.author.name} 
                          className="w-10 h-10 rounded-full object-cover"
                        />
                        {post.author.verified && (
                          <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-white flex items-center justify-center">
                            <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="font-medium text-gray-900 text-sm">{post.author.name}</div>
                    </div>
                    <div className="w-8 h-8">
                      <img 
                        src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=32&h=32&fit=crop" 
                        alt="pin" 
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2 mb-3">
                    <div className="flex items-center gap-2 text-sm">
                      <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                      </svg>
                      <span className="text-gray-600">{t('news.looking')}</span>
                      <span className="font-medium text-blue-600">{post.content.substring(0, 30)}...</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"/>
                      </svg>
                      <span className="text-gray-600">{t('news.price')}</span>
                      <span className="font-medium text-blue-600">{post.likes.toLocaleString()} - {(post.likes * 1.5).toLocaleString()} บาท</span>
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-700 leading-relaxed mb-3 line-clamp-4">
                    {post.content}
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-1 text-blue-500">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z"/>
                        </svg>
                        <span>{post.likes}</span>
                      </div>
                      <div className="flex items-center gap-1 text-red-500">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z"/>
                        </svg>
                        <span>{post.pins || 0}</span>
                      </div>
                    </div>
                    <a href="#" className="text-blue-500 text-sm hover:underline">
                      {t('news.readmore')}
                    </a>
                  </div>
                </div>
              ))
            }
            </div>
          </div>
        </div>
  {/* Post Input */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
              <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd"/>
              </svg>
            </div>
            <input 
              type="text" 
              placeholder={t('news.placeholder')}
              className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex justify-between items-center mt-4">
            <button className="text-blue-500 text-sm font-medium">{t('news.photo')}</button>
            <button className="bg-gray-500 text-white px-6 py-2 rounded-full text-sm font-medium">
              {t('news.post')}
            </button>
          </div>
        </div>
        {/* All Posts Feed */}
        <div className="space-y-6">
          {mockPosts.map((post) => (
            <div key={post.id} className="bg-white rounded-lg shadow-sm border border-gray-200">
              {/* Post Header */}
              <div className="p-4 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img 
                      src={post.author.avatar} 
                      alt={post.author.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="font-semibold text-gray-900 text-sm">{post.author.name}</span>
                        {post.author.verified && (
                          <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                          </svg>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">{post.timestamp}</span>
                    </div>
                  </div>
                  <button className="text-gray-400 hover:text-gray-600">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z"/>
                    </svg>
                  </button>
                </div>
              </div>

              {/* Post Content */}
              <div className="p-4">
                <p className="text-gray-800 text-sm leading-relaxed mb-3">
                  {post.content}
                </p>
                {post.image && (
                  <img 
                    src={post.image} 
                    alt="Post image"
                    className="w-full rounded-lg object-cover mb-3"
                  />
                )}
              </div>

              {/* Post Actions */}
              <div className="px-4 py-3 border-t border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <button className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5"/>
                      </svg>
                      <span className="text-sm">ชอบ</span>
                    </button>
                    <button className="flex items-center gap-2 text-gray-600 hover:text-red-600 transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/>
                      </svg>
                      <span className="text-sm">Pin Post</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-4">
                    <button className="flex items-center gap-2 text-gray-600 hover:text-green-600 transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
                      </svg>
                      <span className="text-sm">ความคิดเห็น</span>
                    </button>
                    <button className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"/>
                      </svg>
                      <span className="text-sm">แชร์</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Load More */}
        <div className="text-center mt-8">
          <button className="text-blue-600 font-medium text-sm">
            ดูความคิดเห็นเพิ่มเติม
          </button>
        </div>
      </div>
    </div>
  );
}