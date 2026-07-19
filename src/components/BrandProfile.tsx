import { useState, useEffect } from 'react';
import { useTranslation } from '../lib/i18n.tsx';
import { StaffUser, UserRole } from '../types.ts';
import { Store, ShieldCheck, AlertTriangle, RefreshCw, Save, Building2, Phone, Mail, Globe, Info, Trash2, Edit3, PlusCircle, CheckCircle, ArrowRight } from 'lucide-react';

interface BrandProfileProps {
  token: string;
  currentUser: StaffUser;
}

const localTranslations = {
  en: {
    'brand.title': 'Brand Corporate Profile',
    'brand.desc': 'Configure brand-wide enterprise information, support details, and descriptions. Updates propagate instantly to all related branch outlets.',
    'brand.details': 'Brand Profile Editor',
    'brand.branches': 'Synchronized Outlets',
    'brand.form.name': 'Brand Corporate Name',
    'brand.form.descEn': 'Enterprise Description (EN)',
    'brand.form.descMy': 'Enterprise Description (MY)',
    'brand.form.phone': 'Customer Support Phone',
    'brand.form.email': 'Corporate Contact Email',
    'brand.form.save': 'Apply Changes & Propagate',
    'brand.toast.success': 'Brand profile successfully updated & synchronized to all branches!',
    'brand.toast.error': 'Failed to update brand profile. Please check constraints.',
    'brand.branches.desc': 'The following outlet branches are linked to this brand. They inherit the corporate identity and shared guidelines configured above.',
    'brand.branches.none': 'No branch outlets currently registered under this brand.',
    'brand.status.synced': 'Live Synced',
    'brand.placeholder.descEn': 'Enter corporate description in English...',
    'brand.placeholder.descMy': 'Enter corporate description in Burmese...',
    'brand.placeholder.phone': '+95 9...',
    'brand.placeholder.email': 'info@brand.com',
    // Super Admin CRUD labels
    'brand.crud.title': 'Multi-Tenant Brand Directory',
    'brand.crud.desc': 'Super Admin view to register, update, and manage corporate profiles for all brands in the platform.',
    'brand.crud.add': 'Register New Brand',
    'brand.crud.edit': 'Modify Brand',
    'brand.crud.delete': 'Terminate Brand',
    'brand.crud.delete_confirm': 'CRITICAL WARNING: Are you sure you want to permanently delete this brand? This will execute a cascading delete of all linked branches, menus, staff accounts, QR tables, and orders!',
    'brand.crud.create_btn': 'Register Enterprise Brand',
    'brand.crud.update_btn': 'Update Brand & Synchronize',
    'brand.crud.cancel': 'Discard Changes',
    'brand.crud.list': 'Active Brand Directory',
    'brand.crud.no_brands': 'No corporate brands found in the registry.',
    'brand.crud.success_create': 'Enterprise brand successfully registered!',
    'brand.crud.success_update': 'Enterprise brand successfully modified!',
    'brand.crud.success_delete': 'Brand corporate registry and all related branches terminated successfully.',
    // Branch CRUD translations
    'branch.crud.add': 'Register New Branch',
    'branch.crud.edit': 'Modify Branch Details',
    'branch.crud.name': 'Branch Outlet Name',
    'branch.crud.address': 'Branch Physical Address',
    'branch.crud.save': 'Save Branch Outlet',
    'branch.crud.cancel': 'Cancel',
    'branch.crud.delete_confirm': 'CRITICAL WARNING: Terminating this branch will execute a cascading delete of all linked QR tables, outlet menus, staff accounts, and active orders! This action is irreversible.',
    'branch.crud.success_create': 'Branch outlet successfully registered!',
    'branch.crud.success_update': 'Branch details modified successfully!',
    'branch.crud.success_delete': 'Branch and cascade assets permanently terminated.'
  },
  my: {
    'brand.title': 'လုပ်ငန်းအမှတ်တံဆိပ် အချက်အလက်',
    'brand.desc': 'လုပ်ငန်းတစ်ခုလုံး၏ အမည်၊ ဖုန်း၊ အီးမေးလ်နှင့် နောက်ခံအကြောင်းအရာများကို စီမံရန်။ ပြောင်းလဲမှုများသည် ချိတ်ဆက်ထားသော ဆိုင်ခွဲအားလုံးသို့ ချက်ချင်း သက်ရောက်မည်။',
    'brand.details': 'လုပ်ငန်းအချက်အလက် ပြင်ဆင်ရန်',
    'brand.branches': 'ချိတ်ဆက်ထားသော ဆိုင်ခွဲများ',
    'brand.form.name': 'လုပ်ငန်းအမှတ်တံဆိပ် အမည်',
    'brand.form.descEn': 'လုပ်ငန်းအကြောင်းအရာ (အင်္ဂလိပ်)',
    'brand.form.descMy': 'လုပ်ငန်းအကြောင်းအရာ (မြန်မာ)',
    'brand.form.phone': 'ဆက်သွယ်ရန် ဖုန်းနံပါတ်',
    'brand.form.email': 'ဆက်သွယ်ရန် အီးမေးလ်',
    'brand.form.save': 'ပြင်ဆင်မှုများ သိမ်းဆည်းမည်',
    'brand.toast.success': 'လုပ်ငန်းအချက်အလက်များကို ပြင်ဆင်ပြီး ဆိုင်ခွဲအားလုံးသို့ ချက်ချင်းချိတ်ဆက်ပြီးပါပြီ။',
    'brand.toast.error': 'ပြင်ဆင်မှု မအောင်မြင်ပါ။ သတ်မှတ်ချက်များကို ပြန်စစ်ပါ။',
    'brand.branches.desc': 'အောက်ပါဆိုင်ခွဲများသည် သင်၏ လုပ်ငန်းအောက်တွင် ရှိပြီး အထက်ပါ အချက်အလက်များကို တိုက်ရိုက် အသုံးပြုပါသည်။',
    'brand.branches.none': 'ဤလုပ်ငန်းအောက်တွင် ဆိုင်ခွဲများ မရှိသေးပါ။',
    'brand.status.synced': 'ချိတ်ဆက်ပြီး',
    'brand.placeholder.descEn': 'လုပ်ငန်းအကြောင်းအရာအား အင်္ဂလိပ်လို ထည့်သွင်းရန်...',
    'brand.placeholder.descMy': 'လုပ်ငန်းအကြောင်းအရာအား မြန်မာလို ထည့်သွင်းရန်...',
    'brand.placeholder.phone': '+၉၅ ၉...',
    'brand.placeholder.email': 'info@brand.com',
    // Super Admin CRUD labels
    'brand.crud.title': 'လုပ်ငန်းအမှတ်တံဆိပ် စာရင်းများ',
    'brand.crud.desc': 'လုပ်ငန်းအမှတ်တံဆိပ်များကို စာရင်းသွင်းရန်၊ ပြင်ဆင်ရန်နှင့် ဖျက်သိမ်းရန် Super Admin စီမံခန့်ခွဲမှုကဏ္ဍ။',
    'brand.crud.add': 'လုပ်ငန်းအမှတ်တံဆိပ်အသစ် ထည့်သွင်းရန်',
    'brand.crud.edit': 'အချက်အလက်ပြင်ဆင်ရန်',
    'brand.crud.delete': 'လုပ်ငန်းဖျက်သိမ်းရန်',
    'brand.crud.delete_confirm': 'သတိပေးချက်- ဤလုပ်ငန်းကို ဖျက်ရန် သေချာပါသလား။ ၎င်းနှင့် ချိတ်ဆက်ထားသော ဆိုင်ခွဲများ၊ မီနူးများ၊ ဝန်ထမ်းအကောင့်များ၊ QR စားပွဲများနှင့် မှာယူမှုမှတ်တမ်းအားလုံး အပြီးတိုင် ပျက်သွားမည်ဖြစ်သည်။',
    'brand.crud.create_btn': 'လုပ်ငန်းအမှတ်တံဆိပ် အသစ်ဖန်တီးမည်',
    'brand.crud.update_btn': 'လုပ်ငန်းအချက်အလက်များ ပြင်ဆင်မည်',
    'brand.crud.cancel': 'မလုပ်တော့ပါ',
    'brand.crud.list': 'လက်ရှိ လုပ်ငန်းအမှတ်တံဆိပ်များ',
    'brand.crud.no_brands': 'မည်သည့် လုပ်ငန်းအမှတ်တံဆိပ်မှ မရှိသေးပါ။',
    'brand.crud.success_create': 'လုပ်ငန်းအမှတ်တံဆိပ်အသစ်ကို အောင်မြင်စွာ ဖန်တီးပြီးပါပြီ။',
    'brand.crud.success_update': 'လုပ်ငန်းအမှတ်တံဆိပ်ကို အောင်မြင်စွာ ပြင်ဆင်ပြီးပါပြီ။',
    'brand.crud.success_delete': 'လုပ်ငန်းအမှတ်တံဆိပ်နှင့် ဆက်စပ်ဆိုင်ခွဲများအားလုံးကို အောင်မြင်စွာ ဖျက်သိမ်းပြီးပါပြီ။',
    // Branch CRUD translations
    'branch.crud.add': 'ဆိုင်ခွဲအသစ် ထည့်သွင်းရန်',
    'branch.crud.edit': 'ဆိုင်ခွဲအချက်အလက် ပြင်ဆင်ရန်',
    'branch.crud.name': 'ဆိုင်ခွဲအမည်',
    'branch.crud.address': 'ဆိုင်ခွဲလိပ်စာ',
    'branch.crud.save': 'ဆိုင်ခွဲသိမ်းဆည်းမည်',
    'branch.crud.cancel': 'မလုပ်တော့ပါ',
    'branch.crud.delete_confirm': 'သတိပေးချက်- ဆိုင်ခွဲကို ဖျက်ရန် သေချာပါသလား။ ၎င်းနှင့် ချိတ်ဆက်ထားသော QR စားပွဲများ၊ ဆိုင်ခွဲမီနူးများ၊ ဝန်ထမ်းအကောင့်များနှင့် မှာယူမှုမှတ်တမ်းအားလုံး အပြီးတိုင် ပျက်သွားမည်ဖြစ်သည်။',
    'branch.crud.success_create': 'ဆိုင်ခွဲအသစ်ကို အောင်မြင်စွာ စာရင်းသွင်းပြီးပါပြီ။',
    'branch.crud.success_update': 'ဆိုင်ခွဲအချက်အလက်များကို အောင်မြင်စွာ ပြင်ဆင်ပြီးပါပြီ။',
    'branch.crud.success_delete': 'ဆိုင်ခွဲနှင့် ဆက်စပ်အချက်အလက်အားလုံးကို အောင်မြင်စွာ ဖျက်သိမ်းပြီးပါပြီ။'
  }
};

