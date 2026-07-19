export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  BRAND_ADMIN = 'BRAND_ADMIN',
  BRANCH_MANAGER = 'BRANCH_MANAGER',
  CASHIER_WAITER = 'CASHIER_WAITER',
  KITCHEN_STAFF = 'KITCHEN_STAFF',
}

export enum OrderStatus {
  PENDING = 'PENDING',
  PREPARING = 'PREPARING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum PaymentStatus {
  UNPAID = 'UNPAID',
  PAID = 'PAID',
}

export enum ItemStatus {
  PENDING = 'PENDING',
  PREPARING = 'PREPARING',
  DONE = 'DONE',
}

export interface MenuItem {
  id: string;
  productId: string;
  nameEn: string;
  nameMy: string;
  descEn: string;
  descMy: string;
  image: string;
  category: string;
  price: number;
  isSoldOut: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
  notes: string;
  nameEn: string;
  nameMy: string;
  price: number;
}

export interface Table {
  id: string;
  branchId: string;
  tenantId: string;
  number: string;
  seats: number;
  activeSessionToken: string | null;
}

export interface Order {
  id: string;
  branchId: string;
  tenantId: string;
  tableId: string;
  tableNumber?: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  totalPrice: number;
  idempotencyKey: string;
  createdAt: string;
  items: OrderItem[];
  sessionKey?: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  price: number;
  notes: string;
  status: ItemStatus;
  nameEn?: string;
  nameMy?: string;
}

export interface StaffUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  tenantId: string | null;
  branchId: string | null;
}

export interface Category {
  id: string;
  nameEn: string;
  nameMy: string;
  tenantId: string;
  createdAt: string;
}

