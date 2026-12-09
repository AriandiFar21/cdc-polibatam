import React, { useState, useEffect, useMemo } from 'react';
import Header from '../../Admin/Header';
import Sidebar from '../../Admin/Sidebar';
import {
  FileText, CheckCircle2, Clock, Eye, Plus, Search,
  ChevronLeft, ChevronRight, Pencil, Trash2, X,
  AlertCircle, Calendar, User, Tag, TrendingUp, BookOpen
} from 'lucide-react';

const API_URL = 'http://localhost:5050/api/artikel';

const KATEGORI_OPTIONS = [
  'CV & Resume',
  'Interview',
  'Dunia Kerja',
  'Personal Branding',
  'Soft Skills',
  'Magang'
];

export default function TipsArtikel() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // 1. State Data Tips & Artikel dari Database
  const [artikelData, setArtikelData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Checkbox State
  const [selectedItems, setSelectedItems] = useState([]);

  // 2. Filter, Sort & Pagination State
  const [searchQuery, setSearchQuery] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [sortOrder, setSortOrder] = useState('default');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // 3. Modal States
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedArtikel, setSelectedArtikel] = useState(null);

  // 4. Form State
  const emptyForm = {
    id_artikel: null,
    judul: '',
    kategori: 'CV & Resume',
    ringkasan: '',
    isi_artikel: '',
    gambar: '',
    penulis: '',
    waktu_baca: '4 menit baca',
    tanggal_posting: new Date().toISOString().split('T')[0],
    status: 'Published'
  };
  const [formData, setFormData] = useState(emptyForm);

  // Ambil data artikel dari MySQL
  const fetchArtikel = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error('Gagal memuat data artikel');
      const data = await response.json();
      setArtikelData(data);
    } catch (error) {
      console.error('Error fetchArtikel:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchArtikel();
  }, []);

  // 5. Computed Stats Cards
  const totalArtikel = artikelData.length;
  const totalPublished = artikelData.filter((d) => d.status === 'Published').length;
  const totalReview = artikelData.filter((d) => d.status !== 'Published').length;
  const totalPembaca = artikelData.reduce((acc, item) => acc + Number(item.pembaca || 0), 0);

  // 6. Computed Filters, Sorting & Pagination
  const filteredData = useMemo(() => {
    const filtered = artikelData.filter((item) => {
      const query = searchQuery.toLowerCase();
      const matchSearch =
        item.judul.toLowerCase().includes(query) ||
        item.penulis.toLowerCase().includes(query) ||
        item.kategori.toLowerCase().includes(query) ||
        item.ringkasan.toLowerCase().includes(query);

      const matchKategori = kategoriFilter === 'Semua' ? true : item.kategori === kategoriFilter;
      const matchStatus = statusFilter === 'Semua' ? true : item.status === statusFilter;

      return matchSearch && matchKategori && matchStatus;
    });

    if (sortOrder === 'terbaru') {
      return [...filtered].sort((a, b) => b.tanggal_posting.localeCompare(a.tanggal_posting));
    }
    if (sortOrder === 'terlama') {
      return [...filtered].sort((a, b) => a.tanggal_posting.localeCompare(b.tanggal_posting));
    }
    if (sortOrder === 'judul') {
      return [...filtered].sort((a, b) => a.judul.localeCompare(b.judul));
    }
    return filtered;
  }, [artikelData, searchQuery, kategoriFilter, statusFilter, sortOrder]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  // --- HELPERS ---
  const formatTanggalIndo = (dateStr) => {
    if (!dateStr) return '-';
    const bulan = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const [year, month, day] = dateStr.split('-');
    if (!year || !month || !day) return dateStr;
    return `${parseInt(day, 10)} ${bulan[parseInt(month, 10) - 1]} ${year}`;
  };

  const getKategoriStyle = (kategori) => {
    const styles = {
      'CV & Resume': {
        badge: 'bg-blue-50 text-blue-600 border-blue-200',
        box: 'bg-blue-50 text-blue-600 border-blue-100',
        short: 'CV'
      },
      'Interview': {
        badge: 'bg-emerald-50 text-emerald-600 border-emerald-200',
        box: 'bg-emerald-50 text-emerald-600 border-emerald-100',
        short: 'INT'
      },
      'Dunia Kerja': {
        badge: 'bg-amber-50 text-amber-600 border-amber-200',
        box: 'bg-amber-50 text-amber-600 border-amber-100',
        short: 'KERJA'
      },
      'Personal Branding': {
        badge: 'bg-purple-50 text-purple-600 border-purple-200',
        box: 'bg-purple-50 text-purple-600 border-purple-100',
        short: 'PBL'
      },
      'Soft Skills': {
        badge: 'bg-indigo-50 text-indigo-600 border-indigo-200',
        box: 'bg-indigo-50 text-indigo-600 border-indigo-100',
        short: 'SOFT'
      },
      'Magang': {
        badge: 'bg-rose-50 text-rose-600 border-rose-200',
        box: 'bg-rose-50 text-rose-600 border-rose-100',
        short: 'MAGANG'
      }
    };
    return styles[kategori] || {
      badge: 'bg-slate-100 text-slate-600 border-slate-200',
      box: 'bg-slate-100 text-slate-600 border-slate-200',
      short: 'ART'
    };
  };

  const getStatusBadge = (status) => {
    if (status === 'Published') {
      return (
        <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-600 border border-emerald-200 font-bold text-[10px] px-2.5 py-0.5 rounded-full tracking-wide">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          Published
        </span>
      );
    }
    if (status === 'Review') {
      return (
        <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-600 border border-amber-200 font-bold text-[10px] px-2.5 py-0.5 rounded-full tracking-wide">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          Review
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-500 border border-slate-200 font-bold text-[10px] px-2.5 py-0.5 rounded-full tracking-wide">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
        Draft
      </span>
    );
  };

  // --- HANDLERS (Checkbox) ---
  const handleSelect = (id) => {
    if (selectedItems.includes(id)) {
      setSelectedItems(selectedItems.filter((item) => item !== id));
    } else {
      setSelectedItems([...selectedItems, id]);
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedItems(paginatedData.map((item) => item.id_artikel));
    } else {
      setSelectedItems([]);
    }
  };

  // --- HANDLERS (CRUD Modals) ---
  const handleOpenAddModal = () => {
    setIsEditMode(false);
    setFormData(emptyForm);
    setIsAddEditOpen(true);
  };

  const handleOpenEditModal = (item) => {
    setIsEditMode(true);
    setFormData({ ...item });
    setIsAddEditOpen(true);
  };

  const handleOpenDetailModal = (item) => {
    setSelectedArtikel(item);
    setIsDetailOpen(true);
  };

  const handleOpenDeleteModal = (item) => {
    setSelectedArtikel(item);
    setIsDeleteOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const url = isEditMode ? `${API_URL}/${formData.id_artikel}` : API_URL;
      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await response.json();
      if (!response.ok) {
        alert(result.message || 'Gagal menyimpan artikel');
        return;
      }

      if (isEditMode) {
        setArtikelData((prev) =>
          prev.map((item) =>
            item.id_artikel === formData.id_artikel ? result.data : item
          )
        );
      } else {
        setArtikelData((prev) => [result.data, ...prev]);
      }

      setIsAddEditOpen(false);
    } catch (error) {
      alert('Terjadi kesalahan koneksi ke server backend.');
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedArtikel) return;
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/${selectedArtikel.id_artikel}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const result = await response.json();
        alert(result.message || 'Gagal menghapus artikel');
        return;
      }

      setArtikelData((prev) =>
        prev.filter((item) => item.id_artikel !== selectedArtikel.id_artikel)
      );
      setSelectedItems((prev) =>
        prev.filter((id) => id !== selectedArtikel.id_artikel)
      );
      setIsDeleteOpen(false);
      setSelectedArtikel(null);
    } catch (error) {
      alert('Terjadi kesalahan koneksi ke server backend.');
      console.error(error);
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
          {/* Header Info & Tombol Action */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <p className="text-[10px] md:text-xs font-semibold text-slate-400">
                CDC Polibatam / Informasi &amp; Edukasi /{' '}
                <span className="text-blue-600">Tips &amp; Artikel</span>
              </p>
              <h1 className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                Daftar Tips Karier &amp; Artikel Edukasi
              </h1>
              <p className="text-[11px] md:text-xs text-slate-500">
                Kelola panduan karier, tips wawancara, persiapan magang industri, dan publikasi wawasan untuk mahasiswa Polibatam.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="w-full sm:w-auto justify-center bg-[#1b439c] hover:bg-blue-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Artikel Baru</span>
            </button>
          </div>

          {/* Ringkasan Kartu Indikator */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  TOTAL ARTIKEL
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {totalArtikel}{' '}
                  <span className="text-xs font-normal text-slate-500">Konten</span>
                </p>
                <p className="text-[10px] font-semibold text-blue-600 mt-1.5 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> Tersinkronisasi dengan portal publik
                </p>
              </div>
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
                <FileText className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  STATUS PUBLIKASI
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {totalPublished}{' '}
                  <span className="text-xs font-normal text-slate-500">Aktif</span>
                </p>
                <p className="text-[10px] font-semibold text-emerald-600 mt-1.5">
                  Siap diakses mahasiswa
                </p>
              </div>
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  DRAF &amp; REVIEW
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {totalReview}{' '}
                  <span className="text-xs font-normal text-slate-500">Artikel</span>
                </p>
                <p className="text-[10px] font-semibold text-amber-600 mt-1.5">
                  Perlu tinjauan tim kurasi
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
                  {totalPembaca.toLocaleString('id-ID')}
                </p>
                <p className="text-[10px] font-medium text-slate-400 mt-1.5">
                  Interaksi mahasiswa &amp; alumni
                </p>
              </div>
              <div className="p-2.5 bg-purple-50 text-purple-600 rounded-lg">
                <Eye className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari judul artikel, penulis, atau topik..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center space-y-2 sm:space-y-0 sm:space-x-2 w-full md:w-auto">
              <select
                value={kategoriFilter}
                onChange={(e) => {
                  setKategoriFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-auto bg-slate-50 border border-slate-100 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Semua">Semua Kategori</option>
                {KATEGORI_OPTIONS.map((kat) => (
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
                <option value="Review">Review</option>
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
                <option value="default">Urutan Default</option>
                <option value="terbaru">Terbaru</option>
                <option value="terlama">Terlama</option>
                <option value="judul">Judul (A - Z)</option>
              </select>
            </div>
          </div>

          {/* Tabel Daftar Tips & Artikel */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
            <div className="p-3 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center text-xs text-slate-500 font-semibold px-4 gap-2 sm:gap-0">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={
                    paginatedData.length > 0 &&
                    selectedItems.length === paginatedData.length
                  }
                  onChange={handleSelectAll}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span>Pilih Semua Halaman Ini ({selectedItems.length} terpilih)</span>
              </label>
              <span>
                Menampilkan {paginatedData.length} dari {filteredData.length} artikel
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[750px]">
                <thead className="bg-slate-50/50 text-slate-400 font-bold uppercase border-b border-slate-100">
                  <tr>
                    <th className="p-4 w-10"></th>
                    <th className="p-4 w-[38%]">ARTIKEL &amp; TOPIK</th>
                    <th className="p-4 w-[16%]">KATEGORI</th>
                    <th className="p-4 w-[20%]">PENULIS &amp; TANGGAL</th>
                    <th className="p-4 text-center">STATUS</th>
                    <th className="p-4 text-center">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {isLoading ? (
                    <tr>
                      <td colSpan="6" className="p-8 text-center text-slate-400">
                        Memuat data artikel dari database...
                      </td>
                    </tr>
                  ) : paginatedData.length > 0 ? (
                    paginatedData.map((item) => {
                      const katStyle = getKategoriStyle(item.kategori);
                      return (
                        <tr
                          key={item.id_artikel}
                          className="hover:bg-slate-50/85 transition-colors"
                        >
                          <td className="p-4">
                            <input
                              type="checkbox"
                              checked={selectedItems.includes(item.id_artikel)}
                              onChange={() => handleSelect(item.id_artikel)}
                              className="rounded text-blue-600 focus:ring-blue-500"
                            />
                          </td>
                          <td className="p-4">
                            <div className="flex items-center space-x-3">
                              <div
                                className={`w-11 h-11 rounded-xl border flex items-center justify-center flex-shrink-0 font-extrabold text-[10px] tracking-tight ${katStyle.box}`}
                              >
                                {katStyle.short}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 text-xs md:text-sm leading-snug">
                                  {item.judul}
                                </p>
                                <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                                  <BookOpen className="w-3 h-3" /> {item.waktu_baca} •{' '}
                                  {Number(item.pembaca || 0).toLocaleString('id-ID')} pembaca
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span
                              className={`inline-block border font-bold text-[10px] px-2.5 py-1 rounded-lg ${katStyle.badge}`}
                            >
                              {item.kategori}
                            </span>
                          </td>
                          <td className="p-4">
                            <p className="font-bold text-slate-800">{item.penulis}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {formatTanggalIndo(item.tanggal_posting)}
                            </p>
                          </td>
                          <td className="p-4 text-center">
                            {getStatusBadge(item.status)}
                          </td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center space-x-1">
                              <button
                                type="button"
                                title="Lihat Detail Artikel"
                                onClick={() => handleOpenDetailModal(item)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                title="Edit Artikel"
                                onClick={() => handleOpenEditModal(item)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                title="Hapus Artikel"
                                onClick={() => handleOpenDeleteModal(item)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="6" className="p-8 text-center text-slate-400">
                        Belum ada tips atau artikel di database. Klik &ldquo;Tambah Artikel Baru&rdquo; untuk mengisi konten.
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
                  {filteredData.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} -{' '}
                  {Math.min(currentPage * itemsPerPage, filteredData.length)}
                </span>{' '}
                dari <span className="font-bold text-slate-800">{filteredData.length}</span>{' '}
                artikel edukasi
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
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-semibold text-slate-700">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ==================== 1. MODAL TAMBAH / EDIT ARTIKEL ==================== */}
      {isAddEditOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="text-base md:text-lg font-black text-slate-900">
                  {isEditMode ? 'Edit Tips & Artikel' : 'Tambah Artikel Baru'}
                </h3>
                <p className="text-[11px] md:text-xs text-slate-500">
                  {isEditMode
                    ? `ID Artikel: #${formData.id_artikel}`
                    : 'Publikasikan panduan karier atau tips baru ke portal CDC Polibatam'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEditOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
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
                    Judul Artikel <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="judul"
                    required
                    placeholder="Contoh: Panduan Lengkap Menyusun CV Berstandar ATS"
                    value={formData.judul}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kategori Topik <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="kategori"
                    required
                    value={formData.kategori}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    {KATEGORI_OPTIONS.map((kat) => (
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
                    <option value="Review">Review</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nama Penulis / Kontributor <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="penulis"
                    required
                    placeholder="Contoh: Tim Karir Polibatam"
                    value={formData.penulis}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Estimasi Waktu Baca <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="waktu_baca"
                    required
                    placeholder="Contoh: 4 menit baca"
                    value={formData.waktu_baca}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tanggal Posting <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="tanggal_posting"
                    required
                    value={formData.tanggal_posting}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nama File / URL Gambar Sampul
                  </label>
                  <input
                    type="text"
                    name="gambar"
                    placeholder="Contoh: cv-ats.jpg atau https://..."
                    value={formData.gambar}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Ringkasan Singkat (Tampil di Kartu) <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="ringkasan"
                    rows="2"
                    required
                    placeholder="Tuliskan deskripsi singkat isi artikel maksimal 2-3 kalimat..."
                    value={formData.ringkasan}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Isi Lengkap Artikel <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="isi_artikel"
                    rows="5"
                    required
                    placeholder="Tuliskan isi lengkap artikel edukasi di sini..."
                    value={formData.isi_artikel}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsAddEditOpen(false)}
                  className="px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#1b439c] hover:bg-blue-800 disabled:opacity-60 text-white font-bold rounded-xl transition-colors shadow-sm"
                >
                  {isSubmitting
                    ? 'Menyimpan...'
                    : isEditMode
                    ? 'Simpan Perubahan'
                    : 'Publikasikan Artikel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== 2. MODAL DETAIL ARTIKEL ==================== */}
      {isDetailOpen && selectedArtikel && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-5 border-b border-slate-100 flex justify-between items-start gap-3 bg-slate-50/50">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className={`border font-bold text-[10px] px-2 py-0.5 rounded-md ${
                      getKategoriStyle(selectedArtikel.kategori).badge
                    }`}
                  >
                    {selectedArtikel.kategori}
                  </span>
                  {getStatusBadge(selectedArtikel.status)}
                </div>
                <h3 className="text-sm md:text-base font-black text-slate-900 leading-snug">
                  {selectedArtikel.judul}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDetailOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 md:p-6 space-y-4 text-xs text-slate-700 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <div>
                    <span className="block text-[10px] text-slate-400">Penulis</span>
                    <span className="font-bold text-slate-800">{selectedArtikel.penulis}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <div>
                    <span className="block text-[10px] text-slate-400">Tanggal Posting</span>
                    <span className="font-bold text-slate-800">
                      {formatTanggalIndo(selectedArtikel.tanggal_posting)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <div>
                    <span className="block text-[10px] text-slate-400">Durasi Baca</span>
                    <span className="font-bold text-slate-800">{selectedArtikel.waktu_baca}</span>
                  </div>
                </div>
              </div>

              <div>
                <p className="font-bold text-slate-900 mb-1">Ringkasan Artikel</p>
                <p className="text-slate-600 leading-relaxed bg-blue-50/40 p-3 rounded-xl border border-blue-100/60">
                  {selectedArtikel.ringkasan}
                </p>
              </div>

              <div>
                <p className="font-bold text-slate-900 mb-1">Isi Lengkap Konten</p>
                <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                  {selectedArtikel.isi_artikel}
                </p>
              </div>

              {selectedArtikel.gambar && (
                <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                  <Tag className="w-3.5 h-3.5" />
                  <span>
                    File Gambar: <strong className="font-mono">{selectedArtikel.gambar}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <button
                type="button"
                onClick={() => {
                  setIsDetailOpen(false);
                  handleOpenEditModal(selectedArtikel);
                }}
                className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-100 flex items-center space-x-1.5 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Artikel</span>
              </button>
              <button
                type="button"
                onClick={() => setIsDetailOpen(false)}
                className="px-5 py-2 bg-[#1b439c] hover:bg-blue-800 text-white font-bold rounded-xl transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 3. MODAL HAPUS ARTIKEL ==================== */}
      {isDeleteOpen && selectedArtikel && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 text-center animate-in fade-in zoom-in duration-200">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-black text-slate-900 mb-1">
              Hapus Tips &amp; Artikel?
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Apakah Anda yakin ingin menghapus artikel{' '}
              <strong className="text-slate-800">{selectedArtikel.judul}</strong>? Data yang
              telah dihapus tidak dapat dipulihkan.
            </p>

            <div className="flex items-center space-x-3 justify-center">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 w-full transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleDeleteConfirm}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 w-full transition-colors shadow-sm"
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