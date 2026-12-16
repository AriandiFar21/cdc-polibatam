import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { API_BASE_URL } from '../../config/api';
import {
    Search,
    X,
    ChevronDown,
    RotateCcw,
    Clock,
    User,
    Calendar,
    ArrowRight,
    BookOpen,
    SlidersHorizontal,
    Eye,
    AlertCircle,
} from 'lucide-react';

const fadeInUp = {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

const staggerContainer = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const KATEGORI_TIPS = [
    'Semua',
    'CV & Resume',
    'Interview',
    'Dunia Kerja',
    'Personal Branding',
    'Soft Skills',
    'Magang',
];

export default function TipsPage() {
    const [tipsData, setTipsData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState('Semua');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('terbaru'); // 'terbaru' | 'populer'
    const [activeArtikel, setActiveArtikel] = useState(null);

    const rootServerUrl = API_BASE_URL.replace(/\/api\/?$/, '');

    const fetchTips = async () => {
        try {
            setIsLoading(true);
            setIsError(false);

            // Utama: http://localhost:5050/api/artikel (tanpa ?status agar tidak error jika kolom status tidak ada)
            let response = await fetch(`${API_BASE_URL}/artikel`);

            // Fallback otomatis jika route di server.js dipasang tanpa /api (http://localhost:5050/artikel)
            if (response.status === 404) {
                response = await fetch(`${rootServerUrl}/artikel`);
            }

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: Gagal memuat artikel tips karier`);
            }

            const data = await response.json();
            const rawList = Array.isArray(data) ? data : (data.data ?? []);

            // Filter status hanya jika kolom status memang ada di database
            const publishedOnly = rawList.filter(
                (item) => !item.status || String(item.status).toLowerCase() === 'published'
            );

            setTipsData(publishedOnly);
        } catch (error) {
            console.error('Error fetchTips:', error);
            setIsError(true);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchTips();
    }, []);

    const formatTanggalIndo = (dateStr) => {
        if (!dateStr) return '-';
        const bulan = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
        ];
        const cleanDate = String(dateStr).split('T')[0];
        const [year, month, day] = cleanDate.split('-');
        if (!year || !month || !day) return dateStr;
        return `${parseInt(day, 10)} ${bulan[parseInt(month, 10) - 1]} ${year}`;
    };

    const getBadgeColor = (kategori) => {
        const map = {
            'CV & Resume': 'bg-blue-50 text-blue-800 border-blue-200/80',
            'Interview': 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
            'Dunia Kerja': 'bg-amber-50 text-amber-800 border-amber-200/80',
            'Personal Branding': 'bg-purple-50 text-purple-700 border-purple-200/80',
            'Soft Skills': 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
            'Magang': 'bg-pink-50 text-pink-700 border-pink-200/80',
        };
        return map[kategori] || 'bg-gray-100 text-gray-700 border-gray-200';
    };

    const handleOpenArtikel = async (item) => {
        setActiveArtikel(item);
        const articleId = item.id_artikel ?? item.id;
        if (!articleId) return;

        try {
            let res = await fetch(`${API_BASE_URL}/artikel/${articleId}/pembaca`, {
                method: 'PATCH',
            });
            if (res.status === 404) {
                await fetch(`${rootServerUrl}/artikel/${articleId}/pembaca`, {
                    method: 'PATCH',
                });
            }
            setTipsData((prev) =>
                prev.map((art) =>
                    (art.id_artikel ?? art.id) === articleId
                        ? { ...art, pembaca: Number(art.pembaca || 0) + 1 }
                        : art
                )
            );
        } catch (error) {
            console.error('Gagal memperbarui jumlah pembaca:', error);
        }
    };

    const resetFilters = () => {
        setSearchTerm('');
        setSelectedCategory('Semua');
        setSortBy('terbaru');
    };

    const hasActiveFilter =
        searchTerm.trim() !== '' || selectedCategory !== 'Semua' || sortBy !== 'terbaru';

    // Filter kategori, pencarian (null-safe), & pengurutan
    const filteredTips = tipsData
        .filter((item) => {
            const matchesCategory =
                selectedCategory === 'Semua' ||
                (item.kategori || '').toLowerCase() === selectedCategory.toLowerCase();
            const keyword = searchTerm.trim().toLowerCase();
            const matchesSearch =
                !keyword ||
                (item.judul || '').toLowerCase().includes(keyword) ||
                (item.ringkasan || '').toLowerCase().includes(keyword) ||
                (item.penulis || '').toLowerCase().includes(keyword) ||
                (item.kategori || '').toLowerCase().includes(keyword);
            return matchesCategory && matchesSearch;
        })
        .sort((a, b) => {
            if (sortBy === 'populer') {
                return Number(b.pembaca || 0) - Number(a.pembaca || 0);
            }
            return Number(b.id_artikel ?? b.id ?? 0) - Number(a.id_artikel ?? a.id ?? 0);
        });

    return (
        <div className="min-h-screen bg-gray-50 pt-32 pb-24 font-sans">
            <div className="max-w-7xl mx-auto px-6 lg:px-12">

                {/* Header Section */}
                <motion.div
                    initial="hidden"
                    animate="visible"
                    variants={staggerContainer}
                    className="text-center max-w-3xl mx-auto mb-14"
                >
                    <motion.div variants={fadeInUp} className="flex items-center justify-center gap-2 mb-3">
                        <span className="text-yellow-500 font-bold italic">//</span>
                        <span className="tracking-widest text-sm font-bold uppercase text-gray-500">
                            Panduan &amp; Edukasi Karier
                        </span>
                    </motion.div>
                    <motion.h1 variants={fadeInUp} className="text-4xl lg:text-5xl font-extrabold text-blue-950 mb-4">
                        Tips &amp; Artikel <span className="text-blue-600">Karier</span>
                    </motion.h1>
                    <motion.p variants={fadeInUp} className="text-gray-600 text-lg">
                        Kumpulan panduan praktis, trik lolos interview, tips CV ATS-friendly, dan artikel persiapan kerja khusus untuk mahasiswa dan alumni Polibatam.
                    </motion.p>
                </motion.div>

                {/* Modern Filter & Search Bar */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45 }}
                    className="bg-white p-5 sm:p-6 rounded-3xl shadow-sm border border-gray-200 mb-10 space-y-5"
                >
                    {/* Baris 1: Search Input + Dropdown Urutkan */}
                    <div className="flex flex-col sm:flex-row gap-3.5 items-stretch sm:items-center">
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Cari judul artikel, topik CV, interview, atau penulis..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-11 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm text-gray-800 placeholder-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-900 focus:border-transparent transition-all"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm('')}
                                    aria-label="Hapus pencarian"
                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-200/70 transition-colors cursor-pointer"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>

                        <div className="relative sm:w-56 shrink-0">
                            <SlidersHorizontal className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                aria-label="Urutkan artikel"
                                className="w-full appearance-none bg-gray-50 border border-gray-200 text-gray-700 text-sm font-semibold rounded-2xl pl-10 pr-9 py-3 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-900 focus:border-transparent transition-all cursor-pointer"
                            >
                                <option value="terbaru">Urutkan: Terbaru</option>
                                <option value="populer">Urutkan: Terpopuler</option>
                            </select>
                            <ChevronDown className="w-4 h-4 text-gray-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                    </div>

                    {/* Baris 2: Pilihan Topik + Counter Hasil */}
                    <div className="pt-4 border-t border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 shrink-0">
                                Topik:
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                                {KATEGORI_TIPS.map((cat) => (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => setSelectedCategory(cat)}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${selectedCategory === cat
                                            ? 'bg-blue-900 text-white shadow-sm'
                                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200/80 hover:text-gray-900'
                                            }`}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Status Jumlah Artikel & Tombol Reset Cepat */}
                        <div className="flex items-center justify-between lg:justify-end gap-4 text-xs shrink-0">
                            {!isLoading && !isError && (
                                <span className="text-gray-500 font-medium">
                                    Menampilkan{' '}
                                    <strong className="text-blue-950 font-extrabold">
                                        {filteredTips.length}
                                    </strong>{' '}
                                    dari {tipsData.length} artikel
                                </span>
                            )}
                            {hasActiveFilter && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="inline-flex items-center gap-1.5 text-red-600 hover:text-red-700 font-bold bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Reset</span>
                                </button>
                            )}
                        </div>
                    </div>
                </motion.div>

                {/* Tips Grid */}
                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                            <div
                                key={n}
                                className="bg-white rounded-3xl p-7 border border-gray-200 animate-pulse space-y-4"
                            >
                                <div className="flex justify-between items-center">
                                    <div className="h-6 bg-gray-200 rounded-full w-28" />
                                    <div className="h-4 bg-gray-200 rounded w-16" />
                                </div>
                                <div className="h-6 bg-gray-200 rounded w-4/5" />
                                <div className="h-16 bg-gray-200 rounded w-full" />
                                <div className="h-11 bg-gray-200 rounded-2xl w-full mt-4" />
                            </div>
                        ))}
                    </div>
                ) : isError ? (
                    <div className="text-center py-20 bg-white rounded-3xl border border-gray-200 max-w-xl mx-auto shadow-sm px-6">
                        <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                            <AlertCircle className="w-8 h-8" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">
                            Gagal memuat artikel dari server
                        </h3>
                        <p className="text-gray-500 text-sm mb-6">
                            Pastikan server Express (`servercdc` di port 5050) aktif dan route `/api/artikel` sudah terdaftar.
                        </p>
                        <button
                            type="button"
                            onClick={fetchTips}
                            className="bg-blue-900 hover:bg-blue-800 text-white font-bold py-3 px-6 rounded-2xl transition-colors text-sm shadow-md cursor-pointer"
                        >
                            Muat Ulang
                        </button>
                    </div>
                ) : filteredTips.length > 0 ? (
                    <motion.div
                        initial="hidden"
                        animate="visible"
                        variants={staggerContainer}
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
                    >
                        {filteredTips.map((item) => (
                            <motion.div
                                key={item.id_artikel ?? item.id}
                                variants={fadeInUp}
                                className="bg-white rounded-3xl p-7 border border-gray-200 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between group"
                            >
                                <div>
                                    {/* Top Meta */}
                                    <div className="flex justify-between items-center gap-2 mb-5">
                                        <span
                                            className={`px-3 py-1 rounded-full text-xs font-bold border ${getBadgeColor(
                                                item.kategori
                                            )}`}
                                        >
                                            {item.kategori}
                                        </span>
                                        {item.waktu_baca && (
                                            <span className="inline-flex items-center gap-1 text-xs text-gray-400 font-medium">
                                                <Clock className="w-3.5 h-3.5" />
                                                <span>{item.waktu_baca}</span>
                                            </span>
                                        )}
                                    </div>

                                    {/* Title & Excerpt */}
                                    <h3 className="text-xl font-bold text-gray-900 mb-3 leading-snug group-hover:text-blue-900 transition-colors line-clamp-2">
                                        {item.judul}
                                    </h3>
                                    <p className="text-gray-600 text-sm mb-6 leading-relaxed line-clamp-3">
                                        {item.ringkasan}
                                    </p>
                                </div>

                                <div>
                                    {/* Author & Date */}
                                    <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-2 text-xs text-gray-500 mb-4">
                                        <span className="inline-flex items-center gap-1.5 truncate">
                                            <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                            <span className="truncate">{item.penulis}</span>
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 shrink-0">
                                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                                            <span>{formatTanggalIndo(item.tanggal_posting)}</span>
                                        </span>
                                    </div>

                                    {/* Action Button */}
                                    <button
                                        type="button"
                                        onClick={() => handleOpenArtikel(item)}
                                        className="w-full bg-blue-50 hover:bg-blue-900 text-blue-900 hover:text-white font-bold py-3.5 px-4 rounded-2xl transition-colors text-sm flex items-center justify-center gap-2 border border-blue-100 cursor-pointer"
                                    >
                                        <span>Baca Selengkapnya</span>
                                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </motion.div>
                ) : (
                    <div className="text-center py-20 bg-white rounded-3xl border border-gray-200 max-w-xl mx-auto shadow-sm px-6">
                        <div className="w-16 h-16 bg-blue-50 text-blue-900 rounded-full flex items-center justify-center mx-auto mb-4">
                            <BookOpen className="w-7 h-7" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">
                            Artikel tips karier tidak ditemukan
                        </h3>
                        <p className="text-gray-500 text-sm mb-6">
                            Coba ubah kata kunci pencarian atau pilih topik panduan lainnya.
                        </p>
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="bg-blue-900 hover:bg-blue-800 text-white font-bold py-3 px-6 rounded-2xl transition-colors text-sm shadow-md cursor-pointer inline-flex items-center gap-2"
                        >
                            <RotateCcw className="w-4 h-4" />
                            <span>Reset Filter Pencarian</span>
                        </button>
                    </div>
                )}

            </div>

            {/* Modal Baca Artikel Lengkap */}
            {activeArtikel && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-gray-200">
                        <div className="p-6 border-b border-gray-100 flex items-start justify-between gap-4">
                            <div>
                                <div className="flex flex-wrap items-center gap-2.5 mb-2">
                                    <span
                                        className={`px-3 py-1 rounded-full text-xs font-bold border ${getBadgeColor(
                                            activeArtikel.kategori
                                        )}`}
                                    >
                                        {activeArtikel.kategori}
                                    </span>
                                    {activeArtikel.waktu_baca && (
                                        <span className="inline-flex items-center gap-1 text-xs text-gray-400 font-medium">
                                            <Clock className="w-3.5 h-3.5" />
                                            <span>{activeArtikel.waktu_baca}</span>
                                        </span>
                                    )}
                                    {typeof activeArtikel.pembaca !== 'undefined' && (
                                        <span className="inline-flex items-center gap-1 text-xs text-gray-400 font-medium">
                                            <Eye className="w-3.5 h-3.5" />
                                            <span>{Number(activeArtikel.pembaca || 0)}x dibaca</span>
                                        </span>
                                    )}
                                </div>
                                <h2 className="text-xl md:text-2xl font-extrabold text-blue-950 leading-snug">
                                    {activeArtikel.judul}
                                </h2>
                                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 mt-2.5">
                                    <span className="inline-flex items-center gap-1.5">
                                        <User className="w-3.5 h-3.5 text-gray-400" />
                                        <span>{activeArtikel.penulis}</span>
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                                        <span>{formatTanggalIndo(activeArtikel.tanggal_posting)}</span>
                                    </span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveArtikel(null)}
                                aria-label="Tutup modal"
                                className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors cursor-pointer shrink-0"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-4 text-sm text-gray-700 leading-relaxed">
                            <p className="font-semibold text-gray-800 bg-blue-50/60 p-4 rounded-2xl border border-blue-100">
                                {activeArtikel.ringkasan}
                            </p>
                            <div className="whitespace-pre-line text-gray-700">
                                {activeArtikel.isi_artikel}
                            </div>
                        </div>

                        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setActiveArtikel(null)}
                                className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-2xl text-xs transition-colors cursor-pointer"
                            >
                                Tutup Artikel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}