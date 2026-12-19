import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const PRIMARY_LINKS = [
    { label: 'Beranda', path: '/' },
    { label: 'Lowongan', path: '/lowongan' },
    { label: 'Agenda Karier', path: '/agenda' },
];

const PROGRAM_LINKS = [
    { label: 'Pemetaan Magang', path: '/pemetaan' },
    { label: 'MyInternship', href: 'https://myinternship.id', dividerTop: true },
    { label: 'Talent Hub', href: 'https://talenthub.polibatam.ac.id' },
];

const INFO_LINKS = [
    { label: 'Tentang Kami', path: '/tentang' },
    { label: 'Tips & Artikel Karier', path: '/tips' },
    { label: 'Berita Terbaru', path: '/berita' },
    { label: 'FAQ (Pusat Bantuan)', path: '/faq', dividerTop: true },
];

export default function Navbar() {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isHidden, setIsHidden] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null); // 'program' | 'info' | null
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [mobileSection, setMobileSection] = useState(null); // 'program' | 'info' | null

    const navRef = useRef(null);
    const lastScrollY = useRef(0);
    const location = useLocation();

    // Atur background & auto-hide navbar saat halaman di-scroll
    useEffect(() => {
        const handleScroll = () => {
            const currentScrollY = window.scrollY;
            setIsScrolled(currentScrollY > 50);

            if (currentScrollY > lastScrollY.current && currentScrollY > 120) {
                setIsHidden(true);
                setOpenDropdown(null);
            } else {
                setIsHidden(false);
            }

            lastScrollY.current = currentScrollY;
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Tutup dropdown & menu mobile otomatis saat berpindah halaman
    useEffect(() => {
        setOpenDropdown(null);
        setIsMobileMenuOpen(false);
        setMobileSection(null);
        setIsHidden(false);
    }, [location.pathname]);

    // Tutup dropdown desktop saat klik di luar navbar
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (navRef.current && !navRef.current.contains(event.target)) {
                setOpenDropdown(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const isHome = location.pathname === '/';
    const isSolid = isScrolled || !isHome || isMobileMenuOpen;
    const shouldHide = isHidden && !isMobileMenuOpen && !openDropdown;

    const isPathActive = (path) =>
        path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

    const isProgramActive = PROGRAM_LINKS.some((item) => item.path && isPathActive(item.path));
    const isInfoActive = INFO_LINKS.some((item) => item.path && isPathActive(item.path));

    const getActiveTextClass = (active) => {
        if (!active) return '';
        return isSolid ? 'text-blue-900 font-bold' : 'text-yellow-400 font-bold';
    };

    return (
        <nav
            ref={navRef}
            className={`fixed top-0 w-full z-50 transition-all duration-300 ${shouldHide ? '-translate-y-full' : 'translate-y-0'
                } ${isSolid ? 'bg-white/95 backdrop-blur-md shadow-md py-3' : 'bg-transparent py-5'}`}
        >
            <div className="max-w-7xl mx-auto px-6 lg:px-12 flex justify-between items-center">
                {/* Kolom Kiri: Logo & Brand */}
                <div className="lg:flex-1 flex items-center justify-start">
                    <Link
                        to="/"
                        className="flex items-center gap-3 transition-opacity hover:opacity-90 focus:outline-none"
                    >
                        <img
                            src="/logo-polibatam.png"
                            alt="Logo CDC Polibatam"
                            className="h-12 w-auto object-contain"
                        />
                        <div className="flex flex-col leading-tight">
                            <span
                                className={`font-extrabold text-base tracking-tight ${isSolid ? 'text-blue-950' : 'text-white'
                                    }`}
                            >
                                CDC
                            </span>
                            <span className="font-bold text-xs tracking-widest text-yellow-400 mt-0.5">
                                POLIBATAM
                            </span>
                        </div>
                    </Link>
                </div>

                {/* Kolom Tengah: Desktop Navigation */}
                <div
                    className={`hidden lg:flex items-center justify-center gap-8 font-semibold text-sm transition-colors ${isSolid ? 'text-gray-700' : 'text-white'
                        }`}
                >
                    {PRIMARY_LINKS.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`hover:text-yellow-400 transition-colors ${getActiveTextClass(
                                isPathActive(item.path)
                            )}`}
                        >
                            {item.label}
                        </Link>
                    ))}

                    {/* Dropdown 1: Program & Layanan (Pemetaan Magang & Portal Kampus) */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() =>
                                setOpenDropdown((prev) => (prev === 'program' ? null : 'program'))
                            }
                            aria-expanded={openDropdown === 'program'}
                            className={`flex items-center gap-1.5 cursor-pointer hover:text-yellow-400 transition-colors focus:outline-none py-2 ${getActiveTextClass(
                                isProgramActive
                            )}`}
                        >
                            <span>Program &amp; Layanan</span>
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
                                    transition={{ duration: 0.15 }}
                                    className="absolute top-full left-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-gray-100 py-2.5 text-gray-800 z-50"
                                >
                                    {PROGRAM_LINKS.map((subItem) => (
                                        <div key={subItem.label}>
                                            {subItem.dividerTop && (
                                                <>
                                                    <div className="my-1.5 border-t border-gray-100" />
                                                    <span className="block px-5 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                                        Portal Eksternal
                                                    </span>
                                                </>
                                            )}
                                            {subItem.href ? (
                                                <a
                                                    href={subItem.href}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="flex items-center justify-between px-5 py-2.5 text-sm hover:bg-blue-50 hover:text-blue-900 font-medium transition-colors"
                                                >
                                                    <span>{subItem.label}</span>
                                                    <span className="text-xs text-gray-400">↗</span>
                                                </a>
                                            ) : (
                                                <Link
                                                    to={subItem.path}
                                                    className={`block px-5 py-2.5 text-sm hover:bg-blue-50 hover:text-blue-900 font-medium transition-colors ${isPathActive(subItem.path)
                                                        ? 'bg-blue-50 text-blue-900 font-semibold'
                                                        : ''
                                                        }`}
                                                >
                                                    {subItem.label}
                                                </Link>
                                            )}
                                        </div>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Dropdown 2: Informasi */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() =>
                                setOpenDropdown((prev) => (prev === 'info' ? null : 'info'))
                            }
                            aria-expanded={openDropdown === 'info'}
                            className={`flex items-center gap-1.5 cursor-pointer hover:text-yellow-400 transition-colors focus:outline-none py-2 ${getActiveTextClass(
                                isInfoActive
                            )}`}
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
                                    transition={{ duration: 0.15 }}
                                    className="absolute top-full right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-2.5 text-gray-800 z-50"
                                >
                                    {INFO_LINKS.map((subItem) => (
                                        <div key={subItem.path}>
                                            {subItem.dividerTop && (
                                                <div className="my-1.5 border-t border-gray-100" />
                                            )}
                                            <Link
                                                to={subItem.path}
                                                className={`block px-5 py-2.5 text-sm hover:bg-blue-50 hover:text-blue-900 font-medium transition-colors ${isPathActive(subItem.path)
                                                    ? 'bg-blue-50 text-blue-900 font-semibold'
                                                    : ''
                                                    }`}
                                            >
                                                {subItem.label}
                                            </Link>
                                        </div>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {/* Kolom Kanan: Penyeimbang Desktop (Portal Admin disembunyikan) & Hamburger Mobile */}
                <div className="lg:flex-1 flex items-center justify-end">
                    <button
                        type="button"
                        onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                        className={`lg:hidden focus:outline-none p-1 ${isSolid ? 'text-blue-900' : 'text-white'
                            }`}
                        aria-label="Toggle Menu"
                        aria-expanded={isMobileMenuOpen}
                    >
                        <svg
                            className="w-7 h-7"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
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
                        {PRIMARY_LINKS.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`py-2.5 hover:text-blue-900 transition-colors border-b border-gray-100 ${isPathActive(item.path) ? 'text-blue-900 font-bold' : ''
                                    }`}
                            >
                                {item.label}
                            </Link>
                        ))}

                        {/* Mobile Accordion 1: Program & Layanan */}
                        <div className="border-b border-gray-100 py-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setMobileSection((prev) =>
                                        prev === 'program' ? null : 'program'
                                    )
                                }
                                className="w-full flex justify-between items-center py-1 text-left hover:text-blue-900"
                            >
                                <span>Program &amp; Layanan</span>
                                <span
                                    className={`text-xs transition-transform ${mobileSection === 'program' ? 'rotate-180' : ''
                                        }`}
                                >
                                    ▼
                                </span>
                            </button>
                            {mobileSection === 'program' && (
                                <div className="flex flex-col pl-3 mt-2 gap-2.5 border-l-2 border-blue-900 text-gray-600 font-medium">
                                    {PROGRAM_LINKS.map((subItem) =>
                                        subItem.href ? (
                                            <a
                                                key={subItem.label}
                                                href={subItem.href}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="py-1 hover:text-blue-900 flex items-center justify-between"
                                            >
                                                <span>{subItem.label}</span>
                                                <span className="text-xs">↗</span>
                                            </a>
                                        ) : (
                                            <Link
                                                key={subItem.path}
                                                to={subItem.path}
                                                className={`py-1 hover:text-blue-900 ${isPathActive(subItem.path)
                                                    ? 'text-blue-900 font-bold'
                                                    : ''
                                                    }`}
                                            >
                                                {subItem.label}
                                            </Link>
                                        )
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Mobile Accordion 2: Informasi */}
                        <div className="py-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setMobileSection((prev) => (prev === 'info' ? null : 'info'))
                                }
                                className="w-full flex justify-between items-center py-1 text-left hover:text-blue-900"
                            >
                                <span>Informasi</span>
                                <span
                                    className={`text-xs transition-transform ${mobileSection === 'info' ? 'rotate-180' : ''
                                        }`}
                                >
                                    ▼
                                </span>
                            </button>
                            {mobileSection === 'info' && (
                                <div className="flex flex-col pl-3 mt-2 gap-2.5 border-l-2 border-blue-900 text-gray-600 font-medium">
                                    {INFO_LINKS.map((subItem) => (
                                        <Link
                                            key={subItem.path}
                                            to={subItem.path}
                                            className={`py-1 hover:text-blue-900 ${isPathActive(subItem.path)
                                                ? 'text-blue-900 font-bold'
                                                : ''
                                                }`}
                                        >
                                            {subItem.label}
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </nav>
    );
}