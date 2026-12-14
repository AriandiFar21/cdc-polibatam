import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

export default function Navbar() {
    const [isScrolled, setIsScrolled] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null); // 'program' | 'info' | null
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [mobileAccordion, setMobileAccordion] = useState(null);
    const location = useLocation();
    const navRef = useRef(null);

    // Ubah background navbar saat di-scroll
    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 50);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Tutup semua menu otomatis saat berpindah halaman
    useEffect(() => {
        setOpenDropdown(null);
        setIsMobileMenuOpen(false);
        setMobileAccordion(null);
    }, [location.pathname]);

    // Tutup dropdown desktop saat klik di luar navbar
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (navRef.current && !navRef.current.contains(e.target)) {
                setOpenDropdown(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const isHome = location.pathname === '/';
    const isSolid = isScrolled || !isHome || isMobileMenuOpen;

    const isActive = (path) =>
        path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

    const navLinkClass = (path) =>
        `relative py-1 transition-colors hover:text-yellow-400 ${isActive(path)
            ? isSolid
                ? 'text-blue-900 font-extrabold'
                : 'text-yellow-400 font-extrabold'
            : ''
        }`;

    return (
        <nav
            ref={navRef}
            className={`fixed top-0 w-full z-50 transition-all duration-300 ${isSolid ? 'bg-white/95 backdrop-blur-md shadow-md py-3' : 'bg-transparent py-5'
                }`}
        >
            <div className="max-w-7xl mx-auto px-6 lg:px-12 flex justify-between items-center">
                {/* Logo & Brand */}
                <Link
                    to="/"
                    className="flex items-center gap-3 transition-opacity hover:opacity-90 focus:outline-none"
                >
                    <img
                        src="/logo-polibatam.png"
                        alt="Logo CDC Polibatam"
                        className="h-11 w-auto object-contain"
                    />
                    <div className="flex flex-col leading-tight">
                        <span
                            className={`font-extrabold text-base tracking-tight ${isSolid ? 'text-blue-950' : 'text-white'
                                }`}
                        >
                            CDC
                        </span>
                        <span className="font-bold text-[11px] tracking-widest text-yellow-400 mt-0.5">
                            POLIBATAM
                        </span>
                    </div>
                </Link>

                {/* Desktop Navigation Links */}
                <div
                    className={`hidden lg:flex items-center gap-8 font-semibold text-sm transition-colors ${isSolid ? 'text-gray-700' : 'text-white'
                        }`}
                >
                    <Link to="/" className={navLinkClass('/')}>
                        Beranda
                    </Link>
                    <Link to="/lowongan" className={navLinkClass('/lowongan')}>
                        Lowongan
                    </Link>
                    <Link to="/agenda" className={navLinkClass('/agenda')}>
                        Agenda Karier
                    </Link>

                    {/* Dropdown 1: Ekosistem Karier */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setOpenDropdown(openDropdown === 'program' ? null : 'program')}
                            className={`flex items-center gap-1.5 cursor-pointer hover:text-yellow-400 transition-colors focus:outline-none py-2 ${isActive('/pemetaan')
                                ? isSolid
                                    ? 'text-blue-900 font-extrabold'
                                    : 'text-yellow-400 font-extrabold'
                                : ''
                                }`}
                        >
                            <span>Ekosistem Karier</span>
                            <span
                                className={`text-[10px] transition-transform duration-200 ${openDropdown === 'program' ? 'rotate-180' : ''
                                    }`}
                            >
                                ▼
                            </span>
                        </button>

                        <AnimatePresence>
                            {openDropdown === 'program' && (
                                <motion.div
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 8 }}
                                    transition={{ duration: 0.18 }}
                                    className="absolute top-full left-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-gray-100 py-2.5 text-gray-800 z-50"
                                >
                                    <Link
                                        to="/pemetaan"
                                        className="block px-5 py-2.5 text-sm hover:bg-blue-50 hover:text-blue-900 font-semibold transition-colors"
                                    >
                                        Informasi Magang
                                    </Link>
                                    <div className="my-1.5 border-t border-gray-100" />
                                    <span className="block px-5 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                        Tautan Kampus
                                    </span>
                                    <a
                                        href="https://myinternship.polibatam.ac.id"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center justify-between px-5 py-2.5 text-sm hover:bg-blue-50 hover:text-blue-900 font-medium transition-colors"
                                    >
                                        <span>MyInternship</span>
                                        <span className="text-xs text-gray-400">↗</span>
                                    </a>
                                    <a
                                        href="https://talenthub.polibatam.ac.id"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center justify-between px-5 py-2.5 text-sm hover:bg-blue-50 hover:text-blue-900 font-medium transition-colors"
                                    >
                                        <span>Talent Hub</span>
                                        <span className="text-xs text-gray-400">↗</span>
                                    </a>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Dropdown 2: Informasi */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setOpenDropdown(openDropdown === 'info' ? null : 'info')}
                            className={`flex items-center gap-1.5 cursor-pointer hover:text-yellow-400 transition-colors focus:outline-none py-2 ${['/tentang', '/tips', '/faq'].some((p) => isActive(p))
                                ? isSolid
                                    ? 'text-blue-900 font-extrabold'
                                    : 'text-yellow-400 font-extrabold'
                                : ''
                                }`}
                        >
                            <span>Informasi</span>
                            <span
                                className={`text-[10px] transition-transform duration-200 ${openDropdown === 'info' ? 'rotate-180' : ''
                                    }`}
                            >
                                ▼
                            </span>
                        </button>

                        <AnimatePresence>
                            {openDropdown === 'info' && (
                                <motion.div
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 8 }}
                                    transition={{ duration: 0.18 }}
                                    className="absolute top-full right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-2.5 text-gray-800 z-50"
                                >
                                    <Link
                                        to="/tentang"
                                        className="block px-5 py-2.5 text-sm hover:bg-blue-50 hover:text-blue-900 font-medium transition-colors"
                                    >
                                        Tentang Kami
                                    </Link>
                                    <Link
                                        to="/tips"
                                        className="block px-5 py-2.5 text-sm hover:bg-blue-50 hover:text-blue-900 font-medium transition-colors"
                                    >
                                        Tips &amp; Artikel Karier
                                    </Link>
                                    <div className="my-1.5 border-t border-gray-100" />
                                    <Link
                                        to="/faq"
                                        className="block px-5 py-2.5 text-sm hover:bg-blue-50 hover:text-blue-900 font-medium transition-colors"
                                    >
                                        FAQ (Pusat Bantuan)
                                    </Link>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {/* Portal Admin Button (Desktop) */}
                <div className="hidden lg:flex items-center">
                    <Link
                        to="/admin"
                        className={`font-bold text-sm px-5 py-2.5 rounded-full transition-all flex items-center gap-2 ${!isSolid
                            ? 'bg-white text-blue-900 shadow-lg hover:bg-gray-100'
                            : 'bg-blue-900 text-white hover:bg-blue-800 shadow-sm'
                            }`}
                    >
                        <span>Portal Admin</span>
                        <span className="text-base leading-none">↗</span>
                    </Link>
                </div>

                {/* Hamburger Menu Toggle (Mobile) */}
                <div className="lg:hidden flex items-center">
                    <button
                        type="button"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        className={`focus:outline-none p-1.5 rounded-lg ${isSolid ? 'text-blue-900' : 'text-white'
                            }`}
                        aria-label="Toggle Menu"
                    >
                        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {isMobileMenuOpen ? (
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2.5"
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            ) : (
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2.5"
                                    d="M4 6h16M4 12h16m-7 6h7"
                                />
                            )}
                        </svg>
                    </button>
                </div>
            </div>

            {/* Mobile Dropdown Menu */}
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ duration: 0.25, ease: 'easeInOut' }}
                        className="lg:hidden absolute top-full left-0 w-full bg-white shadow-xl border-t border-gray-100 py-5 px-6 text-gray-800 flex flex-col gap-2 font-semibold text-sm max-h-[85vh] overflow-y-auto"
                    >
                        <Link to="/" className="py-2.5 hover:text-blue-900 border-b border-gray-100">
                            Beranda
                        </Link>
                        <Link to="/lowongan" className="py-2.5 hover:text-blue-900 border-b border-gray-100">
                            Lowongan
                        </Link>
                        <Link to="/agenda" className="py-2.5 hover:text-blue-900 border-b border-gray-100">
                            Agenda Karier
                        </Link>

                        {/* Mobile Accordion 1: Ekosistem Karier */}
                        <div className="border-b border-gray-100 py-2">
                            <button
                                type="button"
                                onClick={() => setMobileAccordion(mobileAccordion === 'program' ? null : 'program')}
                                className="w-full flex justify-between items-center py-1 text-left hover:text-blue-900"
                            >
                                <span>Ekosistem Karier</span>
                                <span
                                    className={`text-xs transition-transform ${mobileAccordion === 'program' ? 'rotate-180' : ''
                                        }`}
                                >
                                    ▼
                                </span>
                            </button>
                            {mobileAccordion === 'program' && (
                                <div className="flex flex-col pl-3 mt-2 gap-2.5 border-l-2 border-blue-900 text-gray-600 font-medium">
                                    <Link to="/pemetaan" className="py-1 hover:text-blue-900">
                                        Informasi Magang
                                    </Link>
                                    <a
                                        href="https://myinternship.polibatam.ac.id"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="py-1 hover:text-blue-900 flex items-center justify-between"
                                    >
                                        <span>MyInternship</span>
                                        <span className="text-xs">↗</span>
                                    </a>
                                    <a
                                        href="https://talenthub.polibatam.ac.id"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="py-1 hover:text-blue-900 flex items-center justify-between"
                                    >
                                        <span>Talent Hub</span>
                                        <span className="text-xs">↗</span>
                                    </a>
                                </div>
                            )}
                        </div>

                        {/* Mobile Accordion 2: Informasi */}
                        <div className="py-2">
                            <button
                                type="button"
                                onClick={() => setMobileAccordion(mobileAccordion === 'info' ? null : 'info')}
                                className="w-full flex justify-between items-center py-1 text-left hover:text-blue-900"
                            >
                                <span>Informasi</span>
                                <span
                                    className={`text-xs transition-transform ${mobileAccordion === 'info' ? 'rotate-180' : ''
                                        }`}
                                >
                                    ▼
                                </span>
                            </button>
                            {mobileAccordion === 'info' && (
                                <div className="flex flex-col pl-3 mt-2 gap-2.5 border-l-2 border-blue-900 text-gray-600 font-medium">
                                    <Link to="/tentang" className="py-1 hover:text-blue-900">
                                        Tentang Kami
                                    </Link>
                                    <Link to="/tips" className="py-1 hover:text-blue-900">
                                        Tips &amp; Artikel Karier
                                    </Link>
                                    <Link to="/faq" className="py-1 hover:text-blue-900">
                                        FAQ (Pusat Bantuan)
                                    </Link>
                                </div>
                            )}
                        </div>

                        <div className="pt-3 border-t border-gray-100">
                            <Link
                                to="/admin"
                                className="w-full bg-blue-900 text-white font-bold py-3 rounded-full flex items-center justify-center gap-2 shadow-md hover:bg-blue-800 transition-colors"
                            >
                                <span>Portal Admin</span>
                                <span>↗</span>
                            </Link>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </nav>
    );
}