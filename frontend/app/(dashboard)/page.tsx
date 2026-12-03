"use client";

import Link from "next/link";
import { useState, useEffect, useSyncExternalStore, useCallback } from "react";
import {
    Video,
    ShieldAlert,
    Clock,
    FileCheck,
    ExternalLink,
    CheckCircle2,
    Eye,
    AlertCircle,
    Loader2,
    RefreshCw,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useTheme } from "next-themes";
import { getGroupBadgeColor } from "@/utils/colors";

const emptySubscribe = () => () => {};

interface DashboardCam {
    id: number | string;
    label: string;
    location_group: string;
    url: string;
}

interface ApiViolationItem {
    id: string;
    created_at: string;
    location: string;
    location_group?: string;
    confidence_smoking?: number | null;
    student_name?: string | null;
    status: string;
    sp_number?: string | null;
}

interface WeeklyPoint {
    day: string;
    deteksi: number;
    terverifikasi: number;
}

interface ZoneCount {
    zone: string;
    count: number;
    percentage: number;
}

const isVerifiedStatus = (status: string) =>
    status === "verified" || status === "verified_staff" || status === "verified_sp1" || status === "verified_sp2";

const statusLabelMap: Record<string, string> = {
    pending: "Menunggu Verifikasi",
    verified: "Terverifikasi",
    verified_staff: "Terverifikasi",
    verified_sp1: "Terverifikasi",
    verified_sp2: "Terverifikasi",
    rejected: "Ditolak",
};

