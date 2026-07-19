import React, { useEffect, useState } from 'react';
import { Printer, Loader2, ArrowLeft, QrCode } from 'lucide-react';
import { ScanMeLogo } from './ScanMeLogo.tsx';

interface TableQrItem {
  id: string;
  number: string;
  seats?: number;
  token: string;
}

interface PrintAllTablesProps {
  branchId: string;
  token: string;
  onClose: () => void;
}

export default function PrintAllTables({ branchId, token, onClose }: PrintAllTablesProps) {
  const [tables, setTables] = useState<TableQrItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAllQrs = async () => {
      try {
        const res = await fetch('/api/admin/tables/generate-all-qrs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ branchId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to generate all table QR codes');
        setTables(data.tables || []);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (branchId && token) {
      fetchAllQrs();
    }
  }, [branchId, token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-700">
        <Loader2 className="w-10 h-10 text-red-600 animate-spin mb-4" />
        <p className="text-sm font-bold tracking-tight">Generating cryptographically signed table tokens...</p>
        <p className="text-xs text-slate-400 mt-1">Please wait while the session certificates are secured.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-700 max-w-md mx-auto text-center">
        <div className="bg-red-50 text-red-700 p-4 rounded-3xl border border-red-100 shadow-sm mb-6">
          <p className="text-sm font-extrabold mb-1">Authorization or Generation Failed</p>
          <p className="text-xs">{error}</p>
        </div>
        <button
          onClick={onClose}
          className="bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 px-6 rounded-2xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow"
        >
          <ArrowLeft size={14} />
          Go Back
        </button>
      </div>
    );
  }

  if (tables.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-700 max-w-md mx-auto text-center">
        <div className="bg-amber-50 text-amber-700 p-4 rounded-3xl border border-amber-100 shadow-sm mb-6">
          <p className="text-sm font-extrabold mb-1">No Tables Found</p>
          <p className="text-xs">This branch outlet currently has no dining tables registered.</p>
        </div>
        <button
          onClick={onClose}
          className="bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 px-6 rounded-2xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow"
        >
          <ArrowLeft size={14} />
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans p-6 print:p-0 print:bg-white">
      {/* Non-printed Toolbar */}
      <div className="max-w-4xl mx-auto mb-8 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-4 print:hidden">
        <div>
          <h2 className="font-extrabold text-lg text-slate-900 tracking-tight">Print All Dining Tables</h2>
          <p className="text-xs text-slate-400 mt-0.5 font-medium">
            Generating {tables.length} high-resolution vector QR code order placards for the current branch outlet.
          </p>
        </div>
        <div className="flex gap-2.5 w-full sm:w-auto">
          <button
            onClick={onClose}
            className="flex-1 sm:flex-none bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-3 px-5 rounded-2xl text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            <ArrowLeft size={14} />
            Close
          </button>
          <button
            onClick={() => window.print()}
            className="flex-1 sm:flex-none bg-red-600 hover:bg-red-700 text-white font-black py-3 px-6 rounded-2xl text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-red-500/10"
          >
            <Printer size={15} />
            Print All QRs ({tables.length})
          </button>
        </div>
      </div>

      {/* Grid of Tables formatted for both display and printing */}
      <div className="max-w-xl mx-auto space-y-8 print:space-y-0">
        {tables.map((tbl, idx) => {
          const fullUrl = `${window.location.protocol}//${window.location.host}/table-order?token=${tbl.token}`;
          return (
            <div
              key={tbl.id}
              className={`bg-white border border-slate-200 print:border-none rounded-3xl p-8 text-center shadow-md print:shadow-none flex flex-col items-center justify-center min-h-[500px] print:min-h-screen print:h-screen print:w-screen print:p-12 ${
                idx < tables.length - 1 ? 'break-after-page' : ''
              }`}
              style={{ pageBreakAfter: idx < tables.length - 1 ? 'always' : 'auto' }}
            >
              {/* Card Header Label */}
              <div className="mb-8 print:mb-12 flex flex-col items-center">
                <ScanMeLogo size={56} iconColor="#1e2d2b" />
                <span className="text-xs font-black tracking-widest text-[#1e2d2b] uppercase mt-2">scanme</span>
              </div>

              {/* Table Big Number */}
              <h1 className="text-6xl font-black tracking-tight text-slate-900 mb-2 print:text-7xl">
                Table {tbl.number}
              </h1>
              {tbl.seats && (
                <p className="text-sm font-semibold text-slate-400 mb-8 print:text-base print:mb-12">
                  Capacity: {tbl.seats} Seats
                </p>
              )}

              {/* Crisp Vector QR Code Container */}
              <div className="border-4 border-slate-900 rounded-3xl p-5 bg-white mb-8 shadow-inner print:border-8 print:p-8 print:mb-12">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(fullUrl)}`}
                  alt={`Table ${tbl.number} QR Code`}
                  className="w-64 h-64 print:w-96 print:h-96 object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Instructions */}
              <p className="text-lg font-extrabold text-slate-900 mb-1.5 print:text-2xl">
                Scan to Order & Pay at Table
              </p>
              <p className="text-xs text-slate-400 font-semibold max-w-xs leading-relaxed print:text-sm print:max-w-sm">
                Scan this QR code with your mobile camera to explore our premium dual-language menu, customize items, and checkout securely.
              </p>

              {/* Footer text hidden on screen but beautiful on print */}
              <div className="mt-12 text-center hidden print:block text-xs text-slate-300 font-semibold tracking-widest uppercase">
                Dual-Language Self-Ordering Powered by KdsApp
              </div>
            </div>
          );
        })}
      </div>

      {/* Clean Global Print Style Injector */}
      <style>{`
        @media print {
          body {
            background-color: white !important;
            color: black !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .break-after-page {
            page-break-after: always !important;
            break-after: page !important;
          }
        }
      `}</style>
    </div>
  );
}
