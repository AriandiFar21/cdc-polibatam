import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  Menu,
  X,
  Briefcase,
  MapPin,
  Calendar,
  FileText,
  GraduationCap,
  HelpCircle,
  RefreshCw,
  LogOut,
  LayoutDashboard,
  ChevronDown,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';

// Normalisasi agar cocok baik API_BASE_URL berakhir '/api' maupun tidak
const SERVER_URL = API_BASE_URL.replace(/\/+$/, '').replace(/\/api$/, '');

// Endpoint disesuaikan persis dengan routing di server.js
const SEARCH_ENDPOINTS = {
  lowongan: `${SERVER_URL}/api/lowongan`,
  magang: `${SERVER_URL}/api/magang`,
  agenda: `${SERVER_URL}/api/agenda`,
  artikel: `${SERVER_URL}/api/artikel`,
  faq: `${SERVER_URL}/api/faq`,
  tracer: 'https://dummyjson.com/c/eac8-132d-493b-995c',
};

const CACHE_TTL_MS = 60 * 1000;

const MODULE_META = {
  lowongan: { label: 'Lowongan Kerja', route: '/admin/lowongan', icon: Briefcase, badge: 'bg-blue-50 text-blue-700' },
  magang: { label: 'Magang', route: '/admin/pemetaan', icon: MapPin, badge: 'bg-emerald-50 text-emerald-700' },
  agenda: { label: 'Agenda', route: '/admin/agenda', icon: Calendar, badge: 'bg-indigo-50 text-indigo-700' },
  artikel: { label: 'Artikel', route: '/admin/tips-artikel', icon: FileText, badge: 'bg-purple-50 text-purple-700' },
  tracer: { label: 'Tracer Study', route: '/admin/tracer-study', icon: GraduationCap, badge: 'bg-amber-50 text-amber-700' },
  faq: { label: 'FAQ', route: '/admin/faq', icon: HelpCircle, badge: 'bg-slate-100 text-slate-700' },
};

