"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    LayoutDashboard,
    Video,
    ShieldAlert,
    Sliders,
    LogOut,
    Menu,
    X,
    Bell,
    Info,
    Moon,
    Sun,
    ChevronLeft,
    ChevronRight,
    Shield,
} from "lucide-react";
import { useState, useEffect, useRef, useSyncExternalStore, useCallback } from "react";
import { useTheme } from "next-themes";

const emptySubscribe = () => () => {};

interface ViolationNotif {
    id: string;
    title: string;
    location: string;
    studentName?: string;
    time: string;
    unread: boolean;
    severity: "high" | "info" | "success";
}

interface AlertBannerData {
    id: string;
    location: string;
    studentName?: string;
    time: string;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const { theme, setTheme } = useTheme();
    const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showInfoModal, setShowInfoModal] = useState(false);

    const notifRef = useRef<HTMLDivElement>(null);
    const [currentUser, setCurrentUser] = useState<{ username: string; role: string; name?: string } | null>(null);
    const [notifications, setNotifications] = useState<ViolationNotif[]>([]);
    const [activeAlert, setActiveAlert] = useState<AlertBannerData | null>(null);
    const knownIdsRef = useRef<Set<string>>(new Set());
    const isInitialLoadRef = useRef(true);

    const playAlertSound = useCallback(() => {
        try {
            const AudioCtx =
                window.AudioContext ||
                (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            if (ctx.state === "suspended") {
                ctx.resume();
            }
            const now = ctx.currentTime;

            const osc1 = ctx.createOscillator();
            const gain1 = ctx.createGain();
            osc1.type = "sine";
            osc1.frequency.setValueAtTime(880, now);
            gain1.gain.setValueAtTime(0.25, now);
            gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.16);
            osc1.connect(gain1);
            gain1.connect(ctx.destination);
            osc1.start(now);
            osc1.stop(now + 0.16);

            const osc2 = ctx.createOscillator();
            const gain2 = ctx.createGain();
            osc2.type = "sine";
            osc2.frequency.setValueAtTime(1174, now + 0.12);
            gain2.gain.setValueAtTime(0.3, now + 0.12);
            gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.38);
            osc2.connect(gain2);
            gain2.connect(ctx.destination);
            osc2.start(now + 0.12);
            osc2.stop(now + 0.38);
        } catch {
            // Browser autoplay restrictions
        }
    }, []);

    const fetchRealtimeViolations = useCallback(async () => {
        try {
            const res = await fetch("/api/violations?limit=15");
            if (!res.ok) return;
            const data = await res.json();
            if (data?.success && Array.isArray(data.violations)) {
                const viols = data.violations;

                let hasNew = false;
                let newestItem: AlertBannerData | null = null;

                for (const v of viols) {
                    if (!knownIdsRef.current.has(v.id)) {
                        knownIdsRef.current.add(v.id);
                        if (!isInitialLoadRef.current) {
                            hasNew = true;
                            const dt = new Date(v.created_at);
                            const timeStr =
                                dt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB";
                            newestItem = {
                                id: v.id,
                                location: v.location,
                                studentName: v.student_name,
                                time: timeStr,
                            };
                        }
                    }
                }

                if (isInitialLoadRef.current) {
                    isInitialLoadRef.current = false;
                } else if (hasNew && newestItem) {
                    playAlertSound();
                    setActiveAlert(newestItem);
                    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
                        new Notification("Pelanggaran Merokok Terdeteksi", {
                            body: `${newestItem.studentName || "Mahasiswa"} di ${newestItem.location}`,
                            icon: "/favicon.ico",
                        });
                    }
                }

                const mappedNotifs: ViolationNotif[] = viols
                    .slice(0, 8)
                    .map((v: { id: string; location: string; student_name: string; created_at: string; status: string }) => {
                        const dt = new Date(v.created_at);
                        const timeStr =
                            dt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB";
                        const isPending = v.status === "pending";
                        return {
                            id: v.id,
                            title: isPending ? "Indikasi Merokok (Perlu Tinjauan)" : "Pelanggaran Terverifikasi",
                            location: `${v.student_name || "Mahasiswa"} - ${v.location}`,
                            studentName: v.student_name,
                            time: timeStr,
                            unread: isPending,
                            severity: isPending ? "high" : "info",
                        };
                    });
                setNotifications(mappedNotifs);
            }
        } catch {
            // ignore network error
        }
    }, [playAlertSound]);

    useEffect(() => {
        const timer = setTimeout(fetchRealtimeViolations, 0);
        const interval = setInterval(fetchRealtimeViolations, 4000);
        return () => {
            clearTimeout(timer);
            clearInterval(interval);
        };
    }, [fetchRealtimeViolations]);

    useEffect(() => {
        if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
            Notification.requestPermission().catch(() => {});
        }
    }, []);

    useEffect(() => {
        if (!activeAlert) return;
        const timer = setTimeout(() => {
            setActiveAlert(null);
        }, 8000);
        return () => clearTimeout(timer);
    }, [activeAlert]);

    useEffect(() => {
        fetch("/api/auth/me")
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (data?.authenticated && data?.user) {
                    setCurrentUser(data.user);
                }
            })
            .catch(() => {});

        const handleClickOutside = (event: MouseEvent) => {
            if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
                setShowNotifications(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setShowNotifications(false);
                setShowInfoModal(false);
                setSidebarOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    const allNavItems = [
        { name: "Dasbor", shortName: "Dasbor", href: "/", icon: LayoutDashboard },
        { name: "Pemantauan CCTV", shortName: "CCTV", href: "/cctv", icon: Video },
        { name: "Catatan Pelanggaran", shortName: "Pelanggaran", href: "/violation", icon: ShieldAlert },
        { name: "Pengaturan", shortName: "Pengaturan", href: "/settings", icon: Sliders, superadminOnly: true },
    ];

    const navItems = allNavItems.filter(
        (item) => !item.superadminOnly || currentUser?.role === "superadmin"
    );

    const handleLogout = async () => {
        try {
            await fetch("/api/auth/logout", { method: "POST" });
        } catch {
            // ignore
        }
        router.replace("/login");
    };

    const getPageTitle = () => {
        if (pathname === "/") return "Dasbor";
        const item = allNavItems.find((n) => pathname.startsWith(n.href) && n.href !== "/");
        return item ? item.name : "Halaman";
    };

    const unreadCount = notifications.filter((n) => n.unread).length;

    const markAllNotificationsAsRead = () => {
        setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    };

    return (
        <div className="min-h-dvh bg-slate-50 dark:bg-neutral-950 flex font-sans text-slate-900 dark:text-slate-100 transition-colors duration-200">
            {/* Overlay Sidebar Mobile */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/60 z-40 lg:hidden transition-opacity"
                    onClick={() => setSidebarOpen(false)}
                    aria-hidden="true"
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed lg:sticky top-0 left-0 z-50 lg:z-30 h-dvh ${
                    isMinimized ? "w-[74px]" : "w-[250px]"
                } bg-white dark:bg-neutral-900 border-r border-slate-200 dark:border-neutral-800 transform transition-all duration-200 ease-out ${
                    sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
                } flex flex-col select-none`}
            >
                {/* Header Logo */}
                <div className="h-14 sm:h-16 flex items-center justify-between px-4 border-b border-slate-200 dark:border-neutral-800 relative">
                    <div className="flex items-center space-x-2.5 overflow-hidden">
                        <div className="w-8 h-8 rounded-lg bg-blue-700 flex items-center justify-center text-white shrink-0">
                            <Shield className="w-4 h-4" />
                        </div>
                        {!isMinimized && (
                            <div className="flex flex-col min-w-0">
                                <span className="font-extrabold tracking-tight text-slate-900 dark:text-white text-base leading-none">
                                    E.S.I.S
                                </span>
                                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate mt-0.5">
                                    Pusat Lab Terpadu
                                </span>
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        aria-label="Tutup menu navigasi"
                        className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg"
                        onClick={() => setSidebarOpen(false)}
                    >
                        <X className="w-5 h-5" />
                    </button>

                    <button
                        type="button"
                        aria-label={isMinimized ? "Perluas menu sidebar" : "Perkecil menu sidebar"}
                        className="hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-white dark:bg-neutral-800 rounded-full border border-slate-300 dark:border-neutral-700 items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-neutral-700 transition-colors z-10"
                        onClick={() => setIsMinimized(!isMinimized)}
                    >
                        {isMinimized ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
                    </button>
                </div>

                {/* Navigasi Menu */}
                <nav aria-label="Menu utama" className="flex-1 pt-3 pb-3 px-2.5 overflow-y-auto overflow-x-hidden">
                    <ul className="space-y-1">
                        {navItems.map((item) => {
                            const isActive =
                                pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                            return (
                                <li key={item.name}>
                                    <Link
                                        href={item.href}
                                        onClick={() => setSidebarOpen(false)}
                                        className={`flex items-center rounded-lg min-h-[44px] py-2.5 transition-colors text-sm ${
                                            isMinimized ? "justify-center px-0" : "px-3 space-x-3"
                                        } ${
                                            isActive
                                                ? "bg-blue-700 text-white font-semibold"
                                                : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-neutral-800"
                                        }`}
                                        title={isMinimized ? item.name : undefined}
                                    >
                                        <item.icon
                                            className={`w-4 h-4 shrink-0 ${
                                                isActive ? "text-white" : "text-slate-600 dark:text-slate-300"
                                            }`}
                                        />
                                        {!isMinimized && <span className="whitespace-nowrap">{item.name}</span>}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                {/* Profil Pengguna & Keluar */}
                <div className="p-3 border-t border-slate-200 dark:border-neutral-800 bg-slate-50/80 dark:bg-neutral-900">
                    {!isMinimized && currentUser && (
                        <div className="mb-2 px-1">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                {currentUser.name || currentUser.username}
                            </p>
                            <span className="inline-block mt-0.5 text-[11px] font-mono font-medium uppercase px-1.5 py-0.5 rounded bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-slate-200">
                                {currentUser.role}
                            </span>
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={handleLogout}
                        className={`flex items-center min-h-[44px] text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors w-full ${
                            isMinimized ? "justify-center py-2" : "space-x-2.5 px-3 py-2 text-sm font-medium"
                        }`}
                        title="Keluar Sistem"
                    >
                        <LogOut className="w-4 h-4 shrink-0" />
                        {!isMinimized && <span>Keluar Sistem</span>}
                    </button>
                </div>
            </aside>

            {/* Area Utama */}
            <main className="flex-1 flex flex-col min-w-0 h-dvh overflow-hidden relative">
                {/* Top Bar */}
                <header className="relative z-20 flex items-center justify-between h-14 sm:h-16 px-3 sm:px-5 lg:px-6 bg-white dark:bg-neutral-900 border-b border-slate-200 dark:border-neutral-800 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                        <button
                            type="button"
                            aria-label="Buka menu navigasi"
                            onClick={() => setSidebarOpen(true)}
                            className="min-w-[44px] min-h-[44px] -ml-1.5 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg lg:hidden shrink-0"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <div className="flex flex-col min-w-0">
                            <div className="hidden sm:flex items-center space-x-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                                <span>Pusat Lab Terpadu</span>
                                <span>/</span>
                                <span className="text-blue-700 dark:text-blue-400">{getPageTitle()}</span>
                            </div>
                            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight truncate">
                                {getPageTitle()}
                            </h1>
                        </div>
                    </div>

                    {/* Toolbar Kanan */}
                    <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                        {/* Notifikasi */}
                        <div className="relative" ref={notifRef}>
                            <button
                                type="button"
                                aria-label="Notifikasi pelanggaran"
                                aria-expanded={showNotifications}
                                onClick={() => setShowNotifications(!showNotifications)}
                                className="relative min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
                            >
                                <Bell className="w-4 h-4" />
                                {unreadCount > 0 && (
                                    <span
                                        aria-label={`${unreadCount} notifikasi belum dibaca`}
                                        className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-rose-600"
                                    />
                                )}
                            </button>

                            {showNotifications && (
                                <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-full sm:mt-2 sm:w-80 bg-white dark:bg-neutral-900 rounded-xl shadow-lg border border-slate-200 dark:border-neutral-800 py-2 z-50">
                                    <div className="px-3.5 py-2 border-b border-slate-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                                        <div className="flex items-center space-x-2">
                                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                                                Notifikasi Deteksi
                                            </span>
                                            {unreadCount > 0 && (
                                                <span className="text-[11px] font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200 px-1.5 py-0.5 rounded">
                                                    {unreadCount} baru
                                                </span>
                                            )}
                                        </div>
                                        {unreadCount > 0 && (
                                            <button
                                                type="button"
                                                onClick={markAllNotificationsAsRead}
                                                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline py-1"
                                            >
                                                Tandai dibaca
                                            </button>
                                        )}
                                    </div>
                                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-neutral-800">
                                        {notifications.length === 0 ? (
                                            <div className="p-4 text-center text-xs text-slate-600 dark:text-slate-300">
                                                Belum ada notifikasi deteksi.
                                            </div>
                                        ) : (
                                            notifications.map((n) => (
                                                <div
                                                    key={n.id}
                                                    className={`p-3 text-xs ${
                                                        n.unread ? "bg-blue-50/50 dark:bg-blue-950/20" : ""
                                                    }`}
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <span
                                                            className={`font-semibold ${
                                                                n.severity === "high"
                                                                    ? "text-rose-700 dark:text-rose-400"
                                                                    : "text-slate-900 dark:text-slate-100"
                                                            }`}
                                                        >
                                                            {n.title}
                                                        </span>
                                                        <span className="text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                                            {n.time}
                                                        </span>
                                                    </div>
                                                    <p className="text-slate-600 dark:text-slate-300 text-xs mt-0.5">
                                                        {n.location}
                                                    </p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                    <div className="px-3 pt-2 pb-1 border-t border-slate-100 dark:border-neutral-800 text-center">
                                        <Link
                                            href="/violation"
                                            onClick={() => setShowNotifications(false)}
                                            className="inline-flex items-center justify-center min-h-[36px] text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                                        >
                                            Lihat Semua Catatan Pelanggaran
                                        </Link>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Info Sistem */}
                        <button
                            type="button"
                            aria-label="Informasi sistem E.S.I.S"
                            onClick={() => setShowInfoModal(true)}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
                        >
                            <Info className="w-4 h-4" />
                        </button>

                        {/* Toggle Tema */}
                        <button
                            type="button"
                            aria-label={mounted && theme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
                            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
                        >
                            {mounted && theme === "dark" ? (
                                <Sun className="w-4 h-4 text-amber-400" />
                            ) : (
                                <Moon className="w-4 h-4" />
                            )}
                        </button>

                        {/* Inisial Akun (Desktop) */}
                        <div className="hidden sm:flex items-center pl-2 ml-1 border-l border-slate-200 dark:border-neutral-800">
                            <div
                                className="w-8 h-8 rounded-lg bg-slate-800 dark:bg-neutral-700 text-white flex items-center justify-center font-bold text-xs"
                                title={
                                    currentUser
                                        ? `${currentUser.name || currentUser.username} (${currentUser.role})`
                                        : "Petugas"
                                }
                            >
                                {currentUser?.username?.slice(0, 2).toUpperCase() || "OP"}
                            </div>
                        </div>
                    </div>
                </header>

                {/* Modal Informasi Sistem */}
                {showInfoModal && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="info-modal-title"
                        className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
                        onClick={() => setShowInfoModal(false)}
                    >
                        <div
                            className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-6 shadow-xl relative my-auto"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                type="button"
                                aria-label="Tutup modal informasi"
                                onClick={() => setShowInfoModal(false)}
                                className="absolute top-2.5 right-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg"
                            >
                                <X className="w-5 h-5" />
                            </button>
                            <div className="flex items-center space-x-3 mb-4 pr-10">
                                <div className="w-10 h-10 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
                                    <Shield className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 id="info-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                                        E.S.I.S
                                    </h3>
                                    <p className="text-xs text-slate-600 dark:text-slate-300">
                                        Electronic Smoking Identification System
                                    </p>
                                </div>
                            </div>
                            <div className="space-y-3 text-xs text-slate-700 dark:text-slate-200 leading-relaxed border-t border-slate-100 dark:border-neutral-800 pt-3">
                                <p>
                                    Platform pemantauan CCTV dan pencatatan pelanggaran kawasan tanpa rokok di lingkungan{" "}
                                    <strong>Pusat Laboratorium Terpadu (PLT)</strong>.
                                </p>
                                <div className="bg-slate-50 dark:bg-neutral-800/70 p-3 rounded-lg space-y-2 text-xs">
                                    <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                                        <span className="text-slate-600 dark:text-slate-300">Area Pantau:</span>
                                        <span className="text-slate-900 dark:text-white font-semibold">
                                            Laboratorium Komputer PLT
                                        </span>
                                    </div>
                                    <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                                        <span className="text-slate-600 dark:text-slate-300">Protokol Video:</span>
                                        <span className="text-slate-900 dark:text-white font-semibold">
                                            WebRTC Streaming
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="mt-5 flex justify-end">
                                <button
                                    type="button"
                                    onClick={() => setShowInfoModal(false)}
                                    className="min-h-[44px] px-4 py-2 bg-slate-900 dark:bg-neutral-700 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors"
                                >
                                    Tutup
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Alert Notification Popup */}
                {activeAlert && (
                    <div
                        role="alert"
                        className="fixed top-3 left-3 right-3 sm:left-auto sm:top-5 sm:right-5 z-[100] sm:w-full sm:max-w-sm bg-rose-700 text-white rounded-xl p-4 shadow-xl border border-rose-600"
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center space-x-2.5">
                                <div className="p-2 bg-rose-800 rounded-lg shrink-0">
                                    <ShieldAlert className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <span className="inline-block text-[11px] font-bold bg-rose-900/80 px-2 py-0.5 rounded text-rose-100">
                                        Peringatan KTR
                                    </span>
                                    <h4 className="text-sm font-bold leading-tight mt-0.5">
                                        Aktivitas Merokok Terdeteksi
                                    </h4>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveAlert(null)}
                                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-rose-100 hover:text-white rounded-lg hover:bg-rose-800"
                                aria-label="Tutup peringatan"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="mt-2.5 text-xs bg-rose-800/70 p-2.5 rounded-lg space-y-1">
                            <div className="flex justify-between gap-2">
                                <span className="text-rose-100">Lokasi:</span>
                                <span className="text-white font-semibold text-right">{activeAlert.location}</span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-rose-100">Terduga:</span>
                                <span className="text-white font-semibold text-right">
                                    {activeAlert.studentName || "Belum teridentifikasi"}
                                </span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-rose-100">Waktu:</span>
                                <span className="text-white font-mono">{activeAlert.time}</span>
                            </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2">
                            <span className="text-xs text-rose-100">Baru tercatat</span>
                            <Link
                                href="/violation"
                                onClick={() => setActiveAlert(null)}
                                className="min-h-[36px] inline-flex items-center px-3.5 py-1.5 bg-white text-rose-800 hover:bg-rose-50 rounded-lg text-xs font-bold transition-colors"
                            >
                                Buka Berkas
                            </Link>
                        </div>
                    </div>
                )}

                {/* Area Konten Scrollable (cadangkan ruang bawah untuk bottom nav mobile) */}
                <div className="flex-1 overflow-y-auto px-3 py-4 pb-24 sm:px-5 sm:py-5 lg:px-6 lg:pb-6">
                    {children}
                </div>

                {/* Navigasi Bawah Khusus Mobile */}
                <nav
                    aria-label="Navigasi cepat mobile"
                    className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-neutral-900 border-t border-slate-200 dark:border-neutral-800 px-1 pb-[env(safe-area-inset-bottom)]"
                >
                    <ul className="flex items-stretch justify-around">
                        {navItems.map((item) => {
                            const isActive =
                                pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                            return (
                                <li key={item.name} className="flex-1">
                                    <Link
                                        href={item.href}
                                        className={`flex flex-col items-center justify-center min-h-[56px] py-1.5 px-1 text-[11px] font-medium transition-colors ${
                                            isActive
                                                ? "text-blue-700 dark:text-blue-400 font-semibold"
                                                : "text-slate-600 dark:text-slate-300"
                                        }`}
                                    >
                                        <item.icon className="w-5 h-5 mb-0.5" />
                                        <span className="truncate max-w-full">{item.shortName}</span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            </main>
        </div>
    );
}
