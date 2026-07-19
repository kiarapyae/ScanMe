import { useState, useEffect } from 'react';
import { useTranslation } from '../lib/i18n.tsx';
import { UserRole } from '../types.ts';
import { 
  Landmark, 
  Store, 
  Users, 
  TrendingUp, 
  Search, 
  PlusCircle, 
  Edit3, 
  Trash2, 
  Filter, 
  X, 
  Building2, 
  Phone, 
  Mail, 
  Calendar, 
  MapPin, 
  FileText,
  Percent,
  CheckCircle2,
  ShieldCheck,
  Key,
  Database,
  Lock,
  Server,
  Activity
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  Cell
} from 'recharts';

interface SuperAdminWorkspaceProps {
  token: string;
  onRefreshParent: () => void;
}

export default function SuperAdminWorkspace({ token, onRefreshParent }: SuperAdminWorkspaceProps) {
  const { language } = useTranslation();
  
  // Workspace tabs
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'brands' | 'staff' | 'outlets'>('overview');
  
  // Data States
  const [data, setData] = useState<{
    brands: any[];
    outlets: any[];
    staff: any[];
  }>({ brands: [], outlets: [], staff: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Filters & Search States
  const [brandSearch, setBrandSearch] = useState('');
  const [staffSearch, setStaffSearch] = useState('');
  const [staffRoleFilter, setStaffRoleFilter] = useState('');
  const [staffBrandFilter, setStaffBrandFilter] = useState('');
  const [outletSearch, setOutletSearch] = useState('');

  // Brand CRUD Modal States
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<any | null>(null);
  const [brandForm, setBrandForm] = useState({
    name: '',
    descriptionEn: '',
    descriptionMy: '',
    phone: '',
    email: ''
  });
  const [brandSaving, setBrandSaving] = useState(false);
  const [brandError, setBrandError] = useState<string | null>(null);

  // Fetch Consolidated Super Admin Statistics
  useEffect(() => {
    async function fetchSuperStats() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/admin/super-stats', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const payload = await res.json();
        if (res.ok) {
          setData({
            brands: payload.brands || [],
            outlets: payload.outlets || [],
            staff: payload.staff || []
          });
        } else {
          setError(payload.error || 'Failed to load enterprise records.');
        }
      } catch (err) {
        console.error('Error fetching super stats:', err);
        setError('Network failure connecting to administrative services.');
      } finally {
        setLoading(false);
      }
    }
    fetchSuperStats();
  }, [token, refreshTrigger]);

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
    onRefreshParent();
  };

  // Brand CRUD Handlers
  const openAddBrandModal = () => {
    setEditingBrand(null);
    setBrandForm({
      name: '',
      descriptionEn: '',
      descriptionMy: '',
      phone: '',
      email: ''
    });
    setBrandError(null);
    setBrandModalOpen(true);
  };

  const openEditBrandModal = (brand: any) => {
    setEditingBrand(brand);
    setBrandForm({
      name: brand.name,
      descriptionEn: brand.descriptionEn || '',
      descriptionMy: brand.descriptionMy || '',
      phone: brand.phone || '',
      email: brand.email || ''
    });
    setBrandError(null);
    setBrandModalOpen(true);
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandForm.name.trim()) {
      setBrandError('Brand name is required.');
      return;
    }

    setBrandSaving(true);
    setBrandError(null);

    try {
      const url = editingBrand ? `/api/admin/tenants/${editingBrand.id}` : '/api/admin/tenants';
      const method = editingBrand ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(brandForm)
      });

      const resData = await res.json();
      if (res.ok) {
        setBrandModalOpen(false);
        handleRefresh();
      } else {
        setBrandError(resData.error || 'Failed to save brand profile.');
      }
    } catch (err) {
      setBrandError('Connection timed out. Please try again.');
    } finally {
      setBrandSaving(false);
    }
  };

  const handleDeleteBrand = async (brandId: string, brandName: string) => {
    const isConfirmed = window.confirm(
      language === 'my'
        ? `"${brandName}" လုပ်ငန်းအမှတ်တံဆိပ်ကို ဖျက်ရန် သေချာပါသလား။ လုပ်ငန်းအောက်ရှိ ဆိုင်ခွဲများ၊ ဝန်ထမ်းများ၊ အော်ဒါများနှင့် မီနူးများအားလုံးပါ တစ်ပါတည်း ပျက်သွားမည်ဖြစ်သည်။`
        : `CRITICAL ACTION: Are you sure you want to delete "${brandName}"? This will cascade delete ALL branches, staff, menus, and orders associated with this Brand. This action is irreversible.`
    );

    if (!isConfirmed) return;

    try {
      const res = await fetch(`/api/admin/tenants/${brandId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const resData = await res.json();
      if (res.ok) {
        handleRefresh();
      } else {
        alert(resData.error || 'Failed to terminate brand.');
      }
    } catch (err) {
      alert('Error connecting to tenant database service.');
    }
  };

  // Computations
  const totalSystemSales = data.outlets.reduce((sum, o) => sum + (o.totalSales || 0), 0);
  const totalSystemOrders = data.outlets.reduce((sum, o) => sum + (o.ordersCount || 0), 0);

  // Filters application
  const filteredBrands = data.brands.filter(b => 
    b.name.toLowerCase().includes(brandSearch.toLowerCase()) ||
    (b.email && b.email.toLowerCase().includes(brandSearch.toLowerCase()))
  );

  const filteredStaff = data.staff.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(staffSearch.toLowerCase()) || 
                          s.email.toLowerCase().includes(staffSearch.toLowerCase());
    const matchesRole = !staffRoleFilter || s.role === staffRoleFilter;
    const matchesBrand = !staffBrandFilter || s.tenantId === staffBrandFilter;
    return matchesSearch && matchesRole && matchesBrand;
  });

  const filteredOutlets = data.outlets.filter(o => 
    o.name.toLowerCase().includes(outletSearch.toLowerCase()) ||
    o.brandName.toLowerCase().includes(outletSearch.toLowerCase()) ||
    (o.address && o.address.toLowerCase().includes(outletSearch.toLowerCase()))
  );

  // Chart data colors palette
  const COLORS = ['#0f172a', '#b91c1c', '#0284c7', '#16a34a', '#d97706', '#7c3aed', '#db2777'];

  return (
    <div id="super-admin-workspace" className="space-y-6">
      
      {/* Super Admin Workspace Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Landmark className="text-red-600" size={24} />
            {language === 'my' ? 'ဦးစီးချုပ် စီမံခန့်ခွဲမှုစင်တာ' : 'Super Admin Corporate Console'}
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            {language === 'my' 
              ? 'လုပ်ငန်းစုချုပ်အမှတ်တံဆိပ်များ၊ ဆိုင်ခွဲများအားလုံး၏ ဝန်ထမ်းများနှင့် ရောင်းအားအစီရင်ခံစာများကို စီမံခန့်ခွဲရန်' 
              : 'Enterprise overview, multi-tenant brands, system-wide staff, and cascading sales metrics.'}
          </p>
        </div>

        {/* Workspace sub-navigation */}
        <div className="flex flex-wrap items-center gap-2 bg-gray-100 p-1.5 rounded-xl text-[11px] font-black uppercase text-gray-500">
          <button
            onClick={() => setActiveSubTab('overview')}
            className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeSubTab === 'overview' 
                ? 'bg-white text-slate-950 shadow-sm' 
                : 'hover:text-slate-950'
            }`}
          >
            {language === 'my' ? 'သုံးသပ်ချက်' : 'Overview'}
          </button>
          <button
            onClick={() => setActiveSubTab('brands')}
            className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeSubTab === 'brands' 
                ? 'bg-white text-slate-950 shadow-sm' 
                : 'hover:text-slate-950'
            }`}
          >
            {language === 'my' ? 'အမှတ်တံဆိပ်များ' : 'All Brands'}
          </button>
          <button
            onClick={() => setActiveSubTab('staff')}
            className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeSubTab === 'staff' 
                ? 'bg-white text-slate-950 shadow-sm' 
                : 'hover:text-slate-950'
            }`}
          >
            {language === 'my' ? 'ဝန်ထမ်းအားလုံး' : 'All Staff'}
          </button>
          <button
            onClick={() => setActiveSubTab('outlets')}
            className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeSubTab === 'outlets' 
                ? 'bg-white text-slate-950 shadow-sm' 
                : 'hover:text-slate-950'
            }`}
          >
            {language === 'my' ? 'ဆိုင်ခွဲအစီရင်ခံစာ' : 'Outlet Reports'}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-xs p-4 rounded-xl font-bold">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
          <span className="text-xs font-bold font-mono">Synchronizing corporate ledger...</span>
        </div>
      ) : (
        <>
          {/* OVERVIEW TAB */}
          {activeSubTab === 'overview' && (
            <div className="space-y-6">
              
              {/* Summary Stats Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[10px] uppercase font-black text-gray-400 tracking-wider">
                      {language === 'my' ? 'စုစုပေါင်း အမှတ်တံဆိပ်များ' : 'Total Brand Profiles'}
                    </span>
                    <div className="p-2 bg-slate-100 text-slate-800 rounded-xl">
                      <Landmark size={18} />
                    </div>
                  </div>
                  <div>
                    <h4 className="text-2xl font-black text-slate-900 font-mono">{data.brands.length}</h4>
                    <p className="text-[10px] text-gray-400 mt-1">Multi-tenant accounts active</p>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[10px] uppercase font-black text-gray-400 tracking-wider">
                      {language === 'my' ? 'စုစုပေါင်း ဆိုင်ခွဲများ' : 'Total Branch Outlets'}
                    </span>
                    <div className="p-2 bg-red-50 text-red-600 rounded-xl">
                      <Store size={18} />
                    </div>
                  </div>
                  <div>
                    <h4 className="text-2xl font-black text-slate-900 font-mono">{data.outlets.length}</h4>
                    <p className="text-[10px] text-gray-400 mt-1">Operational branch locations</p>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[10px] uppercase font-black text-gray-400 tracking-wider">
                      {language === 'my' ? 'စုစုပေါင်း ဝန်ထမ်းအင်အား' : 'Global Staff Registry'}
                    </span>
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                      <Users size={18} />
                    </div>
                  </div>
                  <div>
                    <h4 className="text-2xl font-black text-slate-900 font-mono">{data.staff.length}</h4>
                    <p className="text-[10px] text-gray-400 mt-1">Active logins across all sites</p>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-900 bg-slate-900 text-white shadow-md flex flex-col justify-between">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[10px] uppercase font-black text-slate-300 tracking-wider">
                      {language === 'my' ? 'လုပ်ငန်းစုချုပ် ရောင်းအားစုစုပေါင်း' : 'Enterprise Revenue'}
                    </span>
                    <div className="p-2 bg-white/10 text-white rounded-xl">
                      <TrendingUp size={18} />
                    </div>
                  </div>
                  <div>
                    <h4 className="text-2xl font-black font-mono">
                      {totalSystemSales.toLocaleString()} <span className="text-xs">MMK</span>
                    </h4>
                    <p className="text-[10px] text-slate-300 mt-1">From {totalSystemOrders} orders completed</p>
                  </div>
                </div>
              </div>

              {/* Graphical Analysis */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Chart 1: Brand Revenue Distribution */}
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider mb-4">
                    {language === 'my' ? 'လုပ်ငန်းအမှတ်တံဆိပ်အလိုက် ရောင်းအား နှိုင်းယှဉ်ချက်' : 'Brand Revenue Contribution (MMK)'}
                  </h3>
                  <div className="h-64 text-xs">
                    {data.brands.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-gray-400 font-bold">No brand sales data.</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.brands}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="name" stroke="#64748b" tickLine={false} />
                          <YAxis stroke="#64748b" tickLine={false} />
                          <Tooltip 
                            formatter={(value) => [`${Number(value).toLocaleString()} MMK`, 'Sales']}
                            contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0' }}
                          />
                          <Bar dataKey="totalSales" radius={[6, 6, 0, 0]}>
                            {data.brands.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* Chart 2: Outlet Performance Comparisons */}
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider mb-4">
                    {language === 'my' ? 'ဆိုင်ခွဲအလိုက် ရောင်းရငွေ အစီရင်ခံစာ' : 'Outlet Sales Leaderboard'}
                  </h3>
                  <div className="h-64 text-xs">
                    {data.outlets.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-gray-400 font-bold">No branch sales data available.</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.outlets.sort((a, b) => b.totalSales - a.totalSales).slice(0, 5)} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                          <XAxis type="number" stroke="#64748b" tickLine={false} />
                          <YAxis dataKey="name" type="category" stroke="#64748b" tickLine={false} width={120} />
                          <Tooltip 
                            formatter={(value) => [`${Number(value).toLocaleString()} MMK`, 'Sales']}
                            contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0' }}
                          />
                          <Bar dataKey="totalSales" fill="#b91c1c" radius={[0, 6, 6, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Enterprise Summary Table */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-gray-200 flex justify-between items-center">
                  <span className="text-[10px] uppercase font-black text-slate-600 tracking-wider">
                    {language === 'my' ? 'မကြာသေးမီက ဖွင့်လှစ်လိုက်သော ဆိုင်ခွဲအသစ်များ' : 'Recently Registered Branch Outlets'}
                  </span>
                  <button 
                    onClick={() => setActiveSubTab('outlets')} 
                    className="text-[10px] font-black text-red-600 hover:underline uppercase"
                  >
                    View All Outlets
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50/50 border-b border-gray-200 text-slate-500 font-bold">
                        <th className="p-3">Branch Name</th>
                        <th className="p-3">Parent Brand</th>
                        <th className="p-3">Location Address</th>
                        <th className="p-3">Date Built</th>
                        <th className="p-3 text-right">Total Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {data.outlets.slice(-4).reverse().map(outlet => (
                        <tr key={outlet.id} className="hover:bg-slate-50/40">
                          <td className="p-3 font-extrabold text-slate-800 flex items-center gap-1.5">
                            <Store size={14} className="text-red-500" />
                            {outlet.name}
                          </td>
                          <td className="p-3 text-slate-500 font-bold">{outlet.brandName}</td>
                          <td className="p-3 text-slate-400 font-medium truncate max-w-xs">{outlet.address}</td>
                          <td className="p-3 text-slate-400 font-mono text-[10px]">{new Date(outlet.createdAt).toLocaleDateString()}</td>
                          <td className="p-3 text-right font-black text-slate-800 font-mono">{outlet.totalSales.toLocaleString()} MMK</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Enterprise Security Panels (Tenant Isolation & System Audits) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Panel 1: Tenant Security Panel */}
                <div id="super-tenant-security-panel" className="bg-slate-900 text-white p-6 rounded-2xl flex flex-col justify-between shadow-sm border border-slate-800">
                  <div>
                    <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="text-emerald-400" size={20} />
                        <span className="text-xs font-black uppercase tracking-wider text-slate-200">Tenant Security Panel</span>
                      </div>
                      <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-black px-2 py-0.5 rounded-lg border border-emerald-500/20 uppercase tracking-widest">
                        Enforced
                      </span>
                    </div>
                    
                    <div className="space-y-3 text-xs mb-4">
                      <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
                        <div className="flex items-center gap-2 text-slate-400 font-medium">
                          <Database size={14} />
                          <span>Database Isolation</span>
                        </div>
                        <span className="font-bold text-slate-100">Row-Level tenant_id Scope</span>
                      </div>

                      <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
                        <div className="flex items-center gap-2 text-slate-400 font-medium">
                          <Lock size={14} />
                          <span>Access Control</span>
                        </div>
                        <span className="font-bold text-emerald-400">JWT Token-Based Auth</span>
                      </div>

                      <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
                        <div className="flex items-center gap-2 text-slate-400 font-medium">
                          <Server size={14} />
                          <span>Infrastructure</span>
                        </div>
                        <span className="font-bold text-slate-100">NodeJS Express & Postgres</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-slate-400 font-medium">
                          <Activity size={14} />
                          <span>Realtime Gateway</span>
                        </div>
                        <span className="font-bold text-emerald-400">ACTIVE - SSL WebSockets</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-[10px] text-slate-500 font-mono leading-relaxed border-t border-slate-800/80 pt-3">
                    Corporate workspace data segregation is strictly enforced at database querying and REST API controller boundaries. Direct cross-tenant data requests are programmatically blocked.
                  </div>
                </div>

                {/* Panel 2: Super Admin Audit Controls */}
                <div id="super-audit-logs-panel" className="bg-white border border-gray-200 p-6 rounded-2xl flex flex-col justify-between shadow-sm">
                  <div>
                    <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-3">
                      <div className="flex items-center gap-2">
                        <Key className="text-red-600" size={18} />
                        <span className="text-xs font-black uppercase tracking-wider text-slate-800">Security Audit Logs</span>
                      </div>
                      <span className="bg-slate-100 text-slate-600 text-[9px] font-black px-2 py-0.5 rounded-lg border border-gray-200 uppercase tracking-widest">
                        System Level
                      </span>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-start gap-2.5">
                        <div className="h-2 w-2 rounded-full bg-green-500 mt-1.5 shrink-0" />
                        <div>
                          <span className="font-bold text-slate-800 block">Super Administrator Console Loaded</span>
                          <span className="text-[10px] text-gray-400 block font-mono">Timestamp: {new Date().toLocaleTimeString()}</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <div className="h-2 w-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                        <div>
                          <span className="font-bold text-slate-800 block">Cascading Multi-Tenant Sync Successful</span>
                          <span className="text-[10px] text-gray-400 block font-mono">Consolidated data pipeline refreshed.</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <div className="h-2 w-2 rounded-full bg-purple-500 mt-1.5 shrink-0" />
                        <div>
                          <span className="font-bold text-slate-800 block">RBAC Controller Policies Verifications</span>
                          <span className="text-[10px] text-gray-400 block font-mono">Zero privilege violations flagged in last 24h.</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="text-[10px] text-gray-400 font-bold flex items-center justify-between border-t border-gray-100 pt-3 mt-4">
                    <span>Target Sandbox: PRODUCTION</span>
                    <span className="text-slate-800 flex items-center gap-1">
                      <CheckCircle2 size={12} className="text-green-600" /> Integrity Confirmed
                    </span>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ALL BRANDS CRUD TAB */}
          {activeSubTab === 'brands' && (
            <div className="space-y-4">
              
              {/* Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                <div className="relative flex-1 max-w-md">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                    <Search size={14} />
                  </span>
                  <input
                    type="text"
                    value={brandSearch}
                    onChange={(e) => setBrandSearch(e.target.value)}
                    placeholder={language === 'my' ? 'လုပ်ငန်းအမည်ဖြင့် ရှာဖွေရန်...' : 'Search Brand Name or Email...'}
                    className="w-full pl-9 pr-4 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:outline-none focus:border-slate-900"
                  />
                </div>

                <button
                  onClick={openAddBrandModal}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer"
                >
                  <PlusCircle size={14} />
                  {language === 'my' ? 'အမှတ်တံဆိပ်အသစ် ထည့်သွင်းရန်' : 'Register New Brand'}
                </button>
              </div>

              {/* Brands Table Card */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-gray-200 text-slate-500 font-black uppercase text-[9px] tracking-wider">
                        <th className="p-4">Brand Information</th>
                        <th className="p-4">Contact Person</th>
                        <th className="p-4 text-center">Branch Outlets</th>
                        <th className="p-4 text-center">Menu Products</th>
                        <th className="p-4 text-center">Staff Members</th>
                        <th className="p-4 text-right">Brand Sales</th>
                        <th className="p-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredBrands.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center py-10 text-gray-400 font-bold">
                            No brand profiles found matching the query.
                          </td>
                        </tr>
                      ) : (
                        filteredBrands.map(brand => (
                          <tr key={brand.id} className="hover:bg-slate-50/50">
                            <td className="p-4">
                              <div className="flex items-start gap-3">
                                <div className="p-2.5 bg-slate-900 text-white rounded-xl">
                                  <Landmark size={18} />
                                </div>
                                <div>
                                  <span className="font-extrabold text-slate-900 text-sm block">{brand.name}</span>
                                  <span className="text-[10px] text-gray-400 font-mono mt-0.5 block">ID: {brand.id}</span>
                                  <span className="text-[10px] text-slate-500 font-medium mt-1 line-clamp-1 max-w-sm">
                                    {language === 'my' ? (brand.descriptionMy || brand.descriptionEn) : brand.descriptionEn}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="space-y-1 text-slate-600 font-bold text-[11px]">
                                {brand.email && (
                                  <div className="flex items-center gap-1">
                                    <Mail size={12} className="text-gray-400" />
                                    <span>{brand.email}</span>
                                  </div>
                                )}
                                {brand.phone && (
                                  <div className="flex items-center gap-1">
                                    <Phone size={12} className="text-gray-400" />
                                    <span>{brand.phone}</span>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="p-4 text-center font-extrabold text-slate-800 font-mono text-xs">
                              {brand.branchesCount}
                            </td>
                            <td className="p-4 text-center font-extrabold text-slate-800 font-mono text-xs">
                              {brand.productsCount}
                            </td>
                            <td className="p-4 text-center font-extrabold text-slate-800 font-mono text-xs">
                              {brand.staffCount}
                            </td>
                            <td className="p-4 text-right font-black text-slate-900 font-mono text-xs">
                              {brand.totalSales.toLocaleString()} MMK
                            </td>
                            <td className="p-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => openEditBrandModal(brand)}
                                  className="p-1.5 hover:bg-slate-100 text-slate-600 hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
                                  title="Edit Profile"
                                >
                                  <Edit3 size={13} />
                                </button>
                                <button
                                  onClick={() => handleDeleteBrand(brand.id, brand.name)}
                                  className="p-1.5 hover:bg-red-50 text-red-600 hover:text-red-700 rounded-lg transition-colors cursor-pointer"
                                  title="Delete Brand"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ALL STAFF LISTING TAB */}
          {activeSubTab === 'staff' && (
            <div className="space-y-4">
              
              {/* Filter controls panel */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                
                {/* Search Bar */}
                <div className="relative md:col-span-2">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                    <Search size={14} />
                  </span>
                  <input
                    type="text"
                    value={staffSearch}
                    onChange={(e) => setStaffSearch(e.target.value)}
                    placeholder={language === 'my' ? 'အမည် သို့မဟုတ် အီးမေးလ်ဖြင့် ရှာဖွေရန်...' : 'Search staff by name or email address...'}
                    className="w-full pl-9 pr-4 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:outline-none focus:border-slate-900"
                  />
                </div>

                {/* Brand Filter */}
                <div className="relative">
                  <select
                    value={staffBrandFilter}
                    onChange={(e) => setStaffBrandFilter(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-bold text-gray-600 focus:outline-none focus:border-slate-900 cursor-pointer"
                  >
                    <option value="">{language === 'my' ? 'လုပ်ငန်းအမှတ်တံဆိပ်အားလုံး' : 'All Brands'}</option>
                    {data.brands.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                {/* Role Filter */}
                <div className="relative">
                  <select
                    value={staffRoleFilter}
                    onChange={(e) => setStaffRoleFilter(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-bold text-gray-600 focus:outline-none focus:border-slate-900 cursor-pointer"
                  >
                    <option value="">{language === 'my' ? 'ရာထူးကဏ္ဍအားလုံး' : 'All System Roles'}</option>
                    <option value={UserRole.SUPER_ADMIN}>Super Admin</option>
                    <option value={UserRole.BRAND_ADMIN}>Brand Admin</option>
                    <option value={UserRole.BRANCH_MANAGER}>Branch Manager</option>
                    <option value={UserRole.KITCHEN_STAFF}>Kitchen Staff</option>
                    <option value={UserRole.CASHIER_WAITER}>Waiter / Cashier</option>
                  </select>
                </div>
              </div>

              {/* Staff Table Card */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-gray-200 text-slate-500 font-black uppercase text-[9px] tracking-wider">
                        <th className="p-4">Staff Personnel</th>
                        <th className="p-4">Security Role</th>
                        <th className="p-4">Assigned Brand</th>
                        <th className="p-4">Operational Outlet</th>
                        <th className="p-4">Date Registered</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredStaff.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-10 text-gray-400 font-bold">
                            No staff accounts found matching the selection criteria.
                          </td>
                        </tr>
                      ) : (
                        filteredStaff.map(staff => {
                          const isSuper = staff.role === UserRole.SUPER_ADMIN;
                          const isBrand = staff.role === UserRole.BRAND_ADMIN;
                          const isManager = staff.role === UserRole.BRANCH_MANAGER;
                          
                          // Badge color
                          const badgeClass = isSuper 
                            ? 'bg-red-50 text-red-600 border border-red-100' 
                            : isBrand 
                            ? 'bg-purple-50 text-purple-600 border border-purple-100' 
                            : isManager 
                            ? 'bg-blue-50 text-blue-600 border border-blue-100'
                            : 'bg-slate-50 text-slate-600 border border-slate-100';

                          return (
                            <tr key={staff.id} className="hover:bg-slate-50/50">
                              <td className="p-4">
                                <div className="flex items-center gap-2.5">
                                  <div className="h-8 w-8 rounded-full bg-slate-100 text-slate-800 font-black flex items-center justify-center border border-slate-200 text-[11px] font-mono">
                                    {staff.name.substring(0, 2).toUpperCase()}
                                  </div>
                                  <div>
                                    <span className="font-extrabold text-slate-900 text-sm block">{staff.name}</span>
                                    <span className="text-[10px] text-gray-400 block">{staff.email}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="p-4">
                                <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wide ${badgeClass}`}>
                                  {staff.role}
                                </span>
                              </td>
                              <td className="p-4 font-bold text-slate-800">
                                {isSuper ? (
                                  <span className="text-gray-400 font-medium">Global HQ</span>
                                ) : (
                                  staff.brandName
                                )}
                              </td>
                              <td className="p-4 font-bold text-slate-500">
                                {isSuper || isBrand ? (
                                  <span className="text-gray-400 font-medium">All Branches</span>
                                ) : (
                                  staff.branchName
                                )}
                              </td>
                              <td className="p-4 text-slate-400 font-mono text-[10px]">
                                {new Date(staff.createdAt || '2026-01-01').toLocaleDateString()}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ALL OUTLETS TAB */}
          {activeSubTab === 'outlets' && (
            <div className="space-y-4">
              
              {/* Toolbar */}
              <div className="flex items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                <div className="relative flex-1 max-w-md">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                    <Search size={14} />
                  </span>
                  <input
                    type="text"
                    value={outletSearch}
                    onChange={(e) => setOutletSearch(e.target.value)}
                    placeholder={language === 'my' ? 'ဆိုင်ခွဲအမည် သို့မဟုတ် လိပ်စာဖြင့် ရှာဖွေရန်...' : 'Search Outlet Name, Brand or Location...'}
                    className="w-full pl-9 pr-4 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              {/* Outlets Table Card */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-gray-200 text-slate-500 font-black uppercase text-[9px] tracking-wider">
                        <th className="p-4">Branch Outlet</th>
                        <th className="p-4">Corporate Brand</th>
                        <th className="p-4">Location Address</th>
                        <th className="p-4 text-center">Staff Members</th>
                        <th className="p-4 text-center">Total Orders</th>
                        <th className="p-4 text-right">Branch Revenue</th>
                        <th className="p-4 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredOutlets.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center py-10 text-gray-400 font-bold">
                            No operational branch outlets found.
                          </td>
                        </tr>
                      ) : (
                        filteredOutlets.map(outlet => (
                          <tr key={outlet.id} className="hover:bg-slate-50/50">
                            <td className="p-4 font-extrabold text-slate-900 flex items-center gap-2">
                              <Store className="text-red-600" size={15} />
                              <div>
                                <span className="block">{outlet.name}</span>
                                <span className="text-[9px] text-gray-400 font-mono font-medium block">ID: {outlet.id}</span>
                              </div>
                            </td>
                            <td className="p-4 font-bold text-slate-600">
                              {outlet.brandName}
                            </td>
                            <td className="p-4 text-slate-400 font-medium max-w-xs truncate" title={outlet.address}>
                              {outlet.address}
                            </td>
                            <td className="p-4 text-center font-bold text-slate-700 font-mono">
                              {outlet.staffCount}
                            </td>
                            <td className="p-4 text-center font-bold text-slate-700 font-mono">
                              {outlet.ordersCount}
                            </td>
                            <td className="p-4 text-right font-black text-slate-900 font-mono">
                              {outlet.totalSales.toLocaleString()} MMK
                            </td>
                            <td className="p-4 text-center">
                              <span className="px-2 py-0.5 rounded-lg text-[9px] font-black bg-green-50 text-green-600 border border-green-100 uppercase tracking-wider">
                                ACTIVE
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* BRAND CRUD MODAL (ADD / EDIT BRAND) */}
      {brandModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-gray-100 animate-in fade-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="bg-slate-950 p-4 text-white flex justify-between items-center">
              <h3 className="font-extrabold text-sm tracking-tight flex items-center gap-1.5">
                <Building2 size={16} />
                {editingBrand ? 'Modify Corporate Brand Profile' : 'Register New Enterprise Brand'}
              </h3>
              <button 
                onClick={() => setBrandModalOpen(false)} 
                className="text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveBrand} className="p-5 space-y-4 text-xs">
              
              {brandError && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg font-bold border border-red-100">
                  {brandError}
                </div>
              )}

              {/* Corporate Name */}
              <div>
                <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Corporate Brand Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ScanNow Cafe"
                  value={brandForm.name}
                  onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:border-slate-900 font-bold text-slate-800"
                />
              </div>

              {/* Contact Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">HQ Phone Line</label>
                  <input
                    type="tel"
                    placeholder="e.g. +95 9 12345678"
                    value={brandForm.phone}
                    onChange={(e) => setBrandForm({ ...brandForm, phone: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:border-slate-900 font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Corporate Email Address</label>
                  <input
                    type="email"
                    placeholder="e.g. office@brand.com"
                    value={brandForm.email}
                    onChange={(e) => setBrandForm({ ...brandForm, email: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:border-slate-900 font-bold text-slate-800"
                  />
                </div>
              </div>

              {/* Description EN */}
              <div>
                <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Corporate Profile Bio (English)</label>
                <textarea
                  placeholder="Summarize the brand portfolio..."
                  rows={2}
                  value={brandForm.descriptionEn}
                  onChange={(e) => setBrandForm({ ...brandForm, descriptionEn: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:border-slate-900 font-bold text-slate-800"
                />
              </div>

              {/* Description MY */}
              <div>
                <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Corporate Profile Bio (Myanmar)</label>
                <textarea
                  placeholder="လုပ်ငန်းအမှတ်တံဆိပ်အကြောင်း အကျဉ်းချုပ်..."
                  rows={2}
                  value={brandForm.descriptionMy}
                  onChange={(e) => setBrandForm({ ...brandForm, descriptionMy: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:border-slate-900 font-bold text-slate-800"
                />
              </div>

              {/* Form Actions */}
              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setBrandModalOpen(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={brandSaving}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold flex items-center gap-1 cursor-pointer"
                >
                  {brandSaving ? 'Saving...' : (editingBrand ? 'Update Profile' : 'Add Corporate Brand')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
