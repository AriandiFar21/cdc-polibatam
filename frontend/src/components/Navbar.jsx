import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const NAV_LINKS = [
    { label: 'Beranda', path: '/' },
    { label: 'Lowongan', path: '/lowongan' },
    { label: 'Pemetaan Magang', path: '/pemetaan' },
    { label: 'MyInternship', href: 'https://myinternship.id' },
    { label: 'Talent Hub', href: 'https://talenthub.polibatam.ac.id' },
];

const INFO_LINKS = [
    { label: 'Tentang Kami', path: '/tentang' },
    { label: 'Tips & Artikel Karier', path: '/tips' },
    { label: 'FAQ (Pusat Bantuan)', path: '/faq', dividerTop: true },
];

export default function Navbar() {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const dropdownRef = useRef(null);
    const location = useLocation();

    // Ubah background navbar saat halaman di-scroll
    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 50);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Tutup dropdown & menu mobile saat berpindah halaman
    useEffect(() => {
        setIsDropdownOpen(false);
        setIsMobileMenuOpen(false);
    }, [location.pathname]);

    // Tutup dropdown desktop saat klik di luar area dropdown
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const isHome = location.pathname === '/';
    const isSolid = isScrolled || !isHome || isMobileMenuOpen;
    const isInfoActive = INFO_LINKS.some((item) => item.path === location.pathname);

    return (
        <nav
            className={`fixed top-0 w-full z-50 transition-all duration-300 ${
                isSolid ? 'bg-white shadow-md py-3' : 'bg-transparent py-5'
            }`}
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
                                className={`font-extrabold text-base tracking-tight ${
                                    isSolid ? 'text-blue-950' : 'text-white'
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
                    className={`hidden lg:flex items-center justify-center gap-7 font-semibold text-sm transition-colors ${
                        isSolid ? 'text-gray-700' : 'text-white'
                    }`}
                >
                    {NAV_LINKS.map((item) =>
                        item.href ? (
                            <a
                                key={item.label}
                                href={item.href}
                                target="_blank"
                                rel="noreferrer"
                                className="hover:text-yellow-400 transition-colors"
                            >
                                {item.label}
                            </a>
                        ) : (
                            <Link
                                key={item.label}
                                to={item.path}
                                className={`hover:text-yellow-400 transition-colors ${
                                    location.pathname === item.path ? 'text-yellow-400' : ''
                                }`}
                            >
                                {item.label}
                            </Link>
                        )
                    )}

                    {/* Dropdown Menu Informasi */}
                    <div className="relative" ref={dropdownRef}>
                        <button
                            type="button"
                            onClick={() => setIsDropdownOpen((prev) => !prev)}
                            aria-expanded={isDropdownOpen}
                            className={`flex items-center gap-1.5 cursor-pointer hover:text-yellow-400 transition-colors focus:outline-none py-2 ${
                                isInfoActive ? 'text-yellow-400' : ''
                            }`}
                        >
                            <span>Informasi</span>
                            <span
                                className={`text-xs transition-transform duration-200 ${
                                    isDropdownOpen ? 'rotate-180' : ''
                                }`}
                            >
                                ▼
                            </span>
                        </button>

                        <AnimatePresence>
                            {isDropdownOpen && (
                                <motion.div
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 8 }}
                                    transition={{ duration: 0.15 }}
                                    className="absolute top-full left-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-3 text-gray-800 z-50"
                                >
                                    {INFO_LINKS.map((subItem) => (
                                        <div key={subItem.path}>
                                            {subItem.dividerTop && (
                                                <div className="my-1 border-t border-gray-100" />
                                            )}
                                            <Link
                                                to={subItem.path}
                                                className={`block px-5 py-2.5 text-sm hover:bg-blue-50 hover:text-blue-900 font-medium transition-colors ${
                                                    location.pathname === subItem.path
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

                {/* Kolom Kanan: Penyeimbang Desktop & Hamburger Toggle Mobile */}
                <div className="lg:flex-1 flex items-center justify-end">
                    <button
                        type="button"
                        onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                        className={`lg:hidden focus:outline-none p-1 ${
                            isSolid ? 'text-blue-900' : 'text-white'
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
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.25, ease: 'easeInOut' }}
                        className="lg:hidden absolute top-full left-0 w-full bg-white shadow-xl border-t border-gray-100 py-6 px-6 text-gray-800 flex flex-col gap-4 font-semibold text-base"
                    >
                        {NAV_LINKS.map((item) =>
                            item.href ? (
                                <a
                                    key={item.label}
                                    href={item.href}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="py-2 hover:text-blue-900 transition-colors border-b border-gray-100"
                                >
                                    {item.label}
                                </a>
                            ) : (
                                <Link
                                    key={item.label}
                                    to={item.path}
                                    className={`py-2 hover:text-blue-900 transition-colors border-b border-gray-100 ${
                                        location.pathname === item.path ? 'text-blue-900' : ''
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            )
                        )}

                        <div className="py-1">
                            <span className="text-xs text-gray-400 uppercase tracking-wider block mb-2">
                                Informasi
                            </span>
                            <div className="flex flex-col pl-3 gap-3 border-l-2 border-blue-900">
                                {INFO_LINKS.map((subItem) => (
                                    <Link
                                        key={subItem.path}
                                        to={subItem.path}
                                        className={`py-1 hover:text-blue-900 transition-colors ${
                                            location.pathname === subItem.path
                                                ? 'text-blue-900 font-bold'
                                                : ''
                                        }`}
                                    >
                                        {subItem.label}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </nav>
    );
}