import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from '../../config/api';
import {
    Search,
    MapPin,
    Briefcase,
    Clock,
    Calendar,
    ChevronDown,
    X,
    RotateCcw,
    ArrowRight,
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

const TIPE_OPTIONS = [
    'Semua',
    'Full-Time',
    'Magang Kerja Sama',
    'Magang Mandiri',
    'Contract',
];

const KATEGORI_OPTIONS = [
    'Semua',
    'IT & Software',
    'Engineering',
    'Manufacturing',
    'Administration',
    'Creative',
];

const LOKASI_OPTIONS = [
    { label: 'Semua Lokasi', value: 'Semua' },
    { label: 'Batamindo Industrial Park', value: 'batamindo' },
    { label: 'Batu Ampar', value: 'batu ampar' },
    { label: 'Panbil Industrial Estate', value: 'panbil' },
    { label: 'Kabil Integrated Estate', value: 'kabil' },
    { label: 'Batam Center & Nongsa', value: 'batam center|nongsa' },
];

export default function LowonganPage() {
    const [lowonganList, setLowonganList] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedTipe, setSelectedTipe] = useState('Semua');
    const [selectedKategori, setSelectedKategori] = useState('Semua');
    const [selectedLokasi, setSelectedLokasi] = useState('Semua');
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [searchError, setSearchError] = useState('');

    // Ambil data lowongan aktif dari backend MySQL
    const fetchLowongan = async () => {
        setIsLoading(true);
        setIsError(false);
        try {
            const response = await fetch(`${API_BASE_URL}/lowongan?status=Aktif`);
            if (!response.ok) {
                throw new Error('Gagal mengambil data lowongan');
            }
            const data = await response.json();
            setLowonganList(Array.isArray(data) ? data : (data.data ?? []));
        } catch (error) {
            console.error('Error fetch lowongan:', error);
            setIsError(true);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchLowongan();
    }, []);

    const handleSearchChange = (e) => {
        const value = e.target.value;
        setSearchTerm(value);

        const invalidPattern = /[@#$%^&*()_+=\-[\]{};':"\\|,.<>/?]/;
        if (invalidPattern.test(value)) {
            setSearchError('Format pencarian tidak valid (hindari penggunaan simbol)');
        } else {
            setSearchError('');
        }
    };

    const resetAllFilters = () => {
        setSearchTerm('');
        setSelectedTipe('Semua');
        setSelectedKategori('Semua');
        setSelectedLokasi('Semua');
        setSearchError('');
    };

    const hasActiveFilter =
        searchTerm.trim() !== '' ||
        selectedTipe !== 'Semua' ||
        selectedKategori !== 'Semua' ||
        selectedLokasi !== 'Semua';

    const filteredJobs = lowonganList.filter((job) => {
        const posisi = (job.posisi ?? job.judul_lowongan ?? '').toLowerCase();
        const perusahaan = (job.perusahaan ?? job.nama_perusahaan ?? '').toLowerCase();
        const kategori = (job.kategori ?? '').toLowerCase();
        const tipe = (job.tipe ?? job.status_lowongan ?? '').toLowerCase();
        const lokasi = (
            job.lokasi ??
            [job.kawasan_industri, job.sistem_kerja].filter(Boolean).join(' ')
        ).toLowerCase();

        const keyword = searchTerm.trim().toLowerCase();

        // 1. Filter Pencarian Teks
        const matchesSearch =
            !keyword ||
            posisi.includes(keyword) ||
            perusahaan.includes(keyword) ||
            lokasi.includes(keyword) ||
            kategori.includes(keyword);

        // 2. Filter Tipe Lowongan
        const matchesTipe =
            selectedTipe === 'Semua' ||
            tipe === selectedTipe.toLowerCase() ||
            (selectedTipe.toLowerCase().includes('magang') && tipe === 'internship');

        // 3. Filter Bidang / Kategori
        const matchesKategori =
            selectedKategori === 'Semua' || kategori === selectedKategori.toLowerCase();

        // 4. Filter Lokasi / Kawasan
        const matchesLokasi =
            selectedLokasi === 'Semua' ||
            (lokasi !== '' &&
                selectedLokasi.split('|').some((locKey) => lokasi.includes(locKey)));

        return matchesSearch && matchesTipe && matchesKategori && matchesLokasi;
    });

    const getTipeBadgeStyle = (tipe) => {
        if (tipe === 'Full-Time' || tipe === 'Dibuka') {
            return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        }
        if (tipe?.toLowerCase().includes('magang') || tipe === 'Internship') {
            return 'bg-amber-50 text-amber-800 border-amber-200';
        }
        return 'bg-blue-50 text-blue-700 border-blue-200';
    };

    return (
        <div className="min-h-screen bg-gray-50 pt-32 pb-24 font-sans relative">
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
                            Portal Karier Resmi
                        </span>
                    </motion.div>
                    <motion.h1
                        variants={fadeInUp}
                        className="text-4xl lg:text-5xl font-extrabold text-blue-950 mb-4"
                    >
                        Lowongan Kerja &amp; <span className="text-blue-600">Magang</span>
                    </motion.h1>
                    <motion.p variants={fadeInUp} className="text-gray-600 text-lg">
                        Temukan peluang karier dan program magang industri dari perusahaan mitra Politeknik Negeri Batam sesuai bidang keahlianmu.
                    </motion.p>
                </motion.div>

                {/* Modern Search & Multi-Filter Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45 }}
                    className="bg-white p-5 sm:p-6 rounded-3xl shadow-sm border border-gray-200 mb-10 space-y-5"
                >
                    {/* Baris 1: Search Bar + Dropdown Bidang & Lokasi */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
                        {/* Search Input */}
                        <div className="lg:col-span-6">
                            <div className="relative">
                                <Search
                                    className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none ${searchError ? 'text-red-500' : 'text-gray-400'
                                        }`}
                                />
                                <input
                                    type="text"
                                    placeholder="Cari posisi, perusahaan, atau skill..."
                                    value={searchTerm}
                                    onChange={handleSearchChange}
                                    className={`w-full pl-11 pr-10 py-3 rounded-2xl text-sm transition-all focus:outline-none ${searchError
                                        ? 'bg-red-50 border border-red-400 text-red-900 placeholder-red-300 focus:ring-2 focus:ring-red-400'
                                        : 'bg-gray-50 border border-gray-200 text-gray-800 placeholder-gray-400 focus:bg-white focus:ring-2 focus:ring-blue-900 focus:border-transparent'
                                        }`}
                                />
                                {searchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchTerm('');
                                            setSearchError('');
                                        }}
                                        aria-label="Hapus pencarian"
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-200/70 transition-colors cursor-pointer"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>
                            {searchError && (
                                <p className="text-red-500 text-xs mt-1.5 ml-2 font-semibold flex items-center gap-1">
                                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>{searchError}</span>
                                </p>
                            )}
                        </div>

                        {/* Dropdown Bidang / Kategori */}
                        <div className="relative lg:col-span-3">
                            <Briefcase className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <select
                                value={selectedKategori}
                                onChange={(e) => setSelectedKategori(e.target.value)}
                                aria-label="Filter Bidang Karier"
                                className="w-full appearance-none bg-gray-50 border border-gray-200 text-gray-700 text-sm font-semibold rounded-2xl pl-10 pr-9 py-3 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-900 focus:border-transparent transition-all cursor-pointer"
                            >
                                <option value="Semua">Semua Bidang</option>
                                {KATEGORI_OPTIONS.filter((k) => k !== 'Semua').map((kategori) => (
                                    <option key={kategori} value={kategori}>
                                        {kategori}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="w-4 h-4 text-gray-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>

                        {/* Dropdown Area / Kawasan */}
                        <div className="relative lg:col-span-3">
                            <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <select
                                value={selectedLokasi}
                                onChange={(e) => setSelectedLokasi(e.target.value)}
                                aria-label="Filter Lokasi"
                                className="w-full appearance-none bg-gray-50 border border-gray-200 text-gray-700 text-sm font-semibold rounded-2xl pl-10 pr-9 py-3 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-900 focus:border-transparent transition-all cursor-pointer"
                            >
                                {LOKASI_OPTIONS.map((lok) => (
                                    <option key={lok.value} value={lok.value}>
                                        {lok.label}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="w-4 h-4 text-gray-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                    </div>

                    {/* Baris 2: Quick Filter Tipe Program + Counter Hasil */}
                    <div className="pt-4 border-t border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 shrink-0">
                                Tipe:
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                                {TIPE_OPTIONS.map((tipe) => (
                                    <button
                                        key={tipe}
                                        type="button"
                                        onClick={() => setSelectedTipe(tipe)}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${selectedTipe === tipe
                                            ? 'bg-blue-900 text-white shadow-sm'
                                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200/80 hover:text-gray-900'
                                            }`}
                                    >
                                        {tipe}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Status Jumlah Hasil & Tombol Reset Cepat */}
                        <div className="flex items-center justify-between lg:justify-end gap-4 text-xs">
                            {!isLoading && !isError && (
                                <span className="text-gray-500 font-medium">
                                    Menampilkan{' '}
                                    <strong className="text-blue-950 font-extrabold">
                                        {filteredJobs.length}
                                    </strong>{' '}
                                    dari {lowonganList.length} lowongan
                                </span>
                            )}
                            {hasActiveFilter && (
                                <button
                                    type="button"
                                    onClick={resetAllFilters}
                                    className="inline-flex items-center gap-1.5 text-red-600 hover:text-red-700 font-bold bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Reset</span>
                                </button>
                            )}
                        </div>
                    </div>
                </motion.div>

                {/* CONDITIONAL RENDERING: LOADING, ERROR, NORMAL, ATAU EMPTY */}
                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                            <div
                                key={n}
                                className="bg-white rounded-3xl p-7 border border-gray-200 shadow-sm animate-pulse flex flex-col justify-between"
                            >
                                <div>
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="w-14 h-14 bg-gray-200 rounded-2xl" />
                                        <div className="w-24 h-6 bg-gray-200 rounded-full" />
                                    </div>
                                    <div className="h-6 bg-gray-200 rounded-md w-3/4 mb-3" />
                                    <div className="h-4 bg-gray-200 rounded-md w-1/2 mb-6" />
                                    <div className="space-y-3 mb-6">
                                        <div className="h-4 bg-gray-200 rounded-md w-2/3" />
                                        <div className="h-4 bg-gray-200 rounded-md w-1/2" />
                                    </div>
                                </div>
                                <div className="pt-5 border-t border-gray-100">
                                    <div className="h-11 bg-gray-200 rounded-2xl w-full" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : isError ? (
                    <div className="text-center py-20 bg-white rounded-3xl border border-gray-200 max-w-xl mx-auto shadow-sm px-6">
                        <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                            <AlertCircle className="w-8 h-8" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">Terjadi kesalahan jaringan.</h3>
                        <p className="text-gray-500 font-medium text-sm mb-6">
                            Pastikan server backend (port 5050) dan database MySQL berjalan, lalu coba lagi.
                        </p>
                        <button
                            type="button"
                            onClick={fetchLowongan}
                            className="bg-blue-900 hover:bg-blue-800 text-white font-bold py-3 px-6 rounded-2xl transition-colors text-sm shadow-md cursor-pointer"
                        >
                            Muat Ulang
                        </button>
                    </div>
                ) : filteredJobs.length > 0 ? (
                    <motion.div
                        initial="hidden"
                        animate="visible"
                        variants={staggerContainer}
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
                    >
                        {filteredJobs.map((job, index) => {
                            const jobId = job.id ?? job.id_lowongan ?? index;
                            const judulPosisi =
                                job.posisi ?? job.judul_lowongan ?? 'Posisi Tidak Tersedia';
                            const namaPerusahaan =
                                job.perusahaan ?? job.nama_perusahaan ?? 'Perusahaan Mitra';
                            const tipeBadge = job.tipe ?? job.status_lowongan ?? 'Full-Time';
                            const kategoriLabel = job.kategori ?? '';
                            const lokasiInfo =
                                job.lokasi ??
                                [job.kawasan_industri, job.sistem_kerja].filter(Boolean).join(' • ');
                            const rawLogo = job.logo_foto || job.logo || '';
                            const isLogoUrl = /^(https?:\/\/|\/)/.test(rawLogo);
                            const initials =
                                !isLogoUrl && rawLogo
                                    ? rawLogo
                                    : namaPerusahaan.slice(0, 3).toUpperCase() || 'CDC';

                            return (
                                <motion.div
                                    key={jobId}
                                    variants={fadeInUp}
                                    className="bg-white rounded-3xl p-7 border border-gray-200 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between group"
                                >
                                    <div>
                                        {/* Header Card: Logo & Badge Tipe */}
                                        <div className="flex justify-between items-start gap-3 mb-5">
                                            <div className="w-14 h-14 bg-blue-50 text-blue-900 rounded-2xl flex items-center justify-center font-extrabold text-base border border-blue-100 overflow-hidden shrink-0">
                                                {isLogoUrl ? (
                                                    <img
                                                        src={rawLogo}
                                                        alt={namaPerusahaan}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <span>{initials}</span>
                                                )}
                                            </div>
                                            <span
                                                className={`px-3 py-1 rounded-full text-xs font-bold border ${getTipeBadgeStyle(
                                                    tipeBadge
                                                )}`}
                                            >
                                                {tipeBadge}
                                            </span>
                                        </div>

                                        {/* Kategori Tag */}
                                        {kategoriLabel && (
                                            <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 mb-1.5">
                                                {kategoriLabel}
                                            </p>
                                        )}

                                        {/* Judul Posisi & Perusahaan */}
                                        <h3 className="text-xl font-bold text-gray-900 mb-1.5 leading-snug group-hover:text-blue-900 transition-colors line-clamp-2">
                                            {judulPosisi}
                                        </h3>
                                        <p className="text-blue-900 font-semibold text-sm mb-5">
                                            {namaPerusahaan}
                                        </p>

                                        {/* Meta Info */}
                                        <div className="space-y-2 text-xs text-gray-500 mb-6 pt-4 border-t border-gray-100">
                                            <p className="flex items-center gap-2">
                                                <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
                                                <span className="truncate">
                                                    {lokasiInfo || 'Batam / Sesuai penempatan'}
                                                </span>
                                            </p>
                                            {job.periode && (
                                                <p className="flex items-center gap-2">
                                                    <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                                                    <span className="truncate">{job.periode}</span>
                                                </p>
                                            )}
                                            {job.batas && (
                                                <p className="flex items-center gap-2">
                                                    <Clock className="w-4 h-4 text-gray-400 shrink-0" />
                                                    <span>
                                                        Batas:{' '}
                                                        <strong className="text-gray-700">
                                                            {job.batas}
                                                        </strong>
                                                    </span>
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* CTA Button */}
                                    <div className="pt-2">
                                        <Link
                                            to={`/lowongan/${jobId}`}
                                            className="w-full bg-blue-900 hover:bg-blue-800 text-white font-bold py-3.5 px-4 rounded-2xl transition-colors text-sm flex items-center justify-center gap-2 shadow-sm"
                                        >
                                            <span>Lihat Detail Lowongan</span>
                                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                        </Link>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </motion.div>
                ) : (
                    <div className="text-center py-20 bg-white rounded-3xl border border-gray-200 max-w-xl mx-auto shadow-sm px-6">
                        <div className="w-16 h-16 bg-blue-50 text-blue-900 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Search className="w-7 h-7" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">
                            Tidak ada lowongan yang cocok dengan filter
                        </h3>
                        <p className="text-gray-500 font-medium text-sm mb-6">
                            Coba ubah kata kunci pencarian, tipe program, bidang karier, atau area lokasi yang dipilih.
                        </p>
                        <button
                            type="button"
                            onClick={resetAllFilters}
                            className="bg-blue-900 hover:bg-blue-800 text-white font-bold py-3 px-6 rounded-2xl transition-colors text-sm shadow-md cursor-pointer inline-flex items-center gap-2"
                        >
                            <RotateCcw className="w-4 h-4" />
                            <span>Reset Semua Filter</span>
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}