export default function BrandProfile({ token, currentUser }: BrandProfileProps) {
  const { language, setLanguage } = useTranslation();
  const isSuperAdmin = currentUser.role === UserRole.SUPER_ADMIN;

  const localT = (key: keyof typeof localTranslations['en']) => {
    const lang = (language === 'my' ? 'my' : 'en') as 'en' | 'my';
    return localTranslations[lang][key] || key;
  };

  // Directory States (For Super Admin)
  const [brands, setBrands] = useState<any[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');

  // Editor Form States
  const [brandName, setBrandName] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descMy, setDescMy] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  
  // Status & Fetching States
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // View state for Super Admin form ("create" | "edit" | null)
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);

  // Branch CRUD States
  const [branchFormMode, setBranchFormMode] = useState<'create' | 'edit' | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [branchNameInput, setBranchNameInput] = useState('');
  const [branchAddressInput, setBranchAddressInput] = useState('');
  const [branchSaving, setBranchSaving] = useState(false);

  // Notifications
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Fetch brand directory (If Super Admin)
  useEffect(() => {
    if (!isSuperAdmin) return;

    async function fetchBrands() {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const res = await fetch('/api/admin/tenants', { headers });
        const data = await res.json();
        if (res.ok) {
          setBrands(data);
          // Set initial selection if not already set
          if (data.length > 0 && !selectedBrandId) {
            setSelectedBrandId(data[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load brand directory:', err);
      }
    }

    fetchBrands();
  }, [token, refreshKey, isSuperAdmin]);

  // Load details of the selected brand and its linked branches
  useEffect(() => {
    async function loadBrandDetails() {
      setLoading(true);
      setErrorText(null);
      
      try {
        const headers = { Authorization: `Bearer ${token}` };
        // Build url. For Super Admin, we specify the query param for the chosen brand.
        const url = isSuperAdmin && selectedBrandId
          ? `/api/admin/brand?tenantId=${selectedBrandId}`
          : '/api/admin/brand';

        const res = await fetch(url, { headers });
        const data = await res.json();

        if (res.ok) {
          // If we are in "edit" formMode or if not a Super Admin, populate editor states
          if (!isSuperAdmin || formMode === 'edit') {
            setBrandName(data.brand.name || '');
            setDescEn(data.brand.descriptionEn || '');
            setDescMy(data.brand.descriptionMy || '');
            setPhone(data.brand.phone || '');
            setEmail(data.brand.email || '');
          }
          setBranches(data.branches || []);
        } else {
          setErrorText(data.error || localT('brand.toast.error'));
        }
      } catch (err) {
        setErrorText(localT('brand.toast.error'));
      } finally {
        setLoading(false);
      }
    }

    // Trigger loading if we have a brand selection (or if we're a Brand Admin)
    if (!isSuperAdmin || selectedBrandId) {
      loadBrandDetails();
    }
  }, [token, selectedBrandId, refreshKey, isSuperAdmin, formMode]);

  // Handle Create Brand (Super Admin only)
  const handleCreateBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText(null);
    setSaving(true);

    if (!brandName.trim()) {
      setErrorText('Brand Corporate Name is mandatory.');
      setSaving(false);
      return;
    }

    try {
      const res = await fetch('/api/admin/tenants', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: brandName,
          descriptionEn: descEn,
          descriptionMy: descMy,
          phone,
          email,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setToastMessage({
          type: 'success',
          text: localT('brand.crud.success_create'),
        });
        // Select the newly created brand
        setSelectedBrandId(data.brand.id);
        setFormMode(null);
        setRefreshKey(prev => prev + 1);
      } else {
        setErrorText(data.error || localT('brand.toast.error'));
      }
    } catch (err) {
      setErrorText(localT('brand.toast.error'));
    } finally {
      setSaving(false);
    }
  };

  // Handle Edit/Update Brand (Works for Brand Admin on their own profile, or Super Admin via PUT /admin/tenants/:id)
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText(null);
    setSaving(true);

    if (!brandName.trim()) {
      setErrorText('Brand Corporate Name is mandatory.');
      setSaving(false);
      return;
    }

    try {
      const url = isSuperAdmin
        ? `/api/admin/tenants/${selectedBrandId}`
        : '/api/admin/brand';

      const method = 'PUT';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: brandName,
          descriptionEn: descEn,
          descriptionMy: descMy,
          phone,
          email,
          // Propagate selected tenant context for Super Admin fallback on /admin/brand
          tenantId: selectedBrandId
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setToastMessage({
          type: 'success',
          text: isSuperAdmin ? localT('brand.crud.success_update') : localT('brand.toast.success'),
        });
        setFormMode(null);
        setRefreshKey(prev => prev + 1);
      } else {
        setErrorText(data.error || localT('brand.toast.error'));
      }
    } catch (err) {
      setErrorText(localT('brand.toast.error'));
    } finally {
      setSaving(false);
    }
  };

  // Handle Delete Brand (Super Admin only, with cascading confirmation)
  const handleDeleteBrand = async (brandId: string, name: string) => {
    const confirmation = window.confirm(`${localT('brand.crud.delete_confirm')}\n\nTarget Brand: "${name}"`);
    if (!confirmation) return;

    setErrorText(null);
    setLoading(true);

    try {
      const res = await fetch(`/api/admin/tenants/${brandId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await res.json();

      if (res.ok) {
        setToastMessage({
          type: 'success',
          text: localT('brand.crud.success_delete')
        });
        // Clear selection to force reload
        if (selectedBrandId === brandId) {
          setSelectedBrandId('');
        }
        setRefreshKey(prev => prev + 1);
      } else {
        setErrorText(data.error || 'Failed to delete brand.');
      }
    } catch (err) {
      setErrorText('Failed to process brand termination.');
    } finally {
      setLoading(false);
    }
  };

  // Helper to open form to edit a specific brand
  const startEditMode = (brand: any) => {
    setSelectedBrandId(brand.id);
    setBrandName(brand.name || '');
    setDescEn(brand.descriptionEn || '');
    setDescMy(brand.descriptionMy || '');
    setPhone(brand.phone || '');
    setEmail(brand.email || '');
    setFormMode('edit');
  };

  // Helper to open form to create brand
  const startCreateMode = () => {
    setBrandName('');
    setDescEn('');
    setDescMy('');
    setPhone('');
    setEmail('');
    setFormMode('create');
  };

  // Branch CRUD Operations
  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText(null);
    setBranchSaving(true);

    if (!branchNameInput.trim() || !branchAddressInput.trim()) {
      setErrorText('Branch Name and Address are mandatory.');
      setBranchSaving(false);
      return;
    }

    try {
      const url = branchFormMode === 'create'
        ? '/api/admin/branches'
        : `/api/admin/branches/${selectedBranchId}`;

      const method = branchFormMode === 'create' ? 'POST' : 'PUT';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: branchNameInput.trim(),
          address: branchAddressInput.trim(),
          tenantId: selectedBrandId
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setToastMessage({
          type: 'success',
          text: branchFormMode === 'create' 
            ? localT('branch.crud.success_create') 
            : localT('branch.crud.success_update'),
        });
        setBranchFormMode(null);
        setBranchNameInput('');
        setBranchAddressInput('');
        setRefreshKey(prev => prev + 1);
      } else {
        setErrorText(data.error || 'Failed to save branch.');
      }
    } catch (err) {
      setErrorText('Failed to communicate with branch service.');
    } finally {
      setBranchSaving(false);
    }
  };

  const handleDeleteBranch = async (branchId: string, name: string) => {
    const confirmation = window.confirm(`${localT('branch.crud.delete_confirm')}\n\nTarget Branch: "${name}"`);
    if (!confirmation) return;

    setErrorText(null);
    setLoading(true);

    try {
      const res = await fetch(`/api/admin/branches/${branchId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await res.json();

      if (res.ok) {
        setToastMessage({
          type: 'success',
          text: localT('branch.crud.success_delete')
        });
        setRefreshKey(prev => prev + 1);
      } else {
        setErrorText(data.error || 'Failed to delete branch.');
      }
    } catch (err) {
      setErrorText('Failed to process branch termination.');
    } finally {
      setLoading(false);
    }
  };

  const startBranchEditMode = (branch: any) => {
    setSelectedBranchId(branch.id);
    setBranchNameInput(branch.name || '');
    setBranchAddressInput(branch.address || '');
    setBranchFormMode('edit');
  };

  const startBranchCreateMode = () => {
    setBranchNameInput('');
    setBranchAddressInput('');
    setBranchFormMode('create');
  };

  return (
    <div id="brand-profile-container" className="space-y-6">
      
      {/* Toast Feedback */}
      {toastMessage && (
        <div 
          id="brand-toast-feedback" 
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 border text-xs font-bold animate-bounce ${
            toastMessage.type === 'success' 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <CheckCircle size={16} />
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Header and language controls */}
      <div id="brand-header-section" className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="bg-red-50 p-2 rounded-xl text-red-600">
              <Building2 size={20} />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight text-gray-950">
                {isSuperAdmin ? localT('brand.crud.title') : localT('brand.title')}
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                {isSuperAdmin ? localT('brand.crud.desc') : localT('brand.desc')}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRefreshKey(prev => prev + 1)}
            className="p-2 border border-gray-200 hover:bg-gray-50 text-gray-500 rounded-xl transition-all cursor-pointer"
            title="Refresh Registry"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Super Admin Layout (Split into Directory & Details) or Brand Admin Layout (Simple form + side list) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Column 1: Brand Directory list (ONLY for Super Admin) */}
        {isSuperAdmin && (
          <div id="super-brand-list-panel" className="lg:col-span-1 bg-white border border-gray-200 rounded-3xl p-5 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                {localT('brand.crud.list')}
              </h3>
              <button
                id="btn-trigger-create-brand"
                onClick={startCreateMode}
                className="text-[10px] bg-red-600 hover:bg-red-700 text-white font-extrabold px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-sm"
              >
                <PlusCircle size={12} />
                {language === 'my' ? 'အသစ်သွင်းရန်' : 'Register'}
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[500px] pr-1">
              {brands.length === 0 ? (
                <div className="py-12 text-center text-gray-400">
                  <Building2 size={32} className="mx-auto text-gray-200 mb-2" />
                  <p className="text-xs">{localT('brand.crud.no_brands')}</p>
                </div>
              ) : (
                brands.map(b => (
                  <div
                    id={`directory-brand-card-${b.id}`}
                    key={b.id}
                    onClick={() => {
                      setSelectedBrandId(b.id);
                      if (formMode !== 'create') {
                        setFormMode(null); // Return to details preview
                      }
                    }}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-2 relative ${
                      selectedBrandId === b.id && formMode !== 'create'
                        ? 'border-slate-900 bg-slate-50/50 shadow-sm'
                        : 'border-gray-100 bg-gray-50/50 hover:bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-extrabold text-gray-900 text-xs flex items-center gap-1">
                          {b.name}
                          {selectedBrandId === b.id && (
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                          )}
                        </h4>
                        <span className="text-[9px] text-gray-400 font-mono tracking-tight">{b.id}</span>
                      </div>

                      {/* Action buttons on card hover */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            startEditMode(b);
                          }}
                          className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition-all"
                          title="Edit corporate info"
                        >
                          <Edit3 size={11} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteBrand(b.id, b.name);
                          }}
                          className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-all"
                          title="Terminate Enterprise"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>

                    {/* Support Badges */}
                    <div className="flex flex-wrap gap-1.5 text-[9px]">
                      {b.phone && (
                        <span className="bg-white border border-gray-100 px-1.5 py-0.5 rounded text-gray-500 flex items-center gap-0.5">
                          <Phone size={8} /> {b.phone}
                        </span>
                      )}
                      {b.email && (
                        <span className="bg-white border border-gray-100 px-1.5 py-0.5 rounded text-gray-500 flex items-center gap-0.5 max-w-[140px] truncate">
                          <Mail size={8} /> {b.email}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Column 2: Profile Editor Form or Brand Details Workspace */}
        <div id="brand-profile-editor-panel" className={`${isSuperAdmin ? 'lg:col-span-1' : 'lg:col-span-2'} bg-white border border-gray-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between`}>
          
          {/* Form Header */}
          <div className="border-b border-gray-100 pb-4 mb-4 flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
              {formMode === 'create' 
                ? localT('brand.crud.add') 
                : formMode === 'edit'
                ? localT('brand.crud.edit')
                : localT('brand.details')}
            </h3>

            {isSuperAdmin && formMode && (
              <button
                type="button"
                onClick={() => setFormMode(null)}
                className="text-[10px] text-gray-400 hover:text-gray-900 cursor-pointer"
              >
                {localT('brand.crud.cancel')}
              </button>
            )}
          </div>

          {/* Error Text Alerts */}
          {errorText && (
            <div className="bg-red-50 text-red-700 p-3 rounded-2xl border border-red-200 text-xs font-bold flex items-center gap-1.5 mb-4 animate-pulse">
              <AlertTriangle size={14} className="shrink-0" />
              <span>{errorText}</span>
            </div>
          )}

          {/* Form Content */}
          {loading && !formMode ? (
            <div className="py-24 text-center flex-1 flex flex-col items-center justify-center">
              <RefreshCw size={28} className="animate-spin text-gray-300 mb-2" />
              <span className="text-xs text-gray-400">Loading profile data...</span>
            </div>
          ) : isSuperAdmin && !formMode ? (
            /* Super Admin Brand Read-Only Detail View */
            <div className="space-y-6 flex-1">
              {(() => {
                const selectedBrand = brands.find(b => b.id === selectedBrandId);
                if (!selectedBrand) {
                  return (
                    <div className="py-12 text-center text-gray-400">
                      <Info size={24} className="mx-auto mb-2 text-gray-300" />
                      <p className="text-xs">Select an enterprise brand from the directory list to preview details.</p>
                    </div>
                  );
                }
                return (
                  <div className="space-y-4">
                    <div className="bg-slate-900 text-white p-5 rounded-2xl flex items-center justify-between shadow">
                      <div>
                        <h4 className="font-black text-sm tracking-tight">{selectedBrand.name}</h4>
                        <span className="text-[10px] text-slate-400 font-mono">{selectedBrand.id}</span>
                      </div>
                      <button
                        onClick={() => startEditMode(selectedBrand)}
                        className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-xl text-[10px] font-extrabold transition-all cursor-pointer flex items-center gap-1"
                      >
                        <Edit3 size={11} />
                        {language === 'my' ? 'ပြင်ဆင်မည်' : 'Modify'}
                      </button>
                    </div>

                    <div className="space-y-3.5 text-xs text-gray-600">
                      {/* Descriptions */}
                      <div className="space-y-1 bg-gray-50 p-3.5 rounded-xl">
                        <span className="block text-[9px] uppercase font-bold text-gray-400 flex items-center gap-1">
                          <Globe size={11} /> English Description
                        </span>
                        <p className="italic font-medium leading-relaxed">
                          {selectedBrand.descriptionEn || 'No corporate description registered in English.'}
                        </p>
                      </div>

                      <div className="space-y-1 bg-gray-50 p-3.5 rounded-xl">
                        <span className="block text-[9px] uppercase font-bold text-gray-400 flex items-center gap-1">
                          <Globe size={11} /> Burmese Description
                        </span>
                        <p className="italic font-medium leading-relaxed">
                          {selectedBrand.descriptionMy || 'မြန်မာလို နောက်ခံအကြောင်းအရာ မထည့်သွင်းရသေးပါ။'}
                        </p>
                      </div>

                      {/* Contacts */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-gray-50 p-3 rounded-xl flex items-center gap-2">
                          <Phone size={14} className="text-indigo-600 shrink-0" />
                          <div>
                            <span className="block text-[8px] font-bold text-gray-400 uppercase">Support Phone</span>
                            <span className="font-extrabold text-[11px] text-gray-800">{selectedBrand.phone || 'N/A'}</span>
                          </div>
                        </div>

                        <div className="bg-gray-50 p-3 rounded-xl flex items-center gap-2">
                          <Mail size={14} className="text-red-500 shrink-0" />
                          <div>
                            <span className="block text-[8px] font-bold text-gray-400 uppercase">Corporate Email</span>
                            <span className="font-extrabold text-[11px] text-gray-800 truncate block max-w-[110px]">{selectedBrand.email || 'N/A'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            /* Brand Admin or Super Admin Create/Edit Form View */
            <form onSubmit={formMode === 'create' ? handleCreateBrand : handleSaveProfile} className="space-y-4 flex-1">
              
              {/* Brand Name Input */}
              <div className="space-y-1.5">
                <label className="block text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">
                  {localT('brand.form.name')} *
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 pointer-events-none">
                    <Building2 size={14} />
                  </span>
                  <input
                    id="input-brand-name"
                    type="text"
                    required
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-black focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all text-gray-950"
                  />
                </div>
              </div>

              {/* Dual Language Description Fields */}
              <div className="space-y-3">
                {/* EN Description */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] text-gray-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                    <Globe size={11} className="text-indigo-500 animate-pulse" />
                    {localT('brand.form.descEn')}
                  </label>
                  <textarea
                    id="textarea-brand-desc-en"
                    value={descEn}
                    onChange={(e) => setDescEn(e.target.value)}
                    placeholder={localT('brand.placeholder.descEn')}
                    rows={3}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all text-gray-800"
                  />
                </div>

                {/* MY Description */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] text-gray-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                    <Globe size={11} className="text-red-500 animate-pulse" />
                    {localT('brand.form.descMy')}
                  </label>
                  <textarea
                    id="textarea-brand-desc-my"
                    value={descMy}
                    onChange={(e) => setDescMy(e.target.value)}
                    placeholder={localT('brand.placeholder.descMy')}
                    rows={3}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all text-gray-800"
                  />
                </div>
              </div>

              {/* Support Contact Info */}
              <div className="space-y-3">
                {/* Phone */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">
                    {localT('brand.form.phone')}
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 pointer-events-none">
                      <Phone size={13} />
                    </span>
                    <input
                      id="input-brand-phone"
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={localT('brand.placeholder.phone')}
                      className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all text-gray-800"
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">
                    {localT('brand.form.email')}
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 pointer-events-none">
                      <Mail size={13} />
                    </span>
                    <input
                      id="input-brand-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={localT('brand.placeholder.email')}
                      className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all text-gray-800"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Action */}
              <div className="pt-4 border-t border-gray-100 flex justify-end gap-2">
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => setFormMode(null)}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-extrabold rounded-xl transition-all cursor-pointer"
                  >
                    {localT('brand.crud.cancel')}
                  </button>
                )}
                
                <button
                  id="btn-save-brand-profile"
                  type="submit"
                  disabled={saving}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-black px-5 py-2.5 rounded-xl transition-all shadow flex items-center justify-center gap-1.5 cursor-pointer disabled:bg-slate-300"
                >
                  <Save size={13} />
                  {saving 
                    ? 'Synchronizing...' 
                    : formMode === 'create'
                    ? localT('brand.crud.create_btn')
                    : localT('brand.form.save')}
                </button>
              </div>

            </form>
          )}

        </div>

        {/* Column 3: Synchronized Outlets Branch List */}
        <div id="brand-outlets-panel" className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Store size={15} className="text-red-600" />
                {localT('brand.branches')}
              </h3>
              <p className="text-[11px] text-gray-400 font-medium leading-relaxed mt-1">
                {localT('brand.branches.desc')}
              </p>
            </div>
            
            {/* Branch Register button for Super Admin */}
            {isSuperAdmin && selectedBrandId && (
              <button
                id="btn-trigger-create-branch"
                onClick={startBranchCreateMode}
                className="text-[9px] bg-slate-900 hover:bg-slate-800 text-white font-extrabold px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1 shrink-0 cursor-pointer shadow-sm"
              >
                <PlusCircle size={11} />
                {language === 'my' ? 'ဆိုင်ခွဲသစ်' : 'Add Outlet'}
              </button>
            )}
          </div>

          {/* Inline Branch Edit/Create Form (Super Admin only) */}
          {isSuperAdmin && branchFormMode && (
            <form 
              onSubmit={handleSaveBranch} 
              className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl space-y-3 animate-fade-in"
            >
              <h4 className="text-[10px] font-black uppercase text-slate-700 tracking-wider">
                {branchFormMode === 'create' ? localT('branch.crud.add') : localT('branch.crud.edit')}
              </h4>

              <div className="space-y-1">
                <label className="block text-[8px] text-gray-400 font-bold uppercase">{localT('branch.crud.name')} *</label>
                <input
                  type="text"
                  required
                  value={branchNameInput}
                  onChange={(e) => setBranchNameInput(e.target.value)}
                  placeholder="e.g. Mandalay Palace Outlet"
                  className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-950 text-gray-900"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[8px] text-gray-400 font-bold uppercase">{localT('branch.crud.address')} *</label>
                <input
                  type="text"
                  required
                  value={branchAddressInput}
                  onChange={(e) => setBranchAddressInput(e.target.value)}
                  placeholder="e.g. 78th street, Mandalay"
                  className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-950 text-gray-900"
                />
              </div>

              <div className="flex justify-end gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setBranchFormMode(null)}
                  className="px-2.5 py-1 bg-white border border-gray-200 text-gray-600 text-[9px] font-bold rounded-lg transition-all cursor-pointer"
                >
                  {localT('branch.crud.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={branchSaving}
                  className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white text-[9px] font-black rounded-lg transition-all cursor-pointer"
                >
                  {branchSaving ? 'Saving...' : localT('branch.crud.save')}
                </button>
              </div>
            </form>
          )}

          <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[500px]">
            {loading && !formMode ? (
              <div className="py-12 text-center text-gray-300">
                <RefreshCw size={20} className="animate-spin mx-auto mb-1" />
                <span className="text-[10px]">Loading synchronized outlets...</span>
              </div>
            ) : branches.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <Info size={20} className="mx-auto mb-1 text-gray-300" />
                <span className="text-xs font-semibold">{localT('brand.branches.none')}</span>
              </div>
            ) : (
              branches.map((b) => (
                <div 
                  id={`linked-branch-${b.id}`}
                  key={b.id} 
                  className="border border-gray-100 bg-gray-50/50 p-4 rounded-2xl space-y-2.5 transition-all hover:bg-white hover:border-gray-300 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-extrabold text-gray-900 text-xs leading-snug">{b.name}</h4>
                      <span className="text-[9px] text-gray-400 font-mono">{b.id}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {isSuperAdmin && (
                        <div className="flex items-center gap-1.5 mr-1 bg-white border border-gray-200 p-1 rounded-lg">
                          <button
                            onClick={() => startBranchEditMode(b)}
                            className="p-1 text-slate-500 hover:text-slate-800 transition-all cursor-pointer"
                            title="Edit branch details"
                          >
                            <Edit3 size={11} />
                          </button>
                          <button
                            onClick={() => handleDeleteBranch(b.id, b.name)}
                            className="p-1 text-red-500 hover:text-red-700 transition-all cursor-pointer"
                            title="Delete branch outlet"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      )}
                      <span className="inline-flex items-center gap-0.5 text-[8px] bg-emerald-50 text-emerald-700 border border-emerald-100 font-extrabold px-1.5 py-0.5 rounded uppercase">
                        <ShieldCheck size={9} />
                        {localT('brand.status.synced')}
                      </span>
                    </div>
                  </div>

                  <p className="text-[10px] text-gray-400 leading-normal">{b.address}</p>

                  {/* Live Propagated Values Preview Badge */}
                  <div className="bg-white border border-gray-100 p-2.5 rounded-xl text-[10px] space-y-1 shadow-inner">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400 text-[8px] uppercase font-bold">Inherited Brand:</span>
                      <span className="text-gray-900 font-black font-mono">{b.brandName || brandName || 'Legacy Sync'}</span>
                    </div>
                    <div className="border-t border-gray-50 pt-1 mt-1 flex flex-col gap-0.5">
                      <span className="text-gray-400 text-[8px] uppercase font-bold">Propagated Guideline:</span>
                      <span className="text-gray-600 italic line-clamp-2 text-[9px] font-medium leading-relaxed">
                        {b.brandInfo || descEn || descMy || 'Active shared guidelines applied.'}
                      </span>
                    </div>
                  </div>

                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
