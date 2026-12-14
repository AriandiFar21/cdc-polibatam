import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { API_BASE_URL } from '../../config/api';

export default function JobDetailPage() {
    const { id } = useParams();
    const [job, setJob] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchJobDetail = async () => {
            setIsLoading(true);
            try {
                const response = await fetch(`${API_BASE_URL}/lowongan/${id}`);
                if (!response.ok) {
                    throw new Error('Lowongan tidak ditemukan');
                }
                const data = await response.json();
                setJob(data?.data ?? data);
            } catch (error) {
                console.error('Error fetch detail lowongan:', error);
                setJob(null);
            } finally {
                setIsLoading(false);
            }
        };

        fetchJobDetail();
    }, [id]);

    // 1. State Loading saat mengambil data dari MySQL
    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 pt-40 pb-20 flex flex-col items-center justify-center font-sans">
                <div className="w-12 h-12 border-4 border-blue-900 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-sm font-bold text-gray-500">Memuat detail lowongan...</p>
            </div>
        );
    }

    // 2. State jika ID tidak ditemukan di database
    if (!job) {
        return (
            <div className="min-h-screen bg-gray-50 pt-40 pb-20 text-center font-sans px-6">
                <h2 className="text-3xl font-bold text-gray-800 mb-4">Lowongan Tidak Ditemukan</h2>
                <p className="text-gray-600 mb-8">Maaf, informasi lowongan yang Anda cari tidak tersedia atau sudah dihapus.</p>
                <Link to="/lowongan" className="bg-blue-900 text-white px-6 py-3 rounded-2xl font-bold hover:bg-blue-800 transition-colors">
                    ← Kembali ke Daftar Lowongan
                </Link>
            </div>
        );
    }

    const posisi = job.posisi ?? job.judul_lowongan ?? 'Lowongan Kerja';
    const perusahaan = job.perusahaan ?? job.nama_perusahaan ?? 'Perusahaan Mitra';
    const statusVal = job.status ?? job.status_lowongan ?? 'Dibuka';
    const isClosed = statusVal === 'Tutup' || statusVal === 'Ditutup';

    const tipe = job.tipe ?? 'Full-Time';
    const kategori = job.kategori ?? 'Karier / Magang';
    const logoSrc = job.logo_foto || job.logo || '';
    const isLogoUrl = Boolean(logoSrc && /^(https?:\/\/|\/)/.test(logoSrc));

    const lokasi =
        job.lokasi ??
        ([job.kawasan_industri, job.sistem_kerja].filter(Boolean).join(' • ') || 'Sesuai penempatan');
    const periode = job.periode ?? 'Sesuai ketentuan';
    const kuota = job.kuota ?? 'Tidak dibatasi';
    const batas = job.batas ?? 'Sesuai informasi mitra';
    const linkPendaftaran = job.linkEksternal ?? job.link_portal ?? '#';

    return (
        <div className="min-h-screen bg-gray-50 pt-32 pb-24 font-sans">
            <div className="max-w-5xl mx-auto px-6 lg:px-12">

                {/* Back Button */}
                <div className="mb-8">
                    <Link to="/lowongan" className="inline-flex items-center gap-2 text-sm font-bold text-blue-900 hover:underline">
                        <span>←</span> Kembali ke Daftar Lowongan
                    </Link>
                </div>

                {/* Main Card Header */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="bg-white rounded-3xl p-8 lg:p-10 border border-gray-200 shadow-sm mb-8"
                >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-gray-100">
                        <div className="flex items-center gap-5">
                            {isLogoUrl ? (
                                <img
                                    src={logoSrc}
                                    alt={perusahaan}
                                    className="w-20 h-20 rounded-3xl object-cover border border-gray-200 shrink-0 shadow-sm"
                                />
                            ) : (
                                <div className="w-20 h-20 bg-blue-50 text-blue-900 rounded-3xl flex items-center justify-center font-extrabold text-2xl border border-blue-100 shrink-0 shadow-inner">
                                    {logoSrc || 'CDC'}
                                </div>
                            )}

                            <div>
                                <div className="flex flex-wrap items-center gap-2 mb-2">
                                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${tipe === 'Full-Time'
                                        ? 'bg-green-100 text-green-700'
                                        : tipe?.includes('Magang')
                                            ? 'bg-yellow-100 text-yellow-800'
                                            : 'bg-purple-100 text-purple-700'
                                        }`}>
                                        {tipe} • {kategori}
                                    </span>

                                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${isClosed ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                                        }`}>
                                        {statusVal}
                                    </span>
                                </div>
                                <h1 className="text-3xl lg:text-4xl font-extrabold text-blue-950">{posisi}</h1>
                                <p className="text-blue-900 font-semibold text-lg mt-1">{perusahaan}</p>
                            </div>
                        </div>

                        {/* Tombol Aksi Eksternal */}
                        <div className="shrink-0">
                            {isClosed ? (
                                <button
                                    disabled
                                    className="w-full md:w-auto bg-gray-200 text-gray-500 font-bold py-4 px-8 rounded-2xl cursor-not-allowed text-center"
                                >
                                    Pendaftaran Ditutup
                                </button>
                            ) : (
                                <a
                                    href={linkPendaftaran}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="w-full md:w-auto bg-blue-900 hover:bg-blue-800 text-white font-bold py-4 px-8 rounded-2xl transition-all shadow-lg text-center flex items-center justify-center gap-3 group"
                                >
                                    <span>Daftar Sekarang (Eksternal)</span>
                                    <span className="group-hover:translate-x-1 transition-transform">↗</span>
                                </a>
                            )}
                        </div>
                    </div>

                    {/* Quick Meta Info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-6 text-sm text-gray-600">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-gray-50 flex items-center justify-center text-blue-900 font-bold border border-gray-200 shrink-0">📍</div>
                            <div>
                                <p className="text-xs text-gray-400">Lokasi Penempatan</p>
                                <p className="font-bold text-gray-800">{lokasi}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-gray-50 flex items-center justify-center text-blue-900 font-bold border border-gray-200 shrink-0">🗓️</div>
                            <div>
                                <p className="text-xs text-gray-400">Periode</p>
                                <p className="font-bold text-gray-800">{periode}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-gray-50 flex items-center justify-center text-blue-900 font-bold border border-gray-200 shrink-0">👥</div>
                            <div>
                                <p className="text-xs text-gray-400">Kuota Kebutuhan</p>
                                <p className="font-bold text-gray-800">{kuota}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-gray-50 flex items-center justify-center text-blue-900 font-bold border border-gray-200 shrink-0">⏳</div>
                            <div>
                                <p className="text-xs text-gray-400">Batas Pendaftaran</p>
                                <p className="font-bold text-red-600">{batas}</p>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Content Details Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    {/* Left Column: Deskripsi & Kualifikasi */}
                    <div className="lg:col-span-2 space-y-8">
                        <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm">
                            <h2 className="text-xl font-bold text-blue-950 mb-4 flex items-center gap-2">
                                <span className="text-yellow-500">//</span> Deskripsi Pekerjaan
                            </h2>
                            <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                                {job.deskripsi || 'Belum ada deskripsi detail.'}
                            </p>
                        </div>

                        {job.kualifikasi && (
                            <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm">
                                <h2 className="text-xl font-bold text-blue-950 mb-4 flex items-center gap-2">
                                    <span className="text-yellow-500">//</span> Kualifikasi Kandidat
                                </h2>
                                <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                                    {job.kualifikasi}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Right Column: Info Portal & Tautan */}
                    <div className="space-y-8">
                        <div className="bg-blue-950 text-white rounded-3xl p-8 shadow-lg relative overflow-hidden">
                            <div className="absolute -right-10 -bottom-10 text-8xl font-black text-blue-900/40 select-none pointer-events-none">
                                CDC
                            </div>
                            <h2 className="text-lg font-bold mb-4 text-yellow-400 relative z-10">Ringkasan Program</h2>
                            <ul className="space-y-3 text-sm text-blue-100 relative z-10">
                                <li className="flex justify-between border-b border-blue-900 pb-2">
                                    <span className="text-blue-300">Tipe:</span>
                                    <span className="font-bold text-white">{tipe}</span>
                                </li>
                                <li className="flex justify-between border-b border-blue-900 pb-2">
                                    <span className="text-blue-300">Bidang:</span>
                                    <span className="font-bold text-white">{kategori}</span>
                                </li>
                                <li className="flex justify-between">
                                    <span className="text-blue-300">Status:</span>
                                    <span className="font-bold text-yellow-400">{statusVal}</span>
                                </li>
                            </ul>
                        </div>

                        {/* Peringatan / Info Portal */}
                        <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm">
                            <h3 className="font-bold text-gray-900 mb-2">Informasi Pengajuan</h3>
                            <p className="text-xs text-gray-500 leading-relaxed mb-6">
                                Portal Career Development Center (CDC) Politeknik Negeri Batam tidak memungut biaya apapun dalam proses penyaluran kerja dan tidak menyediakan sistem lamaran internal. Seluruh proses pendaftaran dilakukan melalui tautan eksternal perusahaan mitra resmi.
                            </p>
                            {!isClosed && (
                                <a
                                    href={linkPendaftaran}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="block w-full bg-yellow-400 hover:bg-yellow-500 text-blue-950 font-bold py-3 px-4 rounded-2xl text-center text-sm transition-colors shadow-sm"
                                >
                                    Kunjungi Tautan Pendaftaran ↗
                                </a>
                            )}
                        </div>
                    </div>

                </div>

            </div>
        </div>
    );
}