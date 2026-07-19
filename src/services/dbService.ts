import { v4 as uuidv4 } from 'uuid';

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

export interface Tenant {
  id: string;
  name: string;
  createdAt: string;
  descriptionEn?: string;
  descriptionMy?: string;
  phone?: string;
  email?: string;
}

export interface Branch {
  id: string;
  tenantId: string;
  name: string;
  address: string;
  createdAt: string;
  brandName?: string;
  brandInfo?: string;
}

export interface Table {
  id: string;
  branchId: string;
  tenantId: string;
  number: string;
  seats: number;
  activeSessionToken: string | null;
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  tenantId: string | null;
  branchId: string | null;
  createdAt: string;
}

export interface Product {
  id: string;
  tenantId: string;
  nameEn: string;
  nameMy: string;
  descEn: string;
  descMy: string;
  image: string;
  category: string;
  basePrice: number;
  createdAt: string;
}

export interface BranchProduct {
  id: string;
  branchId: string;
  tenantId: string;
  productId: string;
  price: number;
  isSoldOut: boolean;
  updatedAt: string;
}

export interface Category {
  id: string;
  nameEn: string;
  nameMy: string;
  tenantId: string;
  createdAt: string;
}

export interface Order {
  id: string;
  branchId: string;
  tenantId: string;
  tableId: string;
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
  createdAt: string;
}

// Memory Database
class MemoryDatabase {
  public tenants: Tenant[] = [];
  public branches: Branch[] = [];
  public tables: Table[] = [];
  public users: User[] = [];
  public products: Product[] = [];
  public branchProducts: BranchProduct[] = [];
  public orders: Order[] = [];
  public categories: Category[] = [];

  constructor() {
    this.seed();
  }

