import { useState, useEffect } from 'react';
import { useTranslation } from '../lib/i18n.tsx';
import { StaffUser, UserRole } from '../types.ts';
import { UserPlus, Edit2, Trash2, Search, AlertTriangle, ShieldCheck, RefreshCw, X, User, Building, Landmark, Key } from 'lucide-react';

interface StaffManagementProps {
  token: string;
  currentUser: StaffUser;
}

// Local i18n dictionary specifically for Staff Management
const localTranslations = {
  en: {
    'staff.title': 'Staff Directory & Access Control',
    'staff.desc': 'Manage enterprise identities, set granular access scopes, and audit roles.',
    'staff.create': 'Add Staff Member',
    'staff.edit': 'Edit Credentials',
    'staff.delete': 'Delete Account',
    'staff.search': 'Filter by name or email...',
    'staff.table.name': 'Name & ID',
    'staff.table.email': 'Email Address',
    'staff.table.role': 'Assigned Role',
    'staff.table.scope': 'Access Scope',
    'staff.table.actions': 'Actions',
    'staff.form.name': 'Full Name',
    'staff.form.email': 'Email Address',
    'staff.form.password': 'Password',
    'staff.form.password_placeholder': 'Enter strong password',
    'staff.form.password_hint': 'Leave blank to retain current password',
    'staff.form.role': 'Access Level / Role',
    'staff.form.tenant': 'Tenant Enterprise',
    'staff.form.branch': 'Assigned Branch Outlet',
    'staff.form.save': 'Save Member Profile',
    'staff.form.cancel': 'Cancel',
    'staff.confirm.delete_title': 'Revoke Account Access',
    'staff.confirm.delete_body': 'Are you sure you want to permanently delete this staff member? This will immediately revoke their active sessions and cannot be undone.',
    'staff.confirm.delete_btn': 'Permanently Revoke',
    'staff.scope.global': 'Global SaaS Admin',
    'staff.scope.brand_wide': 'Brand-wide Access',
    'staff.scope.branch_only': 'Outlet Branch Only',
    'staff.badge.you': 'YOU',
    'staff.toast.success_create': 'Staff member created successfully!',
    'staff.toast.success_update': 'Staff profile updated successfully!',
    'staff.toast.success_delete': 'Staff member revoked successfully!',
    'staff.toast.error_generic': 'An error occurred. Please check constraints.'
  },
  my: {
    'staff.title': 'ဝန်ထမ်းစာရင်းနှင့် လုပ်ပိုင်ခွင့် ထိန်းချုပ်မှု',
    'staff.desc': 'လုပ်ငန်းဝန်ထမ်းအကောင့်များ စီမံခန့်ခွဲရန်၊ ကဏ္ဍအလိုက် လုပ်ပိုင်ခွင့်များ သတ်မှတ်ရန်နှင့် စစ်ဆေးရန်။',
    'staff.create': 'ဝန်ထမ်းအသစ် ထည့်သွင်းမည်',
    'staff.edit': 'ပြင်ဆင်မည်',
    'staff.delete': 'အကောင့်ဖျက်မည်',
    'staff.search': 'အမည် (သို့) အီးမေးလ်ဖြင့် ရှာဖွေရန်...',
    'staff.table.name': 'အမည်နှင့် ID',
    'staff.table.email': 'အီးမေးလ် လိပ်စာ',
    'staff.table.role': 'တာဝန်/ကဏ္ဍ',
    'staff.table.scope': 'လုပ်ပိုင်ခွင့် နယ်ပယ်',
    'staff.table.actions': 'လုပ်ဆောင်ချက်များ',
    'staff.form.name': 'အမည်အပြည့်အစုံ',
    'staff.form.email': 'အီးမေးလ် လိပ်စာ',
    'staff.form.password': 'လျှို့ဝှက်နံပါတ်',
    'staff.form.password_placeholder': 'ခိုင်မာသော လျှို့ဝှက်နံပါတ် ထည့်သွင်းပါ',
    'staff.form.password_hint': 'လက်ရှိ လျှို့ဝှက်နံပါတ်အတိုင်း ထားလိုပါက အလွတ်ထားပါ',
    'staff.form.role': 'လုပ်ပိုင်ခွင့် အဆင့်အတန်း',
    'staff.form.tenant': 'လုပ်ငန်းအမှတ်တံဆိပ်',
    'staff.form.branch': 'တာဝန်ကျဆိုင်ခွဲ',
    'staff.form.save': 'အကောင့်အချက်အလက် သိမ်းဆည်းမည်',
    'staff.form.cancel': 'ပယ်ဖျက်',
    'staff.confirm.delete_title': 'ဝန်ထမ်းအကောင့်အား ဖျက်သိမ်းခြင်း',
    'staff.confirm.delete_body': 'ဤဝန်ထမ်းအကောင့်ကို အပြီးတိုင် ဖျက်သိမ်းရန် သေချာပါသလား? ဤလုပ်ဆောင်ချက်သည် စနစ်အတွင်း ဝင်ရောက်ခွင့်ကို ချက်ချင်း ရုပ်သိမ်းမည်ဖြစ်ပြီး ပြန်ပြင်၍ မရနိုင်ပါ။',
    'staff.confirm.delete_btn': 'အပြီးတိုင် ပယ်ဖျက်မည်',
    'staff.scope.global': 'စနစ်တစ်ခုလုံး အုပ်ချုပ်သူ',
    'staff.scope.brand_wide': 'လုပ်ငန်းအမှတ်တံဆိပ် အဆင့်',
    'staff.scope.branch_only': 'ဆိုင်ခွဲအဆင့်သာ',
    'staff.badge.you': 'မိမိ',
    'staff.toast.success_create': 'ဝန်ထမ်းအကောင့်အသစ် ဖွင့်လှစ်ပြီးပါပြီ။',
    'staff.toast.success_update': 'ဝန်ထမ်းအချက်အလက်များ ပြင်ဆင်ပြီးပါပြီ။',
    'staff.toast.success_delete': 'ဝန်ထမ်းအကောင့်ကို ဖျက်သိမ်းပြီးပါပြီ။',
    'staff.toast.error_generic': 'ချို့ယွင်းချက်ရှိနေပါသည်။ သတ်မှတ်ချက်များကို ပြန်လည်စစ်ဆေးပါ။'
  }
};

