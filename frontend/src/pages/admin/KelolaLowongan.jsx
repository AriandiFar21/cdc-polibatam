import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Header from '../../Admin/Header';
import Sidebar from '../../Admin/Sidebar';
import { API_BASE_URL } from '../../config/api';
import {
  Briefcase, CheckCircle2, AlertCircle, Search, Plus, ExternalLink,
  ChevronLeft, ChevronRight, Eye, Pencil, Trash2, X, Copy, RefreshCw, Check
} from 'lucide-react';

const SISTEM_KERJA_SUGGESTIONS = [
  'Full-Time • On-Site',
  'Full-Time • Hybrid',
  'Full-Time • Remote',
  'Muka Kuning • On-Site',
  'Batam Center • On-Site',
  'Batu Ampar • On-Site',
  'Magang Kerja Sama',
  'Magang Mandiri',
  'Contract',
];

const INPUT_CLS =
  'w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500';
const SELECT_CLS =
  'bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500';

const EMPTY_FORM = {
  id_lowongan: null,
  judul_lowongan: '',
  nama_perusahaan: '',
  logo_foto: '',
  kawasan_industri: '',
  sistem_kerja: 'Full-Time • On-Site',
  deskripsi: '',
  status_lowongan: 'Dibuka',
  link_portal: '',
};

const CompanyLogo = ({ src, name }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const isUrl = Boolean(src && /^(https?:\/\/|\/)/i.test(src));

  if (isUrl && !imgFailed) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setImgFailed(true)}
        className="w-10 h-10 rounded-xl object-cover border border-slate-200 flex-shrink-0 bg-slate-100"
      />
    );
  }

  return (
    <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1b439c] border border-blue-100 flex items-center justify-center font-extrabold text-xs flex-shrink-0">
      {(src && !isUrl ? src : name?.slice(0, 3))?.toUpperCase() || 'CDC'}
    </div>
  );
};