  private seed() {
    // Seed Tenant
    const tenantId = 'tenant-royal-tea';
    this.tenants.push({
      id: tenantId,
      name: 'scanme Cafe & Dining',
      createdAt: new Date().toISOString(),
    });

    // Seed Categories
    this.categories.push(
      { id: 'cat-main-course', nameEn: 'Main Course', nameMy: 'အဓိကဟင်းလျာများ', tenantId, createdAt: new Date().toISOString() },
      { id: 'cat-beverages', nameEn: 'Beverages', nameMy: 'ဖျော်ရည်များ', tenantId, createdAt: new Date().toISOString() },
      { id: 'cat-dim-sum', nameEn: 'Dim Sum', nameMy: 'ဒင်ဆမ်း', tenantId, createdAt: new Date().toISOString() },
      { id: 'cat-desserts', nameEn: 'Desserts', nameMy: 'အချိုပွဲများ', tenantId, createdAt: new Date().toISOString() },
      { id: 'cat-snacks', nameEn: 'Salads & Snacks', nameMy: 'အသုပ်နှင့် အဆာပြေ', tenantId, createdAt: new Date().toISOString() }
    );

    // Seed Branches
    const branch1Id = 'branch-yangon-downtown';
    const branch2Id = 'branch-mandalay-hill';
    this.branches.push({
      id: branch1Id,
      tenantId,
      name: 'Yangon Downtown Outlet',
      address: 'No. 123 Anawrahta Road, Latha Township, Yangon',
      createdAt: new Date().toISOString(),
    });
    this.branches.push({
      id: branch2Id,
      tenantId,
      name: 'Mandalay Hill Outlet',
      address: 'No. 45 Mandalay Palace Road, Mandalay',
      createdAt: new Date().toISOString(),
    });

    // Seed Tables for Branch 1
    for (let i = 1; i <= 8; i++) {
      this.tables.push({
        id: `table-ygn-${i}`,
        branchId: branch1Id,
        tenantId,
        number: `${i}`,
        seats: i % 2 === 0 ? 4 : 2,
        activeSessionToken: null,
        createdAt: new Date().toISOString(),
      });
    }

    // Seed Tables for Branch 2
    for (let i = 1; i <= 5; i++) {
      this.tables.push({
        id: `table-mdy-${i}`,
        branchId: branch2Id,
        tenantId,
        number: `${i}`,
        seats: 4,
        activeSessionToken: null,
        createdAt: new Date().toISOString(),
      });
    }

    // Seed Staff Users
    this.users.push({
      id: 'user-superadmin',
      email: 'admin@saas.com',
      passwordHash: 'password123', // Clean text for demo/dev purposes
      name: 'Super Admin',
      role: UserRole.SUPER_ADMIN,
      tenantId: null,
      branchId: null,
      createdAt: new Date().toISOString(),
    });

    this.users.push({
      id: 'user-brand-admin',
      email: 'brand@scanme.com',
      passwordHash: 'password123',
      name: 'Daw Aye Aye (Brand Admin)',
      role: UserRole.BRAND_ADMIN,
      tenantId,
      branchId: null,
      createdAt: new Date().toISOString(),
    });

    this.users.push({
      id: 'user-branch-manager',
      email: 'manager1@scanme.com',
      passwordHash: 'password123',
      name: 'U Kyaw Swar (Branch Manager)',
      role: UserRole.BRANCH_MANAGER,
      tenantId,
      branchId: branch1Id,
      createdAt: new Date().toISOString(),
    });

    this.users.push({
      id: 'user-cashier',
      email: 'cashier1@scanme.com',
      passwordHash: 'password123',
      name: 'Ma Thida (Cashier / Waiter)',
      role: UserRole.CASHIER_WAITER,
      tenantId,
      branchId: branch1Id,
      createdAt: new Date().toISOString(),
    });

    this.users.push({
      id: 'user-kitchen',
      email: 'kitchen1@scanme.com',
      passwordHash: 'password123',
      name: 'Ko Min Min (Kitchen Chief)',
      role: UserRole.KITCHEN_STAFF,
      tenantId,
      branchId: branch1Id,
      createdAt: new Date().toISOString(),
    });

    // Seed Products
    const productsSeed = [
      {
        id: 'prod-tea-leaf-salad',
        nameEn: 'Royal Tea Leaf Salad (Laphet Thoke)',
        nameMy: 'လက်ဖက်သုပ် (အထူးရှယ်)',
        descEn: 'Traditional fermented Myanmar tea leaves mixed with crispy beans, garlic, chili, and toasted sesame.',
        descMy: 'ရိုးရာနည်းစနစ်တကျ နှပ်ထားသော လက်ဖက်ညွန့်၊ ကြွပ်ကြွပ်ရွရွ အကြော်စုံ၊ ကြက်သွန်ဖြူ၊ ငရုတ်သီးတို့ဖြင့် သုပ်ထားသော လက်ဖက်သုပ်။',
        image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&auto=format&fit=crop&q=60',
        category: 'Salads & Snacks',
        basePrice: 3500,
      },
      {
        id: 'prod-mohinga',
        nameEn: 'Traditional Yangon Mohinga',
        nameMy: 'ရန်ကုန်မုန့်ဟင်းခါး',
        descEn: 'The quintessential Myanmar breakfast. Rice noodles served in a rich fish broth flavored with lemongrass and garlic.',
        descMy: 'ငါးခူ၊ ငါးရံ့တို့ဖြင့် ချက်ထားသော ဟင်းရည်ပျစ်ပျစ်၊ သန့်ရှင်းလတ်ဆတ်သော မုန့်ဖတ်တို့ဖြင့် တွဲဖက်ထားသည့် ရိုးရာမုန့်ဟင်းခါး။',
        image: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=400&auto=format&fit=crop&q=60',
        category: 'Main Course',
        basePrice: 2800,
      },
      {
        id: 'prod-royal-milk-tea',
        nameEn: 'Royal Sweet Milk Tea',
        nameMy: 'ရွှေလက်ဖက်ရည် (ချိုဆိမ့်)',
        descEn: 'Authentic brewed Myanmar black tea blended with condensed milk and evaporated milk (Cho Seint flavor).',
        descMy: 'စစ်မှန်သော ကုန်းမြင့်လက်ဖက်ခြောက်ကို ချက်ပြီး နို့ဆီ၊ နို့စိမ်းတို့ဖြင့် ချိုချိုဆိမ့်ဆိမ့် ဖျော်စပ်ထားသော လက်ဖက်ရည်။',
        image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=400&auto=format&fit=crop&q=60',
        category: 'Beverages',
        basePrice: 1800,
      },
      {
        id: 'prod-steamed-dumplings',
        nameEn: 'Steamed Pork Dumpling (4pcs)',
        nameMy: 'ဝက်သားပေါင်းစီမံ (၄ ခု)',
        descEn: 'Juicy steamed dumplings filled with seasoned pork and scallions, served with premium chili oil.',
        descMy: 'ဝက်သားအိအိနှင့် ကြက်သွန်မြိတ်တို့ကို စပ်စပ်လေးထည့်သွင်းဖော်စပ်ထားပြီး ကုန်းမြင့်ငရုတ်ဆီဖြင့် တွဲဖက်သုံးဆောင်ရန်။',
        image: 'https://images.unsplash.com/photo-1496116211227-7d3ccb8f4128?w=400&auto=format&fit=crop&q=60',
        category: 'Dim Sum',
        basePrice: 3200,
      },
      {
        id: 'prod-nan-gyi-thoke',
        nameEn: 'Nan Gyi Thoke (Chicken Rice Noodle Salad)',
        nameMy: 'နန်းကြီးသုပ် (ကြက်သား)',
        descEn: 'Thick round rice noodles mixed with rich chicken curry gravy, roasted chickpea flour, and fresh onion.',
        descMy: 'ဆန်လုံးကြီးကြီး နန်းကြီးဖတ်ကို ကြက်သားဟင်းအနှစ်၊ ပဲမှုန့်မွှေးမွှေးတို့ဖြင့် အချိုးကျသုပ်ထားသော နန်းကြီးသုပ်။',
        image: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&auto=format&fit=crop&q=60',
        category: 'Main Course',
        basePrice: 3000,
      }
    ];

    productsSeed.forEach((p) => {
      this.products.push({
        ...p,
        tenantId,
        createdAt: new Date().toISOString(),
      });

      // Map to BranchProducts for BOTH branches
      this.branchProducts.push({
        id: `bp-${branch1Id}-${p.id}`,
        branchId: branch1Id,
        tenantId,
        productId: p.id,
        price: p.basePrice,
        isSoldOut: p.id === 'prod-steamed-dumplings' ? true : false, // Demo a sold out item
        updatedAt: new Date().toISOString(),
      });

      this.branchProducts.push({
        id: `bp-${branch2Id}-${p.id}`,
        branchId: branch2Id,
        tenantId,
        productId: p.id,
        price: p.basePrice,
        isSoldOut: false,
        updatedAt: new Date().toISOString(),
      });
    });

    // Seed an initial Order
    const firstOrderId = 'order-demo-1';
    const firstOrder: Order = {
      id: firstOrderId,
      branchId: branch1Id,
      tenantId,
      tableId: 'table-ygn-2', // Table 2
      status: OrderStatus.PREPARING,
      paymentStatus: PaymentStatus.UNPAID,
      totalPrice: 4600,
      idempotencyKey: 'idemp-demo-key-1',
      createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15 mins ago
      items: [
        {
          id: 'item-demo-1',
          orderId: firstOrderId,
          productId: 'prod-royal-milk-tea',
          quantity: 1,
          price: 1800,
          notes: 'More sweet',
          status: ItemStatus.PREPARING,
          createdAt: new Date().toISOString(),
        },
        {
          id: 'item-demo-2',
          orderId: firstOrderId,
          productId: 'prod-mohinga',
          quantity: 1,
          price: 2800,
          notes: 'No coriander',
          status: ItemStatus.PENDING,
          createdAt: new Date().toISOString(),
        }
      ]
    };
    this.orders.push(firstOrder);
  }
}

export const dbInstance = new MemoryDatabase();
