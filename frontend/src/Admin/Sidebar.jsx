import React, { useEffect, useState, useCallback, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Briefcase, Building2, GraduationCap,
  Calendar, BookOpen, Newspaper, HelpCircle, LogOut, X, RefreshCw
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';

const SERVER_URL = API_BASE_URL.replace(/\/+$/, '').replace(/\/api$/, '');
const SERVER_HOST = SERVER_URL.replace(/^https?:\/\//, '');

const menus = [
  { to: '/admin/dashboard',      label: 'Dashboard (Overview)',       icon: LayoutDashboard },
  { to: '/admin/lowongan',       label: 'Kelola Lowongan Kerja',      icon: Briefcase },
  { to: '/admin/pemetaan',       label: 'Informasi Lowongan Magang',  icon: Building2 },
  { to: '/admin/tracer-study',   label: 'Data Lulusan',               icon: GraduationCap },
  { to: '/admin/tips-artikel',   label: 'Tips & Artikel',             icon: BookOpen },
  { to: '/admin/berita-terbaru', label: 'Berita Terbaru',             icon: Newspaper },
  { to: '/admin/agenda',         label: 'Kelola Agenda Karier',       icon: Calendar },
  { to: '/admin/faq',            label: 'Frequently Asked Questions', icon: HelpCircle },
];

const Sidebar = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [serverStatus, setServerStatus] = useState('checking'); // 'checking' | 'online' | 'offline'
  const [isChecking, setIsChecking] = useState(false);
  const [lastChecked, setLastChecked] = useState('');

  const mountedRef = useRef(true);
  const abortRef = useRef(null);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('isAdminLoggedIn');
    localStorage.removeItem('adminUser');
    window.dispatchEvent(new Event('cdc-auth-changed'));
    navigate('/admin/login', { replace: true });
  };

  const checkServer = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    if (mountedRef.current) setIsChecking(true);

    try {
      const res = await fetch(`${SERVER_URL}/`, {
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!mountedRef.current || abortRef.current !== controller) return;

      setServerStatus(res.ok ? 'online' : 'offline');
      setLastChecked(
        new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    } catch {
      if (!mountedRef.current || abortRef.current !== controller) return;

      setServerStatus('offline');
      setLastChecked(
        new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    } finally {
      clearTimeout(timeoutId);
      if (mountedRef.current && abortRef.current === controller) {
        setIsChecking(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    checkServer();

    const interval = setInterval(checkServer, 30000);
    return () => {
      mountedRef.current = false;
      clearInterval(interval);
      abortRef.current?.abort();
    };
  }, [checkServer]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all ${
      isActive
        ? 'bg-[#1b439c] text-white font-semibold shadow-sm'
        : 'text-slate-600 font-medium hover:bg-slate-50 hover:text-[#1b439c]'
    }`;

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-300
          min-[1025px]:hidden
          ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      />

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-64 shrink-0
          bg-white border-r border-slate-200
          flex flex-col justify-between p-4
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}

          min-[1025px]:translate-x-0
          min-[1025px]:sticky min-[1025px]:top-16 min-[1025px]:inset-y-auto
          min-[1025px]:h-[calc(100vh-4rem)] min-[1025px]:self-start
          min-[1025px]:z-30
        `}
      >
        <div className="flex-1 overflow-y-auto pr-1 space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 min-[1025px]:hidden">
            <span className="font-extrabold text-xs text-slate-900">MENU NAVIGASI</span>
            <button
              onClick={onClose}
              aria-label="Tutup menu"
              className="p-1 text-slate-500 hover:text-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 px-3">
              MENU UTAMA
            </p>
            <nav className="space-y-1">
              {menus.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} onClick={onClose} className={linkClass}>
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        {/* Bagian Bawah Sidebar (Diperbarui) */}
        <div className="space-y-2.5 pt-3 mt-3 border-t border-slate-100 bg-white">
          <div
            className={`p-3 rounded-xl border transition-colors ${
              serverStatus === 'offline'
                ? 'bg-red-50/60 border-red-200/80'
                : 'bg-slate-50 border-slate-200/70'
            }`}
            title={
              serverStatus === 'online'
                ? `Terhubung ke ${SERVER_URL} (database cdc_polibatam)`
                : serverStatus === 'offline'
                ? `Tidak dapat terhubung ke ${SERVER_URL}`
                : `Memeriksa koneksi ke ${SERVER_URL}`
            }
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    serverStatus === 'online'
                      ? 'bg-emerald-500 animate-pulse'
                      : serverStatus === 'offline'
                      ? 'bg-red-500'
                      : 'bg-amber-400 animate-pulse'
                  }`}
                />
                <p
                  className={`text-[11px] font-bold truncate ${
                    serverStatus === 'offline' ? 'text-red-700' : 'text-slate-800'
                  }`}
                >
                  {serverStatus === 'online'
                    ? 'Server CDC Online'
                    : serverStatus === 'offline'
                    ? 'Server CDC Offline'
                    : 'Memeriksa Server...'}
                </p>
              </div>
              <button
                type="button"
                onClick={checkServer}
                disabled={isChecking}
                title="Cek ulang koneksi backend"
                aria-label="Cek ulang koneksi backend"
                className="p-1 text-slate-400 hover:text-[#1b439c] hover:bg-white rounded-md transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 mt-2 pt-1.5 border-t border-slate-200/60">
              <span className="truncate font-medium">
                {serverStatus === 'offline' ? `${SERVER_HOST} • Terputus` : SERVER_HOST}
              </span>
              {lastChecked && (
                <span className="shrink-0 font-mono text-[9px] text-slate-400">
                  {lastChecked} WIB
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Keluar Sistem</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;