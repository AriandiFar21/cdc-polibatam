import React, { useState, useMemo } from 'react';
import Header from '../../Admin/Header';
import Sidebar from '../../Admin/Sidebar';
import {
  GraduationCap, Briefcase, Clock, Award, Search, RefreshCw,
  ChevronLeft, ChevronRight, Eye, X, Building2, MapPin,
  Phone, Mail, Globe, CheckCircle2
} from 'lucide-react';

// Placeholder endpoint API eksternal untuk integrasi tahap berikutnya
// const EXTERNAL_TRACER_API = 'https://api-tracerstudy-eksternal.ac.id/v1/alumni';

const INITIAL_MOCK_DATA = [
  {
    id: 'TR-001',
    nim: '3312201015',
    nama_lengkap: 'Rizky Pratama Putra',
    program_studi: 'D3 Teknik Informatika',
    tahun_lulus: '2025',
    no_hp: '0812-7001-1122',
    email: 'rizky.pratama@alumni.polibatam.ac.id',
    status_alumni: 'Bekerja',
    nama_perusahaan: 'PT Pegatron Technology Batam',
    jabatan: 'Frontend Software Engineer',
    lokasi_kerja: 'Batamindo Industrial Park, Batam',
    masa_tunggu_bulan: 1,
    kesesuaian_bidang: 'Sangat Sesuai',
    rentang_gaji: 'Rp 6.000.000 - Rp 8.000.000',
    sumber_data: 'API Tracer Study Pusat',
    tanggal_update: '10 Des 2026, 09:30 WIB'
  },
  {
    id: 'TR-002',
    nim: '4312101042',
    nama_lengkap: 'Nadia Putri Maharani',
    program_studi: 'D4 Teknologi Rekayasa Perangkat Lunak',
    tahun_lulus: '2025',
    no_hp: '0813-6400-2233',
    email: 'nadia.maharani@alumni.polibatam.ac.id',
    status_alumni: 'Bekerja',
    nama_perusahaan: 'PT Infineon Technologies Batam',
    jabatan: 'IT Systems Analyst',
    lokasi_kerja: 'Kabil Integrated Estate, Batam',
    masa_tunggu_bulan: 2,
    kesesuaian_bidang: 'Sangat Sesuai',
    rentang_gaji: 'Rp 8.000.000 - Rp 10.000.000',
    sumber_data: 'API Tracer Study Pusat',
    tanggal_update: '10 Des 2026, 09:30 WIB'
  },
  {
    id: 'TR-003',
    nim: '4222101088',
    nama_lengkap: 'Dimas Aditya Saputra',
    program_studi: 'D4 Teknik Mekatronika',
    tahun_lulus: '2025',
    no_hp: '0852-7200-3344',
    email: 'dimas.aditya@alumni.polibatam.ac.id',
    status_alumni: 'Bekerja',
    nama_perusahaan: 'PT Schneider Electric Manufacturing Batam',
    jabatan: 'Automation & Robotics Engineer',
    lokasi_kerja: 'Batamindo Industrial Park, Batam',
    masa_tunggu_bulan: 0,
    kesesuaian_bidang: 'Sangat Sesuai',
    rentang_gaji: 'Rp 6.000.000 - Rp 8.000.000',
    sumber_data: 'API Tracer Study Pusat',
    tanggal_update: '09 Des 2026, 16:15 WIB'
  },
  {
    id: 'TR-004',
    nim: '4112101019',
    nama_lengkap: 'Siti Aisyah Rahma',
    program_studi: 'D4 Akuntansi Manajerial',
    tahun_lulus: '2025',
    no_hp: '0812-6100-4455',
    email: 'aisyah.rahma@alumni.polibatam.ac.id',
    status_alumni: 'Wirausaha',
    nama_perusahaan: 'Batam Creative Digital Studio',
    jabatan: 'Co-Founder & Finance Lead',
    lokasi_kerja: 'Batam Center, Batam',
    masa_tunggu_bulan: 3,
    kesesuaian_bidang: 'Sesuai',
    rentang_gaji: 'Rp 6.000.000 - Rp 8.000.000',
    sumber_data: 'API Tracer Study Pusat',
    tanggal_update: '09 Des 2026, 14:20 WIB'
  },
  {
    id: 'TR-005',
    nim: '4132101031',
    nama_lengkap: 'Muhammad Iqbal Ramadhan',
    program_studi: 'D4 Logistik Perdagangan Internasional',
    tahun_lulus: '2024',
    no_hp: '0821-7000-5566',
    email: 'iqbal.ramadhan@alumni.polibatam.ac.id',
    status_alumni: 'Bekerja',
    nama_perusahaan: 'PT McDermott Indonesia',
    jabatan: 'Supply Chain & Logistics Coordinator',
    lokasi_kerja: 'Batu Ampar, Batam',
    masa_tunggu_bulan: 1,
    kesesuaian_bidang: 'Sangat Sesuai',
    rentang_gaji: 'Rp 8.000.000 - Rp 10.000.000',
    sumber_data: 'API Tracer Study Pusat',
    tanggal_update: '08 Des 2026, 11:05 WIB'
  },
  {
    id: 'TR-006',
    nim: '3312301077',
    nama_lengkap: 'Aulia Putri Kinanti',
    program_studi: 'D3 Teknik Informatika',
    tahun_lulus: '2026',
    no_hp: '0813-7200-8899',
    email: 'aulia.kinanti@alumni.polibatam.ac.id',
    status_alumni: 'Melanjutkan Studi',
    nama_perusahaan: 'Politeknik Negeri Batam (Alih Jenjang D4)',
    jabatan: 'Mahasiswa D4 TRPL',
    lokasi_kerja: 'Batam',
    masa_tunggu_bulan: 0,
    kesesuaian_bidang: 'Sangat Sesuai',
    rentang_gaji: '-',
    sumber_data: 'API Tracer Study Pusat',
    tanggal_update: '08 Des 2026, 10:00 WIB'
  },
  {
    id: 'TR-007',
    nim: '3312301099',
    nama_lengkap: 'Fajar Nugroho',
    program_studi: 'D3 Teknik Informatika',
    tahun_lulus: '2026',
    no_hp: '0822-6800-7744',
    email: 'fajar.nugroho@alumni.polibatam.ac.id',
    status_alumni: 'Mencari Kerja',
    nama_perusahaan: '-',
    jabatan: '-',
    lokasi_kerja: 'Batam',
    masa_tunggu_bulan: 1,
    kesesuaian_bidang: 'Sesuai',
    rentang_gaji: '-',
    sumber_data: 'API Tracer Study Pusat',
    tanggal_update: '07 Des 2026, 15:45 WIB'
  }
];

