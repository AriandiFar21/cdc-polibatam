import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { API_BASE_URL } from '../../config/api';
import {
  ArrowLeft, Calendar, Clock, MapPin, Building2,
  Tag, ExternalLink, Sparkles, Share2, Check
} from 'lucide-react';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1540317580384-e5d43616b9aa?q=80&w=2070&auto=format&fit=crop';

const getSafeExternalUrl = (url) => {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

const getStatusStyle = (status) => {
  if (status === 'Akan Datang') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  if (status === 'Berlangsung') return 'bg-yellow-100 text-yellow-800 border-yellow-200';
  return 'bg-gray-100 text-gray-600 border-gray-200';
};

export default function AgendaDetailPage() {
  const { id } = useParams();
  const [agenda, setAgenda] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  const [isError, setIsError] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchDetail = useCallback(async () => {
    setIsLoading(true);
    setIsNotFound(false);
    setIsError(false);

    try {
      const response = await fetch(`${API_BASE_URL}/agenda/${id}`);
      if (response.status === 404) {
        setIsNotFound(true);
        return;
      }
      if (!response.ok) {
        throw new Error('Gagal memuat detail agenda');
      }
      const data = await response.json();
      setAgenda(data);
    } catch (error) {
      console.error('Error fetchDetail agenda:', error);
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch (err) {
      console.error('Gagal menyalin tautan:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 pt-32 pb-24 font-sans">
        <div className="max-w-6xl mx-auto px-6 lg:px-12 animate-pulse space-y-6">
          <div className="h-5 bg-gray-200 rounded w-44"></div>
          <div className="h-80 bg-gray-200 rounded-3xl"></div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-4">
              <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-full"></div>
              <div className="h-4 bg-gray-200 rounded w-5/6"></div>
            </div>
            <div className="lg:col-span-4 h-64 bg-gray-200 rounded-3xl"></div>
          </div>
        </div>
      </div>
    );
  }

  if (isNotFound) {
    return (
      <div className="min-h-screen bg-gray-50 pt-32 pb-24 px-6 font-sans">
        <div className="max-w-xl mx-auto text-center bg-white p-12 rounded-3xl border border-gray-200 shadow-sm">
          <h2 className="text-2xl font-extrabold text-blue-950 mb-2">
            Agenda Tidak Ditemukan
          </h2>
          <p className="text-gray-500 text-sm mb-6">
            Agenda yang Anda cari mungkin telah dihapus atau tautannya sudah tidak berlaku.
          </p>
          <Link
            to="/agenda"
            className="inline-flex items-center gap-2 bg-blue-900 hover:bg-blue-800 text-white font-bold px-6 py-3 rounded-2xl text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Daftar Agenda</span>
          </Link>
        </div>
      </div>
    );
  }

  if (isError || !agenda) {
    return (
      <div className="min-h-screen bg-gray-50 pt-32 pb-24 px-6 font-sans">
        <div className="max-w-xl mx-auto text-center bg-white p-12 rounded-3xl border border-gray-200 shadow-sm">
          <h2 className="text-2xl font-extrabold text-gray-900 mb-2">
            Gagal Memuat Detail Agenda
          </h2>
          <p className="text-gray-500 text-sm mb-6">
            Pastikan server backend (port 5050) dan database MySQL sedang aktif.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={fetchDetail}
              className="bg-blue-900 hover:bg-blue-800 text-white font-bold px-6 py-3 rounded-2xl text-sm cursor-pointer"
            >
              Muat Ulang
            </button>
            <Link
              to="/agenda"
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold px-6 py-3 rounded-2xl text-sm"
            >
              Kembali
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const tags = String(agenda.tags || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const registrationUrl = getSafeExternalUrl(agenda.linkPendaftaran);
  const isFeatured = agenda.isFeatured === 1 || agenda.isFeatured === true;

  return (
    <div className="min-h-screen bg-gray-50 pt-32 pb-24 font-sans">
      <div className="max-w-6xl mx-auto px-6 lg:px-12">
        {/* Tombol Kembali */}
        <Link
          to="/agenda"
          className="inline-flex items-center gap-2 text-sm font-bold text-blue-900 hover:text-blue-700 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Semua Agenda</span>
        </Link>

        {/* Hero Banner Gambar */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative h-64 sm:h-80 lg:h-[400px] rounded-3xl overflow-hidden shadow-lg border border-gray-200 mb-10 bg-gray-200"
        >
          <img
            src={agenda.gambar || FALLBACK_IMAGE}
            alt={agenda.judul}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMAGE;
            }}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-blue-950/75 via-transparent to-transparent"></div>

          <div className="absolute top-5 left-5 flex flex-wrap gap-2">
            {isFeatured && (
              <span className="bg-yellow-400 text-blue-950 text-xs font-extrabold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-md">
                <Sparkles className="w-3.5 h-3.5" /> Agenda Utama
              </span>
            )}
            <span
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border shadow-md ${getStatusStyle(
                agenda.status
              )}`}
            >
              {agenda.status}
            </span>
          </div>
        </motion.div>

        {/* Grid Konten & Sidebar Info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Kolom Utama */}
          <motion.article
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-8 bg-white p-8 lg:p-10 rounded-3xl border border-gray-200 shadow-sm space-y-6"
          >
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600 mb-2">
                {agenda.kategori}
              </p>
              <h1 className="text-3xl lg:text-4xl font-extrabold text-blue-950 leading-tight">
                {agenda.judul}
              </h1>
            </div>

            {agenda.ringkasan && (
              <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-5 text-blue-950 text-sm lg:text-base font-medium leading-relaxed">
                {agenda.ringkasan}
              </div>
            )}

            <div className="pt-2 border-t border-gray-100">
              <h2 className="text-lg font-bold text-gray-900 mb-3">
                Deskripsi Kegiatan
              </h2>
              <div className="text-gray-600 text-sm lg:text-base leading-relaxed whitespace-pre-line">
                {agenda.deskripsi}
              </div>
            </div>

            {tags.length > 0 && (
              <div className="pt-6 border-t border-gray-100">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                  <Tag className="w-3.5 h-3.5" />
                  <span>Topik &amp; Kata Kunci</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="bg-gray-100 text-gray-700 px-3.5 py-1.5 rounded-full text-xs font-semibold"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </motion.article>

          {/* Sidebar Informasi */}
          <motion.aside
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-4 space-y-4 lg:sticky lg:top-28"
          >
            <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-5">
              <h3 className="text-base font-extrabold text-blue-950 border-b border-gray-100 pb-3">
                Informasi Pelaksanaan
              </h3>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-50 text-blue-900 rounded-xl shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 font-semibold">Tanggal</p>
                    <p className="font-bold text-gray-900">{agenda.tanggal}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-50 text-blue-900 rounded-xl shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 font-semibold">Waktu</p>
                    <p className="font-bold text-gray-900">
                      {agenda.waktu || '08.00 - 16.00 WIB'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-50 text-blue-900 rounded-xl shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 font-semibold">Lokasi</p>
                    <p className="font-bold text-gray-900">{agenda.lokasi}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-50 text-blue-900 rounded-xl shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 font-semibold">Penyelenggara</p>
                    <p className="font-bold text-gray-900">
                      {agenda.penyelenggara || 'CDC Politeknik Negeri Batam'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 space-y-2.5">
                {registrationUrl ? (
                  <a
                    href={registrationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-yellow-400 hover:bg-yellow-500 text-blue-950 font-extrabold py-3 px-4 rounded-2xl text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <span>Daftar / Informasi Resmi</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <div className="w-full bg-gray-100 text-gray-500 font-semibold py-3 px-4 rounded-2xl text-xs text-center">
                    Tidak memerlukan link pendaftaran eksternal
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full bg-blue-900 hover:bg-blue-800 text-white font-bold py-3 px-4 rounded-2xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-300" />
                      <span>Tautan Disalin!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4" />
                      <span>Bagikan Agenda Ini</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.aside>
        </div>
      </div>
    </div>
  );
}