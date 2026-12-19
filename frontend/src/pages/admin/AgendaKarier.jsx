import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Header from '../../Admin/Header';
import Sidebar from '../../Admin/Sidebar';
import { API_BASE_URL } from '../../config/api';
import {
  Calendar, CalendarClock, Clock, Sparkles, Plus, Search,
  ChevronLeft, ChevronRight, Eye, Pencil, Trash2, X,
  AlertCircle, MapPin, Building2, ExternalLink, Tag,
  RefreshCw, CheckCircle2
} from 'lucide-react';

const API_URL = `${API_BASE_URL}/agenda`;

const KATEGORI_AGENDA = [
  'Job Fair & Campus Hiring',
  'Workshop & Pelatihan',
  'Kegiatan Alumni',
  'Pengumuman Rekrutmen',
];

const STATUS_AGENDA = ['Akan Datang', 'Berlangsung', 'Selesai'];

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1540317580384-e5d43616b9aa?q=80&w=2070&auto=format&fit=crop';

const emptyForm = {
  id: null,
  judul: '',
  kategori: 'Workshop & Pelatihan',
  tanggal: '',
  waktu: '08.00 - 16.00 WIB',
  lokasi: '',
  penyelenggara: 'CDC Politeknik Negeri Batam',
  gambar: '',
  ringkasan: '',
  deskripsi: '',
  tags: '',
  linkPendaftaran: '',
  isFeatured: false,
  status: 'Akan Datang',
};

const isFeaturedItem = (item) =>
  item?.isFeatured === 1 || item?.isFeatured === true || item?.isFeatured === '1';

