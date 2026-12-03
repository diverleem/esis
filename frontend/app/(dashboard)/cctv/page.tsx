"use client";

import { useState, useEffect, useCallback } from "react";
import { Grid2X2, Square, RotateCcw, Maximize2, Loader2, AlertCircle, Video } from "lucide-react";
import { getGroupBadgeColor } from "@/utils/colors";

interface CameraItem {
    id: number | string;
    label: string;
    location_group: string;
    ecam_path: string;
    cam_path: string;
    server_base_url?: string;
    stream_url?: string;
}

interface GroupItem {
    id: number | string;
    name: string;
}

const WEBRTC_BASE_URL = "https://stream.ucim.my.id";

export default function CCTVPage() {
    const [cameras, setCameras] = useState<CameraItem[]>([]);
    const [groups, setGroups] = useState<GroupItem[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<"grid" | "single">("grid");
    const [selectedCamId, setSelectedCamId] = useState<number | string>("");
    const [selectedGroup, setSelectedGroup] = useState<string>("all");
    const [streamReloadKey, setStreamReloadKey] = useState<number>(0);

    const fetchCctvData = useCallback(async () => {
        try {
            const [grpRes, camRes] = await Promise.all([
                fetch("/api/streaming/groups", { cache: "no-store" }),
                fetch("/api/streaming", { cache: "no-store" }),
            ]);

            if (grpRes.ok) {
                const grpData = await grpRes.json();
                if (grpData?.success && Array.isArray(grpData.groups)) {
                    setGroups(grpData.groups);
                }
            }

            if (!camRes.ok) {
                throw new Error("Gagal mengambil daftar kamera dari server.");
            }

            const camData = await camRes.json();
            if (camData?.success && Array.isArray(camData.streams)) {
                const mapped: CameraItem[] = camData.streams.map(
                    (s: {
                        id: number | string;
                        label: string;
                        location_group?: string;
                        ecam_path?: string;
                        cam_path?: string;
                        server_base_url?: string;
                        stream_url?: string;
                    }) => ({
                        id: s.id,
                        label: s.label,
                        location_group: s.location_group || "Gedung PLT",
                        ecam_path: s.ecam_path || "ecam_cam",
                        cam_path: s.cam_path || "cam_cam",
                        server_base_url: s.server_base_url,
                        stream_url: s.stream_url,
                    })
                );
                setCameras(mapped);
                if (mapped.length > 0) {
                    setSelectedCamId((prev) =>
                        prev && mapped.some((c) => String(c.id) === String(prev)) ? prev : mapped[0].id
                    );
                }
            }
            setLoadError(null);
        } catch (err: unknown) {
            setLoadError(err instanceof Error ? err.message : "Gagal memuat kamera CCTV.");
        } finally {
            setLoading(false);
        }
    }, []);

    const loadCctvData = useCallback(() => {
        setLoading(true);
        setLoadError(null);
        fetchCctvData();
    }, [fetchCctvData]);

    useEffect(() => {
        const timer = setTimeout(fetchCctvData, 0);
        return () => clearTimeout(timer);
    }, [fetchCctvData]);

    const filteredCameras = cameras.filter((cam) => {
        if (selectedGroup === "all") return true;
        return cam.location_group === selectedGroup;
    });

    const activeCamera =
        filteredCameras.find((c) => String(c.id) === String(selectedCamId)) || filteredCameras[0] || cameras[0];

    const handleRefreshAll = () => {
        setStreamReloadKey((prev) => prev + 1);
    };

    return (
        <div className="space-y-4 sm:space-y-5">
            {/* Header & Kontrol */}
            <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
                    <div>
                        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                            Pemantauan CCTV
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                            {loading
                                ? "Memuat daftar kamera..."
                                : `Menampilkan ${filteredCameras.length} dari ${cameras.length} kamera terdaftar.`}
                        </p>
                    </div>

                    {/* Toolbar Kontrol */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                        {viewMode === "grid" && (
                            <select
                                value={selectedGroup}
                                onChange={(e) => setSelectedGroup(e.target.value)}
                                className="min-h-[44px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-neutral-700 rounded-lg text-xs font-semibold cursor-pointer"
                                aria-label="Filter grup kamera"
                            >
                                <option value="all">Semua Lokasi ({cameras.length})</option>
                                {groups.map((grp) => {
                                    const count = cameras.filter((c) => c.location_group === grp.name).length;
                                    return (
                                        <option key={grp.id} value={grp.name}>
                                            {grp.name} ({count})
                                        </option>
                                    );
                                })}
                            </select>
                        )}

                        <div className="flex items-center gap-2">
                            <div className="flex-1 sm:flex-initial grid grid-cols-2 bg-slate-100 dark:bg-neutral-800 p-1 rounded-lg text-xs border border-slate-200 dark:border-neutral-700">
                                <button
                                    type="button"
                                    onClick={() => setViewMode("grid")}
                                    className={`min-h-[36px] px-3 py-1.5 rounded-md font-medium transition-colors flex items-center justify-center space-x-1.5 ${
                                        viewMode === "grid"
                                            ? "bg-white dark:bg-neutral-900 text-slate-900 dark:text-white font-semibold"
                                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                                    }`}
                                >
                                    <Grid2X2 className="w-3.5 h-3.5" />
                                    <span>Matriks</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode("single")}
                                    className={`min-h-[36px] px-3 py-1.5 rounded-md font-medium transition-colors flex items-center justify-center space-x-1.5 ${
                                        viewMode === "single"
                                            ? "bg-white dark:bg-neutral-900 text-slate-900 dark:text-white font-semibold"
                                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                                    }`}
                                >
                                    <Square className="w-3.5 h-3.5" />
                                    <span>Tunggal</span>
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={handleRefreshAll}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-800 dark:text-slate-100 rounded-lg border border-slate-200 dark:border-neutral-700 transition-colors shrink-0"
                                title="Muat ulang stream"
                                aria-label="Muat ulang stream"
                            >
                                <RotateCcw className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Pemilih Kamera Mode Tunggal */}
            {viewMode === "single" && cameras.length > 0 && (
                <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        <div>
                            <label
                                htmlFor="single-group-select"
                                className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                            >
                                Lokasi
                            </label>
                            <select
                                id="single-group-select"
                                value={selectedGroup}
                                onChange={(e) => {
                                    const newGrp = e.target.value;
                                    setSelectedGroup(newGrp);
                                    const validCams =
                                        newGrp === "all" ? cameras : cameras.filter((c) => c.location_group === newGrp);
                                    if (validCams.length > 0 && !validCams.some((c) => String(c.id) === String(selectedCamId))) {
                                        setSelectedCamId(validCams[0].id);
                                    }
                                }}
                                className="w-full min-h-[44px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 rounded-lg text-xs font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
                            >
                                <option value="all">Semua Lokasi ({cameras.length})</option>
                                {groups.map((grp) => {
                                    const count = cameras.filter((c) => c.location_group === grp.name).length;
                                    return (
                                        <option key={grp.id} value={grp.name}>
                                            {grp.name} ({count})
                                        </option>
                                    );
                                })}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="single-camera-select"
                                className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                            >
                                Kamera
                            </label>
                            <select
                                id="single-camera-select"
                                value={String(activeCamera?.id || "")}
                                onChange={(e) => {
                                    const matched = cameras.find((c) => String(c.id) === e.target.value);
                                    if (matched) {
                                        setSelectedCamId(matched.id);
                                    }
                                }}
                                className="w-full min-h-[44px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 rounded-lg text-xs font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
                            >
                                {filteredCameras.map((cam) => (
                                    <option key={cam.id} value={String(cam.id)}>
                                        {cam.label} ({cam.location_group})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
            )}

            {/* State Loading / Error / Empty / Grid */}
            {loading ? (
                <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl py-16 text-center text-xs text-slate-600 dark:text-slate-300">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-700 dark:text-blue-400" />
                    <span>Memuat kamera CCTV...</span>
                </div>
            ) : loadError ? (
                <div className="bg-white dark:bg-neutral-900 border border-rose-200 dark:border-rose-900 rounded-xl py-14 px-4 text-center space-y-3">
                    <AlertCircle className="w-8 h-8 text-rose-600 dark:text-rose-400 mx-auto" />
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">{loadError}</p>
                    <button
                        type="button"
                        onClick={loadCctvData}
                        className="min-h-[44px] px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg"
                    >
                        Muat Ulang
                    </button>
                </div>
            ) : filteredCameras.length === 0 ? (
                <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl py-16 px-4 text-center space-y-2">
                    <Video className="w-8 h-8 text-slate-500 dark:text-slate-400 mx-auto" />
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Tidak ada kamera pada filter ini
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                        Ubah pilihan lokasi atau tambahkan kamera di menu Pengaturan.
                    </p>
                </div>
            ) : (
                <div
                    className={
                        viewMode === "grid"
                            ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3 sm:gap-4"
                            : "w-full max-w-4xl mx-auto"
                    }
                >
                    {(viewMode === "grid" ? filteredCameras : activeCamera ? [activeCamera] : []).map((cam) => {
                        const rawEcam = cam.ecam_path || `ecam_${String(cam.cam_path || "cam").replace(/^cam_/, "")}`;
                        const cleanEcam = rawEcam.startsWith("ecam")
                            ? rawEcam
                            : `ecam_${rawEcam.replace(/^cam_/, "")}`;
                        const baseUrl = (cam.server_base_url || WEBRTC_BASE_URL).replace(/\/+$/, "");
                        const streamUrl = cam.stream_url || `${baseUrl}/${cleanEcam}/`;

                        return (
                            <div
                                key={`${cam.id}-${streamReloadKey}`}
                                className="bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-xl overflow-hidden flex flex-col"
                            >
                                {/* Header Kamera */}
                                <div className="px-3 py-2 bg-neutral-900 border-b border-neutral-800 text-white flex items-center justify-between gap-2 text-xs">
                                    <h3 className="font-bold text-white text-xs truncate min-w-0 flex-1">
                                        {cam.label}
                                    </h3>

                                    <div className="flex items-center gap-1.5 shrink-0 max-w-[55%]">
                                        <span
                                            className={`px-2 py-0.5 rounded text-[10px] font-semibold border truncate ${getGroupBadgeColor(
                                                cam.location_group
                                            )}`}
                                        >
                                            {cam.location_group}
                                        </span>
                                        <a
                                            href={streamUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-300 hover:text-white rounded-md transition-colors shrink-0"
                                            title="Buka stream di tab baru"
                                            aria-label={`Buka stream ${cam.label} di tab baru`}
                                        >
                                            <Maximize2 className="w-3.5 h-3.5" />
                                        </a>
                                    </div>
                                </div>

                                {/* Video Container */}
                                <div className="w-full aspect-video bg-black relative flex items-center justify-center">
                                    <iframe
                                        src={streamUrl}
                                        className="w-full h-full border-none"
                                        allowFullScreen
                                        title={`Feed CCTV ${cam.label}`}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