const parseJwtPayload = (token) => {
  try {
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
};

const readActiveSession = () => {
  const token = localStorage.getItem('token');
  let savedUser = null;
  try {
    const raw = localStorage.getItem('adminUser');
    if (raw) savedUser = JSON.parse(raw);
  } catch {
    savedUser = null;
  }

  const payload = token ? parseJwtPayload(token) : null;
  let expMs = null;
  let isExpired = false;

  if (payload && typeof payload.exp === 'number') {
    expMs = payload.exp > 1e12 ? payload.exp : payload.exp * 1000;
    isExpired = expMs <= Date.now();
  }

  // server.js selalu menerbitkan JWT valid saat login berhasil
  const isAuthenticated = Boolean(token && payload && !isExpired);
  const username = payload?.username || savedUser?.username || 'Administrator';

  return {
    token,
    isAuthenticated,
    isExpired,
    id: payload?.id ?? savedUser?.id ?? null,
    username,
    displayName: username,
    role: 'Admin CDC',
    expMs,
  };
};

const getCurrentSemesterLabel = () => {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  if (month >= 8) return `Semester Ganjil ${year}/${year + 1}`;
  if (month === 1) return `Semester Ganjil ${year - 1}/${year}`;
  return `Semester Genap ${year - 1}/${year}`;
};

const extractArray = (json) => {
  if (Array.isArray(json)) return json;
  if (Array.isArray(json?.data)) return json.data;
  return [];
};

const normalizeRecords = (key, list) =>
  list.map((item, idx) => {
    const id = item.id_tracer ?? item.id ?? idx + 1;
    if (key === 'magang') {
      const title = item.judul || 'Lowongan Magang';
      const subtitle = [item.mitra, item.lokasi].filter(Boolean).join(' • ');
      return {
        key: `${key}-${id}`,
        id,
        type: key,
        title,
        subtitle: subtitle || item.skema || '-',
        status: item.status || '',
        searchText: [title, item.mitra, item.lokasi, item.skema, item.prodi, item.status, `mag-${String(id).padStart(3, '0')}`]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      };
    }
    if (key === 'lowongan') {
      const title = item.judul || item.posisi || item.nama_posisi || item.title || 'Lowongan Kerja';
      const subtitle = [item.perusahaan || item.nama_perusahaan || item.mitra, item.lokasi]
        .filter(Boolean)
        .join(' • ');
      return {
        key: `${key}-${id}`,
        id,
        type: key,
        title,
        subtitle: subtitle || item.tipe || '-',
        status: item.status || item.status_lowongan || '',
        searchText: [title, subtitle, item.jurusan, item.kategori, item.tipe, item.status, item.status_lowongan]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      };
    }
    if (key === 'agenda') {
      const title = item.judul || 'Agenda Karier';
      const subtitle = [item.tanggal, item.lokasi].filter(Boolean).join(' • ');
      return {
        key: `${key}-${id}`,
        id,
        type: key,
        title,
        subtitle: subtitle || item.kategori || '-',
        status: item.status || '',
        searchText: [title, item.kategori, item.lokasi, item.penyelenggara, item.tags, item.ringkasan, item.status]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      };
    }
    if (key === 'artikel') {
      const title = item.judul || item.title || 'Artikel Karier';
      const subtitle = [item.kategori || item.topik, item.penulis].filter(Boolean).join(' • ');
      return {
        key: `${key}-${id}`,
        id,
        type: key,
        title,
        subtitle: subtitle || 'Tips & Artikel',
        status: item.status || '',
        searchText: [title, item.kategori, item.topik, item.penulis, item.ringkasan, item.deskripsi, item.status]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      };
    }
    if (key === 'tracer') {
      const title = item.nama_lengkap || item.nama_alumni || 'Alumni';
      const subtitle = [item.nim, item.program_studi || item.prodi, item.nama_perusahaan]
        .filter(Boolean)
        .join(' • ');
      return {
        key: `${key}-${id}`,
        id,
        type: key,
        title,
        subtitle: subtitle || '-',
        status: item.status_alumni || '',
        searchText: [title, item.nim, item.program_studi, item.prodi, item.tahun_lulus, item.nama_perusahaan, item.lokasi_kerja, item.status_alumni]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      };
    }
    const title = item.pertanyaan || item.question || item.judul || 'Pertanyaan FAQ';
    const subtitle = item.kategori || 'Pertanyaan Umum';
    return {
      key: `${key}-${id}`,
      id,
      type: key,
      title,
      subtitle,
      status: item.status || '',
      searchText: [title, item.jawaban, item.answer, item.kategori]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    };
  });

const Header = ({ onMenuClick }) => {
  const navigate = useNavigate();
  const [session, setSession] = useState(() => readActiveSession());
  const semesterLabel = useMemo(() => getCurrentSemesterLabel(), []);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const [records, setRecords] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [isFetchingData, setIsFetchingData] = useState(false);

  const cacheRef = useRef({ timestamp: 0, loaded: false });
  const searchBoxRef = useRef(null);
  const notifBoxRef = useRef(null);
  const profileBoxRef = useRef(null);

  const performLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('isAdminLoggedIn');
    localStorage.removeItem('adminUser');
    window.dispatchEvent(new Event('cdc-auth-changed'));
    navigate('/admin/login', { replace: true });
  }, [navigate]);

  // Pantau status login aktif & kedaluwarsa JWT
  useEffect(() => {
    const syncSession = () => {
      const current = readActiveSession();
      setSession(current);
      if (!current.isAuthenticated) {
        localStorage.removeItem('token');
        localStorage.removeItem('isAdminLoggedIn');
        localStorage.removeItem('adminUser');
        navigate('/admin/login', { replace: true });
      }
    };

    syncSession();
    const interval = setInterval(syncSession, 30000);
    window.addEventListener('storage', syncSession);
    window.addEventListener('cdc-auth-changed', syncSession);
    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', syncSession);
      window.removeEventListener('cdc-auth-changed', syncSession);
    };
  }, [navigate]);

  // Loader gabungan untuk global search & notifikasi (cache 60 detik)
  const loadBackendIndex = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && cacheRef.current.loaded && now - cacheRef.current.timestamp < CACHE_TTL_MS) {
      return;
    }

    const token = localStorage.getItem('token');
    const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

    setIsFetchingData(true);
    try {
      const entries = Object.entries(SEARCH_ENDPOINTS);
      const settled = await Promise.allSettled(
        entries.map(async ([key, url]) => {
          const isLocal = url.startsWith(SERVER_URL);
          const res = await fetch(url, {
            headers: isLocal ? authHeaders : undefined,
            cache: 'no-store',
          });
          if (!res.ok) {
            throw Object.assign(new Error(`HTTP ${res.status}`), { key, status: res.status, isLocal });
          }
          const json = await res.json();
          return { key, list: extractArray(json) };
        })
      );

      const mergedRecords = [];
      const nextNotifs = [];
      let localOfflineCount = 0;

      settled.forEach((result, idx) => {
        const [key, url] = entries[idx];
        const isLocal = url.startsWith(SERVER_URL);

        if (result.status === 'fulfilled') {
          const { list } = result.value;
          mergedRecords.push(...normalizeRecords(key, list));

          if (key === 'agenda') {
            const berlangsung = list.filter((a) => a.status === 'Berlangsung');
            const akanDatang = list.filter((a) => a.status === 'Akan Datang');
            if (berlangsung.length > 0) {
              nextNotifs.push({
                id: 'agenda-berlangsung',
                title: `${berlangsung.length} Agenda Sedang Berlangsung`,
                desc: berlangsung[0].judul || 'Cek status pelaksanaan agenda karier.',
                route: '/admin/agenda',
                tone: 'amber',
              });
            }
            if (akanDatang.length > 0) {
              nextNotifs.push({
                id: 'agenda-upcoming',
                title: `${akanDatang.length} Agenda Akan Datang`,
                desc: akanDatang[0].judul || 'Pantau kesiapan acara terdekat.',
                route: '/admin/agenda',
                tone: 'blue',
              });
            }
          }

          if (key === 'magang') {
            const aktifCount = list.filter((m) => m.status === 'Aktif').length;
            if (aktifCount > 0) {
              nextNotifs.push({
                id: 'magang-aktif',
                title: `${aktifCount} Lowongan Magang Aktif`,
                desc: `Dari total ${list.length} program magang tersimpan.`,
                route: '/admin/pemetaan',
                tone: 'emerald',
              });
            }
          }

          if (key === 'artikel') {
            const draftCount = list.filter((a) => String(a.status).toLowerCase() === 'draft').length;
            if (draftCount > 0) {
              nextNotifs.push({
                id: 'artikel-draft',
                title: `${draftCount} Artikel Masih Draft`,
                desc: 'Tinjau sebelum dipublikasikan ke halaman Tips & Artikel.',
                route: '/admin/tips-artikel',
                tone: 'purple',
              });
            }
          }
        } else if (isLocal && !result.reason?.status) {
          localOfflineCount += 1;
        }
      });

      if (localOfflineCount > 0) {
        nextNotifs.unshift({
          id: 'server-warning',
          title: 'Koneksi Backend Terbatas',
          desc: `${localOfflineCount} endpoint lokal tidak merespons. Pastikan server backend (${SERVER_URL}) aktif.`,
          route: '/admin/dashboard',
          tone: 'red',
        });
      }

      setRecords(mergedRecords);
      setNotifications(nextNotifs);
      cacheRef.current = { timestamp: Date.now(), loaded: true };
    } catch (error) {
      console.error('Error loadBackendIndex:', error);
    } finally {
      setIsFetchingData(false);
    }
  }, []);

  useEffect(() => {
    loadBackendIndex(false);
    const onDataUpdate = () => loadBackendIndex(true);
    window.addEventListener('cdc-data-updated', onDataUpdate);
    return () => window.removeEventListener('cdc-data-updated', onDataUpdate);
  }, [loadBackendIndex]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setIsSearchOpen(false);
      }
      if (notifBoxRef.current && !notifBoxRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
      if (profileBoxRef.current && !profileBoxRef.current.contains(e.target)) {
        setIsProfileOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsMobileSearchOpen(false);
        setIsNotifOpen(false);
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = debouncedQuery.toLowerCase();
    if (!q) return [];
    return records.filter((item) => item.searchText.includes(q)).slice(0, 8);
  }, [records, debouncedQuery]);

  const handleSelectResult = (item) => {
    const q = searchQuery.trim();
    const meta = MODULE_META[item.type];
    setIsSearchOpen(false);
    setIsMobileSearchOpen(false);
    navigate(`${meta.route}?q=${encodeURIComponent(item.title)}`, {
      state: { searchQuery: q, selectedId: item.id },
    });
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && searchResults.length > 0) {
      e.preventDefault();
      handleSelectResult(searchResults[0]);
    }
  };

  const avatarInitial = (session.displayName || 'A').charAt(0).toUpperCase();
  const expiryText = session.expMs
    ? `Sesi s.d. ${new Date(session.expMs).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
      })}, ${new Date(session.expMs).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      })} WIB`
    : 'Sesi aktif';

  const notifToneStyle = (tone) => {
    const map = {
      red: 'bg-red-50 border-red-200 text-red-700',
      amber: 'bg-amber-50 border-amber-200 text-amber-800',
      emerald: 'bg-emerald-50 border-emerald-200 text-emerald-700',
      purple: 'bg-purple-50 border-purple-200 text-purple-700',
      blue: 'bg-blue-50 border-blue-200 text-blue-700',
    };
    return map[tone] || map.blue;
  };

  const renderSearchDropdown = () => (
    <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-50">
      <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-500">
        <span>
          {debouncedQuery
            ? `Hasil untuk "${debouncedQuery}" (${searchResults.length})`
            : 'Pencarian Cepat Portal CDC'}
        </span>
        <button
          type="button"
          onClick={() => loadBackendIndex(true)}
          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 cursor-pointer"
          title="Muat ulang indeks dari backend"
        >
          <RefreshCw className={`w-3 h-3 ${isFetchingData ? 'animate-spin' : ''}`} />
          <span>Sync</span>
        </button>
      </div>

      {isFetchingData && records.length === 0 ? (
        <div className="p-4 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Memuat data dari backend...</span>
        </div>
      ) : !debouncedQuery ? (
        <div className="p-3 space-y-1">
          <p className="px-2 pb-1 text-[10px] font-semibold text-slate-400">
            Ketik kata kunci (judul lowongan, mitra, NIM, agenda, artikel, FAQ) atau lompat ke:
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {Object.entries(MODULE_META).map(([key, meta]) => {
              const Icon = meta.icon;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setIsSearchOpen(false);
                    setIsMobileSearchOpen(false);
                    navigate(meta.route);
                  }}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#1b439c] transition-colors text-left cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : searchResults.length > 0 ? (
        <ul className="max-h-72 overflow-y-auto divide-y divide-slate-100">
          {searchResults.map((item) => {
            const meta = MODULE_META[item.type];
            const Icon = meta.icon;
            return (
              <li key={item.key}>
                <button
                  type="button"
                  onClick={() => handleSelectResult(item)}
                  className="w-full px-3.5 py-2.5 hover:bg-blue-50/70 transition-colors flex items-start gap-3 text-left cursor-pointer"
                >
                  <div className="p-1.5 rounded-lg bg-slate-100 text-slate-600 mt-0.5 shrink-0">
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 truncate">{item.title}</p>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full shrink-0 ${meta.badge}`}>
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 truncate mt-0.5">{item.subtitle}</p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="p-5 text-center text-xs text-slate-400">
          Tidak ditemukan hasil untuk <strong className="text-slate-600">&ldquo;{debouncedQuery}&rdquo;</strong>.
        </div>
      )}
    </div>
  );

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-6 flex items-center justify-between sticky top-0 z-40 shadow-sm gap-2 md:gap-4 shrink-0">
      {/* Bagian Kiri: Hamburger & Logo */}
      <div className="flex items-center space-x-2 md:space-x-3 shrink-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="min-[1025px]:hidden p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          aria-label="Toggle Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/admin/dashboard" className="flex items-center space-x-2 md:space-x-3 cursor-pointer">
          <img
            src="/logo-polibatam.png"
            alt="Logo CDC Polibatam"
            className="h-7 md:h-8 w-auto object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="hidden sm:block">
            <h1 className="font-extrabold text-xs md:text-sm text-slate-900 leading-none">
              CDC POLIBATAM
            </h1>
            <span className="text-[9px] md:text-[10px] text-slate-500 font-semibold tracking-wider">
              PORTAL ADMINISTRASI
            </span>
          </div>
        </Link>
      </div>

      {/* Bagian Tengah: Global Search Bar (Desktop) */}
      <div ref={searchBoxRef} className="flex-1 max-w-md mx-4 lg:mx-8 hidden md:block relative">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => {
              setIsSearchOpen(true);
              loadBackendIndex(false);
            }}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearchOpen(true);
            }}
            onKeyDown={handleSearchKeyDown}
            placeholder="Cari lowongan, magang, agenda, artikel, NIM..."
            className="w-full pl-9 pr-8 py-2 bg-slate-100 hover:bg-slate-200/60 focus:bg-white rounded-full text-xs text-slate-700 border border-transparent focus:border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Hapus pencarian"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {isSearchOpen && renderSearchDropdown()}
      </div>

      {/* Bagian Kanan: Search Mobile, Semester, Notifikasi & Profil Admin */}
      <div className="flex items-center space-x-2 md:space-x-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            setIsMobileSearchOpen((v) => !v);
            loadBackendIndex(false);
          }}
          className="md:hidden p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          aria-label="Cari Data"
        >
          {isMobileSearchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
        </button>

        <span className="bg-blue-50 text-blue-700 border border-blue-100 text-[10px] md:text-xs font-semibold px-2.5 py-1 rounded-full hidden lg:inline-block whitespace-nowrap">
          📅 {semesterLabel}
        </span>

        {/* Notifikasi */}
        <div ref={notifBoxRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setIsNotifOpen((v) => !v);
              setIsProfileOpen(false);
              loadBackendIndex(false);
            }}
            className="p-1.5 md:p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg relative transition-colors cursor-pointer"
            aria-label="Notifikasi"
          >
            <Bell className="w-5 h-5" />
            {notifications.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white" />
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-50">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-800">Notifikasi Sistem</span>
                <button
                  type="button"
                  onClick={() => loadBackendIndex(true)}
                  className="text-[10px] font-bold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${isFetchingData ? 'animate-spin' : ''}`} />
                  Perbarui
                </button>
              </div>
              <div className="p-2.5 space-y-2 max-h-72 overflow-y-auto">
                {notifications.length > 0 ? (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setIsNotifOpen(false);
                        navigate(n.route);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition-opacity hover:opacity-90 cursor-pointer ${notifToneStyle(n.tone)}`}
                    >
                      <p className="text-[11px] font-bold flex items-center gap-1.5">
                        {n.tone === 'red' && <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
                        <span>{n.title}</span>
                      </p>
                      <p className="text-[10px] opacity-85 mt-0.5 line-clamp-2">{n.desc}</p>
                    </button>
                  ))
                ) : (
                  <p className="text-center text-xs text-slate-400 py-5">
                    Tidak ada notifikasi baru saat ini.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profil Admin Login Aktif */}
        <div ref={profileBoxRef} className="relative pl-2 md:pl-3 border-l border-slate-200">
          <button
            type="button"
            onClick={() => {
              setIsProfileOpen((v) => !v);
              setIsNotifOpen(false);
            }}
            className="flex items-center space-x-2 md:space-x-2.5 rounded-xl hover:bg-slate-50 px-1.5 py-1 transition-colors cursor-pointer"
          >
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-slate-900 leading-tight max-w-[140px] truncate">
                Halo, {session.displayName}
              </p>
              <p className="text-[10px] text-emerald-600 font-semibold flex items-center justify-end gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {session.role} • Aktif
              </p>
            </div>
            <div
              title={`Login sebagai ${session.displayName}`}
              className="w-8 h-8 rounded-full bg-[#1b439c] text-white flex items-center justify-center font-bold text-xs shadow-sm shrink-0"
            >
              {avatarInitial}
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-50">
              <div className="p-3.5 bg-slate-50 border-b border-slate-100">
                <p className="text-xs font-extrabold text-slate-900 truncate">{session.displayName}</p>
                <p className="text-[10px] text-slate-500 truncate">
                  ID #{session.id ?? '-'} • {session.role}
                </p>
                <div className="mt-2 inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>{expiryText}</span>
                </div>
              </div>
              <div className="p-1.5 space-y-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/admin/dashboard');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <LayoutDashboard className="w-4 h-4 text-slate-500" />
                  <span>Dashboard Overview</span>
                </button>
                <button
                  type="button"
                  onClick={performLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-red-600 font-bold hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar Sistem</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Search Bar Overlay Mobile */}
      {isMobileSearchOpen && (
        <div className="md:hidden fixed top-16 left-0 right-0 bg-white border-b border-slate-200 p-3 shadow-lg z-40">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
            <input
              autoFocus
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Cari lowongan, magang, agenda, artikel, NIM..."
              className="w-full pl-9 pr-8 py-2 bg-slate-100 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {renderSearchDropdown()}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;