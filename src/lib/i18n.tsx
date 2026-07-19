import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'en' | 'my';

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Navigation / Shared
    'brand.title': 'scanme Cafe & Dining',
    'lang.english': 'English',
    'lang.myanmar': 'မြန်မာ',
    'role.super_admin': 'Super Admin',
    'role.brand_admin': 'Brand Admin',
    'role.branch_manager': 'Branch Manager',
    'role.cashier_waiter': 'Cashier / Waiter',
    'role.kitchen_staff': 'Kitchen Staff',
    'btn.logout': 'Sign Out',
    'btn.login': 'Sign In',
    'btn.cancel': 'Cancel',
    'btn.confirm': 'Confirm',
    'currency.symbol': 'MMK',

    // Customer App
    'cust.welcome': 'Welcome to Table',
    'cust.tagline': 'Bilingual Smart Self-Ordering',
    'cust.add_cart': 'Add to Cart',
    'cust.sold_out': 'Sold Out',
    'cust.cart': 'Your Shared Cart',
    'cust.empty_cart': 'Your cart is empty. Scan items to add!',
    'cust.notes_placeholder': 'Add cooking notes (e.g., less sugar, no chili)...',
    'cust.total': 'Total',
    'cust.order_now': 'Send Order to Kitchen',
    'cust.ordering': 'Placing your order...',
    'cust.order_success': 'Order placed successfully! The kitchen is preparing.',
    'cust.summon_waiter': 'Summon Waiter',
    'cust.summon_prompt': 'Choose assistance type:',
    'cust.summon.water': 'Refill Tea / Water',
    'cust.summon.tissue': 'Need Tissue',
    'cust.summon.bill': 'Request Bill / Checkout',
    'cust.summon.waiter': 'Call Waiter',
    'cust.summon.sent': 'Waiter summoned! Staff will be with you shortly.',
    'cust.shaky_net_msg': 'Offline? No worries. We keep your cart saved locally.',
    'cust.active_users': 'users currently editing this cart',
    'cust.track_orders': 'Live Order Tracking',
    'cust.no_orders': 'No orders placed yet in this session.',
    'cust.order_id': 'Order ID',
    'cust.status.pending': 'Kitchen Queue',
    'cust.status.preparing': 'Cooking / Preparing',
    'cust.status.completed': 'Served & Completed',
    'cust.status.cancelled': 'Cancelled',
    'cust.track_orders_subtitle': 'Real-time kitchen progress updates',
    'cust.item_preparing': 'Preparing',
    'cust.item_pending': 'Queued',
    'cust.item_done': 'Ready',

    // KDS App
    'kds.title': 'Kitchen Display System (KDS)',
    'kds.active_orders': 'Active KDS Orders',
    'kds.high_density_mode': 'High Density Tablet View',
    'kds.sound_test': 'Sound Test',
    'kds.table': 'Table',
    'kds.status.pending': 'Pending',
    'kds.status.preparing': 'Preparing',
    'kds.status.completed': 'Completed',
    'kds.status.cancelled': 'Cancelled',
    'kds.item.pending': 'Pending',
    'kds.item.preparing': 'Preparing',
    'kds.item.done': 'Ready',
    'kds.btn.prepare': 'Prepare',
    'kds.btn.ready': 'Set Ready',
    'kds.btn.complete': 'Complete Order',

    // Cashier App
    'cash.title': 'Cashier Terminal & Billing',
    'cash.unpaid_orders': 'Unpaid Orders',
    'cash.btn.pay': 'Process Bill (Cash/KBZPay)',
    'cash.print_receipt': 'Print Receipt',
    'cash.table_sessions': 'Active Table QR Sessions',
    'cash.btn.clear_session': 'Clear Session (Invalidate QR)',
    'cash.btn.generate_qr': 'Generate QR',
    'cash.receipt.title': 'SCANME CAFE & DINING',
    'cash.receipt.tax': 'Service Tax (5%)',
    'cash.receipt.grand': 'Grand Total',
    'cash.receipt.footer': 'Thank you! Please visit us again.',

    // Admin Dashboard
    'adm.title': 'Brand Administration Portal',
    'adm.analytics': 'Sales Dashboard & Insights',
    'adm.total_sales': 'Total Sales (Paid)',
    'adm.order_distribution': 'Order Distribution',
    'adm.best_sellers': 'Top 5 Best-Selling Dishes',
    'adm.sold': 'sold',
    'adm.menu_management': 'Branch Menu Controller',
    'adm.toggle_availability': 'Toggle Sold Out status for this branch',
    'adm.products': 'Master Products List',
    'adm.bilingual': 'Bilingual Names Enabled (English & Myanmar)',

    // Staff Login
    'login.title': 'SME Staff Portal',
    'login.desc': 'Multi-Tenant Restaurant SaaS Login',
    'login.email': 'Email address',
    'login.password': 'Password',
    'login.error': 'Invalid credentials. Please use seeded accounts for demo.'
  },
  my: {
    // Navigation / Shared
    'brand.title': 'scanme ကဖေးနှင့် စားသောက်ဆိုင်',
    'lang.english': 'English',
    'lang.myanmar': 'မြန်မာ',
    'role.super_admin': 'အထူးအုပ်ချုပ်သူ',
    'role.brand_admin': 'အမှတ်တံဆိပ် အုပ်ချုပ်သူ',
    'role.branch_manager': 'ဆိုင်ခွဲမန်နေဂျာ',
    'role.cashier_waiter': 'ငွေကိုင် / စားပွဲထိုး',
    'role.kitchen_staff': 'မီးဖိုချောင်ဝန်ထမ်း',
    'btn.logout': 'ထွက်မည်',
    'btn.login': 'ဝင်မည်',
    'btn.cancel': 'ပယ်ဖျက်',
    'btn.confirm': 'အတည်ပြု',
    'currency.symbol': 'ကျပ်',

    // Customer App
    'cust.welcome': 'ဝိုင်းနံပါတ် သို့ ကြိုဆိုပါသည်',
    'cust.tagline': 'မြန်မာ-အင်္ဂလိပ် နှစ်ဘာသာသုံး စမတ်စားပွဲမှာယူမှုစနစ်',
    'cust.add_cart': 'ခြင်းတောင်းထဲထည့်မည်',
    'cust.sold_out': 'ကုန်သွားပါပြီ',
    'cust.cart': 'ဝိုင်းအဖွဲ့ဝင်များ၏ ခြင်းတောင်း',
    'cust.empty_cart': 'ခြင်းတောင်းထဲတွင် မည်သည့်ပစ္စည်းမှ မရှိသေးပါ။ စားစရာများကို ရွေးချယ်ထည့်သွင်းပါ!',
    'cust.notes_placeholder': 'ချက်ပြုတ်မှုဆိုင်ရာ မှတ်ချက် (ဥပမာ- အချိုလျှော့၊ ငရုတ်သီးမထည့်ဘဲ)...',
    'cust.total': 'စုစုပေါင်း',
    'cust.order_now': 'မီးဖိုချောင်သို့ အော်ဒါပို့မည်',
    'cust.ordering': 'အော်ဒါ ပို့နေပါသည်...',
    'cust.order_success': 'အော်ဒါမှာယူမှု အောင်မြင်ပါသည်။ မီးဖိုချောင်မှ ပြင်ဆင်နေပါပြီ။',
    'cust.summon_waiter': 'စားပွဲထိုးခေါ်မည်',
    'cust.summon_prompt': 'မည်သည့်အကူအညီ လိုအပ်ပါသလဲ -',
    'cust.summon.water': 'ရေနွေးကြမ်း / ရေသန့် ဖြည့်ပေးရန်',
    'cust.summon.tissue': 'တစ်ရှူးလိုအပ်သည်',
    'cust.summon.bill': 'ရှင်းတမ်းတောင်းမည် / ငွေရှင်းမည်',
    'cust.summon.waiter': 'စားပွဲထိုး ခေါ်ဆိုရန်',
    'cust.summon.sent': 'စားပွဲထိုး ခေါ်ဆိုမှု အောင်မြင်ပါသည်။ ခေတ္တစောင့်ဆိုင်းပေးပါ။',
    'cust.shaky_net_msg': 'အင်တာနက် လိုင်းနှေးနေပါသလား? စိတ်မပူပါနှင့်။ သင့်ခြင်းတောင်းကို သိမ်းဆည်းပေးထားပါသည်။',
    'cust.active_users': 'ဦး လက်ရှိတွင် ဤခြင်းတောင်းကို ပြင်ဆင်နေပါသည်',
    'cust.track_orders': 'အော်ဒါ အခြေအနေ စောင့်ကြည့်ရန်',
    'cust.no_orders': 'ဤဝိုင်းတွင် စားစရာမှာယူထားခြင်း မရှိသေးပါ။',
    'cust.order_id': 'အော်ဒါနံပါတ်',
    'cust.status.pending': 'မီးဖိုချောင်အလှည့်စောင့်ဆိုင်းဆဲ',
    'cust.status.preparing': 'ချက်ပြုတ်/ပြင်ဆင်နေဆဲ',
    'cust.status.completed': 'ပွဲတော်တည်ပြီး/ပြီးစီး',
    'cust.status.cancelled': 'ပယ်ဖျက်လိုက်သည်',
    'cust.track_orders_subtitle': 'မီးဖိုချောင်မှ ပြင်ဆင်နေမှု အချိန်နှင့်တပြေးညီ ကြည့်ရှုရန်',
    'cust.item_preparing': 'ချက်ပြုတ်နေသည်',
    'cust.item_pending': 'စောင့်ဆိုင်းဆဲ',
    'cust.item_done': 'ရပါပြီ',

    // KDS App
    'kds.title': 'မီးဖိုချောင် အော်ဒါစနစ် (KDS)',
    'kds.active_orders': 'ပြင်ဆင်ရမည့် အော်ဒါများ',
    'kds.high_density_mode': 'တက်ဘလက် မြင်ကွင်းကျယ်စနစ်',
    'kds.sound_test': 'အသံစမ်းသပ်ရန်',
    'kds.table': 'ဝိုင်း',
    'kds.status.pending': 'စောင့်ဆိုင်းဆဲ',
    'kds.status.preparing': 'ပြင်ဆင်နေဆဲ',
    'kds.status.completed': 'ပြီးစီး',
    'kds.status.cancelled': 'ပယ်ဖျက်',
    'kds.item.pending': 'မစရသေး',
    'kds.item.preparing': 'ပြင်ဆင်ဆဲ',
    'kds.item.done': 'ပြီးပါပြီ',
    'kds.btn.prepare': 'ချက်ပြုတ်မည်',
    'kds.btn.ready': 'ပြီးစီးပြီဟု သတ်မှတ်မည်',
    'kds.btn.complete': 'အော်ဒါတစ်ခုလုံး ပြီးစီးပြီ',

    // Cashier App
    'cash.title': 'ငွေကိုင် ရှင်းတမ်းစနစ်',
    'cash.unpaid_orders': 'ငွေမရှင်းရသေးသော အော်ဒါများ',
    'cash.btn.pay': 'ငွေရှင်းမည် (ငွေသား / KBZPay)',
    'cash.print_receipt': 'ဘေလ်စာရွက် ထုတ်မည်',
    'cash.table_sessions': 'စားပွဲဝိုင်း QR ကုဒ်စနစ်များ',
    'cash.btn.clear_session': 'ဝိုင်းရှင်းမည် (QR ကုဒ် အဟောင်း ပယ်ဖျက်မည်)',
    'cash.btn.generate_qr': 'QR ကုဒ် အသစ်ထုတ်မည်',
    'cash.receipt.title': 'တော်ဝင် လက်ဖက်ရည်နှင့် မြန်မာ့ရိုးရာ အစားအစာ',
    'cash.receipt.tax': 'ဝန်ဆောင်ခခွန် (၅%)',
    'cash.receipt.grand': 'ပေးချေရမည့် စုစုပေါင်း',
    'cash.receipt.footer': 'ကျေးဇူးတင်ရှိပါသည်။ နောက်တခေါက် ထပ်မံကြွရောက်ရန် ဖိတ်ခေါ်အပ်ပါသည်။',

    // Admin Dashboard
    'adm.title': 'စီမံခန့်ခွဲမှု ပေါ်တယ်',
    'adm.analytics': 'အရောင်းစာရင်းဇယား ဝစ်ဂျတ်များ',
    'adm.total_sales': 'စုစုပေါင်း အရောင်းဝင်ငွေ (ငွေရှင်းပြီး)',
    'adm.order_distribution': 'အော်ဒါ အခြေအနေ ဖြန့်ကျက်မှု',
    'adm.best_sellers': 'အရောင်းရဆုံး အစားအစာ ထိပ်တန်း ၅ မျိုး',
    'adm.sold': 'ခု ရောင်းချပြီး',
    'adm.menu_management': 'ဆိုင်ခွဲ စားသောက်ဖွယ်ရာ ထိန်းချုပ်မှု',
    'adm.toggle_availability': 'ဆိုင်ခွဲအလိုက် ရောင်းချနိုင်မှု အဖွင့်/အပိတ်',
    'adm.products': 'ပင်မ စားသောက်ဖွယ်ရာ စာရင်း',
    'adm.bilingual': 'နှစ်ဘာသာစနစ် အသုံးပြုနေသည် (မြန်မာ/အင်္ဂလိပ်)',

    // Staff Login
    'login.title': 'ဝန်ထမ်းများ ဝင်ရောက်ရန်',
    'login.desc': 'SaaS စားသောက်ဆိုင် ဝန်ထမ်းအကောင့်ဖြင့် ဝင်ရန်',
    'login.email': 'အီးမေးလ် လိပ်စာ',
    'login.password': 'လျှို့ဝှက်နံပါတ်',
    'login.error': 'အီးမေးလ် သို့မဟုတ် လျှို့ဝှက်နံပါတ် မှားယွင်းနေပါသည်။'
  }
};

interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('saas_locale');
    return (saved === 'my' || saved === 'en') ? saved : 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('saas_locale', lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useTranslation must be used within an I18nProvider');
  }
  return context;
}
