export type UserRole = 'buyer' | 'seller' | 'premium_buyer' | 'premium_seller' | 'moderator' | 'admin';
export type UserType = 'buyer' | 'seller' | 'both';

export interface RolePermissions {
  canAccessAdmin: boolean;
  canModerateContent: boolean;
  canManageUsers: boolean;
  canViewAnalytics: boolean;
  canCreateListings: boolean;
  canPurchase: boolean;
  canChat: boolean;
  maxListings: number;
  maxImages: number;
  canUseAdvancedFeatures: boolean;
  requiresVerification: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  buyer: {
    canAccessAdmin: false,
    canModerateContent: false,
    canManageUsers: false,
    canViewAnalytics: false,
    canCreateListings: false,
    canPurchase: true,
    canChat: true,
    maxListings: 0,
    maxImages: 0,
    canUseAdvancedFeatures: false,
    requiresVerification: false
  },
  seller: {
    canAccessAdmin: false,
    canModerateContent: false,
    canManageUsers: false,
    canViewAnalytics: false,
    canCreateListings: true,
    canPurchase: false,
    canChat: true,
    maxListings: 10,
    maxImages: 5,
    canUseAdvancedFeatures: false,
    requiresVerification: true
  },
  premium_buyer: {
    canAccessAdmin: false,
    canModerateContent: false,
    canManageUsers: false,
    canViewAnalytics: false,
    canCreateListings: false,
    canPurchase: true,
    canChat: true,
    maxListings: 0,
    maxImages: 0,
    canUseAdvancedFeatures: true,
    requiresVerification: false
  },
  premium_seller: {
    canAccessAdmin: false,
    canModerateContent: false,
    canManageUsers: false,
    canViewAnalytics: false,
    canCreateListings: true,
    canPurchase: false,
    canChat: true,
    maxListings: 50,
    maxImages: 10,
    canUseAdvancedFeatures: true,
    requiresVerification: true
  },
  moderator: {
    canAccessAdmin: true,
    canModerateContent: true,
    canManageUsers: false,
    canViewAnalytics: true,
    canCreateListings: true,
    canPurchase: true,
    canChat: true,
    maxListings: 100,
    maxImages: 15,
    canUseAdvancedFeatures: true,
    requiresVerification: false
  },
  admin: {
    canAccessAdmin: true,
    canModerateContent: true,
    canManageUsers: true,
    canViewAnalytics: true,
    canCreateListings: true,
    canPurchase: true,
    canChat: true,
    maxListings: -1,
    maxImages: -1,
    canUseAdvancedFeatures: true,
    requiresVerification: false
  }
};

export const hasPermission = (userRole: UserRole, permission: keyof RolePermissions): boolean => {
  return ROLE_PERMISSIONS[userRole][permission] as boolean;
};

export const getRolePermissions = (userRole: UserRole): RolePermissions => {
  return ROLE_PERMISSIONS[userRole];
};

export const canAccessAdminPanel = (userRole: UserRole): boolean => {
  return hasPermission(userRole, 'canAccessAdmin');
};

export const getRoleBadge = (userRole: UserRole): { text: string; color: string } => {
  switch (userRole) {
    case 'admin':
      return { text: 'แอดมิน', color: 'bg-red-500 text-white' };
    case 'moderator':
      return { text: 'ผู้ดูแล', color: 'bg-blue-500 text-white' };
    case 'premium_seller':
      return { text: 'ผู้ขายพรีเมียม', color: 'bg-yellow-500 text-white' };
    case 'premium_buyer':
      return { text: 'ผู้ซื้อพรีเมียม', color: 'bg-purple-500 text-white' };
    case 'seller':
      return { text: 'ผู้ขาย', color: 'bg-green-500 text-white' };
    case 'buyer':
      return { text: 'ผู้ซื้อ', color: 'bg-blue-400 text-white' };
    default:
      return { text: 'สมาชิก', color: 'bg-gray-500 text-white' };
  }
};

// Helper functions for role checking
export const canCreateListings = (userRole: UserRole): boolean => {
  return hasPermission(userRole, 'canCreateListings');
};

export const canPurchase = (userRole: UserRole): boolean => {
  return hasPermission(userRole, 'canPurchase');
};

export const isSeller = (userRole: UserRole): boolean => {
  return userRole === 'seller' || userRole === 'premium_seller';
};

export const isBuyer = (userRole: UserRole): boolean => {
  return userRole === 'buyer' || userRole === 'premium_buyer';
};

export const isPremium = (userRole: UserRole): boolean => {
  return userRole === 'premium_seller' || userRole === 'premium_buyer';
};

export const requiresVerification = (userRole: UserRole): boolean => {
  return hasPermission(userRole, 'requiresVerification');
};