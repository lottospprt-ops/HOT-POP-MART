import React from 'react';
import { motion } from 'framer-motion';

interface Message {
  id: string;
  text?: string;
  senderId: string;
  senderName: string;
  timestamp: any;
  type?: 'text' | 'offer';
  offerPrice?: number;
  productPrice?: number;
  read?: boolean;
}

interface ChatBubbleProps {
  message: Message;
  isOwn: boolean;
  showAvatar: boolean;
  currentUserId: string;
  onCounterOffer?: () => void;
}

export default function ChatBubble({ message, isOwn, showAvatar, currentUserId, onCounterOffer }: ChatBubbleProps) {
  const formatTime = (timestamp: any) => {
    if (!timestamp) return '';
    
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('th-TH').format(price) + ' ฿';
  };

  const renderMessageContent = () => {
    if (message.type === 'offer' && message.offerPrice) {
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
            </svg>
            <span className="font-medium">เสนอราคา</span>
          </div>
          
          <div className="border-t border-blue-400 pt-3 space-y-2">
            <div className="flex justify-between items-center">
              <span className={`text-sm ${isOwn ? 'text-blue-100' : 'text-gray-600'}`}>ราคาเสนอ:</span>
              <span className={`font-bold text-lg ${isOwn ? 'text-yellow-300' : 'text-green-600'}`}>
                {formatPrice(message.offerPrice)}
              </span>
            </div>
            
            {message.productPrice && (
              <div className="flex justify-between items-center">
                <span className={`text-sm ${isOwn ? 'text-blue-100' : 'text-gray-600'}`}>ราคาต้นฉบับ:</span>
                <span className={`text-sm line-through ${isOwn ? 'text-blue-200' : 'text-gray-500'}`}>
                  {formatPrice(message.productPrice)}
                </span>
              </div>
            )}
          </div>

          {message.text && (
            <div className="border-t border-blue-400 pt-3">
              <p className={`text-sm ${isOwn ? 'text-white' : 'text-gray-800'}`}>{message.text}</p>
            </div>
          )}

          {!isOwn && (
            <div className="border-t border-gray-200 pt-3 flex flex-col gap-2">
              <div className="flex gap-2">
                <button className="flex-1 px-3 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600 transition-colors">
                  ยอมรับ
                </button>
                <button 
                  onClick={onCounterOffer}
                  className="flex-1 px-3 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors"
                >
                  เสนอราคาใหม่
                </button>
              </div>
              <button className="w-full px-3 py-2 bg-gray-500 text-white rounded-lg text-sm font-medium hover:bg-gray-600 transition-colors">
                ปฏิเสธ
              </button>
            </div>
          )}
        </div>
      );
    }

    return <p className="whitespace-pre-wrap break-words">{message.text}</p>;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex gap-3 mb-4 ${isOwn ? 'justify-end' : 'justify-start'}`}
    >
      {/* Avatar */}
      {!isOwn && showAvatar && (
        <div className="w-8 h-8 rounded-full bg-gray-300 flex-shrink-0 flex items-center justify-center">
          <span className="text-xs font-medium text-gray-600">
            {message.senderName?.charAt(0)?.toUpperCase() || 'U'}
          </span>
        </div>
      )}
      
      {/* Message */}
      <div className={`flex flex-col max-w-xs md:max-w-md ${isOwn ? 'items-end' : 'items-start'}`}>
        {/* Sender name for received messages */}
        {!isOwn && showAvatar && (
          <span className="text-xs text-gray-500 mb-1 px-1">
            {message.senderName}
          </span>
        )}
        
        {/* Message bubble */}
        <div
          className={`px-4 py-2 rounded-2xl shadow-sm ${
            isOwn
              ? 'bg-blue-500 text-white rounded-br-md'
              : 'bg-white border border-gray-200 text-gray-800 rounded-bl-md'
          }`}
        >
          {renderMessageContent()}
        </div>
        
        {/* Time and read status */}
        <div className={`flex items-center gap-2 mt-1 px-1 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
          <span className="text-xs text-gray-400">
            {formatTime(message.timestamp)}
          </span>
          {isOwn && (
            <div className="flex items-center">
              {message.read ? (
                <svg className="w-3 h-3 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-3 h-3 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export { ChatBubble };