import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { API_BASE_URL } from '../../config/api';
import { Calendar, MapPin, Search, ArrowUpRight, Sparkles, X, ChevronDown } from 'lucide-react';

const fadeInUp = {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

const staggerContainer = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const KATEGORI_AGENDA = [
    'Semua',
    'Job Fair & Campus Hiring',
    'Workshop & Pelatihan',
    'Kegiatan Alumni',
    'Pengumuman Rekrutmen',
];

const FALLBACK_IMAGE =
    'https://images.unsplash.com/photo-1540317580384-e5d43616b9aa?q=80&w=2070&auto=format&fit=crop';

export default function AgendaPage() {
    const [agendaList, setAgendaList] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('Semua');
    const [selectedStatus, setSelectedStatus] = useState('Semua');
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);

    const fetchAgenda = async () => {
        setIsLoading(true);
        setIsError(false);
        try {
            const response = await fetch(`${API_BASE_URL}/agenda`);
            if (!response.ok) throw new Error('Gagal memuat agenda');
            const data = await response.json();
            setAgendaList(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Error fetch agenda:', error);
            setIsError(true);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchAgenda();
    }, []);

    const featuredAgenda = agendaList.find(
        (item) => item.isFeatured === 1 || item.isFeatured === true || item.isFeatured === '1'
    );

    const cleanSearch = searchTerm.trim().toLowerCase();

    const showFeaturedBanner =
        !isLoading &&
        !isError &&
        featuredAgenda &&
        selectedCategory === 'Semua' &&
        selectedStatus === 'Semua' &&
        !cleanSearch;

    const filteredAgenda = agendaList.filter((item) => {
        const matchSearch =
            !cleanSearch ||
            (item.judul || '').toLowerCase().includes(cleanSearch) ||
            (item.lokasi || '').toLowerCase().includes(cleanSearch) ||
            (item.ringkasan || '').toLowerCase().includes(cleanSearch) ||
            (item.penyelenggara || '').toLowerCase().includes(cleanSearch) ||
            (item.tags || '').toLowerCase().includes(cleanSearch);
        const matchCategory = selectedCategory === 'Semua' || item.kategori === selectedCategory;
        const matchStatus = selectedStatus === 'Semua' || item.status === selectedStatus;
        return matchSearch && matchCategory && matchStatus;
    });

    const displayedAgenda = showFeaturedBanner
        ? filteredAgenda.filter((item) => item.id !== featuredAgenda.id)
        : filteredAgenda;

    const getStatusStyle = (status) => {
        if (status === 'Akan Datang') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
        if (status === 'Berlangsung') return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        return 'bg-gray-100 text-gray-600 border-gray-200';
    };

    const handleImageError = (e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = FALLBACK_IMAGE;
    };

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
                            Agenda &amp; Kegiatan
                        </span>
                    </motion.div>
                    <motion.h1 variants={fadeInUp} className="text-4xl lg:text-5xl font-extrabold text-blue-950 mb-4">
                        Pusat Informasi &amp; <span className="text-blue-600">Agenda Karier</span>
                    </motion.h1>
                    <motion.p variants={fadeInUp} className="text-gray-600 text-lg">
                        Ikuti berbagai jadwal Job Fair, Workshop persiapan CV &amp; wawancara, talkshow alumni, hingga pengumuman resmi magang industri Politeknik Negeri Batam.
                    </motion.p>
                </motion.div>

                {/* Featured Highlight Banner */}
                {showFeaturedBanner && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-12 rounded-3xl overflow-hidden bg-blue-950 text-white shadow-xl border border-blue-900 grid grid-cols-1 lg:grid-cols-12"
                    >
                        <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[340px]">
                            <img
                                src={featuredAgenda.gambar || FALLBACK_IMAGE}
                                alt={featuredAgenda.judul}
                                onError={handleImageError}
                                className="absolute inset-0 w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-blue-950 via-blue-950/40 to-transparent"></div>
                            <span className="absolute top-5 left-5 bg-yellow-400 text-blue-950 text-xs font-extrabold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-md">
                                <Sparkles className="w-3.5 h-3.5" /> Agenda Utama
                            </span>
                        </div>

                        <div className="lg:col-span-6 p-8 lg:p-10 flex flex-col justify-between">
                            <div>
                                <div className="flex flex-wrap items-center gap-2 mb-3">
                                    <span className="text-xs font-bold uppercase tracking-wider text-yellow-400">
                                        {featuredAgenda.kategori}
                                    </span>
                                    <span className="text-blue-400">•</span>
                                    <span className="text-xs font-semibold bg-blue-900 px-3 py-1 rounded-full text-blue-100">
                                        {featuredAgenda.status}
                                    </span>
                                </div>
                                <h2 className="text-2xl lg:text-3xl font-extrabold leading-snug mb-4">
                                    {featuredAgenda.judul}
                                </h2>
                                <p className="text-blue-100 text-sm leading-relaxed mb-6">
                                    {featuredAgenda.ringkasan}
                                </p>
                            </div>

                            <div className="space-y-5">
                                <div className="flex flex-wrap gap-4 text-xs text-blue-200 border-t border-blue-900 pt-4">
                                    <span className="flex items-center gap-1.5">
                                        <Calendar className="w-4 h-4 text-yellow-400" />
                                        {featuredAgenda.tanggal}
                                        {featuredAgenda.waktu ? ` • ${featuredAgenda.waktu}` : ''}
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <MapPin className="w-4 h-4 text-yellow-400" />
                                        {featuredAgenda.lokasi}
                                    </span>
                                </div>

                                <Link
                                    to={`/agenda/${featuredAgenda.id}`}
                                    className="inline-flex items-center gap-2 bg-yellow-400 hover:bg-yellow-500 text-blue-950 font-extrabold text-sm px-6 py-3 rounded-2xl transition-colors shadow-md"
                                >
                                    <span>Lihat Detail &amp; Informasi</span>
                                    <ArrowUpRight className="w-4 h-4" />
                                </Link>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* Search & Filter Bar */}
                <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-sm border border-gray-200 mb-10 space-y-4">

                    {/* Baris 1: Search Input + Filter Status */}
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Cari judul kegiatan, lokasi, penyelenggara, atau tags..."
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
                                value={selectedStatus}
                                onChange={(e) => setSelectedStatus(e.target.value)}
                                className="w-full appearance-none bg-gray-50 border border-gray-200 text-gray-700 text-sm font-semibold rounded-2xl pl-4 pr-10 py-3 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-900 focus:border-transparent transition-all cursor-pointer"
                            >
                                <option value="Semua">Semua Status</option>
                                <option value="Akan Datang">Akan Datang</option>
                                <option value="Berlangsung">Berlangsung</option>
                                <option value="Selesai">Selesai</option>
                            </select>
                            <ChevronDown className="w-4 h-4 text-gray-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                    </div>

                    {/* Baris 2: Pilihan Kategori */}
                    <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center gap-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400 shrink-0">
                            Kategori:
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                            {KATEGORI_AGENDA.map((cat) => (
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

                </div>

                {/* Content States */}
                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3].map((n) => (
                            <div key={n} className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-sm animate-pulse">
                                <div className="h-48 bg-gray-200"></div>
                                <div className="p-6 space-y-3">
                                    <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                                    <div className="h-6 bg-gray-200 rounded w-5/6"></div>
                                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                                    <div className="h-10 bg-gray-200 rounded-2xl w-full mt-4"></div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : isError ? (
                    <div className="text-center py-16 bg-white rounded-3xl border border-gray-200 max-w-xl mx-auto shadow-sm">
                        <h3 className="text-xl font-bold text-gray-900 mb-2">Gagal memuat data agenda</h3>
                        <p className="text-gray-500 text-sm mb-6">Pastikan server backend (port 5050) dan MySQL aktif.</p>
                        <button
                            type="button"
                            onClick={fetchAgenda}
                            className="bg-blue-900 hover:bg-blue-800 text-white font-bold py-3 px-6 rounded-2xl text-sm cursor-pointer"
                        >
                            Muat Ulang
                        </button>
                    </div>
                ) : displayedAgenda.length > 0 ? (
                    <motion.div
                        key={`${selectedCategory}-${selectedStatus}`}
                        initial="hidden"
                        animate="visible"
                        variants={staggerContainer}
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
                    >
                        {displayedAgenda.map((item) => (
                            <motion.div
                                key={item.id}
                                variants={fadeInUp}
                                className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between group"
                            >
                                <div>
                                    <div className="relative h-52 overflow-hidden bg-gray-100">
                                        <img
                                            src={item.gambar || FALLBACK_IMAGE}
                                            alt={item.judul}
                                            onError={handleImageError}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                        <span className={`absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-bold border shadow-sm ${getStatusStyle(item.status)}`}>
                                            {item.status}
                                        </span>
                                    </div>

                                    <div className="p-6">
                                        <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600 mb-2">
                                            {item.kategori}
                                        </p>
                                        <h3 className="text-lg font-bold text-gray-900 mb-3 leading-snug line-clamp-2 group-hover:text-blue-900 transition-colors">
                                            {item.judul}
                                        </h3>
                                        <p className="text-gray-600 text-xs leading-relaxed line-clamp-3 mb-4">
                                            {item.ringkasan}
                                        </p>

                                        <div className="space-y-1.5 text-xs text-gray-500 border-t border-gray-100 pt-4">
                                            <p className="flex items-center gap-2">
                                                <Calendar className="w-3.5 h-3.5 text-blue-900 shrink-0" />
                                                <span className="font-semibold text-gray-700">
                                                    {item.tanggal}
                                                    {item.waktu ? ` • ${item.waktu}` : ''}
                                                </span>
                                            </p>
                                            <p className="flex items-center gap-2">
                                                <MapPin className="w-3.5 h-3.5 text-blue-900 shrink-0" />
                                                <span className="truncate">{item.lokasi}</span>
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="px-6 pb-6">
                                    <Link
                                        to={`/agenda/${item.id}`}
                                        className="w-full bg-blue-900 hover:bg-blue-800 text-white font-bold py-3 px-4 rounded-2xl transition-colors text-xs flex items-center justify-center gap-2 shadow-sm"
                                    >
                                        <span>Baca Selengkapnya</span>
                                        <span>→</span>
                                    </Link>
                                </div>
                            </motion.div>
                        ))}
                    </motion.div>
                ) : !showFeaturedBanner ? (
                    <div className="text-center py-16 bg-white rounded-3xl border border-gray-200 max-w-xl mx-auto shadow-sm">
                        <h3 className="text-lg font-bold text-gray-900 mb-2">Agenda tidak ditemukan</h3>
                        <p className="text-gray-500 text-xs mb-6">Coba ubah kata kunci pencarian atau filter kategori kegiatan.</p>
                        <button
                            type="button"
                            onClick={() => {
                                setSearchTerm('');
                                setSelectedCategory('Semua');
                                setSelectedStatus('Semua');
                            }}
                            className="bg-blue-900 text-white font-bold py-2.5 px-6 rounded-2xl text-xs cursor-pointer"
                        >
                            Reset Filter
                        </button>
                    </div>
                ) : null}
            </div>
        </div>
    );
}