export default function TracerStudy() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // State Data Sementara (Dummy Frontend sebelum dihubungkan ke API website lain)
  const [tracerData] = useState(INITIAL_MOCK_DATA);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSynced, setLastSynced] = useState('10 Des 2026, 09:30 WIB');
  const [syncNotice, setSyncNotice] = useState('');

  // State Filter & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [tahunFilter, setTahunFilter] = useState('Semua');
  const [prodiFilter, setProdiFilter] = useState('Semua');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // State Modal Detail
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Simulasi tombol tarik ulang data dari API eksternal
  const handleSimulateSync = () => {
    setIsSyncing(true);
    setSyncNotice('');

    setTimeout(() => {
      const now = new Date();
      const formattedTime = now.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit'
      });
      setLastSynced(`Hari ini, ${formattedTime} WIB`);
      setIsSyncing(false);
      setSyncNotice('Simulasi sinkronisasi selesai. Siap dihubungkan ke endpoint API eksternal.');
      setTimeout(() => setSyncNotice(''), 4000);
    }, 700);
  };

  // Perhitungan Kartu Statistik IKU
  const stats = useMemo(() => {
    const total = tracerData.length;
    const terserap = tracerData.filter(
      (d) => d.status_alumni === 'Bekerja' || d.status_alumni === 'Wirausaha'
    ).length;
    const persenTerserap = total ? ((terserap / total) * 100).toFixed(0) : 0;

    const alumniKerja = tracerData.filter(
      (d) => d.status_alumni === 'Bekerja' || d.status_alumni === 'Wirausaha'
    );
    const avgTunggu = alumniKerja.length
      ? (
          alumniKerja.reduce((acc, cur) => acc + Number(cur.masa_tunggu_bulan || 0), 0) /
          alumniKerja.length
        ).toFixed(1)
      : 0;

    const sesuai = tracerData.filter(
      (d) => d.kesesuaian_bidang === 'Sangat Sesuai' || d.kesesuaian_bidang === 'Sesuai'
    ).length;
    const persenSesuai = total ? ((sesuai / total) * 100).toFixed(0) : 0;

    return { total, terserap, persenTerserap, avgTunggu, persenSesuai };
  }, [tracerData]);

  // Opsi dropdown dinamis dari data
  const availableYears = useMemo(() => {
    return [...new Set(tracerData.map((d) => d.tahun_lulus))].sort((a, b) =>
      b.localeCompare(a)
    );
  }, [tracerData]);

  const availableProdi = useMemo(() => {
    return [...new Set(tracerData.map((d) => d.program_studi))].sort();
  }, [tracerData]);

  // Filtering
  const filteredData = useMemo(() => {
    return tracerData.filter((item) => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        item.nama_lengkap.toLowerCase().includes(q) ||
        item.nim.toLowerCase().includes(q) ||
        item.program_studi.toLowerCase().includes(q) ||
        item.nama_perusahaan.toLowerCase().includes(q) ||
        item.jabatan.toLowerCase().includes(q);

      const matchStatus =
        statusFilter === 'Semua' ? true : item.status_alumni === statusFilter;

      const matchTahun =
        tahunFilter === 'Semua' ? true : item.tahun_lulus === tahunFilter;

      const matchProdi =
        prodiFilter === 'Semua' ? true : item.program_studi === prodiFilter;

      return matchSearch && matchStatus && matchTahun && matchProdi;
    });
  }, [tracerData, searchQuery, statusFilter, tahunFilter, prodiFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  const getStatusBadge = (status) => {
    const styles = {
      Bekerja: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Wirausaha: 'bg-blue-50 text-blue-700 border-blue-200',
      'Melanjutkan Studi': 'bg-purple-50 text-purple-700 border-purple-200',
      'Mencari Kerja': 'bg-amber-50 text-amber-700 border-amber-200'
    };
    return (
      <span
        className={`border font-bold text-[10px] md:text-xs px-2.5 py-1 rounded-full ${
          styles[status] || 'bg-slate-100 text-slate-600 border-slate-200'
        }`}
      >
        {status}
      </span>
    );
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 font-sans text-slate-800 overflow-hidden">
      <Header onMenuClick={() => setIsSidebarOpen(true)} />

      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

        <main className="flex-1 p-4 md:p-6 space-y-4 md:space-y-6 overflow-y-auto h-full w-full">
          {/* 4 Kartu Statistik IKU Tracer Study */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">TOTAL RESPONDEN API</p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-0.5">
                  {stats.total} <span className="text-xs font-normal text-slate-500">alumni</span>
                </p>
              </div>
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
                <GraduationCap className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">BEKERJA &amp; WIRAUSAHA</p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-0.5">
                  {stats.terserap}{' '}
                  <span className="text-xs font-bold text-emerald-600">({stats.persenTerserap}%)</span>
                </p>
              </div>
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg">
                <Briefcase className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">RATA-RATA MASA TUNGGU</p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-0.5">
                  {stats.avgTunggu} <span className="text-xs font-medium text-slate-500">bulan</span>
                </p>
              </div>
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
                <Clock className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">KESESUAIAN BIDANG</p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-0.5">
                  {stats.persenSesuai}% <span className="text-xs font-medium text-slate-500">linier</span>
                </p>
              </div>
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg">
                <Award className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Section Header & Tombol Sinkronisasi External API */}
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
            <div>
              <p className="text-[10px] md:text-xs font-semibold text-slate-400">
                CDC Polibatam &gt; Integrasi Eksternal &gt;{' '}
                <span className="text-blue-600">Tracer Study Alumni</span>
              </p>
              <h1 className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                Data Tracer Study Alumni
              </h1>
              <p className="text-[11px] md:text-xs text-slate-500">
                Monitoring keterserapan lulusan Politeknik Negeri Batam dari integrasi API Tracer Study eksternal
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
              <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex items-center gap-2 text-[11px] text-slate-600">
                <Globe className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <span className="font-bold text-slate-800 block leading-tight">
                    Sumber: External API (Preview)
                  </span>
                  <span className="text-[10px] text-slate-400">Sinkron terakhir: {lastSynced}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSimulateSync}
                disabled={isSyncing}
                className="justify-center bg-[#1b439c] hover:bg-blue-800 disabled:opacity-60 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 shadow-sm transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Menarik Data...' : 'Sinkronisasi Data API'}</span>
              </button>
            </div>
          </div>

          {/* Notifikasi Simulasi Sinkronisasi */}
          {syncNotice && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{syncNotice}</span>
            </div>
          )}

          {/* Filter & Control Bar */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari nama alumni, NIM, program studi, atau nama perusahaan..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto">
              <select
                value={prodiFilter}
                onChange={(e) => {
                  setProdiFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="flex-1 sm:flex-none bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-full sm:max-w-[190px]"
              >
                <option value="Semua">Semua Program Studi</option>
                {availableProdi.map((prodi) => (
                  <option key={prodi} value={prodi}>
                    {prodi}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="flex-1 sm:flex-none bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Semua">Semua Status</option>
                <option value="Bekerja">Bekerja</option>
                <option value="Wirausaha">Wirausaha</option>
                <option value="Melanjutkan Studi">Melanjutkan Studi</option>
                <option value="Mencari Kerja">Mencari Kerja</option>
              </select>

              <select
                value={tahunFilter}
                onChange={(e) => {
                  setTahunFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="flex-1 sm:flex-none bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Semua">Semua Angkatan</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    Lulusan {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tabel Tracer Study */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[780px]">
                <thead className="bg-slate-50 text-slate-400 font-bold uppercase border-b border-slate-100">
                  <tr>
                    <th className="p-4 w-[27%]">ALUMNI &amp; PROGRAM STUDI</th>
                    <th className="p-4 w-[15%]">STATUS KARIR</th>
                    <th className="p-4 w-[26%]">INSTANSI / PERUSAHAAN</th>
                    <th className="p-4 w-[18%]">MASA TUNGGU &amp; LINIERITAS</th>
                    <th className="p-4 text-center w-[14%]">DETAIL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {paginatedData.length > 0 ? (
                    paginatedData.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-9 h-9 rounded-full bg-blue-100 text-[#1b439c] font-black flex items-center justify-center shrink-0">
                              {item.nama_lengkap.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">{item.nama_lengkap}</p>
                              <p className="text-[11px] text-slate-500">
                                {item.nim} •{' '}
                                <span className="font-semibold text-blue-600">
                                  Lulus {item.tahun_lulus}
                                </span>
                              </p>
                              <p className="text-[10px] text-slate-400">{item.program_studi}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">{getStatusBadge(item.status_alumni)}</td>
                        <td className="p-4">
                          <p className="font-bold text-slate-800">{item.nama_perusahaan}</p>
                          <p className="text-[11px] text-slate-500">
                            {item.jabatan !== '-' ? `${item.jabatan} • ` : ''}
                            {item.lokasi_kerja}
                          </p>
                        </td>
                        <td className="p-4">
                          <p className="font-bold text-slate-800">
                            {item.masa_tunggu_bulan} Bulan
                          </p>
                          <p className="text-[11px] text-slate-500">{item.kesesuaian_bidang}</p>
                        </td>
                        <td className="p-4 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedItem(item);
                              setIsDetailOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-bold text-[11px] transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detail</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-slate-400">
                        Tidak ada data alumni yang cocok dengan filter pencarian.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Pagination */}
            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-3">
              <p>
                Menampilkan{' '}
                <span className="font-bold text-slate-800">
                  {filteredData.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} -{' '}
                  {Math.min(currentPage * itemsPerPage, filteredData.length)}
                </span>{' '}
                dari <span className="font-bold text-slate-800">{filteredData.length}</span> data responden
              </p>

              <div className="flex items-center space-x-2">
                <span>Baris per halaman:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-slate-100 border-none rounded-lg px-2 py-1 font-bold text-slate-800 focus:outline-none cursor-pointer"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>

                <div className="flex items-center space-x-1 pl-4">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-semibold text-slate-700">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ==================== MODAL DETAIL RESPONDEN TRACER STUDY ==================== */}
      {isDetailOpen && selectedItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="text-base font-black text-slate-900">{selectedItem.nama_lengkap}</h3>
                <p className="text-xs text-slate-500">
                  NIM {selectedItem.nim} • {selectedItem.program_studi} ({selectedItem.tahun_lulus})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDetailOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs text-slate-700">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="font-semibold text-slate-500">Status Karir Alumni</span>
                {getStatusBadge(selectedItem.status_alumni)}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">INSTANSI / PERUSAHAAN</p>
                  <p className="font-bold text-slate-900 mt-0.5 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{selectedItem.nama_perusahaan}</span>
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">JABATAN / POSISI</p>
                  <p className="font-bold text-slate-900 mt-0.5">{selectedItem.jabatan}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">LOKASI KERJA</p>
                  <p className="font-semibold text-slate-700 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{selectedItem.lokasi_kerja}</span>
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">MASA TUNGGU KERJA</p>
                  <p className="font-semibold text-slate-700 mt-0.5">
                    {selectedItem.masa_tunggu_bulan} Bulan setelah lulus
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">KESESUAIAN BIDANG</p>
                  <p className="font-semibold text-slate-700 mt-0.5">{selectedItem.kesesuaian_bidang}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">RENTANG PENGHASILAN</p>
                  <p className="font-semibold text-slate-700 mt-0.5">{selectedItem.rentang_gaji}</p>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="font-bold text-slate-900">Kontak &amp; Metadata API</p>
                <div className="flex flex-col gap-1.5 text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" /> {selectedItem.no_hp}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" /> {selectedItem.email}
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1">
                    <Globe className="w-3.5 h-3.5" /> {selectedItem.sumber_data} • Diperbarui {selectedItem.tanggal_update}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
              <button
                type="button"
                onClick={() => setIsDetailOpen(false)}
                className="px-5 py-2 bg-[#1b439c] hover:bg-blue-800 text-white font-bold rounded-xl transition-colors cursor-pointer"
              >
                Tutups
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}