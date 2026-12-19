import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { API_BASE_URL } from '../../config/api';
import {
    Calendar,
    MapPin,
    Search,
    ArrowUpRight,
    Sparkles,
    X,
    ChevronDown,
    Newspaper,
    Eye,
    Users,
    User,
    FileCheck2,
    ArrowRight,
} from 'lucide-react';

const SERVER_URL = API_BASE_URL.replace(/\/+$/, '').replace(/\/api$/, '');
const BERITA_API_URL = `${SERVER_URL}/api/berita`;

const fadeInUp = {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

const staggerContainer = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const KATEGORI_DEFAULT = [
    'Semua',
    'Job Fair & Campus Hiring',
    'Workshop & Pelatihan',
    'Kegiatan Alumni',
    'Pengumuman Rekrutmen',
];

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

export default function BeritaPage() {
    const [beritaList, setBeritaList] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('Semua');
    const [sortOrder, setSortOrder] = useState('terbaru');
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [activeBerita, setActiveBerita] = useState(null);
    const [imgErrors, setImgErrors] = useState({});

    const fetchBerita = useCallback(async () => {
        setIsLoading(true);
        setIsError(false);
        try {
            const response = await fetch(`${BERITA_API_URL}?status=Published`, {
                cache: 'no-store',
            });
            if (!response.ok) throw new Error('Gagal memuat berita terbaru');
            const data = await response.json();
            setBeritaList(Array.isArray(data) ? data : data?.data ?? []);
        } catch (error) {
            console.error('Error fetch berita:', error);
            setIsError(true);
            setBeritaList([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchBerita();
    }, [fetchBerita]);

    useEffect(() => {
        if (!activeBerita) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setActiveBerita(null);
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [activeBerita]);

    const markImgError = (id) => {
        setImgErrors((prev) => ({ ...prev, [id]: true }));
    };

    const kategoriOptions = useMemo(() => {
        const dynamic = beritaList.map((b) => b.kategori).filter(Boolean);
        return [...new Set([...KATEGORI_DEFAULT, ...dynamic])];
    }, [beritaList]);

    const latestBerita = useMemo(() => {
        if (beritaList.length === 0) return null;
        return [...beritaList].sort(
            (a, b) =>
                String(b.tanggal_publikasi || '').slice(0, 10).localeCompare(
                    String(a.tanggal_publikasi || '').slice(0, 10)
                ) || Number(b.id_berita) - Number(a.id_berita)
        )[0];
    }, [beritaList]);

    const cleanSearch = searchTerm.trim().toLowerCase();

    const showFeatured =
        !isLoading &&
        !isError &&
        latestBerita &&
        selectedCategory === 'Semua' &&
        sortOrder === 'terbaru' &&
        !cleanSearch;

    const filteredBerita = useMemo(() => {
        const filtered = beritaList.filter((item) => {
            const matchCat =
                selectedCategory === 'Semua' || item.kategori === selectedCategory;
            const matchSearch =
                !cleanSearch ||
                (item.judul || '').toLowerCase().includes(cleanSearch) ||
                (item.ringkasan || '').toLowerCase().includes(cleanSearch) ||
                (item.isi_berita || '').toLowerCase().includes(cleanSearch) ||
                (item.lokasi_kegiatan || '').toLowerCase().includes(cleanSearch) ||
                (item.penulis || '').toLowerCase().includes(cleanSearch) ||
                (item.judul_agenda_asal || '').toLowerCase().includes(cleanSearch);
            return matchCat && matchSearch;
        });

        return [...filtered].sort((a, b) => {
            if (sortOrder === 'terpopuler') {
                return (
                    Number(b.pembaca || 0) - Number(a.pembaca || 0) ||
                    Number(b.id_berita) - Number(a.id_berita)
                );
            }
            const dateA = String(a.tanggal_publikasi || '').slice(0, 10);
            const dateB = String(b.tanggal_publikasi || '').slice(0, 10);
            if (sortOrder === 'terlama') {
                return dateA.localeCompare(dateB) || Number(a.id_berita) - Number(b.id_berita);
            }
            return dateB.localeCompare(dateA) || Number(b.id_berita) - Number(a.id_berita);
        });
    }, [beritaList, selectedCategory, cleanSearch, sortOrder]);

    const displayedBerita = showFeatured
        ? filteredBerita.filter((item) => item.id_berita !== latestBerita.id_berita)
        : filteredBerita;

    const handleOpenBerita = (item) => {
        setActiveBerita({
            ...item,
            pembaca: Number(item.pembaca || 0) + 1,
        });
        fetch(`${BERITA_API_URL}/${item.id_berita}/pembaca`, { method: 'PATCH' }).catch(() => {});
        setBeritaList((prev) =>
            prev.map((row) =>
                row.id_berita === item.id_berita
                    ? { ...row, pembaca: Number(row.pembaca || 0) + 1 }
                    : row
            )
        );
    };

    const renderCoverImage = (item, imgClass, iconClass) => {
        const src = getBeritaImageUrl(item.gambar);
        if (src && !imgErrors[item.id_berita]) {
            return (
                <img
                    src={src}
                    alt={item.judul}
                    onError={() => markImgError(item.id_berita)}
                    className={imgClass}
                />
            );
        }
        return (
            <div className="w-full h-full flex items-center justify-center bg-blue-50 text-blue-900/25">
                <Newspaper className={iconClass} />
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-gray-50 pt-32 pb-24 font-sans">
            <div className="max-w-7xl mx-auto px-6 lg:px-12">

                {/* Header Section */}
                <motion.div
                    initial="hidden"
                    animate="visible"
                    variants={staggerContainer}
                    className="text-center max-w-3xl mx-auto mb-12"
                >
                    <motion.div variants={fadeInUp} className="flex items-center justify-center gap-2 mb-3">
                        <span className="text-yellow-500 font-bold italic">//</span>
                        <span className="tracking-widest text-sm font-bold uppercase text-gray-500">
                            Berita &amp; Liputan
                        </span>
                    </motion.div>
                    <motion.h1 variants={fadeInUp} className="text-4xl lg:text-5xl font-extrabold text-blue-950 mb-4">
                        Berita Terbaru &amp; <span className="text-blue-600">Dokumentasi Kegiatan</span>
                    </motion.h1>
                    <motion.p variants={fadeInUp} className="text-gray-600 text-lg mb-5">
                        Rangkuman liputan, galeri dokumentasi, dan sorotan pelaksanaan berbagai kegiatan karier serta industri Politeknik Negeri Batam.
                    </motion.p>
                    <motion.div variants={fadeInUp}>
                        <Link
                            to="/agenda"
                            className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-900 hover:text-blue-700 hover:underline"
                        >
                            <span>Lihat jadwal agenda yang akan datang</span>
                            <ArrowUpRight className="w-4 h-4" />
                        </Link>
                    </motion.div>
                </motion.div>

                {/* Highlight Berita Terbaru */}
                {showFeatured && (
                    <motion.article
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        onClick={() => handleOpenBerita(latestBerita)}
                        className="mb-12 rounded-3xl overflow-hidden bg-blue-950 text-white shadow-xl border border-blue-900 grid grid-cols-1 lg:grid-cols-12 cursor-pointer group"
                    >
                        <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[340px] overflow-hidden bg-blue-900/40">
                            {renderCoverImage(
                                latestBerita,
                                'absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500',
                                'w-16 h-16 text-white/30'
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-blue-950 via-blue-950/35 to-transparent" />
                            <span className="absolute top-5 left-5 bg-yellow-400 text-blue-950 text-xs font-extrabold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-md">
                                <Sparkles className="w-3.5 h-3.5" /> Liputan Terbaru
                            </span>
                        </div>

                        <div className="lg:col-span-6 p-8 lg:p-10 flex flex-col justify-between">
                            <div>
                                <div className="flex flex-wrap items-center gap-2 mb-3">
                                    <span className="text-xs font-bold uppercase tracking-wider text-yellow-400">
                                        {latestBerita.kategori}
                                    </span>
                                    {latestBerita.id_agenda && (
                                        <>
                                            <span className="text-blue-400">•</span>
                                            <span className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 px-2.5 py-0.5 rounded-full">
                                                <FileCheck2 className="w-3 h-3" /> Liputan Agenda
                                            </span>
                                        </>
                                    )}
                                </div>
                                <h2 className="text-2xl lg:text-3xl font-extrabold leading-snug mb-4 group-hover:text-yellow-300 transition-colors">
                                    {latestBerita.judul}
                                </h2>
                                <p className="text-blue-100 text-sm leading-relaxed line-clamp-3 mb-6">
                                    {latestBerita.ringkasan}
                                </p>
                            </div>

                            <div className="space-y-5">
                                <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-blue-200 border-t border-blue-900 pt-4">
                                    <span className="flex items-center gap-1.5">
                                        <Calendar className="w-4 h-4 text-yellow-400" />
                                        {formatTanggalIndo(latestBerita.tanggal_publikasi)}
                                    </span>
                                    {latestBerita.lokasi_kegiatan && (
                                        <span className="flex items-center gap-1.5">
                                            <MapPin className="w-4 h-4 text-yellow-400" />
                                            {latestBerita.lokasi_kegiatan}
                                        </span>
                                    )}
                                    {latestBerita.jumlah_peserta !== null &&
                                        latestBerita.jumlah_peserta !== undefined && (
                                            <span className="flex items-center gap-1.5">
                                                <Users className="w-4 h-4 text-yellow-400" />
                                                {latestBerita.jumlah_peserta} Peserta
                                            </span>
                                        )}
                                    <span className="flex items-center gap-1.5">
                                        <Eye className="w-4 h-4 text-yellow-400" />
                                        {Number(latestBerita.pembaca || 0).toLocaleString('id-ID')} Pembaca
                                    </span>
                                </div>

                                <div className="flex flex-wrap gap-3">
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleOpenBerita(latestBerita);
                                        }}
                                        className="inline-flex items-center gap-2 bg-yellow-400 hover:bg-yellow-500 text-blue-950 font-extrabold text-sm px-6 py-3 rounded-2xl transition-colors shadow-md cursor-pointer"
                                    >
                                        <span>Baca Liputan Lengkap</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </button>
                                    {latestBerita.id_agenda && (
                                        <Link
                                            to={`/agenda/${latestBerita.id_agenda}`}
                                            onClick={(e) => e.stopPropagation()}
                                            className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-sm px-5 py-3 rounded-2xl transition-colors"
                                        >
                                            <span>Detail Agenda Asal</span>
                                            <ArrowUpRight className="w-4 h-4" />
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </div>
                    </motion.article>
                )}

                {/* Search & Filter Bar */}
                <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-sm border border-gray-200 mb-10 space-y-4">
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Cari judul berita, lokasi kegiatan, penulis, atau agenda asal..."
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

                        <div className="relative sm:w-52 shrink-0">
                            <select
                                value={sortOrder}
                                onChange={(e) => setSortOrder(e.target.value)}
                                className="w-full appearance-none bg-gray-50 border border-gray-200 text-gray-700 text-sm font-semibold rounded-2xl pl-4 pr-10 py-3 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-900 focus:border-transparent transition-all cursor-pointer"
                            >
                                <option value="terbaru">Urutan: Terbaru</option>
                                <option value="terlama">Urutan: Terlama</option>
                                <option value="terpopuler">Pembaca Terbanyak</option>
                            </select>
                            <ChevronDown className="w-4 h-4 text-gray-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center gap-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400 shrink-0">
                            Kategori:
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                            {kategoriOptions.map((cat) => (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => setSelectedCategory(cat)}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        selectedCategory === cat
                                            ? 'bg-blue-900 text-white shadow-sm'
                                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200/80 hover:text-gray-900'
                                    }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Content States */}
                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3].map((n) => (
                            <div key={n} className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-sm animate-pulse">
                                <div className="h-52 bg-gray-200" />
                                <div className="p-6 space-y-3">
                                    <div className="h-4 bg-gray-200 rounded w-1/3" />
                                    <div className="h-6 bg-gray-200 rounded w-5/6" />
                                    <div className="h-4 bg-gray-200 rounded w-full" />
                                    <div className="h-4 bg-gray-200 rounded w-2/3" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : isError ? (
                    <div className="text-center py-16 bg-white rounded-3xl border border-gray-200 max-w-xl mx-auto shadow-sm">
                        <h3 className="text-xl font-bold text-gray-900 mb-2">Gagal memuat berita terbaru</h3>
                        <p className="text-gray-500 text-sm mb-6">
                            Pastikan server backend (port 5050), endpoint <span className="font-mono font-bold">/api/berita</span>, dan MySQL aktif.
                        </p>
                        <button
                            type="button"
                            onClick={fetchBerita}
                            className="bg-blue-900 hover:bg-blue-800 text-white font-bold py-3 px-6 rounded-2xl text-sm cursor-pointer"
                        >
                            Muat Ulang
                        </button>
                    </div>
                ) : displayedBerita.length > 0 ? (
                    <motion.div
                        key={`${selectedCategory}-${sortOrder}-${cleanSearch}`}
                        initial="hidden"
                        animate="visible"
                        variants={staggerContainer}
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
                    >
                        {displayedBerita.map((item) => (
                            <motion.article
                                key={item.id_berita}
                                variants={fadeInUp}
                                onClick={() => handleOpenBerita(item)}
                                className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between group cursor-pointer"
                            >
                                <div>
                                    <div className="relative h-52 overflow-hidden bg-blue-50">
                                        {renderCoverImage(
                                            item,
                                            'w-full h-full object-cover group-hover:scale-105 transition-transform duration-500',
                                            'w-14 h-14'
                                        )}
                                        <span className="absolute top-4 left-4 bg-white/95 text-blue-900 text-[11px] font-extrabold px-3 py-1 rounded-full shadow-sm">
                                            {item.kategori}
                                        </span>
                                        {item.id_agenda && (
                                            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 bg-emerald-600/90 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                                                <FileCheck2 className="w-3 h-3" />
                                                Liputan Agenda
                                            </span>
                                        )}
                                    </div>

                                    <div className="p-6">
                                        <div className="flex items-center gap-3 text-[11px] text-gray-400 mb-2">
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar className="w-3.5 h-3.5" />
                                                {formatTanggalIndo(item.tanggal_publikasi)}
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <Eye className="w-3.5 h-3.5" />
                                                {Number(item.pembaca || 0).toLocaleString('id-ID')}
                                            </span>
                                        </div>

                                        <h3 className="text-lg font-bold text-gray-900 mb-2.5 leading-snug line-clamp-2 group-hover:text-blue-900 transition-colors">
                                            {item.judul}
                                        </h3>
                                        <p className="text-gray-600 text-xs leading-relaxed line-clamp-3">
                                            {item.ringkasan}
                                        </p>
                                    </div>
                                </div>

                                <div className="px-6 pb-6 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                                    <span className="text-gray-500 flex items-center gap-1.5 truncate max-w-[190px]">
                                        <MapPin className="w-3.5 h-3.5 text-blue-900 shrink-0" />
                                        <span className="truncate">{item.lokasi_kegiatan || 'Polibatam'}</span>
                                    </span>
                                    <span className="font-extrabold text-blue-900 inline-flex items-center gap-1 shrink-0 group-hover:translate-x-0.5 transition-transform">
                                        Baca <ArrowRight className="w-3.5 h-3.5" />
                                    </span>
                                </div>
                            </motion.article>
                        ))}
                    </motion.div>
                ) : !showFeatured ? (
                    <div className="text-center py-16 bg-white rounded-3xl border border-gray-200 max-w-xl mx-auto shadow-sm">
                        <Newspaper className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                        <h3 className="text-lg font-bold text-gray-900 mb-2">
                            {cleanSearch || selectedCategory !== 'Semua'
                                ? 'Berita tidak ditemukan'
                                : 'Belum ada berita terbaru'}
                        </h3>
                        <p className="text-gray-500 text-xs mb-6">
                            {cleanSearch || selectedCategory !== 'Semua'
                                ? 'Coba ubah kata kunci pencarian atau filter kategori.'
                                : 'Berita & dokumentasi kegiatan akan tampil di sini setelah dipublikasikan oleh admin CDC.'}
                        </p>
                        {(cleanSearch || selectedCategory !== 'Semua') && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchTerm('');
                                    setSelectedCategory('Semua');
                                    setSortOrder('terbaru');
                                }}
                                className="bg-blue-900 text-white font-bold py-2.5 px-6 rounded-2xl text-xs cursor-pointer"
                            >
                                Reset Filter
                            </button>
                        )}
                    </div>
                ) : null}
            </div>

            {/* Modal Baca Berita Lengkap */}
            {activeBerita && (
                <div
                    className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={() => setActiveBerita(null)}
                >
                    <div
                        className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-gray-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-5 border-b border-gray-100 flex items-start justify-between gap-3 bg-gray-50">
                            <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="bg-blue-100 text-blue-900 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                                        {activeBerita.kategori}
                                    </span>
                                    {activeBerita.judul_agenda_asal && (
                                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                                            <FileCheck2 className="w-3 h-3" /> Liputan Agenda Selesai
                                        </span>
                                    )}
                                </div>
                                <h2 className="text-lg md:text-xl font-black text-blue-950 leading-snug">
                                    {activeBerita.judul}
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveBerita(null)}
                                aria-label="Tutup berita"
                                className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-200/70 hover:text-gray-700 cursor-pointer shrink-0"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="overflow-y-auto p-5 md:p-6 space-y-4">
                            {getBeritaImageUrl(activeBerita.gambar) && !imgErrors[activeBerita.id_berita] && (
                                <img
                                    src={getBeritaImageUrl(activeBerita.gambar)}
                                    alt={activeBerita.judul}
                                    onError={() => markImgError(activeBerita.id_berita)}
                                    className="w-full max-h-72 object-cover rounded-2xl border border-gray-200"
                                />
                            )}

                            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-600 p-3.5 bg-gray-50 rounded-2xl border border-gray-100">
                                <span className="inline-flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5 text-blue-900" />
                                    Kegiatan: {formatTanggalIndo(activeBerita.tanggal_kegiatan)}
                                </span>
                                {activeBerita.lokasi_kegiatan && (
                                    <span className="inline-flex items-center gap-1.5">
                                        <MapPin className="w-3.5 h-3.5 text-blue-900" />
                                        {activeBerita.lokasi_kegiatan}
                                    </span>
                                )}
                                {activeBerita.jumlah_peserta !== null &&
                                    activeBerita.jumlah_peserta !== undefined && (
                                        <span className="inline-flex items-center gap-1.5">
                                            <Users className="w-3.5 h-3.5 text-blue-900" />
                                            {activeBerita.jumlah_peserta} Peserta
                                        </span>
                                    )}
                                <span className="inline-flex items-center gap-1.5">
                                    <User className="w-3.5 h-3.5 text-blue-900" />
                                    {activeBerita.penulis}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Eye className="w-3.5 h-3.5 text-blue-900" />
                                    {Number(activeBerita.pembaca || 0).toLocaleString('id-ID')} Pembaca
                                </span>
                            </div>

                            {activeBerita.judul_agenda_asal && (
                                <p className="text-xs text-emerald-800 bg-emerald-50/70 px-3.5 py-2.5 rounded-xl border border-emerald-200">
                                    <span className="font-bold">Agenda Asal:</span> {activeBerita.judul_agenda_asal}
                                </p>
                            )}

                            <p className="text-sm font-semibold text-blue-950 leading-relaxed bg-blue-50/60 p-4 rounded-2xl border border-blue-100">
                                {activeBerita.ringkasan}
                            </p>

                            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                                {activeBerita.isi_berita}
                            </p>
                        </div>

                        <div className="p-4 border-t border-gray-100 bg-gray-50 flex flex-wrap justify-between items-center gap-2">
                            {activeBerita.id_agenda ? (
                                <Link
                                    to={`/agenda/${activeBerita.id_agenda}`}
                                    onClick={() => setActiveBerita(null)}
                                    className="text-xs font-bold text-blue-900 hover:underline inline-flex items-center gap-1"
                                >
                                    <span>Lihat Detail Agenda Asal</span>
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                </Link>
                            ) : (
                                <span className="text-[11px] text-gray-400">
                                    Dipublikasikan {formatTanggalIndo(activeBerita.tanggal_publikasi)}
                                </span>
                            )}
                            <button
                                type="button"
                                onClick={() => setActiveBerita(null)}
                                className="px-5 py-2 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl cursor-pointer"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}