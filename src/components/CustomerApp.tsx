import { useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { v4 as uuidv4 } from 'uuid';
import { useTranslation } from '../lib/i18n.tsx';
import { MenuItem, CartItem, Order } from '../types.ts';
import LanguageSwitcher from './LanguageSwitcher.tsx';
import { Coffee, ShoppingBag, Send, AlertCircle, Users, BellRing, UtensilsCrossed, MessageSquarePlus, CupSoda, StickyNote, Receipt, UserRound } from 'lucide-react';
import { ScanMeLogo } from './ScanMeLogo.tsx';

interface CustomerAppProps {
  qrToken: string;
}

export default function CustomerApp({ qrToken }: CustomerAppProps) {
  const { t, language } = useTranslation();
  
  // Connection and Session States
  const [socket, setSocket] = useState<Socket | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [branchId, setBranchId] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [brandName, setBrandName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [tableId, setTableId] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [onlineUsers, setOnlineUsers] = useState(1);
  const [online, setOnline] = useState(true);

  // Menu and Cart States
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState<CartItem[]>([]);
  
  // UI Control States
  const [showCartDrawer, setShowCartDrawer] = useState(false);
  const [isOrdering, setIsOrdering] = useState(false);
  const [orderStatusMsg, setOrderStatusMsg] = useState<string | null>(null);
  const [showSummonModal, setShowSummonModal] = useState(false);
  const [summonSuccessMsg, setSummonSuccessMsg] = useState<string | null>(null);

  // Live Tracking States
  const [orders, setOrders] = useState<any[]>([]);
  const [showTracking, setShowTracking] = useState(false);

  const fetchActiveOrders = async () => {
    if (!qrToken) return;
    try {
      const res = await fetch(`/api/customer/orders?token=${encodeURIComponent(qrToken)}`);
      const data = await res.json();
      if (res.ok) {
        setOrders(data.orders || []);
      }
    } catch (err) {
      console.error('Failed to fetch active orders:', err);
    }
  };

  // 1. Fetch Menu & Bootstrap QR Table Session
  useEffect(() => {
    async function loadSession() {
      try {
        const res = await fetch(`/api/customer/menu?token=${encodeURIComponent(qrToken)}`);
        const data = await res.json();
        
        if (!res.ok) {
          throw new Error(data.error || 'Failed to authenticate QR session.');
        }

        setBranchId(data.branchId);
        setTenantId(data.tenantId);
        setBrandName(data.brandName || 'scanme Cafe & Dining');
        setBranchName(data.branchName || 'Yangon Downtown Outlet');
        setTableId(data.tableId);
        setTableNumber(data.tableNumber);
        setMenu(data.menu);

        // Extract unique categories safely
        const cats = ['All', ...Array.from(new Set(data.menu.map((item: MenuItem) => item.category).filter((c: any) => typeof c === 'string' && c.trim() !== ''))) as string[]];
        setCategories(cats);

        // Retrieve local storage cart if exists
        const cachedCart = localStorage.getItem(`saas_cart_${data.tableId}`);
        if (cachedCart) {
          setCart(JSON.parse(cachedCart));
        }

        // Fetch active orders for this table session
        try {
          const ordRes = await fetch(`/api/customer/orders?token=${encodeURIComponent(qrToken)}`);
          const ordData = await ordRes.json();
          if (ordRes.ok) {
            setOrders(ordData.orders || []);
          }
        } catch (err) {
          console.error('Failed to load active orders initially:', err);
        }

      } catch (err: any) {
        setSessionError(err.message);
      }
    }

    loadSession();
  }, [qrToken]);

  // 2. Setup Real-time WebSockets via Socket.io
  useEffect(() => {
    if (!tableId) return;

    const socketUrl = `${window.location.protocol}//${window.location.host}`;
    const newSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
    });

    setSocket(newSocket);

    // Join room on connect
    newSocket.on('connect', () => {
      setOnline(true);
      newSocket.emit('JOIN_TABLE', { token: qrToken });
    });

    newSocket.on('disconnect', () => {
      setOnline(false);
    });

    // Handle shared cart sync
    newSocket.on('SYNC_CART', (data) => {
      // Sync incoming cart state from other devices on the same table
      setCart(data.items);
      localStorage.setItem(`saas_cart_${tableId}`, JSON.stringify(data.items));
    });

    // Handle session kickout (Cashier closes or clears table session)
    newSocket.on('SESSION_KICK', () => {
      setSessionError('Session Expired: Table has been cleared by the cashier. Thank you for dining!');
      setCart([]);
      localStorage.removeItem(`saas_cart_${tableId}`);
      newSocket.disconnect();
    });

    newSocket.on('PAYMENT_CONFIRMED', () => {
      setOrderStatusMsg('Payment Confirmed! QR code deactivated.');
      fetchActiveOrders();
    });

    // Real-time Order Tracking socket listeners
    newSocket.on('TABLE_ORDER_STATUS', () => {
      fetchActiveOrders();
    });

    newSocket.on('ORDER_UPDATED', () => {
      fetchActiveOrders();
    });

    newSocket.on('NEW_ORDER', (data) => {
      if (data.tableId === tableId) {
        fetchActiveOrders();
      }
    });

    // Menu sold out updates in real-time
    newSocket.on('MENU_UPDATE', (data) => {
      setMenu(prev => prev.map(item => {
        if (item.productId === data.productId) {
          return { ...item, isSoldOut: data.isSoldOut };
        }
        return item;
      }));
    });

    return () => {
      newSocket.disconnect();
    };
  }, [tableId, qrToken]);

  // 3. Local Cart Mutation & Real-time Broadcast
  const syncCartWithServer = (updatedCart: CartItem[]) => {
    setCart(updatedCart);
    localStorage.setItem(`saas_cart_${tableId}`, JSON.stringify(updatedCart));
    
    if (socket && socket.connected) {
      socket.emit('UPDATE_CART', { items: updatedCart });
    }
  };

  const addToCart = (product: MenuItem) => {
    if (product.isSoldOut) return;

    const existing = cart.find(i => i.productId === product.productId);
    let updated: CartItem[];

    if (existing) {
      updated = cart.map(i => 
        i.productId === product.productId 
          ? { ...i, quantity: i.quantity + 1 }
          : i
      );
    } else {
      updated = [
        ...cart,
        {
          productId: product.productId,
          quantity: 1,
          notes: '',
          nameEn: product.nameEn,
          nameMy: product.nameMy,
          price: product.price,
        }
      ];
    }
    syncCartWithServer(updated);
  };

  const updateQuantity = (productId: string, delta: number) => {
    const updated = cart.map(item => {
      if (item.productId === productId) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : null;
      }
      return item;
    }).filter(Boolean) as CartItem[];

    syncCartWithServer(updated);
  };

  const updateNotes = (productId: string, notes: string) => {
    const updated = cart.map(item => 
      item.productId === productId ? { ...item, notes } : item
    );
    syncCartWithServer(updated);
  };

  // 4. Submit Order (Low-Connection Idempotency Key Setup)
  const submitOrder = async () => {
    if (cart.length === 0 || isOrdering) return;
    setIsOrdering(true);
    setOrderStatusMsg(null);

    // Generate local Idempotency Key to protect against double orders over unstable cell networks
    const idempotencyKey = uuidv4();
    const totalPrice = cart.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0);

    try {
      const response = await fetch(`/api/customer/order?token=${encodeURIComponent(qrToken)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart,
          idempotencyKey,
          totalPrice,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit order');
      }

      setOrderStatusMsg(t('cust.order_success'));
      // Clear cart
      syncCartWithServer([]);
      fetchActiveOrders();
      setTimeout(() => {
        setShowCartDrawer(false);
        setOrderStatusMsg(null);
        setShowTracking(true);
      }, 2500);
    } catch (err: any) {
      setOrderStatusMsg(`Error: ${err.message}`);
    } finally {
      setIsOrdering(false);
    }
  };

  // 5. Summon Waiter Trigger (Socket emit)
  const summonWaiter = (requestType: string) => {
    if (socket && socket.connected) {
      socket.emit('SUMMON_WAITER', { requestType });
      setSummonSuccessMsg(t('cust.summon.sent'));
      setTimeout(() => {
        setShowSummonModal(false);
        setSummonSuccessMsg(null);
      }, 3000);
    }
  };

  if (sessionError) {
    return (
      <div id="session-error-container" className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white p-8 rounded-2xl shadow-xl border border-gray-100 flex flex-col items-center">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
            <AlertCircle size={32} />
          </div>
          <h2 id="error-title" className="text-xl font-bold text-gray-900 mb-2">QR Session Refoked</h2>
          <p id="error-message" className="text-gray-500 text-sm mb-6 leading-relaxed">{sessionError}</p>
          <div className="w-full">
            <LanguageSwitcher />
          </div>
        </div>
      </div>
    );
  }

  const filteredMenu = selectedCategory === 'All' 
    ? menu 
    : menu.filter(item => item.category === selectedCategory);

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div id="cust-app-root" className="min-h-screen bg-gray-50 flex flex-col max-w-lg mx-auto border-x border-gray-200 relative pb-20">
      
      {/* Dynamic Header */}
      <header id="cust-header" className="sticky top-0 bg-white/90 backdrop-blur-md border-b border-gray-100 px-4 py-3 z-10 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-[#1e2d2b] rounded-xl flex items-center justify-center text-white shadow-md">
            <ScanMeLogo size={28} iconColor="#61907e" />
          </div>
          <div>
            <h1 id="brand-title" className="font-bold text-sm text-gray-900 flex items-center gap-1">
              {brandName || t('brand.title')} <span className="text-xs text-gray-400 font-normal">({branchName || 'Yangon Downtown'})</span>
            </h1>
            <div className="flex items-center gap-2">
              <span id="badge-table-number" className="text-[10px] bg-emerald-50 text-emerald-800 font-extrabold px-1.5 py-0.5 rounded border border-emerald-100">
                {t('kds.table')} {tableNumber || '...'}
              </span>
              <div className="flex items-center gap-1 text-[10px] text-gray-400">
                <span className={`w-1.5 h-1.5 rounded-full ${online ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                <span>{online ? 'Online' : 'Offline'}</span>
              </div>
            </div>
          </div>
        </div>
        <LanguageSwitcher />
      </header>

      {/* Shaky Network Prompt */}
      {!online && (
        <div id="offline-network-banner" className="bg-amber-50 text-amber-800 px-4 py-2 text-[11px] font-medium border-b border-amber-100 flex items-center gap-2">
          <AlertCircle size={14} className="text-amber-600 flex-shrink-0" />
          <span>{t('cust.shaky_net_msg')}</span>
        </div>
      )}

      {/* Hero Intro */}
      <div id="cust-hero" className="bg-[#1e2d2b] text-white p-5 rounded-b-3xl shadow-md relative overflow-hidden">
        <div className="absolute -right-4 -bottom-4 opacity-10 transform rotate-12">
          <ScanMeLogo size={140} iconColor="#61907e" />
        </div>
        <div className="relative z-10">
          <h2 id="cust-welcome-text" className="text-lg font-extrabold tracking-tight">
            {t('cust.welcome')} {tableNumber}!
          </h2>
          <p id="cust-welcome-tagline" className="text-red-100 text-[11px] mt-1 leading-relaxed">
            {t('cust.tagline')}
          </p>
          <div className="mt-3 flex items-center gap-1.5 text-red-100 text-[10px]">
            <Users size={12} />
            <span>Multi-user: {onlineUsers} {t('cust.active_users')}</span>
          </div>
        </div>
      </div>

      {/* Categories Horizontal Scroller */}
      <div id="category-chips" className="overflow-x-auto scrollbar-none px-4 py-3 flex gap-2 sticky top-[64px] bg-gray-50/95 backdrop-blur-md z-10">
        {categories.map((cat) => (
          <button
            id={`chip-cat-${(cat || '').toLowerCase().replace(/\s+/g, '-')}`}
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all border ${
              selectedCategory === cat
                ? 'bg-[#1e2d2b] text-white border-[#1e2d2b] shadow-sm'
                : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Menu Grid Items */}
      <main id="cust-menu-list" className="flex-1 px-4 py-1 space-y-3">
        {filteredMenu.map((item) => (
          <div
            id={`menu-item-${item.productId}`}
            key={item.id}
            onClick={() => !item.isSoldOut && addToCart(item)}
            className={`bg-white p-3 rounded-xl border border-gray-100 flex gap-3 shadow-sm transition-all relative overflow-hidden ${
              item.isSoldOut ? 'opacity-60 cursor-not-allowed' : 'active:scale-[0.98] hover:border-emerald-200 cursor-pointer'
            }`}
          >
            {item.image && (
              <img
                src={item.image}
                alt={item.nameEn}
                referrerPolicy="no-referrer"
                className="w-20 h-20 object-cover rounded-lg bg-gray-100 flex-shrink-0"
              />
            )}
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-sm text-gray-900 tracking-tight">
                  {language === 'en' ? item.nameEn : item.nameMy}
                </h3>
                <p className="text-gray-400 text-[11px] mt-0.5 line-clamp-2 leading-relaxed">
                  {language === 'en' ? item.descEn : item.descMy}
                </p>
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="font-extrabold text-red-600 text-xs">
                  {item.price.toLocaleString()} {t('currency.symbol')}
                </span>

                {item.isSoldOut ? (
                  <span className="text-[9px] font-extrabold text-red-600 bg-red-50 border border-red-100 px-1.5 py-0.5 rounded">
                    {t('cust.sold_out')}
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-white bg-red-600 px-2 py-1 rounded-lg">
                    + {t('cust.add_cart')}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </main>

      {/* Customer Sticky Bottom Navigation */}
      <footer id="cust-footer" className="fixed bottom-0 inset-x-0 max-w-lg mx-auto bg-white border-t border-gray-200 py-3 px-4 shadow-xl z-20 flex gap-3">
        {/* Waiter Summon Trigger */}
        <button
          id="btn-summon-waiter-trigger"
          onClick={() => setShowSummonModal(true)}
          className="flex-shrink-0 bg-gray-100 hover:bg-gray-200 text-gray-700 p-3 rounded-xl transition-all border border-gray-200 flex items-center justify-center"
          title={t('cust.summon_waiter')}
        >
          <BellRing size={20} />
        </button>

        {/* Live Order Tracking Trigger */}
        <button
          id="btn-open-tracking-drawer"
          onClick={() => {
            fetchActiveOrders();
            setShowTracking(true);
          }}
          className={`flex-shrink-0 p-3 rounded-xl transition-all border flex items-center justify-center relative ${
            orders.length > 0
              ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
              : 'bg-gray-100 hover:bg-gray-200 text-gray-400 border-gray-200'
          }`}
          title={t('cust.track_orders')}
        >
          <UtensilsCrossed size={20} />
          {orders.some(o => o.status === 'PENDING' || o.status === 'PREPARING') && (
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse border-2 border-white"></span>
          )}
        </button>

        {/* Floating Cart Trigger */}
        <button
          id="btn-open-cart-drawer"
          onClick={() => setShowCartDrawer(true)}
          className="flex-1 bg-[#1e2d2b] hover:bg-[#283b38] text-white font-bold py-2.5 px-4 rounded-xl shadow-lg transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <ShoppingBag size={18} />
            <span className="text-xs font-mono bg-white/20 px-2 py-0.5 rounded-full">{cartItemCount}</span>
          </div>
          <span className="text-sm">{t('cust.cart')}</span>
          <span className="text-xs font-extrabold bg-[#61907e]/30 px-2.5 py-0.5 rounded-lg">
            {cartTotal.toLocaleString()} {t('currency.symbol')}
          </span>
        </button>
      </footer>

      {/* Cart Drawer Overlay */}
      {showCartDrawer && (
        <div id="cart-drawer-backdrop" className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 flex items-end justify-center">
          <div id="cart-drawer-panel" className="bg-white w-full max-w-lg rounded-t-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-4 bg-red-50 border-b border-red-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="text-red-600" size={20} />
                <h2 className="font-extrabold text-sm text-gray-900">{t('cust.cart')}</h2>
              </div>
              <button
                id="btn-close-cart-drawer"
                onClick={() => setShowCartDrawer(false)}
                className="text-gray-400 hover:text-gray-900 text-xl font-bold"
              >
                &times;
              </button>
            </div>

            {/* Cart Items Scroll Container */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {orderStatusMsg && (
                <div id="cart-status-banner" className={`p-3 rounded-lg text-xs font-semibold ${orderStatusMsg.includes('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
                  {orderStatusMsg}
                </div>
              )}

              {cart.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <ShoppingBag size={48} className="mx-auto mb-2 text-gray-200" />
                  <p className="text-xs">{t('cust.empty_cart')}</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div id={`cart-item-${item.productId}`} key={item.productId} className="flex flex-col border-b border-gray-100 pb-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-xs text-gray-800">
                        {language === 'en' ? item.nameEn : item.nameMy}
                      </h4>
                      <span className="font-mono text-xs font-bold text-red-600">
                        {(item.price * item.quantity).toLocaleString()} {t('currency.symbol')}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      {/* Cooking Note Input */}
                      <div className="flex-1 flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1">
                        <MessageSquarePlus size={12} className="text-gray-400 flex-shrink-0" />
                        <input
                          id={`input-cart-note-${item.productId}`}
                          type="text"
                          value={item.notes}
                          onChange={(e) => updateNotes(item.productId, e.target.value)}
                          placeholder={t('cust.notes_placeholder')}
                          className="bg-transparent text-[11px] text-gray-600 outline-none w-full"
                        />
                      </div>

                      {/* Quantity Controller Buttons */}
                      <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-white">
                        <button
                          id={`btn-cart-dec-${item.productId}`}
                          onClick={() => updateQuantity(item.productId, -1)}
                          className="px-2 py-1 bg-gray-50 hover:bg-gray-100 text-xs font-bold"
                        >
                          -
                        </button>
                        <span className="px-3 py-1 font-mono text-xs font-bold bg-white text-gray-800">
                          {item.quantity}
                        </span>
                        <button
                          id={`btn-cart-inc-${item.productId}`}
                          onClick={() => updateQuantity(item.productId, 1)}
                          className="px-2 py-1 bg-gray-50 hover:bg-gray-100 text-xs font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Cart Footer */}
            <div className="p-5 bg-gray-50 border-t border-gray-150 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">{t('cust.total')}</span>
                <span className="font-mono text-lg font-black text-red-600">
                  {cartTotal.toLocaleString()} {t('currency.symbol')}
                </span>
              </div>

              <button
                id="btn-submit-order-to-kitchen"
                onClick={submitOrder}
                disabled={cart.length === 0 || isOrdering}
                className="w-full bg-[#1e2d2b] hover:bg-[#283b38] text-white font-bold py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:bg-slate-300"
              >
                <Send size={16} />
                {isOrdering ? t('cust.ordering') : t('cust.order_now')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Waiter Summon Modal Overlay */}
      {showSummonModal && (
        <div id="summon-waiter-backdrop" className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 flex items-center justify-center p-4">
          <div id="summon-waiter-panel" className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl border border-gray-100">
            <div className="flex items-center gap-2 text-[#1e2d2b] mb-4">
              <BellRing size={24} className="text-[#61907e]" />
              <h3 className="font-extrabold text-sm uppercase tracking-wide">{t('cust.summon_waiter')}</h3>
            </div>

            {summonSuccessMsg ? (
              <div id="summon-success-banner" className="bg-green-50 text-green-700 p-4 rounded-xl text-center text-xs font-bold mb-4">
                {summonSuccessMsg}
              </div>
            ) : (
              <>
                <p className="text-gray-500 text-xs mb-4">{t('cust.summon_prompt')}</p>
                <div className="space-y-2">
                  <button
                    id="btn-summon-tea"
                    onClick={() => summonWaiter('Refill Tea / Water')}
                    className="w-full text-left px-4 py-2.5 bg-gray-50 hover:bg-[#61907e]/10 hover:text-[#1e2d2b] rounded-lg text-xs font-bold border border-gray-200 transition-colors flex items-center gap-2"
                  >
                    <CupSoda className="text-[#61907e]" size={16} strokeWidth={2} />
                    <span>{t('cust.summon.water')}</span>
                  </button>
                  <button
                    id="btn-summon-tissue"
                    onClick={() => summonWaiter('Need Tissue')}
                    className="w-full text-left px-4 py-2.5 bg-gray-50 hover:bg-[#61907e]/10 hover:text-[#1e2d2b] rounded-lg text-xs font-bold border border-gray-200 transition-colors flex items-center gap-2"
                  >
                    <StickyNote className="text-[#61907e]" size={16} strokeWidth={2} />
                    <span>{t('cust.summon.tissue')}</span>
                  </button>
                  <button
                    id="btn-summon-bill"
                    onClick={() => summonWaiter('Request Bill / Checkout')}
                    className="w-full text-left px-4 py-2.5 bg-gray-50 hover:bg-[#61907e]/10 hover:text-[#1e2d2b] rounded-lg text-xs font-bold border border-gray-200 transition-colors flex items-center gap-2"
                  >
                    <Receipt className="text-[#61907e]" size={16} strokeWidth={2} />
                    <span>{t('cust.summon.bill')}</span>
                  </button>
                  <button
                    id="btn-summon-general"
                    onClick={() => summonWaiter('Call Waiter')}
                    className="w-full text-left px-4 py-2.5 bg-[#1e2d2b] hover:bg-[#283b38] text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2"
                  >
                    <UserRound size={16} strokeWidth={2} />
                    <span>{t('cust.summon.waiter')}</span>
                  </button>
                </div>
              </>
            )}

            <button
              id="btn-close-summon-modal"
              onClick={() => setShowSummonModal(false)}
              className="mt-4 w-full text-center text-xs text-gray-400 hover:text-gray-900 font-semibold"
            >
              {t('btn.cancel')}
            </button>
          </div>
        </div>
      )}

      {/* Live Order Tracking Drawer Overlay */}
      {showTracking && (
        <div id="tracking-drawer-backdrop" className="fixed inset-0 bg-black/60 backdrop-blur-sm z-35 flex items-end justify-center">
          <div id="tracking-drawer-panel" className="bg-white w-full max-w-lg rounded-t-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-4 bg-amber-50 border-b border-amber-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UtensilsCrossed className="text-amber-600" size={20} />
                <div>
                  <h2 className="font-extrabold text-sm text-gray-900">{t('cust.track_orders')}</h2>
                  <p className="text-[10px] text-gray-500 font-medium">{t('cust.track_orders_subtitle')}</p>
                </div>
              </div>
              <button
                id="btn-close-tracking-drawer"
                onClick={() => setShowTracking(false)}
                className="text-gray-400 hover:text-gray-900 text-xl font-bold"
              >
                &times;
              </button>
            </div>

            {/* Active Orders List Container */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-gray-50/50">
              {orders.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <UtensilsCrossed size={48} className="mx-auto mb-3 text-gray-200" />
                  <p className="text-xs font-semibold">{t('cust.no_orders')}</p>
                </div>
              ) : (
                [...orders].reverse().map((order) => {
                  const isPending = order.status === 'PENDING';
                  const isPreparing = order.status === 'PREPARING';
                  const isCompleted = order.status === 'COMPLETED';
                  const isCancelled = order.status === 'CANCELLED';

                  return (
                    <div
                      id={`order-card-${order.id}`}
                      key={order.id}
                      className="bg-white border border-gray-150 rounded-2xl p-4 shadow-sm space-y-4"
                    >
                      {/* Order Info & Main Status */}
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">
                            {t('cust.order_id')}
                          </span>
                          <h4 className="font-mono text-xs font-black text-gray-800">
                            #{order.id.replace('order-', '')}
                          </h4>
                          <span className="text-[10px] text-gray-400">
                            {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        {/* Status Badge */}
                        <div>
                          {isPending && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-100">
                              <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>
                              {t('cust.status.pending')}
                            </span>
                          )}
                          {isPreparing && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
                              {t('cust.status.preparing')}
                            </span>
                          )}
                          {isCompleted && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-50 text-green-700 border border-green-150">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                              {t('cust.status.completed')}
                            </span>
                          )}
                          {isCancelled && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 border border-gray-200">
                              {t('cust.status.cancelled')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Visual Timeline/Progress Bar */}
                      {!isCancelled && (
                        <div className="relative pt-2">
                          <div className="flex mb-2 items-center justify-between text-[10px] font-bold text-gray-400">
                            <span className={isPending || isPreparing || isCompleted ? 'text-orange-600 font-extrabold' : ''}>
                              {t('cust.status.pending')}
                            </span>
                            <span className={isPreparing || isCompleted ? 'text-amber-600 font-extrabold' : ''}>
                              {t('cust.status.preparing')}
                            </span>
                            <span className={isCompleted ? 'text-green-600 font-extrabold' : ''}>
                              {t('cust.status.completed')}
                            </span>
                          </div>
                          <div className="overflow-hidden h-1.5 text-xs flex rounded bg-gray-100">
                            <div
                              style={{
                                width: isPending ? '33.33%' : isPreparing ? '66.66%' : isCompleted ? '100%' : '0%',
                              }}
                              className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center transition-all duration-500 ${
                                isCompleted ? 'bg-green-500' : isPreparing ? 'bg-amber-500' : 'bg-orange-400'
                              }`}
                            ></div>
                          </div>
                        </div>
                      )}

                      {/* Order Items */}
                      <div className="border-t border-gray-100 pt-3 space-y-2">
                        {order.items.map((item: any) => {
                          const itemIsPending = item.status === 'PENDING';
                          const itemIsPreparing = item.status === 'PREPARING';
                          const itemIsDone = item.status === 'DONE';

                          return (
                            <div key={item.id} className="flex items-start justify-between text-xs py-0.5">
                              <div className="space-y-0.5 max-w-[70%]">
                                <span className="font-bold text-gray-800">
                                  {language === 'en' ? item.nameEn : item.nameMy}
                                </span>
                                <span className="text-gray-400 font-semibold font-mono ml-1.5">
                                  x{item.quantity}
                                </span>
                                {item.notes && (
                                  <p className="text-[10px] text-gray-400 italic font-medium leading-tight">
                                    “{item.notes}”
                                  </p>
                                )}
                              </div>

                              {/* Item Status Badge */}
                              <div>
                                {itemIsPending && (
                                  <span className="px-2 py-0.5 rounded text-[9px] font-medium bg-gray-100 text-gray-500 border border-gray-150">
                                    {t('cust.item_pending')}
                                  </span>
                                )}
                                {itemIsPreparing && (
                                  <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-amber-50 text-amber-600 border border-amber-100 animate-pulse">
                                    {t('cust.item_preparing')}
                                  </span>
                                )}
                                {itemIsDone && (
                                  <span className="px-2 py-0.5 rounded text-[9px] font-extrabold bg-green-50 text-green-700 border border-green-100">
                                    {t('cust.item_done')}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Price display */}
                      <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 pt-1 border-t border-dashed border-gray-100">
                        <span>{t('cust.total')}</span>
                        <span className="font-mono text-xs font-black text-gray-700">
                          {order.totalPrice.toLocaleString()} {t('currency.symbol')}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