export default function KelolaLowongan() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [lowonganData, setLowonganData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  // Filter & Pagination
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ status: 'Semua', sistem: 'Semua' });
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Modal state ('form' | 'detail' | 'delete' | null)
  const [modal, setModal] = useState({ type: null, isEdit: false, item: null });
  const [formData, setFormData] = useState(EMPTY_FORM);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchLowongan = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');
    try {
      const res = await fetch(`${API_BASE_URL}/lowongan`);
      if (!res.ok) throw new Error(`HTTP ${res.status}: Gagal memuat data dari server.`);
      const data = await res.json();
      setLowonganData(Array.isArray(data) ? data : data.data ?? []);
    } catch {
      setFetchError(
        'Gagal terhubung ke backend (port 5050). Pastikan Express & MySQL berjalan.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLowongan();
  }, [fetchLowongan]);

  // Daftar opsi filter sistem_kerja diambil dari data yang ada
  const sistemOptions = useMemo(() => {
    const unique = new Set(
      lowonganData.map((d) => d.sistem_kerja).filter(Boolean)
    );
    return Array.from(unique);
  }, [lowonganData]);

  // Filtering & Pagination
  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lowonganData.filter((d) => {
      const matchSearch =
        !q ||
        (d.judul_lowongan || '').toLowerCase().includes(q) ||
        (d.nama_perusahaan || '').toLowerCase().includes(q) ||
        (d.kawasan_industri || '').toLowerCase().includes(q) ||
        (d.sistem_kerja || '').toLowerCase().includes(q);
      const matchStatus =
        filters.status === 'Semua' || d.status_lowongan === filters.status;
      const matchSistem =
        filters.sistem === 'Semua' || d.sistem_kerja === filters.sistem;
      return matchSearch && matchStatus && matchSistem;
    });
  }, [lowonganData, search, filters]);

  const totalPages = Math.ceil(filteredData.length / perPage) || 1;
  const safePage = Math.min(page, totalPages);
  const paginatedData = filteredData.slice(
    (safePage - 1) * perPage,
    safePage * perPage
  );

  const totalDibuka = lowonganData.filter(
    (d) => d.status_lowongan === 'Dibuka'
  ).length;

  const statsCards = [
    {
      label: 'TOTAL LOWONGAN',
      val: lowonganData.length,
      sub: 'posisi',
      icon: Briefcase,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'DIBUKA (TAYANG)',
      val: totalDibuka,
      sub: `${lowonganData.length ? Math.round((totalDibuka / lowonganData.length) * 100) : 0}% aktif`,
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'DITUTUP (ARSIP)',
      val: lowonganData.length - totalDibuka,
      sub: 'arsip',
      icon: AlertCircle,
      color: 'bg-red-50 text-red-600',
    },
  ];

  // Modal Triggers (Tambah, Edit, Duplikat)
  const openFormModal = (item = null, isDuplicate = false) => {
    if (!item) {
      setFormData(EMPTY_FORM);
      setModal({ type: 'form', isEdit: false, item: null });
      return;
    }

    setFormData({
      id_lowongan: isDuplicate ? null : item.id_lowongan,
      judul_lowongan: isDuplicate
        ? `${item.judul_lowongan || ''} (Batch Baru)`
        : item.judul_lowongan || '',
      nama_perusahaan: item.nama_perusahaan || '',
      logo_foto: item.logo_foto || '',
      kawasan_industri: item.kawasan_industri || '',
      sistem_kerja: item.sistem_kerja || 'Full-Time • On-Site',
      deskripsi: item.deskripsi || '',
      status_lowongan: isDuplicate ? 'Dibuka' : item.status_lowongan || 'Dibuka',
      link_portal: item.link_portal || '',
    });
    setModal({ type: 'form', isEdit: !isDuplicate, item });
    if (isDuplicate) notify('Data disalin ke formulir baru.');
  };

  // CRUD Handlers
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      judul_lowongan: formData.judul_lowongan.trim(),
      nama_perusahaan: formData.nama_perusahaan.trim(),
      logo_foto:
        formData.logo_foto.trim() ||
        formData.nama_perusahaan.trim().slice(0, 3).toUpperCase() ||
        'CDC',
      kawasan_industri: formData.kawasan_industri.trim(),
      sistem_kerja: formData.sistem_kerja.trim(),
      deskripsi: formData.deskripsi.trim(),
      status_lowongan: formData.status_lowongan || 'Dibuka',
      link_portal: formData.link_portal.trim(),
    };

    if (
      !payload.judul_lowongan ||
      !payload.nama_perusahaan ||
      !payload.kawasan_industri ||
      !payload.sistem_kerja ||
      !payload.deskripsi ||
      !payload.link_portal
    ) {
      notify('Semua field wajib harus diisi!', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const url = modal.isEdit
        ? `${API_BASE_URL}/lowongan/${formData.id_lowongan}`
        : `${API_BASE_URL}/lowongan`;
      const res = await fetch(url, {
        method: modal.isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          result.error || result.message || 'Gagal menyimpan data lowongan.'
        );
      }

      await fetchLowongan();
      setModal({ type: null, isEdit: false, item: null });
      notify(
        modal.isEdit
          ? 'Lowongan berhasil diperbarui!'
          : 'Lowongan baru berhasil ditambahkan!'
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (item) => {
    const newStatus = item.status_lowongan === 'Dibuka' ? 'Ditutup' : 'Dibuka';
    try {
      const res = await fetch(`${API_BASE_URL}/lowongan/${item.id_lowongan}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...item, status_lowongan: newStatus }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          result.error || result.message || 'Gagal mengubah status.'
        );
      }
      setLowonganData((prev) =>
        prev.map((r) =>
          r.id_lowongan === item.id_lowongan
            ? { ...r, status_lowongan: newStatus }
            : r
        )
      );
      notify(`Status diubah menjadi ${newStatus}.`);
    } catch (err) {
      notify(err.message || 'Gagal mengubah status.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!modal.item) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(
        `${API_BASE_URL}/lowongan/${modal.item.id_lowongan}`,
        { method: 'DELETE' }
      );
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          result.error || result.message || 'Gagal menghapus data.'
        );
      }
      setLowonganData((prev) =>
        prev.filter((r) => r.id_lowongan !== modal.item.id_lowongan)
      );
      setModal({ type: null, isEdit: false, item: null });
      notify('Lowongan berhasil dihapus.');
    } catch (err) {
      notify(err.message || 'Gagal menghapus data.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 font-sans text-slate-800">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[60] flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-xs font-bold text-white max-w-sm ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-slate-900'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <Header onMenuClick={() => setIsSidebarOpen(true)} />
      <div className="flex flex-1 relative">
        <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

        <main className="flex-1 p-6 space-y-6 overflow-y-auto w-full">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {statsCards.map(({ label, val, sub, icon: Icon, color }, i) => (
              <div
                key={i}
                className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between"
              >
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase">
                    {label}
                  </p>
                  <p className="text-2xl font-black text-slate-900 mt-0.5">
                    {val}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      {sub}
                    </span>
                  </p>
                </div>
                <div className={`p-2.5 rounded-lg ${color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            ))}
          </div>

          {/* Page Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-400">
                CDC Polibatam &gt;{' '}
                <span className="text-blue-600">Kelola Lowongan Kerja</span>
              </p>
              <h1 className="text-2xl font-black text-slate-900 mt-1">
                Kelola Lowongan Kerja
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={fetchLowongan}
                className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold px-3 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => openFormModal()}
                className="bg-[#1b439c] hover:bg-blue-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Lowongan</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari posisi, perusahaan, kawasan industri, atau sistem kerja..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={filters.sistem}
                onChange={(e) => {
                  setFilters({ ...filters, sistem: e.target.value });
                  setPage(1);
                }}
                className={SELECT_CLS}
              >
                <option value="Semua">Semua Sistem Kerja</option>
                {sistemOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={filters.status}
                onChange={(e) => {
                  setFilters({ ...filters, status: e.target.value });
                  setPage(1);
                }}
                className={SELECT_CLS}
              >
                <option value="Semua">Semua Status</option>
                <option value="Dibuka">Dibuka</option>
                <option value="Ditutup">Ditutup</option>
              </select>
            </div>
          </div>

          {fetchError && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl flex items-center justify-between text-xs font-semibold gap-2">
              <span>{fetchError}</span>
              <button
                type="button"
                onClick={fetchLowongan}
                className="px-3 py-1.5 bg-red-600 text-white rounded-lg font-bold cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[740px]">
                <thead className="bg-slate-50 text-slate-400 font-bold uppercase border-b border-slate-100">
                  <tr>
                    <th className="p-4">LOWONGAN &amp; PERUSAHAAN</th>
                    <th className="p-4">SISTEM KERJA</th>
                    <th className="p-4">KAWASAN INDUSTRI</th>
                    <th className="p-4">LINK PORTAL</th>
                    <th className="p-4 text-center">STATUS</th>
                    <th className="p-4 text-center">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {isLoading ? (
                    <tr>
                      <td colSpan="6" className="p-8 text-center text-slate-400">
                        Memuat data dari MySQL...
                      </td>
                    </tr>
                  ) : paginatedData.length > 0 ? (
                    paginatedData.map((item) => (
                      <tr key={item.id_lowongan} className="hover:bg-slate-50/80">
                        <td className="p-4 flex items-center gap-3">
                          <CompanyLogo
                            src={item.logo_foto}
                            name={item.nama_perusahaan}
                          />
                          <div>
                            <p className="font-bold text-slate-900 text-sm">
                              {item.judul_lowongan}
                            </p>
                            <p className="text-slate-500">
                              {item.nama_perusahaan}
                            </p>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 rounded-md text-[10px] font-bold border bg-blue-50 text-blue-700 border-blue-200 inline-block">
                            {item.sistem_kerja || '-'}
                          </span>
                        </td>
                        <td className="p-4">
                          <p className="font-semibold text-slate-700">
                            {item.kawasan_industri || '-'}
                          </p>
                        </td>
                        <td className="p-4">
                          {item.link_portal ? (
                            <a
                              href={item.link_portal}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                            >
                              <span className="truncate max-w-[140px]">
                                {item.link_portal.replace(/^https?:\/\//i, '')}
                              </span>
                              <ExternalLink className="w-3 h-3 flex-shrink-0" />
                            </a>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="p-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item)}
                            title="Klik untuk ubah status Dibuka/Ditutup"
                            className={`px-3 py-1 rounded-full font-bold border cursor-pointer ${
                              item.status_lowongan === 'Dibuka'
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {item.status_lowongan || 'Ditutup'}
                          </button>
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setModal({ type: 'detail', isEdit: false, item })
                              }
                              title="Detail"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openFormModal(item)}
                              title="Edit"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openFormModal(item, true)}
                              title="Duplikat"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setModal({ type: 'delete', isEdit: false, item })
                              }
                              title="Hapus"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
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
                        Tidak ada data lowongan ditemukan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-3">
              <p>
                Menampilkan{' '}
                <b>
                  {filteredData.length ? (safePage - 1) * perPage + 1 : 0}-
                  {Math.min(safePage * perPage, filteredData.length)}
                </b>{' '}
                dari <b>{filteredData.length}</b> data
              </p>
              <div className="flex items-center gap-2">
                <select
                  value={perPage}
                  onChange={(e) => {
                    setPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                  className="bg-slate-100 rounded-lg px-2 py-1 font-bold text-slate-800 cursor-pointer"
                >
                  {[5, 10, 25].map((n) => (
                    <option key={n} value={n}>
                      {n} / hal
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-semibold text-slate-700">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                  className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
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
              <h3 className="text-lg font-black text-slate-900">
                {modal.isEdit ? 'Edit Lowongan' : 'Tambah Lowongan Baru'}
              </h3>
              <button
                type="button"
                onClick={() =>
                  setModal({ type: null, isEdit: false, item: null })
                }
                className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={handleFormSubmit}
              className="p-6 overflow-y-auto space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block font-bold mb-1">
                    Judul Lowongan <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    value={formData.judul_lowongan}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        judul_lowongan: e.target.value,
                      })
                    }
                    placeholder="Contoh: Senior Frontend Engineer"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    Nama Perusahaan <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    value={formData.nama_perusahaan}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        nama_perusahaan: e.target.value,
                      })
                    }
                    placeholder="Contoh: PT Pegatron Technology Batam"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    Inisial / URL Logo &amp; Foto (Opsional)
                  </label>
                  <input
                    value={formData.logo_foto}
                    onChange={(e) =>
                      setFormData({ ...formData, logo_foto: e.target.value })
                    }
                    placeholder="PTB atau https://..."
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    Kawasan Industri / Lokasi{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    value={formData.kawasan_industri}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        kawasan_industri: e.target.value,
                      })
                    }
                    placeholder="Contoh: Batamindo Industrial Park"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    Sistem Kerja <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    list="sistem-kerja-list"
                    value={formData.sistem_kerja}
                    onChange={(e) =>
                      setFormData({ ...formData, sistem_kerja: e.target.value })
                    }
                    placeholder="Contoh: Muka Kuning • On-Site"
                    className={INPUT_CLS}
                  />
                  <datalist id="sistem-kerja-list">
                    {SISTEM_KERJA_SUGGESTIONS.map((opt) => (
                      <option key={opt} value={opt} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    Link Portal Pendaftaran{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="url"
                    required
                    value={formData.link_portal}
                    onChange={(e) =>
                      setFormData({ ...formData, link_portal: e.target.value })
                    }
                    placeholder="https://careers.pegatroncorp.com"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    Status Lowongan <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.status_lowongan}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status_lowongan: e.target.value,
                      })
                    }
                    className={INPUT_CLS}
                  >
                    <option value="Dibuka">Dibuka</option>
                    <option value="Ditutup">Ditutup</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold mb-1">
                    Deskripsi Pekerjaan &amp; Kualifikasi{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    required
                    rows="5"
                    value={formData.deskripsi}
                    onChange={(e) =>
                      setFormData({ ...formData, deskripsi: e.target.value })
                    }
                    placeholder="Tuliskan deskripsi pekerjaan, persyaratan, atau info batas pendaftaran..."
                    className={INPUT_CLS}
                  />
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setModal({ type: null, isEdit: false, item: null })
                  }
                  className="px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#1b439c] hover:bg-blue-800 disabled:opacity-60 text-white font-bold rounded-xl cursor-pointer"
                >
                  {isSubmitting
                    ? 'Menyimpan...'
                    : modal.isEdit
                    ? 'Simpan Perubahan'
                    : 'Tambah Lowongan'}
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
                <CompanyLogo
                  src={modal.item.logo_foto}
                  name={modal.item.nama_perusahaan}
                />
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {modal.item.judul_lowongan}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500">
                    {modal.item.nama_perusahaan}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setModal({ type: null, isEdit: false, item: null })
                }
                className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-700">
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl gap-2">
                <span className="font-bold">
                  {modal.item.sistem_kerja || '-'}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-bold whitespace-nowrap ${
                    modal.item.status_lowongan === 'Dibuka'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {modal.item.status_lowongan || 'Ditutup'}
                </span>
              </div>
              <div>
                <p className="font-bold text-slate-900 mb-1">
                  Kawasan Industri / Lokasi
                </p>
                <p className="bg-slate-50 p-3 rounded-xl font-semibold">
                  {modal.item.kawasan_industri || '-'}
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-900 mb-1">Deskripsi</p>
                <p className="bg-slate-50 p-3 rounded-xl whitespace-pre-line">
                  {modal.item.deskripsi || '-'}
                </p>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <span className="text-slate-400 block">Link Portal</span>
                {modal.item.link_portal ? (
                  <a
                    href={modal.item.link_portal}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 font-bold hover:underline break-all"
                  >
                    {modal.item.link_portal}
                  </a>
                ) : (
                  <span>-</span>
                )}
              </div>
            </div>
            <div className="p-4 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => openFormModal(modal.item)}
                className="px-4 py-2 border border-slate-200 rounded-xl font-bold cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() =>
                  setModal({ type: null, isEdit: false, item: null })
                }
                className="px-5 py-2 bg-[#1b439c] text-white font-bold rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL HAPUS */}
      {modal.type === 'delete' && modal.item && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 text-center">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-black text-slate-900">
              Hapus Lowongan ini?
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-6">
              Yakin menghapus <b>{modal.item.judul_lowongan}</b> di{' '}
              <b>{modal.item.nama_perusahaan}</b> secara permanen?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() =>
                  setModal({ type: null, isEdit: false, item: null })
                }
                className="px-4 py-2.5 rounded-xl font-bold text-xs bg-slate-100 w-full cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 w-full cursor-pointer"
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