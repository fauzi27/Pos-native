export type UserRole = 'admin' | 'kasir';

export type AuthProviderType = 'password' | 'google';

export interface AuthSession {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  ownerId: string;
  provider: AuthProviderType;
  photoUrl?: string;
}

export interface BusinessProfile {
  ownerId: string;
  name: string;
  address: string;
  email: string;
  googleEmail?: string;
  photoUrl?: string;
  joinedAt: number;
}

export interface StaffAccount {
  uid: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  ownerId: string;
  joinedAt: number;
}

export interface CategoryItem {
  uid: string;
  id: string;
  name: string;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  icon: string;
  color: string;
  stock: number;
  favorite: boolean;
  image?: string;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  isManual: boolean;
}

export type PaymentMethod = 'TUNAI' | 'QRIS' | 'HUTANG';

export interface TransactionRecord {
  id: string;
  buyer: string;
  items: CartItem[];
  total: number;
  method: PaymentMethod;
  paid: number;
  change: number;
  remaining: number;
  timestamp: number;
  date: string;
  operatorName: string;
  operatorUid: string;
  operatorRole: UserRole;
  updatedAt?: number;
}

export type MenuSortMode = 'default' | 'name_asc' | 'price_high' | 'price_low' | 'stock_low' | 'stock_high';

export type ReportFilterMode = 'today' | 'yesterday' | '7days' | 'month' | 'custom' | 'all';

export type QueryFilterMode = 'none' | 'top_menus' | 'top_hutang' | 'pelanggan_setia';

export type ViewId =
  | 'view-lobby'
  | 'view-cashier'
  | 'view-stock'
  | 'view-database'
  | 'view-table'
  | 'view-calculator'
  | 'view-admin'
  | 'view-settings'
  | 'view-studio';

export interface ThemeElementConfig {
  type: 'bg' | 'title' | 'button';
  colorHex: string;
  text?: string;
  icon?: string;
  bgImage?: string;
}

export type ThemeConfig = Record<string, ThemeElementConfig>;

export interface ManualSessionItem {
  id: string;
  name: string;
  price: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: number;
}
