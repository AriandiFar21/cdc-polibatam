import React, { useState, useEffect, useMemo } from 'react';
import Header from '../../Admin/Header';
import Sidebar from '../../Admin/Sidebar';
import { API_BASE_URL } from '../../config/api';
import {
  Briefcase, CheckCircle2, AlertCircle, Search, Plus, ExternalLink,
  ChevronLeft, ChevronRight, Eye, Pencil, Trash2, X, Copy, RefreshCw, Check
} from 'lucide-react';

const TIPE_LIST = ['Full-Time', 'Magang Kerja Sama', 'Magang Mandiri', 'Contract'];
const KATEGORI_LIST = ['IT & Software', 'Engineering', 'Administration', 'Creative', 'Manufacturing'];
const INPUT_CLS = 'w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500';
const SELECT_CLS = 'bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500';

const EMPTY_FORM = {
  id: null, posisi: '', perusahaan: '', logo: '', kategori: 'IT & Software',
  tipe: 'Full-Time', lokasi: '', deskripsi: '', kualifikasi: '',
  periode: 'Sesuai ketentuan perusahaan', kuota: '', batas: '', linkEksternal: '', status: 'Aktif'
};

export default function KelolaLowongan() {
  const [lowonganData, setLowonganData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  // Filter & Pagination
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ status: 'Semua', tipe: 'Semua', kategori: 'Semua' });
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // 1 State Terpadu untuk Semua Modal ('form' | 'detail' | 'delete' | null)
  const [modal, setModal] = useState({ type: null, isEdit: false, item: null });
  const [formData, setFormData] = useState(EMPTY_FORM);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchLowongan = async () => {
    setIsLoading(true);
    setFetchError('');
    try {
      const res = await fetch(`${API_BASE_URL}/lowongan`);
      if (!res.ok) throw new Error('Gagal memuat data dari server.');
      const data = await res.json();
      setLowonganData(Array.isArray(data) ? data : (data.data ?? []));
    } catch (err) {
      setFetchError('Gagal terhubung ke backend (port 5050). Pastikan Express & MySQL berjalan.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchLowongan(); }, []);

  // Filtering & Pagination
  const filteredData = useMemo(() => {
    const q = search.toLowerCase();
    return lowonganData.filter((d) =>
      ((d.posisi || d.judul_lowongan || '').toLowerCase().includes(q) ||
        (d.perusahaan || d.nama_perusahaan || '').toLowerCase().includes(q) ||
        (d.lokasi || d.kawasan_industri || '').toLowerCase().includes(q)) &&
      (filters.status === 'Semua' || d.status === filters.status) &&
      (filters.tipe === 'Semua' || d.tipe === filters.tipe) &&
      (filters.kategori === 'Semua' || d.kategori === filters.kategori)
    );
  }, [lowonganData, search, filters]);

  const totalPages = Math.ceil(filteredData.length / perPage) || 1;
  const paginatedData = filteredData.slice((page - 1) * perPage, page * perPage);

  const totalAktif = lowonganData.filter((d) => d.status === 'Aktif').length;
  const statsCards = [
    { label: 'TOTAL LOWONGAN', val: lowonganData.length, sub: 'posisi', icon: Briefcase, color: 'bg-blue-50 text-blue-600' },
    { label: 'AKTIF TAYANG', val: totalAktif, sub: `${lowonganData.length ? Math.round((totalAktif / lowonganData.length) * 100) : 0}% aktif`, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'PENDAFTARAN TUTUP', val: lowonganData.length - totalAktif, sub: 'arsip', icon: AlertCircle, color: 'bg-red-50 text-red-600' },
  ];

  // Modal Triggers (Tambah, Edit, Duplikat)
  const openFormModal = (item = null, isDuplicate = false) => {
    if (!item) {
      setFormData(EMPTY_FORM);
      setModal({ type: 'form', isEdit: false, item: null });
    } else {
      const itemId = item.id ?? item.id_lowongan ?? null;
      const itemPosisi = item.posisi ?? item.judul_lowongan ?? '';
      const itemPerusahaan = item.perusahaan ?? item.nama_perusahaan ?? '';
      const itemLokasi = item.lokasi ?? item.kawasan_industri ?? '';

      setFormData({
        ...EMPTY_FORM,
        ...item,
        id: isDuplicate ? null : itemId,
        posisi: isDuplicate ? `${itemPosisi} (Batch Baru)` : itemPosisi,
        perusahaan: itemPerusahaan,
        lokasi: itemLokasi,
        kuota: item.kuota || '',
        status: isDuplicate ? 'Aktif' : (item.status || 'Aktif'),
      });
      setModal({ type: 'form', isEdit: !isDuplicate, item: { ...item, id: itemId } });
      if (isDuplicate) notify('Data disalin ke formulir baru.');
    }
  };

  // CRUD Handlers
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const payload = {
      ...formData,
      logo: formData.logo.trim() || formData.perusahaan.slice(0, 3).toUpperCase() || 'CDC',
      periode: formData.periode.trim() || 'Sesuai ketentuan perusahaan',
      lokasi: formData.lokasi.trim() || null,
      kuota: formData.kuota.trim() || null,
    };

    try {
      const url = modal.isEdit ? `${API_BASE_URL}/lowongan/${formData.id}` : `${API_BASE_URL}/lowongan`;
      const res = await fetch(url, {
        method: modal.isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Gagal menyimpan data lowongan.');
      await fetchLowongan();
      setModal({ type: null, isEdit: false, item: null });
      notify(modal.isEdit ? 'Lowongan berhasil diperbarui!' : 'Lowongan baru berhasil ditambahkan!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (item) => {
    const itemId = item.id ?? item.id_lowongan;
    const newStatus = item.status === 'Aktif' ? 'Tutup' : 'Aktif';
    try {
      const res = await fetch(`${API_BASE_URL}/lowongan/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...item, status: newStatus }),
      });
      if (!res.ok) throw new Error();
      setLowonganData((prev) =>
        prev.map((r) => ((r.id ?? r.id_lowongan) === itemId ? { ...r, status: newStatus } : r))
      );
      notify(`Status diubah menjadi ${newStatus}.`);
    } catch {
      notify('Gagal mengubah status.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!modal.item) return;
    const itemId = modal.item.id ?? modal.item.id_lowongan;
    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/lowongan/${itemId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      setLowonganData((prev) => prev.filter((r) => (r.id ?? r.id_lowongan) !== itemId));
      setModal({ type: null, isEdit: false, item: null });
      notify('Lowongan berhasil dihapus.');
    } catch {
      notify('Gagal menghapus data.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderLogo = (logo, perusahaan) => {
    const isUrl = logo && /^(https?:\/\/|\/)/.test(logo);
    return isUrl ? (
      <img src={logo} alt={perusahaan} className="w-10 h-10 rounded-xl object-cover border border-slate-200 flex-shrink-0" />
    ) : (
      <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1b439c] border border-blue-100 flex items-center justify-center font-extrabold text-xs flex-shrink-0">
        {logo || perusahaan?.slice(0, 3).toUpperCase() || 'CDC'}
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 font-sans text-slate-800">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-5 right-5 z-[60] flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-xs font-bold text-white ${toast.type === 'error' ? 'bg-red-600' : 'bg-slate-900'}`}>
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <Check className="w-4 h-4 text-emerald-400" />}
          <span>{toast.message}</span>
        </div>
      )}

      <Header />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 p-6 space-y-6 overflow-y-auto w-full">

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {statsCards.map(({ label, val, sub, icon: Icon, color }, i) => (
              <div key={i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase">{label}</p>
                  <p className="text-2xl font-black text-slate-900 mt-0.5">{val} <span className="text-xs font-normal text-slate-500">{sub}</span></p>
                </div>
                <div className={`p-2.5 rounded-lg ${color}`}><Icon className="w-5 h-5" /></div>
              </div>
            ))}
          </div>

          {/* Page Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-400">CDC Polibatam &gt; <span className="text-blue-600">Informasi Lowongan &amp; Magang</span></p>
              <h1 className="text-2xl font-black text-slate-900 mt-1">Kelola Lowongan Kerja &amp; Magang</h1>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={fetchLowongan} className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold px-3 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer">
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} /><span>Refresh</span>
              </button>
              <button type="button" onClick={() => openFormModal()} className="bg-[#1b439c] hover:bg-blue-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm cursor-pointer">
                <Plus className="w-4 h-4" /><span>Tambah Lowongan</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text" placeholder="Cari posisi, perusahaan, atau lokasi..." value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <select value={filters.tipe} onChange={(e) => { setFilters({ ...filters, tipe: e.target.value }); setPage(1); }} className={SELECT_CLS}>
                <option value="Semua">Semua Tipe</option>
                {TIPE_LIST.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={filters.kategori} onChange={(e) => { setFilters({ ...filters, kategori: e.target.value }); setPage(1); }} className={SELECT_CLS}>
                <option value="Semua">Semua Kategori</option>
                {KATEGORI_LIST.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
              <select value={filters.status} onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setPage(1); }} className={SELECT_CLS}>
                <option value="Semua">Semua Status</option>
                <option value="Aktif">Aktif</option>
                <option value="Tutup">Tutup</option>
              </select>
            </div>
          </div>

          {fetchError && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl flex items-center justify-between text-xs font-semibold">
              <span>{fetchError}</span>
              <button type="button" onClick={fetchLowongan} className="px-3 py-1.5 bg-red-600 text-white rounded-lg font-bold">Coba Lagi</button>
            </div>
          )}

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-slate-50 text-slate-400 font-bold uppercase border-b border-slate-100">
                  <tr>
                    <th className="p-4">LOWONGAN &amp; PERUSAHAAN</th>
                    <th className="p-4">TIPE &amp; KATEGORI</th>
                    <th className="p-4">LOKASI &amp; BATAS</th>
                    <th className="p-4">LINK / POSTER</th>
                    <th className="p-4 text-center">STATUS</th>
                    <th className="p-4 text-center">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {isLoading ? (
                    <tr><td colSpan="6" className="p-8 text-center text-slate-400">Memuat data dari MySQL...</td></tr>
                  ) : paginatedData.length > 0 ? (
                    paginatedData.map((item, idx) => {
                      const rowId = item.id ?? item.id_lowongan ?? idx;
                      const posisi = item.posisi ?? item.judul_lowongan ?? '-';
                      const perusahaan = item.perusahaan ?? item.nama_perusahaan ?? '-';
                      const lokasi = item.lokasi ?? item.kawasan_industri;
                      const link = item.linkEksternal ?? item.link_eksternal ?? '';

                      return (
                        <tr key={rowId} className="hover:bg-slate-50/80">
                          <td className="p-4 flex items-center gap-3">
                            {renderLogo(item.logo, perusahaan)}
                            <div>
                              <p className="font-bold text-slate-900 text-sm">{posisi}</p>
                              <p className="text-slate-500">{perusahaan}</p>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${item.tipe === 'Full-Time' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                              {item.tipe || '-'}
                            </span>
                            <p className="text-[11px] text-slate-500 mt-1">{item.kategori || '-'}</p>
                          </td>
                          <td className="p-4">
                            <p className="font-semibold text-slate-700">{lokasi || 'Tidak dicantumkan'}</p>
                            <p className="text-[11px] text-slate-400">Batas: {item.batas || '-'}</p>
                          </td>
                          <td className="p-4">
                            {link ? (
                              <a href={link} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline flex items-center gap-1 font-semibold">
                                <span className="truncate max-w-[130px]">{link.replace(/^https?:\/\//, '')}</span>
                                <ExternalLink className="w-3 h-3 flex-shrink-0" />
                              </a>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(item)} title="Klik untuk ubah status"
                              className={`px-3 py-1 rounded-full font-bold border cursor-pointer ${item.status === 'Aktif' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}
                            >
                              {item.status || 'Tutup'}
                            </button>
                          </td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button type="button" onClick={() => setModal({ type: 'detail', item })} title="Detail" className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"><Eye className="w-4 h-4" /></button>
                              <button type="button" onClick={() => openFormModal(item)} title="Edit" className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"><Pencil className="w-4 h-4" /></button>
                              <button type="button" onClick={() => openFormModal(item, true)} title="Duplikat" className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"><Copy className="w-4 h-4" /></button>
                              <button type="button" onClick={() => setModal({ type: 'delete', item })} title="Hapus" className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr><td colSpan="6" className="p-8 text-center text-slate-400">Tidak ada data lowongan ditemukan.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-3">
              <p>Menampilkan <b>{filteredData.length ? (page - 1) * perPage + 1 : 0}-{Math.min(page * perPage, filteredData.length)}</b> dari <b>{filteredData.length}</b> data</p>
              <div className="flex items-center gap-2">
                <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }} className="bg-slate-100 rounded-lg px-2 py-1 font-bold text-slate-800">
                  {[5, 10, 25].map((n) => <option key={n} value={n}>{n} / hal</option>)}
                </select>
                <button type="button" disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
                <span className="font-semibold text-slate-700">{page} / {totalPages}</span>
                <button type="button" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)} className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* MODAL TAMBAH / EDIT */}
      {modal.type === 'form' && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-lg font-black text-slate-900">{modal.isEdit ? 'Edit Lowongan' : 'Tambah Lowongan Baru'}</h3>
              <button type="button" onClick={() => setModal({ type: null, isEdit: false, item: null })} className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleFormSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block font-bold mb-1">Posisi Lowongan <span className="text-red-500">*</span></label>
                  <input required value={formData.posisi} onChange={(e) => setFormData({ ...formData, posisi: e.target.value })} placeholder="Contoh: Frontend Developer Intern" className={INPUT_CLS} />
                </div>
                <div>
                  <label className="block font-bold mb-1">Nama Perusahaan <span className="text-red-500">*</span></label>
                  <input required value={formData.perusahaan} onChange={(e) => setFormData({ ...formData, perusahaan: e.target.value })} placeholder="Contoh: PT Infineon Batam" className={INPUT_CLS} />
                </div>
                <div>
                  <label className="block font-bold mb-1">Inisial / URL Logo &amp; Poster (Opsional)</label>
                  <input value={formData.logo} onChange={(e) => setFormData({ ...formData, logo: e.target.value })} placeholder="INF atau https://..." className={INPUT_CLS} />
                </div>
                <div>
                  <label className="block font-bold mb-1">Tipe Lowongan <span className="text-red-500">*</span></label>
                  <select value={formData.tipe} onChange={(e) => setFormData({ ...formData, tipe: e.target.value })} className={INPUT_CLS}>
                    {TIPE_LIST.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Kategori <span className="text-red-500">*</span></label>
                  <select value={formData.kategori} onChange={(e) => setFormData({ ...formData, kategori: e.target.value })} className={INPUT_CLS}>
                    {KATEGORI_LIST.map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Lokasi / Kawasan Industri (Opsional)</label>
                  <input value={formData.lokasi} onChange={(e) => setFormData({ ...formData, lokasi: e.target.value })} placeholder="Contoh: Batamindo Industrial Park" className={INPUT_CLS} />
                </div>
                <div>
                  <label className="block font-bold mb-1">Periode (Sesuai aturan perusahaan)</label>
                  <input value={formData.periode} onChange={(e) => setFormData({ ...formData, periode: e.target.value })} className={INPUT_CLS} />
                </div>
                <div>
                  <label className="block font-bold mb-1">Kuota Kebutuhan (Opsional)</label>
                  <input value={formData.kuota} onChange={(e) => setFormData({ ...formData, kuota: e.target.value })} placeholder="Contoh: 3 Orang" className={INPUT_CLS} />
                </div>
                <div>
                  <label className="block font-bold mb-1">Batas Pendaftaran <span className="text-red-500">*</span></label>
                  <input required value={formData.batas} onChange={(e) => setFormData({ ...formData, batas: e.target.value })} placeholder="Contoh: 20 Desember 2026" className={INPUT_CLS} />
                </div>
                <div>
                  <label className="block font-bold mb-1">Link Portal Eksternal / Poster <span className="text-red-500">*</span></label>
                  <input type="url" required value={formData.linkEksternal} onChange={(e) => setFormData({ ...formData, linkEksternal: e.target.value })} placeholder="https://myinternship.polibatam.ac.id" className={INPUT_CLS} />
                </div>
                <div>
                  <label className="block font-bold mb-1">Status <span className="text-red-500">*</span></label>
                  <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className={INPUT_CLS}>
                    <option value="Aktif">Aktif</option>
                    <option value="Tutup">Tutup</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold mb-1">Deskripsi Pekerjaan <span className="text-red-500">*</span></label>
                  <textarea required rows="3" value={formData.deskripsi} onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })} className={INPUT_CLS} />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold mb-1">Kualifikasi (Paragraf) <span className="text-red-500">*</span></label>
                  <textarea required rows="3" value={formData.kualifikasi} onChange={(e) => setFormData({ ...formData, kualifikasi: e.target.value })} className={INPUT_CLS} />
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button type="button" onClick={() => setModal({ type: null, isEdit: false, item: null })} className="px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 rounded-xl">Batal</button>
                <button type="submit" disabled={isSubmitting} className="px-5 py-2 bg-[#1b439c] hover:bg-blue-800 text-white font-bold rounded-xl cursor-pointer">
                  {isSubmitting ? 'Menyimpan...' : modal.isEdit ? 'Simpan Perubahan' : 'Tambah Lowongan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETAIL */}
      {modal.type === 'detail' && modal.item && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-3">
                {renderLogo(modal.item.logo, modal.item.perusahaan ?? modal.item.nama_perusahaan)}
                <div>
                  <h3 className="text-base font-black text-slate-900">{modal.item.posisi ?? modal.item.judul_lowongan}</h3>
                  <p className="text-xs font-semibold text-slate-500">{modal.item.perusahaan ?? modal.item.nama_perusahaan}</p>
                </div>
              </div>
              <button type="button" onClick={() => setModal({ type: null, isEdit: false, item: null })} className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-700">
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                <span className="font-bold">{modal.item.tipe || '-'} • {modal.item.kategori || '-'}</span>
                <span className={`px-2.5 py-0.5 rounded-full font-bold ${modal.item.status === 'Aktif' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{modal.item.status || 'Tutup'}</span>
              </div>
              <div>
                <p className="font-bold text-slate-900 mb-1">Deskripsi Pekerjaan</p>
                <p className="bg-slate-50 p-3 rounded-xl whitespace-pre-line">{modal.item.deskripsi || '-'}</p>
              </div>
              <div>
                <p className="font-bold text-slate-900 mb-1">Kualifikasi</p>
                <p className="bg-slate-50 p-3 rounded-xl whitespace-pre-line">{modal.item.kualifikasi || '-'}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div><span className="text-slate-400 block">Lokasi</span><b>{modal.item.lokasi ?? modal.item.kawasan_industri ?? '-'}</b></div>
                <div><span className="text-slate-400 block">Periode</span><b>{modal.item.periode || '-'}</b></div>
                <div><span className="text-slate-400 block">Kuota</span><b>{modal.item.kuota || '-'}</b></div>
                <div><span className="text-slate-400 block">Batas Daftar</span><b>{modal.item.batas || '-'}</b></div>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <span className="text-slate-400 block">Link Eksternal / Poster</span>
                <a href={modal.item.linkEksternal ?? modal.item.link_eksternal} target="_blank" rel="noreferrer" className="text-blue-600 font-bold hover:underline break-all">
                  {modal.item.linkEksternal ?? modal.item.link_eksternal ?? '-'}
                </a>
              </div>
            </div>
            <div className="p-4 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => openFormModal(modal.item)} className="px-4 py-2 border border-slate-200 rounded-xl font-bold">Edit</button>
              <button type="button" onClick={() => setModal({ type: null, isEdit: false, item: null })} className="px-5 py-2 bg-[#1b439c] text-white font-bold rounded-xl">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL HAPUS */}
      {modal.type === 'delete' && modal.item && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 text-center">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3"><AlertCircle className="w-6 h-6" /></div>
            <h3 className="text-base font-black text-slate-900">Hapus Lowongan ini?</h3>
            <p className="text-xs text-slate-500 mt-1 mb-6">
              Yakin menghapus <b>{modal.item.posisi ?? modal.item.judul_lowongan}</b> di <b>{modal.item.perusahaan ?? modal.item.nama_perusahaan}</b> secara permanen?
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setModal({ type: null, isEdit: false, item: null })} className="px-4 py-2.5 rounded-xl font-bold text-xs bg-slate-100 w-full">Batal</button>
              <button type="button" onClick={handleDelete} disabled={isSubmitting} className="px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-red-600 hover:bg-red-700 w-full cursor-pointer">
                {isSubmitting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}