export default function StaffManagement({ token, currentUser }: StaffManagementProps) {
  const { language, setLanguage, t: globalT } = useTranslation();
  
  // Helper to translate either using local dictionary or falling back to global translation context
  const localT = (key: keyof typeof localTranslations['en']) => {
    const lang = (language === 'my' ? 'my' : 'en') as 'en' | 'my';
    return localTranslations[lang][key] || key;
  };

  // States
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Form / Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  
  // Target states for editing/deleting
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  
  // Form Input States
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState<UserRole>(UserRole.CASHIER_WAITER);
  const [formTenantId, setFormTenantId] = useState<string>('');
  const [formBranchId, setFormBranchId] = useState<string>('');
  
  // Feedback Messages
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Auto-hide Toast notifications
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Fetch Users, Branches and Tenants
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      try {
        // 1. Fetch Users List
        const usersRes = await fetch('/api/admin/users', { headers });
        const usersData = await usersRes.json();
        if (usersRes.ok) {
          setUsers(usersData);
        }

        // 2. Fetch Branches Helper (scoped by backend)
        const branchesRes = await fetch('/api/admin/branches', { headers });
        const branchesData = await branchesRes.json();
        if (branchesRes.ok) {
          setBranches(branchesData);
        }

        // 3. Fetch Tenants Helper (Super Admin only)
        if (currentUser.role === UserRole.SUPER_ADMIN) {
          const tenantsRes = await fetch('/api/admin/tenants', { headers });
          const tenantsData = await tenantsRes.json();
          if (tenantsRes.ok) {
            setTenants(tenantsData);
          }
        }
      } catch (err) {
        console.error('Error fetching identity data:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [token, refreshKey, currentUser.role]);

  // Reset form inputs
  const resetForm = () => {
    setFormName('');
    setFormEmail('');
    setFormPassword('');
    setFormError(null);
    
    // Smart role presets based on hierarchy
    if (currentUser.role === UserRole.BRANCH_MANAGER) {
      setFormRole(UserRole.CASHIER_WAITER);
      setFormTenantId(currentUser.tenantId || '');
      setFormBranchId(currentUser.branchId || '');
    } else if (currentUser.role === UserRole.BRAND_ADMIN) {
      setFormRole(UserRole.BRANCH_MANAGER);
      setFormTenantId(currentUser.tenantId || '');
      setFormBranchId(branches[0]?.id || '');
    } else {
      setFormRole(UserRole.BRAND_ADMIN);
      setFormTenantId('');
      setFormBranchId('');
    }
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setModalMode('create');
    resetForm();
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (user: StaffUser) => {
    setModalMode('edit');
    setFormError(null);
    setSelectedUserId(user.id);
    setFormName(user.name);
    setFormEmail(user.email);
    setFormPassword(''); // Empty by default for edit security
    setFormRole(user.role);
    setFormTenantId(user.tenantId || '');
    setFormBranchId(user.branchId || '');
    setIsModalOpen(true);
  };

  // Open Delete Dialog
  const handleOpenDelete = (user: StaffUser) => {
    setSelectedUserId(user.id);
    setIsDeleteConfirmOpen(true);
  };

  // Handle Form Submission (Create or Edit)
  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formName.trim() || !formEmail.trim() || !formRole) {
      setFormError('Please fill in all mandatory fields.');
      return;
    }

    if (modalMode === 'create' && !formPassword) {
      setFormError('Password is required for new accounts.');
      return;
    }

    const payload: any = {
      name: formName,
      email: formEmail,
      role: formRole,
      tenantId: formTenantId || null,
      branchId: formBranchId || null,
    };

    if (formPassword) {
      payload.password = formPassword;
    }

    try {
      const url = modalMode === 'create' ? '/api/admin/users' : `/api/admin/users/${selectedUserId}`;
      const method = modalMode === 'create' ? 'POST' : 'PUT';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.error || localT('staff.toast.error_generic'));
        return;
      }

      setToastMessage({
        type: 'success',
        text: modalMode === 'create' ? localT('staff.toast.success_create') : localT('staff.toast.success_update')
      });
      
      setIsModalOpen(false);
      setRefreshKey(prev => prev + 1);
    } catch (err) {
      setFormError(localT('staff.toast.error_generic'));
    }
  };

  // Handle Delete Confirmation
  const handleDeleteConfirm = async () => {
    if (!selectedUserId) return;

    try {
      const res = await fetch(`/api/admin/users/${selectedUserId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        }
      });

      const data = await res.json();

      if (!res.ok) {
        setToastMessage({
          type: 'error',
          text: data.error || localT('staff.toast.error_generic')
        });
        return;
      }

      setToastMessage({
        type: 'success',
        text: localT('staff.toast.success_delete')
      });
      setIsDeleteConfirmOpen(false);
      setRefreshKey(prev => prev + 1);
    } catch (err) {
      setToastMessage({
        type: 'error',
        text: localT('staff.toast.error_generic')
      });
    }
  };

  // Filter list based on search query
  const filteredUsers = users.filter(user => {
    const term = searchQuery.toLowerCase();
    return (
      user.name.toLowerCase().includes(term) ||
      user.email.toLowerCase().includes(term) ||
      user.role.toLowerCase().includes(term) ||
      (user.tenantId && user.tenantId.toLowerCase().includes(term)) ||
      (user.branchId && user.branchId.toLowerCase().includes(term))
    );
  });

  // Get human readable scope details
  const getScopeBadge = (user: StaffUser) => {
    if (user.role === UserRole.SUPER_ADMIN) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] bg-purple-50 text-purple-700 font-extrabold px-2 py-0.5 rounded border border-purple-100">
          <Landmark size={10} /> {localT('staff.scope.global')}
        </span>
      );
    }
    if (user.role === UserRole.BRAND_ADMIN) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] bg-indigo-50 text-indigo-700 font-extrabold px-2 py-0.5 rounded border border-indigo-100">
          <Building size={10} /> {localT('staff.scope.brand_wide')} ({user.tenantId})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] bg-slate-50 text-slate-700 font-extrabold px-2 py-0.5 rounded border border-slate-200">
        <User size={10} /> {localT('staff.scope.branch_only')} ({user.branchId || 'N/A'})
      </span>
    );
  };

  // Determine which roles are selectable in form depending on logged in creator's role
  const getSelectableRoles = () => {
    if (currentUser.role === UserRole.SUPER_ADMIN) {
      return Object.values(UserRole);
    }
    if (currentUser.role === UserRole.BRAND_ADMIN) {
      return [UserRole.BRAND_ADMIN, UserRole.BRANCH_MANAGER, UserRole.CASHIER_WAITER, UserRole.KITCHEN_STAFF];
    }
    if (currentUser.role === UserRole.BRANCH_MANAGER) {
      return [UserRole.CASHIER_WAITER, UserRole.KITCHEN_STAFF];
    }
    return [];
  };

  return (
    <div id="staff-dashboard-root" className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm relative overflow-hidden">
      
      {/* Toast Feedback */}
      {toastMessage && (
        <div 
          id="staff-toast-feedback" 
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 border text-xs font-bold animate-bounce ${
            toastMessage.type === 'success' 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {toastMessage.type === 'success' ? <ShieldCheck size={16} /> : <AlertTriangle size={16} />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Header panel styled with bento typography */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-gray-100 pb-5 mb-5 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-black tracking-tight text-gray-950">
              {localT('staff.title')}
            </h2>
          </div>
          <p className="text-xs text-gray-400 mt-1">{localT('staff.desc')}</p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            id="btn-refresh-staff"
            onClick={() => setRefreshKey(prev => prev + 1)}
            className="p-2 border border-gray-200 hover:bg-gray-50 text-gray-500 rounded-xl transition-all cursor-pointer"
            title="Reload identity directory"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            id="btn-add-staff"
            onClick={handleOpenCreate}
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-black px-4 py-2 rounded-xl transition-all shadow flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus size={14} />
            {localT('staff.create')}
          </button>
        </div>
      </div>

      {/* Bento Directory Search Controller */}
      <div className="relative mb-4">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-400">
          <Search size={14} />
        </span>
        <input
          id="input-search-staff"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={localT('staff.search')}
          className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
        />
      </div>

      {/* High-density Identity Ledger Grid */}
      <div className="border border-gray-100 rounded-2xl overflow-hidden bg-gray-50/50 shadow-inner">
        <div className="overflow-x-auto">
          <table id="tbl-staff-directory" className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 text-[10px] text-gray-400 font-extrabold uppercase tracking-wider bg-white">
                <th className="py-3 px-4">{localT('staff.table.name')}</th>
                <th className="py-3 px-4">{localT('staff.table.email')}</th>
                <th className="py-3 px-4">{localT('staff.table.role')}</th>
                <th className="py-3 px-4">{localT('staff.table.scope')}</th>
                <th className="py-3 px-4 text-right">{localT('staff.table.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs font-semibold text-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-400">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-gray-300" />
                    <span>Loading directory, please wait...</span>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-400">
                    <Search size={28} className="mx-auto mb-2 text-gray-300" />
                    <span>No matching identities found.</span>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isSelf = user.id === currentUser.id;
                  return (
                    <tr 
                      id={`staff-row-${user.id}`} 
                      key={user.id} 
                      className={`hover:bg-white transition-colors ${isSelf ? 'bg-slate-50/70' : ''}`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-800 font-black flex items-center justify-center text-xs uppercase border border-slate-200">
                            {user.name.substring(0, 2)}
                          </div>
                          <div>
                            <span className="font-bold text-gray-900 block flex items-center gap-1.5">
                              {user.name}
                              {isSelf && (
                                <span className="text-[8px] bg-slate-900 text-white font-extrabold px-1 rounded-sm leading-normal">
                                  {localT('staff.badge.you')}
                                </span>
                              )}
                            </span>
                            <span className="text-[9px] text-gray-400 font-mono block mt-0.5">{user.id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600 font-mono text-[11px]">
                        {user.email}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] bg-red-50 text-red-600 font-extrabold px-2 py-0.5 rounded border border-red-100 uppercase">
                          {globalT(`role.${user.role.toLowerCase()}`)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {getScopeBadge(user)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            id={`btn-edit-staff-${user.id}`}
                            onClick={() => handleOpenEdit(user)}
                            className="p-1.5 hover:bg-gray-100 hover:text-slate-900 text-gray-400 rounded-lg transition-all cursor-pointer"
                            title={localT('staff.edit')}
                          >
                            <Edit2 size={13} />
                          </button>
                          
                          {/* Disable delete for self */}
                          <button
                            id={`btn-delete-staff-${user.id}`}
                            onClick={() => handleOpenDelete(user)}
                            disabled={isSelf}
                            className={`p-1.5 rounded-lg transition-all ${
                              isSelf 
                                ? 'text-gray-200 cursor-not-allowed' 
                                : 'hover:bg-red-50 hover:text-red-600 text-gray-400 cursor-pointer'
                            }`}
                            title={isSelf ? 'Cannot delete your own session' : localT('staff.delete')}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal overlays */}
      
      {/* 1. Create/Edit Identity Dialog */}
      {isModalOpen && (
        <div id="modal-staff-upsert" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-gray-100 flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-150 bg-gray-50 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck size={16} className="text-red-600" />
                {modalMode === 'create' ? localT('staff.create') : localT('staff.edit')}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-900 p-1 rounded-full hover:bg-gray-200 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body / Scroll Container */}
            <form onSubmit={handleSaveUser} className="flex-1 overflow-y-auto p-6 space-y-4">
              
              {formError && (
                <div className="bg-red-50 text-red-700 p-3 rounded-2xl border border-red-200 text-xs font-bold flex items-center gap-1.5">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Name Field */}
              <div className="space-y-1.5">
                <label className="block text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">
                  {localT('staff.form.name')} *
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 pointer-events-none">
                    <User size={13} />
                  </span>
                  <input
                    id="input-staff-form-name"
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                  />
                </div>
              </div>

              {/* Email Field */}
              <div className="space-y-1.5">
                <label className="block text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">
                  {localT('staff.form.email')} *
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 pointer-events-none font-mono">
                    @
                  </span>
                  <input
                    id="input-staff-form-email"
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="block text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">
                    {localT('staff.form.password')} {modalMode === 'create' ? '*' : ''}
                  </label>
                  {modalMode === 'edit' && (
                    <span className="text-[8px] text-amber-600 font-bold bg-amber-50 px-1 py-0.5 rounded">
                      RETAIN SECURE HASH
                    </span>
                  )}
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 pointer-events-none">
                    <Key size={13} />
                  </span>
                  <input
                    id="input-staff-form-password"
                    type="password"
                    required={modalMode === 'create'}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder={modalMode === 'create' ? localT('staff.form.password_placeholder') : '••••••••'}
                    className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                  />
                </div>
                {modalMode === 'edit' && (
                  <p className="text-[9px] text-gray-400 italic">{localT('staff.form.password_hint')}</p>
                )}
              </div>

              {/* Role Select Field */}
              <div className="space-y-1.5">
                <label className="block text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">
                  {localT('staff.form.role')} *
                </label>
                <select
                  id="select-staff-form-role"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                >
                  {getSelectableRoles().map(role => (
                    <option key={role} value={role}>
                      {globalT(`role.${role.toLowerCase()}`)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tenant Scope Input (Visible/Unlocked for Super Admins) */}
              <div className="space-y-1.5">
                <label className="block text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">
                  {localT('staff.form.tenant')}
                </label>
                {currentUser.role === UserRole.SUPER_ADMIN ? (
                  <select
                    id="select-staff-form-tenant"
                    value={formTenantId}
                    onChange={(e) => setFormTenantId(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                  >
                    <option value="">{localT('staff.scope.global')}</option>
                    {tenants.map(t => (
                      <option key={t.id} value={t.id}>{t.name} ({t.id})</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    readOnly
                    value={currentUser.tenantId || 'GLOBAL'}
                    className="w-full px-3 py-2 bg-gray-100 border border-gray-200 text-gray-500 rounded-xl text-xs font-semibold cursor-not-allowed focus:outline-none"
                  />
                )}
              </div>

              {/* Branch Scope Input (Locked for branch_manager, dropdown for brand_admin, unrestricted for super_admin) */}
              <div className="space-y-1.5">
                <label className="block text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">
                  {localT('staff.form.branch')}
                </label>
                {currentUser.role === UserRole.BRANCH_MANAGER ? (
                  <input
                    type="text"
                    readOnly
                    value={currentUser.branchId || 'N/A'}
                    className="w-full px-3 py-2 bg-gray-100 border border-gray-200 text-gray-500 rounded-xl text-xs font-semibold cursor-not-allowed focus:outline-none"
                  />
                ) : (
                  <select
                    id="select-staff-form-branch"
                    value={formBranchId}
                    onChange={(e) => setFormBranchId(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                  >
                    <option value="">{localT('staff.scope.brand_wide')}</option>
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name} ({b.id})</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  {localT('staff.form.cancel')}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow cursor-pointer"
                >
                  {localT('staff.form.save')}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 2. Revoke Account Confirmation Dialog */}
      {isDeleteConfirmOpen && (
        <div id="modal-staff-delete-confirm" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 text-center border border-gray-100 shadow-2xl space-y-4">
            
            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto border border-red-100">
              <AlertTriangle size={24} />
            </div>

            <div className="space-y-1">
              <h3 className="font-extrabold text-sm text-gray-900 uppercase tracking-wide">
                {localT('staff.confirm.delete_title')}
              </h3>
              <p className="text-xs text-gray-400 font-medium leading-relaxed">
                {localT('staff.confirm.delete_body')}
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setIsDeleteConfirmOpen(false)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-extrabold rounded-xl transition-all cursor-pointer"
              >
                {localT('staff.form.cancel')}
              </button>
              <button
                id="btn-confirm-delete-staff"
                onClick={handleDeleteConfirm}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold rounded-xl transition-all shadow cursor-pointer"
              >
                {localT('staff.confirm.delete_btn')}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
