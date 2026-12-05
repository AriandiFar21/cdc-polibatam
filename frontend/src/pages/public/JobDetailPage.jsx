import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const API_URL = 'http://localhost:5050/api/lowongan';

export default function JobDetailPage() {
    const { id } = useParams();
    const [job, setJob] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        const fetchJobDetail = async () => {
            setIsLoading(true);
            setNotFound(false);
            setImgError(false);

            try {
                const response = await fetch(`${API_URL}/${id}`);
                if (!response.ok) {
                    setNotFound(true);
                    return;
                }
                const data = await response.json();
                setJob(data);
            } catch (error) {
                console.error('Error fetchJobDetail:', error);
                setNotFound(true);
            } finally {
                setIsLoading(false);
            }
        };

        fetchJobDetail();
    }, [id]);

    // Helper inisial perusahaan jika logo_foto kosong atau gagal dimuat
    const getInitials = (name = '') => {
        return (
            name
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((word) => word[0].toUpperCase())
                .join('') || 'CDC'
        );
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 pt-40 pb-20 flex flex-col items-center justify-start font-sans">
                <div className="w-12 h-12 border-4 border-blue-900 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-sm font-semibold text-gray-500">Memuat detail lowongan...</p>
            </div>
        );
    }

    if (notFound || !job) {
        return (
            <div className="min-h-screen bg-gray-50 pt-40 pb-20 text-center font-sans px-6">
                <h2 className="text-3xl font-bold text-gray-800 mb-4">Lowongan Tidak Ditemukan</h2>
                <p className="text-gray-600 mb-8">
                    Maaf, informasi lowongan yang Anda cari tidak tersedia atau sudah kedaluwarsa.
                </p>
                <Link
                    to="/lowongan"
                    className="bg-blue-900 text-white px-6 py-3 rounded-2xl font-bold hover:bg-blue-800 transition-colors"
                >
                    ← Kembali ke Daftar Lowongan
                </Link>
            </div>
        );
    }

    const isOpen = job.status === 'Aktif' && job.link && job.link !== '#';

    return (
        <div className="min-h-screen bg-gray-50 pt-32 pb-24 font-sans">
            <div className="max-w-5xl mx-auto px-6 lg:px-12">

                {/* Back Button */}
                <div className="mb-8">
                    <Link
                        to="/lowongan"
                        className="inline-flex items-center gap-2 text-sm font-bold text-blue-900 hover:underline"
                    >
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
                            {job.img && !imgError ? (
                                <img
                                    src={job.img}
                                    alt={job.perusahaan}
                                    onError={() => setImgError(true)}
                                    className="w-20 h-20 rounded-3xl object-cover border border-blue-100 shrink-0 shadow-inner bg-blue-50"
                                />
                            ) : (
                                <div className="w-20 h-20 bg-blue-50 text-blue-900 rounded-3xl flex items-center justify-center font-extrabold text-2xl border border-blue-100 shrink-0 shadow-inner">
                                    {getInitials(job.perusahaan)}
                                </div>
                            )}

                            <div>
                                <div className="flex flex-wrap items-center gap-2 mb-2">
                                    <span
                                        className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                                            job.status === 'Aktif'
                                                ? 'bg-green-100 text-green-700'
                                                : 'bg-gray-100 text-gray-600'
                                        }`}
                                    >
                                        {job.status === 'Aktif' ? 'Lowongan Dibuka' : 'Pendaftaran Ditutup'}
                                    </span>
                                    {job.subLokasi && (
                                        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-900">
                                            {job.subLokasi}
                                        </span>
                                    )}
                                </div>
                                <h1 className="text-3xl lg:text-4xl font-extrabold text-blue-950">
                                    {job.judul}
                                </h1>
                                <p className="text-blue-900 font-semibold text-lg mt-1">
                                    {job.perusahaan}
                                </p>
                            </div>
                        </div>

                        {/* Tombol Aksi Eksternal */}
                        <div className="shrink-0">
                            {isOpen ? (
                                <a
                                    href={job.link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="w-full md:w-auto bg-blue-900 hover:bg-blue-800 text-white font-bold py-4 px-8 rounded-2xl transition-all shadow-lg text-center flex items-center justify-center gap-3 group"
                                >
                                    <span>Daftar Sekarang (Eksternal)</span>
                                    <span className="group-hover:translate-x-1 transition-transform">↗</span>
                                </a>
                            ) : (
                                <span className="w-full md:w-auto bg-gray-200 text-gray-500 font-bold py-4 px-8 rounded-2xl text-center flex items-center justify-center cursor-not-allowed">
                                    Pendaftaran Ditutup
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Quick Meta Info */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 text-sm text-gray-600">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-gray-50 flex items-center justify-center text-blue-900 font-bold border border-gray-200">
                                📍
                            </div>
                            <div>
                                <p className="text-xs text-gray-400">Kawasan / Lokasi Penempatan</p>
                                <p className="font-bold text-gray-800">{job.lokasi || 'Batam'}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-gray-50 flex items-center justify-center text-blue-900 font-bold border border-gray-200">
                                💼
                            </div>
                            <div>
                                <p className="text-xs text-gray-400">Sub Lokasi &amp; Sistem Kerja</p>
                                <p className="font-bold text-blue-950">{job.subLokasi || 'On-Site'}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-gray-50 flex items-center justify-center text-blue-900 font-bold border border-gray-200">
                                🏛️
                            </div>
                            <div>
                                <p className="text-xs text-gray-400">Status Kemitraan</p>
                                <p className="font-bold text-green-700">Mitra Resmi Polibatam</p>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Content Details Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    {/* Left Column: Tentang Perusahaan & Deskripsi Pekerjaan */}
                    <div className="lg:col-span-2 space-y-8">

                        {/* Tentang Perusahaan */}
                        <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm">
                            <h2 className="text-xl font-bold text-blue-950 mb-4 flex items-center gap-2">
                                <span className="text-yellow-500">//</span> Tentang Perusahaan
                            </h2>
                            <p className="text-gray-600 leading-relaxed">
                                <strong className="text-gray-800">{job.perusahaan}</strong> merupakan mitra industri resmi Career Development Center (CDC) Politeknik Negeri Batam
                                {job.lokasi ? ` yang beroperasi di kawasan ${job.lokasi}` : ''}.
                            </p>
                        </div>

                        {/* Deskripsi Pekerjaan & Kualifikasi */}
                        <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm">
                            <h2 className="text-xl font-bold text-blue-950 mb-4 flex items-center gap-2">
                                <span className="text-yellow-500">//</span> Deskripsi Pekerjaan &amp; Kualifikasi
                            </h2>
                            <div className="text-gray-600 leading-relaxed whitespace-pre-line">
                                {job.deskripsi || 'Tidak ada deskripsi tambahan.'}
                            </div>
                        </div>

                    </div>

                    {/* Right Column: Info Kemitraan & Portal Pengajuan */}
                    <div className="space-y-8">

                        <div className="bg-blue-950 text-white rounded-3xl p-8 shadow-lg relative overflow-hidden">
                            <div className="absolute -right-10 -bottom-10 text-8xl font-black text-blue-900/40 select-none pointer-events-none">
                                CDC
                            </div>
                            <h2 className="text-lg font-bold mb-4 text-yellow-400 relative z-10">
                                Keunggulan Portal CDC
                            </h2>
                            <ul className="space-y-3 relative z-10">
                                {[
                                    'Informasi lowongan terverifikasi resmi oleh CDC Polibatam',
                                    'Terhubung langsung ke portal rekrutmen perusahaan mitra',
                                    'Bebas biaya pendaftaran dan seleksi (100% Gratis)',
                                ].map((item, idx) => (
                                    <li key={idx} className="flex items-start gap-3 text-sm text-blue-100">
                                        <svg
                                            className="w-5 h-5 text-yellow-400 shrink-0"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth="2.5"
                                                d="M5 13l4 4L19 7"
                                            ></path>
                                        </svg>
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Peringatan / Info Portal */}
                        <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm">
                            <h3 className="font-bold text-gray-900 mb-2">Informasi Pengajuan</h3>
                            <p className="text-xs text-gray-500 leading-relaxed mb-6">
                                Portal Career Development Center (CDC) Politeknik Negeri Batam tidak memungut biaya apapun dalam proses penyaluran kerja dan tidak menyediakan sistem lamaran internal. Seluruh proses pendaftaran dilakukan melalui tautan eksternal perusahaan mitra resmi.
                            </p>
                            {isOpen ? (
                                <a
                                    href={job.link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="block w-full bg-yellow-400 hover:bg-yellow-500 text-blue-950 font-bold py-3 px-4 rounded-2xl text-center text-sm transition-colors shadow-sm"
                                >
                                    Kunjungi Tautan Pendaftaran ↗
                                </a>
                            ) : (
                                <span className="block w-full bg-gray-100 text-gray-400 font-bold py-3 px-4 rounded-2xl text-center text-sm cursor-not-allowed">
                                    Tautan Pendaftaran Ditutup
                                </span>
                            )}
                        </div>

                    </div>

                </div>

            </div>
        </div>
    );
}