export default function DashboardPage() {
    const { theme } = useTheme();
    const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [filterStatus, setFilterStatus] = useState<string>("all");

    const [totalCameras, setTotalCameras] = useState<number>(0);
    const [dashboardCameras, setDashboardCameras] = useState<DashboardCam[]>([]);
    const [zoneDistribution, setZoneDistribution] = useState<ZoneCount[]>([]);
    const [violations, setViolations] = useState<ApiViolationItem[]>([]);

    const fetchDashboardData = useCallback(async () => {
        try {
            const [streamRes, violRes] = await Promise.all([
                fetch("/api/streaming", { cache: "no-store" }),
                fetch("/api/violations?limit=100", { cache: "no-store" }),
            ]);

            if (!streamRes.ok && !violRes.ok) {
                throw new Error("Gagal memuat data dari server.");
            }

            if (streamRes.ok) {
                const streamData = await streamRes.json();
                if (streamData?.success && Array.isArray(streamData.streams)) {
                    const rawStreams = streamData.streams as Array<{
                        id: number | string;
                        label: string;
                        location_group?: string;
                        ecam_path?: string;
                        server_base_url?: string;
                        stream_url?: string;
                    }>;
                    setTotalCameras(rawStreams.length);

                    const cams: DashboardCam[] = rawStreams.slice(0, 4).map((s) => {
                        const rawEcam = s.ecam_path || "ecam_lab_sisdig";
                        const cleanEcam = rawEcam.startsWith("ecam")
                            ? rawEcam
                            : `ecam_${rawEcam.replace(/^cam_/, "")}`;
                        const baseUrl = (s.server_base_url || "https://stream.ucim.my.id").replace(/\/+$/, "");
                        return {
                            id: s.id,
                            label: s.label,
                            location_group: s.location_group || "Gedung PLT",
                            url: s.stream_url || `${baseUrl}/${cleanEcam}/`,
                        };
                    });
                    setDashboardCameras(cams);

                    const groupCounts = new Map<string, number>();
                    for (const s of rawStreams) {
                        const grp = s.location_group || "Lainnya";
                        groupCounts.set(grp, (groupCounts.get(grp) || 0) + 1);
                    }
                    const total = rawStreams.length || 1;
                    const dist: ZoneCount[] = Array.from(groupCounts.entries()).map(([zone, count]) => ({
                        zone,
                        count,
                        percentage: Math.round((count / total) * 100),
                    }));
                    setZoneDistribution(dist);
                }
            }

            if (violRes.ok) {
                const violData = await violRes.json();
                if (violData?.success && Array.isArray(violData.violations)) {
                    setViolations(violData.violations);
                }
            }
            setLoadError(null);
        } catch (err: unknown) {
            setLoadError(err instanceof Error ? err.message : "Gagal memuat data dasbor.");
        } finally {
            setLoading(false);
        }
    }, []);

    const loadDashboardData = useCallback(() => {
        setLoading(true);
        setLoadError(null);
        fetchDashboardData();
    }, [fetchDashboardData]);

    useEffect(() => {
        const timer = setTimeout(fetchDashboardData, 0);
        return () => clearTimeout(timer);
    }, [fetchDashboardData]);

    const isDark = mounted && theme === "dark";

    // Metrik nyata dari data API
    const todayKey = new Date().toLocaleDateString("id-ID");
    const todayCount = violations.filter(
        (v) => new Date(v.created_at).toLocaleDateString("id-ID") === todayKey
    ).length;
    const pendingCount = violations.filter((v) => v.status === "pending").length;
    const verifiedCount = violations.filter((v) => isVerifiedStatus(v.status)).length;

    // Grafik 6 hari terakhir dari data pelanggaran aktual
    const weeklyIncidentData: WeeklyPoint[] = Array.from({ length: 6 }, (_, idx) => {
        const d = new Date();
        d.setDate(d.getDate() - (5 - idx));
        const dateKey = d.toLocaleDateString("id-ID");
        const dayName = d.toLocaleDateString("id-ID", { weekday: "short" });
        const dayItems = violations.filter((v) => new Date(v.created_at).toLocaleDateString("id-ID") === dateKey);
        return {
            day: dayName,
            deteksi: dayItems.length,
            terverifikasi: dayItems.filter((v) => isVerifiedStatus(v.status)).length,
        };
    });
    const hasWeeklyData = weeklyIncidentData.some((d) => d.deteksi > 0 || d.terverifikasi > 0);

    const recentViolations = violations
        .filter((item) => {
            if (filterStatus === "all") return true;
            if (filterStatus === "pending") return item.status === "pending";
            if (filterStatus === "verified") return isVerifiedStatus(item.status);
            return true;
        })
        .slice(0, 6);

    return (
        <div className="space-y-5">
            {/* Ringkasan & Aksi Cepat */}
            <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                            Ringkasan Pemantauan
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                            Status kamera aktif dan laporan pelanggaran di Pusat Laboratorium Terpadu.
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <Link
                            href="/cctv"
                            className="min-h-[44px] inline-flex items-center justify-center space-x-2 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-semibold transition-colors"
                        >
                            <Video className="w-4 h-4" />
                            <span>Buka Live CCTV</span>
                        </Link>
                        <Link
                            href="/violation"
                            className="min-h-[44px] inline-flex items-center justify-center space-x-2 px-4 py-2 bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-800 dark:text-slate-100 rounded-lg text-xs font-semibold transition-colors border border-slate-200 dark:border-neutral-700"
                        >
                            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                            <span>Catatan Pelanggaran</span>
                        </Link>
                    </div>
                </div>
            </div>

            {loadError && (
                <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-800 dark:text-rose-200">
                    <div className="flex items-center space-x-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{loadError}</span>
                    </div>
                    <button
                        type="button"
                        onClick={loadDashboardData}
                        className="min-h-[36px] inline-flex items-center justify-center space-x-1.5 px-3 py-1.5 bg-white dark:bg-neutral-900 border border-rose-300 dark:border-rose-700 rounded-lg font-semibold"
                    >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Coba Lagi</span>
                    </button>
                </div>
            )}

            {/* 4 Metrik Operasional */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-3.5 sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Kamera Terdaftar</p>
                            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                                {loading ? "-" : totalCameras}
                            </h3>
                        </div>
                        <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-neutral-800 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                            <Video className="w-4 h-4" />
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-3.5 sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Laporan Hari Ini</p>
                            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                                {loading ? "-" : todayCount}
                            </h3>
                        </div>
                        <div className="w-9 h-9 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0">
                            <ShieldAlert className="w-4 h-4" />
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-3.5 sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Perlu Verifikasi</p>
                            <h3 className="text-xl sm:text-2xl font-bold text-amber-700 dark:text-amber-400 mt-1">
                                {loading ? "-" : pendingCount}
                            </h3>
                        </div>
                        <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                            <Clock className="w-4 h-4" />
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-3.5 sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Terverifikasi</p>
                            <h3 className="text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                                {loading ? "-" : verifiedCount}
                            </h3>
                        </div>
                        <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <FileCheck className="w-4 h-4" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Pratinjau Kamera */}
            <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
                <div className="flex items-center justify-between mb-3.5 gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Pratinjau Kamera</h3>
                    <Link
                        href="/cctv"
                        className="min-h-[36px] text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center space-x-1"
                    >
                        <span>Lihat Semua ({totalCameras})</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                </div>

                {loading ? (
                    <div className="py-10 text-center text-xs text-slate-600 dark:text-slate-300">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-700 dark:text-blue-400" />
                        <span>Memuat pratinjau kamera...</span>
                    </div>
                ) : dashboardCameras.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-600 dark:text-slate-300">
                        Belum ada kamera yang terdaftar. Tambahkan kamera di menu Pengaturan.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                        {dashboardCameras.map((cam) => (
                            <div
                                key={cam.id}
                                className="bg-neutral-950 rounded-lg border border-slate-200 dark:border-neutral-800 overflow-hidden flex flex-col"
                            >
                                <div className="bg-neutral-900 border-b border-neutral-800 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                                    <p className="font-semibold text-white truncate min-w-0">{cam.label}</p>
                                    <span
                                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border shrink-0 max-w-[45%] truncate ${getGroupBadgeColor(
                                            cam.location_group
                                        )}`}
                                    >
                                        {cam.location_group}
                                    </span>
                                </div>
                                <div className="aspect-video w-full bg-neutral-900 relative">
                                    <iframe
                                        src={cam.url}
                                        className="w-full h-full border-none"
                                        title={`Feed ${cam.label}`}
                                        allowFullScreen
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Grafik & Distribusi Kamera */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
                <div className="lg:col-span-2 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
                        <div>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Laporan 6 Hari Terakhir
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                                Jumlah laporan masuk dibandingkan dengan yang terverifikasi.
                            </p>
                        </div>
                        <div className="flex items-center space-x-3 text-xs">
                            <div className="flex items-center space-x-1.5">
                                <span className="w-2.5 h-2.5 rounded bg-blue-600 inline-block" />
                                <span className="text-slate-700 dark:text-slate-300">Masuk</span>
                            </div>
                            <div className="flex items-center space-x-1.5">
                                <span className="w-2.5 h-2.5 rounded bg-emerald-600 inline-block" />
                                <span className="text-slate-700 dark:text-slate-300">Terverifikasi</span>
                            </div>
                        </div>
                    </div>

                    {loading ? (
                        <div className="h-56 flex items-center justify-center text-xs text-slate-600 dark:text-slate-300">
                            Memuat grafik...
                        </div>
                    ) : !hasWeeklyData ? (
                        <div className="h-56 flex items-center justify-center text-center text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-neutral-800/40 rounded-lg">
                            Belum ada laporan pelanggaran dalam 6 hari terakhir.
                        </div>
                    ) : (
                        <div className="h-60 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={weeklyIncidentData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#262626" : "#e2e8f0"} />
                                    <XAxis
                                        dataKey="day"
                                        tick={{ fill: isDark ? "#cbd5e1" : "#475569", fontSize: 11 }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <YAxis
                                        allowDecimals={false}
                                        tick={{ fill: isDark ? "#cbd5e1" : "#475569", fontSize: 11 }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: isDark ? "#171717" : "#ffffff",
                                            borderColor: isDark ? "#262626" : "#e2e8f0",
                                            borderRadius: "8px",
                                            fontSize: "12px",
                                        }}
                                    />
                                    <Bar dataKey="deteksi" fill="#2563eb" radius={[4, 4, 0, 0]} name="Laporan Masuk" />
                                    <Bar dataKey="terverifikasi" fill="#059669" radius={[4, 4, 0, 0]} name="Terverifikasi" />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>

                {/* Distribusi Kamera per Lokasi */}
                <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5 flex flex-col justify-between">
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Sebaran Kamera</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mb-4">
                            Jumlah kamera berdasarkan kelompok lokasi.
                        </p>

                        {loading ? (
                            <p className="text-xs text-slate-600 dark:text-slate-300">Memuat sebaran...</p>
                        ) : zoneDistribution.length === 0 ? (
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                                Belum ada data lokasi kamera.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {zoneDistribution.map((item) => (
                                    <div
                                        key={item.zone}
                                        className="p-3 rounded-lg bg-slate-50 dark:bg-neutral-800/60 border border-slate-200/80 dark:border-neutral-700/60"
                                    >
                                        <div className="flex justify-between items-center gap-2 mb-1.5">
                                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                                                {item.zone}
                                            </span>
                                            <span className="text-xs font-bold text-blue-700 dark:text-blue-400 shrink-0">
                                                {item.count} kamera
                                            </span>
                                        </div>
                                        <div className="w-full bg-slate-200 dark:bg-neutral-700 h-2 rounded-full overflow-hidden">
                                            <div
                                                className="bg-blue-700 h-full rounded-full transition-all"
                                                style={{ width: `${item.percentage}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Log Kejadian Terbaru */}
            <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Catatan Pelanggaran Terbaru</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                            Daftar laporan terbaru yang masuk ke sistem.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => setFilterStatus("all")}
                            className={`min-h-[38px] px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                                filterStatus === "all"
                                    ? "bg-slate-900 dark:bg-neutral-700 text-white font-semibold"
                                    : "bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                            }`}
                        >
                            Semua
                        </button>
                        <button
                            type="button"
                            onClick={() => setFilterStatus("pending")}
                            className={`min-h-[38px] px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                                filterStatus === "pending"
                                    ? "bg-amber-600 text-white font-semibold"
                                    : "bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                            }`}
                        >
                            Perlu Verifikasi
                        </button>
                        <button
                            type="button"
                            onClick={() => setFilterStatus("verified")}
                            className={`min-h-[38px] px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                                filterStatus === "verified"
                                    ? "bg-emerald-700 text-white font-semibold"
                                    : "bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                            }`}
                        >
                            Terverifikasi
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="py-10 text-center text-xs text-slate-600 dark:text-slate-300">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-700 dark:text-blue-400" />
                        <span>Memuat catatan pelanggaran...</span>
                    </div>
                ) : recentViolations.length === 0 ? (
                    <div className="py-10 text-center text-slate-600 dark:text-slate-300">
                        <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-600 dark:text-emerald-400" />
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            Belum ada laporan pada filter ini
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                            Coba pilih filter lain atau lihat halaman Catatan Pelanggaran.
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Tampilan Kartu Mobile (< md) */}
                        <div className="space-y-2.5 md:hidden">
                            {recentViolations.map((row) => {
                                const dt = new Date(row.created_at);
                                const timeStr = dt.toLocaleString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                });
                                const isPend = row.status === "pending";
                                const isVer = isVerifiedStatus(row.status);
                                return (
                                    <div
                                        key={row.id}
                                        className="p-3.5 rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50/70 dark:bg-neutral-800/40 space-y-2"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                                                {row.id}
                                            </span>
                                            <span
                                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                                                    isPend
                                                        ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300"
                                                        : isVer
                                                        ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                                                        : "bg-slate-200 text-slate-800 dark:bg-neutral-800 dark:text-slate-300"
                                                }`}
                                            >
                                                {statusLabelMap[row.status] || row.status}
                                            </span>
                                        </div>
                                        <div className="text-xs space-y-0.5">
                                            <p className="font-semibold text-slate-900 dark:text-white">
                                                {row.location}
                                            </p>
                                            <p className="text-slate-600 dark:text-slate-300">
                                                {row.student_name || "Belum teridentifikasi"} - {timeStr}
                                            </p>
                                        </div>
                                        <div className="pt-1 flex justify-end">
                                            <Link
                                                href="/violation"
                                                className="min-h-[40px] px-3 py-1.5 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center space-x-1.5"
                                            >
                                                <Eye className="w-3.5 h-3.5" />
                                                <span>Buka Detail</span>
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Tampilan Tabel Desktop (>= md) */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-slate-300 font-semibold">
                                        <th className="pb-3 pl-1">No. Berkas</th>
                                        <th className="pb-3">Waktu</th>
                                        <th className="pb-3">Lokasi</th>
                                        <th className="pb-3">Terduga</th>
                                        <th className="pb-3">Status</th>
                                        <th className="pb-3 text-right pr-1">Tindakan</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                                    {recentViolations.map((row) => {
                                        const dt = new Date(row.created_at);
                                        const timeStr = dt.toLocaleString("id-ID", {
                                            day: "numeric",
                                            month: "short",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        });
                                        const isPend = row.status === "pending";
                                        const isVer = isVerifiedStatus(row.status);
                                        return (
                                            <tr
                                                key={row.id}
                                                className="hover:bg-slate-50 dark:hover:bg-neutral-800/40 transition-colors"
                                            >
                                                <td className="py-3 pl-1 font-mono font-semibold text-slate-900 dark:text-white">
                                                    {row.id}
                                                </td>
                                                <td className="py-3 text-slate-700 dark:text-slate-300">{timeStr}</td>
                                                <td className="py-3 font-medium text-slate-900 dark:text-slate-100">
                                                    {row.location}
                                                </td>
                                                <td className="py-3 text-slate-700 dark:text-slate-300">
                                                    {row.student_name || "Belum teridentifikasi"}
                                                </td>
                                                <td className="py-3">
                                                    <span
                                                        className={`inline-flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                                                            isPend
                                                                ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300"
                                                                : isVer
                                                                ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                                                                : "bg-slate-200 text-slate-800 dark:bg-neutral-800 dark:text-slate-300"
                                                        }`}
                                                    >
                                                        {statusLabelMap[row.status] || row.status}
                                                    </span>
                                                </td>
                                                <td className="py-3 text-right pr-1">
                                                    <Link
                                                        href="/violation"
                                                        className="inline-flex items-center text-blue-700 dark:text-blue-400 hover:underline font-semibold text-xs"
                                                    >
                                                        <Eye className="w-3.5 h-3.5 mr-1" />
                                                        Detail
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
