import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import { ChatBubble } from '../../components/chat/ChatBubble';
import { Header } from '../../components/ui/Header';
import { EmptyState } from '../../components/ui/EmptyState';
import { Chat, ChatMessage, User, Product } from '../../../shared/types';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../lib/firebase';
import Swal from 'sweetalert2';
import { 
  collection, 
  doc, 
  getDoc, 
  onSnapshot, 
  addDoc, 
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  where,
  getDocs
} from 'firebase/firestore';

export default function ChatPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { productId, sellerId, offerPrice: initialOfferPrice, offerMessage, chatId } = router.query;
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<Product | null>(null);
  const [seller, setSeller] = useState<User | null>(null);
  const [showDeleteMenu, setShowDeleteMenu] = useState<string | null>(null);
  const [pinnedChats, setPinnedChats] = useState<string[]>([]);
  const [mutedChats, setMutedChats] = useState<string[]>([]);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerPrice, setOfferPrice] = useState('');

  // Debug log
  useEffect(() => {
    console.log('Chat page query params:', { productId, sellerId, offerPrice: initialOfferPrice, offerMessage, chatId });
  }, [productId, sellerId, initialOfferPrice, offerMessage, chatId]);

  // Close delete menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setShowDeleteMenu(null);
    };

    if (showDeleteMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showDeleteMenu]);

  // Load user's favorites count
  useEffect(() => {
    if (!user) {
      setFavoritesCount(0);
      return;
    }

    const loadFavoritesCount = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          setFavoritesCount(userData.favorites?.length || 0);
        }
      } catch (error) {
        console.error('Error loading favorites count:', error);
      }
    };

    loadFavoritesCount();
  }, [user]);

  // Load product and seller data
  useEffect(() => {
    if (!productId || !sellerId) {
      setLoading(false);
      return;
    }

    const loadProductAndSeller = async () => {
      try {
        // Load product
        const productDoc = await getDoc(doc(db, 'products', productId as string));
        if (productDoc.exists()) {
          const productData = productDoc.data();
          setProduct({
            id: productDoc.id,
            ...productData,
            createdAt: productData.createdAt?.toDate() || new Date(),
            updatedAt: productData.updatedAt?.toDate() || new Date()
          } as Product);
        }

        // Load seller
        const sellerDoc = await getDoc(doc(db, 'users', sellerId as string));
        if (sellerDoc.exists()) {
          const sellerData = sellerDoc.data();
          setSeller({
            uid: sellerDoc.id,
            ...sellerData,
            createdAt: sellerData.createdAt?.toDate() || new Date(),
            updatedAt: sellerData.updatedAt?.toDate() || new Date()
          } as User);
        }
      } catch (error) {
        console.error('Error loading product and seller:', error);
      } finally {
        setLoading(false);
      }
    };

    loadProductAndSeller();
  }, [productId, sellerId]);

  // Function to load messages for a specific chat
  const loadMessagesForChat = useCallback((chatId: string) => {
    const messagesQuery = query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
      const messages: ChatMessage[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate() || new Date()
      })) as ChatMessage[];

      setSelectedChat(prev => prev ? { ...prev, messages } : null);
    });

    return unsubscribe;
  }, []);

  // Handle chat selection from sidebar
  const handleChatSelect = useCallback((chat: Chat) => {
    setSelectedChat(chat);
    loadMessagesForChat(chat.id);
    
    // Update URL to persist selected chat
    const newQuery = { ...router.query };
    newQuery.chatId = chat.id;
    newQuery.productId = chat.product.id;
    
    // Find the other participant (not current user)
    const otherParticipant = chat.participants.find(p => p !== user?.uid);
    if (otherParticipant) {
      newQuery.sellerId = otherParticipant;
    }
    
    router.replace({
      pathname: router.pathname,
      query: newQuery
    }, undefined, { shallow: true });
  }, [loadMessagesForChat, router, user?.uid]);

  // Delete chat function
  const deleteChat = async (chatId: string) => {
    const result = await Swal.fire({
      title: 'ลบแชทนี้?',
      text: 'คุณแน่ใจหรือไม่ที่ต้องการลบการสนทนานี้ ข้อมูลทั้งหมดจะถูกลบและไม่สามารถกู้คืนได้',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'ลบแชท',
      cancelButtonText: 'ยกเลิก',
      reverseButtons: true,
      customClass: {
        popup: 'font-thai',
        title: 'text-lg font-semibold',
        htmlContainer: 'text-sm text-gray-600'
      }
    });

    if (!result.isConfirmed) return;
    
    try {
      // Show loading
      Swal.fire({
        title: 'กำลังลบแชท...',
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });

      // Delete chat document
      await deleteDoc(doc(db, 'chats', chatId));
      
      // Remove from local state
      setChats(prev => prev.filter(chat => chat.id !== chatId));
      
      // If this was the selected chat, clear selection
      if (selectedChat?.id === chatId) {
        setSelectedChat(null);
        // Update URL to remove chatId
        const newQuery = { ...router.query };
        delete newQuery.chatId;
        router.replace({
          pathname: router.pathname,
          query: newQuery
        }, undefined, { shallow: true });
      }
      
      setShowDeleteMenu(null);

      // Show success message
      Swal.fire({
        title: 'ลบแชทสำเร็จ!',
        text: 'แชทถูกลบเรียบร้อยแล้ว',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false,
        customClass: {
          popup: 'font-thai'
        }
      });

    } catch (error) {
      console.error('Error deleting chat:', error);
      
      // Show error message
      Swal.fire({
        title: 'เกิดข้อผิดพลาด!',
        text: 'ไม่สามารถลบแชทได้ กรุณาลองใหม่อีกครั้ง',
        icon: 'error',
        confirmButtonText: 'ตกลง',
        customClass: {
          popup: 'font-thai'
        }
      });
    }
  };

  // Pin/Unpin chat function
  const togglePinChat = (chatId: string) => {
    setPinnedChats(prev => {
      const newPinned = prev.includes(chatId) 
        ? prev.filter(id => id !== chatId)
        : [chatId, ...prev];
      
      // Sort chats with pinned ones at top
      setChats(currentChats => {
        const sorted = [...currentChats].sort((a, b) => {
          const aIsPinned = newPinned.includes(a.id);
          const bIsPinned = newPinned.includes(b.id);
          
          if (aIsPinned && !bIsPinned) return -1;
          if (!aIsPinned && bIsPinned) return 1;
          
          // If both pinned or both not pinned, sort by lastActivity
          return b.lastActivity.getTime() - a.lastActivity.getTime();
        });
        return sorted;
      });
      
      return newPinned;
    });
    setShowDeleteMenu(null);
  };

  // Mute/Unmute chat function
  const toggleMuteChat = (chatId: string) => {
    setMutedChats(prev => {
      const newMuted = prev.includes(chatId)
        ? prev.filter(id => id !== chatId)
        : [...prev, chatId];
      return newMuted;
    });
    setShowDeleteMenu(null);
  };

  // Export chat function
  const exportChatReport = (chatId: string) => {
    const chat = chats.find(c => c.id === chatId);
    if (!chat) return;

    const reportData = {
      chatId: chat.id,
      product: chat.product,
      participants: chat.participants,
      messageCount: chat.messages.length,
      createdAt: chat.createdAt,
      lastActivity: chat.lastActivity,
      messages: chat.messages.map(msg => ({
        senderId: msg.senderId,
        type: msg.type,
        content: msg.content?.text || '',
        timestamp: msg.timestamp,
        read: msg.read
      }))
    };

    const dataStr = JSON.stringify(reportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `chat-report-${chat.product.title}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    setShowDeleteMenu(null);
  };

  // Send counter offer function
  const sendCounterOffer = async () => {
    if (!selectedChat || !user || !offerPrice.trim()) return;

    const priceValue = parseInt(offerPrice);
    if (isNaN(priceValue) || priceValue <= 0) {
      Swal.fire({
        title: 'ราคาไม่ถูกต้อง',
        text: 'กรุณาใส่ราคาที่ถูกต้อง',
        icon: 'error',
        confirmButtonText: 'ตกลง'
      });
      return;
    }

    try {
      const counterOfferMessage: Omit<ChatMessage, 'id'> = {
        senderId: user.uid,
        type: 'offer',
        content: {
          text: `เสนอราคาใหม่ ฿${priceValue.toLocaleString()}`,
          offer: {
            id: crypto.randomUUID(),
            originalPrice: selectedChat.product.price,
            offerPrice: priceValue,
            message: `เสนอราคาใหม่ ฿${priceValue.toLocaleString()}`,
            status: 'pending',
            expiresAt: new Date(Date.now() + 86400000) // 24 hours
          }
        },
        timestamp: new Date(),
        read: false
      };

      // Add message to Firestore
      await addDoc(collection(db, 'chats', selectedChat.id, 'messages'), counterOfferMessage);

      // Update chat's last message
      await updateDoc(doc(db, 'chats', selectedChat.id), {
        lastMessage: `เสนอราคาใหม่ ฿${priceValue.toLocaleString()}`,
        lastActivity: new Date()
      });

      setShowOfferModal(false);
      setOfferPrice('');

      Swal.fire({
        title: 'เสนอราคาสำเร็จ!',
        text: 'เสนอราคาใหม่ถูกส่งไปแล้ว',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false
      });

    } catch (error) {
      console.error('Error sending counter offer:', error);
      Swal.fire({
        title: 'เกิดข้อผิดพลาด!',
        text: 'ไม่สามารถส่งข้อเสนอได้ กรุณาลองใหม่อีกครั้ง',
        icon: 'error',
        confirmButtonText: 'ตกลง'
      });
    }
  };

  // Load all user's chats with real-time updates
  useEffect(() => {
    if (!user) return;

    const allChatsQuery = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid)
    );

    const unsubscribe = onSnapshot(allChatsQuery, async (snapshot) => {
      try {
        setLoading(true);
        
        const userChats: Chat[] = [];
        
        for (const chatDoc of snapshot.docs) {
          const chatData = chatDoc.data();
          
          // Load product data for each chat
          const productDoc = await getDoc(doc(db, 'products', chatData.productId));
          if (productDoc.exists()) {
            const productData = productDoc.data();
            
            const chat: Chat = {
              id: chatDoc.id,
              participants: chatData.participants.map((p: any) => ({
                ...p,
                joinedAt: p.joinedAt?.toDate() || new Date()
              })),
              product: {
                id: productDoc.id,
                title: productData.details?.title || '',
                price: productData.pricing?.price || 0,
                image: productData.media?.images?.[0]?.url || '',
                status: productData.status || 'active'
              },
              messages: [],
              lastMessage: chatData.lastMessage || '',
              lastActivity: chatData.lastActivity?.toDate() || new Date(),
              unreadCount: chatData.unreadCount || {},
              status: chatData.status || 'active',
              createdAt: chatData.createdAt?.toDate() || new Date()
            };
            
            userChats.push(chat);
          }
        }
        
        // Sort chats by lastActivity in JavaScript instead of Firestore
        userChats.sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime());
        
        setChats(userChats);
      } catch (error) {
        console.error('Error loading chats:', error);
      } finally {
        setLoading(false);
      }
    });

    // Cleanup function
    return () => unsubscribe();
  }, [user]);

  // Handle chatId from URL after chats are loaded
  useEffect(() => {
    if (!chats.length || !chatId) return;

    const specificChat = chats.find(chat => chat.id === chatId);
    if (specificChat && specificChat.id !== selectedChat?.id) {
      setSelectedChat(specificChat);
      loadMessagesForChat(specificChat.id);
    }
  }, [chats, chatId, selectedChat?.id, loadMessagesForChat]);

  // Handle productId and sellerId from URL after chats are loaded
  useEffect(() => {
    if (!chats.length || !productId || !sellerId || chatId) return;

    const specificChat = chats.find(chat => 
      chat.product.id === productId && 
      chat.participants.includes(sellerId as string)
    );
    if (specificChat && specificChat.id !== selectedChat?.id) {
      setSelectedChat(specificChat);
      loadMessagesForChat(specificChat.id);
    }
  }, [chats, productId, sellerId, chatId, selectedChat?.id, loadMessagesForChat]);

  // Load or create specific chat when coming from product page
  useEffect(() => {
    if (!user || !productId || !sellerId || !product) return;

    const loadSpecificChat = async () => {
      try {
        // Check if chat already exists in database
        const chatsQuery = query(
          collection(db, 'chats'),
          where('productId', '==', productId),
          where('participants', 'array-contains', user.uid)
        );
        
        const chatsSnapshot = await getDocs(chatsQuery);
        
        if (!chatsSnapshot.empty) {
          // Chat exists, add it to current chats and select it
          const chatDoc = chatsSnapshot.docs[0];
          const chatData = chatDoc.data();
          
          const chat: Chat = {
            id: chatDoc.id,
            participants: chatData.participants.map((p: any) => ({
              ...p,
              joinedAt: p.joinedAt?.toDate() || new Date()
            })),
            product: {
              id: product.id,
              title: product.details?.title || '',
              price: product.pricing?.price || 0,
              image: product.media?.images?.[0]?.url || '',
              status: product.status || 'active'
            },
            messages: [],
            lastMessage: chatData.lastMessage || '',
            lastActivity: chatData.lastActivity?.toDate() || new Date(),
            unreadCount: chatData.unreadCount || {},
            status: chatData.status || 'active',
            createdAt: chatData.createdAt?.toDate() || new Date()
          };

          // Don't add to chats state here - the real-time listener will handle it
          setSelectedChat(chat);
          loadMessagesForChat(chat.id);
        } else {
          // Create new chat
          const newChatRef = await addDoc(collection(db, 'chats'), {
            participants: [user.uid, sellerId],
            productId: productId,
            lastMessage: '',
            lastActivity: new Date(),
            unreadCount: { [user.uid]: 0, [sellerId as string]: 0 },
            status: 'active',
            createdAt: new Date()
          });

          const newChat: Chat = {
            id: newChatRef.id,
            participants: [
              { 
                uid: user.uid, 
                name: user.displayName || user.email || 'User', 
                avatar: user.photoURL || '/default-avatar.jpg', 
                role: 'buyer',
                joinedAt: new Date()
              },
              { 
                uid: sellerId as string, 
                name: seller?.profile?.name || 'Seller', 
                avatar: seller?.profile?.avatar || '/default-avatar.jpg', 
                role: 'seller',
                joinedAt: new Date()
              }
            ],
            product: {
              id: product.id,
              title: product.details?.title || '',
              price: product.pricing?.price || 0,
              image: product.media?.images?.[0]?.url || '',
              status: product.status || 'active'
            },
            messages: [],
            lastMessage: '',
            lastActivity: new Date(),
            unreadCount: { [user.uid]: 0, [sellerId as string]: 0 },
            status: 'active',
            createdAt: new Date()
          };

          // Update URL to include the new chatId so the real-time listener can select it
          router.replace({
            pathname: router.pathname,
            query: { ...router.query, chatId: newChatRef.id }
          }, undefined, { shallow: true });

          // If there's an offer, create offer message
          if (initialOfferPrice && offerMessage) {
            console.log('Creating offer message:', { offerPrice: initialOfferPrice, offerMessage, productPrice: product.pricing?.price });
            
            const offerMessageData: Omit<ChatMessage, 'id'> = {
              senderId: user.uid,
              type: 'offer',
              content: {
                text: decodeURIComponent(offerMessage as string),
                offer: {
                  id: crypto.randomUUID(),
                  originalPrice: product.pricing?.price || 0,
                  offerPrice: parseInt(initialOfferPrice as string),
                  message: decodeURIComponent(offerMessage as string),
                  status: 'pending',
                  expiresAt: new Date(Date.now() + 86400000) // 24 hours
                }
              },
              timestamp: new Date(),
              read: false
            };

            console.log('Offer message data:', offerMessageData);
            await addDoc(collection(db, 'chats', newChatRef.id, 'messages'), offerMessageData);
            console.log('Offer message created successfully');
          }
        }
      } catch (error) {
        console.error('Error loading/creating chat:', error);
      }
    };

    loadSpecificChat();
  }, [user, productId, sellerId, product, seller, initialOfferPrice, offerMessage]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedChat || !user) return;

    try {
      const messageData: Omit<ChatMessage, 'id'> = {
        senderId: user.uid,
        type: 'text',
        content: { text: newMessage },
        timestamp: new Date(),
        read: false
      };

      // Add message to Firestore
      await addDoc(collection(db, 'chats', selectedChat.id, 'messages'), messageData);

      // Update chat's last message
      await updateDoc(doc(db, 'chats', selectedChat.id), {
        lastMessage: newMessage,
        lastActivity: new Date()
      });

      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Header favoritesCount={favoritesCount} onLoginClick={() => {}} />
        <div className="flex items-center justify-center h-96">
          <EmptyState
            icon={
              <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
              </svg>
            }
            title="เข้าสู่ระบบเพื่อใช้งานแชท"
            description="กรุณาเข้าสู่ระบบเพื่อเริ่มสนทนากับผู้ขาย"
          />
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Header favoritesCount={favoritesCount} onLoginClick={() => {}} />
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">กำลังโหลดแชท...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Header favoritesCount={favoritesCount} onLoginClick={() => {}} />
      <div className="bg-white flex h-[calc(100vh-4rem)]">
      {/* Chat List Sidebar - เหมือน Line */}
      <div className="w-80 bg-gray-50 border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="h-16 bg-white border-b border-gray-200 flex items-center px-4">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => router.back()}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/>
              </svg>
            </button>
            <h1 className="text-lg font-semibold text-gray-800">แชท</h1>
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto">
          {chats.length > 0 ? (
            chats.map(chat => (
              <div
                key={chat.id}
                onClick={() => handleChatSelect(chat)}
                className={`group p-4 border-b border-gray-100 cursor-pointer hover:bg-white transition-colors ${
                  selectedChat?.id === chat.id ? 'bg-white border-l-4 border-l-blue-500' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  {/* Product Image */}
                  <div className="relative">
                    <img
                      src={chat.product.image}
                      alt={chat.product.title}
                      className="w-12 h-12 rounded-lg object-cover"
                    />
                    {/* Online Status */}
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    {/* Chat Title */}
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-medium text-sm text-gray-900 truncate">
                        {chat.product.title}
                      </h3>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-gray-500 flex-shrink-0">
                          {new Date(chat.lastActivity).toLocaleTimeString('th-TH', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </span>
                        {/* Delete Menu */}
                        <div className="relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowDeleteMenu(showDeleteMenu === chat.id ? null : chat.id);
                            }}
                            className="p-1 hover:bg-gray-200 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"/>
                            </svg>
                          </button>
                          
                          {showDeleteMenu === chat.id && (
                            <div className="absolute right-0 top-6 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10 min-w-[120px]">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteChat(chat.id);
                                }}
                                className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                                </svg>
                                ลบแชท
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Last Message */}
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-gray-600 truncate">
                        {chat.lastMessage || 'เริ่มการสนทนา...'}
                      </p>
                      {chat.unreadCount[user.uid] > 0 && (
                        <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 ml-2">
                          {chat.unreadCount[user.uid]}
                        </span>
                      )}
                    </div>
                    
                    {/* Price */}
                    <p className="text-xs text-blue-600 font-medium mt-1">
                      ฿{chat.product.price.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-gray-500">
              <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
              </svg>
              <p className="text-sm">ยังไม่มีการสนทนา</p>
            </div>
          )}
        </div>
      </div>

      {/* Chat Area - เหมือน Line */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedChat ? (
          <>
            {/* Chat Header */}
            <div className="h-16 bg-white border-b border-gray-200 flex items-center px-6">
              <div className="flex items-center gap-4">
                <img
                  src={selectedChat.product.image}
                  alt={selectedChat.product.title}
                  className="w-10 h-10 rounded-lg object-cover"
                />
                <div>
                  <h3 className="font-medium text-gray-900">{selectedChat.product.title}</h3>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <span>฿{selectedChat.product.price.toLocaleString()}</span>
                    <span>•</span>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>ออนไลน์</span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Chat Actions */}
              <div className="ml-auto flex items-center gap-2">
                <button 
                  onClick={() => router.push(`/products/${selectedChat.product.id}`)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors" 
                  title="ดูข้อมูลสินค้า"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                </button>
                {/* Phone button temporarily hidden */}
                {/* <div className="relative">
                  <button 
                    onClick={() => setShowDeleteMenu(showDeleteMenu === 'call' ? null : 'call')}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors" 
                    title="ตัวเลือกการติดต่อ"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
                    </svg>
                  </button>
                  
                  {showDeleteMenu === 'call' && (
                    <div className="absolute right-0 top-12 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10 min-w-[160px]">
                      <button
                        onClick={() => {
                          alert('ฟีเจอร์โทรยังไม่พร้อมใช้งาน');
                          setShowDeleteMenu(null);
                        }}
                        className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
                        </svg>
                        โทรหาผู้ขาย
                      </button>
                      <button
                        onClick={() => {
                          alert('ฟีเจอร์วิดีโอคอลยังไม่พร้อมใช้งาน');
                          setShowDeleteMenu(null);
                        }}
                        className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                        </svg>
                        วิดีโอคอล
                      </button>
                    </div>
                  )}
                </div> */}
                <div className="relative">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowDeleteMenu(showDeleteMenu === 'header' ? null : 'header');
                    }}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors" 
                    title="เมนู"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"/>
                    </svg>
                  </button>
                  
                  {showDeleteMenu === 'header' && (
                    <div className="absolute right-0 top-12 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-50 min-w-[160px]">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePinChat(selectedChat.id);
                        }}
                        className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/>
                        </svg>
                        {pinnedChats.includes(selectedChat.id) ? 'เลิกปักหมุดแชท' : 'ปักหมุดแชท'}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleMuteChat(selectedChat.id);
                        }}
                        className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={mutedChats.includes(selectedChat.id) 
                            ? "M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
                            : "M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15zM17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"
                          }/>
                        </svg>
                        {mutedChats.includes(selectedChat.id) ? 'เปิดการแจ้งเตือน' : 'ปิดการแจ้งเตือน'}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          exportChatReport(selectedChat.id);
                        }}
                        className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                        </svg>
                        ดาวน์โหลดรายงานแชท
                      </button>
                      <div className="border-t border-gray-100 my-1"></div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteChat(selectedChat.id);
                        }}
                        className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                        </svg>
                        ลบแชทนี้
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Messages Area - เหมือน Line */}
            <div className="flex-1 overflow-y-auto bg-gray-50 px-6 py-4">
              <div className="max-w-4xl mx-auto space-y-4">
                {/* Date Separator */}
                <div className="text-center">
                  <span className="bg-white px-3 py-1 rounded-full text-xs text-gray-500 shadow-sm">
                    {new Date().toLocaleDateString('th-TH', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </span>
                </div>

                {selectedChat.messages.map((message, index) => (
                  <div key={message.id}>
                    {/* Time separator if significant time gap (checking with next message since order is reversed) */}
                    {index < selectedChat.messages.length - 1 && new Date(selectedChat.messages[index + 1].timestamp).getTime() - new Date(message.timestamp).getTime() > 300000 && (
                      <div className="text-center my-4">
                        <span className="bg-white px-2 py-1 rounded text-xs text-gray-500">
                          {new Date(message.timestamp).toLocaleTimeString('th-TH', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </span>
                      </div>
                    )}
                    
                    <ChatBubble
                      message={{
                        id: message.id,
                        text: message.content?.text || '',
                        senderId: message.senderId,
                        senderName: message.senderId === user.uid ? 'คุณ' : 'ผู้ขาย',
                        timestamp: message.timestamp,
                        type: (message.type === 'offer' ? 'offer' : 'text') as 'text' | 'offer',
                        offerPrice: message.content?.offer?.offerPrice,
                        productPrice: message.content?.offer?.originalPrice,
                        read: message.read
                      }}
                      isOwn={message.senderId === user.uid}
                      showAvatar={true}
                      currentUserId={user.uid}
                      onCounterOffer={() => setShowOfferModal(true)}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Message Input - เหมือน Line */}
            <div className="bg-white border-t border-gray-200 p-4">
              <div className="max-w-4xl mx-auto">
                <div className="flex items-end gap-3">
                  {/* Attachment Button */}
                  <button className="p-2 hover:bg-gray-100 rounded-full transition-colors" title="แนบไฟล์">
                    <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"/>
                    </svg>
                  </button>
                  
                  {/* Message Input */}
                  <div className="flex-1 bg-gray-100 rounded-2xl px-4 py-2">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                      placeholder="พิมพ์ข้อความ..."
                      className="w-full bg-transparent border-none outline-none resize-none text-gray-900 placeholder-gray-500"
                    />
                  </div>
                  
                  {/* Emoji Button */}
                  <button className="p-2 hover:bg-gray-100 rounded-full transition-colors" title="อีโมจิ">
                    <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                  </button>
                  
                  {/* Send Button */}
                  <button
                    onClick={sendMessage}
                    disabled={!newMessage.trim()}
                    className={`p-3 rounded-full transition-all ${
                      newMessage.trim() 
                        ? 'bg-blue-500 hover:bg-blue-600 text-white' 
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                    title="ส่งข้อความ"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <svg className="w-20 h-20 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
              </svg>
              <h3 className="text-lg font-medium text-gray-600 mb-2">เลือกแชทเพื่อเริ่มสนทนา</h3>
              <p className="text-gray-500">เลือกสินค้าจากรายการด้านซ้ายเพื่อเริ่มการสนทนา</p>
            </div>
          </div>
        )}
      </div>

      {/* Counter Offer Modal */}
      {showOfferModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">เสนอราคาใหม่</h3>
              <button
                onClick={() => {
                  setShowOfferModal(false);
                  setOfferPrice('');
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ราคาที่เสนอ (บาท)
              </label>
              <input
                type="number"
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                placeholder="กรอกราคาที่ต้องการเสนอ"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="0"
                step="1"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowOfferModal(false);
                  setOfferPrice('');
                }}
                className="flex-1 px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
              >
                ยกเลิก
              </button>
              <button
                onClick={sendCounterOffer}
                disabled={!offerPrice || (typeof offerPrice === 'string' && parseFloat(offerPrice) <= 0)}
                className={`flex-1 px-4 py-2 rounded-lg transition-colors ${
                  offerPrice && typeof offerPrice === 'string' && parseFloat(offerPrice) > 0
                    ? 'bg-green-500 hover:bg-green-600 text-white'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                ส่งราคา
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </div>
  );
}
