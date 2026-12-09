import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const API_URL = 'http://localhost:5050/api/artikel';

const fadeInUp = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
};

const staggerContainer = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

export default function TipsPage() {
    const [tipsData, setTipsData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState("Semua");
    const [searchTerm, setSearchTerm] = useState("");
    const [activeArtikel, setActiveArtikel] = useState(null);

    useEffect(() => {
        const fetchTipsPublished = async () => {
            try {
                setIsLoading(true);
                const response = await fetch(`${API_URL}?status=Published`);
                if (!response.ok) throw new Error('Gagal memuat artikel tips karier');
                const data = await response.json();
                setTipsData(data);
            } catch (error) {
                console.error('Error fetchTipsPublished:', error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchTipsPublished();
    }, []);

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

    const getBadgeColor = (kategori) => {
        const map = {
            'CV & Resume': 'bg-blue-100 text-blue-800',
            'Interview': 'bg-green-100 text-green-700',
            'Dunia Kerja': 'bg-yellow-100 text-yellow-800',
            'Personal Branding': 'bg-purple-100 text-purple-700',
            'Soft Skills': 'bg-indigo-100 text-indigo-700',
            'Magang': 'bg-pink-100 text-pink-700',
        };
        return map[kategori] || 'bg-gray-100 text-gray-700';
    };

    const handleOpenArtikel = async (item) => {
        setActiveArtikel(item);
        try {
            await fetch(`${API_URL}/${item.id_artikel}/pembaca`, { method: 'PATCH' });
            setTipsData((prev) =>
                prev.map((art) =>
                    art.id_artikel === item.id_artikel
                        ? { ...art, pembaca: Number(art.pembaca || 0) + 1 }
                        : art
                )
            );
        } catch (error) {
            console.error('Gagal memperbarui jumlah pembaca:', error);
        }
    };

    // Filter kategori & pencarian
    const filteredTips = tipsData.filter((item) => {
        const matchesCategory = selectedCategory === "Semua" || item.kategori === selectedCategory;
        const matchesSearch =
            item.judul.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.ringkasan.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.penulis.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    return (
        <div className="min-h-screen bg-gray-50 pt-32 pb-24 font-sans">
            <div className="max-w-7xl mx-auto px-6 lg:px-12">

                {/* Header Section */}
                <motion.div
                    initial="hidden" animate="visible" variants={staggerContainer}
                    className="text-center max-w-3xl mx-auto mb-16"
                >
                    <motion.div variants={fadeInUp} className="flex items-center justify-center gap-2 mb-3">
                        <span className="text-yellow-500 font-bold italic">//</span>
                        <span className="tracking-widest text-sm font-bold uppercase text-gray-500">Panduan &amp; Edukasi Karier</span>
                    </motion.div>
                    <motion.h1 variants={fadeInUp} className="text-4xl lg:text-5xl font-extrabold text-blue-950 mb-4">
                        Tips &amp; Artikel <span className="text-blue-600">Karier</span>
                    </motion.h1>
                    <motion.p variants={fadeInUp} className="text-gray-600 text-lg">
                        Kumpulan panduan praktis, trik lolos interview, tips CV ATS-friendly, dan artikel persiapan kerja khusus untuk mahasiswa dan alumni Polibatam.
                    </motion.p>
                </motion.div>

                {/* Filter & Search Bar */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
                    className="bg-white p-6 rounded-3xl shadow-sm border border-gray-200 mb-12 flex flex-col md:flex-row gap-4 items-center justify-between"
                >
                    {/* Input Search */}
                    <div className="relative w-full md:w-96">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                        </span>
                        <input
                            type="text"
                            placeholder="Cari artikel atau tips..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-900 text-sm text-gray-800"
                        />
                    </div>

                    {/* Kategori Filter */}
                    <div className="flex flex-wrap gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
                        {["Semua", "CV & Resume", "Interview", "Dunia Kerja", "Personal Branding", "Soft Skills", "Magang"].map((cat, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer ${selectedCategory === cat
                                    ? 'bg-blue-900 text-white shadow-md'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                    }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </motion.div>

                {/* Tips Grid */}
                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3].map((n) => (
                            <div key={n} className="bg-white rounded-3xl p-8 border border-gray-200 animate-pulse space-y-4">
                                <div className="h-6 bg-gray-200 rounded-full w-1/3"></div>
                                <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                                <div className="h-16 bg-gray-200 rounded w-full"></div>
                                <div className="h-10 bg-gray-200 rounded-2xl w-full mt-4"></div>
                            </div>
                        ))}
                    </div>
                ) : filteredTips.length > 0 ? (
                    <motion.div
                        initial="hidden" animate="visible" variants={staggerContainer}
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
                    >
                        {filteredTips.map((item) => (
                            <motion.div
                                key={item.id_artikel}
                                variants={fadeInUp}
                                className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between"
                            >
                                <div>
                                    {/* Top Meta */}
                                    <div className="flex justify-between items-center mb-6">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${getBadgeColor(item.kategori)}`}>
                                            {item.kategori}
                                        </span>
                                        <span className="text-xs text-gray-400 font-medium">
                                            {item.waktu_baca}
                                        </span>
                                    </div>

                                    {/* Title & Excerpt */}
                                    <h3 className="text-xl font-bold text-gray-900 mb-3 leading-snug">{item.judul}</h3>
                                    <p className="text-gray-600 text-sm mb-6 leading-relaxed">{item.ringkasan}</p>
                                </div>

                                <div>
                                    {/* Author & Date */}
                                    <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500 mb-4">
                                        <span>✍️ {item.penulis}</span>
                                        <span>📅 {formatTanggalIndo(item.tanggal_posting)}</span>
                                    </div>

                                    {/* Action Button */}
                                    <button
                                        type="button"
                                        onClick={() => handleOpenArtikel(item)}
                                        className="w-full bg-blue-50 hover:bg-blue-900 text-blue-900 hover:text-white font-bold py-3 px-4 rounded-2xl transition-colors text-sm flex items-center justify-center gap-2 border border-blue-100 cursor-pointer"
                                    >
                                        <span>Baca Selengkapnya</span>
                                        <span>→</span>
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </motion.div>
                ) : (
                    <div className="text-center py-20 bg-white rounded-3xl border border-gray-200">
                        <p className="text-gray-500 font-medium text-lg">Artikel tips karier yang kamu cari tidak ditemukan.</p>
                        <button
                            type="button"
                            onClick={() => { setSearchTerm(""); setSelectedCategory("Semua"); }}
                            className="mt-4 text-blue-900 font-bold hover:underline cursor-pointer"
                        >
                            Reset Filter Pencarian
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
                                <div className="flex items-center gap-3 mb-2">
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${getBadgeColor(activeArtikel.kategori)}`}>
                                        {activeArtikel.kategori}
                                    </span>
                                    <span className="text-xs text-gray-400 font-medium">
                                        {activeArtikel.waktu_baca}
                                    </span>
                                </div>
                                <h2 className="text-xl md:text-2xl font-extrabold text-blue-950 leading-snug">
                                    {activeArtikel.judul}
                                </h2>
                                <p className="text-xs text-gray-500 mt-2">
                                    ✍️ {activeArtikel.penulis} • 📅 {formatTanggalIndo(activeArtikel.tanggal_posting)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveArtikel(null)}
                                className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-bold cursor-pointer"
                            >
                                ✕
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