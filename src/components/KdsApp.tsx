import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useTranslation } from '../lib/i18n.tsx';
import { Order, OrderItem, StaffUser, UserRole, OrderStatus, ItemStatus, PaymentStatus } from '../types.ts';
import LanguageSwitcher from './LanguageSwitcher.tsx';
import { ChefHat, CreditCard, Shield, Users, Clock, AlertTriangle, Printer, Trash2, QrCode, Volume2, HelpCircle, CheckCircle2, Bell, Bolt, LayoutGrid, ClipboardList, Flame, Plus, X, Loader2, Sparkles, Map } from 'lucide-react';

interface KdsAppProps {
  token: string;
  user: StaffUser;
  onLogout: () => void;
}

export default function KdsApp({ token, user, onLogout }: KdsAppProps) {
  const { t, language } = useTranslation();
  const [socket, setSocket] = useState<Socket | null>(null);

  // Lists
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [waiterAlerts, setWaiterAlerts] = useState<any[]>([]);
  const [brandName, setBrandName] = useState('scanme Cafe & Dining');
  const [branchName, setBranchName] = useState('Yangon Downtown Outlet');
  const [selectedBranchId, setSelectedBranchId] = useState<string>(user.branchId || '');
  const [availableBranches, setAvailableBranches] = useState<any[]>([]);
  
  // Selection
  const [activeTab, setActiveTab] = useState<'kds' | 'cashier' | 'tables' | 'done_orders'>('kds');
  const [selectedOrderReceipt, setSelectedOrderReceipt] = useState<Order | null>(null);
  const [generatedQr, setGeneratedQr] = useState<{ number: string; token: string } | null>(null);
  const [cashierSubTab, setCashierSubTab] = useState<'unpaid' | 'history'>('unpaid');
  const [seatingViewMode, setSeatingViewMode] = useState<'grid' | 'floor'>('grid');
  const [selectedFloorTableId, setSelectedFloorTableId] = useState<string | null>(null);
  const [tablePositions, setTablePositions] = useState<Record<string, { left: string; top: string }>>({});
  const [isEditLayoutMode, setIsEditLayoutMode] = useState<boolean>(false);

  // Load floor plan positions for this branch
  useEffect(() => {
    if (selectedBranchId) {
      try {
        const saved = localStorage.getItem(`tablePositions_${selectedBranchId}`);
        if (saved) {
          setTablePositions(JSON.parse(saved));
        } else {
          setTablePositions({});
        }
      } catch (err) {
        console.error('Error loading table positions:', err);
      }
    }
  }, [selectedBranchId]);

  // Kitchen Alert Sound Config States (configurable per-device in localStorage)
  const [alertSoundMode, setAlertSoundMode] = useState<'single' | 'loop' | 'disabled'>(() => {
    return (localStorage.getItem('kds_alertSoundMode') as any) || 'loop';
  });
  const [alertSoundType, setAlertSoundType] = useState<'standard' | 'high_pitch' | 'low_buzz' | 'double_high'>(() => {
    return (localStorage.getItem('kds_alertSoundType') as any) || 'standard';
  });
  const [alertVolume, setAlertVolume] = useState<number>(() => {
    const val = localStorage.getItem('kds_alertVolume');
    return val ? parseFloat(val) : 0.5;
  });
  const [alertInterval, setAlertInterval] = useState<number>(() => {
    const val = localStorage.getItem('kds_alertInterval');
    return val ? parseInt(val, 10) : 5;
  });
  const [isAlertPlaying, setIsAlertPlaying] = useState<boolean>(false);
  const [isSoundSettingsOpen, setIsSoundSettingsOpen] = useState<boolean>(false);

  // Sync state with localStorage
  useEffect(() => {
    localStorage.setItem('kds_alertSoundMode', alertSoundMode);
  }, [alertSoundMode]);

  useEffect(() => {
    localStorage.setItem('kds_alertSoundType', alertSoundType);
  }, [alertSoundType]);

  useEffect(() => {
    localStorage.setItem('kds_alertVolume', alertVolume.toString());
  }, [alertVolume]);

  useEffect(() => {
    localStorage.setItem('kds_alertInterval', alertInterval.toString());
  }, [alertInterval]);

  // Refs to prevent stale closures in socket event handlers
  const alertSoundModeRef = useRef(alertSoundMode);
  const alertSoundTypeRef = useRef(alertSoundType);
  const alertVolumeRef = useRef(alertVolume);
  const alertIntervalRef = useRef(alertInterval);

  useEffect(() => {
    alertSoundModeRef.current = alertSoundMode;
  }, [alertSoundMode]);

  useEffect(() => {
    alertSoundTypeRef.current = alertSoundType;
  }, [alertSoundType]);

  useEffect(() => {
    alertVolumeRef.current = alertVolume;
  }, [alertVolume]);

  useEffect(() => {
    alertIntervalRef.current = alertInterval;
  }, [alertInterval]);

  // Status Alerts
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Add Table Form States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTableNumber, setNewTableNumber] = useState('');
  const [newTableSeats, setNewTableSeats] = useState<number | ''>(4);
  const [isSavingTable, setIsSavingTable] = useState(false);
  const [saveError, setSaveError] = useState('');

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableNumber.trim()) {
      setSaveError('Table Name/Number is required.');
      return;
    }
    
    setIsSavingTable(true);
    setSaveError('');

    try {
      const res = await fetch('/api/tables', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          number: newTableNumber.trim(),
          seats: Number(newTableSeats) || 4,
          branchId: selectedBranchId, // Link strictly to selected branch
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create table.');
      }

      // Success! Update tables instantly without reload
      setTables(prev => {
        const updated = [...prev, data.table];
        // Sort table list
        updated.sort((a, b) => {
          const numA = parseInt(a.number);
          const numB = parseInt(b.number);
          if (!isNaN(numA) && !isNaN(numB)) {
            return numA - numB;
          }
          return a.number.localeCompare(b.number);
        });
        return updated;
      });

      // Clear state and close modal
      setNewTableNumber('');
      setNewTableSeats(4);
      setIsAddModalOpen(false);
      setSuccessMsg(`Table "${data.table.number}" created successfully!`);
    } catch (err: any) {
      setSaveError(err.message || 'Server error. Please try again.');
    } finally {
      setIsSavingTable(false);
    }
  };

  // Floor Plan pointer events for Drag and Drop
  const handleTablePointerDown = (e: React.PointerEvent<HTMLButtonElement>, tableId: string) => {
    if (!isEditLayoutMode) return;
    
    e.preventDefault();
    const btn = e.currentTarget;
    btn.setPointerCapture(e.pointerId);
    
    const container = document.getElementById('floor-plan-container');
    if (!container) return;
    
    const containerRect = container.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    
    const grabOffsetX = e.clientX - btnRect.left;
    const grabOffsetY = e.clientY - btnRect.top;
    
    btn.dataset.isDragging = 'true';
    btn.dataset.grabOffsetX = grabOffsetX.toString();
    btn.dataset.grabOffsetY = grabOffsetY.toString();
    btn.dataset.hasDragged = 'false';
    btn.dataset.startX = e.clientX.toString();
    btn.dataset.startY = e.clientY.toString();
  };

  const handleTablePointerMove = (e: React.PointerEvent<HTMLButtonElement>, tableId: string) => {
    const btn = e.currentTarget;
    if (btn.dataset.isDragging !== 'true') return;
    
    const container = document.getElementById('floor-plan-container');
    if (!container) return;
    
    const containerRect = container.getBoundingClientRect();
    
    const startX = parseFloat(btn.dataset.startX || '0');
    const startY = parseFloat(btn.dataset.startY || '0');
    if (Math.abs(e.clientX - startX) > 4 || Math.abs(e.clientY - startY) > 4) {
      btn.dataset.hasDragged = 'true';
    }
    
    const grabOffsetX = parseFloat(btn.dataset.grabOffsetX || '0');
    const grabOffsetY = parseFloat(btn.dataset.grabOffsetY || '0');
    
    const relativeX = e.clientX - containerRect.left - grabOffsetX;
    const relativeY = e.clientY - containerRect.top - grabOffsetY;
    
    let leftPercent = (relativeX / containerRect.width) * 100;
    let topPercent = (relativeY / containerRect.height) * 100;
    
    // Bounds check to keep tables strictly inside the floor plan blueprint area
    leftPercent = Math.max(2, Math.min(leftPercent, 88));
    topPercent = Math.max(12, Math.min(topPercent, 85));
    
    // Grid Snap (round to integers) for high quality layout alignment
    leftPercent = Math.round(leftPercent);
    topPercent = Math.round(topPercent);
    
    setTablePositions(prev => {
      const updated = {
        ...prev,
        [tableId]: {
          left: `${leftPercent}%`,
          top: `${topPercent}%`
        }
      };
      localStorage.setItem(`tablePositions_${selectedBranchId}`, JSON.stringify(updated));
      return updated;
    });
  };

  const handleTablePointerUp = (e: React.PointerEvent<HTMLButtonElement>, tableId: string) => {
    const btn = e.currentTarget;
    if (btn.dataset.isDragging === 'true') {
      btn.releasePointerCapture(e.pointerId);
      btn.dataset.isDragging = 'false';
    }
  };

  const getTablePosition = (tblId: string, idx: number) => {
    if (tablePositions[tblId]) {
      return tablePositions[tblId];
    }
    const presets = [
      { left: '15%', top: '15%' }, // T1 - Lounge / Bar Area
      { left: '15%', top: '48%' }, // T2 - Lounge / Bar Area
      { left: '15%', top: '78%' }, // T3 - Lounge / Bar Area
      
      { left: '44%', top: '22%' }, // T4 - Center Main Dining
      { left: '44%', top: '52%' }, // T5 - Center Main Dining
      { left: '44%', top: '80%' }, // T6 - Center Main Dining
      
      { left: '76%', top: '22%' }, // T7 - Right Window Area
      { left: '76%', top: '52%' }, // T8 - Right Window Area
      { left: '76%', top: '80%' }, // T9 - Right Window Area
    ];
    
    if (idx < presets.length) {
      return presets[idx];
    }
    return {
      left: `${30 + ((idx - presets.length) % 3) * 25}%`,
      top: `${35 + Math.floor((idx - presets.length) / 3) * 22}%`
    };
  };

  // Synthesize notification chime using browser Web Audio API
  const playChime = () => {
    triggerKitchenAlert();
  };

  const triggerKitchenAlert = (overrideType?: string) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const volume = alertVolumeRef.current;
      const toneType = overrideType || alertSoundTypeRef.current;

      const playTone = (freq: number, start: number, duration: number, oscType: OscillatorType = 'sine') => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = oscType;
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        osc.connect(gain);
        gain.connect(ctx.destination);
        gain.gain.setValueAtTime(volume, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + start + duration);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + duration);
      };

      if (toneType === 'standard') {
        playTone(783.99, 0, 0.15); // G5
        playTone(1046.50, 0.12, 0.3); // C6
      } else if (toneType === 'high_pitch') {
        playTone(1318.51, 0, 0.10); // E6
        playTone(1760.00, 0.08, 0.10); // A6
        playTone(2637.02, 0.16, 0.25); // E7
      } else if (toneType === 'low_buzz') {
        playTone(146.83, 0, 0.25, 'triangle'); // D3
        playTone(98.00, 0.20, 0.40, 'triangle'); // G2
      } else if (toneType === 'double_high') {
        playTone(2093.00, 0, 0.08); // C7
        playTone(2093.00, 0.10, 0.12); // C7
      }
    } catch (e) {
      console.log('Audio playback blocked/unsupported', e);
    }
  };

  const triggerNewKdsAlert = () => {
    const mode = alertSoundModeRef.current;
    if (mode === 'single') {
      triggerKitchenAlert();
    } else if (mode === 'loop') {
      setIsAlertPlaying(true);
    }
  };

  // Run the loop interval if in looping alarm state
  useEffect(() => {
    let intervalId: any;
    if (isAlertPlaying && alertSoundMode === 'loop') {
      // Play immediately
      triggerKitchenAlert();
      
      // Setup repeat interval
      intervalId = setInterval(() => {
        triggerKitchenAlert();
      }, alertInterval * 1000);
    }
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [isAlertPlaying, alertInterval, alertSoundMode, alertSoundType, alertVolume]);

  // 1. Fetch Orders, Tables and Register Socket
  useEffect(() => {
    async function loadInitialData() {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        
        // Load active orders
        const ordersRes = await fetch(`/api/admin/orders?branchId=${selectedBranchId}`, { headers });
        const ordersData = await ordersRes.json();
        if (ordersRes.ok) {
          setOrders(ordersData);
        }

        // Load brand details
        const brandRes = await fetch('/api/admin/brand', { headers });
        const brandData = await brandRes.json();
        if (brandRes.ok) {
          setBrandName(brandData.brand?.name || 'scanme Cafe & Dining');
          if (brandData.branches) {
            setAvailableBranches(brandData.branches);
          }
          
          let branchToFind = selectedBranchId;
          if (!branchToFind && brandData.branches && brandData.branches.length > 0) {
            branchToFind = brandData.branches[0].id;
            setSelectedBranchId(branchToFind);
          }

          const myBranch = brandData.branches?.find((b: any) => b.id === branchToFind);
          if (myBranch) {
            setBranchName(myBranch.name);
          }
        }

        // Load master products/tables
        if (user.role !== UserRole.KITCHEN_STAFF) {
          // Fetch tables to list them for the cashier
          try {
            const tablesRes = await fetch(`/api/tables?branchId=${selectedBranchId}`, { headers });
            if (tablesRes.ok) {
              const tablesData = await tablesRes.json();
              setTables(tablesData);
            } else {
              // Fallback
              const tablesData = [];
              for (let i = 1; i <= 8; i++) {
                tablesData.push({
                  id: `table-ygn-${i}`,
                  number: `${i}`,
                  seats: i % 2 === 0 ? 4 : 2,
                });
              }
              setTables(tablesData);
            }
          } catch (tablesErr) {
            console.error('Error fetching tables:', tablesErr);
            const tablesData = [];
            for (let i = 1; i <= 8; i++) {
              tablesData.push({
                id: `table-ygn-${i}`,
                number: `${i}`,
                seats: i % 2 === 0 ? 4 : 2,
              });
            }
            setTables(tablesData);
          }
        }
      } catch (err) {
        setErrorMsg('Failed to load initial staff view data.');
      }
    }

    loadInitialData();

    // Configure Socket connection
    const socketUrl = `${window.location.protocol}//${window.location.host}`;
    const newSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
    });

    setSocket(newSocket);

    newSocket.on('connect', () => {
      newSocket.emit('REGISTER_STAFF', { branchId: selectedBranchId });
    });

    // Real-time Event Hook: New Order placed by customer
    newSocket.on('NEW_ORDER', (newOrder) => {
      setOrders(prev => [newOrder, ...prev]);
      triggerNewKdsAlert();
      showNotificationToast(`New Order from Table ${newOrder.tableNumber}!`);
    });

    // Real-time Event Hook: Order modified (item status change or paid)
    newSocket.on('ORDER_UPDATED', (data) => {
      setOrders(prev => prev.map(o => {
        if (o.id === data.orderId) {
          const updatedStatus = data.status || o.status;
          const updatedPayment = data.paymentStatus || o.paymentStatus;
          
          let updatedItems = o.items;
          if (data.itemId && data.itemStatus) {
            updatedItems = o.items.map(i => 
              i.id === data.itemId ? { ...i, status: data.itemStatus } : i
            );
          }
          return {
            ...o,
            status: updatedStatus,
            paymentStatus: updatedPayment,
            items: updatedItems,
          };
        }
        return o;
      }));
    });

    // Real-time Event Hook: Waiter Summon Alert
    newSocket.on('WAITER_ALERT', (alert) => {
      setWaiterAlerts(prev => [alert, ...prev]);
      triggerNewKdsAlert();
      showNotificationToast(`Table ${alert.tableNumber} is calling: ${alert.requestType}!`);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [selectedBranchId, token]);

  const showNotificationToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 5000);
  };

  // 2. Kitchen Staff Status Controllers
  const handleUpdateItemStatus = async (itemId: string, currentStatus: ItemStatus) => {
    const nextStatus = currentStatus === ItemStatus.PENDING 
      ? ItemStatus.PREPARING 
      : ItemStatus.DONE;

    try {
      const res = await fetch('/api/admin/orders/item/status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ itemId, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Optimistic locally handled via socket listener, but update state immediately in case
      setOrders(prev => prev.map(order => {
        const item = order.items.find(i => i.id === itemId);
        if (item) {
          const updatedItems = order.items.map(i => i.id === itemId ? { ...i, status: nextStatus } : i);
          const allDone = updatedItems.every(i => i.status === ItemStatus.DONE);
          return {
            ...order,
            status: allDone ? OrderStatus.COMPLETED : OrderStatus.PREPARING,
            items: updatedItems,
          };
        }
        return order;
      }));

    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      const res = await fetch('/api/admin/orders/status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderId, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: nextStatus } : o));
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // 3. Cashier Payment Processing
  const handleCheckoutPayment = async (orderId: string) => {
    try {
      const res = await fetch('/api/admin/orders/payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      showNotificationToast('Payment successfully recorded! Table session cleared.');
      setSelectedOrderReceipt(null);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // 4. Seating QR Generation and Table Management
  const handleGenerateQR = async (tableId: string, tableNumber: string) => {
    try {
      const res = await fetch('/api/admin/tables/generate-qr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ tableId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setGeneratedQr({
        number: tableNumber,
        token: data.token,
      });
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleClearTableSession = async (tableId: string) => {
    const confirmed = window.confirm('Are you sure you want to revoke this table session? Active customer carts and connections will be invalidated.');
    if (!confirmed) return;

    try {
      const res = await fetch('/api/admin/tables/clear-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ tableId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setTables(prev => prev.map(t => t.id === tableId ? { ...t, activeSessionToken: null } : t));
      showNotificationToast('Table session revoked. Past QR codes are now deactivated.');
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleQuickCleanTable = async (tableId: string) => {
    try {
      const res = await fetch('/api/admin/tables/clear-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ tableId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setTables(prev => prev.map(t => t.id === tableId ? { ...t, activeSessionToken: null } : t));
      showNotificationToast('Table session marked as clean and reset!');
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleDeleteTable = async (tableId: string, tableNumber: string) => {
    const confirmed = window.confirm(`Are you sure you want to permanently delete Table "${tableNumber}"? This action is irreversible and will cascade-delete all related active sessions.`);
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/tables/${tableId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete table.');

      setTables(prev => prev.filter(t => t.id !== tableId));
      setGeneratedQr(prev => {
        if (prev && prev.number === tableNumber) {
          return null;
        }
        return prev;
      });
      showNotificationToast(`Table "${tableNumber}" has been successfully deleted.`);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // Dismiss Waiter summon card
  const dismissSummonAlert = (index: number) => {
    setWaiterAlerts(prev => prev.filter((_, idx) => idx !== index));
  };

  // Helpers
  const activeOrders = orders.filter(o => o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.CANCELLED);
  const unpaidOrders = orders.filter(o => o.paymentStatus === PaymentStatus.UNPAID && o.status !== OrderStatus.CANCELLED);
  const doneOrders = orders.filter(o => o.status === OrderStatus.COMPLETED || String(o.status).toUpperCase() === 'COMPLETED');
  const paidOrders = orders.filter(o => o.paymentStatus === PaymentStatus.PAID);

  return (
    <div id="kds-app-root" className="min-h-screen bg-gray-100 flex flex-col font-sans">
      
      {/* Top Professional Header Bar */}
      <header id="kds-header" className="bg-slate-900 text-white px-6 py-4 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-red-600 rounded-lg text-white">
            <ChefHat size={24} />
          </div>
          <div>
            <h1 className="font-black text-base tracking-tight">{brandName}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-bold">
                {t(`role.${user.role.toLowerCase()}`)}
              </span>
              {(user.role === UserRole.SUPER_ADMIN || user.role === UserRole.BRAND_ADMIN) && availableBranches.length > 0 ? (
                <div className="flex items-center gap-1.5 bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono text-[10px] border border-slate-700">
                  <span>Branch:</span>
                  <select
                    id="kds-branch-selector"
                    value={selectedBranchId || ''}
                    onChange={(e) => {
                      setSelectedBranchId(e.target.value);
                      const b = availableBranches.find(item => item.id === e.target.value);
                      if (b) setBranchName(b.name);
                    }}
                    className="bg-transparent text-slate-100 font-extrabold focus:outline-none cursor-pointer"
                  >
                    {availableBranches.map((b) => (
                      <option key={b.id} value={b.id} className="bg-slate-900 text-white font-sans text-xs">
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <span className="text-[10px] text-slate-400">{branchName}</span>
              )}
            </div>
          </div>
        </div>

        {/* Real-time Alerts and Navigation Options */}
        <div className="flex items-center gap-4">
          <button
            id="btn-trigger-chime-test"
            onClick={playChime}
            className="text-xs bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-700 transition-all flex items-center gap-1.5"
          >
            <Volume2 size={14} />
            <span>{t('kds.sound_test')}</span>
          </button>
          <LanguageSwitcher />
          
          <div className="text-right border-l border-slate-800 pl-4">
            <p className="text-xs font-bold text-slate-200">{user.name}</p>
            <button
              id="btn-logout-staff"
              onClick={onLogout}
              className="text-[10px] font-extrabold text-red-400 hover:text-red-500 uppercase tracking-wide mt-0.5"
            >
              {t('btn.logout')}
            </button>
          </div>
        </div>
      </header>

      {/* Role Navigation and Notifications Strip */}
      <div id="staff-sub-toolbar" className="bg-white border-b border-gray-200 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {/* KDS Tab */}
          <button
            id="tab-select-kds"
            onClick={() => setActiveTab('kds')}
            className={`px-4 py-2 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center gap-1.5 ${
              activeTab === 'kds'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <ChefHat size={14} strokeWidth={2} />
            <span>KDS Grid ({activeOrders.length})</span>
          </button>

          {/* Done Orders Tab */}
          <button
            id="tab-select-done-orders"
            onClick={() => setActiveTab('done_orders')}
            className={`px-4 py-2 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center gap-1.5 ${
              activeTab === 'done_orders'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <CheckCircle2 size={14} strokeWidth={2} />
            <span>{language === 'my' ? 'ပြီးစီးပြီး အော်ဒါမှတ်တမ်း' : 'Done History'} ({doneOrders.length})</span>
          </button>

          {/* Cashier view restricted to cashier/managers */}
          {user.role !== UserRole.KITCHEN_STAFF && (
            <>
              <button
                id="tab-select-cashier"
                onClick={() => setActiveTab('cashier')}
                className={`px-4 py-2 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center gap-1.5 ${
                  activeTab === 'cashier'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <CreditCard size={14} strokeWidth={2} />
                <span>Unpaid Bills ({unpaidOrders.length})</span>
              </button>
              <button
                id="tab-select-tables"
                onClick={() => setActiveTab('tables')}
                className={`px-4 py-2 rounded-lg text-xs font-bold tracking-tight transition-all flex items-center gap-1.5 ${
                  activeTab === 'tables'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <LayoutGrid size={14} strokeWidth={2} />
                <span>Table QR Seats ({tables.length})</span>
              </button>
            </>
          )}
        </div>

        {/* Real-time Alerts Panel */}
        <div className="text-xs text-gray-400 italic">
          Staff Console initialized • Port 3000 Active
        </div>
      </div>

      {/* Real-time Alert Banners */}
      {successMsg && (
        <div id="toast-success-alert" className="mx-6 mt-4 p-3.5 bg-green-500 text-white rounded-xl shadow-lg font-bold text-xs flex items-center justify-between animate-pulse">
          <span className="flex items-center gap-1.5">
            <Bell size={14} />
            {successMsg}
          </span>
          <button onClick={() => setSuccessMsg(null)} className="font-extrabold hover:text-green-200">&times;</button>
        </div>
      )}
      {errorMsg && (
        <div id="toast-error-alert" className="mx-6 mt-4 p-3.5 bg-red-600 text-white rounded-xl shadow-lg font-bold text-xs flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <AlertTriangle size={14} />
            {errorMsg}
          </span>
          <button onClick={() => setErrorMsg(null)} className="font-extrabold hover:text-red-200">&times;</button>
        </div>
      )}

      {/* Main Workspace Layout */}
      <main id="kds-main-workspace" className="flex-1 p-6 grid grid-cols-1 xl:grid-cols-4 gap-6">
        
        {/* Real-time Waiter Summons Side Column (Visible only to waiters/cashier) */}
        {user.role !== UserRole.KITCHEN_STAFF && (
          <section id="waiter-summons-rail" className="xl:col-span-1 bg-white border border-gray-200 rounded-2xl p-4 flex flex-col max-h-[80vh] overflow-hidden shadow-sm">
            <h3 className="font-extrabold text-xs text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b border-gray-100 pb-2">
              <Volume2 size={16} className="text-red-600 animate-bounce" />
              Waiter Summon Desk ({waiterAlerts.length})
            </h3>
            
            {waiterAlerts.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-gray-400">
                <Printer size={32} className="text-gray-200 mb-2" />
                <p className="text-xs">No active waiter summon requests. Desk is peaceful.</p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {waiterAlerts.map((alert, idx) => (
                  <div id={`waiter-alert-card-${idx}`} key={idx} className="bg-red-50/70 border border-red-100 p-3 rounded-xl flex flex-col justify-between hover:bg-red-100/50 transition-colors">
                    <div className="flex justify-between items-start">
                      <span className="font-black text-red-700 text-sm">Table {alert.tableNumber}</span>
                      <span className="text-[9px] text-gray-400 font-mono">{alert.time}</span>
                    </div>
                    <p className="text-xs font-extrabold text-gray-800 mt-1 uppercase tracking-wide flex items-center gap-1">
                      <Bolt size={12} className="text-red-600 animate-pulse" />
                      <span>{alert.requestType}</span>
                    </p>
                    <button
                      id={`btn-dismiss-summon-${idx}`}
                      onClick={() => dismissSummonAlert(idx)}
                      className="mt-2.5 text-center bg-white border border-red-200 hover:bg-red-600 hover:text-white text-[10px] font-black text-red-600 py-1.5 rounded-lg transition-all"
                    >
                      Resolve & Clear
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Primary Operational Pane */}
        <section id="primary-grid-workspace" className={`xl:col-span-3 ${user.role === UserRole.KITCHEN_STAFF ? 'xl:col-span-4' : ''}`}>
          
          {/* 1. KITCHEN DISPLAY SYSTEM VIEW */}
          {activeTab === 'kds' && (
            <div id="kds-pane">
              {/* Active Alarm Flashing Banner */}
              {isAlertPlaying && (
                <div 
                  id="kds-active-alert-banner" 
                  className="mb-5 bg-red-600 text-white rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-pulse border border-red-500 shadow-lg shadow-red-900/25 font-sans"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-white/20 p-2.5 rounded-full">
                      <Bell size={18} className="animate-bounce text-white" />
                    </div>
                    <div>
                      <h4 className="font-black text-xs uppercase tracking-wider">Active Kitchen Sound Alarm</h4>
                      <p className="text-[11px] opacity-90 font-medium">New order or table summon received! Chime ringing persistently...</p>
                    </div>
                  </div>
                  <button
                    id="btn-kds-mute-alert"
                    type="button"
                    onClick={() => setIsAlertPlaying(false)}
                    className="bg-white hover:bg-red-50 text-red-700 font-black text-xs px-4 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 self-start sm:self-center shadow-sm cursor-pointer"
                  >
                    <Volume2 size={13} />
                    Mute / Dismiss
                  </button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <h2 className="font-extrabold text-lg text-slate-800 tracking-tight">{t('kds.active_orders')} ({activeOrders.length})</h2>
                
                <div className="flex items-center gap-2">
                  {/* Sound Configuration Toggle Button */}
                  <button
                    id="btn-kds-sound-settings-toggle"
                    type="button"
                    onClick={() => setIsSoundSettingsOpen(!isSoundSettingsOpen)}
                    className={`text-xs font-black py-1.5 px-3 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
                      isSoundSettingsOpen
                        ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Volume2 size={13} className={isAlertPlaying ? "text-red-500 animate-bounce" : ""} />
                    Kitchen Chime Config
                  </button>

                  <div className="text-xs bg-slate-200 text-slate-700 px-3 py-1 rounded-full font-bold">
                    {t('kds.high_density_mode')}
                  </div>
                </div>
              </div>

              {/* Collapsible Kitchen Alert Settings Panel */}
              {isSoundSettingsOpen && (
                <div 
                  id="kds-sound-settings-panel"
                  className="mb-5 bg-slate-50 border border-slate-200 rounded-2xl p-5 shadow-sm font-sans"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 mb-4">
                    <div className="flex items-center gap-2">
                      <Volume2 size={16} className="text-slate-700" />
                      <h3 className="font-extrabold text-sm text-slate-800 tracking-tight">Per-Device Kitchen Alert Config</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsSoundSettingsOpen(false)}
                      className="text-slate-400 hover:text-slate-600 transition-all"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Mode selector */}
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Alert Sound Mode</label>
                      <div className="grid grid-cols-3 gap-1 bg-slate-200/60 p-0.5 rounded-lg text-[10px] font-bold">
                        <button
                          type="button"
                          onClick={() => setAlertSoundMode('single')}
                          className={`py-1.5 px-1 rounded transition-all text-center ${
                            alertSoundMode === 'single'
                              ? 'bg-white text-slate-950 shadow-sm font-black'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Single Chime
                        </button>
                        <button
                          type="button"
                          onClick={() => setAlertSoundMode('loop')}
                          className={`py-1.5 px-1 rounded transition-all text-center ${
                            alertSoundMode === 'loop'
                              ? 'bg-white text-slate-950 shadow-sm font-black'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Loop Ring
                        </button>
                        <button
                          type="button"
                          onClick={() => setAlertSoundMode('disabled')}
                          className={`py-1.5 px-1 rounded transition-all text-center ${
                            alertSoundMode === 'disabled'
                              ? 'bg-white text-slate-950 shadow-sm font-black'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Mute All
                        </button>
                      </div>
                    </div>

                    {/* Alert Sound Pitch Type */}
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Sound Tone & Pitch</label>
                      <select
                        id="select-alert-sound-type"
                        value={alertSoundType}
                        onChange={(e) => setAlertSoundType(e.target.value as any)}
                        className="w-full bg-white border border-slate-200 text-slate-800 text-xs font-bold p-1.5 rounded-lg shadow-sm focus:outline-none focus:ring-1 focus:ring-slate-950 focus:border-slate-950"
                      >
                        <option value="standard">Standard Chime (G5-C6)</option>
                        <option value="high_pitch">High Pitch Alert (E6-A6-E7)</option>
                        <option value="low_buzz">Low Buzz Bell (D3-G2)</option>
                        <option value="double_high">Double High Chirp (C7-C7)</option>
                      </select>
                    </div>

                    {/* Loop Interval */}
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
                        Loop Ring Interval {alertSoundMode !== 'loop' && <span className="text-slate-400 lowercase font-medium">(Only in Loop mode)</span>}
                      </label>
                      <div className="flex items-center gap-2">
                        <select
                          id="select-alert-interval"
                          value={alertInterval}
                          disabled={alertSoundMode !== 'loop'}
                          onChange={(e) => setAlertInterval(parseInt(e.target.value, 10))}
                          className="w-full bg-white border border-slate-200 text-slate-800 text-xs font-bold p-1.5 rounded-lg shadow-sm focus:outline-none focus:ring-1 focus:ring-slate-950 focus:border-slate-950 disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          <option value="3">Every 3 seconds</option>
                          <option value="5">Every 5 seconds</option>
                          <option value="10">Every 10 seconds</option>
                          <option value="15">Every 15 seconds</option>
                          <option value="20">Every 20 seconds</option>
                          <option value="30">Every 30 seconds</option>
                        </select>
                      </div>
                    </div>

                    {/* Volume & Test Controls */}
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Volume & Diagnostics</label>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 flex items-center gap-2">
                          <Volume2 size={13} className="text-slate-400 shrink-0" />
                          <input
                            type="range"
                            min="0.05"
                            max="1"
                            step="0.05"
                            value={alertVolume}
                            onChange={(e) => setAlertVolume(parseFloat(e.target.value))}
                            className="w-full accent-slate-900 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
                          />
                          <span className="text-[10px] font-bold text-slate-500 w-8 text-right">{Math.round(alertVolume * 100)}%</span>
                        </div>
                        <button
                          id="btn-test-alert-sound"
                          type="button"
                          onClick={() => triggerKitchenAlert()}
                          className="bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-black px-2.5 py-1.5 rounded-lg transition-all shadow-sm cursor-pointer whitespace-nowrap"
                        >
                          Test Play
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3.5 pt-3.5 border-t border-slate-200/80 flex items-center justify-between text-[10px] text-slate-400 font-medium">
                    <p>⚡ Configured settings are saved locally on this physical browser device, perfect for wall-mounted tablets.</p>
                    {isAlertPlaying && (
                      <button
                        type="button"
                        onClick={() => setIsAlertPlaying(false)}
                        className="bg-red-50 hover:bg-red-100 text-red-600 font-bold px-2.5 py-1 rounded-md border border-red-100 cursor-pointer transition-all uppercase tracking-wider text-[9px]"
                      >
                        Stop Active Alarm
                      </button>
                    )}
                  </div>
                </div>
              )}

              {activeOrders.length === 0 ? (
                <div id="kds-empty-state" className="bg-white border border-dashed border-gray-300 rounded-3xl p-12 text-center text-gray-400">
                  <ChefHat size={48} className="mx-auto mb-3 text-gray-200" />
                  <p className="text-sm font-semibold">All orders prepared! Kitchen is current.</p>
                </div>
              ) : (
                <div id="kds-grid-layout" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {activeOrders.map((order) => {
                    const statusColors: any = {
                      PENDING: 'bg-amber-500 border-amber-600 text-white',
                      PREPARING: 'bg-blue-600 border-blue-700 text-white',
                      COMPLETED: 'bg-green-600 border-green-700 text-white',
                    };

                    return (
                      <div
                        id={`kds-order-card-${order.id}`}
                        key={order.id}
                        className="bg-white border border-gray-200 rounded-2xl shadow-sm flex flex-col justify-between overflow-hidden"
                      >
                        {/* Card Header */}
                        <div className="px-4 py-3 bg-slate-50 border-b border-gray-150 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-base text-gray-900">
                              {t('kds.table')} {order.tableNumber}
                            </span>
                          </div>
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded border ${statusColors[order.status]}`}>
                            {t(`kds.status.${order.status.toLowerCase()}`)}
                          </span>
                        </div>

                        {/* Card Body - Items List */}
                        <div className="p-4 flex-1 space-y-3 divide-y divide-gray-100">
                          {order.items.map((item) => {
                            const itemStatusStyles: any = {
                              PENDING: 'bg-gray-100 text-gray-500 border-gray-200',
                              PREPARING: 'bg-blue-50 text-blue-700 border-blue-100 animate-pulse',
                              DONE: 'bg-green-50 text-green-700 border-green-100 line-through',
                            };

                            return (
                              <div id={`kds-item-${item.id}`} key={item.id} className="pt-2 flex items-start justify-between gap-3 text-xs">
                                <div className="flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-extrabold bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded text-[11px]">
                                      {item.quantity}x
                                    </span>
                                    <span className="font-bold text-gray-900">
                                      {language === 'en' ? item.nameEn : item.nameMy}
                                    </span>
                                  </div>
                                  {item.notes && (
                                    <p className="text-[10px] text-red-600 font-extrabold italic mt-1 bg-red-50 px-2 py-1 rounded flex items-center gap-1">
                                      <ClipboardList size={11} className="flex-shrink-0" />
                                      <span>{item.notes}</span>
                                    </p>
                                  )}
                                </div>

                                <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                                  <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${itemStatusStyles[item.status]}`}>
                                    {t(`kds.item.${item.status.toLowerCase()}`)}
                                  </span>

                                  {item.status !== ItemStatus.DONE && (
                                    <button
                                      id={`btn-kds-prepare-item-${item.id}`}
                                      onClick={() => handleUpdateItemStatus(item.id, item.status)}
                                      className="bg-slate-900 hover:bg-slate-800 text-white px-2 py-1 rounded text-[10px] font-bold"
                                    >
                                      {item.status === ItemStatus.PENDING ? t('kds.btn.prepare') : t('kds.btn.ready')}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Card Footer */}
                        <div className="p-4 bg-gray-50 border-t border-gray-150 flex items-center justify-between">
                          <span className="text-[10px] text-gray-400 font-mono flex items-center gap-1">
                            <Clock size={12} />
                            {new Date(order.createdAt).toLocaleTimeString()}
                          </span>

                          <button
                            id={`btn-complete-order-${order.id}`}
                            onClick={() => handleUpdateOrderStatus(order.id, OrderStatus.COMPLETED)}
                            className="bg-green-600 hover:bg-green-700 text-white text-[11px] font-black px-3 py-1.5 rounded-lg transition-all"
                          >
                            {t('kds.btn.complete')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* DONE ORDERS VIEW */}
          {activeTab === 'done_orders' && (
            <div id="done-orders-pane">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-extrabold text-lg text-slate-800 tracking-tight">
                  {language === 'my' ? 'ပြီးစီးပြီး အော်ဒါမှတ်တမ်း' : 'Done Order History'} ({doneOrders.length})
                </h2>
                <div className="text-xs bg-green-100 text-green-800 px-3 py-1 rounded-full font-bold">
                  {language === 'my' ? 'ပြီးစီးပြီးဖြစ်သော အော်ဒါများ' : 'Completed Kitchen Orders'}
                </div>
              </div>

              {doneOrders.length === 0 ? (
                <div id="done-orders-empty-state" className="bg-white border border-dashed border-gray-300 rounded-3xl p-12 text-center text-gray-400">
                  <Clock size={48} className="mx-auto mb-3 text-gray-200" />
                  <p className="text-sm font-semibold">
                    {language === 'my' ? 'ပြီးစီးပြီး အော်ဒါမှတ်တမ်း မရှိသေးပါ။' : 'No done orders yet.'}
                  </p>
                </div>
              ) : (
                <div id="done-orders-grid-layout" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {doneOrders.map((order) => {
                    return (
                      <div
                        id={`done-order-card-${order.id}`}
                        key={order.id}
                        className="bg-white border border-gray-200 rounded-2xl shadow-sm flex flex-col justify-between overflow-hidden opacity-90 hover:opacity-100 transition-opacity"
                      >
                        {/* Card Header */}
                        <div className="px-4 py-3 bg-slate-50 border-b border-gray-150 flex items-center justify-between">
                          <span className="font-black text-base text-slate-900">
                            {t('kds.table')} {order.tableNumber}
                          </span>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded border bg-green-600 border-green-700 text-white">
                            {language === 'my' ? 'ပြီးစီးပြီး' : 'Done'}
                          </span>
                        </div>

                        {/* Card Body - Items List */}
                        <div className="p-4 flex-1 space-y-3 divide-y divide-gray-100">
                          {order.items.map((item) => (
                            <div id={`done-kds-item-${item.id}`} key={item.id} className="pt-2 flex items-start justify-between gap-3 text-xs">
                              <div className="flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-extrabold bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded text-[11px]">
                                    {item.quantity}x
                                  </span>
                                  <span className="font-bold text-gray-900 line-through text-gray-400">
                                    {language === 'en' ? item.nameEn : item.nameMy}
                                  </span>
                                </div>
                                {item.notes && (
                                  <p className="text-[10px] text-gray-400 italic mt-1 bg-gray-50 px-2 py-1 rounded flex items-center gap-1">
                                    <ClipboardList size={11} className="flex-shrink-0" />
                                    <span>{item.notes}</span>
                                  </p>
                                )}
                              </div>
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded border bg-green-50 text-green-700 border-green-100">
                                {t('kds.item.done')}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Card Footer */}
                        <div className="p-4 bg-slate-50 border-t border-gray-150 flex items-center justify-between text-[10px] text-gray-400 font-mono">
                          <span className="flex items-center gap-1">
                            <Clock size={12} />
                            {new Date(order.createdAt).toLocaleTimeString()}
                          </span>
                          <span className="font-bold text-gray-500">
                            ID: #{order.id.slice(0, 8)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 2. CASHIER TERMINAL & BILLING VIEW */}
          {activeTab === 'cashier' && (
            <div id="cashier-pane">
              <h2 className="font-extrabold text-lg text-slate-800 tracking-tight mb-4">{t('cash.title')}</h2>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Cashier List Column with Tab Toggles */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="flex items-center gap-3 border-b border-gray-200 pb-2">
                    <button
                      id="btn-cashier-tab-unpaid"
                      onClick={() => setCashierSubTab('unpaid')}
                      className={`text-xs font-black uppercase tracking-wider pb-1.5 border-b-2 transition-all cursor-pointer ${
                        cashierSubTab === 'unpaid'
                          ? 'border-red-600 text-red-600'
                          : 'border-transparent text-gray-400 hover:text-gray-600'
                      }`}
                    >
                      {t('cash.unpaid_orders')} ({unpaidOrders.length})
                    </button>
                    <button
                      id="btn-cashier-tab-history"
                      onClick={() => setCashierSubTab('history')}
                      className={`text-xs font-black uppercase tracking-wider pb-1.5 border-b-2 transition-all cursor-pointer ${
                        cashierSubTab === 'history'
                          ? 'border-green-600 text-green-600'
                          : 'border-transparent text-gray-400 hover:text-gray-600'
                      }`}
                    >
                      {language === 'my' ? 'ငွေချေပြီး စာရင်းမှတ်တမ်း' : 'Paid Bill History'} ({paidOrders.length})
                    </button>
                  </div>

                  {cashierSubTab === 'unpaid' ? (
                    <div id="unpaid-bills-list" className="space-y-3">
                      {unpaidOrders.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-gray-400">
                          <CreditCard size={48} className="mx-auto mb-2 text-gray-200" />
                          <p className="text-xs font-semibold">All dining tables paid! Bookings current.</p>
                        </div>
                      ) : (
                        unpaidOrders.map((order) => (
                          <div
                            id={`unpaid-order-card-${order.id}`}
                            key={order.id}
                            className={`bg-white p-4 border rounded-2xl flex items-center justify-between shadow-sm transition-all cursor-pointer ${
                              selectedOrderReceipt?.id === order.id
                                ? 'border-red-500 ring-1 ring-red-500 bg-red-50/10'
                                : 'border-gray-200 hover:border-red-300'
                            }`}
                            onClick={() => setSelectedOrderReceipt(order)}
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-red-50 text-red-600 rounded-xl flex flex-col items-center justify-center font-extrabold border border-red-100 shadow-sm">
                                <span className="text-[10px] uppercase text-red-500">Tbl</span>
                                <span className="text-base font-black leading-none">{order.tableNumber}</span>
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="font-bold text-sm text-gray-800">Order: #{order.id.slice(0, 8)}</h4>
                                  <span className="text-[10px] bg-amber-50 text-amber-700 font-extrabold border border-amber-100 px-1.5 py-0.5 rounded">
                                    {t(`kds.status.${order.status.toLowerCase()}`)}
                                  </span>
                                </div>
                                <p className="text-[10px] text-gray-400 font-mono mt-1">
                                  {new Date(order.createdAt).toLocaleTimeString()} • {order.items.length} items
                                </p>
                              </div>
                            </div>

                            <div className="text-right flex items-center gap-4">
                              <div>
                                <span className="text-[10px] text-gray-400 font-medium block">Total Bill</span>
                                <span className="font-black text-red-600 font-mono text-sm">
                                  {order.totalPrice.toLocaleString()} {t('currency.symbol')}
                                </span>
                              </div>
                              <span className="text-gray-400 font-bold">&rsaquo;</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  ) : (
                    <div id="paid-bills-list" className="space-y-3">
                      {paidOrders.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-gray-400">
                          <Clock size={48} className="mx-auto mb-2 text-gray-200 animate-pulse" />
                          <p className="text-xs font-semibold">No bills paid yet today.</p>
                        </div>
                      ) : (
                        paidOrders.map((order) => (
                          <div
                            id={`paid-order-card-${order.id}`}
                            key={order.id}
                            className={`bg-white p-4 border rounded-2xl flex items-center justify-between shadow-sm transition-all cursor-pointer ${
                              selectedOrderReceipt?.id === order.id
                                ? 'border-green-500 ring-1 ring-green-500 bg-green-50/10'
                                : 'border-gray-200 hover:border-green-300'
                            }`}
                            onClick={() => setSelectedOrderReceipt(order)}
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-green-50 text-green-600 rounded-xl flex flex-col items-center justify-center font-extrabold border border-green-100 shadow-sm">
                                <span className="text-[10px] uppercase text-green-500">Tbl</span>
                                <span className="text-base font-black leading-none">{order.tableNumber}</span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <h4 className="font-bold text-sm text-gray-800">Order: #{order.id.slice(0, 8)}</h4>
                                  <span className="text-[10px] bg-green-100 text-green-800 font-extrabold border border-green-200 px-1.5 py-0.5 rounded flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                                    {language === 'my' ? 'ငွေချေပြီး' : 'PAID'}
                                  </span>
                                </div>
                                <div className="mt-1 space-y-0.5">
                                  <p className="text-[10px] text-gray-400 font-mono">
                                    {new Date(order.createdAt).toLocaleTimeString()} • {order.items.length} items
                                  </p>
                                  <p className="text-[10px] text-gray-500 truncate max-w-md">
                                    {order.items.map(i => `${i.quantity}x ${language === 'en' ? i.nameEn : i.nameMy}`).join(', ')}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="text-right flex items-center gap-4">
                              <div>
                                <span className="text-[10px] text-gray-400 font-medium block">Bill Settled</span>
                                <span className="font-black text-green-600 font-mono text-sm">
                                  {order.totalPrice.toLocaleString()} {t('currency.symbol')}
                                </span>
                              </div>
                              <span className="text-gray-400 font-bold">&rsaquo;</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Cashier Receipt Mock Printing Panel */}
                <div className="lg:col-span-1">
                  <div className="sticky top-[140px] bg-white border border-gray-200 rounded-3xl p-5 shadow-md flex flex-col justify-between">
                    {selectedOrderReceipt ? (
                      <div id="invoice-receipt-container">
                        <div className="border-b border-dashed border-gray-200 pb-4 text-center">
                          <h3 className="font-black text-sm tracking-tight">{t('cash.receipt.title')}</h3>
                          <p className="text-[10px] text-gray-500 mt-1">SME POS Myanmar Outlet</p>
                          <p className="text-[9px] text-gray-400 font-mono mt-0.5">Table {selectedOrderReceipt.tableNumber} • Date: {new Date().toLocaleDateString()}</p>
                        </div>

                        {/* Invoice Items */}
                        <div className="my-4 space-y-2 max-h-48 overflow-y-auto pr-1">
                          {selectedOrderReceipt.items.map((item) => (
                            <div id={`receipt-item-${item.id}`} key={item.id} className="flex justify-between text-xs text-gray-700">
                              <span>
                                {item.quantity}x {language === 'en' ? item.nameEn : item.nameMy}
                              </span>
                              <span className="font-mono">{(item.price * item.quantity).toLocaleString()}</span>
                            </div>
                          ))}
                        </div>

                        {/* Calculations */}
                        <div className="border-t border-dashed border-gray-200 pt-3 space-y-1.5 text-xs">
                          <div className="flex justify-between text-gray-500">
                            <span>Subtotal</span>
                            <span className="font-mono">{selectedOrderReceipt.totalPrice.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-gray-500">
                            <span>{t('cash.receipt.tax')}</span>
                            <span className="font-mono">{(selectedOrderReceipt.totalPrice * 0.05).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between font-black text-sm text-gray-900 pt-1.5 border-t border-gray-150">
                            <span>{t('cash.receipt.grand')}</span>
                            <span className="font-mono text-red-600">{(selectedOrderReceipt.totalPrice * 1.05).toLocaleString()} {t('currency.symbol')}</span>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="mt-6 space-y-2">
                          {selectedOrderReceipt.paymentStatus === PaymentStatus.PAID ? (
                            <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 p-3 rounded-xl text-center text-xs font-black flex items-center justify-center gap-1.5 shadow-sm">
                              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                              <span>{language === 'my' ? 'ငွေချေပြီး (စစ်ဆေးပြီး)' : 'PAID (VERIFIED)'}</span>
                            </div>
                          ) : (
                            <button
                              id="btn-confirm-payment-cashier"
                              onClick={() => handleCheckoutPayment(selectedOrderReceipt.id)}
                              className="w-full bg-red-600 hover:bg-red-700 text-white text-xs font-black py-2.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5"
                            >
                              <CreditCard size={14} />
                              {t('cash.btn.pay')}
                            </button>
                          )}
                          <button
                            id="btn-print-receipt-paper"
                            onClick={() => alert('Receipt printing sent to local Bluetooth POS Printer (Mock).')}
                            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 border border-gray-200"
                          >
                            <Printer size={14} />
                            {t('cash.print_receipt')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-16 text-gray-400 flex flex-col items-center">
                        <Printer size={32} className="text-gray-200 mb-2 animate-pulse" />
                        <p className="text-xs font-bold">Select a bill from left to preview/print the receipt.</p>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* 3. SEATING DYNAMIC QR MANAGER VIEW */}
          {activeTab === 'tables' && (
            <div id="tables-pane">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                  <h2 className="font-extrabold text-lg text-slate-800 tracking-tight">{t('cash.table_sessions')}</h2>
                  
                  {/* Visual Toggle for Grid vs Floor Plan */}
                  <div className="flex items-center gap-0.5 bg-gray-100 border border-gray-200/80 p-0.5 rounded-xl text-xs font-bold self-start">
                    <button
                      id="toggle-view-grid"
                      type="button"
                      onClick={() => setSeatingViewMode('grid')}
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                        seatingViewMode === 'grid'
                          ? 'bg-white text-slate-950 shadow-sm font-black'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <LayoutGrid size={13} />
                      Grid View
                    </button>
                    <button
                      id="toggle-view-floor"
                      type="button"
                      onClick={() => setSeatingViewMode('floor')}
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                        seatingViewMode === 'floor'
                          ? 'bg-white text-slate-950 shadow-sm font-black'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Map size={13} />
                      Floor Plan
                    </button>
                  </div>

                  {/* Floor Plan Edit Layout Controls */}
                  {seatingViewMode === 'floor' && (
                    <div className="flex items-center gap-2">
                      <button
                        id="toggle-edit-layout"
                        type="button"
                        onClick={() => {
                          setIsEditLayoutMode(!isEditLayoutMode);
                          setSelectedFloorTableId(null); // Close active popover
                        }}
                        className={`text-xs font-black py-1.5 px-3 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
                          isEditLayoutMode
                            ? 'bg-amber-500 text-white border-amber-600 shadow-md'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <Bolt size={13} />
                        {isEditLayoutMode ? 'Finish Layout' : 'Edit Layout'}
                      </button>
                      
                      {isEditLayoutMode && (
                        <button
                          id="reset-layout"
                          type="button"
                          onClick={() => {
                            if (window.confirm('Are you sure you want to reset all tables to their default positions?')) {
                              setTablePositions({});
                              localStorage.removeItem(`tablePositions_${selectedBranchId}`);
                            }
                          }}
                          className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold py-1.5 px-3 rounded-xl transition-all cursor-pointer"
                        >
                          Reset Positions
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {tables.length > 0 && (
                  <a
                    id="btn-print-all-tables"
                    href={`/?print_all_qrs=true&branchId=${selectedBranchId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-black py-2.5 px-4 rounded-xl transition-all shadow flex items-center justify-center gap-1.5 cursor-pointer max-w-xs self-start sm:self-auto"
                  >
                    <Printer size={14} />
                    Print All Tables
                  </a>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left Side: Tables Grid or Floor Plan View */}
                <div className="lg:col-span-2">
                  {seatingViewMode === 'grid' ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {tables.map((tbl) => {
                        const tableOrders = orders.filter((o) => o.tableId === tbl.id);
                        const latestOrder = tableOrders.length > 0
                          ? [...tableOrders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]
                          : null;
                        const hasOpenOrders = tableOrders.some(
                          (o) => o.status !== OrderStatus.COMPLETED &&
                                 o.status !== OrderStatus.CANCELLED
                        );
                        const hasUnpaidOrders = tableOrders.some(
                          (o) => o.paymentStatus === PaymentStatus.UNPAID &&
                                 o.status !== OrderStatus.CANCELLED
                        );

                        let cardBorderClass = "";
                        let badgeColorClass = "";
                        let badgeText = "";
                        let dotColorClass = "";

                        if (hasOpenOrders) {
                          cardBorderClass = "border-red-200 hover:border-red-300 border-t-4 border-t-red-500 shadow-red-50/50";
                          badgeColorClass = "bg-red-50 text-red-700 border-red-200 animate-pulse";
                          badgeText = "Active";
                          dotColorClass = "bg-red-500";
                        } else if (hasUnpaidOrders) {
                          cardBorderClass = "border-amber-200 hover:border-amber-300 border-t-4 border-t-amber-500 shadow-amber-50/50";
                          badgeColorClass = "bg-amber-50 text-amber-700 border-amber-200";
                          badgeText = "Pending Payment";
                          dotColorClass = "bg-amber-500";
                        } else {
                          cardBorderClass = "border-emerald-200 hover:border-emerald-300 border-t-4 border-t-emerald-500 shadow-emerald-50/50";
                          badgeColorClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
                          badgeText = "Idle";
                          dotColorClass = "bg-emerald-500";
                        }

                        return (
                          <div
                            id={`seating-table-card-${tbl.id}`}
                            key={tbl.id}
                            className={`bg-white p-4 border rounded-2xl flex flex-col justify-between hover:scale-[1.01] transition-all duration-300 shadow-sm ${cardBorderClass}`}
                          >
                            <div>
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <h4 className="font-black text-gray-900 text-sm font-sans">Table {tbl.number}</h4>
                                    <span className={`border px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider flex items-center gap-1 ${badgeColorClass}`}>
                                      <span className={`w-1.5 h-1.5 rounded-full ${dotColorClass}`}></span>
                                      {badgeText}
                                    </span>
                                    <div className="relative group inline-block">
                                      <HelpCircle size={12} className="text-gray-400 hover:text-gray-600 transition-all cursor-help" />
                                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block w-48 bg-slate-900 text-white text-[10px] p-2.5 rounded-xl shadow-xl z-50 leading-relaxed font-sans normal-case tracking-normal">
                                        <p className="font-black border-b border-slate-800 pb-1 mb-1 text-amber-400 uppercase tracking-wider text-[9px]">Status Indicator</p>
                                        <p className="mb-1"><span className="text-red-400 font-bold">Active</span>: Dining with active/uncompleted orders in kitchen.</p>
                                        <p className="mb-1"><span className="text-amber-400 font-bold">Pending Payment</span>: Food served, awaiting checkout payment.</p>
                                        <p><span className="text-emerald-400 font-bold">Idle</span>: Paid, clean, and completely available.</p>
                                        <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-900"></div>
                                      </div>
                                    </div>
                                  </div>
                                  <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1 mt-1">
                                    <Users size={12} /> {tbl.seats} Seats
                                  </span>
                                </div>
                                {(user.role === UserRole.SUPER_ADMIN || user.role === UserRole.BRAND_ADMIN || user.role === UserRole.BRANCH_MANAGER) && (
                                  <button
                                    id={`btn-table-delete-${tbl.id}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteTable(tbl.id, tbl.number);
                                    }}
                                    title="Delete Table"
                                    className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-full transition-all cursor-pointer"
                                  >
                                    <Trash2 size={13} className="pointer-events-none" />
                                  </button>
                                )}
                              </div>
                              <p className="text-[10px] text-gray-500">Dual-language ordering active.</p>

                              {hasOpenOrders && latestOrder && (
                                <div className="mt-2.5 pt-2 border-t border-dashed border-gray-150 flex justify-between items-center text-[10px] text-amber-700 font-bold font-sans">
                                  <span className="flex items-center gap-1 text-gray-400 font-medium">
                                    <Clock size={11} /> Last Order:
                                  </span>
                                  <span>
                                    {(() => {
                                      try {
                                        return new Date(latestOrder.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                      } catch (e) {
                                        return '';
                                      }
                                    })()}
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="mt-4 flex flex-col gap-1.5">
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  id={`btn-table-gen-qr-${tbl.id}`}
                                  onClick={() => handleGenerateQR(tbl.id, tbl.number)}
                                  className="bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-black py-2 rounded-lg transition-all flex items-center justify-center gap-1"
                                >
                                  <QrCode size={10} />
                                  {t('cash.btn.generate_qr')}
                                </button>
                                <button
                                  id={`btn-table-clear-${tbl.id}`}
                                  onClick={() => handleClearTableSession(tbl.id)}
                                  className="bg-red-50 hover:bg-red-100 text-red-700 text-[10px] font-black py-2 rounded-lg transition-all flex items-center justify-center gap-1 border border-red-100"
                                >
                                  <Trash2 size={10} />
                                  Revoke
                                </button>
                              </div>
                              {!hasOpenOrders && (
                                <button
                                  id={`btn-table-quick-clean-${tbl.id}`}
                                  onClick={() => handleQuickCleanTable(tbl.id)}
                                  className="w-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10px] font-black py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                                >
                                  <Sparkles size={11} className="text-emerald-600 animate-pulse" />
                                  Quick Clean
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {/* Add New Table Button (Dashed Empty Card) */}
                      {(user.role === UserRole.SUPER_ADMIN || user.role === UserRole.BRAND_ADMIN || user.role === UserRole.BRANCH_MANAGER) && (
                        <button
                          id="btn-add-new-table"
                          onClick={() => setIsAddModalOpen(true)}
                          className="border-2 border-dashed border-slate-200 hover:border-red-500 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 hover:bg-red-50/20 transition-all cursor-pointer min-h-[140px] h-full"
                        >
                          <div className="p-2 bg-slate-50 text-slate-400 rounded-full border border-slate-100 shadow-sm hover:text-red-500 hover:border-red-100 hover:bg-red-50">
                            <Plus size={20} />
                          </div>
                          <span className="text-xs font-bold text-slate-500 hover:text-red-600">Add New Table</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    /* GRAPHICAL BLUEPRINT-STYLE FLOOR PLAN LAYOUT */
                    <div className="bg-slate-950 border border-slate-800/80 rounded-3xl p-6 relative w-full min-h-[580px] overflow-hidden shadow-2xl select-none font-sans">
                      {/* Architectural Grid Blueprint Lines */}
                      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:24px_24px] opacity-25"></div>

                      {/* Station Labeled Zones & Structural Details */}
                      {/* 1. Kitchen hot-pass strip */}
                      <div className="absolute top-0 left-0 right-0 h-14 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-6 z-10 shadow-sm">
                        <div className="flex items-center gap-2">
                          <ChefHat size={14} className="text-red-400" />
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">KITCHEN HOT-PASS & BEVERAGE DISPATCH</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-emerald-500 block animate-pulse"></span>
                          <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider">KDS Feed Sync Active</span>
                        </div>
                      </div>

                      {/* Layout Drag Banner Alert */}
                      {isEditLayoutMode && (
                        <div className="absolute top-16 left-6 right-6 bg-amber-500/10 border border-amber-500/30 py-2.5 px-4 rounded-xl flex items-center justify-between z-20 text-[11px] text-amber-200 shadow-lg backdrop-blur-md">
                          <div className="flex items-center gap-2">
                            <Sparkles size={13} className="text-amber-400 animate-pulse" />
                            <span><strong>Layout Edit Mode:</strong> Drag tables anywhere to reorganize your restaurant floor plan. Positions are saved instantly!</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsEditLayoutMode(false)}
                            className="bg-amber-500/20 hover:bg-amber-500/35 text-amber-100 font-extrabold px-2.5 py-1 rounded-lg text-[9px] uppercase tracking-wider cursor-pointer transition-all"
                          >
                            Done
                          </button>
                        </div>
                      )}

                      {/* 2. Bar area corner booth */}
                      <div className="absolute bottom-0 left-0 w-36 h-28 bg-slate-900/60 border-t border-r border-slate-800/80 p-3.5 flex flex-col justify-end z-10 rounded-tr-3xl">
                        <span className="text-[8px] font-black uppercase tracking-widest text-slate-500 mb-1">BAR STATION</span>
                        <div className="w-full h-1 bg-slate-800 rounded mb-1"></div>
                        <span className="text-[8px] text-slate-400 font-bold">Coffee & Drinks Lounge</span>
                      </div>

                      {/* 3. Reception & main entrance stand */}
                      <div className="absolute bottom-4 right-4 bg-slate-900/90 border border-slate-800/60 px-4 py-3 rounded-2xl flex flex-col items-end z-10 shadow-lg">
                        <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest">MAIN LOBBY</span>
                        <span className="text-[10px] text-slate-200 font-bold mt-0.5">Reception Entrance</span>
                        <div className="text-[8px] text-slate-500 font-semibold mt-1">Guest Hostess stand</div>
                      </div>

                      {/* 4. Floor Watermark labels for zones */}
                      <div className="absolute top-20 left-10 pointer-events-none text-slate-800/40 uppercase tracking-[0.2em] font-black text-[10px]">
                        Lounge Booths
                      </div>
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none text-slate-800/30 uppercase tracking-[0.3em] font-black text-xs">
                        Main Dining Floor
                      </div>
                      <div className="absolute top-20 right-10 pointer-events-none text-slate-800/40 uppercase tracking-[0.2em] font-black text-[10px]">
                        Window Alcoves
                      </div>

                      {/* Dynamic Interactive Tables Map */}
                      <div className="relative w-full h-[480px] mt-12" id="floor-plan-container">
                        {tables.map((tbl, idx) => {
                          const tableOrders = orders.filter((o) => o.tableId === tbl.id);
                          const latestOrder = tableOrders.length > 0
                            ? [...tableOrders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]
                            : null;
                          const hasOpenOrders = tableOrders.some(
                            (o) => o.status !== OrderStatus.COMPLETED &&
                                   o.status !== OrderStatus.CANCELLED
                          );
                          const hasUnpaidOrders = tableOrders.some(
                            (o) => o.paymentStatus === PaymentStatus.UNPAID &&
                                   o.status !== OrderStatus.CANCELLED
                          );

                          // Style parameters based on table occupancy status
                          let statusText = "Idle";
                          let bgClass = "bg-slate-900 hover:bg-slate-800 border-emerald-500/80 shadow-emerald-950/40 text-emerald-100";
                          let glowClass = "bg-emerald-500";

                          if (hasOpenOrders) {
                            statusText = "Active";
                            bgClass = "bg-slate-900 hover:bg-slate-800 border-red-500/80 shadow-red-950/40 text-red-100 animate-pulse";
                            glowClass = "bg-red-500";
                          } else if (hasUnpaidOrders) {
                            statusText = "Pending Payment";
                            bgClass = "bg-slate-900 hover:bg-slate-800 border-amber-500/80 shadow-amber-950/40 text-amber-100";
                            glowClass = "bg-amber-500";
                          }

                          const pos = getTablePosition(tbl.id, idx);
                          const seatCount = tbl.seats || 4;
                          const chairs = Array.from({ length: seatCount });
                          const isPopoverOpen = selectedFloorTableId === tbl.id;

                          return (
                            <div
                              key={tbl.id}
                              className={`absolute ${isEditLayoutMode ? "" : "transition-all duration-500 ease-out"}`}
                              style={{ left: pos.left, top: pos.top }}
                            >
                              {/* Physical chairs array around table object */}
                              <div className="absolute inset-0 -m-3 pointer-events-none">
                                {chairs.map((_, cIdx) => {
                                  const angle = (cIdx * 360) / seatCount;
                                  const radius = 28; // px radius
                                  const cLeft = 50 + radius * Math.cos((angle * Math.PI) / 180);
                                  const cTop = 50 + radius * Math.sin((angle * Math.PI) / 180);
                                  return (
                                    <div
                                      key={cIdx}
                                      className={`absolute w-2 h-2 rounded-full transition-all duration-300 ${
                                        hasOpenOrders ? 'bg-red-500/60 scale-110' : hasUnpaidOrders ? 'bg-amber-500/50' : 'bg-slate-700'
                                      }`}
                                      style={{
                                        left: `${cLeft}%`,
                                        top: `${cTop}%`,
                                        transform: 'translate(-50%, -50%)',
                                      }}
                                    ></div>
                                  );
                                })}
                              </div>

                              {/* Interactive Table Button */}
                              <button
                                type="button"
                                onPointerDown={(e) => handleTablePointerDown(e, tbl.id)}
                                onPointerMove={(e) => handleTablePointerMove(e, tbl.id)}
                                onPointerUp={(e) => handleTablePointerUp(e, tbl.id)}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (e.currentTarget.dataset.hasDragged === 'true') {
                                    return;
                                  }
                                  if (isEditLayoutMode) {
                                    return; // Don't trigger actions in edit mode
                                  }
                                  setSelectedFloorTableId(isPopoverOpen ? null : tbl.id);
                                  handleGenerateQR(tbl.id, tbl.number);
                                }}
                                className={`w-14 h-14 sm:w-16 sm:h-16 relative z-10 flex flex-col items-center justify-center border-2 shadow-lg cursor-pointer transition-all ${
                                  isEditLayoutMode
                                    ? 'cursor-move border-amber-400 bg-slate-900 text-amber-200 shadow-amber-950/20 scale-105 border-dashed'
                                    : bgClass
                                } ${
                                  seatCount <= 2 ? 'rounded-full' : seatCount >= 6 ? 'rounded-xl w-20 h-14 sm:w-24 sm:h-16' : 'rounded-2xl'
                                } ${isPopoverOpen ? 'scale-110 ring-2 ring-white/50 border-white' : ''}`}
                                style={{ touchAction: 'none' }}
                              >
                                <span className="font-black text-[11px] sm:text-xs tracking-tight">T-{tbl.number}</span>
                                <span className="text-[8px] opacity-75 font-mono flex items-center gap-0.5 mt-0.5">
                                  <Users size={8} /> {seatCount}P
                                </span>
                                
                                {/* Top corner status glow indicator */}
                                <span className="absolute -top-1 -right-1 flex h-2 w-2">
                                  {hasOpenOrders && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>}
                                  <span className={`relative inline-flex rounded-full h-2 w-2 ${glowClass}`}></span>
                                </span>
                              </button>

                              {/* Beautiful Hover / Click Floating Popover Panel */}
                              {isPopoverOpen && (
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 bg-slate-900 border border-slate-800 p-3.5 rounded-2xl shadow-2xl z-50 w-52 leading-normal text-slate-200 font-sans">
                                  <div className="flex justify-between items-center pb-2 border-b border-slate-800 mb-2">
                                    <h5 className="font-extrabold text-[11px] text-slate-100 flex items-center gap-1">
                                      <span className={`h-1.5 w-1.5 rounded-full ${glowClass}`}></span>
                                      Table {tbl.number}
                                    </h5>
                                    <button 
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedFloorTableId(null);
                                      }}
                                      className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                                    >
                                      <X size={10} />
                                    </button>
                                  </div>

                                  <div className="space-y-1 text-[10px] mb-3">
                                    <p className="flex justify-between"><span className="text-slate-400">Capacity:</span> <span className="font-bold">{seatCount} Seats</span></p>
                                    <p className="flex justify-between">
                                      <span className="text-slate-400">Status:</span> 
                                      <span className={`font-black ${hasOpenOrders ? 'text-red-400' : hasUnpaidOrders ? 'text-amber-400' : 'text-emerald-400'}`}>
                                        {statusText}
                                      </span>
                                    </p>
                                    {hasOpenOrders && latestOrder && (
                                      <p className="text-[9px] text-slate-400 flex items-center gap-1 border-t border-slate-800/60 pt-1.5 mt-1">
                                        <Clock size={9} /> Last order: {(() => {
                                          try {
                                            return new Date(latestOrder.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                          } catch (e) {
                                            return '';
                                          }
                                        })()}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex flex-col gap-1 text-[10px]">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleGenerateQR(tbl.id, tbl.number);
                                        setSelectedFloorTableId(null);
                                      }}
                                      className="w-full bg-slate-800 hover:bg-slate-700 text-white font-black py-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer"
                                    >
                                      <QrCode size={10} />
                                      {t('cash.btn.generate_qr')}
                                    </button>
                                    
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleClearTableSession(tbl.id);
                                        setSelectedFloorTableId(null);
                                      }}
                                      className="w-full bg-red-950/50 hover:bg-red-900/60 text-red-300 font-bold py-1.5 rounded-lg transition-all flex items-center justify-center gap-1 border border-red-900/40 cursor-pointer"
                                    >
                                      <Trash2 size={10} />
                                      Revoke Session
                                    </button>

                                    {!hasOpenOrders && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          handleQuickCleanTable(tbl.id);
                                          setSelectedFloorTableId(null);
                                        }}
                                        className="w-full bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-300 font-black py-1.5 rounded-lg transition-all flex items-center justify-center gap-1 border border-emerald-900/40 mt-0.5 cursor-pointer"
                                      >
                                        <Sparkles size={10} />
                                        Quick Clean
                                      </button>
                                    )}
                                  </div>

                                  {/* Arrow triangle indicator */}
                                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-slate-900"></div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Add Table Floating Button inside floor plan */}
                      {(user.role === UserRole.SUPER_ADMIN || user.role === UserRole.BRAND_ADMIN || user.role === UserRole.BRANCH_MANAGER) && (
                        <button
                          id="btn-add-table-floor"
                          type="button"
                          onClick={() => setIsAddModalOpen(true)}
                          className="absolute bottom-4 left-4 bg-red-600 hover:bg-red-700 text-white font-black text-[10px] py-2 px-3 rounded-xl shadow-lg transition-all flex items-center gap-1 z-10 cursor-pointer uppercase tracking-wider"
                        >
                          <Plus size={12} />
                          Add Table
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Generated QR Mock Card Display */}
                <div className="lg:col-span-1">
                  <div className="sticky top-[140px] bg-white border border-gray-200 rounded-3xl p-5 shadow-md text-center flex flex-col items-center">
                    {generatedQr ? (
                      <div id="seating-qr-output" className="w-full">
                        {/* Printable container that is isolated and nicely formatted on print */}
                        <div id="printable-qr-area" className="p-4 bg-white rounded-2xl flex flex-col items-center">
                          <h4 className="font-extrabold text-lg text-gray-950 mb-1 print:text-2xl">
                            Table {generatedQr.number}
                          </h4>
                          <p className="text-[11px] text-gray-500 mb-4 font-semibold print:text-sm print:mb-6">Scan to Order & Pay at Table</p>

                          {/* Interactive Scannable QR Code */}
                          <div className="w-44 h-44 bg-white border border-gray-200 rounded-2xl mx-auto flex items-center justify-center p-2.5 shadow-inner print:w-64 print:h-64 print:border-none print:shadow-none">
                            <img
                              id="img-scannable-qr-code"
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
                                `${window.location.protocol}//${window.location.host}/table-order?token=${generatedQr.token}`
                              )}`}
                              alt={`Table ${generatedQr.number} QR Code`}
                              className="w-full h-full object-contain"
                              referrerPolicy="no-referrer"
                            />
                          </div>

                          <div className="mt-4 text-center hidden print:block text-xs text-gray-400 font-medium tracking-wider">
                            scanme QR Self-Ordering
                          </div>
                        </div>

                        <div className="mt-2 text-center">
                          <button
                            id="btn-copy-qr-link"
                            onClick={() => {
                              const fullUrl = `${window.location.protocol}//${window.location.host}/table-order?token=${generatedQr.token}`;
                              navigator.clipboard.writeText(fullUrl);
                              showNotificationToast('Customer link copied to clipboard!');
                            }}
                            className="text-[10px] text-red-600 hover:text-red-700 font-bold underline"
                          >
                            Copy Customer Link
                          </button>
                        </div>

                        <div className="mt-4 space-y-2 w-full">
                          <a
                            id="btn-print-qr"
                            href={`/?print_qr=true&number=${encodeURIComponent(generatedQr.number)}&token=${encodeURIComponent(generatedQr.token)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-black py-2 rounded-lg transition-all text-center shadow flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Printer size={13} />
                            Print QR Code
                          </a>

                          <a
                            id="btn-customer-preview-tab"
                            href={`/table-order?token=${generatedQr.token}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full bg-red-600 hover:bg-red-700 text-white text-xs font-black py-2 rounded-lg transition-all text-center shadow flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Flame size={13} />
                            Seated Customer Preview
                          </a>
                          
                          <button
                            id="btn-clear-qr-view"
                            onClick={() => setGeneratedQr(null)}
                            className="w-full text-center text-[10px] text-gray-400 hover:text-gray-900 font-bold block pt-1"
                          >
                            Hide Preview
                          </button>
                        </div>

                        {/* Print styles block */}
                        <style>{`
                          @media print {
                            body * {
                              visibility: hidden !important;
                            }
                            #printable-qr-area, #printable-qr-area * {
                              visibility: visible !important;
                            }
                            #printable-qr-area {
                              position: fixed !important;
                              left: 50% !important;
                              top: 45% !important;
                              transform: translate(-50%, -50%) !important;
                              width: 320px !important;
                              height: auto !important;
                              display: flex !important;
                              flex-direction: column !important;
                              align-items: center !important;
                              justify-content: center !important;
                              background: white !important;
                              border: 2px solid #e2e8f0 !important;
                              border-radius: 24px !important;
                              padding: 32px !important;
                              box-shadow: none !important;
                              margin: 0 !important;
                            }
                          }
                        `}</style>
                      </div>
                    ) : (
                      <div className="py-16 text-gray-400 flex flex-col items-center">
                        <QrCode size={40} className="text-gray-200 mb-2 animate-bounce" />
                        <p className="text-xs font-bold">Select "Generate QR" to load a dynamic scannable customer session.</p>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

        </section>

      </main>

      {/* Add New Table Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden transform transition-all duration-300 scale-100">
            {/* Header */}
            <div className="bg-slate-50 border-b border-slate-100 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-800">
                <Plus size={18} className="text-red-500" />
                <h3 className="font-extrabold text-base tracking-tight">Add New Dining Table</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setNewTableNumber('');
                  setNewTableSeats(4);
                  setSaveError('');
                }}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content / Form */}
            <form onSubmit={handleCreateTable} className="p-6 space-y-4">
              {saveError && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-xs font-bold rounded-xl flex items-center gap-2">
                  <AlertTriangle size={14} className="flex-shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5 font-sans">
                  Table Name / Number
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Table 9, Private Room A"
                  value={newTableNumber}
                  onChange={(e) => setNewTableNumber(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5 font-sans">
                  Seat Capacity
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  required
                  value={newTableSeats}
                  onChange={(e) => setNewTableSeats(parseInt(e.target.value) || '')}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all text-slate-800"
                />
              </div>

              {/* Footer Actions */}
              <div className="flex gap-3 pt-4 border-t border-slate-50">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setNewTableNumber('');
                    setNewTableSeats(4);
                    setSaveError('');
                  }}
                  className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl text-xs font-bold tracking-tight transition-all cursor-pointer text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingTable}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-2xl text-xs font-bold tracking-tight transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:bg-red-400 disabled:cursor-not-allowed"
                >
                  {isSavingTable ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus size={14} />
                      Create Table
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