const parseTags = (tagsStr) =>
  String(tagsStr || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

const getSafeExternalUrl = (url) => {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

export default function AgendaKarier() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Data & Status API
  const [agendaData, setAgendaData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [notice, setNotice] = useState('');

  // Checkbox State
  const [selectedItems, setSelectedItems] = useState([]);

  // Filter, Sort & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [sortOrder, setSortOrder] = useState('featured');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Modals
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedAgenda, setSelectedAgenda] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const showNotice = (message) => {
    setNotice(message);
    setTimeout(() => setNotice(''), 3500);
  };

  const fetchAgenda = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Gagal memuat data agenda.`);
      }
      const data = await response.json();
      setAgendaData(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetchAgenda:', error);
      setFetchError(
        error.message || 'Gagal terhubung ke server backend (port 5050).'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAgenda();
  }, [fetchAgenda]);

  // Statistik Kartu Ringkasan
  const stats = useMemo(() => {
    const total = agendaData.length;
    const akanDatang = agendaData.filter((d) => d.status === 'Akan Datang').length;
    const berlangsung = agendaData.filter((d) => d.status === 'Berlangsung').length;
    const utama = agendaData.filter(isFeaturedItem).length;
    return { total, akanDatang, berlangsung, utama };
  }, [agendaData]);

  // Filter & Sorting
  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = agendaData.filter((item) => {
      const matchSearch =
        !q ||
        (item.judul || '').toLowerCase().includes(q) ||
        (item.lokasi || '').toLowerCase().includes(q) ||
        (item.ringkasan || '').toLowerCase().includes(q) ||
        (item.penyelenggara || '').toLowerCase().includes(q) ||
        (item.tags || '').toLowerCase().includes(q) ||
        `#${item.id}`.includes(q);

      const matchKategori =
        kategoriFilter === 'Semua' ? true : item.kategori === kategoriFilter;

      const matchStatus =
        statusFilter === 'Semua' ? true : item.status === statusFilter;

      return matchSearch && matchKategori && matchStatus;
    });

    return [...filtered].sort((a, b) => {
      if (sortOrder === 'oldest') return Number(a.id) - Number(b.id);
      if (sortOrder === 'newest') return Number(b.id) - Number(a.id);
      const featDiff = (isFeaturedItem(b) ? 1 : 0) - (isFeaturedItem(a) ? 1 : 0);
      if (featDiff !== 0) return featDiff;
      return Number(b.id) - Number(a.id);
    });
  }, [agendaData, searchQuery, kategoriFilter, statusFilter, sortOrder]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const safePage = Math.min(currentPage, totalPages);

  const paginatedData = useMemo(() => {
    const start = (safePage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, safePage, itemsPerPage]);

  // Styling Badges
  const getStatusBadgeClass = (status) => {
    const styles = {
      'Akan Datang': 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Berlangsung: 'bg-amber-50 text-amber-700 border-amber-200',
      Selesai: 'bg-slate-100 text-slate-600 border-slate-200',
    };
    return styles[status] || 'bg-slate-100 text-slate-600 border-slate-200';
  };

  const getKategoriBadgeClass = (kategori) => {
    const styles = {
      'Job Fair & Campus Hiring': 'bg-blue-50 text-blue-700 border-blue-200',
      'Workshop & Pelatihan': 'bg-indigo-50 text-indigo-700 border-indigo-200',
      'Kegiatan Alumni': 'bg-purple-50 text-purple-700 border-purple-200',
      'Pengumuman Rekrutmen': 'bg-orange-50 text-orange-700 border-orange-200',
    };
    return styles[kategori] || 'bg-slate-100 text-slate-600 border-slate-200';
  };

  // Handlers Checkbox
  const handleSelect = (id) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const isAllPageSelected =
    paginatedData.length > 0 &&
    paginatedData.every((item) => selectedItems.includes(item.id));

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const pageIds = paginatedData.map((item) => item.id);
      setSelectedItems((prev) => [...new Set([...prev, ...pageIds])]);
    } else {
      const pageIds = new Set(paginatedData.map((item) => item.id));
      setSelectedItems((prev) => prev.filter((id) => !pageIds.has(id)));
    }
  };

  // Handlers Modal CRUD
  const handleOpenAddModal = () => {
    setIsEditMode(false);
    setFormData(emptyForm);
    setIsAddEditOpen(true);
  };

  const handleOpenEditModal = (item) => {
    setIsEditMode(true);
    setFormData({
      id: item.id,
      judul: item.judul || '',
      kategori: item.kategori || 'Workshop & Pelatihan',
      tanggal: item.tanggal || '',
      waktu: item.waktu || '08.00 - 16.00 WIB',
      lokasi: item.lokasi || '',
      penyelenggara: item.penyelenggara || 'CDC Politeknik Negeri Batam',
      gambar: item.gambar || '',
      ringkasan: item.ringkasan || '',
      deskripsi: item.deskripsi || '',
      tags: item.tags || '',
      linkPendaftaran: item.linkPendaftaran || '',
      isFeatured: isFeaturedItem(item),
      status: item.status || 'Akan Datang',
    });
    setIsAddEditOpen(true);
  };

  const handleOpenDetailModal = (item) => {
    setSelectedAgenda(item);
    setIsDetailOpen(true);
  };

  const handleOpenDeleteModal = (item) => {
    setSelectedAgenda(item);
    setIsDeleteOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      judul: formData.judul.trim(),
      kategori: formData.kategori || 'Workshop & Pelatihan',
      tanggal: formData.tanggal.trim(),
      waktu: formData.waktu.trim() || '08.00 - 16.00 WIB',
      lokasi: formData.lokasi.trim(),
      penyelenggara: formData.penyelenggara.trim() || 'CDC Politeknik Negeri Batam',
      gambar: formData.gambar.trim() || FALLBACK_IMAGE,
      ringkasan: formData.ringkasan.trim(),
      deskripsi: formData.deskripsi.trim(),
      tags: formData.tags.trim(),
      linkPendaftaran: formData.linkPendaftaran.trim(),
      isFeatured: formData.isFeatured ? 1 : 0,
      status: formData.status || 'Akan Datang',
    };

    if (
      !payload.judul ||
      !payload.tanggal ||
      !payload.lokasi ||
      !payload.ringkasan ||
      !payload.deskripsi
    ) {
      alert('Judul, tanggal, lokasi, ringkasan, dan deskripsi wajib diisi!');
      return;
    }

    setIsSubmitting(true);
    try {
      const url = isEditMode ? `${API_URL}/${formData.id}` : API_URL;
      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        alert(result.error || result.message || 'Gagal menyimpan data agenda.');
        return;
      }

      await fetchAgenda();
      setIsAddEditOpen(false);
      setFormData(emptyForm);
      showNotice(
        isEditMode ? 'Agenda berhasil diperbarui.' : 'Agenda baru berhasil ditambahkan.'
      );
    } catch (error) {
      alert(`Terjadi kesalahan koneksi ke server backend: ${error.message}`);
      console.error('Error handleFormSubmit:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedAgenda) return;
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/${selectedAgenda.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        alert(result.error || result.message || 'Gagal menghapus agenda.');
        return;
      }

      setAgendaData((prev) => prev.filter((item) => item.id !== selectedAgenda.id));
      setSelectedItems((prev) => prev.filter((id) => id !== selectedAgenda.id));
      setIsDeleteOpen(false);
      setSelectedAgenda(null);
      showNotice('Agenda berhasil dihapus.');
    } catch (error) {
      alert(`Terjadi kesalahan koneksi ke server backend: ${error.message}`);
      console.error('Error handleDeleteConfirm:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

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
                CDC Polibatam / Informasi &amp; Kegiatan /{' '}
                <span className="text-blue-600">Agenda Karier</span>
              </p>
              <h1 className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                Kelola Agenda &amp; Kegiatan Karier
              </h1>
              <p className="text-[11px] md:text-xs text-slate-500">
                Atur jadwal Job Fair, workshop persiapan karier, talkshow alumni, dan pengumuman rekrutmen di portal publik.
              </p>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={fetchAgenda}
                title="Muat Ulang Data"
                className="p-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="flex-1 sm:flex-none justify-center bg-[#1b439c] hover:bg-blue-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 shadow-sm transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Agenda Baru</span>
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
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{fetchError}</span>
              </div>
              <button
                type="button"
                onClick={fetchAgenda}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-[11px] self-start sm:self-auto cursor-pointer"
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
                  TOTAL AGENDA
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {stats.total}{' '}
                  <span className="text-xs font-normal text-slate-500">Kegiatan</span>
                </p>
                <p className="text-[10px] font-medium text-slate-400 mt-1.5">
                  Sinkron dengan tabel <span className="font-mono font-bold">agenda</span>
                </p>
              </div>
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
                <Calendar className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  AKAN DATANG
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {stats.akanDatang}{' '}
                  <span className="text-xs font-normal text-slate-500">Terjadwal</span>
                </p>
                <p className="text-[10px] font-semibold text-emerald-600 mt-1.5">
                  Siap diikuti mahasiswa &amp; alumni
                </p>
              </div>
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg">
                <CalendarClock className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  BERLANGSUNG
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {stats.berlangsung}{' '}
                  <span className="text-xs font-normal text-slate-500">Aktif</span>
                </p>
                <p className="text-[10px] font-semibold text-amber-600 mt-1.5">
                  Kegiatan sedang berjalan
                </p>
              </div>
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
                <Clock className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  AGENDA UTAMA
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {stats.utama}{' '}
                  <span className="text-xs font-normal text-slate-500">Highlight</span>
                </p>
                <p className="text-[10px] font-semibold text-indigo-600 mt-1.5">
                  Tampil di banner atas portal
                </p>
              </div>
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg">
                <Sparkles className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari judul agenda, lokasi, penyelenggara, atau tags..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto">
              <select
                value={kategoriFilter}
                onChange={(e) => {
                  setKategoriFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="flex-1 sm:flex-none bg-slate-50 border border-slate-100 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Semua">Semua Kategori</option>
                {KATEGORI_AGENDA.map((kat) => (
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
                className="flex-1 sm:flex-none bg-slate-50 border border-slate-100 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Semua">Semua Status</option>
                {STATUS_AGENDA.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <select
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value);
                  setCurrentPage(1);
                }}
                className="flex-1 sm:flex-none bg-slate-50 border border-slate-100 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="featured">Urutan: Utama &amp; Terbaru</option>
                <option value="newest">ID Terbaru</option>
                <option value="oldest">ID Terlama</option>
              </select>
            </div>
          </div>

          {/* Tabel Daftar Agenda */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
            <div className="p-3 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center text-xs text-slate-500 font-semibold px-4 gap-2 sm:gap-0">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAllPageSelected}
                  onChange={handleSelectAll}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span>Pilih Semua Halaman Ini ({selectedItems.length} terpilih)</span>
              </label>
              <span>
                Menampilkan {paginatedData.length} dari {filteredData.length} agenda
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[880px]">
                <thead className="bg-slate-50/50 text-slate-400 font-bold uppercase border-b border-slate-100">
                  <tr>
                    <th className="p-4 w-10"></th>
                    <th className="p-4 w-[34%]">AGENDA &amp; PENYELENGGARA</th>
                    <th className="p-4 w-[20%]">KATEGORI</th>
                    <th className="p-4 w-[22%]">JADWAL &amp; LOKASI</th>
                    <th className="p-4 w-[12%]">STATUS</th>
                    <th className="p-4 text-center">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {isLoading ? (
                    <tr>
                      <td colSpan="6" className="p-8 text-center text-slate-400">
                        Memuat data agenda dari database...
                      </td>
                    </tr>
                  ) : paginatedData.length > 0 ? (
                    paginatedData.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/85 transition-colors"
                      >
                        <td className="p-4 align-top">
                          <input
                            type="checkbox"
                            checked={selectedItems.includes(item.id)}
                            onChange={() => handleSelect(item.id)}
                            className="rounded text-blue-600 focus:ring-blue-500 mt-2"
                          />
                        </td>
                        <td className="p-4 align-top">
                          <div className="flex items-start space-x-3">
                            <img
                              src={item.gambar || FALLBACK_IMAGE}
                              alt={item.judul}
                              onError={(e) => {
                                e.currentTarget.src = FALLBACK_IMAGE;
                              }}
                              className="w-16 h-12 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                                {isFeaturedItem(item) && (
                                  <span className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-800 border border-yellow-300 text-[9px] font-extrabold px-2 py-0.5 rounded-full">
                                    <Sparkles className="w-2.5 h-2.5" /> Utama
                                  </span>
                                )}
                                <span className="text-[10px] font-mono text-slate-400">
                                  #{item.id}
                                </span>
                              </div>
                              <p className="font-bold text-slate-900 text-xs md:text-sm leading-snug line-clamp-2">
                                {item.judul}
                              </p>
                              <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                                {item.penyelenggara || 'CDC Politeknik Negeri Batam'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 align-top">
                          <span
                            className={`inline-block border font-bold text-[10px] px-2.5 py-1 rounded-lg ${getKategoriBadgeClass(
                              item.kategori
                            )}`}
                          >
                            {item.kategori}
                          </span>
                        </td>
                        <td className="p-4 align-top space-y-1">
                          <p className="font-bold text-slate-800 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span>{item.tanggal}</span>
                          </p>
                          <p className="text-[10px] text-slate-500 flex items-center gap-1.5">
                            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{item.waktu || '08.00 - 16.00 WIB'}</span>
                          </p>
                          <p className="text-[10px] text-slate-500 flex items-center gap-1.5">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="line-clamp-1">{item.lokasi}</span>
                          </p>
                        </td>
                        <td className="p-4 align-top">
                          <span
                            className={`inline-block border font-bold text-[10px] px-2.5 py-1 rounded-full whitespace-nowrap ${getStatusBadgeClass(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="p-4 align-top text-center">
                          <div className="flex items-center justify-center space-x-1">
                            <button
                              type="button"
                              title="Lihat Detail Agenda"
                              onClick={() => handleOpenDetailModal(item)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Edit Agenda"
                              onClick={() => handleOpenEditModal(item)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Hapus Agenda"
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
                      <td colSpan="6" className="p-8 text-center text-slate-400">
                        {fetchError
                          ? 'Data belum dapat ditampilkan karena koneksi ke backend gagal.'
                          : 'Belum ada agenda yang cocok. Klik "Tambah Agenda Baru" untuk menambahkan data.'}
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
                dari <span className="font-bold text-slate-800">{filteredData.length}</span>{' '}
                agenda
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
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors cursor-pointer"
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
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ==================== 1. MODAL TAMBAH / EDIT AGENDA ==================== */}
      {isAddEditOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="text-base md:text-lg font-black text-slate-900">
                  {isEditMode ? 'Edit Agenda Karier' : 'Tambah Agenda Baru'}
                </h3>
                <p className="text-[11px] md:text-xs text-slate-500">
                  {isEditMode
                    ? `ID Agenda: #${formData.id}`
                    : 'Lengkapi informasi kegiatan yang akan tampil di portal mahasiswa & alumni'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEditOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="p-4 md:p-6 overflow-y-auto space-y-4 flex-1 text-xs"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Judul Agenda <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="judul"
                    maxLength={255}
                    required
                    placeholder="Contoh: Polibatam Career Fair & Campus Hiring 2027"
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
                    {KATEGORI_AGENDA.map((kat) => (
                      <option key={kat} value={kat}>
                        {kat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Status Kegiatan <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="status"
                    required
                    value={formData.status}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    {STATUS_AGENDA.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tanggal Pelaksanaan <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="tanggal"
                    required
                    placeholder="Contoh: 20–21 Januari 2027"
                    value={formData.tanggal}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Waktu (Opsional)
                  </label>
                  <input
                    type="text"
                    name="waktu"
                    placeholder="08.00 - 16.00 WIB"
                    value={formData.waktu}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Lokasi <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="lokasi"
                    required
                    placeholder="Auditorium Polibatam / Daring Zoom"
                    value={formData.lokasi}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Penyelenggara (Opsional)
                  </label>
                  <input
                    type="text"
                    name="penyelenggara"
                    placeholder="CDC Politeknik Negeri Batam"
                    value={formData.penyelenggara}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    URL Gambar / Banner (Opsional)
                  </label>
                  <input
                    type="text"
                    name="gambar"
                    placeholder="https://images.unsplash.com/..."
                    value={formData.gambar}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {formData.gambar.trim() && (
                    <img
                      src={formData.gambar}
                      alt="Preview banner"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }}
                      className="mt-2 h-28 w-full object-cover rounded-xl border border-slate-200 bg-slate-100"
                    />
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Link Pendaftaran (Opsional)
                  </label>
                  <input
                    type="text"
                    name="linkPendaftaran"
                    placeholder="https://cdc.polibatam.ac.id/daftar"
                    value={formData.linkPendaftaran}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tags (Pisahkan dengan koma)
                  </label>
                  <input
                    type="text"
                    name="tags"
                    placeholder="job fair, campus hiring, batam"
                    value={formData.tags}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Ringkasan Singkat <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="ringkasan"
                    rows="2"
                    required
                    placeholder="Ringkasan singkat yang ditampilkan pada kartu & banner halaman utama agenda..."
                    value={formData.ringkasan}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Deskripsi Lengkap <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="deskripsi"
                    rows="5"
                    required
                    placeholder="Tuliskan rundown, persyaratan peserta, atau informasi lengkap agenda..."
                    value={formData.deskripsi}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="flex items-center gap-2.5 p-3 bg-yellow-50 border border-yellow-200 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      name="isFeatured"
                      checked={Boolean(formData.isFeatured)}
                      onChange={handleFormChange}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="font-bold text-slate-900 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-yellow-600" />
                        Jadikan Agenda Utama (Highlight Banner)
                      </span>
                      <span className="text-[10px] text-slate-600">
                        Ditampilkan sebagai kartu banner utama di bagian atas halaman Agenda publik.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsAddEditOpen(false)}
                  className="px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#1b439c] hover:bg-blue-800 disabled:opacity-60 text-white font-bold rounded-xl transition-colors shadow-sm cursor-pointer"
                >
                  {isSubmitting
                    ? 'Menyimpan...'
                    : isEditMode
                    ? 'Simpan Perubahan'
                    : 'Tambah Agenda'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== 2. MODAL DETAIL AGENDA ==================== */}
      {isDetailOpen && selectedAgenda && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="relative h-44 bg-slate-100 shrink-0">
              <img
                src={selectedAgenda.gambar || FALLBACK_IMAGE}
                alt={selectedAgenda.judul}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMAGE;
                }}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setIsDetailOpen(false)}
                className="absolute top-3 right-3 p-1.5 rounded-full bg-white/90 hover:bg-white text-slate-700 shadow-sm cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
                {isFeaturedItem(selectedAgenda) && (
                  <span className="inline-flex items-center gap-1 bg-yellow-400 text-blue-950 text-[10px] font-extrabold px-2.5 py-1 rounded-full shadow-sm">
                    <Sparkles className="w-3 h-3" /> Agenda Utama
                  </span>
                )}
                <span
                  className={`border font-bold text-[10px] px-2.5 py-1 rounded-full shadow-sm ${getStatusBadgeClass(
                    selectedAgenda.status
                  )}`}
                >
                  {selectedAgenda.status}
                </span>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs text-slate-700 flex-1">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600 mb-1">
                  {selectedAgenda.kategori} • #{selectedAgenda.id}
                </p>
                <h3 className="text-base md:text-lg font-black text-slate-900 leading-snug">
                  {selectedAgenda.judul}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[10px] text-slate-400">Tanggal</span>
                    <span className="font-bold text-slate-800">{selectedAgenda.tanggal}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[10px] text-slate-400">Waktu</span>
                    <span className="font-bold text-slate-800">
                      {selectedAgenda.waktu || '08.00 - 16.00 WIB'}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[10px] text-slate-400">Lokasi</span>
                    <span className="font-bold text-slate-800">{selectedAgenda.lokasi}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Building2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[10px] text-slate-400">Penyelenggara</span>
                    <span className="font-bold text-slate-800">
                      {selectedAgenda.penyelenggara || 'CDC Politeknik Negeri Batam'}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <p className="font-bold text-slate-900 mb-1">Ringkasan</p>
                <p className="text-slate-600 bg-blue-50/40 p-3 rounded-xl border border-blue-100/70">
                  {selectedAgenda.ringkasan}
                </p>
              </div>

              <div>
                <p className="font-bold text-slate-900 mb-1">Deskripsi Lengkap</p>
                <p className="text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {selectedAgenda.deskripsi}
                </p>
              </div>

              {parseTags(selectedAgenda.tags).length > 0 && (
                <div>
                  <p className="font-bold text-slate-900 mb-1.5 flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-slate-400" /> Tags
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {parseTags(selectedAgenda.tags).map((tag) => (
                      <span
                        key={tag}
                        className="bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg text-[10px] font-semibold"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {getSafeExternalUrl(selectedAgenda.linkPendaftaran) && (
                <a
                  href={getSafeExternalUrl(selectedAgenda.linkPendaftaran)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-blue-700 hover:text-blue-900 font-bold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Link Pendaftaran</span>
                </a>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <button
                type="button"
                onClick={() => {
                  setIsDetailOpen(false);
                  handleOpenEditModal(selectedAgenda);
                }}
                className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-100 flex items-center space-x-1.5 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Agenda</span>
              </button>
              <button
                type="button"
                onClick={() => setIsDetailOpen(false)}
                className="px-5 py-2 bg-[#1b439c] hover:bg-blue-800 text-white font-bold rounded-xl transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 3. MODAL HAPUS AGENDA ==================== */}
      {isDeleteOpen && selectedAgenda && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 text-center">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-black text-slate-900 mb-1">
              Hapus Agenda Karier?
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Apakah Anda yakin ingin menghapus agenda{' '}
              <strong className="text-slate-800">#{selectedAgenda.id}</strong> (
              <span className="italic">{selectedAgenda.judul}</span>)? Data yang telah
              dihapus tidak dapat dipulihkan.
            </p>

            <div className="flex items-center space-x-3 justify-center">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 w-full transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleDeleteConfirm}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 w-full transition-colors shadow-sm cursor-pointer"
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