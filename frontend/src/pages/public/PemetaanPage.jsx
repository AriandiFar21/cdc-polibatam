import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const API_URL = 'http://localhost:5050/api/magang';

const fadeInUp = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
};

const staggerContainer = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.15 } },
};

// Data Sebaran Wilayah & Perusahaan Magang MyInternship
const dataSebaran = [
    {
        wilayah: 'Kota Batam (Lokal)',
        jumlahMahasiswa: '450+ Mahasiswa',
        perusahaanUtama: ['PT McDermott Indonesia', 'PT Panasonic Industrial', 'PT Kinema Systrans', 'PT Pegatron Technology'],
        deskripsi: 'Pusat konsentrasi magang terbesar di bidang manufaktur, perkapalan, dan teknologi digital.',
        badgeColor: 'bg-blue-100 text-blue-800',
    },
    {
        wilayah: 'Jabodetabek',
        jumlahMahasiswa: '120+ Mahasiswa',
        perusahaanUtama: ['Bank Indonesia', 'Gojek (PT Aplikasi Karya Anak Bangsa)', 'Telkom Indonesia', 'Tokopedia'],
        deskripsi: 'Fokus pada sektor finansial, e-commerce, teknologi skala nasional, dan lembaga negara.',
        badgeColor: 'bg-green-100 text-green-800',
    },
    {
        wilayah: 'Bandung & Sekitarnya',
        jumlahMahasiswa: '65+ Mahasiswa',
        perusahaanUtama: ['PT Len Industri', 'PT Dirgantara Indonesia', 'Startup Riset Teknologi Lokal'],
        deskripsi: 'Pengembangan riset rekayasa perangkat lunak, sistem telekomunikasi, dan dirgantara.',
        badgeColor: 'bg-purple-100 text-purple-700',
    },
    {
        wilayah: 'Internasional (Singapura & Malaysia)',
        jumlahMahasiswa: '25+ Mahasiswa',
        perusahaanUtama: ['Infineon Technologies Asia Pacific', 'Universiti Teknologi Malaysia Partner Labs'],
        deskripsi: 'Program magang global dan kolaborasi riset teknologi lintas negara.',
        badgeColor: 'bg-yellow-100 text-yellow-800',
    },
];

