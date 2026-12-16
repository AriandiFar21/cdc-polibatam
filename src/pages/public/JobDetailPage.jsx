import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { API_BASE_URL } from '../../config/api';
import {
    ArrowLeft,
    ArrowUpRight,
    MapPin,
    Briefcase,
    Building2,
    Clock,
    Calendar,
    Users,
    ShieldCheck,
    Share2,
    Check,
    Info,
} from 'lucide-react';

export default function JobDetailPage() {
    const { id } = useParams();
    const [job, setJob] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [imgError, setImgError] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        const fetchJobDetail = async () => {
            setIsLoading(true);
            setNotFound(false);
            setImgError(false);

            try {
                const response = await fetch(`${API_BASE_URL}/lowongan/${id}`);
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

    const getInitials = (name = '') =>
        name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((word) => word[0].toUpperCase())
            .join('') || 'CDC';

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Gagal menyalin tautan:', err);
        }
    };

    // Skeleton Loading State
    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 pt-32 pb-24 font-sans">
                <div className="max-w-5xl mx-auto px-6 lg:px-12 animate-pulse space-y-6">
                    <div className="h-4 w-44 bg-gray-200 rounded-md" />
                    <div className="bg-white rounded-3xl p-8 border border-gray-200/80 space-y-6">
                        <div className="flex items-center gap-5">
                            <div className="w-16 h-16 bg-gray-200 rounded-2xl shrink-0" />
                            <div className="space-y-2.5 flex-1">
                                <div className="h-4 w-28 bg-gray-200 rounded-full" />
                                <div className="h-7 w-2/3 bg-gray-200 rounded-lg" />
                                <div className="h-4 w-1/3 bg-gray-200 rounded-md" />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-gray-100">
                            <div className="h-12 bg-gray-100 rounded-2xl" />
                            <div className="h-12 bg-gray-100 rounded-2xl" />
                            <div className="h-12 bg-gray-100 rounded-2xl" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <div className="lg:col-span-8 bg-white rounded-3xl p-8 border border-gray-200/80 space-y-4">
                            <div className="h-5 w-48 bg-gray-200 rounded-md" />
                            <div className="h-4 w-full bg-gray-100 rounded-md" />
                            <div className="h-4 w-5/6 bg-gray-100 rounded-md" />
                            <div className="h-4 w-4/6 bg-gray-100 rounded-md" />
                        </div>
                        <div className="lg:col-span-4 bg-white rounded-3xl p-7 border border-gray-200/80 h-64" />
                    </div>
                </div>
            </div>
        );
    }

    // Empty / Not Found State
    if (notFound || !job) {
        return (
            <div className="min-h-screen bg-gray-50 pt-40 pb-20 text-center font-sans px-6">
                <div className="max-w-md mx-auto bg-white rounded-3xl p-8 border border-gray-200 shadow-sm">
                    <h2 className="text-2xl font-extrabold text-blue-950 mb-2">
                        Lowongan Tidak Ditemukan
                    </h2>
                    <p className="text-gray-500 text-sm mb-6 leading-relaxed">
                        Informasi lowongan yang Anda cari tidak tersedia, sudah ditutup, atau tautan telah kedaluwarsa.
                    </p>
                    <Link
                        to="/lowongan"
                        className="inline-flex items-center gap-2 bg-blue-900 text-white px-6 py-3 rounded-2xl text-sm font-bold hover:bg-blue-800 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Kembali ke Daftar Lowongan</span>
                    </Link>
                </div>
            </div>
        );
    }

    // Normalisasi field agar kompatibel dengan variasi kolom database
    const judulPosisi = job.judul ?? job.posisi ?? 'Detail Lowongan';
    const namaPerusahaan = job.perusahaan ?? job.nama_perusahaan ?? 'Perusahaan Mitra';
    const lokasiKerja = job.lokasi || 'Batam';
    const sistemKerja = job.subLokasi || job.sistem_kerja || 'On-Site';
    const rawLogo = job.img || job.logo_foto || (typeof job.logo === 'string' && /^(https?:\/\/|\/)/.test(job.logo) ? job.logo : '');
    const applyLink = job.link || job.linkEksternal || '';
    const isStatusActive = job.status === 'Aktif' || job.status === 'Dibuka';
    const isOpen = isStatusActive && Boolean(applyLink && applyLink !== '#');

    const metaItems = [
        {
            icon: MapPin,
            label: 'Lokasi Penempatan',
            value: lokasiKerja,
        },
        {
            icon: Briefcase,
            label: 'Sistem & Area',
            value: sistemKerja,
        },
        ...(job.periode
            ? [{ icon: Calendar, label: 'Periode', value: job.periode }]
            : []),
        ...(job.kuota
            ? [{ icon: Users, label: 'Kuota', value: job.kuota }]
            : []),
        ...(job.batas
            ? [{ icon: Clock, label: 'Batas Pendaftaran', value: job.batas, highlight: true }]
            : []),
        {
            icon: ShieldCheck,
            label: 'Verifikasi',
            value: 'Mitra Resmi Polibatam',
        },
    ];

    return (
        <div className="min-h-screen bg-gray-50/80 pt-28 pb-24 font-sans">
            <div className="max-w-5xl mx-auto px-6 lg:px-12">

                {/* Top Navigation & Share Bar */}
                <div className="flex items-center justify-between gap-4 mb-6">
                    <Link
                        to="/lowongan"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-blue-900 transition-colors group"
                    >
                        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                        <span>Semua Lowongan</span>
                    </Link>

                    <button
                        type="button"
                        onClick={handleCopyLink}
                        className="inline-flex items-center gap-2 text-xs font-bold text-gray-600 hover:text-blue-900 bg-white hover:bg-blue-50/60 border border-gray-200 px-3.5 py-2 rounded-xl transition-all cursor-pointer shadow-2xs"
                    >
                        {copied ? (
                            <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-700">Tautan Tersalin</span>
                            </>
                        ) : (
                            <>
                                <Share2 className="w-3.5 h-3.5" />
                                <span>Bagikan</span>
                            </>
                        )}
                    </button>
                </div>

                {/* Header Card */}
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="bg-white rounded-3xl p-6 sm:p-8 lg:p-9 border border-gray-200/90 shadow-xs mb-6"
                >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                        <div className="flex items-start sm:items-center gap-4 sm:gap-5">
                            {rawLogo && !imgError ? (
                                <img
                                    src={rawLogo}
                                    alt={namaPerusahaan}
                                    onError={() => setImgError(true)}
                                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-gray-200 shrink-0 bg-gray-50"
                                />
                            ) : (
                                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-blue-950 text-white rounded-2xl flex items-center justify-center font-extrabold text-xl sm:text-2xl tracking-tight shrink-0">
                                    {getInitials(namaPerusahaan)}
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${isStatusActive
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                                            : 'bg-gray-100 text-gray-600 border border-gray-200'
                                            }`}
                                    >
                                        <span
                                            className={`w-1.5 h-1.5 rounded-full ${isStatusActive ? 'bg-emerald-500' : 'bg-gray-400'
                                                }`}
                                        />
                                        {isStatusActive ? 'Lowongan Dibuka' : 'Ditutup'}
                                    </span>

                                    {job.tipe && (
                                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/70">
                                            {job.tipe}
                                        </span>
                                    )}

                                    {job.kategori && (
                                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-100">
                                            {job.kategori}
                                        </span>
                                    )}
                                </div>

                                <h1 className="text-2xl sm:text-3xl font-extrabold text-blue-950 tracking-tight leading-snug">
                                    {judulPosisi}
                                </h1>

                                <p className="inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-gray-600">
                                    <Building2 className="w-4 h-4 text-blue-900 shrink-0" />
                                    <span>{namaPerusahaan}</span>
                                </p>
                            </div>
                        </div>

                        {/* CTA Khusus Mobile (Desktop menggunakan Sticky Card di kanan) */}
                        <div className="lg:hidden pt-2 sm:pt-0 shrink-0">
                            {isOpen ? (
                                <a
                                    href={applyLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="w-full sm:w-auto bg-blue-900 hover:bg-blue-800 text-white font-bold text-sm py-3.5 px-6 rounded-2xl transition-colors inline-flex items-center justify-center gap-2 shadow-sm"
                                >
                                    <span>Lamar Sekarang</span>
                                    <ArrowUpRight className="w-4 h-4" />
                                </a>
                            ) : (
                                <span className="w-full sm:w-auto bg-gray-100 text-gray-400 font-bold text-sm py-3.5 px-6 rounded-2xl inline-flex items-center justify-center cursor-not-allowed">
                                    Pendaftaran Ditutup
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Metadata Strip */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-6 mt-6 border-t border-gray-100">
                        {metaItems.slice(0, 3).map((item, idx) => {
                            const IconComponent = item.icon;
                            return (
                                <div
                                    key={idx}
                                    className="flex items-center gap-3.5 p-3 rounded-2xl bg-gray-50/80 border border-gray-100"
                                >
                                    <div className="w-9 h-9 rounded-xl bg-white text-blue-900 flex items-center justify-center border border-gray-200/80 shrink-0">
                                        <IconComponent className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-medium text-gray-400">
                                            {item.label}
                                        </p>
                                        <p
                                            className={`text-sm font-bold truncate ${item.highlight ? 'text-red-600' : 'text-gray-800'
                                                }`}
                                        >
                                            {item.value}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </motion.div>

                {/* Main Content & Sticky Action Sidebar */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

                    {/* Left Column: Unified Job Details */}
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, delay: 0.05 }}
                        className="lg:col-span-8 bg-white rounded-3xl p-6 sm:p-8 lg:p-9 border border-gray-200/90 shadow-xs space-y-8"
                    >
                        {/* Deskripsi Pekerjaan */}
                        <section>
                            <h2 className="text-base font-extrabold text-blue-950 uppercase tracking-wider mb-3 flex items-center gap-2">
                                <span className="w-1.5 h-5 bg-yellow-400 rounded-full inline-block" />
                                <span>Deskripsi Pekerjaan</span>
                            </h2>
                            <div className="text-gray-600 text-sm sm:text-[15px] leading-relaxed whitespace-pre-line">
                                {job.deskripsi || 'Tidak ada rincian deskripsi tambahan.'}
                            </div>
                        </section>

                        {/* Kualifikasi (Otomatis muncul jika kolom kualifikasi terisi) */}
                        {job.kualifikasi && (
                            <section className="pt-7 border-t border-gray-100">
                                <h2 className="text-base font-extrabold text-blue-950 uppercase tracking-wider mb-3 flex items-center gap-2">
                                    <span className="w-1.5 h-5 bg-blue-900 rounded-full inline-block" />
                                    <span>Kualifikasi Kandidat</span>
                                </h2>
                                <div className="text-gray-600 text-sm sm:text-[15px] leading-relaxed whitespace-pre-line">
                                    {job.kualifikasi}
                                </div>
                            </section>
                        )}

                        {/* Ringkasan Perusahaan */}
                        <section className="pt-7 border-t border-gray-100">
                            <h2 className="text-base font-extrabold text-blue-950 uppercase tracking-wider mb-2.5 flex items-center gap-2">
                                <span className="w-1.5 h-5 bg-gray-300 rounded-full inline-block" />
                                <span>Tentang Perusahaan</span>
                            </h2>
                            <p className="text-gray-600 text-sm leading-relaxed">
                                <strong className="text-gray-800">{namaPerusahaan}</strong> merupakan perusahaan mitra industri terverifikasi Career Development Center (CDC) Politeknik Negeri Batam
                                {lokasiKerja ? ` yang berlokasi di kawasan ${lokasiKerja}` : ''}.
                            </p>
                        </section>
                    </motion.div>

                    {/* Right Column: Sticky Apply & Summary Card */}
                    <motion.aside
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, delay: 0.1 }}
                        className="lg:col-span-4 lg:sticky lg:top-28 space-y-4"
                    >
                        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-200/90 shadow-xs">
                            <h3 className="text-sm font-extrabold text-blue-950 uppercase tracking-wider mb-4">
                                Ringkasan Pengajuan
                            </h3>

                            <dl className="space-y-3 text-xs border-b border-gray-100 pb-5 mb-5">
                                <div className="flex justify-between gap-3">
                                    <dt className="text-gray-400">Status</dt>
                                    <dd className={`font-bold ${isStatusActive ? 'text-emerald-700' : 'text-gray-500'}`}>
                                        {isStatusActive ? 'Dibuka' : 'Ditutup'}
                                    </dd>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <dt className="text-gray-400">Sistem Kerja</dt>
                                    <dd className="font-bold text-gray-800 text-right">{sistemKerja}</dd>
                                </div>
                                {job.periode && (
                                    <div className="flex justify-between gap-3">
                                        <dt className="text-gray-400">Periode</dt>
                                        <dd className="font-bold text-gray-800 text-right">{job.periode}</dd>
                                    </div>
                                )}
                                {job.kuota && (
                                    <div className="flex justify-between gap-3">
                                        <dt className="text-gray-400">Kuota</dt>
                                        <dd className="font-bold text-gray-800 text-right">{job.kuota}</dd>
                                    </div>
                                )}
                                {job.batas && (
                                    <div className="flex justify-between gap-3">
                                        <dt className="text-gray-400">Batas Akhir</dt>
                                        <dd className="font-bold text-red-600 text-right">{job.batas}</dd>
                                    </div>
                                )}
                            </dl>

                            {isOpen ? (
                                <a
                                    href={applyLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="w-full bg-blue-900 hover:bg-blue-800 text-white font-bold text-sm py-3.5 px-5 rounded-2xl transition-all flex items-center justify-center gap-2 shadow-sm group"
                                >
                                    <span>Lamar di Portal Mitra</span>
                                    <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                </a>
                            ) : (
                                <button
                                    type="button"
                                    disabled
                                    className="w-full bg-gray-100 text-gray-400 font-bold text-sm py-3.5 px-5 rounded-2xl cursor-not-allowed"
                                >
                                    Pendaftaran Ditutup
                                </button>
                            )}

                            <div className="mt-5 pt-4 border-t border-gray-100 flex items-start gap-2.5 text-[11px] text-gray-500 leading-relaxed">
                                <Info className="w-4 h-4 text-blue-900 shrink-0 mt-0.5" />
                                <p>
                                    Pendaftaran diarahkan langsung ke portal resmi perusahaan mitra dan <strong className="text-gray-700">100% bebas biaya</strong>.
                                </p>
                            </div>
                        </div>
                    </motion.aside>

                </div>

            </div>
        </div>
    );
}