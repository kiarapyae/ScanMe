import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from '../lib/i18n.tsx';
import { StaffUser, UserRole, MenuItem, OrderStatus, Order } from '../types.ts';
import LanguageSwitcher from './LanguageSwitcher.tsx';
import StaffManagement from './StaffManagement.tsx';
import BrandProfile from './BrandProfile.tsx';
import SuperAdminWorkspace from './SuperAdminWorkspace.tsx';
import { TrendingUp, Users, ShoppingBag, Store, ShieldCheck, ToggleLeft, ToggleRight, ListCollapse, BarChart3, RotateCw, Landmark, PlusCircle, Edit3, Trash2, Plus, X, Download, Calendar, Clock, Flame, Building2 } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell
} from 'recharts';

interface DashboardAppProps {
  token: string;
  user: StaffUser;
  onLogout: () => void;
}

export default function DashboardApp({ token, user, onLogout }: DashboardAppProps) {
  const { t, language } = useTranslation();
  
  // States
  const [analytics, setAnalytics] = useState<any>({
    totalSales: 0,
    orderStats: { pending: 0, preparing: 0, completed: 0, total: 0 },
    topSelling: [],
    dailyTrends: [],
    branchSales: [],
  });
  const [products, setProducts] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>(user.branchId || '');
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeTab, setActiveTab] = useState<'analytics' | 'staff' | 'brand' | 'super-admin'>(user.role === UserRole.SUPER_ADMIN ? 'super-admin' : 'analytics');

  // Orders and Date Range for Analytics History
  const [orders, setOrders] = useState<Order[]>([]);
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  // Product Management CRUD States
  const [tenants, setTenants] = useState<any[]>([]);
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [productNameEn, setProductNameEn] = useState('');
  const [productNameMy, setProductNameMy] = useState('');
  const [productDescEn, setProductDescEn] = useState('');
  const [productDescMy, setProductDescMy] = useState('');
  const [productCategory, setProductCategory] = useState('Main Course');
  const [productBasePrice, setProductBasePrice] = useState<number>(0);
  const [productImage, setProductImage] = useState('');
  const [productTenantId, setProductTenantId] = useState('');
  const [productSaving, setProductSaving] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Category Management CRUD States
  const [categories, setCategories] = useState<any[]>([]);
  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [categoryNameEn, setCategoryNameEn] = useState('');
  const [categoryNameMy, setCategoryNameMy] = useState('');
  const [categoryTenantId, setCategoryTenantId] = useState('');
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [showCategoryManager, setShowCategoryManager] = useState(false);

  // Fetch tenants if Super Admin to populate Brand selectors
  useEffect(() => {
    if (user.role !== UserRole.SUPER_ADMIN) return;
    async function fetchTenants() {
      try {
        const res = await fetch('/api/admin/tenants', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) {
          setTenants(data);
          if (data.length > 0) {
            setProductTenantId(data[0].id);
            setCategoryTenantId(data[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load tenants list:', err);
      }
    }
    fetchTenants();
  }, [token, user.role]);

  // Load analytics and master products
  useEffect(() => {
    async function loadDashboardData() {
      setLoading(true);
      try {
        const headers = { Authorization: `Bearer ${token}` };
        
        // 1. Fetch real branches for Outlets Profile and selector matching the current brand context
        const brandRes = await fetch(`/api/admin/brand?tenantId=${user.tenantId || ''}`, { headers });
        const brandData = await brandRes.json();
        let fetchedBranches: any[] = [];
        if (brandRes.ok) {
          fetchedBranches = brandData.branches || [];
          setBranches(fetchedBranches);
        }

        // 2. Fetch Bento Grid Analytics
        const analyticsRes = await fetch(`/api/admin/analytics?branchId=${selectedBranchId}&tenantId=${user.tenantId || ''}`, { headers });
        const analyticsData = await analyticsRes.json();
        if (analyticsRes.ok) {
          setAnalytics(analyticsData);
        }

        // 3. Fetch Master Products for Menu Controller (tied to this tenant)
        const targetBranchForProducts = selectedBranchId || user.branchId || (fetchedBranches.length > 0 ? fetchedBranches[0].id : 'branch-yangon-downtown');
        const productsRes = await fetch(`/api/admin/products?branchId=${targetBranchForProducts}&tenantId=${user.tenantId || ''}`, { headers });
        const productsData = await productsRes.json();
        if (productsRes.ok) {
          setProducts(productsData);
        }

        // 4. Fetch Master Categories
        const categoriesRes = await fetch(`/api/admin/categories?tenantId=${user.tenantId || ''}`, { headers });
        const categoriesData = await categoriesRes.json();
        if (categoriesRes.ok) {
          setCategories(categoriesData);
        }

        // 5. Fetch Orders for Order History
        const ordersRes = await fetch(`/api/admin/orders?branchId=${selectedBranchId}&tenantId=${user.tenantId || ''}`, { headers });
        const ordersData = await ordersRes.json();
        if (ordersRes.ok) {
          setOrders(ordersData);
        }
      } catch (err) {
        console.error('Error loading dashboard statistics:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, [token, user.branchId, user.tenantId, selectedBranchId, refreshKey]);

  // Toggle Sold Out status
  const handleToggleSoldOut = async (productId: string, isCurrentlySoldOut: boolean) => {
    try {
      const targetBranch = selectedBranchId || user.branchId || (branches.length > 0 ? branches[0].id : 'branch-yangon-downtown');
      const res = await fetch('/api/admin/products/toggle-soldout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId,
          isSoldOut: !isCurrentlySoldOut,
          targetBranchId: targetBranch,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Refresh data
      setRefreshKey(prev => prev + 1);
    } catch (err) {
      console.error('Error toggling product availability:', err);
    }
  };

  // Product CRUD Handlers
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText(null);
    setProductSaving(true);

    if (!productNameEn.trim() || !productNameMy.trim()) {
      setErrorText('Both English and Myanmar product names are required.');
      setProductSaving(false);
      return;
    }

    if (productBasePrice < 0) {
      setErrorText('Base price cannot be negative.');
      setProductSaving(false);
      return;
    }

    const tId = user.role === UserRole.SUPER_ADMIN ? productTenantId : (user.tenantId || '');
    if (!tId) {
      setErrorText('Brand/Tenant association is required.');
      setProductSaving(false);
      return;
    }

    try {
      const url = editingProduct 
        ? `/api/admin/products/${editingProduct.id}` 
        : '/api/admin/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          nameEn: productNameEn.trim(),
          nameMy: productNameMy.trim(),
          descEn: productDescEn.trim(),
          descMy: productDescMy.trim(),
          category: productCategory.trim(),
          basePrice: Number(productBasePrice),
          image: productImage.trim(),
          tenantId: tId
        })
      });

      const data = await res.json();
      if (res.ok) {
        setProductFormOpen(false);
        setEditingProduct(null);
        resetProductForm();
        setRefreshKey(prev => prev + 1);
      } else {
        setErrorText(data.error || 'Failed to save menu product.');
      }
    } catch (err) {
      setErrorText('Failed to communicate with product service.');
    } finally {
      setProductSaving(false);
    }
  };

  const handleDeleteProduct = async (productId: string, name: string) => {
    const confirmation = window.confirm(
      language === 'my'
        ? `သတိပေးချက် - "${name}" ကို ဖျက်ရန် သေချာပါသလား။ ဆိုင်ခွဲမီနူးများအားလုံးမှ ဖျက်သိမ်းသွားမည်ဖြစ်သည်။`
        : `CRITICAL WARNING: Are you sure you want to terminate "${name}"? This deletes the product and executes cascading delete across all related branch outlets.`
    );
    if (!confirmation) return;

    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setRefreshKey(prev => prev + 1);
      } else {
        alert(data.error || 'Failed to delete product.');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to connect to menu service.');
    }
  };

  const startProductEdit = (item: any) => {
    setEditingProduct(item);
    setProductNameEn(item.nameEn || '');
    setProductNameMy(item.nameMy || '');
    setProductDescEn(item.descEn || '');
    setProductDescMy(item.descMy || '');
    setProductCategory(item.category || 'Main Course');
    setProductBasePrice(item.basePrice || 0);
    setProductImage(item.image || '');
    setProductTenantId(item.tenantId || '');
    setProductFormOpen(true);
    setErrorText(null);
  };

  const startProductCreate = () => {
    setEditingProduct(null);
    resetProductForm();
    setProductFormOpen(true);
    setErrorText(null);
  };

  const resetProductForm = () => {
    setProductNameEn('');
    setProductNameMy('');
    setProductDescEn('');
    setProductDescMy('');
    const defaultCat = categories.length > 0 ? categories[0].nameEn : 'Main Course';
    setProductCategory(defaultCat);
    setProductBasePrice(0);
    setProductImage('');
    setProductTenantId(productTenantId || (tenants.length > 0 ? tenants[0].id : '') || user.tenantId || '');
  };

  // Category CRUD Handlers
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCategoryError(null);
    setCategorySaving(true);

    if (!categoryNameEn.trim() || !categoryNameMy.trim()) {
      setCategoryError('Both English and Myanmar category names are required.');
      setCategorySaving(false);
      return;
    }

    const tId = user.role === UserRole.SUPER_ADMIN ? categoryTenantId : (user.tenantId || '');
    if (!tId) {
      setCategoryError('Brand/Tenant association is required.');
      setCategorySaving(false);
      return;
    }

    try {
      const url = editingCategory 
        ? `/api/admin/categories/${editingCategory.id}` 
        : '/api/admin/categories';
      const method = editingCategory ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          nameEn: categoryNameEn.trim(),
          nameMy: categoryNameMy.trim(),
          tenantId: tId
        })
      });

      const data = await res.json();
      if (res.ok) {
        setCategoryFormOpen(false);
        setEditingCategory(null);
        setCategoryNameEn('');
        setCategoryNameMy('');
        setCategoryError(null);
        setRefreshKey(prev => prev + 1);
      } else {
        setCategoryError(data.error || 'Failed to save category.');
      }
    } catch (err) {
      setCategoryError('Failed to communicate with category service.');
    } finally {
      setCategorySaving(false);
    }
  };

  const handleDeleteCategory = async (categoryId: string, name: string) => {
    const confirmation = window.confirm(
      language === 'my'
        ? `"${name}" အမျိုးအစားကို ဖျက်ရန် သေချာပါသလား။`
        : `Are you sure you want to delete the category "${name}"?`
    );
    if (!confirmation) return;

    try {
      const res = await fetch(`/api/admin/categories/${categoryId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setRefreshKey(prev => prev + 1);
      } else {
        alert(data.error || 'Failed to delete category.');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to connect to category service.');
    }
  };

  const startCategoryEdit = (item: any) => {
    setEditingCategory(item);
    setCategoryNameEn(item.nameEn || '');
    setCategoryNameMy(item.nameMy || '');
    setCategoryTenantId(item.tenantId || '');
    setCategoryFormOpen(true);
    setCategoryError(null);
  };

  const startCategoryCreate = () => {
    setEditingCategory(null);
    setCategoryNameEn('');
    setCategoryNameMy('');
    setCategoryTenantId(categoryTenantId || (tenants.length > 0 ? tenants[0].id : '') || user.tenantId || '');
    setCategoryFormOpen(true);
    setCategoryError(null);
  };

  // Helper to format Y Axis values (e.g. 50000 -> 50k)
  const formatYAxis = (tickItem: number) => {
    if (tickItem >= 1000) {
      return `${(tickItem / 1000).toFixed(0)}k`;
    }
    return tickItem.toString();
  };

  // Custom tooltip component for Recharts LineChart
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800 text-xs shadow-lg font-sans">
          <p className="font-bold mb-1">{payload[0].payload.date}</p>
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-6">
              <span className="text-slate-400">Sales:</span>
              <span className="font-black font-mono text-emerald-400">
                {payload[0].value.toLocaleString()} {t('currency.symbol')}
              </span>
            </div>
            <div className="flex items-center justify-between gap-6 border-t border-slate-800 pt-1 mt-1">
              <span className="text-slate-400">Orders:</span>
              <span className="font-bold text-slate-200">
                {payload[0].payload.ordersCount} orders
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom tooltip component for Recharts BarChart (Daily Orders)
  const CustomOrdersTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800 text-xs shadow-lg font-sans">
          <p className="font-bold mb-1">{payload[0].payload.date}</p>
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-6">
              <span className="text-slate-400">Orders:</span>
              <span className="font-black font-mono text-indigo-400">
                {payload[0].value} orders
              </span>
            </div>
            <div className="flex items-center justify-between gap-6 border-t border-slate-800 pt-1 mt-1">
              <span className="text-slate-400">Sales:</span>
              <span className="font-bold text-slate-200">
                {payload[0].payload.sales.toLocaleString()} {t('currency.symbol')}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom tooltip component for Recharts BarChart (Branch Comparison)
  const CustomBranchSalesTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800 text-xs shadow-lg font-sans">
          <p className="font-bold mb-1">{payload[0].payload.branchName}</p>
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-6">
              <span className="text-slate-400">{language === 'my' ? 'စုစုပေါင်း ရောင်းအား:' : 'Total Sales:'}</span>
              <span className="font-black font-mono text-emerald-400">
                {payload[0].value.toLocaleString()} {t('currency.symbol')}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  const chartData = analytics.dailyTrends || [];

  const filteredCompletedOrders = useMemo(() => {
    return orders.filter(o => {
      // Must be completed order
      const isCompleted = o.status === OrderStatus.COMPLETED || String(o.status).toUpperCase() === 'COMPLETED';
      if (!isCompleted) return false;

      // Filter by date range
      const orderDate = o.createdAt ? o.createdAt.split('T')[0] : '';
      if (startDate && orderDate < startDate) return false;
      if (endDate && orderDate > endDate) return false;

      return true;
    });
  }, [orders, startDate, endDate]);

  const handleExportCSV = () => {
    const branchName = selectedBranchId 
      ? branches.find(b => b.id === selectedBranchId)?.name || 'Branch'
      : 'All Outlets (Brand Overview)';
      
    let csvContent = "";
    
    // Header Info
    csvContent += `Enterprise Analytics Report,,,\n`;
    csvContent += `Scope,${(branchName || '').replace(/,/g, ' ')},,\n`;
    csvContent += `Exported At,${new Date().toLocaleString()},,\n`;
    csvContent += `Total Sales,${analytics.totalSales} MMK,,\n\n`;
    
    // Daily Trends Section
    csvContent += `DAILY SALES TRENDS,,,\n`;
    csvContent += `Date,Sales (MMK),Orders Count,\n`;
    chartData.forEach((row: any) => {
      csvContent += `"${row.date || ''}",${row.sales || 0},${row.ordersCount || 0},\n`;
    });
    csvContent += `\n`;
    
    // Top Selling Products Section
    csvContent += `TOP SELLING PRODUCTS,,,\n`;
    csvContent += `Product Name,Unit Price (MMK),Units Sold,Total Revenue (MMK)\n`;
    const topProducts = analytics.topSelling || [];
    topProducts.forEach((row: any) => {
      csvContent += `"${(row.name || '').replace(/"/g, '""')}",${row.price || 0},${row.count || 0},${row.revenue || 0}\n`;
    });
    
    // Create Blob with UTF-8 BOM
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    const filename = `analytics_report_${(branchName || '').toLowerCase().replace(/[^a-z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const branchName = selectedBranchId 
      ? branches.find(b => b.id === selectedBranchId)?.name || 'Branch'
      : 'All Outlets (Brand Overview)';

    // Colors
    const primaryColor = [79, 70, 229]; // Indigo-600
    const darkColor = [15, 23, 42]; // Slate-900
    const lightGray = [100, 116, 139]; // Slate-500

    // Add decorative top bar
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 8, 'F');

    // Header Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
    doc.text('FORMAL TRANSACTION REPORT', 14, 22);

    // Subtitle
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(lightGray[0], lightGray[1], lightGray[2]);
    doc.text('Enterprise Digital Audit Log & Revenue Settlement Statement', 14, 27);

    // Draw a thin separator line
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.5);
    doc.line(14, 31, 196, 31);

    // Meta columns
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
    
    // Column 1
    doc.text('REPORT DETAILS', 14, 38);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105); // slate-600
    doc.text(`Tenant ID: ${user.tenantId || 'GLOBAL_SYSTEM'}`, 14, 43);
    doc.text(`Outlet: ${branchName}`, 14, 47);
    doc.text(`Date Range: ${startDate || 'Beginning'} to ${endDate || 'Present'}`, 14, 51);

    // Column 2
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
    doc.text('GENERATION INFO', 110, 38);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(`Generated By: ${user.name} (${user.role})`, 110, 43);
    doc.text(`Timestamp: ${new Date().toLocaleString('en-US')}`, 110, 47);
    doc.text(`Status: Settled & Audited`, 110, 51);

    // Stat Summary Card (rect)
    doc.setFillColor(248, 250, 252); // slate-50
    doc.setDrawColor(241, 245, 249); // slate-100
    doc.roundedRect(14, 57, 182, 16, 2, 2, 'FD');

    // Total Revenue & Orders count inside stat card
    const totalRevenue = filteredCompletedOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(lightGray[0], lightGray[1], lightGray[2]);
    doc.text('TOTAL COMPLETED TRANSACTIONS', 20, 63);
    doc.text('TOTAL SETTLED REVENUE', 116, 63);

    doc.setFontSize(11);
    doc.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
    doc.text(`${filteredCompletedOrders.length} Orders`, 20, 69);
    doc.setTextColor(16, 185, 129); // emerald-500
    doc.text(`${totalRevenue.toLocaleString()} MMK`, 116, 69);

    // Prep Table Data
    const tableColumns = ['Order ID', 'Timestamp', 'Outlet', 'Table', 'Ordered Items', 'Total Price'];
    const tableRows = filteredCompletedOrders.map((order) => {
      const orderBranch = branches.find(b => b.id === order.branchId);
      const formattedTime = order.createdAt 
        ? new Date(order.createdAt).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
          })
        : 'Unknown';
      const itemsStr = order.items && order.items.length > 0
        ? order.items.map(item => `${item.nameEn || 'Item'} (x${item.quantity})`).join(', ')
        : 'No items';
      const priceStr = `${order.totalPrice.toLocaleString()} MMK`;
      return [
        `#${order.id.slice(0, 8).toUpperCase()}`,
        formattedTime,
        orderBranch ? orderBranch.name : 'Unknown',
        order.tableNumber || 'N/A',
        itemsStr,
        priceStr
      ];
    });

    const totalSumStr = `${totalRevenue.toLocaleString()} MMK`;

    // Render Table
    autoTable(doc, {
      startY: 79,
      head: [tableColumns],
      body: tableRows,
      foot: [['', '', '', '', 'Total Settled Revenue:', totalSumStr]],
      theme: 'striped',
      headStyles: {
        fillColor: [15, 23, 42], // slate-900
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'left'
      },
      footStyles: {
        fillColor: [241, 245, 249], // slate-100
        textColor: [15, 23, 42], // slate-900
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'left'
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [51, 65, 85] // slate-700
      },
      columnStyles: {
        0: { cellWidth: 24, fontStyle: 'bold' },
        1: { cellWidth: 32 },
        2: { cellWidth: 28 },
        3: { cellWidth: 14, halign: 'center' },
        4: { cellWidth: 62 },
        5: { cellWidth: 22, halign: 'right', fontStyle: 'bold' }
      },
      margin: { left: 14, right: 14 },
      didDrawPage: (data) => {
        // Footer: Page Number
        const str = `Page ${data.pageNumber}`;
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(148, 163, 184); // slate-400
        doc.text(str, 196 - doc.getTextWidth(str), 285);
        
        // Confidential tag
        doc.text('INTERNAL USE ONLY - CONFIDENTIAL', 14, 285);
      }
    });

    // Save PDF
    const filename = `transaction_report_${(branchName || '').toLowerCase().replace(/[^a-z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(filename);
  };

  return (
    <div id="dash-app-root" className="min-h-screen bg-gray-50 flex flex-col font-sans">
      
      {/* Dashboard Top Header */}
      <header id="dash-header" className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-slate-900 rounded-lg text-white">
            <BarChart3 size={24} />
          </div>
          <div>
            <h1 className="font-extrabold text-base tracking-tight">{t('adm.title')}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] bg-red-50 text-red-600 px-2 py-0.5 rounded font-extrabold">
                {t(`role.${user.role.toLowerCase()}`)} Dashboard
              </span>
              <span className="text-[10px] text-gray-400">Enterprise Tenant ID: {user.tenantId || 'GLOBAL_SYSTEM'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            id="btn-refresh-dashboard"
            onClick={() => setRefreshKey(prev => prev + 1)}
            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-500 hover:text-gray-900"
            title="Reload Data"
          >
            <RotateCw size={18} />
          </button>
          
          <LanguageSwitcher />

          <div className="text-right border-l border-gray-200 pl-4">
            <p className="text-xs font-bold text-gray-800">{user.name}</p>
            <button
              id="btn-logout-dash"
              onClick={onLogout}
              className="text-[10px] font-extrabold text-red-600 hover:text-red-700 uppercase mt-0.5"
            >
              {t('btn.logout')}
            </button>
          </div>
        </div>
      </header>

      {/* Admin Tab Navigation Bar */}
      <div id="dash-tab-navigation" className="bg-white border-b border-gray-200 px-6 py-2 flex items-center justify-start gap-5 shadow-sm">
        <button
          id="btn-tab-analytics"
          onClick={() => setActiveTab('analytics')}
          className={`text-xs font-black py-2.5 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'analytics'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-gray-400 hover:text-gray-900'
          }`}
        >
          <BarChart3 size={14} />
          {t('adm.analytics')}
        </button>
        <button
          id="btn-tab-staff"
          onClick={() => setActiveTab('staff')}
          className={`text-xs font-black py-2.5 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'staff'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-gray-400 hover:text-gray-900'
          }`}
        >
          <Users size={14} />
          {language === 'my' ? 'ဝန်ထမ်းစာရင်းနှင့် ကဏ္ဍများ' : 'Staff Accounts & RBAC'}
        </button>
        {(user.role === UserRole.SUPER_ADMIN || user.role === UserRole.BRAND_ADMIN) && (
          <button
            id="btn-tab-brand"
            onClick={() => setActiveTab('brand')}
            className={`text-xs font-black py-2.5 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'brand'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-gray-400 hover:text-gray-900'
            }`}
          >
            <Landmark size={14} />
            {language === 'my' ? 'လုပ်ငန်းအမှတ်တံဆိပ် အချက်အလက်' : 'Brand Profile'}
          </button>
        )}
        {user.role === UserRole.SUPER_ADMIN && (
          <button
            id="btn-tab-super-admin"
            onClick={() => setActiveTab('super-admin')}
            className={`text-xs font-black py-2.5 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'super-admin'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-gray-400 hover:text-gray-900'
            }`}
          >
            <ShieldCheck size={14} className="text-red-600" />
            {language === 'my' ? 'ဦးစီးချုပ် ဒက်ရှ်ဘုတ်' : 'Super Admin Console'}
          </button>
        )}
      </div>

      {activeTab === 'staff' ? (
        <div className="flex-1 p-6 max-w-7xl mx-auto w-full">
          <StaffManagement token={token} currentUser={user} />
        </div>
      ) : activeTab === 'brand' ? (
        <div className="flex-1 p-6 max-w-7xl mx-auto w-full">
          <BrandProfile token={token} currentUser={user} />
        </div>
      ) : activeTab === 'super-admin' ? (
        <div className="flex-1 p-6 max-w-7xl mx-auto w-full">
          <SuperAdminWorkspace token={token} onRefreshParent={() => setRefreshKey(prev => prev + 1)} />
        </div>
      ) : (
        /* Main Bento Grid Workspace */
        <main id="dash-bento-workspace" className="flex-1 p-6 space-y-6 max-w-7xl mx-auto w-full">
          
           {/* Subtitle */}
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-500 uppercase tracking-wider">{t('adm.analytics')}</h2>
            <div className="flex items-center gap-2">
              {/* Branch Filter dropdown for Brand/Super Admins */}
              {!user.branchId && branches.length > 0 && (
                <select
                  id="select-branch-analytics"
                  value={selectedBranchId}
                  onChange={(e) => setSelectedBranchId(e.target.value)}
                  className="text-xs bg-white border border-gray-200 rounded-lg px-2.5 py-1 focus:outline-none focus:border-slate-950 font-bold text-gray-700 shadow-sm cursor-pointer"
                >
                  <option value="">{language === 'my' ? 'ဆိုင်ခွဲအားလုံး' : 'All Outlets (Brand Overview)'}</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              )}
              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                {selectedBranchId 
                  ? `${branches.find(b => b.id === selectedBranchId)?.name || 'Branch'} ${language === 'my' ? 'ပိုင်းခြားစိတ်ဖြာချက်' : 'Analytics'}`
                  : `${language === 'my' ? 'လုပ်ငန်းစုချုပ် ပိုင်းခြားစိတ်ဖြာချက်' : 'Brand-wide Overview'}`
                }
              </span>
            </div>
          </div>

          {/* Bento Grid Layout */}
          <div id="bento-grid-container" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          
            {/* Widget 1: Total Sales Card */}
            <div id="bento-sales-widget" className="bg-white p-6 rounded-3xl border border-slate-200/70 shadow-sm hover:shadow-md hover:border-slate-300 hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{language === 'my' ? 'ရောင်းရငွေစုစုပေါင်း' : 'Gross Sales'}</span>
                  <h4 className="text-xs font-bold text-slate-800 mt-0.5">{t('adm.total_sales')}</h4>
                </div>
                <div className="p-2.5 bg-rose-50 text-rose-600 rounded-2xl border border-rose-100/50 shadow-sm">
                  <TrendingUp size={18} />
                </div>
              </div>
              <div className="my-4">
                <h3 className="text-3xl font-black text-slate-900 tracking-tight font-mono">
                  {analytics.totalSales.toLocaleString()} <span className="text-sm font-black text-slate-400">{t('currency.symbol')}</span>
                </h3>
                <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full mt-2">
                  ▲ +14.2% {language === 'my' ? 'မနေ့ကထက် တက်လာသည်' : 'vs yesterday'}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 font-medium leading-relaxed border-t border-slate-100 pt-3">
                {language === 'my' ? 'ငွေသားနှင့် ဒစ်ဂျစ်တယ် စကင်ဖတ်ငွေပေးချေမှုများ ပါဝင်ပါသည်။' : 'Computed from cash and digital QR payments.'}
              </div>
            </div>

            {/* Widget 2: Order Summary breakdowns */}
            <div id="bento-orders-widget" className="bg-white p-6 rounded-3xl border border-slate-200/70 shadow-sm hover:shadow-md hover:border-slate-300 hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{language === 'my' ? 'အော်ဒါခွဲဝေမှု' : 'Order Distribution'}</span>
                  <h4 className="text-xs font-bold text-slate-800 mt-0.5">{t('adm.order_distribution')}</h4>
                </div>
                <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100/50 shadow-sm">
                  <ShoppingBag size={18} />
                </div>
              </div>
              
              <div className="my-4 grid grid-cols-3 gap-2 text-center">
                <div className="bg-amber-50/60 p-2.5 rounded-xl border border-amber-100/75 flex flex-col items-center justify-center">
                  <span className="text-base font-black text-amber-600 font-mono">
                    {analytics.orderStats.pending}
                  </span>
                  <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-wider mt-0.5">{language === 'my' ? 'စောင့်' : 'Wait'}</span>
                </div>
                <div className="bg-blue-50/60 p-2.5 rounded-xl border border-blue-100/75 flex flex-col items-center justify-center">
                  <span className="text-base font-black text-blue-600 font-mono">
                    {analytics.orderStats.preparing}
                  </span>
                  <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-wider mt-0.5">{language === 'my' ? 'ပြင်' : 'Prep'}</span>
                </div>
                <div className="bg-green-50/60 p-2.5 rounded-xl border border-green-100/75 flex flex-col items-center justify-center">
                  <span className="text-base font-black text-green-600 font-mono">
                    {analytics.orderStats.completed}
                  </span>
                  <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-wider mt-0.5">{language === 'my' ? 'ပြီး' : 'Done'}</span>
                </div>
              </div>

              <div className="text-[10px] text-slate-500 font-semibold leading-relaxed border-t border-slate-100 pt-3 flex justify-between items-center">
                <span>{language === 'my' ? 'စုစုပေါင်း ဘွတ်ကင်အော်ဒါများ:' : 'Total bookings:'}</span>
                <span className="font-mono font-black text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">{analytics.orderStats.total}</span>
              </div>
            </div>

            {/* Widget 3: Daily Sales Trend Line Chart */}
            <div id="bento-sales-trend-widget" className="bg-white p-6 rounded-3xl border border-slate-200/70 shadow-sm hover:shadow-md hover:border-slate-300 hover:-translate-y-0.5 transition-all duration-300 col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-2 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-100/50 shadow-sm">
                      <BarChart3 size={18} />
                    </div>
                    <div>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{language === 'my' ? 'ဝင်ငွေရရှိမှု ဇယား' : 'Revenue Trends'}</span>
                      <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide mt-0.5">
                        {language === 'my' ? 'နေ့စဉ် ရောင်းအားပြောင်းလဲမှု ဇယား' : 'Daily Sales Trends'}
                      </h3>
                    </div>
                  </div>
                  <div className="text-[10px] text-red-600 font-black bg-red-50 border border-red-100 px-2.5 py-1 rounded-lg">
                    {language === 'my' ? 'လွန်ခဲ့သော ၇ ရက်' : 'Last 7 Days'}
                  </div>
                </div>

                {chartData.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-400 text-xs">
                    <BarChart3 size={32} className="text-gray-300 mb-2 animate-pulse" />
                    <span>{language === 'my' ? 'ရောင်းအားအချက်အလက်များကို တွက်ချက်နေပါသည်...' : 'Processing sales data trends...'}</span>
                  </div>
                ) : (
                  <div className="w-full h-[260px] mt-2 select-none font-mono">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis 
                          dataKey="date" 
                          stroke="#94a3b8" 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false} 
                          dy={10}
                        />
                        <YAxis 
                          stroke="#94a3b8" 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false} 
                          tickFormatter={formatYAxis}
                          dx={-5}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Line 
                          type="monotone" 
                          dataKey="sales" 
                          stroke="#dc2626" 
                          strokeWidth={2.5} 
                          dot={{ r: 4, stroke: "#dc2626", strokeWidth: 1.5, fill: "#ffffff" }}
                          activeDot={{ r: 6, stroke: "#dc2626", strokeWidth: 2, fill: "#dc2626" }} 
                          name="Sales"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
              
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-4 text-[10px] text-slate-400 font-semibold">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-red-600 block animate-pulse"></span>
                  {language === 'my' ? 'နေ့စဉ် စုစုပေါင်းရောင်းအား (ကျပ်)' : 'Daily Gross Sales (MMK)'}
                </span>
                <span className="font-bold text-slate-400">
                  {language === 'my' 
                    ? 'ဆိုင်ခွဲတစ်ခုချင်းစီ၏ ရောင်းရငွေပေါ်မူတည်၍ အချိန်နှင့်တပြေးညီ ပြသထားခြင်းဖြစ်ပါသည်။' 
                    : 'Real-time synchronization based on outlet transactions.'}
                </span>
              </div>
            </div>

            {/* Widget 3b: Daily Order Volume Bar Chart */}
            <div id="bento-orders-volume-widget" className="bg-white p-6 rounded-3xl border border-slate-200/70 shadow-sm hover:shadow-md hover:border-slate-300 hover:-translate-y-0.5 transition-all duration-300 col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-2 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100/50 shadow-sm">
                      <ShoppingBag size={18} />
                    </div>
                    <div>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{language === 'my' ? 'အော်ဒါအရေအတွက် ဇယား' : 'Order Volume'}</span>
                      <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide mt-0.5">
                        {language === 'my' ? 'နေ့စဉ် အော်ဒါပမာဏ ဇယား' : 'Daily Order Volume'}
                      </h3>
                    </div>
                  </div>
                  <div className="text-[10px] text-indigo-600 font-black bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-lg">
                    {language === 'my' ? 'လွန်ခဲ့သော ၇ ရက်' : 'Last 7 Days'}
                  </div>
                </div>

                {chartData.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-400 text-xs">
                    <BarChart3 size={32} className="text-gray-300 mb-2 animate-pulse" />
                    <span>{language === 'my' ? 'အော်ဒါအချက်အလက်များကို တွက်ချက်နေပါသည်...' : 'Processing order data trends...'}</span>
                  </div>
                ) : (
                  <div className="w-full h-[260px] mt-2 select-none font-mono">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis 
                          dataKey="date" 
                          stroke="#94a3b8" 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false} 
                          dy={10}
                        />
                        <YAxis 
                          stroke="#94a3b8" 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false} 
                          dx={-5}
                        />
                        <Tooltip content={<CustomOrdersTooltip />} />
                        <Bar 
                          dataKey="ordersCount" 
                          fill="#4f46e5" 
                          radius={[6, 6, 0, 0]}
                          name="Orders"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
              
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-4 text-[10px] text-slate-400 font-semibold">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-indigo-600 block animate-pulse"></span>
                  {language === 'my' ? 'နေ့စဉ် စုစုပေါင်းအော်ဒါအရေအတွက်' : 'Daily Orders Completed'}
                </span>
                <span className="font-bold text-slate-400">
                  {language === 'my' 
                    ? 'အော်ဒါပမာဏသည် နေ့စဉ် လုပ်ငန်းလည်ပတ်မှုကို ညွှန်ပြသည်။' 
                    : 'Order volume indicates daily operations throughput.'}
                </span>
              </div>
            </div>

            {/* Widget 3c: Branch Sales Performance Comparison (Brand-wide Overview only) */}
            {!selectedBranchId && analytics.branchSales && analytics.branchSales.length > 0 && (
              <div id="bento-branch-sales-widget" className="bg-white p-6 rounded-3xl border border-slate-200/70 shadow-sm hover:shadow-md hover:border-slate-300 hover:-translate-y-0.5 transition-all duration-300 col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-2 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-100/50 shadow-sm">
                        <Building2 size={18} />
                      </div>
                      <div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{language === 'my' ? 'ဆိုင်ခွဲအလိုက် ရောင်းအား နှိုင်းယှဉ်ချက်' : 'Outlet Comparison'}</span>
                        <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide mt-0.5">
                          {language === 'my' ? 'ဆိုင်ခွဲများ၏ စုစုပေါင်းအရောင်းစွမ်းဆောင်ရည် နှိုင်းယှဉ်ချက်' : 'Branch Sales Comparison'}
                        </h3>
                      </div>
                    </div>
                    <div className="text-[10px] text-emerald-600 font-black bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg">
                      {language === 'my' ? 'ဆိုင်ခွဲအားလုံး' : 'All Branches'}
                    </div>
                  </div>

                  <div className="w-full h-[260px] mt-2 select-none font-mono">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.branchSales} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis 
                          dataKey="branchName" 
                          stroke="#94a3b8" 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false} 
                          dy={10}
                        />
                        <YAxis 
                          stroke="#94a3b8" 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false} 
                          tickFormatter={formatYAxis}
                          dx={-5}
                        />
                        <Tooltip content={<CustomBranchSalesTooltip />} />
                        <Bar 
                          dataKey="totalSales" 
                          fill="#1e2d2b" 
                          radius={[6, 6, 0, 0]}
                          name="Total Sales"
                        >
                          {analytics.branchSales.map((entry: any, index: number) => {
                            const colors = ['#1e2d2b', '#61907e', '#4f46e5', '#3b82f6'];
                            return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                          })}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                
                <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-4 text-[10px] text-slate-400 font-semibold">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#61907e] block animate-pulse"></span>
                    {language === 'my' ? 'ဆိုင်ခွဲအလိုက် စုစုပေါင်းရောင်းအား (ကျပ်)' : 'Total Sales by Branch (MMK)'}
                  </span>
                  <span className="font-bold text-slate-400">
                    {language === 'my' 
                      ? 'ဆိုင်ခွဲအားလုံး၏ အရောင်းရလဒ်များကို ဘေးချင်းယှဉ်နှိုင်းယှဉ်ပြသခြင်းဖြစ်ပါသည်။' 
                      : 'Side-by-side performance breakdown across all outlets.'}
                  </span>
                </div>
              </div>
            )}

            {/* Widget 4: Top Products Leaderboard */}
            <div id="bento-bestsellers-widget" className="bg-white p-6 rounded-3xl border border-slate-200/70 shadow-sm hover:shadow-md hover:border-slate-300 hover:-translate-y-0.5 transition-all duration-300 col-span-1 md:col-span-2 xl:col-span-2 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
                  <div className="p-2.5 bg-orange-50 text-orange-600 rounded-2xl border border-orange-100/50 shadow-sm">
                    <Flame size={18} />
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{language === 'my' ? 'အရောင်းရဆုံး အမယ်များ' : 'Product Rankings'}</span>
                    <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide mt-0.5">
                      {t('adm.best_sellers')}
                    </h3>
                  </div>
                </div>

                {analytics.topSelling.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-12">No sales completed yet.</p>
                ) : (
                  <div className="space-y-3.5">
                    {analytics.topSelling.map((prod: any, idx: number) => {
                      const rankStyle = 
                        idx === 0 
                          ? 'bg-amber-100 text-amber-800 border border-amber-200 font-black' 
                          : idx === 1 
                            ? 'bg-slate-100 text-slate-700 border border-slate-200 font-bold' 
                            : idx === 2 
                              ? 'bg-amber-50 text-amber-700 border border-amber-100 font-semibold' 
                              : 'bg-slate-50 text-slate-500 border border-slate-100';
                      return (
                        <div id={`bestseller-rank-${idx}`} key={prod.id} className="flex items-center justify-between text-xs hover:bg-slate-50 p-1.5 rounded-xl transition-colors">
                          <div className="flex items-center gap-3">
                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${rankStyle}`}>
                              {idx + 1}
                            </span>
                            <span className="font-bold text-slate-800">
                              {language === 'en' ? prod.nameEn : prod.nameMy}
                            </span>
                          </div>

                          <div className="text-right">
                            <span className="font-black text-slate-900 block font-mono">
                              {prod.sales.toLocaleString()} {t('currency.symbol')}
                            </span>
                            <span className="text-[10px] font-extrabold text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-100/60 mt-0.5 inline-block">
                              {prod.count} {t('adm.sold')}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="text-[10px] text-slate-400 font-medium leading-relaxed border-t border-slate-100 pt-3 mt-4">
                {language === 'my' ? 'အရောင်းသွက်သော စားသောက်ဖွယ်ရာ ထိပ်တန်းစာရင်းများ။' : 'Leaderboard updated dynamically based on KDS checkouts.'}
              </div>
            </div>

            {/* Widget 5: Multi-outlet Branch Directory */}
            <div id="bento-outlets-widget" className="bg-white p-6 rounded-3xl border border-slate-200/70 shadow-sm hover:shadow-md hover:border-slate-300 hover:-translate-y-0.5 transition-all duration-300 col-span-1 xl:col-span-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
                  <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100/50 shadow-sm">
                    <Store size={18} />
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{language === 'my' ? 'ဆိုင်ခွဲများ' : 'Store Profiles'}</span>
                    <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide mt-0.5">
                      {language === 'my' ? 'ဆိုင်ခွဲအချက်အလက်များ' : 'Outlets Directory'}
                    </h3>
                  </div>
                </div>
                
                <div className="space-y-2.5 overflow-y-auto max-h-[220px] pr-1 scrollbar-thin">
                  {branches.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-6">
                      {language === 'my' ? 'ဆိုင်ခွဲစာရင်း မရှိသေးပါ။' : 'No registered outlets found.'}
                    </p>
                  ) : (
                    branches.map((b) => {
                      const isSelected = selectedBranchId === b.id;
                      const isLocked = user.branchId && user.branchId !== b.id;
                      return (
                        <button
                          key={b.id}
                          disabled={!!isLocked}
                          onClick={() => setSelectedBranchId(isSelected ? '' : b.id)}
                          className={`w-full text-left p-3 rounded-2xl border transition-all text-xs flex flex-col gap-1 ${
                            isLocked
                              ? 'opacity-40 cursor-not-allowed bg-slate-50 border-slate-100'
                              : isSelected
                                ? 'bg-slate-900 text-white border-slate-900 shadow-sm hover:bg-slate-800'
                                : 'bg-slate-50/70 text-slate-800 border-slate-200/70 hover:border-slate-400 cursor-pointer hover:bg-slate-100/50'
                          }`}
                          title={isLocked ? 'Access restricted to your branch' : 'Click to filter analytics'}
                        >
                          <span className={`font-black text-[12px] ${isSelected ? 'text-white' : 'text-slate-900'}`}>{b.name}</span>
                          <span className={`text-[10px] font-medium block ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                            {b.tablesCount || 0} {language === 'my' ? 'စားပွဲ' : 'Tables'} • {b.address}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
              <div className="text-[10px] text-slate-400 font-medium leading-relaxed border-t border-slate-100 pt-3 mt-4">
                {language === 'my' ? 'စာရင်းဇယားများကို စစ်ထုတ်ရန် ဆိုင်ခွဲကို နှိပ်ပါ။' : 'Click any outlet card to filter daily analytics.'}
              </div>
            </div>

          {/* Widget 6: Live Product Menu Availability Controller / Complete Menu Management */}
          <div id="bento-menu-controller-widget" className="bg-white p-6 rounded-3xl border border-slate-200/70 shadow-sm hover:shadow-md hover:border-slate-300 hover:-translate-y-0.5 transition-all duration-300 col-span-1 md:col-span-2 xl:col-span-3 flex flex-col justify-between">
            <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2.5 bg-rose-50 text-rose-600 rounded-2xl border border-rose-100/50 shadow-sm">
                  <ListCollapse size={18} />
                </div>
                <div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{language === 'my' ? 'မီနူးစီမံခန့်ခွဲမှု' : 'Catalog Index'}</span>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide mt-0.5">
                    {language === 'my' ? 'အစားအသောက် မီနူး စီမံခန့်ခွဲမှု' : 'Master Menu Management'}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  {t('adm.bilingual')}
                </span>
                {(user.role === UserRole.SUPER_ADMIN || user.role === UserRole.BRAND_ADMIN) && (
                  <div className="flex items-center gap-1.5">
                    <button
                      id="btn-manage-categories"
                      onClick={() => {
                        setShowCategoryManager(prev => !prev);
                        setProductFormOpen(false);
                      }}
                      className="bg-red-50 hover:bg-red-100 text-red-600 text-[10px] font-black px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer transition-all border border-red-200 shadow-sm"
                    >
                      <ListCollapse size={12} />
                      {language === 'my' ? 'အမျိုးအစားများ' : 'Categories'}
                    </button>
                    <button
                      id="btn-add-product"
                      onClick={() => {
                        startProductCreate();
                        setShowCategoryManager(false);
                      }}
                      className="bg-slate-900 hover:bg-slate-850 text-white text-[10px] font-black px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer transition-all shadow-sm"
                    >
                      <PlusCircle size={12} />
                      {language === 'my' ? 'မီနူးအသစ်ထည့်ရန်' : 'Add Item'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Category Manager collapsible section */}
            {showCategoryManager && (
              <div className="mb-4 bg-red-50/30 p-4 rounded-xl border border-red-100 text-xs space-y-3 shadow-inner">
                <div className="flex justify-between items-center border-b border-red-100 pb-1.5 mb-2">
                  <h4 className="font-extrabold text-slate-900 flex items-center gap-1">
                    <ListCollapse size={14} className="text-red-600" />
                    {language === 'my' ? 'မီနူးအမျိုးအစားများ စီမံရန်' : 'Manage Menu Categories'}
                  </h4>
                  <button 
                    type="button" 
                    onClick={() => {
                      setShowCategoryManager(false);
                      setCategoryFormOpen(false);
                      setEditingCategory(null);
                    }} 
                    className="p-1 hover:bg-red-100 rounded text-red-600 font-bold"
                  >
                    <X size={14} />
                  </button>
                </div>

                {categoryError && (
                  <p className="text-[10px] text-red-600 bg-red-50 p-2 rounded font-bold border border-red-100">{categoryError}</p>
                )}

                {/* Categories List */}
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {categories.length === 0 ? (
                    <div className="text-center py-4 text-gray-400">
                      No categories found. Add one below.
                    </div>
                  ) : (
                    categories.map(cat => {
                      const catTenant = tenants.find(t => t.id === cat.tenantId);
                      return (
                        <div key={cat.id} className="flex justify-between items-center bg-white p-2.5 rounded-lg border border-gray-100 shadow-sm">
                          <div>
                            <span className="font-black text-slate-800">{cat.nameEn}</span>
                            <span className="text-[10px] text-slate-400 font-bold ml-2">({cat.nameMy})</span>
                            {user.role === UserRole.SUPER_ADMIN && catTenant && (
                              <span className="text-[9px] font-bold text-red-600 bg-red-50 border border-red-100 px-1.5 py-0.5 rounded ml-2">
                                {catTenant.name}
                              </span>
                            )}
                          </div>
                          {(user.role === UserRole.SUPER_ADMIN || user.role === UserRole.BRAND_ADMIN) && (
                            <div className="flex items-center gap-2 border-l border-gray-100 pl-2">
                              <button
                                type="button"
                                onClick={() => startCategoryEdit(cat)}
                                className="p-1 hover:bg-slate-100 text-blue-600 hover:text-blue-700 rounded transition-colors cursor-pointer"
                              >
                                <Edit3 size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCategory(cat.id, language === 'en' ? cat.nameEn : cat.nameMy)}
                                className="p-1 hover:bg-red-50 text-red-600 hover:text-red-700 rounded transition-colors cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Quick Add/Edit Form */}
                <form onSubmit={handleSaveCategory} className="border-t border-red-100 pt-3 space-y-2">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[9px] uppercase font-black text-slate-500 mb-1">Category Name (EN) *</label>
                      <input
                        type="text"
                        required
                        value={categoryNameEn}
                        onChange={(e) => setCategoryNameEn(e.target.value)}
                        placeholder="e.g. Side Dishes"
                        className="w-full bg-white border border-gray-200 rounded-lg p-2 focus:outline-none focus:border-slate-900 font-bold text-gray-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] uppercase font-black text-slate-500 mb-1">Category Name (MY) *</label>
                      <input
                        type="text"
                        required
                        value={categoryNameMy}
                        onChange={(e) => setCategoryNameMy(e.target.value)}
                        placeholder="ဥပမာ - အပိုဟင်းလျာများ"
                        className="w-full bg-white border border-gray-200 rounded-lg p-2 focus:outline-none focus:border-slate-900 font-bold text-gray-800"
                      />
                    </div>
                  </div>

                  {user.role === UserRole.SUPER_ADMIN && (
                    <div>
                      <label className="block text-[9px] uppercase font-black text-slate-500 mb-1">Target Brand / Tenant *</label>
                      <select
                        value={categoryTenantId}
                        onChange={(e) => setCategoryTenantId(e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-lg p-2 focus:outline-none focus:border-slate-900 font-bold cursor-pointer text-gray-800"
                      >
                        {tenants.map(t => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex justify-end gap-1.5 pt-1.5">
                    {editingCategory && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategory(null);
                          setCategoryNameEn('');
                          setCategoryNameMy('');
                        }}
                        className="px-2.5 py-1 bg-gray-200 hover:bg-gray-300 rounded font-bold text-gray-700 cursor-pointer text-[10px]"
                      >
                        Cancel Edit
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={categorySaving}
                      className="px-3 py-1 bg-slate-950 hover:bg-slate-900 text-white rounded font-bold cursor-pointer text-[10px]"
                    >
                      {categorySaving ? 'Saving...' : (editingCategory ? 'Update Category' : 'Add Category')}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Product form collapsible component */}
            {productFormOpen && (
              <form onSubmit={handleSaveProduct} className="mb-4 bg-slate-50 p-4 rounded-xl border border-gray-200 text-xs space-y-3 shadow-inner">
                <div className="flex justify-between items-center border-b border-gray-200 pb-1.5 mb-2">
                  <h4 className="font-extrabold text-slate-900 flex items-center gap-1">
                    <PlusCircle size={14} className="text-slate-900" />
                    {editingProduct 
                      ? (language === 'my' ? `ပြင်ဆင်ရန် - ${editingProduct.nameMy}` : `Edit Menu: ${editingProduct.nameEn}`) 
                      : (language === 'my' ? 'ဟင်းပွဲမီနူးအသစ် ဖန်တီးရန်' : 'Create New Menu Product')
                    }
                  </h4>
                  <button 
                    type="button" 
                    onClick={() => setProductFormOpen(false)} 
                    className="p-1 hover:bg-gray-200 rounded text-gray-500"
                  >
                    <X size={14} />
                  </button>
                </div>

                {errorText && (
                  <p className="text-[10px] text-red-600 bg-red-50 p-2 rounded font-bold border border-red-100">{errorText}</p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Product Name (EN) *</label>
                    <input
                      type="text"
                      required
                      value={productNameEn}
                      onChange={(e) => setProductNameEn(e.target.value)}
                      placeholder="e.g. Traditional Mohinga"
                      className="w-full bg-white border border-gray-200 rounded-lg p-2 focus:outline-none focus:border-slate-900 font-bold text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Product Name (MY) *</label>
                    <input
                      type="text"
                      required
                      value={productNameMy}
                      onChange={(e) => setProductNameMy(e.target.value)}
                      placeholder="ဥပမာ - ရိုးရာမုန့်ဟင်းခါး"
                      className="w-full bg-white border border-gray-200 rounded-lg p-2 focus:outline-none focus:border-slate-900 font-bold text-gray-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Description (EN)</label>
                    <textarea
                      value={productDescEn}
                      onChange={(e) => setProductDescEn(e.target.value)}
                      placeholder="Describe the dish in English..."
                      className="w-full bg-white border border-gray-200 rounded-lg p-2 focus:outline-none focus:border-slate-900 text-gray-700"
                      rows={2}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Description (MY)</label>
                    <textarea
                      value={productDescMy}
                      onChange={(e) => setProductDescMy(e.target.value)}
                      placeholder="ဖော်ပြချက် (မြန်မာဘာသာ)..."
                      className="w-full bg-white border border-gray-200 rounded-lg p-2 focus:outline-none focus:border-slate-900 text-gray-700"
                      rows={2}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Category</label>
                    <select
                      value={productCategory}
                      onChange={(e) => setProductCategory(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-lg p-2 focus:outline-none focus:border-slate-900 font-bold cursor-pointer text-gray-700"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.nameEn}>
                          {language === 'my' ? c.nameMy : c.nameEn}
                        </option>
                      ))}
                      {categories.length === 0 && (
                        <>
                          <option value="Main Course">Main Course</option>
                          <option value="Beverages">Beverages</option>
                          <option value="Dim Sum">Dim Sum</option>
                          <option value="Desserts">Desserts</option>
                          <option value="Snacks">Snacks</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Base Price (MMK) *</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={productBasePrice || ''}
                      onChange={(e) => setProductBasePrice(Math.max(0, parseInt(e.target.value) || 0))}
                      placeholder="Base price in MMK"
                      className="w-full bg-white border border-gray-200 rounded-lg p-2 focus:outline-none focus:border-slate-900 font-bold font-mono text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Image URL</label>
                    <input
                      type="text"
                      value={productImage}
                      onChange={(e) => setProductImage(e.target.value)}
                      placeholder="Optional image url link"
                      className="w-full bg-white border border-gray-200 rounded-lg p-2 focus:outline-none focus:border-slate-900 text-gray-700"
                    />
                  </div>
                </div>

                {user.role === UserRole.SUPER_ADMIN && (
                  <div>
                    <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Target Brand / Tenant *</label>
                    <select
                      value={productTenantId}
                      onChange={(e) => setProductTenantId(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-lg p-2 focus:outline-none focus:border-slate-900 font-bold cursor-pointer text-gray-800"
                    >
                      {tenants.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => { setProductFormOpen(false); setEditingProduct(null); }}
                    className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 rounded-lg font-bold text-gray-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={productSaving}
                    className="px-3 py-1.5 bg-slate-950 hover:bg-slate-900 text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {productSaving ? 'Saving...' : (editingProduct ? 'Update Product' : 'Create Product')}
                  </button>
                </div>
              </form>
            )}

            <div className="flex-1 overflow-y-auto max-h-[300px] pr-1 divide-y divide-gray-100">
              {products.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  {language === 'my' ? 'မီနူးစာရင်း မရှိသေးပါ။' : 'No menu items found.'}
                </div>
              ) : (
                products.map((item) => {
                  const itemTenant = tenants.find(t => t.id === item.tenantId);
                  return (
                    <div id={`dash-menu-row-${item.id}`} key={item.id} className="py-3 flex items-center justify-between text-xs gap-4 hover:bg-gray-50 px-1 rounded-lg transition-colors">
                      <div className="flex items-center gap-3">
                        <img 
                          src={item.image || 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=400&auto=format&fit=crop&q=60'} 
                          alt={item.nameEn}
                          className="w-10 h-10 rounded-lg object-cover border border-gray-200"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-bold text-gray-900">
                              {language === 'en' ? item.nameEn : item.nameMy}
                            </h4>
                            <span className="text-[9px] font-black text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-full">
                              {item.category}
                            </span>
                            {user.role === UserRole.SUPER_ADMIN && itemTenant && (
                              <span className="text-[9px] font-bold text-red-600 bg-red-50 border border-red-100 px-1.5 py-0.5 rounded flex items-center gap-1">
                                <Building2 size={10} />
                                {itemTenant.name}
                              </span>
                            )}
                          </div>
                          <span className="text-[9px] text-gray-400 block mt-0.5">
                            Base Price: {item.basePrice.toLocaleString()} {t('currency.symbol')}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <span className={`text-[10px] font-bold ${item.isSoldOut ? 'text-red-600' : 'text-green-600'}`}>
                            {item.isSoldOut ? t('cust.sold_out') : 'Available'}
                          </span>
                          <button
                            id={`btn-dash-toggle-${item.id}`}
                            onClick={() => handleToggleSoldOut(item.id, item.isSoldOut)}
                            className="text-gray-500 hover:text-red-600 transition-colors cursor-pointer"
                            title="Toggle Availability at Selected Branch"
                          >
                            {item.isSoldOut ? (
                              <ToggleLeft size={20} className="text-gray-300" />
                            ) : (
                              <ToggleRight size={20} className="text-red-600" />
                            )}
                          </button>
                        </div>

                        {(user.role === UserRole.SUPER_ADMIN || user.role === UserRole.BRAND_ADMIN) && (
                          <div className="flex items-center gap-1.5 border-l border-gray-200 pl-3">
                            <button
                              onClick={() => startProductEdit(item)}
                              className="p-1 hover:bg-slate-100 text-blue-600 hover:text-blue-700 rounded transition-colors cursor-pointer"
                              title="Edit Product Details"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(item.id, language === 'en' ? item.nameEn : item.nameMy)}
                              className="p-1 hover:bg-red-50 text-red-600 hover:text-red-700 rounded transition-colors cursor-pointer"
                              title="Delete Product"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        {/* Widget 7: Historical Completed Orders Table with Date Range filter */}
        <div id="bento-order-history-widget" className="bg-white p-6 rounded-3xl border border-slate-200/70 shadow-sm hover:shadow-md hover:border-slate-300 hover:-translate-y-0.5 transition-all duration-300 col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-4 flex flex-col justify-between">
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-100 pb-4 mb-5 gap-4">
            <div className="flex items-center gap-2">
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100/50 shadow-sm">
                <Calendar size={18} />
              </div>
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{language === 'my' ? 'ငွေလွှဲပြောင်းမှုမှတ်တမ်း' : 'Audit Logs'}</span>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide mt-0.5">
                  {language === 'my' ? 'ပြီးစီးခဲ့သော အော်ဒါမှတ်တမ်းများ' : 'Completed Order History'}
                </h3>
              </div>
            </div>

            {/* Date Range Filter Controls */}
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-gray-400 font-bold">{language === 'my' ? 'မှ' : 'From'}:</span>
                <input
                  type="date"
                  id="filter-start-date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-slate-900 font-bold text-gray-700 cursor-pointer"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-400 font-bold">{language === 'my' ? 'ထိ' : 'To'}:</span>
                <input
                  type="date"
                  id="filter-end-date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-slate-900 font-bold text-gray-700 cursor-pointer"
                />
              </div>
              {(startDate || endDate) && (
                <button
                  id="btn-clear-date-filter"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="text-[10px] font-black uppercase text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1.5 rounded-lg border border-red-200 transition-colors cursor-pointer"
                >
                  {language === 'my' ? 'အားလုံးပြန်စမည်' : 'Clear Filters'}
                </button>
              )}
              <button
                id="btn-export-order-history-pdf"
                onClick={exportToPDF}
                disabled={filteredCompletedOrders.length === 0}
                className={`text-[10px] font-black uppercase px-2.5 py-1.5 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
                  filteredCompletedOrders.length === 0
                    ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border-indigo-200 shadow-sm hover:border-indigo-300'
                }`}
                title={filteredCompletedOrders.length === 0 ? 'No completed orders to export' : 'Export completed orders report as PDF'}
              >
                <Download size={12} />
                {language === 'my' ? 'PDF ထုတ်ယူမည်' : 'Export as PDF'}
              </button>
              <button
                id="btn-export-order-history-csv"
                onClick={handleExportCSV}
                disabled={filteredCompletedOrders.length === 0}
                className={`text-[10px] font-black uppercase px-2.5 py-1.5 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
                  filteredCompletedOrders.length === 0
                    ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border-emerald-200 shadow-sm hover:border-emerald-300'
                }`}
                title={filteredCompletedOrders.length === 0 ? 'No data to export' : 'Export completed orders report as CSV'}
              >
                <Download size={12} />
                {language === 'my' ? 'CSV ထုတ်ယူမည်' : 'Download CSV'}
              </button>
            </div>
          </div>

          {/* Quick Stat Counter */}
          <div className="flex items-center justify-between mb-4 text-[10px] text-gray-500 font-bold bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
              {language === 'my' 
                ? `ပြီးစီးအော်ဒါပေါင်း ${filteredCompletedOrders.length} ခု တွေ့ရှိပါသည်` 
                : `Found ${filteredCompletedOrders.length} completed transactions in this range`}
            </span>
            <span>
              {language === 'my' ? 'စုစုပေါင်းဝင်ငွေ:' : 'Total Range Revenue:'}{' '}
              <span className="text-emerald-600 font-black font-mono">
                {filteredCompletedOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0).toLocaleString()} {t('currency.symbol')}
              </span>
            </span>
          </div>

          {/* Table wrapper */}
          <div className="overflow-x-auto rounded-xl border border-gray-100">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-gray-100 text-[10px] text-gray-400 font-black uppercase tracking-wider">
                  <th className="py-3 px-4">{language === 'my' ? 'အော်ဒါနံပါတ်' : 'Order ID'}</th>
                  <th className="py-3 px-4">{language === 'my' ? 'နေ့ရက်/အချိန်' : 'Timestamp'}</th>
                  <th className="py-3 px-4">{language === 'my' ? 'ဆိုင်ခွဲ' : 'Outlet'}</th>
                  <th className="py-3 px-4 text-center">{language === 'my' ? 'စားပွဲနံပါတ်' : 'Table'}</th>
                  <th className="py-3 px-4">{language === 'my' ? 'မှာယူခဲ့သည့်အမယ်များ' : 'Ordered Items'}</th>
                  <th className="py-3 px-4 text-right">{language === 'my' ? 'သင့်ငွေ' : 'Total Price'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredCompletedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-400">
                      <Calendar size={28} className="mx-auto text-gray-300 mb-2 animate-pulse" />
                      <span className="font-medium text-xs block">
                        {language === 'my' 
                          ? 'ဤရက်စွဲအပိုင်းအခြားအတွင်း ပြီးစီးခဲ့သော အော်ဒါမှတ်တမ်းများ မရှိသေးပါ။' 
                          : 'No completed orders found in this date range.'}
                      </span>
                      <span className="text-[10px] text-gray-400 mt-0.5 block">
                        {language === 'my' 
                          ? 'အခြားရက်စွဲများကို ရွေးချယ်ပြီး ထပ်မံကြိုးစားကြည့်ပါ။' 
                          : 'Try adjusting your start or end date filters.'}
                      </span>
                    </td>
                  </tr>
                ) : (
                  filteredCompletedOrders.map((order) => {
                    const orderBranch = branches.find(b => b.id === order.branchId);
                    const formattedTime = order.createdAt 
                      ? new Date(order.createdAt).toLocaleString(language === 'my' ? 'my-MM' : 'en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Unknown';

                    return (
                      <tr key={order.id} className="hover:bg-slate-50/50 transition-colors">
                        {/* Order ID */}
                        <td className="py-3.5 px-4 font-mono font-bold text-gray-700">
                          <span className="bg-gray-100 hover:bg-gray-200 transition-colors text-gray-700 px-2 py-1 rounded-md text-[10px] border border-gray-200/50 cursor-help" title={order.id}>
                            #{order.id.slice(0, 8)}...
                          </span>
                        </td>

                        {/* Timestamp */}
                        <td className="py-3.5 px-4 text-gray-600 font-medium whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Clock size={12} className="text-gray-400" />
                            <span>{formattedTime}</span>
                          </div>
                        </td>

                        {/* Branch / Outlet */}
                        <td className="py-3.5 px-4 text-gray-700">
                          <div className="flex flex-col">
                            <span className="font-extrabold text-[11px] text-slate-900">{orderBranch ? orderBranch.name : 'Unknown Branch'}</span>
                            <span className="text-[9px] text-gray-400 font-mono">{order.branchId}</span>
                          </div>
                        </td>

                        {/* Table number */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="bg-red-50 text-red-600 font-black border border-red-100 px-2.5 py-0.5 rounded-lg text-[10px]">
                            {order.tableNumber || 'Unknown'}
                          </span>
                        </td>

                        {/* Items and quantity list */}
                        <td className="py-3.5 px-4 max-w-xs md:max-w-md lg:max-w-lg">
                          <div className="flex flex-wrap gap-1.5">
                            {order.items && order.items.length > 0 ? (
                              order.items.map((item, idx) => {
                                const name = language === 'my' ? (item.nameMy || item.nameEn) : item.nameEn;
                                return (
                                  <span id={`history-item-badge-${order.id}-${idx}`} key={idx} className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded-full text-[10px] border border-slate-200 font-medium whitespace-nowrap">
                                    {name} <span className="text-red-600 font-black font-mono ml-0.5">x{item.quantity}</span>
                                  </span>
                                );
                              })
                            ) : (
                              <span className="text-gray-400 italic">No item details</span>
                            )}
                          </div>
                        </td>

                        {/* Total Price */}
                        <td className="py-3.5 px-4 text-right font-black font-mono text-slate-900 text-sm whitespace-nowrap">
                          {order.totalPrice.toLocaleString()} {t('currency.symbol')}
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

      </main>
      )}

    </div>
  );
}
