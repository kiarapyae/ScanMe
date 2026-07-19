import { useState, useEffect } from 'react';
import { I18nProvider, useTranslation } from './lib/i18n.tsx';
import { StaffUser, UserRole } from './types.ts';
import CustomerApp from './components/CustomerApp.tsx';
import StaffLogin from './components/StaffLogin.tsx';
import KdsApp from './components/KdsApp.tsx';
import DashboardApp from './components/DashboardApp.tsx';
import PrintAllTables from './components/PrintAllTables.tsx';
import { ChefHat, BarChart3, Coffee, Lock, Printer, QrCode } from 'lucide-react';
import { ScanMeLogo, ScanMeBrand } from './components/ScanMeLogo.tsx';

function RootRouter() {
  const { t } = useTranslation();
  
  // URL token parsing for Customer QR Seating
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [printQrData, setPrintQrData] = useState<{ number: string; token: string; seats?: string } | null>(null);
  const [printAllQrsBranchId, setPrintAllQrsBranchId] = useState<string | null>(null);

  // Authenticated Staff States
  const [staffToken, setStaffToken] = useState<string | null>(() => localStorage.getItem('staff_token'));
  const [staffUser, setStaffUser] = useState<StaffUser | null>(() => {
    const saved = localStorage.getItem('staff_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Navigation state for managers/admins who can switch between Dashboards and KDS/POS
  const [managerView, setManagerView] = useState<'dashboard' | 'operations'>('dashboard');

  useEffect(() => {
    // Check if customer scanned table QR code (which contains ?token=...)
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const isPrintQr = params.get('print_qr');
    const number = params.get('number');
    const isPrintAll = params.get('print_all_qrs');
    const bId = params.get('branchId');
    
    if (isPrintAll && bId) {
      setPrintAllQrsBranchId(bId);
    } else if (isPrintQr && number && token) {
      setPrintQrData({
        number,
        token,
        seats: params.get('seats') || undefined
      });
    } else if (token) {
      setCustomerToken(token);
    }
  }, []);

  const handleStaffLoginSuccess = (token: string, user: StaffUser) => {
    setStaffToken(token);
    setStaffUser(user);
    localStorage.setItem('staff_token', token);
    localStorage.setItem('staff_user', JSON.stringify(user));
  };

  const handleStaffLogout = () => {
    setStaffToken(null);
    setStaffUser(null);
    localStorage.removeItem('staff_token');
    localStorage.removeItem('staff_user');
  };

  // 0. Dedicated Printable QR views (escapes iframe sandbox print blocking)
  if (printAllQrsBranchId) {
    return (
      <PrintAllTables
        branchId={printAllQrsBranchId}
        token={staffToken || ''}
        onClose={() => {
          setPrintAllQrsBranchId(null);
          // If in a popup, window.close works, otherwise route back
          try {
            window.close();
          } catch (e) {}
        }}
      />
    );
  }

  if (printQrData) {
    const fullUrl = `${window.location.protocol}//${window.location.host}/table-order?token=${printQrData.token}`;
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 text-slate-900 font-sans">
        <div className="max-w-md w-full border-4 border-slate-900 rounded-3xl p-8 text-center bg-white shadow-2xl flex flex-col items-center animate-fade-in">
          <div className="mb-6 flex flex-col items-center">
            <ScanMeLogo size={56} iconColor="#1e2d2b" />
            <span className="text-xs font-black tracking-widest text-[#1e2d2b] uppercase mt-2">scanme</span>
          </div>
          
          <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 mb-2">
            Table {printQrData.number}
          </h1>
          {printQrData.seats && (
            <p className="text-sm font-semibold text-slate-500 mb-6">
              Capacity: {printQrData.seats} Seats
            </p>
          )}

          <div className="border-2 border-slate-900 rounded-2xl p-4 bg-white mb-6">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(fullUrl)}`}
              alt={`Table ${printQrData.number} QR Code`}
              className="w-64 h-64 object-contain"
              referrerPolicy="no-referrer"
            />
          </div>

          <p className="text-base font-bold text-slate-800 mb-1">
            Scan to Order & Pay at Table
          </p>
          <p className="text-xs text-slate-400 font-medium max-w-xs leading-relaxed">
            Scan the QR code with your mobile camera to view our dual-language menu, place orders, and pay instantly.
          </p>

          <div className="mt-8 pt-6 border-t border-slate-100 w-full flex flex-col gap-2 print:hidden">
            <button
              onClick={() => window.print()}
              className="bg-red-600 hover:bg-red-700 text-white font-black py-3 rounded-2xl transition-all cursor-pointer text-sm shadow flex items-center justify-center gap-2"
            >
              <Printer size={16} />
              Print QR Code
            </button>
            <button
              onClick={() => window.close()}
              className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-2 rounded-2xl transition-all cursor-pointer text-xs"
            >
              Close Window
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 1. Customer Seated Order View (Dynamic QR verification handled inside CustomerApp)
  if (customerToken) {
    return <CustomerApp qrToken={customerToken} />;
  }

  // 2. Staff Workspace
  if (staffToken && staffUser) {
    // If Kitchen Staff or Cashier/Waiter, take them straight to High-Density Operations panel
    if (staffUser.role === UserRole.KITCHEN_STAFF || staffUser.role === UserRole.CASHIER_WAITER) {
      return (
        <KdsApp
          token={staffToken}
          user={staffUser}
          onLogout={handleStaffLogout}
        />
      );
    }

    // Managers & Admins can switch between high-level Bento Analytics and operational KDS/POS
    return (
      <div id="manager-portal" className="min-h-screen bg-gray-50 flex flex-col">
        {/* Floating Manager Command Strip */}
        <div id="manager-float-bar" className="bg-slate-800 text-slate-300 text-xs px-6 py-2.5 flex justify-between items-center border-b border-slate-700">
          <div className="flex items-center gap-1">
            <Lock size={12} className="text-red-400" />
            <span>Authorized Manager Portal Mode</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-manager-toggle-dashboard"
              onClick={() => setManagerView('dashboard')}
              className={`px-3 py-1 rounded font-bold transition-all flex items-center gap-1 ${
                managerView === 'dashboard'
                  ? 'bg-slate-900 text-white shadow'
                  : 'hover:text-white'
              }`}
            >
              <BarChart3 size={12} /> Sales Analytics
            </button>
            <button
              id="btn-manager-toggle-ops"
              onClick={() => setManagerView('operations')}
              className={`px-3 py-1 rounded font-bold transition-all flex items-center gap-1 ${
                managerView === 'operations'
                  ? 'bg-slate-900 text-white shadow'
                  : 'hover:text-white'
              }`}
            >
              <ChefHat size={12} /> KDS & POS Terminal
            </button>
          </div>
        </div>

        {managerView === 'dashboard' ? (
          <DashboardApp
            token={staffToken}
            user={staffUser}
            onLogout={handleStaffLogout}
          />
        ) : (
          <KdsApp
            token={staffToken}
            user={staffUser}
            onLogout={handleStaffLogout}
          />
        )}
      </div>
    );
  }

  // 3. Unauthenticated Staff login screen
  return (
    <div id="saas-landing-login" className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      
      {/* Visual background decorations for high polish */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-red-100 rounded-full blur-3xl opacity-60 translate-x-20 -translate-y-20"></div>
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-slate-200 rounded-full blur-3xl opacity-60 -translate-x-20 translate-y-20"></div>

      <div className="relative z-10 flex flex-col items-center max-w-md w-full space-y-6">
        {/* Brand Banner */}
        <div className="text-center">
          <ScanMeBrand size={80} theme="light" showText={true} />
          <p className="text-xs text-gray-400 mt-2.5 uppercase tracking-wider font-semibold">scanme QR Self-Ordering SaaS</p>
        </div>

        {/* Staff Authentication Card */}
        <StaffLogin onLoginSuccess={handleStaffLoginSuccess} />

        {/* Informational Help Footer */}
        <div className="text-center text-[10px] text-gray-400 font-medium">
          Multi-Outlet Brand Management System • Production Grade Relational RBAC
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <RootRouter />
    </I18nProvider>
  );
}
