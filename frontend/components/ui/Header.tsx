import { useState, useEffect, useRef } from 'react';
import { SearchBar } from './SearchBar';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from '../../lib/translations';
import { useAuth } from '../../contexts/AuthContext';
import { logoutUser } from '../../lib/auth';
import { getRoleBadge } from '../../lib/roles';

import Swal from 'sweetalert2';
import { db } from '../../lib/firebase';
import { collection, onSnapshot } from 'firebase/firestore';

interface HeaderProps {
  onLoginClick: () => void;
  cartCount?: number;
  favoritesCount?: number;
  // Accept a filter object so callers can receive the selected advanced filters
  onAdvancedSearch?: (filters?: any) => void;
  advancedActive?: boolean;
}

export function Header({ onLoginClick, cartCount = 0, favoritesCount = 0, onAdvancedSearch, advancedActive }: HeaderProps) {
  const router = useRouter();
  const { t } = useTranslation(router.locale);
  const { user, userProfile } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [advancedModalOpen, setAdvancedModalOpen] = useState(false);

  // Advanced search filter states
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPriceValue, setMaxPriceValue] = useState<number>(50000);
  const [quickRange, setQuickRange] = useState<string>('all');
  const categoriesList = [
    'ตุ๊กตา & ฟิกเกอร์',
    'ของสะสม',
    'อุปกรณ์เสริม',
    'Limited Edition',
    'Blind Box',
    'พวงกุญแจ'
  ];
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const conditionsList = ['ใหม่', 'เหมือนใหม่', 'ดี', 'พอใช้'];
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  // provincesList is populated dynamically from products collection (distinct provinces)
  const [provincesList, setProvincesList] = useState<string[]>([]);
  const [selectedProvinces, setSelectedProvinces] = useState<string[]>([]);
  const [sellerRating, setSellerRating] = useState<number | null>(null);

  const [currentLanguage, setCurrentLanguage] = useState(router.locale || 'th');
  const languageRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const languages = [
    { code: 'th', name: 'ไทย', flag: 'th', nativeName: 'ไทย' },
    { code: 'en', name: 'English', flag: 'us', nativeName: 'English' },
    { code: 'zh', name: '中文', flag: 'cn', nativeName: '中文' },
    { code: 'ja', name: '日本語', flag: 'jp', nativeName: '日本語' },
    { code: 'vi', name: 'Tiếng Việt', flag: 'vn', nativeName: 'Tiếng Việt' },
    { code: 'ar', name: 'العربية', flag: 'sa', nativeName: 'العربية' }
  ];

  const getCurrentLanguage = () => languages.find(lang => lang.code === currentLanguage) || languages[0];

  const changeLanguage = async (langCode: string) => {
    setCurrentLanguage(langCode);
    setLanguageMenuOpen(false);
    
    // Store language preference
    localStorage.setItem('preferred-language', langCode);
    
    // Change Next.js locale
    await router.push(router.asPath, router.asPath, { locale: langCode });
  };

  useEffect(() => {
    // Load saved language preference or use router locale
    const savedLang = localStorage.getItem('preferred-language');
    const browserLang = router.locale || 'th';
    
    if (savedLang && savedLang !== currentLanguage) {
      setCurrentLanguage(savedLang);
    } else if (browserLang !== currentLanguage) {
      setCurrentLanguage(browserLang);
    }
  }, []);

  useEffect(() => {
    // Update current language when router locale changes
    if (router.locale && router.locale !== currentLanguage) {
      setCurrentLanguage(router.locale);
    }
  }, [router.locale]);

  const handleLogout = async () => {
    try {
      await logoutUser();
      setUserMenuOpen(false);
      await Swal.fire({
        icon: 'success',
        title: 'ออกจากระบบสำเร็จ',
        text: 'ขอบคุณที่ใช้บริการ HOT POP MART',
        timer: 1500,
        showConfirmButton: false
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (languageRef.current && !languageRef.current.contains(event.target as Node)) {
        setLanguageMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    try {
      const productsCol = collection(db, 'products');
      const unsub = onSnapshot(productsCol, (snapshot) => {
        const provSet = new Set<string>();
        snapshot.forEach((doc) => {
          const data: any = doc.data();
          const prov = data?.location?.province || data?.location?.provinceName || data?.location?.province_name;
          if (prov && typeof prov === 'string') provSet.add(prov);
        });
        const provArray = Array.from(provSet).sort((a,b) => a.localeCompare(b, 'th'));
        setProvincesList(provArray);
      }, (err) => {
        console.error('Header: failed to subscribe to products for provinces', err);
      });

      return () => unsub();
    } catch (e) {
      console.error('Header: error initializing provinces subscription', e);
    }
  }, []);

  // Close header advanced-search modal when navigating to /products with query params.
  useEffect(() => {
    const shouldCloseForPath = (path: string | undefined) => {
      if (!path) return false;
      return path.startsWith('/products') && path.includes('?');
    };

    const checkAndClose = (url?: string) => {
      try {
        // prefer explicit url param (router event), otherwise use router.asPath or window location
        const path = url ?? router.asPath ?? (typeof window !== 'undefined' ? window.location.pathname + window.location.search : '');
        if (shouldCloseForPath(path)) {
          setAdvancedModalOpen(false);
          return;
        }
        if (router.pathname === '/products' && Object.keys(router.query || {}).length > 0) {
          setAdvancedModalOpen(false);
        }
      } catch (e) {
        // ignore
      }
    };

    // initial check (covers first render / hard reload)
    checkAndClose();

    const onStart = (url: string) => checkAndClose(url);
    const onComplete = (url: string) => checkAndClose(url);

    router.events.on('routeChangeStart', onStart);
    router.events.on('routeChangeComplete', onComplete);

    return () => {
      router.events.off('routeChangeStart', onStart);
      router.events.off('routeChangeComplete', onComplete);
    };
  }, [router, router.query]);

  // Force close header modal on mount if on /products and skipAdvancedModal=1 (handles hard reload)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.pathname === '/products' && url.searchParams.get('skipAdvancedModal') === '1') {
        setAdvancedModalOpen(false);
      }
    }
  }, []);

  return (
    <header className="bg-white shadow-lg sticky top-0 z-50 header-rounded-buttons">
      {/* border-radius for header rounded buttons moved to global CSS */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3">
        {/* Mobile Header */}
        <div className="flex items-center justify-between lg:hidden">
          <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-red-600 to-red-700 bg-clip-text text-transparent">
            HOT POP MART
          </Link>
          <div className="flex items-center gap-1">
            <Link href="/create-listing" className="relative p-2 hover:bg-green-50 rounded-full transition-all" title="ลงประกาศ">
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/>
              </svg>
            </Link>
            <Link href="/favorites" className="relative p-2 hover:bg-red-50 rounded-full transition-all" title="รายการโปรด">
              <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12,21.35L10.55,20.03C5.4,15.36 2,12.27 2,8.5 2,5.41 4.42,3 7.5,3C9.24,3 10.91,3.81 12,5.08C13.09,3.81 14.76,3 16.5,3C19.58,3 22,5.41 22,8.5C22,12.27 18.6,15.36 13.45,20.03L12,21.35Z"/>
              </svg>
              {favoritesCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-semibold">{favoritesCount}</span>
              )}
            </Link>
            <Link href="/chat" className="relative p-2 hover:bg-blue-50 rounded-full transition-all" title="แชท">
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
              </svg>
            </Link>
            <Link href="/my-deals" className="relative p-2 hover:bg-blue-50 rounded-full transition-all" title="ดิลของฉัน">
              <span className="text-2xl">🤝</span>
            </Link>
            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button 
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded-full transition-all"
                >
                  {userProfile?.profile?.avatar ? (
                    <img src={userProfile.profile.avatar} alt="Profile" className="w-6 h-6 rounded-full" />
                  ) : (
                    <div className="w-6 h-6 bg-red-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs font-semibold">
                        {userProfile?.profile?.name?.charAt(0) || 'U'}
                      </span>
                    </div>
                  )}
                </button>
                {userMenuOpen && (
                  <div className="absolute top-full right-0 mt-1 bg-white shadow-lg rounded-lg border border-gray-200 py-2 w-48 z-50">
                    <div className="px-3 py-2 border-b border-gray-100">
                      <div className="font-medium text-sm">{userProfile?.profile?.name}</div>
                      <div className="text-xs text-gray-500">{userProfile?.profile?.email}</div>
                    </div>
                    <Link href="/profile" className="block px-3 py-2 text-sm hover:bg-gray-50">
                      โปรไฟล์
                    </Link>
                    <Link href="/my-products" className="block px-3 py-2 text-sm hover:bg-gray-50">
                      สินค้าของฉัน
                    </Link>
                    <button onClick={handleLogout} className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-red-600">
                      ออกจากระบบ
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button onClick={onLoginClick} className="p-2 hover:bg-gray-50 rounded-full transition-all" title="เข้าสู่ระบบ">
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
                </svg>
              </button>
            )}
            <div className="relative" ref={languageRef}>
              <button 
                onClick={() => setLanguageMenuOpen(!languageMenuOpen)}
                className="flex items-center gap-1 p-2 hover:bg-gray-50 rounded-full transition-all" 
                title={t('nav.language')}
              >
                <img 
                  src={`https://flagcdn.com/w40/${getCurrentLanguage().flag}.png`} 
                  alt={getCurrentLanguage().name} 
                  className="w-6 h-6 rounded-full object-cover border-2 border-white shadow-md" 
                />
                <svg className="w-3 h-3 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" clipRule="evenodd" d="M5.23002 7.20999C5.37328 7.07216 5.5654 6.99685 5.76416 7.0006C5.96292 7.00435 6.15206 7.08686 6.29002 7.22999L10 11.168L13.71 7.22999C13.7775 7.15565 13.8591 7.0956 13.9502 7.0534C14.0413 7.01119 14.1399 6.9877 14.2402 6.98431C14.3405 6.98093 14.4405 6.99771 14.5342 7.03366C14.6279 7.06962 14.7135 7.12402 14.7858 7.19365C14.8581 7.26327 14.9157 7.3467 14.9551 7.43899C14.9946 7.53127 15.0151 7.63055 15.0155 7.73092C15.0159 7.83129 14.9962 7.93072 14.9574 8.02332C14.9187 8.11592 14.8618 8.1998 14.79 8.26999L10.54 12.77C10.4701 12.8426 10.3862 12.9003 10.2934 12.9398C10.2006 12.9792 10.1008 12.9995 10 12.9995C9.8992 12.9995 9.79942 12.9792 9.70664 12.9398C9.61386 12.9003 9.52998 12.8426 9.46002 12.77L5.21002 8.26999C5.07219 8.12674 4.99687 7.93462 5.00062 7.73585C5.00437 7.53709 5.08688 7.34795 5.23002 7.20999Z"/>
                </svg>
              </button>
              {languageMenuOpen && (
                <div className="absolute top-full right-0 mt-1 bg-white shadow-lg rounded-lg border border-gray-200 py-2 w-56 z-50">
                  {languages.map((language) => (
                    <button
                      key={language.code}
                      onClick={() => changeLanguage(language.code)}
                      className={`w-full flex items-center justify-between px-4 py-2 text-sm hover:bg-gray-50 transition-colors ${
                        currentLanguage === language.code ? 'bg-red-50 text-red-600' : 'text-gray-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <img 
                          src={`https://flagcdn.com/w40/${language.flag}.png`} 
                          alt={language.name} 
                          className="w-5 h-5 rounded-full object-cover border border-gray-200 shadow-sm" 
                        />
                        <div className="text-left">
                          <div className="font-medium">{language.nativeName}</div>
                          <div className="text-xs text-gray-500">{language.name}</div>
                        </div>
                      </div>
                      {currentLanguage === language.code && (
                        <svg className="w-4 h-4 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
              className="p-2"
              aria-label="เปิด/ปิดเมนูมือถือ"
              title="เปิด/ปิดเมนูมือถือ"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"/>
              </svg>
            </button>
          </div>
        </div>
        
        {/* Desktop Header */}
        <div className="hidden lg:flex items-center justify-between">
          <Link href="/" className="text-3xl font-bold bg-gradient-to-r from-red-600 to-red-700 bg-clip-text text-transparent">
            HOT POP MART
          </Link>
          <div className="flex-1 max-w-md mx-10 relative">
            <SearchBar
              placeholder={t('search.placeholder')}
              onSearch={(q) => {
                if (q && q.trim()) {
                  router.push(`/products?search=${encodeURIComponent(q.trim())}`);
                }
              }}
              onSuggestionSelect={(suggestion) => {
                if (suggestion.type === 'product' && suggestion.id) {
                  router.push(`/products/${suggestion.id}`);
                } else if (suggestion.text) {
                  router.push(`/products?search=${encodeURIComponent(suggestion.text)}`);
                }
              }}
            />
          </div>
          <div className="flex items-center gap-3">
            <Link href="/create-listing" className="relative p-3 hover:bg-green-50 rounded-full transition-all hover:scale-110 group" title="ลงประกาศ">
              <svg className="w-6 h-6 text-gray-600 group-hover:text-green-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/>
              </svg>
            </Link>
            <Link href="/favorites" className="relative p-3 hover:bg-red-50 rounded-full transition-all hover:scale-110 group" title="รายการโปรด">
              <svg className="w-6 h-6 text-gray-600 group-hover:text-red-500 transition-colors" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12,21.35L10.55,20.03C5.4,15.36 2,12.27 2,8.5 2,5.41 4.42,3 7.5,3C9.24,3 10.91,3.81 12,5.08C13.09,3.81 14.76,3 16.5,3C19.58,3 22,5.41 22,8.5C22,12.27 18.6,15.36 13.45,20.03L12,21.35Z"/>
              </svg>
              {favoritesCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-semibold">{favoritesCount}</span>
              )}
            </Link>
            <Link href="/chat" className="relative p-3 hover:bg-blue-50 rounded-full transition-all hover:scale-110 group" title="แชท">
              <svg className="w-6 h-6 text-gray-600 group-hover:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
              </svg>
            </Link>
            <Link href="/my-deals" className="relative p-3 hover:bg-green-50 rounded-full transition-all hover:scale-110 group" title="ดิลของฉัน">
              <span className="text-2xl">🤝</span>
            </Link>
            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button 
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded-full transition-all hover:scale-110"
                >
                  {userProfile?.profile?.avatar ? (
                    <img src={userProfile.profile.avatar} alt="Profile" className="w-8 h-8 rounded-full" />
                  ) : (
                    <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-semibold">
                        {userProfile?.profile?.name?.charAt(0) || 'U'}
                      </span>
                    </div>
                  )}
                  <span className="text-sm font-medium">{userProfile?.profile?.name}</span>
                </button>
                {userMenuOpen && (
                  <div className="absolute top-full right-0 mt-1 bg-white shadow-lg rounded-lg border border-gray-200 py-2 w-56 z-50">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <div className="flex items-center gap-2">
                        <div className="font-medium">{userProfile?.profile?.name}</div>
                        {userProfile?.role && (
                          <span className={`px-2 py-1 text-xs rounded-full ${getRoleBadge(userProfile.role).color}`}>
                            {getRoleBadge(userProfile.role).text}
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-gray-500">{userProfile?.profile?.email}</div>
                    </div>
                    <Link href="/profile" className="block px-4 py-2 hover:bg-gray-50 transition-colors">
                      โปรไฟล์
                    </Link>
                    <Link href="/my-products" className="block px-4 py-2 hover:bg-gray-50 transition-colors">
                      สินค้าของฉัน
                    </Link>
                    <Link href="/deals" className="block px-4 py-2 hover:bg-gray-50 transition-colors">
                      ดิลของฉัน
                    </Link>
                    <button onClick={handleLogout} className="w-full text-left px-4 py-2 hover:bg-gray-50 transition-colors text-red-600">
                      ออกจากระบบ
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button onClick={onLoginClick} className="p-3 hover:bg-gray-50 rounded-full transition-all hover:scale-110 group" title="เข้าสู่ระบบ">
                <svg className="w-6 h-6 text-gray-600 group-hover:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>
      
      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-gray-200">
          <nav className="px-4 py-4 space-y-2">
            <Link href="/#recommended-products" className="block py-2 text-sm font-medium hover:text-red-600 transition-colors">ใหม่&แนะนำ</Link>
            <Link href="/products" className="block py-2 text-sm font-medium hover:text-red-600 transition-colors">สินค้าทั้งหมด</Link>
            <Link href="/favorites" className="block py-2 text-sm font-medium hover:text-red-600 transition-colors">รายการโปรด</Link>
            <Link href="/chat" className="block py-2 text-sm font-medium hover:text-red-600 transition-colors">แชท</Link>
            <Link href="/my-deals" className="block py-2 text-sm font-medium hover:text-red-600 transition-colors">ดิลของฉัน</Link>
          </nav>
        </div>
      )}
      
      {/* Desktop Navigation */}
      <div className="bg-gray-50 border-t border-gray-200 hidden lg:block">
        <div className="max-w-6xl mx-auto px-6">
          <nav className="flex justify-center py-4 gap-8 items-center">
            <Link href="/#recommended-products" className="px-4 py-2 text-sm font-medium hover:text-red-600 transition-colors relative after:absolute after:bottom-0 after:left-0 after:w-0 after:h-0.5 after:bg-red-600 after:transition-all hover:after:w-full">{t('nav.new')}</Link>
            
            {/* Products Dropdown */}
            <div className="relative group">
              <a href="#" className="px-4 py-2 text-sm font-medium hover:text-red-600 transition-colors flex items-center gap-1">
                {t('nav.products')} <span className="text-xs">▼</span>
              </a>
              <div className="absolute top-full left-1/2 -translate-x-1/2 bg-white shadow-2xl rounded-xl p-8 w-[700px] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 border border-gray-100 z-50">
                <div className="grid grid-cols-4 gap-8">
                  <div>
                    <h3 className="font-bold text-gray-800 mb-4 text-sm flex items-center gap-2">
                      🎭 ตัวละครยอดนิยม
                    </h3>
                    <div className="space-y-1">
                      <a href="#" className="flex items-center gap-3 p-3 hover:bg-red-50 hover:text-red-600 rounded-lg transition-all">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center shadow-lg">
                          <span className="text-white text-sm">🎀</span>
                        </div>
                        <div>
                          <div className="text-sm font-medium">MOLLY</div>
                          <div className="text-xs text-gray-500">ตุ๊กตาน้อยสุดความ</div>
                        </div>
                      </a>
                      <a href="#" className="flex items-center gap-3 p-3 hover:bg-red-50 hover:text-red-600 rounded-lg transition-all">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-400 to-pink-500 flex items-center justify-center shadow-lg">
                          <span className="text-white text-sm">👹</span>
                        </div>
                        <div>
                          <div className="text-sm font-medium">LABUBU</div>
                          <div className="text-xs text-gray-500">มอนสเตอร์น่ารัก</div>
                        </div>
                      </a>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 mb-4 text-sm">⭐ คอลเลกชั่น</h3>
                    <div className="space-y-1">
                      <a href="#" className="block p-3 hover:bg-red-50 hover:text-red-600 rounded-lg text-sm transition-all">ซีรีส์ใหม่ 2024</a>
                      <a href="#" className="block p-3 hover:bg-red-50 hover:text-red-600 rounded-lg text-sm transition-all">ลิมิเต็ด อิดิชั่น</a>
                      <a href="#" className="block p-3 hover:bg-red-50 hover:text-red-600 rounded-lg text-sm transition-all">บลายด์บ็อกซ์</a>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 mb-4 text-sm">🔥 โปรโมชั่น</h3>
                    <div className="space-y-2">
                      <a href="#" className="flex items-center gap-3 p-3 hover:bg-gradient-to-r hover:from-red-50 hover:to-red-100 rounded-lg border border-red-200 transition-all">
                        <div className="w-10 h-10 bg-gradient-to-br from-red-400 to-red-600 rounded-full flex items-center justify-center shadow-lg">
                          <span className="text-white text-sm">🔥</span>
                        </div>
                        <div>
                          <div className="font-bold text-sm text-red-600">ลดสูงสุด 70%</div>
                          <div className="text-xs text-gray-600">สินค้าที่ร่วมรายการ</div>
                        </div>
                      </a>
                      <Link href="/products" className="block mt-2 bg-gradient-to-r from-red-600 to-red-700 text-white text-center py-2 px-4 rounded-lg text-sm font-medium hover:shadow-lg transition-all">ดูสินค้าทั้งหมด</Link>
                    </div>
                  </div>
                  <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-4">
                    <h3 className="font-bold text-gray-800 mb-3 text-sm">🛍️ พิเศษ</h3>
                    <div className="text-center">
                      <div className="w-20 h-16 mx-auto rounded-xl mb-2 bg-gradient-to-br from-red-600 to-red-700 flex items-center justify-center shadow-xl">
                        <span className="text-white text-2xl">🎁</span>
                      </div>
                      <div className="text-xs font-medium mb-2">คอลเลกชั่นใหม่</div>
                      <a href="#" className="block bg-gradient-to-r from-red-600 to-red-700 text-white text-center py-2 px-4 rounded-lg text-sm font-medium hover:shadow-lg transition-all">
                        ดูทั้งหมด
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* News Dropdown */}
            <div className="relative group">
              <a href="#" className="px-4 py-2 text-sm font-medium hover:text-red-600 transition-colors flex items-center gap-1">
                {t('nav.news')} <span className="text-xs">▼</span>
              </a>
              <div className="absolute top-full left-1/2 -translate-x-1/2 bg-white shadow-2xl rounded-xl p-6 w-96 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 border border-gray-100 z-50">
                <div className="space-y-3">
                  <Link href="/news" className="flex items-center gap-4 p-4 hover:bg-blue-50 rounded-xl transition-all">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white text-xl">💡</span>
                    </div>
                    <div>
                      <div className="font-semibold text-sm">ข่าวสารและกิจกรรม</div>
                      <div className="text-xs text-gray-500">ข่าวล่าสุดจาก HOT POP MART</div>
                    </div>
                  </Link>
                  <a href="#" className="flex items-center gap-4 p-4 hover:bg-green-50 rounded-xl transition-all">
                    <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white text-xl">⭐</span>
                    </div>
                    <div>
                      <div className="font-semibold text-sm">คะแนน</div>
                      <div className="text-xs text-gray-500">คะแนนและรีวิว ผู้ซื้อ-ผู้ขาย</div>
                    </div>
                  </a>
                  <a href="#" className="flex items-center gap-4 p-4 hover:bg-purple-50 rounded-xl transition-all">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white text-xl">📋</span>
                    </div>
                    <div>
                      <div className="font-semibold text-sm">รายงาน</div>
                      <div className="text-xs text-gray-500">รายงานผู้ซื้อ-ผู้ขาย Blacklist</div>
                    </div>
                  </a>
                </div>
              </div>
            </div>
            
            {/* Contact Dropdown */}
            <div className="relative group">
              <a href="#" className="px-4 py-2 text-sm font-medium hover:text-red-600 transition-colors flex items-center gap-1">
                {t('nav.contact')} <span className="text-xs">▼</span>
              </a>
              <div className="absolute top-full left-1/2 -translate-x-1/2 bg-white shadow-2xl rounded-xl p-4 w-64 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 border border-gray-100 z-50">
                <div className="space-y-2">
                  <a href="#" className="flex items-center gap-3 p-3 hover:bg-orange-50 rounded-lg transition-all">
                    <div className="w-8 h-8 bg-gradient-to-br from-orange-400 to-orange-600 rounded-lg flex items-center justify-center">
                      <span className="text-white text-sm">📝</span>
                    </div>
                    <span className="text-sm font-medium">{t('nav.contact.feedback')}</span>
                  </a>
                  <a href="#" className="flex items-center gap-3 p-3 hover:bg-green-50 rounded-lg transition-all">
                    <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-green-600 rounded-lg flex items-center justify-center">
                      <span className="text-white text-sm">🙏</span>
                    </div>
                    <span className="text-sm font-medium">{t('nav.contact.support')}</span>
                  </a>
                  <a href="#" className="flex items-center gap-3 p-3 hover:bg-blue-50 rounded-lg transition-all">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center">
                      <span className="text-white text-sm">📞</span>
                    </div>
                    <span className="text-sm font-medium">{t('nav.contact.contactUs')}</span>
                  </a>
                </div>
              </div>
            </div>
            
            {/* Advanced Search Button */}
            {
              <button
                onClick={() => {
                  if (router.pathname === '/products' && onAdvancedSearch) {
                    onAdvancedSearch();
                  } else {
                    setAdvancedModalOpen(true);
                  }
                }}
                className="flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-md hover:shadow-lg group"
                title="ค้นหาขั้นสูง"
              >
                <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
                </svg>
                <span className="text-sm font-medium hidden sm:block">ค้นหาขั้นสูง</span>
                {(router.pathname === '/products' && (advancedActive || Object.keys(router.query || {}).length > 0)) && (
                  <span className="bg-white bg-opacity-20 text-xs px-2 py-1 rounded-full">ใช้งาน</span>
                )}
              </button>
            }
          </nav>
        </div>
      </div>
      

      {/* Advanced Search Modal */}
      {advancedModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setAdvancedModalOpen(false)} />
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col z-10">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-800">ค้นหาขั้นสูง</h2>
                  <p className="text-sm text-gray-500">ค้นหาสินค้าด้วยเกณฑ์ที่ละเอียด</p>
                </div>
              </div>
              <button 
                onClick={() => setAdvancedModalOpen(false)} 
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="ปิดหน้าต่างค้นหาขั้นสูง"
                title="ปิดหน้าต่างค้นหาขั้นสูง"
              >
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><span className="text-green-500">💰</span>ช่วงราคา</h3>
                  <div className="space-y-4">
                    <div className="bg-gradient-to-r from-green-50 via-yellow-50 to-blue-50 p-4 rounded-xl border border-green-200">
                      <div className="flex items-center justify-between mb-3">
                        <div className="text-center">
                          <div className="text-xs text-gray-500 uppercase tracking-wide">ราคาต่ำสุด</div>
                          <div className="text-xl font-bold text-green-600">฿{minPrice}</div>
                        </div>
                        <div className="flex-1 mx-6">
                          <div className="h-3 bg-gray-200 rounded-full relative overflow-hidden shadow-inner">
                            <div className="h-full bg-gradient-to-r from-green-500 via-yellow-500 to-blue-500 rounded-full transition-all duration-300 shadow-sm" style={{ marginLeft: '0%', width: '100%' }} />
                          </div>
                          <div className="flex justify-between text-xs text-gray-400 mt-1"><span>฿0</span><span>฿25K</span><span>฿50K</span></div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs text-gray-500 uppercase tracking-wide">ราคาสูงสุด</div>
                          <div className="text-xl font-bold text-blue-600">฿{maxPriceValue.toLocaleString()}</div>
                        </div>
                      </div>
                    </div>
                    <div className="relative px-2">
                      <div className="mb-6">
                        <label className="flex items-center justify-between text-sm font-medium text-gray-600 mb-3">
                          <span className="flex items-center gap-2"><span className="w-3 h-3 bg-green-500 rounded-full" />ราคาต่ำสุด</span>
                          <span className="text-green-600 font-bold">฿{minPrice}</span>
                        </label>
                        <input 
                          type="range" 
                          min={0} 
                          max={50000} 
                          step={500} 
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer" 
                          value={minPrice} 
                          onChange={(e) => setMinPrice(Number(e.target.value))} 
                          aria-label="ราคาต่ำสุด"
                          title={`ราคาต่ำสุด: ฿${minPrice}`}
                        />
                      </div>
                      <div className="mb-6">
                        <label className="flex items-center justify-between text-sm font-medium text-gray-600 mb-3">
                          <span className="flex items-center gap-2"><span className="w-3 h-3 bg-blue-500 rounded-full" />ราคาสูงสุด</span>
                          <span className="text-blue-600 font-bold">฿{maxPriceValue.toLocaleString()}</span>
                        </label>
                        <input 
                          type="range" 
                          min={0} 
                          max={50000} 
                          step={500} 
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer" 
                          value={maxPriceValue} 
                          onChange={(e) => setMaxPriceValue(Number(e.target.value))} 
                          aria-label="ราคาสูงสุด"
                          title={`ราคาสูงสุด: ฿${maxPriceValue.toLocaleString()}`}
                        />
                      </div>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="text-sm text-gray-600 mb-2 text-center">เลือกช่วงราคาด่วน</div>
                      <div className="flex flex-wrap gap-2 justify-center">
                        <button onClick={() => { setQuickRange('all'); setMinPrice(0); setMaxPriceValue(50000); }} className={`px-3 py-2 text-xs font-medium rounded-lg border transition-all hover:scale-105 ${quickRange==='all' ? 'bg-gray-500 text-white border-gray-500 shadow-md' : 'bg-white text-gray-600 border-gray-300'}`}>ทั้งหมด</button>

                        <button onClick={() => { setQuickRange('<1k'); setMinPrice(0); setMaxPriceValue(1000); }} className={`px-3 py-2 text-xs font-medium rounded-lg border transition-all hover:scale-105 ${quickRange==='<1k' ? 'bg-green-500 text-white border-green-500 shadow-md' : 'bg-white text-gray-600 border-gray-300'}`}>&lt; ฿1K</button>

                        <button onClick={() => { setQuickRange('1k-5k'); setMinPrice(1000); setMaxPriceValue(5000); }} className={`px-3 py-2 text-xs font-medium rounded-lg border transition-all hover:scale-105 ${quickRange==='1k-5k' ? 'bg-yellow-500 text-white border-yellow-500 shadow-md' : 'bg-white text-gray-600 border-gray-300'}`}>฿1K-5K</button>

                        <button onClick={() => { setQuickRange('5k-15k'); setMinPrice(5000); setMaxPriceValue(15000); }} className={`px-3 py-2 text-xs font-medium rounded-lg border transition-all hover:scale-105 ${quickRange==='5k-15k' ? 'bg-orange-500 text-white border-orange-500 shadow-md' : 'bg-white text-gray-600 border-gray-300'}`}>฿5K-15K</button>

                        <button onClick={() => { setQuickRange('>15k'); setMinPrice(15000); setMaxPriceValue(50000); }} className={`px-3 py-2 text-xs font-medium rounded-lg border transition-all hover:scale-105 ${quickRange==='>15k' ? 'bg-red-500 text-white border-red-500 shadow-md' : 'bg-white text-gray-600 border-gray-300'}`}>&gt; ฿15K</button>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><span className="text-purple-500">🏷️</span>หมวดหมู่สินค้า</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {categoriesList.map((cat) => (
                      <button key={cat} onClick={() => setSelectedCategories(prev => prev.includes(cat) ? prev.filter(s=>s!==cat) : [...prev,cat])} className={`p-3 rounded-lg border-2 transition-all text-left ${selectedCategories.includes(cat) ? 'border-blue-500 bg-blue-50' : 'border-gray-200'} text-gray-700`}>
                        <div className="flex items-center gap-2"><span className="text-lg">🎎</span><span className="text-sm font-medium">{cat}</span></div>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><span className="text-orange-500">⚡</span>สภาพสินค้า</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {conditionsList.map(cond => (
                      <button key={cond} onClick={() => setSelectedConditions(prev => prev.includes(cond) ? prev.filter(s=>s!==cond) : [...prev,cond])} className={`p-3 rounded-lg border-2 transition-all text-center ${selectedConditions.includes(cond) ? 'border-blue-500 bg-blue-50' : 'border-gray-200'} text-gray-700`}>
                        <div className="text-sm font-medium">{cond}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><span className="text-red-500">📍</span>จังหวัด</h3>
                  <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-lg p-3">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {provincesList.map(p => (
                        <label key={p} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                          <input type="checkbox" className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500" checked={selectedProvinces.includes(p)} onChange={() => setSelectedProvinces(prev => prev.includes(p) ? prev.filter(s=>s!==p) : [...prev,p])} />
                          <span className="text-sm text-gray-700">{p}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><span className="text-yellow-500">⭐</span>คะแนนผู้ขายขั้นต่ำ</h3>
                  <div className="flex gap-2">
                    {[1,2,3,4,5].map(r => (
                      <button key={r} onClick={() => setSellerRating(prev => prev===r ? null : r)} className={`flex items-center gap-1 px-3 py-2 rounded-lg border transition-all ${sellerRating===r ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-500'}`}>
                        <span>⭐</span><span className="text-sm">{r}+</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4"><button onClick={() => {
                  // reset
                  setMinPrice(0); setMaxPriceValue(50000); setQuickRange('all'); setSelectedCategories([]); setSelectedConditions([]); setSelectedProvinces([]); setSellerRating(null);
                }} className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">รีเซ็ต</button></div>
                <button onClick={async () => {
                  // build filter object
                  const filters = {
                    minPrice,
                    maxPrice: maxPriceValue,
                    quickRange,
                    categories: selectedCategories,
                    conditions: selectedConditions,
                    provinces: selectedProvinces,
                    minRating: sellerRating
                  };

                  try {
                    if (router.pathname === '/products' && onAdvancedSearch) {
                      await Promise.resolve(onAdvancedSearch(filters));
                      setAdvancedModalOpen(false);
                    } else if (onAdvancedSearch) {
                      await Promise.resolve((onAdvancedSearch as any)(filters));
                      setAdvancedModalOpen(false);
                    } else {
                      // Navigate to /products with query params so the products page can parse them
                      const query: any = {};
                      if (filters.minPrice) query.minPrice = String(filters.minPrice);
                      if (filters.maxPrice !== undefined) query.maxPrice = String(filters.maxPrice);
                      if (filters.categories && filters.categories.length) query.categories = filters.categories.join(',');
                      if (filters.conditions && filters.conditions.length) query.conditions = filters.conditions.join(',');
                      if (filters.provinces && filters.provinces.length) query.provinces = filters.provinces.join(',');
                      if (filters.minRating) query.minRating = String((filters as any).minRating);
                      query.skipAdvancedModal = '1';
                      await router.push({ pathname: '/products', query });
                      setAdvancedModalOpen(false);
                    }
                  } catch (e) {
                    console.error('Header: error applying advanced search', e);
                    try { 
                      await Promise.resolve((onAdvancedSearch as any)()); 
                      setAdvancedModalOpen(false); 
                    } catch (err) { 
                      console.error(err); 
                    }
                  }
                }} className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all shadow-md hover:shadow-lg font-medium">ค้นหา</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}