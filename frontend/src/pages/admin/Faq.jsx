import React, { useState, useEffect, useMemo } from 'react';
import Header from '../../Admin/Header';
import Sidebar from '../../Admin/Sidebar';
import {
  HelpCircle, Layers, Briefcase, Calendar, Plus, Search,
  ChevronLeft, ChevronRight, Eye, Pencil, Trash2, X,
  AlertCircle, TrendingUp, Tag
} from 'lucide-react';

const API_URL = 'http://localhost:5050/api/faq';

const KATEGORI_FAQ = [
  'Lowongan & Pendaftaran',
  'Magang (MyInternship)',
  'Tracer Study',
  'Layanan & Umum'
];

export default function KelolaFaq() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // 1. State Data FAQ dari MySQL
  const [faqData, setFaqData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Checkbox State
  const [selectedItems, setSelectedItems] = useState([]);

  // 2. Filter, Sort & Pagination State
  const [searchQuery, setSearchQuery] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('Semua');
  const [sortOrder, setSortOrder] = useState('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // 3. Modal States
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedFaq, setSelectedFaq] = useState(null);

  // 4. Form State (Sesuai kolom tabel faq)
  const emptyForm = {
    id_faq: null,
    pertanyaan: '',
    jawaban: '',
    kategori: 'Lowongan & Pendaftaran',
    tanggal_posting: new Date().toISOString().split('T')[0]
  };
  const [formData, setFormData] = useState(emptyForm);

  // Ambil data FAQ dari backend
  const fetchFaq = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error('Gagal mengambil data FAQ');
      const data = await response.json();
      setFaqData(data);
    } catch (error) {
      console.error('Error fetchFaq:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFaq();
  }, []);

  // 5. Computed Stats Cards
  const totalFaq = faqData.length;
  const totalKategoriAktif = new Set(faqData.map((d) => d.kategori)).size;
  const totalFaqUtama = faqData.filter(
    (d) =>
      d.kategori === 'Lowongan & Pendaftaran' ||
      d.kategori === 'Magang (MyInternship)'
  ).length;

  const latestDate = useMemo(() => {
    if (faqData.length === 0) return '-';
    const sorted = [...faqData].sort((a, b) =>
      b.tanggal_posting.localeCompare(a.tanggal_posting)
    );
    const [year, month, day] = sorted[0].tanggal_posting.split('-');
    if (!year || !month || !day) return sorted[0].tanggal_posting;
    const bulanPendek = [
      'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
    ];
    return `${parseInt(day, 10)} ${bulanPendek[parseInt(month, 10) - 1]} ${year}`;
  }, [faqData]);

  // 6. Computed Filters, Sorting & Pagination
  const filteredData = useMemo(() => {
    const filtered = faqData.filter((item) => {
      const query = searchQuery.toLowerCase();
      const matchSearch =
        item.pertanyaan.toLowerCase().includes(query) ||
        item.jawaban.toLowerCase().includes(query) ||
        `#${item.id_faq}`.includes(query) ||
        `id_faq: ${item.id_faq}`.includes(query);

      const matchKategori =
        kategoriFilter === 'Semua' ? true : item.kategori === kategoriFilter;

      return matchSearch && matchKategori;
    });

    return [...filtered].sort((a, b) =>
      sortOrder === 'asc' ? a.id_faq - b.id_faq : b.id_faq - a.id_faq
    );
  }, [faqData, searchQuery, kategoriFilter, sortOrder]);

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
      'Lowongan & Pendaftaran': {
        badge: 'bg-blue-50 text-blue-600 border-blue-200',
        box: 'bg-blue-50 text-blue-600 border-blue-100'
      },
      'Magang (MyInternship)': {
        badge: 'bg-emerald-50 text-emerald-600 border-emerald-200',
        box: 'bg-emerald-50 text-emerald-600 border-emerald-100'
      },
      'Tracer Study': {
        badge: 'bg-amber-50 text-amber-600 border-amber-200',
        box: 'bg-amber-50 text-amber-600 border-amber-100'
      },
      'Layanan & Umum': {
        badge: 'bg-orange-50 text-orange-600 border-orange-200',
        box: 'bg-orange-50 text-orange-600 border-orange-100'
      }
    };
    return (
      styles[kategori] || {
        badge: 'bg-slate-100 text-slate-600 border-slate-200',
        box: 'bg-slate-100 text-slate-600 border-slate-200'
      }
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
      setSelectedItems(paginatedData.map((item) => item.id_faq));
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
    setSelectedFaq(item);
    setIsDetailOpen(true);
  };

  const handleOpenDeleteModal = (item) => {
    setSelectedFaq(item);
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
      const url = isEditMode ? `${API_URL}/${formData.id_faq}` : API_URL;
      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await response.json();
      if (!response.ok) {
        alert(result.error || result.message || 'Gagal menyimpan FAQ');
        return;
      }

      if (isEditMode) {
        setFaqData((prev) =>
          prev.map((item) =>
            item.id_faq === formData.id_faq ? result.data : item
          )
        );
      } else {
        setFaqData((prev) => [...prev, result.data]);
      }

      setIsAddEditOpen(false);
    } catch (error) {
      alert(`Terjadi kesalahan koneksi ke server backend: ${error.message}`);
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedFaq) return;
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/${selectedFaq.id_faq}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const result = await response.json();
        alert(result.error || result.message || 'Gagal menghapus FAQ');
        return;
      }

      setFaqData((prev) =>
        prev.filter((item) => item.id_faq !== selectedFaq.id_faq)
      );
      setSelectedItems((prev) =>
        prev.filter((id) => id !== selectedFaq.id_faq)
      );
      setIsDeleteOpen(false);
      setSelectedFaq(null);
    } catch (error) {
      alert(`Terjadi kesalahan koneksi ke server backend: ${error.message}`);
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
                CDC Polibatam / Informasi &amp; Bantuan /{' '}
                <span className="text-blue-600">Kelola FAQ</span>
              </p>
              <h1 className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                Daftar FAQ &amp; Pusat Bantuan
              </h1>
              <p className="text-[11px] md:text-xs text-slate-500">
                Kelola pertanyaan yang sering diajukan seputar lowongan kerja, prosedur magang MyInternship, Tracer Study, dan layanan karier Polibatam.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="w-full sm:w-auto justify-center bg-[#1b439c] hover:bg-blue-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah FAQ Baru</span>
            </button>
          </div>

          {/* Ringkasan Kartu Indikator (4 Kartu) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  TOTAL FAQ
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {totalFaq}{' '}
                  <span className="text-xs font-normal text-slate-500">Pertanyaan</span>
                </p>
                <p className="text-[10px] font-semibold text-blue-600 mt-1.5 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> Tersinkronisasi dengan portal publik
                </p>
              </div>
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
                <HelpCircle className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  KATEGORI AKTIF
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {totalKategoriAktif}{' '}
                  <span className="text-xs font-normal text-slate-500">Topik</span>
                </p>
                <p className="text-[10px] font-semibold text-emerald-600 mt-1.5">
                  Lowongan, Magang, Tracer &amp; Layanan
                </p>
              </div>
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg">
                <Layers className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  FAQ UTAMA
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {totalFaqUtama}{' '}
                  <span className="text-xs font-normal text-slate-500">
                    Lowongan &amp; Magang
                  </span>
                </p>
                <p className="text-[10px] font-semibold text-amber-600 mt-1.5">
                  Topik paling sering diakses mahasiswa
                </p>
              </div>
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
                <Briefcase className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  PEMBARUAN
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {latestDate}
                </p>
                <p className="text-[10px] font-medium text-slate-400 mt-1.5">
                  Sinkron dengan tabel <span className="font-mono font-bold">faq</span>
                </p>
              </div>
              <div className="p-2.5 bg-slate-100 text-slate-600 rounded-lg">
                <Calendar className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari pertanyaan, jawaban, atau ID FAQ..."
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
                {KATEGORI_FAQ.map((kat) => (
                  <option key={kat} value={kat}>
                    {kat}
                  </option>
                ))}
              </select>

              <select
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-auto bg-slate-50 border border-slate-100 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="asc">Urutan ID (1 - {totalFaq})</option>
                <option value="desc">Urutan ID ({totalFaq} - 1)</option>
              </select>
            </div>
          </div>

          {/* Tabel Daftar FAQ Responsif */}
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
                Menampilkan {paginatedData.length} dari {filteredData.length} data FAQ
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[750px]">
                <thead className="bg-slate-50/50 text-slate-400 font-bold uppercase border-b border-slate-100">
                  <tr>
                    <th className="p-4 w-10"></th>
                    <th className="p-4 w-[32%]">ID &amp; PERTANYAAN</th>
                    <th className="p-4 w-[28%]">JAWABAN</th>
                    <th className="p-4 w-[18%]">KATEGORI</th>
                    <th className="p-4 w-[14%]">TANGGAL POSTING</th>
                    <th className="p-4 text-center">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {isLoading ? (
                    <tr>
                      <td colSpan="6" className="p-8 text-center text-slate-400">
                        Memuat data FAQ dari database...
                      </td>
                    </tr>
                  ) : paginatedData.length > 0 ? (
                    paginatedData.map((item) => {
                      const katStyle = getKategoriStyle(item.kategori);
                      return (
                        <tr
                          key={item.id_faq}
                          className="hover:bg-slate-50/85 transition-colors"
                        >
                          <td className="p-4 align-top">
                            <input
                              type="checkbox"
                              checked={selectedItems.includes(item.id_faq)}
                              onChange={() => handleSelect(item.id_faq)}
                              className="rounded text-blue-600 focus:ring-blue-500 mt-1"
                            />
                          </td>
                          <td className="p-4 align-top">
                            <div className="flex items-start space-x-3">
                              <div
                                className={`w-9 h-9 rounded-xl border flex items-center justify-center flex-shrink-0 font-extrabold text-xs ${katStyle.box}`}
                              >
                                #{item.id_faq}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 text-xs md:text-sm leading-snug">
                                  {item.pertanyaan}
                                </p>
                                <p className="text-[10px] text-slate-400 font-mono mt-1">
                                  id_faq: {item.id_faq}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 align-top">
                            <p
                              className="text-slate-600 line-clamp-3 leading-relaxed"
                              title={item.jawaban}
                            >
                              {item.jawaban}
                            </p>
                          </td>
                          <td className="p-4 align-top">
                            <span
                              className={`inline-block border font-bold text-[10px] px-2.5 py-1 rounded-lg ${katStyle.badge}`}
                            >
                              {item.kategori}
                            </span>
                          </td>
                          <td className="p-4 align-top">
                            <p className="font-bold text-slate-800">
                              {formatTanggalIndo(item.tanggal_posting)}
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                              {item.tanggal_posting}
                            </p>
                          </td>
                          <td className="p-4 align-top text-center">
                            <div className="flex items-center justify-center space-x-1">
                              <button
                                type="button"
                                title="Lihat Detail FAQ"
                                onClick={() => handleOpenDetailModal(item)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                title="Edit FAQ"
                                onClick={() => handleOpenEditModal(item)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                title="Hapus FAQ"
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
                        Belum ada pertanyaan FAQ di database. Klik &ldquo;Tambah FAQ Baru&rdquo; untuk menambahkan data.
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
                data FAQ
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

      {/* ==================== 1. MODAL TAMBAH / EDIT FAQ ==================== */}
      {isAddEditOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="text-base md:text-lg font-black text-slate-900">
                  {isEditMode ? 'Edit Pertanyaan FAQ' : 'Tambah FAQ Baru'}
                </h3>
                <p className="text-[11px] md:text-xs text-slate-500">
                  {isEditMode
                    ? `ID FAQ: #${formData.id_faq}`
                    : 'Tambahkan pertanyaan dan jawaban baru ke Pusat Bantuan CDC'}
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
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kategori FAQ <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="kategori"
                    required
                    value={formData.kategori}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    {KATEGORI_FAQ.map((kat) => (
                      <option key={kat} value={kat}>
                        {kat}
                      </option>
                    ))}
                  </select>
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

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Pertanyaan <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="pertanyaan"
                    maxLength={255}
                    required
                    placeholder="Contoh: Bagaimana cara mendaftar magang melalui MyInternship?"
                    value={formData.pertanyaan}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Jawaban Lengkap <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="jawaban"
                    rows="5"
                    required
                    placeholder="Tuliskan penjelasan lengkap yang menjawab pertanyaan di atas..."
                    value={formData.jawaban}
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
                    : 'Tambah FAQ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== 2. MODAL DETAIL FAQ ==================== */}
      {isDetailOpen && selectedFaq && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center space-x-3">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center font-extrabold text-xs ${
                    getKategoriStyle(selectedFaq.kategori).box
                  }`}
                >
                  #{selectedFaq.id_faq}
                </div>
                <div>
                  <span className="text-[10px] font-mono text-slate-400 block">
                    id_faq: {selectedFaq.id_faq}
                  </span>
                  <h3 className="text-sm font-black text-slate-900">
                    Detail Pertanyaan &amp; Jawaban
                  </h3>
                </div>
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
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-slate-400" />
                  <div>
                    <span className="block text-[10px] text-slate-400">Kategori</span>
                    <span className="font-bold text-slate-800">{selectedFaq.kategori}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] text-slate-400">Tanggal Posting</span>
                  <span className="font-bold text-slate-800">
                    {formatTanggalIndo(selectedFaq.tanggal_posting)}
                  </span>
                </div>
              </div>

              <div>
                <p className="font-bold text-slate-900 mb-1">Pertanyaan</p>
                <p className="font-semibold text-slate-800 bg-blue-50/40 p-3 rounded-xl border border-blue-100/70">
                  {selectedFaq.pertanyaan}
                </p>
              </div>

              <div>
                <p className="font-bold text-slate-900 mb-1">Jawaban Lengkap</p>
                <p className="text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {selectedFaq.jawaban}
                </p>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <button
                type="button"
                onClick={() => {
                  setIsDetailOpen(false);
                  handleOpenEditModal(selectedFaq);
                }}
                className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-100 flex items-center space-x-1.5 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit FAQ</span>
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

      {/* ==================== 3. MODAL HAPUS FAQ ==================== */}
      {isDeleteOpen && selectedFaq && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 text-center animate-in fade-in zoom-in duration-200">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-black text-slate-900 mb-1">
              Hapus Pertanyaan FAQ?
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Apakah Anda yakin ingin menghapus FAQ{' '}
              <strong className="text-slate-800">#{selectedFaq.id_faq}</strong> (
              <span className="italic">{selectedFaq.pertanyaan}</span>)? Data yang telah
              dihapus tidak dapat dipulihkan.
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