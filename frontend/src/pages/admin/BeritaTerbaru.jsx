import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Header from '../../Admin/Header';
import Sidebar from '../../Admin/Sidebar';
import { API_BASE_URL } from '../../config/api';
import {
  Newspaper,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Trash2,
  X,
  AlertCircle,
  MapPin,
  Calendar,
  Clock,
  Users,
  User,
  RefreshCw,
  CheckCircle2,
  Sparkles,
  FileCheck2,
  Upload,
  Image as ImageIcon,
  Link2,
  Tag,
} from 'lucide-react';

const SERVER_URL = API_BASE_URL.replace(/\/+$/, '').replace(/\/api$/, '');
const BERITA_API_URL = `${SERVER_URL}/api/berita`;
const AGENDA_API_URL = `${SERVER_URL}/api/agenda`;

const KATEGORI_DEFAULT = [
  'Job Fair & Campus Hiring',
  'Workshop & Pelatihan',
  'Kegiatan Alumni',
  'Pengumuman Rekrutmen',
];

const getTodayStr = () => new Date().toISOString().split('T')[0];

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const getBeritaImageUrl = (gambar) => {
  if (!gambar) return '';
  const trimmed = String(gambar).trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) return `${SERVER_URL}${trimmed}`;
  return `${SERVER_URL}/uploads/berita/${trimmed}`;
};

const formatTanggalIndo = (dateStr) => {
  if (!dateStr) return '-';
  const clean = String(dateStr).trim();
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!isoMatch) return clean;
  const bulan = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const [, year, month, day] = isoMatch;
  const monthIdx = parseInt(month, 10) - 1;
  if (monthIdx < 0 || monthIdx > 11) return clean;
  return `${parseInt(day, 10)} ${bulan[monthIdx]} ${year}`;
};

const getEmptyForm = () => ({
  id_berita: null,
  id_agenda: '',
  judul: '',
  kategori: KATEGORI_DEFAULT[0],
  ringkasan: '',
  isi_berita: '',
  gambar: '',
  lokasi_kegiatan: '',
  tanggal_kegiatan: '',
  jumlah_peserta: '',
  penulis: 'Humas CDC Polibatam',
  tanggal_publikasi: getTodayStr(),
  status: 'Published',
});

function MediaThumbnail({ gambar, alt, className = 'w-12 h-12' }) {
  const [imgError, setImgError] = useState(false);
  const src = getBeritaImageUrl(gambar);

  useEffect(() => {
    setImgError(false);
  }, [gambar]);

  if (!src || imgError) {
    return (
      <div
        className={`${className} rounded-xl border border-blue-100 bg-blue-50 text-[#1b439c] flex items-center justify-center shrink-0`}
      >
        <Newspaper className="w-5 h-5" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setImgError(true)}
      className={`${className} rounded-xl border border-slate-200 object-cover shrink-0 bg-slate-100`}
    />
  );
}

