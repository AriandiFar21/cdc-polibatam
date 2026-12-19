import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../Admin/Header';
import Sidebar from '../../Admin/Sidebar';
import { API_BASE_URL } from '../../config/api';
import {
  Briefcase,
  Calendar,
  GraduationCap,
  Plus,
  Download,
  RefreshCw,
  AlertCircle,
  MapPin,
  Sparkles,
  Clock,
  CheckCircle2,
  Globe,
  Users,
  Award,
  BookOpen,
  ShieldCheck,
  ArrowRight,
  Filter,
  Pencil,
  Trash2,
  Check,
  X
} from 'lucide-react';

// Normalisasi agar cocok baik API_BASE_URL berakhir '/api' maupun tidak
const SERVER_URL = API_BASE_URL.replace(/\/+$/, '').replace(/\/api$/, '');

// Endpoint disesuaikan dengan routing di server.js
const LOWONGAN_API_URL = `${SERVER_URL}/api/lowongan`;
const MAGANG_API_URL = `${SERVER_URL}/api/magang`;
const AGENDA_API_URL = `${SERVER_URL}/api/agenda`;
const REKAP_API_URL = `${SERVER_URL}/api/rekap-tracer`;
const EXTERNAL_TRACER_API = 'https://dummyjson.com/c/eac8-132d-493b-995c';

const FALLBACK_MAGANG_IMG =
  'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=150';

// Data institusi sesuai LandingPage.jsx
const FAKTA_INSTITUSI = [
  { label: 'Akreditasi Institusi', value: 'Baik Sekali', note: 'BAN-PT (s.d. 2028)', icon: Award },
  { label: 'Program Studi', value: '27', note: 'P4M Polibatam', icon: BookOpen },
  { label: 'Dosen', value: '305', note: 'PDDikti / SINTA', icon: Users },
  { label: 'Mahasiswa Aktif', value: '13.747', note: 'LAKIN 2025', icon: Users },
  { label: 'Alumni', value: '12.000+', note: 'Rilis Polibatam 2026', icon: GraduationCap },
  { label: 'Sertifikasi Kompetensi', value: 'LSP BNSP', note: 'BNSP-LSP-548-ID', icon: ShieldCheck },
  { label: 'Target Masa Tunggu', value: '< 6 Bulan', note: 'IKK Renstra 2025–2029', icon: Clock },
  { label: 'Sebaran Lulusan (2026)', value: '5+ Negara', note: 'Bekerja/Wirausaha: 50,4%', icon: Globe }
];

// Helper functions
const extractList = (json) => {
  if (Array.isArray(json)) return json;
  if (Array.isArray(json?.data)) return json.data;
  return [];
};

const formatKodeMagang = (id) => `MAG-${String(id).padStart(3, '0')}`;

const isFeaturedItem = (item) =>
  item?.isFeatured === 1 || item?.isFeatured === true || item?.isFeatured === '1';

const getLowonganStatus = (item) =>
  String(item?.status_lowongan ?? item?.status ?? '').trim();

const isLowonganAktif = (item) =>
  ['aktif', 'buka', 'open', 'published', 'tersedia'].includes(
    getLowonganStatus(item).toLowerCase()
  );

const isLowonganTutup = (item) =>
  ['tutup', 'ditutup', 'closed', 'nonaktif', 'selesai', 'berakhir', 'draft'].includes(
    getLowonganStatus(item).toLowerCase()
  );

const formatWaktuSekarang = () => {
  const now = new Date();
  const tanggal = now.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const jam = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  });
  return `${tanggal}, ${jam} WIB`;
};

const normalizeTracerItem = (item, index) => ({
  id: item.id_tracer ?? item.id ?? index + 1,
  nim: item.nim != null && String(item.nim).trim() !== '' ? String(item.nim) : '-',
  nama_lengkap: item.nama_lengkap || item.nama_alumni || 'Tanpa Nama',
  program_studi: item.program_studi || item.prodi || '-',
  tahun_lulus: item.tahun_lulus != null ? String(item.tahun_lulus) : '-',
  status_alumni: item.status_alumni || 'Mencari Kerja',
  nama_perusahaan: item.nama_perusahaan || '-',
  masa_tunggu_bulan:
    item.masa_tunggu_bulan !== null &&
    item.masa_tunggu_bulan !== undefined &&
    item.masa_tunggu_bulan !== ''
      ? Number(item.masa_tunggu_bulan)
      : null,
  kesesuaian_bidang: item.kesesuaian_bidang || '-'
});

const createEmptyRekapForm = () => ({
  program_studi: '',
  tahun_lulus: String(new Date().getFullYear()),
  bekerja: '',
  wirausaha: '',
  studi: '',
  mencari: '',
  rata_masa_tunggu: ''
});

const toCount = (val) => {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : 0;
};

const calcRekapRowMetrics = (row) => {
  const bekerja = toCount(row.bekerja);
  const wirausaha = toCount(row.wirausaha);
  const studi = toCount(row.studi);
  const mencari = toCount(row.mencari);
  const total = bekerja + wirausaha + studi + mencari;
  const terserap = bekerja + wirausaha;
  const persenTerserap = total > 0 ? Number(((terserap / total) * 100).toFixed(1)) : 0;
  const waitVal =
    row.rata_masa_tunggu !== null &&
    row.rata_masa_tunggu !== undefined &&
    String(row.rata_masa_tunggu).trim() !== ''
      ? Number(row.rata_masa_tunggu)
      : null;

  return { bekerja, wirausaha, studi, mencari, total, terserap, persenTerserap, waitVal };
};

const sortRekapRows = (rows) =>
  [...rows].sort(
    (a, b) =>
      Number(b.tahun_lulus) - Number(a.tahun_lulus) ||
      String(a.program_studi).localeCompare(String(b.program_studi))
  );

const buildRekapPayload = (form) => ({
  program_studi: form.program_studi.trim(),
  tahun_lulus: Number(form.tahun_lulus),
  bekerja: form.bekerja === '' ? 0 : Number(form.bekerja),
  wirausaha: form.wirausaha === '' ? 0 : Number(form.wirausaha),
  studi: form.studi === '' ? 0 : Number(form.studi),
  mencari: form.mencari === '' ? 0 : Number(form.mencari),
  rata_masa_tunggu:
    form.rata_masa_tunggu === '' ? null : Number(form.rata_masa_tunggu)
});

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const escapeCSV = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