export default function PemetaanPage() {
    const [lowonganMagang, setLowonganMagang] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedSkema, setSelectedSkema] = useState('Semua');

    useEffect(() => {
        const fetchMagangAktif = async () => {
            try {
                setIsLoading(true);
                const response = await fetch(`${API_URL}?status=Aktif`);
                if (!response.ok) throw new Error('Gagal memuat data magang');
                const data = await response.json();
                setLowonganMagang(data);
            } catch (error) {
                console.error('Error fetchMagangAktif:', error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchMagangAktif();
    }, []);

    const filteredMagang = lowonganMagang.filter((item) => {
        const q = searchTerm.toLowerCase();
        const matchSearch =
            item.judul.toLowerCase().includes(q) ||
            item.mitra.toLowerCase().includes(q) ||
            item.prodi.toLowerCase().includes(q) ||
            item.lokasi.toLowerCase().includes(q);
        const matchSkema = selectedSkema === 'Semua' || item.skema === selectedSkema;
        return matchSearch && matchSkema;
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
                        <span className="tracking-widest text-sm font-bold uppercase text-gray-500">Integrasi MyInternship</span>
                    </motion.div>
                    <motion.h1 variants={fadeInUp} className="text-4xl lg:text-5xl font-extrabold text-blue-950 mb-4">
                        Pemetaan &amp; Lowongan <span className="text-blue-600">Magang Industri</span>
                    </motion.h1>
                    <motion.p variants={fadeInUp} className="text-gray-600 text-lg">
                        Informasi peluang magang kerja sama &amp; magang mandiri mitra industri Politeknik Negeri Batam beserta data sebaran penempatan mahasiswa.
                    </motion.p>
                </motion.div>

                {/* ==================== BAGIAN 1: LOWONGAN MAGANG AKTIF DARI DATABASE ==================== */}
                <div className="mb-20">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                        <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                                Pendaftaran Terbuka
                            </span>
                            <h2 className="text-2xl lg:text-3xl font-extrabold text-blue-950 mt-1">
                                Lowongan Magang Tersedia
                            </h2>
                        </div>

                        {/* Search & Filter Skema */}
                        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                            <input
                                type="text"
                                placeholder="Cari posisi, mitra, atau prodi..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="px-4 py-2.5 bg-white border border-gray-200 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-900 w-full sm:w-64"
                            />
                            <div className="flex gap-2">
                                {['Semua', 'Magang Kerja Sama', 'Magang Mandiri'].map((skema) => (
                                    <button
                                        key={skema}
                                        type="button"
                                        onClick={() => setSelectedSkema(skema)}
                                        className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                                            selectedSkema === skema
                                                ? 'bg-blue-900 text-white shadow-sm'
                                                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-100'
                                        }`}
                                    >
                                        {skema}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {[1, 2, 3].map((n) => (
                                <div key={n} className="bg-white rounded-3xl p-7 border border-gray-200 animate-pulse space-y-4">
                                    <div className="h-12 w-12 bg-gray-200 rounded-2xl"></div>
                                    <div className="h-5 bg-gray-200 rounded w-3/4"></div>
                                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                                    <div className="h-10 bg-gray-200 rounded-2xl w-full mt-4"></div>
                                </div>
                            ))}
                        </div>
                    ) : filteredMagang.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredMagang.map((item) => (
                                <div
                                    key={item.id}
                                    className="bg-white rounded-3xl p-7 border border-gray-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-3 mb-5">
                                            <img
                                                src={item.img}
                                                alt={item.mitra}
                                                className="w-14 h-14 rounded-2xl object-cover border border-gray-200 bg-gray-50"
                                                onError={(e) => {
                                                    e.target.onerror = null;
                                                    e.target.src =
                                                        'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=150';
                                                }}
                                            />
                                            <span
                                                className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                                                    item.skema === 'Magang Kerja Sama'
                                                        ? 'bg-blue-100 text-blue-800'
                                                        : 'bg-yellow-100 text-yellow-800'
                                                }`}
                                            >
                                                {item.skema}
                                            </span>
                                        </div>

                                        <h3 className="text-lg font-extrabold text-gray-900 leading-snug mb-1">
                                            {item.judul}
                                        </h3>
                                        <p className="text-sm font-bold text-blue-900 mb-4">{item.mitra}</p>

                                        <div className="space-y-2 text-xs text-gray-600 mb-6">
                                            <p>
                                                <strong className="text-gray-800">Lokasi:</strong> {item.lokasi}
                                                {item.subLokasi ? ` (${item.subLokasi})` : ''}
                                            </p>
                                            <p>
                                                <strong className="text-gray-800">Prodi:</strong> {item.prodi}
                                            </p>
                                            <p>
                                                <strong className="text-gray-800">Periode:</strong> {item.periode}
                                            </p>
                                            {item.kuota && (
                                                <p>
                                                    <strong className="text-gray-800">Kuota:</strong>{' '}
                                                    <span className="text-emerald-700 font-bold">{item.kuota}</span>
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="pt-4 border-t border-gray-100">
                                        <a
                                            href={item.linkPendaftaran}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="w-full bg-blue-900 hover:bg-blue-800 text-white font-bold py-3 px-4 rounded-2xl transition-colors text-xs flex items-center justify-center gap-2 shadow-sm"
                                        >
                                            <span>Daftar / Lihat Poster</span>
                                            <span>↗</span>
                                        </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-white rounded-3xl p-10 border border-gray-200 text-center">
                            <p className="text-gray-500 text-sm font-medium">
                                Belum ada lowongan magang aktif yang sesuai dengan filter Anda.
                            </p>
                        </div>
                    )}
                </div>

                {/* ==================== BAGIAN 2: STATISTIK & PEMETAAN WILAYAH ==================== */}
                <div className="mb-8">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                        Data Sebaran Alumni &amp; Mahasiswa
                    </span>
                    <h2 className="text-2xl lg:text-3xl font-extrabold text-blue-950 mt-1">
                        Statistik Pemetaan Lokasi Magang
                    </h2>
                </div>

                {/* Statistik Ringkas MyInternship */}
                <motion.div
                    initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer}
                    className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12"
                >
                    <motion.div variants={fadeInUp} className="bg-blue-900 text-white p-8 rounded-3xl shadow-lg">
                        <p className="text-blue-200 text-sm font-medium mb-1">Total Mahasiswa Magang Aktif</p>
                        <h3 className="text-4xl font-extrabold text-yellow-400">660+</h3>
                        <p className="text-xs text-blue-300 mt-2">Tersebar di seluruh penjuru nusantara &amp; global</p>
                    </motion.div>

                    <motion.div variants={fadeInUp} className="bg-white border border-gray-200 p-8 rounded-3xl shadow-sm">
                        <p className="text-gray-500 text-sm font-medium mb-1">Total Mitra Industri Terdaftar</p>
                        <h3 className="text-4xl font-extrabold text-blue-950">50+</h3>
                        <p className="text-xs text-gray-400 mt-2">Perusahaan multinasional &amp; BUMN</p>
                    </motion.div>

                    <motion.div variants={fadeInUp} className="bg-white border border-gray-200 p-8 rounded-3xl shadow-sm">
                        <p className="text-gray-500 text-sm font-medium mb-1">Cakupan Wilayah Penempatan</p>
                        <h3 className="text-4xl font-extrabold text-blue-950">15+ Kota</h3>
                        <p className="text-xs text-gray-400 mt-2">Termasuk mitra institusi luar negeri</p>
                    </motion.div>
                </motion.div>

                {/* Grid Wilayah Sebaran */}
                <motion.div
                    initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer}
                    className="grid grid-cols-1 md:grid-cols-2 gap-8"
                >
                    {dataSebaran.map((item, idx) => (
                        <motion.div
                            key={idx}
                            variants={fadeInUp}
                            className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                        >
                            <div>
                                <div className="flex justify-between items-start mb-4">
                                    <h3 className="text-2xl font-bold text-gray-900">{item.wilayah}</h3>
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${item.badgeColor}`}>
                                        {item.jumlahMahasiswa}
                                    </span>
                                </div>
                                <p className="text-gray-600 text-sm mb-6 leading-relaxed">
                                    {item.deskripsi}
                                </p>

                                <div className="mb-6">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Mitra Penempatan Utama:</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {item.perusahaanUtama.map((mitra, mIdx) => (
                                            <span key={mIdx} className="bg-gray-100 text-gray-700 text-xs font-semibold px-3 py-1.5 rounded-xl border border-gray-200">
                                                {mitra}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-gray-100 text-right">
                                <span className="text-xs text-blue-900 font-bold hover:underline cursor-pointer">
                                    Lihat Detail Sebaran →
                                </span>
                            </div>
                        </motion.div>
                    ))}
                </motion.div>

            </div>
        </div>
    );
}    