export default function BeritaTerbaru() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Data & Status API
  const [beritaData, setBeritaData] = useState([]);
  const [agendaSelesai, setAgendaSelesai] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [notice, setNotice] = useState('');

  // Filter, Sort & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [sortOrder, setSortOrder] = useState('terbaru');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Modals
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedBerita, setSelectedBerita] = useState(null);
  const [detailImgError, setDetailImgError] = useState(false);

  // Form & Foto Dokumentasi
  const [formData, setFormData] = useState(getEmptyForm);
  const [gambarMode, setGambarMode] = useState('upload');
  const [gambarFile, setGambarFile] = useState(null);
  const [gambarPreview, setGambarPreview] = useState('');
  const [hapusGambar, setHapusGambar] = useState(false);
  const fileInputRef = useRef(null);

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  useEffect(() => {
    if (!gambarFile) {
      setGambarPreview('');
      return undefined;
    }
    const objectUrl = URL.createObjectURL(gambarFile);
    setGambarPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [gambarFile]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape' || isSubmitting) return;
      if (isDeleteOpen) setIsDeleteOpen(false);
      else if (isDetailOpen) setIsDetailOpen(false);
      else if (isAddEditOpen) setIsAddEditOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAddEditOpen, isDetailOpen, isDeleteOpen, isSubmitting]);

  const fetchFallbackAgendaSelesai = useCallback(async (loadedBerita = []) => {
    try {
      const res = await fetch(AGENDA_API_URL, { cache: 'no-store' });
      if (!res.ok) return [];
      const allAgenda = await res.json();
      const rows = Array.isArray(allAgenda) ? allAgenda : allAgenda?.data ?? [];
      return rows
        .filter((a) => String(a.status || '').trim().toLowerCase() === 'selesai')
        .map((a) => ({
          ...a,
          jumlah_berita: loadedBerita.filter((b) => String(b.id_agenda) === String(a.id)).length,
        }))
        .sort((a, b) => Number(b.id) - Number(a.id));
    } catch {
      return [];
    }
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');
    const headers = getAuthHeaders();

    try {
      const [beritaRes, agendaRes] = await Promise.all([
        fetch(BERITA_API_URL, { headers, cache: 'no-store' }),
        fetch(`${BERITA_API_URL}/agenda-selesai`, { headers, cache: 'no-store' }),
      ]);

      if (!beritaRes.ok) {
        const fallbackAgenda = await fetchFallbackAgendaSelesai([]);
        setAgendaSelesai(fallbackAgenda);
        setBeritaData([]);
        throw new Error(
          `HTTP ${beritaRes.status}: Gagal memuat data berita terbaru. Pastikan server backend (localhost:5050) sudah di-restart agar route /api/berita aktif.`
        );
      }

      const beritaJson = await beritaRes.json();
      const loadedBerita = Array.isArray(beritaJson) ? beritaJson : beritaJson?.data ?? [];
      setBeritaData(loadedBerita);

      if (agendaRes.ok) {
        const agendaJson = await agendaRes.json();
        setAgendaSelesai(Array.isArray(agendaJson) ? agendaJson : agendaJson?.data ?? []);
      } else {
        const fallbackAgenda = await fetchFallbackAgendaSelesai(loadedBerita);
        setAgendaSelesai(fallbackAgenda);
      }
    } catch (error) {
      console.error('Error fetchData BeritaTerbaru:', error);
      setFetchError(
        error.message || `Gagal terhubung ke server backend (${BERITA_API_URL}).`
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchFallbackAgendaSelesai]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Daftar agenda selesai yang belum memiliki berita liputan
  const pendingAgendaList = useMemo(
    () => agendaSelesai.filter((a) => Number(a.jumlah_berita || 0) === 0),
    [agendaSelesai]
  );

  // Daftar kategori dinamis
  const kategoriOptions = useMemo(() => {
    const dynamic = [
      ...beritaData.map((b) => b.kategori),
      ...agendaSelesai.map((a) => a.kategori),
    ].filter(Boolean);
    return [...new Set([...KATEGORI_DEFAULT, ...dynamic])];
  }, [beritaData, agendaSelesai]);

  // Statistik 4 kartu atas
  const stats = useMemo(() => {
    const total = beritaData.length;
    const published = beritaData.filter((b) => b.status === 'Published').length;
    const pembaca = beritaData.reduce((acc, b) => acc + Number(b.pembaca || 0), 0);
    return {
      total,
      published,
      pending: pendingAgendaList.length,
      pembaca,
    };
  }, [beritaData, pendingAgendaList]);

  // Filter & Sorting
  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = beritaData.filter((item) => {
      const matchSearch =
        !q ||
        (item.judul || '').toLowerCase().includes(q) ||
        (item.ringkasan || '').toLowerCase().includes(q) ||
        (item.kategori || '').toLowerCase().includes(q) ||
        (item.penulis || '').toLowerCase().includes(q) ||
        (item.lokasi_kegiatan || '').toLowerCase().includes(q) ||
        (item.judul_agenda_asal || '').toLowerCase().includes(q);

      const matchKategori =
        kategoriFilter === 'Semua' ? true : item.kategori === kategoriFilter;
      const matchStatus =
        statusFilter === 'Semua' ? true : item.status === statusFilter;

      return matchSearch && matchKategori && matchStatus;
    });

    if (sortOrder === 'terlama') {
      return [...list].sort(
        (a, b) =>
          String(a.tanggal_publikasi || '').localeCompare(String(b.tanggal_publikasi || '')) ||
          Number(a.id_berita) - Number(b.id_berita)
      );
    }
    if (sortOrder === 'pembaca') {
      return [...list].sort((a, b) => Number(b.pembaca || 0) - Number(a.pembaca || 0));
    }
    if (sortOrder === 'judul') {
      return [...list].sort((a, b) =>
        String(a.judul || '').localeCompare(String(b.judul || ''))
      );
    }
    return [...list].sort(
      (a, b) =>
        String(b.tanggal_publikasi || '').localeCompare(String(a.tanggal_publikasi || '')) ||
        Number(b.id_berita) - Number(a.id_berita)
    );
  }, [beritaData, searchQuery, kategoriFilter, statusFilter, sortOrder]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const safePage = Math.min(currentPage, totalPages);

  const paginatedData = useMemo(() => {
    const start = (safePage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, safePage, itemsPerPage]);

  // Badge styling
  const getKategoriBadgeClass = (kategori) => {
    const styles = {
      'Job Fair & Campus Hiring': 'bg-blue-50 text-blue-700 border-blue-200',
      'Workshop & Pelatihan': 'bg-indigo-50 text-indigo-700 border-indigo-200',
      'Kegiatan Alumni': 'bg-purple-50 text-purple-700 border-purple-200',
      'Pengumuman Rekrutmen': 'bg-orange-50 text-orange-700 border-orange-200',
    };
    return styles[kategori] || 'bg-slate-100 text-slate-600 border-slate-200';
  };

  const getStatusBadge = (status) => {
    if (status === 'Published') {
      return (
        <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-600 border border-emerald-200 font-bold text-[10px] px-2.5 py-0.5 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Published
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-600 border border-slate-200 font-bold text-[10px] px-2.5 py-0.5 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
        Draft
      </span>
    );
  };

  // Handlers Foto
  const resetFotoState = () => {
    setGambarFile(null);
    setHapusGambar(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      alert('Format foto harus JPG, JPEG, PNG, WEBP, atau GIF.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('Ukuran foto maksimal 5 MB.');
      e.target.value = '';
      return;
    }

    setGambarFile(file);
    setHapusGambar(false);
  };

  const handleRemoveFormFoto = () => {
    resetFotoState();
    setHapusGambar(true);
    setFormData((prev) => ({ ...prev, gambar: '' }));
  };

  // Handlers Modal CRUD
  const handleOpenAddModal = (agenda = null) => {
    setIsEditMode(false);
    resetFotoState();

    if (agenda) {
      const agendaGambar = String(agenda.gambar || '').trim();
      const isUrl = /^https?:\/\//i.test(agendaGambar);
      setGambarMode(isUrl ? 'url' : 'upload');

      setFormData({
        ...getEmptyForm(),
        id_agenda: String(agenda.id),
        judul: `Liputan: ${agenda.judul}`,
        kategori: agenda.kategori || KATEGORI_DEFAULT[0],
        lokasi_kegiatan: agenda.lokasi || '',
        tanggal_kegiatan: agenda.tanggal || '',
        gambar: agendaGambar,
        ringkasan: `Kegiatan ${agenda.judul} telah selesai dilaksanakan pada ${formatTanggalIndo(
          agenda.tanggal
        )}${agenda.lokasi ? ` di ${agenda.lokasi}` : ''}.`,
      });
    } else {
      setGambarMode('upload');
      setFormData(getEmptyForm());
    }

    setIsAddEditOpen(true);
  };

  const handleSelectAgendaChange = (e) => {
    const val = e.target.value;
    if (!val) {
      setFormData((prev) => ({ ...prev, id_agenda: '' }));
      return;
    }

    const picked = agendaSelesai.find((a) => String(a.id) === val);
    const agendaGambar = String(picked?.gambar || '').trim();

    if (agendaGambar && !gambarFile) {
      setHapusGambar(false);
      setGambarMode(/^https?:\/\//i.test(agendaGambar) ? 'url' : 'upload');
    }

    setFormData((prev) => ({
      ...prev,
      id_agenda: val,
      judul:
        !isEditMode && !prev.judul.trim() && picked ? `Liputan: ${picked.judul}` : prev.judul,
      kategori: picked?.kategori || prev.kategori,
      lokasi_kegiatan: picked?.lokasi || prev.lokasi_kegiatan,
      tanggal_kegiatan: picked?.tanggal || prev.tanggal_kegiatan,
      gambar: !gambarFile && agendaGambar ? agendaGambar : prev.gambar,
      ringkasan:
        !isEditMode && !prev.ringkasan.trim() && picked
          ? `Kegiatan ${picked.judul} telah selesai dilaksanakan pada ${formatTanggalIndo(
              picked.tanggal
            )}${picked.lokasi ? ` di ${picked.lokasi}` : ''}.`
          : prev.ringkasan,
    }));
  };

  const handleOpenEditModal = (item) => {
    setIsEditMode(true);
    resetFotoState();
    const existingGambar = String(item.gambar || '').trim();
    setGambarMode(/^https?:\/\//i.test(existingGambar) ? 'url' : 'upload');

    setFormData({
      id_berita: item.id_berita,
      id_agenda: item.id_agenda ? String(item.id_agenda) : '',
      judul: item.judul || '',
      kategori: item.kategori || KATEGORI_DEFAULT[0],
      ringkasan: item.ringkasan || '',
      isi_berita: item.isi_berita || '',
      gambar: existingGambar,
      lokasi_kegiatan: item.lokasi_kegiatan || '',
      tanggal_kegiatan: item.tanggal_kegiatan || '',
      jumlah_peserta:
        item.jumlah_peserta !== null && item.jumlah_peserta !== undefined
          ? String(item.jumlah_peserta)
          : '',
      penulis: item.penulis || 'Humas CDC Polibatam',
      tanggal_publikasi: item.tanggal_publikasi
        ? String(item.tanggal_publikasi).slice(0, 10)
        : getTodayStr(),
      status: item.status || 'Published',
    });

    setIsAddEditOpen(true);
  };

  const handleOpenDetailModal = (item) => {
    setSelectedBerita(item);
    setDetailImgError(false);
    setIsDetailOpen(true);
  };

  const handleOpenDeleteModal = (item) => {
    setSelectedBerita(item);
    setIsDeleteOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === 'gambar' && value.trim()) setHapusGambar(false);
  };

  const handleDeleteDetailFoto = async (item) => {
    if (!item?.gambar) return;
    if (!window.confirm(`Hapus foto dokumentasi dari berita "${item.judul}"?`)) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`${BERITA_API_URL}/${item.id_berita}/gambar`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(result.message || `Gagal menghapus foto (HTTP ${res.status})`);
        return;
      }

      const updated = result.data || { ...item, gambar: null };
      setBeritaData((prev) =>
        prev.map((row) => (row.id_berita === item.id_berita ? updated : row))
      );
      setSelectedBerita(updated);
      setDetailImgError(false);
      showNotice('Foto dokumentasi berhasil dihapus.');
    } catch (error) {
      alert(`Terjadi kesalahan koneksi ke server backend (${BERITA_API_URL}).`);
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const fd = new FormData();
    fd.append('id_agenda', formData.id_agenda);
    fd.append('judul', formData.judul.trim());
    fd.append('kategori', formData.kategori);
    fd.append('ringkasan', formData.ringkasan.trim());
    fd.append('isi_berita', formData.isi_berita.trim());
    fd.append('lokasi_kegiatan', formData.lokasi_kegiatan.trim());
    fd.append('tanggal_kegiatan', formData.tanggal_kegiatan.trim());
    fd.append('jumlah_peserta', formData.jumlah_peserta);
    fd.append('penulis', formData.penulis.trim() || 'Humas CDC Polibatam');
    fd.append('tanggal_publikasi', String(formData.tanggal_publikasi || getTodayStr()).slice(0, 10));
    fd.append('status', formData.status || 'Published');

    if (gambarFile) {
      fd.append('gambar_file', gambarFile);
    } else if (hapusGambar) {
      fd.append('hapus_gambar', 'true');
    } else {
      fd.append('gambar', formData.gambar.trim());
    }

    try {
      const url = isEditMode ? `${BERITA_API_URL}/${formData.id_berita}` : BERITA_API_URL;
      const method = isEditMode ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: fd,
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(result.message || result.error || `Gagal menyimpan berita (HTTP ${res.status})`);
        return;
      }

      await fetchData();
      window.dispatchEvent(new Event('cdc-data-updated'));
      resetFotoState();
      setIsAddEditOpen(false);
      showNotice(
        isEditMode
          ? 'Berita terbaru berhasil diperbarui.'
          : 'Berita terbaru berhasil dipublikasikan.'
      );
    } catch (error) {
      alert(`Terjadi kesalahan koneksi ke server backend (${BERITA_API_URL}).`);
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedBerita) return;
    setIsSubmitting(true);

    try {
      const res = await fetch(`${BERITA_API_URL}/${selectedBerita.id_berita}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(result.message || result.error || `Gagal menghapus berita (HTTP ${res.status})`);
        return;
      }

      await fetchData();
      window.dispatchEvent(new Event('cdc-data-updated'));
      setIsDeleteOpen(false);
      setSelectedBerita(null);
      showNotice('Berita terbaru berhasil dihapus.');
    } catch (error) {
      alert(`Terjadi kesalahan koneksi ke server backend (${BERITA_API_URL}).`);
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeModalPreview =
    gambarPreview || (!hapusGambar ? getBeritaImageUrl(formData.gambar) : '');

  const selectedAgendaObj = useMemo(
    () => agendaSelesai.find((a) => String(a.id) === String(formData.id_agenda)) || null,
    [agendaSelesai, formData.id_agenda]
  );

  const isUsingAgendaImage = Boolean(
    !gambarFile &&
      !hapusGambar &&
      selectedAgendaObj?.gambar &&
      String(formData.gambar || '').trim() === String(selectedAgendaObj.gambar).trim()
  );

  return (
    <div className="flex flex-col h-screen bg-slate-50 font-sans text-slate-800 overflow-hidden">
      <Header onMenuClick={() => setIsSidebarOpen(true)} />

      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

        <main className="flex-1 p-4 md:p-6 space-y-4 md:space-y-6 overflow-y-auto h-full w-full">
          {/* Header Info & Tombol Tambah */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <p className="text-[10px] md:text-xs font-semibold text-slate-400">
                CDC Polibatam / Dokumentasi &amp; Publikasi /{' '}
                <span className="text-blue-600">Berita Terbaru</span>
              </p>
              <h1 className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                Berita Terbaru &amp; Liputan Kegiatan
              </h1>
              <p className="text-[11px] md:text-xs text-slate-500">
                Kelola dokumentasi dan rangkuman berita turunan dari Agenda Karier yang telah selesai dilaksanakan.
              </p>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={fetchData}
                title="Muat Ulang Data"
                className="p-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => handleOpenAddModal(null)}
                className="flex-1 sm:flex-none justify-center bg-[#1b439c] hover:bg-blue-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 shadow-sm transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Berita</span>
              </button>
            </div>
          </div>

          {/* Notifikasi Sukses / Error */}
          {notice && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {fetchError && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>{fetchError}</span>
              </div>
              <button
                type="button"
                onClick={fetchData}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-[11px] self-start sm:self-auto cursor-pointer shrink-0"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* 4 Kartu Statistik */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  TOTAL BERITA
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {stats.total}{' '}
                  <span className="text-xs font-normal text-slate-500">Liputan</span>
                </p>
                <p className="text-[10px] font-semibold text-blue-600 mt-1.5">
                  Arsip kegiatan CDC Polibatam
                </p>
              </div>
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
                <Newspaper className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  DIPUBLIKASIKAN
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {stats.published}{' '}
                  <span className="text-xs font-normal text-slate-500">Aktif</span>
                </p>
                <p className="text-[10px] font-semibold text-emerald-600 mt-1.5">
                  Tampil di portal publik
                </p>
              </div>
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  AGENDA MENUNGGU BERITA
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {stats.pending}{' '}
                  <span className="text-xs font-normal text-slate-500">Agenda Selesai</span>
                </p>
                <p className="text-[10px] font-semibold text-amber-600 mt-1.5">
                  Belum ada rangkuman liputan
                </p>
              </div>
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
                <Clock className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  TOTAL PEMBACA
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {stats.pembaca.toLocaleString('id-ID')}
                </p>
                <p className="text-[10px] font-medium text-slate-400 mt-1.5">
                  Tayangan berita &amp; liputan
                </p>
              </div>
              <div className="p-2.5 bg-purple-50 text-purple-600 rounded-lg">
                <Eye className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Panel Agenda Selesai Menunggu Berita */}
          {pendingAgendaList.length > 0 && (
            <div className="bg-white rounded-2xl border border-blue-200/80 shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-blue-50/70 border-b border-blue-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#1b439c]" />
                  <h2 className="text-xs md:text-sm font-extrabold text-slate-900">
                    Agenda Karier Selesai Menunggu Berita ({pendingAgendaList.length})
                  </h2>
                </div>
                <span className="text-[10px] font-semibold text-blue-700">
                  Klik &ldquo;Buat Berita&rdquo; untuk menarik judul, jadwal, lokasi, dan foto otomatis
                </span>
              </div>

              <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {pendingAgendaList.map((agenda) => (
                  <div
                    key={agenda.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-blue-50/40 hover:border-blue-200 transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <MediaThumbnail
                        gambar={agenda.gambar}
                        alt={agenda.judul}
                        className="w-14 h-14"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                            Selesai • #{agenda.id}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 truncate">
                            {agenda.kategori}
                          </span>
                        </div>
                        <h3 className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">
                          {agenda.judul}
                        </h3>
                        <div className="mt-1.5 space-y-0.5 text-[10px] text-slate-500">
                          <p className="flex items-center gap-1 truncate">
                            <Calendar className="w-3 h-3 text-blue-600 shrink-0" />
                            <span>{formatTanggalIndo(agenda.tanggal)}</span>
                          </p>
                          <p className="flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                            <span className="truncate">{agenda.lokasi || '-'}</span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenAddModal(agenda)}
                      className="w-full py-2 bg-[#1b439c] hover:bg-blue-800 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      <span>Buat Berita dari Agenda Ini</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search & Filter Bar */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari judul berita, lokasi, penulis, atau agenda asal..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto">
              <select
                value={kategoriFilter}
                onChange={(e) => {
                  setKategoriFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-auto bg-slate-50 border border-slate-100 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Semua">Semua Kategori</option>
                {kategoriOptions.map((kat) => (
                  <option key={kat} value={kat}>
                    {kat}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-auto bg-slate-50 border border-slate-100 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Semua">Semua Status</option>
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
              </select>

              <select
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-auto bg-slate-50 border border-slate-100 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="terbaru">Terbaru</option>
                <option value="terlama">Terlama</option>
                <option value="pembaca">Pembaca Terbanyak</option>
                <option value="judul">Judul (A - Z)</option>
              </select>
            </div>
          </div>

          {/* Tabel Daftar Berita */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[780px]">
                <thead className="bg-slate-50/70 text-slate-400 font-bold uppercase border-b border-slate-100">
                  <tr>
                    <th className="p-4 w-[38%]">BERITA &amp; AGENDA ASAL</th>
                    <th className="p-4 w-[18%]">KATEGORI &amp; PESERTA</th>
                    <th className="p-4 w-[20%]">PELAKSANAAN &amp; PUBLIKASI</th>
                    <th className="p-4 text-center">STATUS</th>
                    <th className="p-4 text-center">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {isLoading ? (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-slate-400">
                        Memuat data berita terbaru dari database...
                      </td>
                    </tr>
                  ) : paginatedData.length > 0 ? (
                    paginatedData.map((item) => (
                      <tr key={item.id_berita} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-4">
                          <div className="flex items-start gap-3">
                            <MediaThumbnail gambar={item.gambar} alt={item.judul} />
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 text-xs md:text-sm leading-snug line-clamp-2">
                                {item.judul}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                {item.id_agenda ? (
                                  <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-bold px-2 py-0.5 rounded-full">
                                    <FileCheck2 className="w-2.5 h-2.5" />
                                    Agenda #{item.id_agenda}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center bg-slate-100 text-slate-500 text-[9px] font-semibold px-2 py-0.5 rounded-full">
                                    Berita Umum
                                  </span>
                                )}
                                <span className="text-[10px] text-slate-400">
                                  {Number(item.pembaca || 0).toLocaleString('id-ID')} pembaca
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <span
                            className={`inline-block border font-bold text-[10px] px-2.5 py-0.5 rounded-lg ${getKategoriBadgeClass(
                              item.kategori
                            )}`}
                          >
                            {item.kategori}
                          </span>
                          <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {item.jumlah_peserta !== null && item.jumlah_peserta !== undefined
                              ? `${item.jumlah_peserta} peserta`
                              : '-'}
                          </p>
                        </td>
                        <td className="p-4">
                          <p
                            className="font-bold text-slate-800 truncate max-w-[180px]"
                            title={item.lokasi_kegiatan || ''}
                          >
                            {item.lokasi_kegiatan || '-'}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            Kegiatan: {formatTanggalIndo(item.tanggal_kegiatan)}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Publikasi: {formatTanggalIndo(item.tanggal_publikasi)}
                          </p>
                        </td>
                        <td className="p-4 text-center">{getStatusBadge(item.status)}</td>
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              title="Lihat Detail Berita"
                              onClick={() => handleOpenDetailModal(item)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Edit Berita"
                              onClick={() => handleOpenEditModal(item)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Hapus Berita"
                              onClick={() => handleOpenDeleteModal(item)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-slate-400">
                        {fetchError
                          ? 'Endpoint /api/berita belum merespons. Restart server backend (localhost:5050) lalu klik Coba Lagi.'
                          : 'Belum ada berita terbaru. Pilih salah satu agenda selesai di atas atau klik "Tambah Berita".'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Pagination */}
            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-3">
              <p>
                Menampilkan{' '}
                <span className="font-bold text-slate-800">
                  {filteredData.length > 0 ? (safePage - 1) * itemsPerPage + 1 : 0} -{' '}
                  {Math.min(safePage * itemsPerPage, filteredData.length)}
                </span>{' '}
                dari <span className="font-bold text-slate-800">{filteredData.length}</span> berita
              </p>

              <div className="flex items-center space-x-2">
                <span>Baris per halaman:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-slate-100 border-none rounded-lg px-2 py-1 font-bold text-slate-800 focus:outline-none cursor-pointer"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>

                <div className="flex items-center space-x-1 pl-4">
                  <button
                    type="button"
                    disabled={safePage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-semibold text-slate-700">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ==================== MODAL TAMBAH / EDIT BERITA ==================== */}
      {isAddEditOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="text-base md:text-lg font-black text-slate-900">
                  {isEditMode ? 'Edit Berita Terbaru' : 'Tambah Berita Terbaru'}
                </h3>
                <p className="text-[11px] md:text-xs text-slate-500">
                  {isEditMode
                    ? `ID Berita: #${formData.id_berita}`
                    : 'Dokumentasikan kegiatan dari agenda karier yang sudah selesai'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEditOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="p-4 md:p-6 overflow-y-auto space-y-4 flex-1 text-xs"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2 p-3 bg-indigo-50/60 border border-indigo-100 rounded-xl space-y-1.5">
                  <label className="block font-bold text-indigo-900">
                    Turunan dari Agenda Karier (Khusus Status Selesai)
                  </label>
                  <select
                    name="id_agenda"
                    value={formData.id_agenda}
                    onChange={handleSelectAgendaChange}
                    className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    <option value="">-- Tanpa Tautan Agenda (Berita Umum) --</option>
                    {agendaSelesai.map((a) => (
                      <option key={a.id} value={String(a.id)}>
                        #{a.id} — {a.judul} ({formatTanggalIndo(a.tanggal)})
                        {Number(a.jumlah_berita || 0) > 0 && String(a.id) !== formData.id_agenda
                          ? ' [Sudah ada berita]'
                          : ''}
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-indigo-700/80">
                    Memilih agenda selesai akan menarik otomatis judul, kategori, lokasi, tanggal, dan foto bawaannya.
                  </p>
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Judul Berita <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="judul"
                    required
                    placeholder="Contoh: Liputan Job Fair Polibatam 2026 Diikuti Ratusan Mahasiswa"
                    value={formData.judul}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kategori <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="kategori"
                    required
                    value={formData.kategori}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    {kategoriOptions.map((kat) => (
                      <option key={kat} value={kat}>
                        {kat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Status Publikasi <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="status"
                    required
                    value={formData.status}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    <option value="Published">Published</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tanggal Pelaksanaan Kegiatan
                  </label>
                  <input
                    type="text"
                    name="tanggal_kegiatan"
                    placeholder="Contoh: 05 Desember 2026"
                    value={formData.tanggal_kegiatan}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Lokasi Kegiatan
                  </label>
                  <input
                    type="text"
                    name="lokasi_kegiatan"
                    placeholder="Contoh: Auditorium Polibatam"
                    value={formData.lokasi_kegiatan}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Jumlah Peserta (Opsional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    name="jumlah_peserta"
                    placeholder="Contoh: 180"
                    value={formData.jumlah_peserta}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tanggal Publikasi Berita <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="tanggal_publikasi"
                    required
                    value={formData.tanggal_publikasi}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Penulis / Tim Liputan <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="penulis"
                    required
                    value={formData.penulis}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Upload / URL Foto Dokumentasi (Opsional) */}
                <div className="md:col-span-2 space-y-2.5 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="font-bold text-slate-700 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-blue-600" />
                      <span>Foto Dokumentasi Utama</span>
                      <span className="text-[10px] font-medium text-slate-400">(Opsional)</span>
                    </label>
                    <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setGambarMode('upload')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                          gambarMode === 'upload'
                            ? 'bg-[#1b439c] text-white'
                            : 'text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        <Upload className="w-3 h-3" /> Upload File
                      </button>
                      <button
                        type="button"
                        onClick={() => setGambarMode('url')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                          gambarMode === 'url'
                            ? 'bg-[#1b439c] text-white'
                            : 'text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        <Link2 className="w-3 h-3" /> Link URL
                      </button>
                    </div>
                  </div>

                  {gambarMode === 'upload' ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2.5 bg-white hover:bg-blue-50 text-blue-700 border border-dashed border-blue-300 rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>
                          {gambarFile || activeModalPreview
                            ? 'Ganti Foto Dokumentasi'
                            : 'Pilih Foto dari Perangkat'}
                        </span>
                      </button>
                      <span className="text-[11px] text-slate-500">
                        {gambarFile
                          ? `${gambarFile.name} (${(gambarFile.size / 1024).toFixed(0)} KB)`
                          : 'Format: JPG, PNG, WEBP, GIF (Maks. 5 MB)'}
                      </span>
                    </div>
                  ) : (
                    <input
                      type="text"
                      name="gambar"
                      placeholder="https://..."
                      value={formData.gambar}
                      onChange={(e) => {
                        setGambarFile(null);
                        handleFormChange(e);
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  )}

                  {activeModalPreview && (
                    <div className="mt-1 space-y-2">
                      <div className="relative inline-block">
                        <img
                          src={activeModalPreview}
                          alt="Pratinjau Dokumentasi"
                          className="h-36 w-auto max-w-full rounded-xl border border-slate-200 object-cover bg-white shadow-sm"
                        />
                        {isUsingAgendaImage && (
                          <span className="absolute top-2 left-2 bg-blue-900/85 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                            Foto bawaan agenda
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleRemoveFormFoto}
                          className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus Foto</span>
                        </button>
                        {isUsingAgendaImage && (
                          <span className="text-[10px] text-slate-500">
                            Otomatis ditarik dari agenda — tidak perlu upload ulang kecuali ingin diganti.
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Ringkasan Berita <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="ringkasan"
                    rows="2"
                    required
                    placeholder="Rangkuman singkat 1–3 kalimat untuk pratinjau kartu berita..."
                    value={formData.ringkasan}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Isi Lengkap Berita <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="isi_berita"
                    rows="6"
                    required
                    placeholder="Tuliskan jalannya kegiatan, narasumber, poin penting, dan antusiasme peserta..."
                    value={formData.isi_berita}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsAddEditOpen(false)}
                  className="px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#1b439c] hover:bg-blue-800 disabled:opacity-60 text-white font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  {isSubmitting
                    ? 'Menyimpan...'
                    : isEditMode
                    ? 'Simpan Perubahan'
                    : 'Publikasikan Berita'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL DETAIL BERITA ==================== */}
      {isDetailOpen && selectedBerita && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-start gap-3 bg-slate-50/50">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span
                    className={`border font-bold text-[10px] px-2 py-0.5 rounded-md ${getKategoriBadgeClass(
                      selectedBerita.kategori
                    )}`}
                  >
                    {selectedBerita.kategori}
                  </span>
                  {getStatusBadge(selectedBerita.status)}
                  {selectedBerita.id_agenda && (
                    <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[10px] px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                      <FileCheck2 className="w-3 h-3" />
                      Turunan Agenda #{selectedBerita.id_agenda}
                    </span>
                  )}
                </div>
                <h3 className="text-sm md:text-base font-black text-slate-900 leading-snug">
                  {selectedBerita.judul}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDetailOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 md:p-6 space-y-4 text-xs text-slate-700 max-h-[72vh] overflow-y-auto">
              {selectedBerita.gambar && !detailImgError && (
                <div className="space-y-2">
                  <img
                    src={getBeritaImageUrl(selectedBerita.gambar)}
                    alt={selectedBerita.judul}
                    onError={() => setDetailImgError(true)}
                    className="w-full max-h-64 object-cover rounded-xl border border-slate-200 bg-slate-100"
                  />
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="truncate flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 shrink-0" />
                      <span className="font-mono truncate">{selectedBerita.gambar}</span>
                    </span>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleDeleteDetailFoto(selectedBerita)}
                      className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Hapus Foto</span>
                    </button>
                  </div>
                </div>
              )}

              {selectedBerita.judul_agenda_asal && (
                <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-100 text-[11px] text-indigo-900">
                  <span className="font-bold">Agenda Asal:</span> {selectedBerita.judul_agenda_asal}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <span className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Calendar className="w-3 h-3" /> Kegiatan
                  </span>
                  <span className="font-bold text-slate-800 block mt-0.5">
                    {formatTanggalIndo(selectedBerita.tanggal_kegiatan)}
                  </span>
                </div>
                <div>
                  <span className="flex items-center gap-1 text-[10px] text-slate-400">
                    <MapPin className="w-3 h-3" /> Lokasi
                  </span>
                  <span className="font-bold text-slate-800 block mt-0.5 truncate">
                    {selectedBerita.lokasi_kegiatan || '-'}
                  </span>
                </div>
                <div>
                  <span className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Users className="w-3 h-3" /> Peserta
                  </span>
                  <span className="font-bold text-slate-800 block mt-0.5">
                    {selectedBerita.jumlah_peserta ?? '-'}
                  </span>
                </div>
                <div>
                  <span className="flex items-center gap-1 text-[10px] text-slate-400">
                    <User className="w-3 h-3" /> Penulis
                  </span>
                  <span className="font-bold text-slate-800 block mt-0.5 truncate">
                    {selectedBerita.penulis}
                  </span>
                </div>
              </div>

              <div>
                <p className="font-bold text-slate-900 mb-1">Ringkasan</p>
                <p className="text-slate-600 leading-relaxed bg-blue-50/40 p-3 rounded-xl border border-blue-100/60">
                  {selectedBerita.ringkasan}
                </p>
              </div>

              <div>
                <p className="font-bold text-slate-900 mb-1">Isi Lengkap Berita</p>
                <p className="text-slate-700 leading-relaxed whitespace-pre-line text-xs md:text-sm">
                  {selectedBerita.isi_berita}
                </p>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <button
                type="button"
                onClick={() => {
                  setIsDetailOpen(false);
                  handleOpenEditModal(selectedBerita);
                }}
                className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Berita</span>
              </button>
              <button
                type="button"
                onClick={() => setIsDetailOpen(false)}
                className="px-5 py-2 bg-[#1b439c] hover:bg-blue-800 text-white font-bold rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL HAPUS BERITA ==================== */}
      {isDeleteOpen && selectedBerita && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 text-center">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-black text-slate-900 mb-1">
              Hapus Berita Terbaru?
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Hapus berita <strong className="text-slate-800">{selectedBerita.judul}</strong>?
              File foto dokumentasi lokal juga akan ikut dihapus, sedangkan data agenda asalnya tetap aman.
            </p>

            <div className="flex items-center space-x-3 justify-center">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 w-full cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleDeleteConfirm}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 w-full shadow-sm cursor-pointer"
              >
                {isSubmitting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}