export default function DashboardPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // State data dari API
  const [lowonganData, setLowonganData] = useState([]);
  const [magangData, setMagangData] = useState([]);
  const [agendaData, setAgendaData] = useState([]);
  const [tracerData, setTracerData] = useState([]);
  const [rekapData, setRekapData] = useState([]);

  // Loading & feedback states
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncingTracer, setIsSyncingTracer] = useState(false);
  const [fetchErrors, setFetchErrors] = useState([]);
  const [notice, setNotice] = useState('');
  const [lastSynced, setLastSynced] = useState('-');
  const [updatingMagangId, setUpdatingMagangId] = useState(null);

  // State form input & inline edit khusus tabel Rekapitulasi Responden
  const [rekapForm, setRekapForm] = useState(createEmptyRekapForm);
  const [isSavingRekap, setIsSavingRekap] = useState(false);
  const [editingRekapId, setEditingRekapId] = useState(null);
  const [editRekapForm, setEditRekapForm] = useState(createEmptyRekapForm);
  const [busyRekapId, setBusyRekapId] = useState(null);

  // Filter states interaktif di dashboard
  const [selectedYear, setSelectedYear] = useState('Semua');
  const [tracerViewMode, setTracerViewMode] = useState('prodi'); // 'prodi' | 'alumni'
  const [magangStatusFilter, setMagangStatusFilter] = useState('Semua');

  const showNotice = (message) => {
    setNotice(message);
    setTimeout(() => setNotice(''), 3500);
  };

  const fetchTracerOnly = useCallback(async (isManual = false) => {
    if (isManual) setIsSyncingTracer(true);
    try {
      const res = await fetch(EXTERNAL_TRACER_API, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const rawList = extractList(json);
      setTracerData(rawList.map((item, idx) => normalizeTracerItem(item, idx)));
      setLastSynced(formatWaktuSekarang());

      if (isManual) {
        setFetchErrors((prev) => prev.filter((e) => !e.startsWith('Tracer Study')));
        showNotice(`Sinkronisasi Tracer Study berhasil (${rawList.length} responden).`);
      }
      return null;
    } catch (error) {
      console.error('Error fetchTracerOnly:', error);
      const errMsg = `Tracer Study API: ${error.message || 'gagal terhubung'}`;
      if (isManual) {
        setFetchErrors((prev) => [
          ...prev.filter((e) => !e.startsWith('Tracer Study')),
          errMsg
        ]);
      }
      return errMsg;
    } finally {
      if (isManual) setIsSyncingTracer(false);
    }
  }, []);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setFetchErrors([]);

    const errors = [];
    const headers = getAuthHeaders();

    const lowonganTask = (async () => {
      try {
        const res = await fetch(LOWONGAN_API_URL, { headers, cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        setLowonganData(extractList(json));
      } catch (error) {
        console.error('Error fetchLowongan:', error);
        errors.push(`Lowongan Kerja (${LOWONGAN_API_URL}): ${error.message || 'gagal terhubung'}`);
      }
    })();

    const magangTask = (async () => {
      try {
        const res = await fetch(MAGANG_API_URL, { headers, cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        setMagangData(extractList(json));
      } catch (error) {
        console.error('Error fetchMagang:', error);
        errors.push(`Magang (${MAGANG_API_URL}): ${error.message || 'gagal terhubung'}`);
      }
    })();

    const agendaTask = (async () => {
      try {
        const res = await fetch(AGENDA_API_URL, { headers, cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        setAgendaData(extractList(json));
      } catch (error) {
        console.error('Error fetchAgenda:', error);
        errors.push(`Agenda (${AGENDA_API_URL}): ${error.message || 'gagal terhubung'}`);
      }
    })();

    const rekapTask = (async () => {
      try {
        const res = await fetch(REKAP_API_URL, { headers, cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        setRekapData(sortRekapRows(extractList(json)));
      } catch (error) {
        console.error('Error fetchRekap:', error);
        errors.push(`Rekapitulasi Responden (${REKAP_API_URL}): ${error.message || 'gagal terhubung'}`);
      }
    })();

    const tracerTask = (async () => {
      const err = await fetchTracerOnly(false);
      if (err) errors.push(err);
    })();

    await Promise.allSettled([lowonganTask, magangTask, agendaTask, rekapTask, tracerTask]);
    setFetchErrors(errors);
    setIsLoading(false);
  }, [fetchTracerOnly]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // ========== COMPUTED STATS: LOWONGAN KERJA ==========
  const lowonganStats = useMemo(() => {
    const total = lowonganData.length;
    const aktif = lowonganData.filter(isLowonganAktif).length;
    const tutup = lowonganData.filter(isLowonganTutup).length;
    const hasStatus = lowonganData.some((d) => getLowonganStatus(d) !== '');
    const showAktifRatio = total === 0 || (hasStatus && (aktif > 0 || tutup > 0));
    return { total, aktif, tutup, hasStatus, showAktifRatio };
  }, [lowonganData]);

  // ========== COMPUTED STATS: MAGANG ==========
  const magangStats = useMemo(() => {
    const total = magangData.length;
    const aktif = magangData.filter((d) => d.status === 'Aktif').length;
    const tutup = magangData.filter((d) => d.status === 'Tutup').length;
    const kerjaSama = magangData.filter((d) => d.skema === 'Magang Kerja Sama').length;
    const mandiri = magangData.filter((d) => d.skema === 'Magang Mandiri').length;

    const kawasanCount = {};
    magangData.forEach((item) => {
      const lok = item.lokasi || 'Lainnya';
      kawasanCount[lok] = (kawasanCount[lok] || 0) + 1;
    });

    const topKawasan = Object.entries(kawasanCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return { total, aktif, tutup, kerjaSama, mandiri, topKawasan };
  }, [magangData]);

  const kerjaSamaPct = magangStats.total
    ? Math.round((magangStats.kerjaSama / magangStats.total) * 100)
    : 0;
  const mandiriPct = magangStats.total ? 100 - kerjaSamaPct : 0;

  // ========== COMPUTED STATS: AGENDA ==========
  const agendaStats = useMemo(() => {
    const total = agendaData.length;
    const akanDatang = agendaData.filter((d) => d.status === 'Akan Datang').length;
    const berlangsung = agendaData.filter((d) => d.status === 'Berlangsung').length;
    const selesai = agendaData.filter((d) => d.status === 'Selesai').length;
    const utama = agendaData.filter(isFeaturedItem).length;
    return { total, akanDatang, berlangsung, selesai, utama };
  }, [agendaData]);

  // ========== COMPUTED STATS: TRACER STUDY ==========
  const tracerStats = useMemo(() => {
    const total = tracerData.length;
    const bekerja = tracerData.filter((d) => d.status_alumni === 'Bekerja').length;
    const wirausaha = tracerData.filter((d) => d.status_alumni === 'Wirausaha').length;
    const studi = tracerData.filter((d) => d.status_alumni === 'Melanjutkan Studi').length;
    const mencari = tracerData.filter((d) => d.status_alumni === 'Mencari Kerja').length;

    const alumniKerja = tracerData.filter(
      (d) => d.status_alumni === 'Bekerja' || d.status_alumni === 'Wirausaha'
    );
    const terserap = alumniKerja.length;
    const persenTerserap = total ? Number(((terserap / total) * 100).toFixed(1)) : 0;

    const validWaitTimes = alumniKerja.filter(
      (d) => d.masa_tunggu_bulan !== null && !Number.isNaN(d.masa_tunggu_bulan)
    );
    const avgTunggu = validWaitTimes.length
      ? (
          validWaitTimes.reduce((acc, cur) => acc + cur.masa_tunggu_bulan, 0) /
          validWaitTimes.length
        ).toFixed(1)
      : '0';

    const sesuai = tracerData.filter(
      (d) => d.kesesuaian_bidang === 'Sangat Sesuai' || d.kesesuaian_bidang === 'Sesuai'
    ).length;
    const persenSesuai = total ? Math.round((sesuai / total) * 100) : 0;

    return {
      total,
      bekerja,
      wirausaha,
      studi,
      mencari,
      terserap,
      persenTerserap,
      avgTunggu,
      persenSesuai
    };
  }, [tracerData]);

  // Daftar tahun filter menyesuaikan tab aktif
  const availableYears = useMemo(() => {
    const source =
      tracerViewMode === 'prodi'
        ? rekapData.map((d) => String(d.tahun_lulus))
        : tracerData.map((d) => d.tahun_lulus);
    return [...new Set(source.filter((y) => y && y !== '-'))].sort((a, b) =>
      b.localeCompare(a)
    );
  }, [tracerViewMode, rekapData, tracerData]);

  const activeYear =
    selectedYear === 'Semua' || availableYears.includes(selectedYear)
      ? selectedYear
      : 'Semua';

  const scopedTracerData = useMemo(() => {
    return activeYear === 'Semua'
      ? tracerData
      : tracerData.filter((d) => d.tahun_lulus === activeYear);
  }, [tracerData, activeYear]);

  // ========== DATA TABEL REKAPITULASI RESPONDEN (BACKEND MYSQL) ==========
  const existingProdiNames = useMemo(
    () => [...new Set(rekapData.map((d) => d.program_studi).filter(Boolean))].sort(),
    [rekapData]
  );

  const filteredRekap = useMemo(
    () =>
      activeYear === 'Semua'
        ? rekapData
        : rekapData.filter((d) => String(d.tahun_lulus) === activeYear),
    [rekapData, activeYear]
  );

  const rekapTotals = useMemo(() => {
    let bekerja = 0;
    let wirausaha = 0;
    let studi = 0;
    let mencari = 0;
    let weightedWaitSum = 0;
    let weightedWaitDenom = 0;
    let simpleWaitSum = 0;
    let simpleWaitCount = 0;

    filteredRekap.forEach((row) => {
      const m = calcRekapRowMetrics(row);
      bekerja += m.bekerja;
      wirausaha += m.wirausaha;
      studi += m.studi;
      mencari += m.mencari;

      if (m.waitVal !== null && !Number.isNaN(m.waitVal)) {
        if (m.terserap > 0) {
          weightedWaitSum += m.waitVal * m.terserap;
          weightedWaitDenom += m.terserap;
        }
        simpleWaitSum += m.waitVal;
        simpleWaitCount += 1;
      }
    });

    const total = bekerja + wirausaha + studi + mencari;
    const terserap = bekerja + wirausaha;
    const persenTerserap = total > 0 ? Number(((terserap / total) * 100).toFixed(1)) : 0;
    const avgTunggu =
      weightedWaitDenom > 0
        ? `${(weightedWaitSum / weightedWaitDenom).toFixed(1)} bln`
        : simpleWaitCount > 0
        ? `${(simpleWaitSum / simpleWaitCount).toFixed(1)} bln`
        : '-';

    return { bekerja, wirausaha, studi, mencari, total, terserap, persenTerserap, avgTunggu };
  }, [filteredRekap]);

  const rekapFormPreview = useMemo(() => calcRekapRowMetrics(rekapForm), [rekapForm]);

  // ========== CRUD TABEL REKAPITULASI RESPONDEN ==========
  const handleAddRekap = async (e) => {
    e.preventDefault();
    if (!rekapForm.program_studi.trim()) {
      alert('Nama program studi wajib diisi.');
      return;
    }

    setIsSavingRekap(true);
    try {
      const payload = buildRekapPayload(rekapForm);
      const res = await fetch(REKAP_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(payload)
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(result.message || 'Gagal menambahkan data rekapitulasi.');
        return;
      }

      const created = result.data || { id: Date.now(), ...payload };
      setRekapData((prev) => sortRekapRows([...prev, created]));
      if (activeYear !== 'Semua' && activeYear !== String(created.tahun_lulus)) {
        setSelectedYear('Semua');
      }
      setRekapForm((prev) => ({
        ...createEmptyRekapForm(),
        tahun_lulus: prev.tahun_lulus
      }));
      window.dispatchEvent(new Event('cdc-data-updated'));
      showNotice(
        `Rekap "${created.program_studi}" (${created.tahun_lulus}) berhasil ditambahkan.`
      );
    } catch (error) {
      alert(`Gagal terhubung ke server: ${error.message}`);
      console.error('Error handleAddRekap:', error);
    } finally {
      setIsSavingRekap(false);
    }
  };

  const startEditRekap = (item) => {
    setEditingRekapId(item.id);
    setEditRekapForm({
      program_studi: item.program_studi || '',
      tahun_lulus: String(item.tahun_lulus ?? ''),
      bekerja: String(item.bekerja ?? 0),
      wirausaha: String(item.wirausaha ?? 0),
      studi: String(item.studi ?? 0),
      mencari: String(item.mencari ?? 0),
      rata_masa_tunggu:
        item.rata_masa_tunggu !== null && item.rata_masa_tunggu !== undefined
          ? String(item.rata_masa_tunggu)
          : ''
    });
  };

  const handleSaveRekap = async (id) => {
    if (!editRekapForm.program_studi.trim()) {
      alert('Nama program studi wajib diisi.');
      return;
    }

    setBusyRekapId(id);
    try {
      const payload = buildRekapPayload(editRekapForm);
      const res = await fetch(`${REKAP_API_URL}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(payload)
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(result.message || 'Gagal memperbarui data rekapitulasi.');
        return;
      }

      const updated = result.data || { id, ...payload };
      setRekapData((prev) =>
        sortRekapRows(prev.map((row) => (row.id === id ? updated : row)))
      );
      setEditingRekapId(null);
      window.dispatchEvent(new Event('cdc-data-updated'));
      showNotice(`Rekap "${updated.program_studi}" berhasil diperbarui.`);
    } catch (error) {
      alert(`Gagal terhubung ke server: ${error.message}`);
      console.error('Error handleSaveRekap:', error);
    } finally {
      setBusyRekapId(null);
    }
  };

  const handleDeleteRekap = async (item) => {
    if (
      !window.confirm(
        `Hapus rekap "${item.program_studi}" (${item.tahun_lulus})?`
      )
    ) {
      return;
    }

    setBusyRekapId(item.id);
    try {
      const res = await fetch(`${REKAP_API_URL}/${item.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(result.message || 'Gagal menghapus data rekapitulasi.');
        return;
      }

      setRekapData((prev) => prev.filter((row) => row.id !== item.id));
      if (editingRekapId === item.id) setEditingRekapId(null);
      window.dispatchEvent(new Event('cdc-data-updated'));
      showNotice(`Rekap "${item.program_studi}" (${item.tahun_lulus}) berhasil dihapus.`);
    } catch (error) {
      alert(`Gagal terhubung ke server: ${error.message}`);
      console.error('Error handleDeleteRekap:', error);
    } finally {
      setBusyRekapId(null);
    }
  };

  // ========== FILTERED MAGANG TABLE ==========
  const filteredMagang = useMemo(() => {
    return magangData
      .filter((item) =>
        magangStatusFilter === 'Semua' ? true : item.status === magangStatusFilter
      )
      .slice(0, 6);
  }, [magangData, magangStatusFilter]);

  // ========== AGENDA TERDEKAT (Prioritas: Berlangsung -> Akan Datang -> Selesai, lalu Featured) ==========
  const upcomingAgenda = useMemo(() => {
    const statusWeight = { Berlangsung: 3, 'Akan Datang': 2, Selesai: 1 };
    return [...agendaData]
      .sort((a, b) => {
        const wDiff = (statusWeight[b.status] || 0) - (statusWeight[a.status] || 0);
        if (wDiff !== 0) return wDiff;
        const fDiff = (isFeaturedItem(b) ? 1 : 0) - (isFeaturedItem(a) ? 1 : 0);
        if (fDiff !== 0) return fDiff;
        return Number(b.id) - Number(a.id);
      })
      .slice(0, 4);
  }, [agendaData]);

  // ========== ACTION: TOGGLE STATUS MAGANG (PUT /api/magang/:id) ==========
  const handleToggleMagangStatus = async (item) => {
    const nextStatus = item.status === 'Aktif' ? 'Tutup' : 'Aktif';
    const payload = { ...item, status: nextStatus };

    setUpdatingMagangId(item.id);
    try {
      const response = await fetch(`${MAGANG_API_URL}/${item.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        alert(result.message || result.error || 'Gagal memperbarui status magang.');
        return;
      }

      const updated = result?.data ? result.data : payload;
      setMagangData((prev) =>
        prev.map((row) => (row.id === item.id ? updated : row))
      );
      window.dispatchEvent(new Event('cdc-data-updated'));
      showNotice(
        `Status ${formatKodeMagang(item.id)} (${item.mitra}) diubah menjadi ${nextStatus}.`
      );
    } catch (error) {
      alert(`Gagal terhubung ke server magang: ${error.message}`);
      console.error('Error handleToggleMagangStatus:', error);
    } finally {
      setUpdatingMagangId(null);
    }
  };

  // ========== ACTION: EKSPOR LAPORAN CSV ==========
  const handleExportCSV = () => {
    const rows = [
      ['RINGKASAN DASHBOARD CDC POLIBATAM', `Diekspor: ${formatWaktuSekarang()}`],
      [],
      ['Metrik', 'Nilai'],
      ['Lowongan Kerja Total', lowonganStats.total],
      ['Lowongan Kerja Aktif', lowonganStats.aktif],
      ['Lowongan Kerja Ditutup', lowonganStats.tutup],
      ['Lowongan Magang Total', magangStats.total],
      ['Lowongan Magang Aktif', magangStats.aktif],
      ['Lowongan Magang Ditutup', magangStats.tutup],
      ['Magang Kerja Sama', magangStats.kerjaSama],
      ['Magang Mandiri', magangStats.mandiri],
      ['Agenda Karier Total', agendaStats.total],
      ['Agenda Akan Datang', agendaStats.akanDatang],
      ['Agenda Berlangsung', agendaStats.berlangsung],
      ['Responden Tracer Study (API)', tracerStats.total],
      ['Keterserapan Tracer (Bekerja/Wirausaha)', `${tracerStats.persenTerserap}% (${tracerStats.terserap})`],
      ['Rata-rata Masa Tunggu Tracer', `${tracerStats.avgTunggu} bulan`],
      ['Kesesuaian Bidang Tracer', `${tracerStats.persenSesuai}%`],
      [],
      ['DAFTAR LOWONGAN KERJA'],
      ['ID', 'Judul / Posisi', 'Perusahaan', 'Lokasi', 'Tipe / Kategori', 'Status'],
      ...lowonganData.map((l) => [
        l.id ?? '-',
        l.judul || l.posisi || l.nama_posisi || l.title || '-',
        l.perusahaan || l.nama_perusahaan || l.mitra || '-',
        l.lokasi || '-',
        l.tipe || l.kategori || '-',
        getLowonganStatus(l) || '-'
      ]),
      [],
      ['DAFTAR LOWONGAN MAGANG'],
      ['ID', 'Judul', 'Mitra', 'Lokasi', 'Skema', 'Prodi', 'Status'],
      ...magangData.map((m) => [
        formatKodeMagang(m.id),
        m.judul,
        m.mitra,
        m.lokasi,
        m.skema,
        m.prodi,
        m.status
      ]),
      [],
      ['DAFTAR AGENDA KARIER'],
      ['ID', 'Judul', 'Kategori', 'Tanggal', 'Lokasi', 'Status', 'Utama'],
      ...agendaData.map((a) => [
        `#${a.id}`,
        a.judul,
        a.kategori,
        a.tanggal,
        a.lokasi,
        a.status,
        isFeaturedItem(a) ? 'Ya' : 'Tidak'
      ]),
      [],
      ['RINGKASAN TRACER STUDY'],
      ['NIM', 'Nama', 'Program Studi', 'Tahun Lulus', 'Status', 'Perusahaan', 'Masa Tunggu (bln)', 'Kesesuaian'],
      ...tracerData.map((t) => [
        t.nim,
        t.nama_lengkap,
        t.program_studi,
        t.tahun_lulus,
        t.status_alumni,
        t.nama_perusahaan,
        t.masa_tunggu_bulan ?? '-',
        t.kesesuaian_bidang
      ])
    ];

    const csvContent = '\uFEFF' + rows.map((r) => r.map(escapeCSV).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-dashboard-cdc-polibatam-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotice('Laporan CSV berhasil diunduh.');
  };

  const getAgendaStatusBadge = (status) => {
    const styles = {
      'Akan Datang': 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Berlangsung: 'bg-amber-50 text-amber-700 border-amber-200',
      Selesai: 'bg-slate-100 text-slate-600 border-slate-200'
    };
    return styles[status] || 'bg-slate-100 text-slate-600 border-slate-200';
  };

  const getTracerStatusBadge = (status) => {
    const styles = {
      Bekerja: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Wirausaha: 'bg-blue-50 text-blue-700 border-blue-200',
      'Melanjutkan Studi': 'bg-purple-50 text-purple-700 border-purple-200',
      'Mencari Kerja': 'bg-amber-50 text-amber-700 border-amber-200'
    };
    return styles[status] || 'bg-slate-100 text-slate-600 border-slate-200';
  };

  const getKesesuaianBadge = (val) => {
    if (val === 'Sangat Sesuai') return 'bg-emerald-50 text-emerald-700';
    if (val === 'Sesuai') return 'bg-blue-50 text-blue-700';
    if (val === 'Kurang Sesuai' || val === 'Tidak Sesuai') {
      return 'bg-amber-50 text-amber-700';
    }
    return 'bg-slate-100 text-slate-500';
  };

  return (
    <div className="flex flex-col h-screen bg-slate-100 text-slate-800 font-sans overflow-hidden">
      {/* Top Navbar */}
      <Header onMenuClick={() => setIsSidebarOpen(true)} />

      {/* Kontainer Utama */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Sidebar */}
        <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

        {/* Main Content Area */}
        <main className="flex-1 p-4 md:p-6 space-y-4 md:space-y-6 overflow-y-auto h-full max-w-7xl mx-auto w-full">
          {/* Welcome Banner */}
          <div className="bg-[#1b439c] text-white rounded-2xl p-5 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between shadow-lg relative overflow-hidden shrink-0">
            <div className="space-y-3 md:space-y-2 max-w-2xl z-10 w-full">
              <div className="flex flex-wrap items-center gap-3 mb-2 md:mb-4">
                <img
                  src="/logo-polibatam.png"
                  alt="Logo CDC Polibatam"
                  className="h-8 md:h-12 w-auto bg-white p-1 md:p-1.5 rounded-lg object-contain shadow-sm"
                />
                <span className="inline-block bg-white/10 backdrop-blur-md text-blue-100 text-[9px] md:text-[10px] font-semibold px-3 py-1 rounded-full uppercase tracking-wider border border-white/20">
                  TAHUN AJARAN 2026/2027 GANJIL
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight leading-tight">
                Selamat Datang, Administrator CDC Polibatam
              </h2>
              <p className="text-blue-100 text-[11px] sm:text-xs md:text-sm leading-relaxed pr-0 md:pr-10">
                Pusat kendali ekosistem karier terpadu Politeknik Negeri Batam. Pantau lowongan kerja, lowongan magang, agenda karier, dan data Tracer Study alumni secara terintegrasi.
              </p>
            </div>

            <div className="mt-5 md:mt-0 flex flex-wrap gap-2 z-10 w-full md:w-auto md:justify-end">
              <Link
                to="/admin/lowongan"
                className="flex-1 md:flex-none justify-center bg-white text-[#1b439c] hover:bg-blue-50 px-3 md:px-4 py-2 md:py-2.5 rounded-lg md:rounded-xl text-[10px] md:text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-colors"
              >
                <Plus className="w-3.5 h-3.5 md:w-4 md:h-4" />
                <span>Lowongan Baru</span>
              </Link>
              <Link
                to="/admin/agenda"
                className="flex-1 md:flex-none justify-center bg-blue-600 hover:bg-blue-500 text-white px-3 md:px-4 py-2 md:py-2.5 rounded-lg md:rounded-xl text-[10px] md:text-xs font-bold flex items-center space-x-1.5 border border-blue-400 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 md:w-4 md:h-4" />
                <span>Agenda Workshop</span>
              </Link>
              <button
                type="button"
                onClick={handleExportCSV}
                className="flex-1 md:flex-none justify-center bg-white/10 hover:bg-white/20 text-white px-3 md:px-4 py-2 md:py-2.5 rounded-lg md:rounded-xl text-[10px] md:text-xs font-bold flex items-center space-x-1.5 border border-white/20 backdrop-blur-sm transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 md:w-4 md:h-4" />
                <span>Ekspor Laporan</span>
              </button>
              <button
                type="button"
                onClick={fetchDashboardData}
                disabled={isLoading}
                title="Muat Ulang Semua Data"
                className="justify-center bg-white/10 hover:bg-white/20 disabled:opacity-60 text-white px-3 py-2 md:py-2.5 rounded-lg md:rounded-xl text-[10px] md:text-xs font-bold flex items-center border border-white/20 backdrop-blur-sm transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 md:w-4 md:h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Notifikasi Sukses / Peringatan API */}
          {notice && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {fetchErrors.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Sebagian sumber data belum dapat dimuat:</span>
                </p>
                <ul className="list-disc pl-5 text-[11px] space-y-0.5">
                  {fetchErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={fetchDashboardData}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-[11px] self-start sm:self-center cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* 4 Cards Statistik Utama */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            {/* Card 1: Lowongan Kerja (live /api/lowongan) */}
            <Link
              to="/admin/lowongan"
              className="bg-white p-4 md:p-5 rounded-xl md:rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-blue-200 transition-all"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                    LOWONGAN KERJA
                  </p>
                  <p className="text-xl md:text-2xl font-black text-slate-900 mt-0.5 md:mt-1">
                    {isLoading
                      ? '...'
                      : lowonganStats.showAktifRatio
                      ? lowonganStats.aktif
                      : lowonganStats.total}{' '}
                    <span className="text-[10px] md:text-xs font-normal text-slate-500">
                      {lowonganStats.showAktifRatio
                        ? `/ ${lowonganStats.total} Lowongan`
                        : 'Lowongan'}
                    </span>
                  </p>
                </div>
                <div className="p-2 md:p-2.5 bg-blue-50 text-[#1b439c] rounded-lg md:rounded-xl">
                  <Briefcase className="w-4 h-4 md:w-5 md:h-5" />
                </div>
              </div>
              <div className="mt-3 md:mt-4 pt-2 md:pt-3 border-t border-slate-100 flex justify-between items-center text-[10px] md:text-[11px]">
                {lowonganStats.showAktifRatio ? (
                  <>
                    <span className="text-emerald-600 font-bold">
                      {lowonganStats.aktif} Aktif
                    </span>
                    <span className="text-slate-500 font-semibold">
                      {lowonganStats.tutup} Ditutup
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-slate-500 font-semibold">Live /api/lowongan</span>
                    <span className="text-[#1b439c] font-bold inline-flex items-center gap-0.5">
                      Kelola <ArrowRight className="w-3 h-3" />
                    </span>
                  </>
                )}
              </div>
            </Link>

            {/* Card 2: Lowongan Magang (live /api/magang) */}
            <div className="bg-white p-4 md:p-5 rounded-xl md:rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                    LOWONGAN MAGANG AKTIF
                  </p>
                  <p className="text-xl md:text-2xl font-black text-slate-900 mt-0.5 md:mt-1">
                    {isLoading ? '...' : magangStats.aktif}{' '}
                    <span className="text-[10px] md:text-xs font-normal text-slate-500">
                      / {magangStats.total} Program
                    </span>
                  </p>
                </div>
                <div className="p-2 md:p-2.5 bg-emerald-50 text-emerald-600 rounded-lg md:rounded-xl">
                  <MapPin className="w-4 h-4 md:w-5 md:h-5" />
                </div>
              </div>
              <div className="mt-3 md:mt-4 pt-2 md:pt-3 border-t border-slate-100 flex justify-between items-center text-[10px] md:text-[11px]">
                <span className="text-emerald-600 font-bold">
                  {magangStats.kerjaSama} Kerja Sama
                </span>
                <span className="text-slate-500 font-semibold">
                  {magangStats.tutup} Ditutup
                </span>
              </div>
            </div>

            {/* Card 3: Agenda Karier (live /api/agenda) */}
            <div className="bg-white p-4 md:p-5 rounded-xl md:rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                    AGENDA &amp; KEGIATAN
                  </p>
                  <p className="text-xl md:text-2xl font-black text-slate-900 mt-0.5 md:mt-1">
                    {isLoading ? '...' : agendaStats.total}{' '}
                    <span className="text-[10px] md:text-xs font-normal text-slate-500">
                      Kegiatan
                    </span>
                  </p>
                </div>
                <div className="p-2 md:p-2.5 bg-blue-50 text-blue-600 rounded-lg md:rounded-xl">
                  <Calendar className="w-4 h-4 md:w-5 md:h-5" />
                </div>
              </div>
              <div className="mt-3 md:mt-4 pt-2 md:pt-3 border-t border-slate-100 flex flex-wrap justify-between items-center text-[10px] md:text-[11px] gap-1">
                <span className="text-emerald-600 font-bold">
                  {agendaStats.akanDatang} Akan Datang
                </span>
                <span className="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold">
                  {agendaStats.berlangsung} Berlangsung
                </span>
              </div>
            </div>

            {/* Card 4: Keterserapan Lulusan (live Tracer Study API) */}
            <div className="bg-white p-4 md:p-5 rounded-xl md:rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                    KETERSERAPAN TRACER
                  </p>
                  <p className="text-xl md:text-2xl font-black text-slate-900 mt-0.5 md:mt-1">
                    {isLoading ? '...' : `${tracerStats.persenTerserap}%`}{' '}
                    <span className="text-[10px] md:text-xs font-normal text-slate-500">
                      ({tracerStats.avgTunggu} bln)
                    </span>
                  </p>
                </div>
                <div className="p-2 md:p-2.5 bg-indigo-50 text-indigo-600 rounded-lg md:rounded-xl">
                  <GraduationCap className="w-4 h-4 md:w-5 md:h-5" />
                </div>
              </div>
              <div className="mt-3 md:mt-4 pt-2 md:pt-3 border-t border-slate-100 space-y-1.5">
                <div className="w-full bg-slate-100 h-1.5 md:h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-blue-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(tracerStats.persenTerserap, 100)}%` }}
                  />
                </div>
                <p className="text-[9px] md:text-[10px] text-slate-400">
                  {tracerStats.terserap} dari {tracerStats.total} responden API bekerja/wirausaha
                </p>
              </div>
            </div>
          </div>

          {/* Grid Tengah: Tabel Analisis Tracer Study & Donut Skema Magang */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
            {/* Tabel Analisis Tracer Study */}
            <div className="lg:col-span-2 bg-white rounded-xl md:rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
              <div className="p-4 md:p-6 border-b border-slate-100 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                  <div>
                    <span className="text-[9px] md:text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-full uppercase">
                      {tracerViewMode === 'prodi'
                        ? 'ANALISIS TRACER STUDY (BACKEND MYSQL)'
                        : 'ANALISIS TRACER STUDY (LIVE API)'}
                    </span>
                    <h3 className="text-sm md:text-base font-extrabold text-slate-900 mt-2">
                      {tracerViewMode === 'prodi'
                        ? 'Rekapitulasi Responden Alumni per Program Studi'
                        : 'Daftar Responden Alumni Tracer Study'}
                    </h3>
                    <p className="text-[10px] md:text-xs text-slate-500 mt-0.5">
                      {tracerViewMode === 'prodi'
                        ? `Menampilkan ${filteredRekap.length} baris (${rekapTotals.total} responden) • Terserap ${rekapTotals.persenTerserap}%`
                        : `Menampilkan ${scopedTracerData.length} responden • Kesesuaian bidang ${tracerStats.persenSesuai}% linier`}
                    </p>
                  </div>

                  {/* Filter Tahun Lulus Dinamis */}
                  <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-lg text-[10px] md:text-xs font-semibold self-start">
                    <button
                      type="button"
                      onClick={() => setSelectedYear('Semua')}
                      className={`px-2 md:px-3 py-1 rounded-md transition-colors cursor-pointer ${
                        activeYear === 'Semua'
                          ? 'bg-white shadow-sm text-slate-900'
                          : 'text-slate-500 hover:bg-slate-200/50'
                      }`}
                    >
                      Semua
                    </button>
                    {availableYears.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setSelectedYear(yr)}
                        className={`px-2 md:px-3 py-1 rounded-md transition-colors cursor-pointer ${
                          activeYear === yr
                            ? 'bg-white shadow-sm text-slate-900'
                            : 'text-slate-500 hover:bg-slate-200/50'
                        }`}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Switch Mode Tabel */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTracerViewMode('prodi')}
                    className={`px-3 py-1 rounded-lg text-[10px] md:text-xs font-bold border transition-colors cursor-pointer ${
                      tracerViewMode === 'prodi'
                        ? 'bg-[#1b439c] text-white border-[#1b439c]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Rekap per Prodi
                  </button>
                  <button
                    type="button"
                    onClick={() => setTracerViewMode('alumni')}
                    className={`px-3 py-1 rounded-lg text-[10px] md:text-xs font-bold border transition-colors cursor-pointer ${
                      tracerViewMode === 'alumni'
                        ? 'bg-[#1b439c] text-white border-[#1b439c]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Data Alumni
                  </button>
                </div>
              </div>

              {/* Form Input Langsung Khusus Tabel Rekapitulasi Responden */}
              {tracerViewMode === 'prodi' && (
                <form
                  onSubmit={handleAddRekap}
                  className="p-3 md:p-4 bg-slate-50/80 border-b border-slate-100 space-y-2.5"
                >
                  <datalist id="rekap-prodi-suggestions">
                    {existingProdiNames.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-9">
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">
                        Program Studi *
                      </label>
                      <input
                        type="text"
                        required
                        list="rekap-prodi-suggestions"
                        value={rekapForm.program_studi}
                        onChange={(e) =>
                          setRekapForm((p) => ({ ...p, program_studi: e.target.value }))
                        }
                        placeholder="cth: D3 Teknik Informatika"
                        className="w-full px-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">
                        Tahun Lulus *
                      </label>
                      <input
                        type="number"
                        required
                        min="1990"
                        max="2100"
                        value={rekapForm.tahun_lulus}
                        onChange={(e) =>
                          setRekapForm((p) => ({ ...p, tahun_lulus: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end">
                    <div className="sm:col-span-2">
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">
                        Bekerja
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={rekapForm.bekerja}
                        onChange={(e) =>
                          setRekapForm((p) => ({ ...p, bekerja: e.target.value }))
                        }
                        placeholder="0"
                        className="w-full px-2 py-1.5 text-[11px] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">
                        Wirausaha
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={rekapForm.wirausaha}
                        onChange={(e) =>
                          setRekapForm((p) => ({ ...p, wirausaha: e.target.value }))
                        }
                        placeholder="0"
                        className="w-full px-2 py-1.5 text-[11px] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">
                        Studi
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={rekapForm.studi}
                        onChange={(e) =>
                          setRekapForm((p) => ({ ...p, studi: e.target.value }))
                        }
                        placeholder="0"
                        className="w-full px-2 py-1.5 text-[11px] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">
                        Mencari
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={rekapForm.mencari}
                        onChange={(e) =>
                          setRekapForm((p) => ({ ...p, mencari: e.target.value }))
                        }
                        placeholder="0"
                        className="w-full px-2 py-1.5 text-[11px] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1 whitespace-nowrap">
                        Tunggu (bln)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={rekapForm.rata_masa_tunggu}
                        onChange={(e) =>
                          setRekapForm((p) => ({ ...p, rata_masa_tunggu: e.target.value }))
                        }
                        placeholder="-"
                        className="w-full px-2 py-1.5 text-[11px] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-2">
                      <button
                        type="submit"
                        disabled={isSavingRekap}
                        className="w-full bg-[#1b439c] hover:bg-blue-800 disabled:opacity-60 text-white py-1.5 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0" />
                        <span>{isSavingRekap ? 'Simpan...' : 'Tambah'}</span>
                      </button>
                    </div>
                  </div>

                  {rekapFormPreview.total > 0 && (
                    <p className="text-[10px] text-slate-500 font-medium">
                      Hitung otomatis: <strong className="text-slate-800">Total {rekapFormPreview.total}</strong> •{' '}
                      <strong className="text-emerald-700">Terserap {rekapFormPreview.persenTerserap}%</strong>
                    </p>
                  )}
                </form>
              )}

              <div className="overflow-x-auto max-h-80 overflow-y-auto flex-1">
                {isLoading ? (
                  <div className="h-44 flex items-center justify-center text-xs text-slate-400">
                    Memuat tabel Tracer Study...
                  </div>
                ) : tracerViewMode === 'prodi' ? (
                  <table className="w-full text-left text-[10px] md:text-xs min-w-[780px]">
                    <thead className="bg-slate-50 text-slate-400 font-bold uppercase border-b border-slate-100 sticky top-0 z-10">
                      <tr>
                        <th className="p-3 md:px-4">Program Studi</th>
                        <th className="p-3 text-center">Tahun</th>
                        <th className="p-3 text-center">Total</th>
                        <th className="p-3 text-center">Bekerja</th>
                        <th className="p-3 text-center">Wirausaha</th>
                        <th className="p-3 text-center">Studi</th>
                        <th className="p-3 text-center">Mencari</th>
                        <th className="p-3 text-center">Terserap</th>
                        <th className="p-3 text-right">Masa Tunggu</th>
                        <th className="p-3 md:px-4 text-center w-24">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {filteredRekap.length === 0 ? (
                        <tr>
                          <td colSpan="10" className="p-8 text-center text-slate-400">
                            Belum ada data rekapitulasi{activeYear !== 'Semua' ? ` untuk tahun "${activeYear}"` : ''}. Silakan input melalui form di atas.
                          </td>
                        </tr>
                      ) : (
                        filteredRekap.map((row) => {
                          const isEditing = editingRekapId === row.id;
                          const isBusy = busyRekapId === row.id;
                          const m = calcRekapRowMetrics(isEditing ? editRekapForm : row);

                          return (
                            <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="p-2.5 md:px-4">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    list="rekap-prodi-suggestions"
                                    value={editRekapForm.program_studi}
                                    onChange={(e) =>
                                      setEditRekapForm((p) => ({
                                        ...p,
                                        program_studi: e.target.value
                                      }))
                                    }
                                    className="w-full min-w-[150px] px-2 py-1 text-[11px] border border-blue-300 rounded-md focus:outline-none"
                                  />
                                ) : (
                                  <span
                                    className="font-bold text-slate-800 block max-w-[190px] truncate"
                                    title={row.program_studi}
                                  >
                                    {row.program_studi}
                                  </span>
                                )}
                              </td>
                              <td className="p-2.5 text-center">
                                {isEditing ? (
                                  <input
                                    type="number"
                                    min="1990"
                                    max="2100"
                                    value={editRekapForm.tahun_lulus}
                                    onChange={(e) =>
                                      setEditRekapForm((p) => ({
                                        ...p,
                                        tahun_lulus: e.target.value
                                      }))
                                    }
                                    className="w-16 px-1.5 py-1 text-[11px] border border-blue-300 rounded-md text-center"
                                  />
                                ) : (
                                  <span className="font-mono text-slate-600">{row.tahun_lulus}</span>
                                )}
                              </td>
                              <td className="p-2.5 text-center font-bold text-slate-900">
                                {m.total}
                              </td>
                              <td className="p-2.5 text-center">
                                {isEditing ? (
                                  <input
                                    type="number"
                                    min="0"
                                    value={editRekapForm.bekerja}
                                    onChange={(e) =>
                                      setEditRekapForm((p) => ({ ...p, bekerja: e.target.value }))
                                    }
                                    className="w-14 px-1.5 py-1 text-[11px] border border-blue-300 rounded-md text-center"
                                  />
                                ) : (
                                  <span className="text-emerald-700 font-semibold">{m.bekerja}</span>
                                )}
                              </td>
                              <td className="p-2.5 text-center">
                                {isEditing ? (
                                  <input
                                    type="number"
                                    min="0"
                                    value={editRekapForm.wirausaha}
                                    onChange={(e) =>
                                      setEditRekapForm((p) => ({ ...p, wirausaha: e.target.value }))
                                    }
                                    className="w-14 px-1.5 py-1 text-[11px] border border-blue-300 rounded-md text-center"
                                  />
                                ) : (
                                  <span className="text-blue-700 font-semibold">{m.wirausaha}</span>
                                )}
                              </td>
                              <td className="p-2.5 text-center">
                                {isEditing ? (
                                  <input
                                    type="number"
                                    min="0"
                                    value={editRekapForm.studi}
                                    onChange={(e) =>
                                      setEditRekapForm((p) => ({ ...p, studi: e.target.value }))
                                    }
                                    className="w-14 px-1.5 py-1 text-[11px] border border-blue-300 rounded-md text-center"
                                  />
                                ) : (
                                  <span className="text-purple-700 font-semibold">{m.studi}</span>
                                )}
                              </td>
                              <td className="p-2.5 text-center">
                                {isEditing ? (
                                  <input
                                    type="number"
                                    min="0"
                                    value={editRekapForm.mencari}
                                    onChange={(e) =>
                                      setEditRekapForm((p) => ({ ...p, mencari: e.target.value }))
                                    }
                                    className="w-14 px-1.5 py-1 text-[11px] border border-blue-300 rounded-md text-center"
                                  />
                                ) : (
                                  <span className="text-amber-700 font-semibold">{m.mencari}</span>
                                )}
                              </td>
                              <td className="p-2.5 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] md:text-[10px] font-bold whitespace-nowrap ${
                                    m.persenTerserap >= 70
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : m.persenTerserap >= 40
                                      ? 'bg-blue-50 text-blue-700'
                                      : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {m.persenTerserap}%
                                </span>
                              </td>
                              <td className="p-2.5 text-right whitespace-nowrap">
                                {isEditing ? (
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.1"
                                    value={editRekapForm.rata_masa_tunggu}
                                    onChange={(e) =>
                                      setEditRekapForm((p) => ({
                                        ...p,
                                        rata_masa_tunggu: e.target.value
                                      }))
                                    }
                                    className="w-16 px-1.5 py-1 text-[11px] border border-blue-300 rounded-md text-right"
                                  />
                                ) : (
                                  <span className="text-slate-600">
                                    {m.waitVal !== null && !Number.isNaN(m.waitVal)
                                      ? `${m.waitVal} bln`
                                      : '-'}
                                  </span>
                                )}
                              </td>
                              <td className="p-2.5 md:px-4">
                                <div className="flex items-center justify-center gap-1">
                                  {isEditing ? (
                                    <>
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => handleSaveRekap(row.id)}
                                        title="Simpan"
                                        className="p-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60 cursor-pointer"
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingRekapId(null)}
                                        title="Batal"
                                        className="p-1.5 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => startEditRekap(row)}
                                        title="Edit Baris"
                                        className="p-1.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => handleDeleteRekap(row)}
                                        title="Hapus Baris"
                                        className="p-1.5 rounded-md bg-red-50 hover:bg-red-100 text-red-600 disabled:opacity-60 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    {filteredRekap.length > 0 && (
                      <tfoot className="bg-slate-50 border-t border-slate-200 font-bold text-slate-800 sticky bottom-0">
                        <tr>
                          <td colSpan="2" className="p-3 md:px-4">
                            Total ({filteredRekap.length} Baris)
                          </td>
                          <td className="p-3 text-center">{rekapTotals.total}</td>
                          <td className="p-3 text-center text-emerald-700">{rekapTotals.bekerja}</td>
                          <td className="p-3 text-center text-blue-700">{rekapTotals.wirausaha}</td>
                          <td className="p-3 text-center text-purple-700">{rekapTotals.studi}</td>
                          <td className="p-3 text-center text-amber-700">{rekapTotals.mencari}</td>
                          <td className="p-3 text-center">{rekapTotals.persenTerserap}%</td>
                          <td className="p-3 text-right whitespace-nowrap">
                            {rekapTotals.avgTunggu}
                          </td>
                          <td className="p-3 md:px-4" />
                        </tr>
                      </tfoot>
                    )}
                  </table>
                ) : scopedTracerData.length === 0 ? (
                  <div className="h-44 flex items-center justify-center text-xs text-slate-400">
                    Belum ada data Tracer Study untuk tahun &ldquo;{activeYear}&rdquo;.
                  </div>
                ) : (
                  <table className="w-full text-left text-[10px] md:text-xs min-w-[640px]">
                    <thead className="bg-slate-50 text-slate-400 font-bold uppercase border-b border-slate-100 sticky top-0 z-10">
                      <tr>
                        <th className="p-3 md:px-4">Alumni</th>
                        <th className="p-3">Program Studi</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Perusahaan / Instansi</th>
                        <th className="p-3 text-center">Tunggu</th>
                        <th className="p-3 md:px-4 text-right">Kesesuaian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {scopedTracerData.slice(0, 10).map((alumni) => (
                        <tr key={alumni.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="p-3 md:px-4">
                            <p className="font-bold text-slate-900 truncate max-w-[150px]">
                              {alumni.nama_lengkap}
                            </p>
                            <p className="text-[9px] text-slate-400 font-mono">
                              {alumni.nim}
                            </p>
                          </td>
                          <td className="p-3">
                            <p className="text-slate-700 truncate max-w-[160px]" title={alumni.program_studi}>
                              {alumni.program_studi}
                            </p>
                            <p className="text-[9px] text-slate-400">Lulus {alumni.tahun_lulus}</p>
                          </td>
                          <td className="p-3">
                            <span
                              className={`border px-2 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap ${getTracerStatusBadge(
                                alumni.status_alumni
                              )}`}
                            >
                              {alumni.status_alumni}
                            </span>
                          </td>
                          <td className="p-3 text-slate-600 truncate max-w-[150px]" title={alumni.nama_perusahaan}>
                            {alumni.nama_perusahaan}
                          </td>
                          <td className="p-3 text-center text-slate-600 whitespace-nowrap">
                            {alumni.masa_tunggu_bulan !== null && !Number.isNaN(alumni.masa_tunggu_bulan)
                              ? `${alumni.masa_tunggu_bulan} bln`
                              : '-'}
                          </td>
                          <td className="p-3 md:px-4 text-right">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap ${getKesesuaianBadge(
                                alumni.kesesuaian_bidang
                              )}`}
                            >
                              {alumni.kesesuaian_bidang}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="px-4 py-3 bg-slate-50/70 border-t border-slate-100 flex justify-between items-center text-[10px] md:text-[11px] text-slate-500">
                <span>
                  {tracerViewMode === 'prodi'
                    ? `${filteredRekap.length} baris rekap (${activeYear}) • /api/rekap-tracer`
                    : `Menampilkan ${Math.min(scopedTracerData.length, 10)} dari ${scopedTracerData.length} responden`}
                </span>
                <Link
                  to="/admin/tracer-study"
                  className="font-bold text-[#1b439c] hover:text-blue-700 inline-flex items-center gap-1"
                >
                  <span>Kelola Tracer Study</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {/* Donut Chart Skema & Kawasan Magang (live) */}
            <div className="bg-white p-4 md:p-6 rounded-xl md:rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-sm md:text-base font-extrabold text-slate-900">
                  Skema &amp; Kawasan Magang
                </h3>
                <p className="text-[10px] md:text-xs text-slate-500">
                  Distribusi lowongan dari tabel magang
                </p>

                <div className="my-5 flex justify-center">
                  <div
                    className="w-28 h-28 md:w-36 md:h-36 rounded-full p-3 md:p-3.5 flex items-center justify-center shadow-inner transition-all duration-500"
                    style={{
                      background:
                        magangStats.total > 0
                          ? `conic-gradient(#2563eb 0% ${kerjaSamaPct}%, #f59e0b ${kerjaSamaPct}% 100%)`
                          : '#e2e8f0'
                    }}
                  >
                    <div className="w-full h-full bg-white rounded-full flex items-center justify-center">
                      <div className="text-center">
                        <span className="text-xl md:text-2xl font-black text-slate-900 leading-none">
                          {magangStats.total}
                        </span>
                        <p className="text-[8px] md:text-[10px] text-slate-400 uppercase font-bold mt-1">
                          Total Program
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 text-[10px] md:text-xs">
                <div className="flex justify-between font-semibold items-center">
                  <span className="flex items-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 mr-2 shrink-0" />
                    <span>Magang Kerja Sama</span>
                  </span>
                  <span className="ml-2 whitespace-nowrap">
                    {kerjaSamaPct}% ({magangStats.kerjaSama})
                  </span>
                </div>
                <div className="flex justify-between font-semibold items-center">
                  <span className="flex items-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 mr-2 shrink-0" />
                    <span>Magang Mandiri</span>
                  </span>
                  <span className="ml-2 whitespace-nowrap">
                    {mandiriPct}% ({magangStats.mandiri})
                  </span>
                </div>

                {magangStats.topKawasan.length > 0 && (
                  <div className="pt-2.5 mt-2.5 border-t border-slate-100 space-y-1.5">
                    <p className="text-[9px] font-bold uppercase text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Kawasan Terbanyak
                    </p>
                    {magangStats.topKawasan.map(([kawasan, count]) => (
                      <div
                        key={kawasan}
                        className="flex justify-between items-center text-[10px] text-slate-600"
                      >
                        <span className="truncate pr-2">{kawasan}</span>
                        <span className="font-bold text-slate-800 whitespace-nowrap">
                          {count}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Grid Bawah: Tabel Magang & Sidebar Widgets */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
            {/* Tabel Monitoring Lowongan Magang (live dari /api/magang) */}
            <div className="lg:col-span-2 bg-white rounded-xl md:rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
              <div className="p-4 md:p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <span className="text-[9px] md:text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded-full uppercase">
                    MONITORING MAGANG
                  </span>
                  <h3 className="text-sm md:text-base font-extrabold text-slate-900 mt-2">
                    Daftar Lowongan Magang Industri
                  </h3>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={magangStatusFilter}
                    onChange={(e) => setMagangStatusFilter(e.target.value)}
                    className="text-[10px] md:text-xs font-bold text-blue-700 bg-blue-50 border border-blue-100 px-2.5 py-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="Semua">Semua Status</option>
                    <option value="Aktif">Aktif</option>
                    <option value="Tutup">Tutup</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left text-[10px] md:text-xs min-w-[540px]">
                  <thead className="bg-slate-50 text-slate-400 font-bold uppercase border-b border-slate-100">
                    <tr>
                      <th className="p-3 md:p-4">PERUSAHAAN &amp; LOKASI</th>
                      <th className="p-3 md:p-4">POSISI &amp; SKEMA</th>
                      <th className="p-3 md:p-4">STATUS</th>
                      <th className="p-3 md:p-4 text-center">AKSI CEPAT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {isLoading ? (
                      <tr>
                        <td colSpan="4" className="p-8 text-center text-slate-400">
                          Memuat data lowongan magang...
                        </td>
                      </tr>
                    ) : filteredMagang.length > 0 ? (
                      filteredMagang.map((item) => {
                        const isAktif = item.status === 'Aktif';
                        const isBusy = updatingMagangId === item.id;
                        return (
                          <tr
                            key={item.id}
                            className="hover:bg-slate-50/50 transition-colors"
                          >
                            <td className="p-3 md:p-4">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={item.img || FALLBACK_MAGANG_IMG}
                                  alt={item.mitra}
                                  className="w-8 h-8 md:w-9 md:h-9 rounded-lg object-cover border border-slate-100 bg-white shrink-0"
                                  onError={(e) => {
                                    e.currentTarget.src = FALLBACK_MAGANG_IMG;
                                  }}
                                />
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 text-xs truncate max-w-[170px] md:max-w-[200px]">
                                    {item.mitra}
                                  </p>
                                  <p className="text-[9px] md:text-[10px] text-slate-400 mt-0.5 truncate max-w-[170px] md:max-w-[200px]">
                                    {formatKodeMagang(item.id)} • {item.lokasi}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="p-3 md:p-4">
                              <p className="font-semibold text-slate-800 truncate max-w-[180px] md:max-w-[220px]">
                                {item.judul}
                              </p>
                              <p className="text-[9px] md:text-[10px] text-slate-400 mt-0.5 truncate max-w-[180px] md:max-w-[220px]">
                                {item.skema} • {item.prodi}
                              </p>
                            </td>
                            <td className="p-3 md:p-4">
                              {isAktif ? (
                                <span className="bg-emerald-100 text-emerald-800 px-2 md:px-2.5 py-1 rounded-full text-[9px] md:text-[10px] font-bold whitespace-nowrap">
                                  Aktif
                                </span>
                              ) : (
                                <span className="bg-slate-100 text-slate-600 px-2 md:px-2.5 py-1 rounded-full text-[9px] md:text-[10px] font-bold whitespace-nowrap">
                                  Tutup
                                </span>
                              )}
                            </td>
                            <td className="p-3 md:p-4 text-center">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleMagangStatus(item)}
                                className={`px-2.5 md:px-3 py-1.5 rounded-md md:rounded-lg font-bold text-[10px] md:text-[11px] transition-colors shadow-sm disabled:opacity-60 cursor-pointer whitespace-nowrap ${
                                  isAktif
                                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                                }`}
                              >
                                {isBusy
                                  ? 'Menyimpan...'
                                  : isAktif
                                  ? 'Tutup'
                                  : 'Aktifkan'}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="4" className="p-8 text-center text-slate-400">
                          Belum ada data magang untuk status &ldquo;{magangStatusFilter}&rdquo;.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-3 bg-slate-50/70 border-t border-slate-100 flex justify-between items-center text-[10px] md:text-[11px] text-slate-500">
                <span>
                  Menampilkan {filteredMagang.length} dari {magangStats.total} program magang
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  /api/magang
                </span>
              </div>
            </div>

            {/* Widgets Kanan: Status Tracer Study & Agenda Terdekat */}
            <div className="space-y-4 md:space-y-6">
              {/* Tracer Study Breakdown Widget */}
              <div className="bg-white p-4 md:p-5 rounded-xl md:rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                <div className="flex justify-between items-center gap-2">
                  <h4 className="font-extrabold text-xs md:text-sm text-slate-900">
                    Status Alumni Tracer Study
                  </h4>
                  <span className="text-[9px] md:text-[10px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded flex items-center gap-1 whitespace-nowrap">
                    <Globe className="w-3 h-3" /> Live API
                  </span>
                </div>

                <div className="space-y-2.5 text-[10px] md:text-xs">
                  {[
                    { label: 'Bekerja', count: tracerStats.bekerja, color: 'bg-emerald-500' },
                    { label: 'Wirausaha', count: tracerStats.wirausaha, color: 'bg-blue-600' },
                    { label: 'Melanjutkan Studi', count: tracerStats.studi, color: 'bg-purple-500' },
                    { label: 'Mencari Kerja', count: tracerStats.mencari, color: 'bg-amber-500' }
                  ].map((row) => {
                    const pct = tracerStats.total
                      ? Math.round((row.count / tracerStats.total) * 100)
                      : 0;
                    return (
                      <div key={row.label}>
                        <div className="flex justify-between font-semibold mb-1">
                          <span className="text-slate-600">{row.label}</span>
                          <span className="text-slate-800">
                            {row.count} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-1.5 md:h-2 rounded-full overflow-hidden">
                          <div
                            className={`${row.color} h-full rounded-full transition-all duration-500`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p className="text-[10px] text-slate-400">
                  Sinkron terakhir: {lastSynced}
                </p>

                <button
                  type="button"
                  disabled={isSyncingTracer}
                  onClick={() => fetchTracerOnly(true)}
                  className="w-full bg-blue-50 hover:bg-blue-100 disabled:opacity-60 text-blue-700 py-2 rounded-lg md:rounded-xl text-[10px] md:text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingTracer ? 'animate-spin' : ''}`} />
                  <span>{isSyncingTracer ? 'Menarik Data...' : 'Sinkronisasi Data API'}</span>
                </button>
              </div>

              {/* Agenda Terdekat Widget (live dari /api/agenda) */}
              <div className="bg-white p-4 md:p-5 rounded-xl md:rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                <div className="flex justify-between items-center gap-2">
                  <h4 className="font-extrabold text-xs md:text-sm text-slate-900">
                    Agenda &amp; Event Terdekat
                  </h4>
                  <span className="text-[9px] md:text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded flex items-center gap-1 whitespace-nowrap">
                    <Sparkles className="w-3 h-3" /> {agendaStats.utama} Utama
                  </span>
                </div>

                <div className="space-y-2 md:space-y-2.5">
                  {isLoading ? (
                    <p className="text-[11px] text-slate-400 py-4 text-center">
                      Memuat agenda karier...
                    </p>
                  ) : upcomingAgenda.length > 0 ? (
                    upcomingAgenda.map((item) => (
                      <Link
                        key={item.id}
                        to="/admin/agenda"
                        className="block p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/60 border border-transparent hover:border-blue-100 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {isFeaturedItem(item) && (
                              <span className="inline-flex items-center gap-0.5 bg-yellow-100 text-yellow-800 border border-yellow-300 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full shrink-0">
                                <Sparkles className="w-2.5 h-2.5" /> Utama
                              </span>
                            )}
                            <span
                              className={`border text-[9px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap ${getAgendaStatusBadge(
                                item.status
                              )}`}
                            >
                              {item.status}
                            </span>
                          </div>
                          <span className="text-[9px] font-mono text-slate-400 shrink-0">
                            #{item.id}
                          </span>
                        </div>
                        <p className="font-bold text-[11px] md:text-xs text-slate-900 line-clamp-1">
                          {item.judul}
                        </p>
                        <p className="text-[9px] md:text-[10px] text-slate-500 mt-0.5 flex items-center gap-1 truncate">
                          <Calendar className="w-3 h-3 text-blue-600 shrink-0" />
                          <span className="truncate">
                            {item.tanggal} • {item.lokasi}
                          </span>
                        </p>
                      </Link>
                    ))
                  ) : (
                    <p className="text-[11px] text-slate-400 py-4 text-center">
                      Belum ada agenda tersimpan.
                    </p>
                  )}
                </div>

                <Link
                  to="/admin/agenda"
                  className="w-full pt-1 text-[11px] font-bold text-[#1b439c] hover:text-blue-700 flex items-center justify-center gap-1"
                >
                  <span>Kelola Semua Agenda</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom Section: Fakta Institusi Polibatam (sesuai LandingPage.jsx) */}
          <div className="bg-white p-4 md:p-6 rounded-xl md:rounded-2xl border border-slate-200/80 shadow-sm space-y-4 mb-6">
            <div>
              <span className="text-[9px] md:text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-full uppercase">
                SINKRON DENGAN LANDING PAGE
              </span>
              <h3 className="text-sm md:text-base font-extrabold text-slate-900 mt-2">
                Ringkasan Fakta Institusi Polibatam
              </h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {FAKTA_INSTITUSI.map((fact) => {
                const Icon = fact.icon;
                return (
                  <div
                    key={fact.label}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-2.5"
                  >
                    <div className="p-2 bg-white text-[#1b439c] rounded-lg border border-slate-200/70 shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm md:text-base font-black text-slate-900 leading-tight">
                        {fact.value}
                      </p>
                      <p className="text-[10px] md:text-[11px] font-semibold text-slate-600 truncate">
                        {fact.label}
                      </p>
                      <p className="text-[9px] text-slate-400 truncate mt-0.5">
                        {fact.note}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}