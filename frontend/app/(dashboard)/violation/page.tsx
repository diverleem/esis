"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
    Search,
    CheckCircle2,
    Eye,
    Building2,
    X,
    Plus,
    UploadCloud,
    Loader2,
    MapPin,
    User,
    FileText,
    Printer,
    Check,
    ExternalLink,
    Camera,
    Trash2,
    RefreshCw,
    AlertCircle,
} from "lucide-react";

interface ViolationRecord {
    id: string;
    date: string;
    time: string;
    location: string;
    camera: string;
    confidence: string;
    studentName?: string;
    studentId?: string;
    studentDepartment?: string;
    studentEmail?: string;
    status: "pending" | "verified" | "verified_sp1" | "verified_sp2" | "verified_staff" | "rejected";
    statusLabel: string;
    notes: string;
    evidence_image_url?: string;
    verifiedBy?: string;
    verifiedAt?: string;
    sp_number?: string;
    sp_file_url?: string;
}

interface ApiViolation {
    id: string;
    created_at: string;
    location: string;
    location_group?: string;
    confidence_smoking?: number | null;
    face_similarity?: number | null;
    student_name: string;
    student_id?: string | null;
    student_department?: string | null;
    student_email?: string | null;
    status: "pending" | "verified" | "verified_sp1" | "verified_sp2" | "verified_staff" | "rejected";
    notes?: string | null;
    evidence_image_url?: string;
    verified_by?: string | null;
    verified_at?: string | null;
    sp_number?: string | null;
    sp_file_url?: string | null;
}

const statusMap: Record<string, string> = {
    pending: "Menunggu Verifikasi",
    verified: "Terverifikasi",
    verified_staff: "Terverifikasi",
    verified_sp1: "Terverifikasi",
    verified_sp2: "Terverifikasi",
    rejected: "Ditolak",
};

const PREDEFINED_LOCATIONS = [
    "Lab Riset Lantai 5",
    "Lab Sistem Digital (Lt. 5)",
    "Lab Programming (Lt. 5)",
    "Lab Sistem Operasi (Lt. 5)",
    "Lab Jaringan Komputer (Lt. 6)",
    "Lab Multimedia 1 (Lt. 6)",
    "Lab Multimedia 2 (Lt. 6)",
    "Lorong Lantai 5",
    "Lorong Lantai 6",
    "Lobby Lantai 5",
    "Lobby Lantai 6",
    "Lainnya (Tulis Manual)",
];

const isVerified = (status: string) =>
    status === "verified" || status === "verified_staff" || status === "verified_sp1" || status === "verified_sp2";

export default function ViolationPage() {
    const [records, setRecords] = useState<ViolationRecord[]>([]);
    const [loadingRecords, setLoadingRecords] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [currentUser, setCurrentUser] = useState<{ id: string; username: string; role: string; name?: string } | null>(
        null
    );
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedStatus, setSelectedStatus] = useState<string>("all");
    const [selectedRecord, setSelectedRecord] = useState<ViolationRecord | null>(null);
    const [adminNotes, setAdminNotes] = useState("");
    const [isVerifyingSp, setIsVerifyingSp] = useState(false);

    // Modal Tambah Pelanggaran Manual (Staff)
    const [isManualModalOpen, setIsManualModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [uploadProgressText, setUploadProgressText] = useState("");
    const [manualFormError, setManualFormError] = useState<string | null>(null);

    // Form inputs
    const [formNIM, setFormNIM] = useState("");
    const [formStudentName, setFormStudentName] = useState("");
    const [formDepartment, setFormDepartment] = useState("");
    const [formLocationOption, setFormLocationOption] = useState("Lab Riset Lantai 5");
    const [formCustomLocation, setFormCustomLocation] = useState("");
    const [formNotes, setFormNotes] = useState("");

    const [formImageFile, setFormImageFile] = useState<File | null>(null);
    const [formImagePreview, setFormImagePreview] = useState<string | null>(null);

    const [isCameraActive, setIsCameraActive] = useState(false);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [studentSuggestions, setStudentSuggestions] = useState<
        Array<{
            student_id?: string;
            full_name?: string;
            department?: string;
            nim?: string;
            nama_lengkap?: string;
            jurusan?: string;
        }>
    >([]);
    const [isSearchingStudent, setIsSearchingStudent] = useState(false);

    const isAdmin = currentUser?.role === "admin" || currentUser?.role === "superadmin";
    const isStaff = currentUser?.role === "staff";

    useEffect(() => {
        fetch("/api/auth/me")
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (data?.authenticated && data?.user) {
                    setCurrentUser(data.user);
                }
            })
            .catch(() => {});
    }, []);

    const loadViolations = useCallback((isInitial = false) => {
        if (isInitial) {
            setLoadingRecords(true);
        }
        fetch("/api/violations")
            .then((res) => {
                if (!res.ok) throw new Error("Gagal memuat data pelanggaran.");
                return res.json();
            })
            .then((data) => {
                if (data?.success && Array.isArray(data.violations)) {
                    const mapped: ViolationRecord[] = data.violations.map((v: ApiViolation) => {
                        const dt = new Date(v.created_at);
                        const dateStr = dt.toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            timeZone: "Asia/Jakarta",
                        });
                        const timeStr =
                            dt.toLocaleTimeString("id-ID", {
                                hour: "2-digit",
                                minute: "2-digit",
                                timeZone: "Asia/Jakarta",
                            }) + " WIB";

                        let confLabel = "Deteksi Kamera";
                        if (v.status === "verified_staff") {
                            confLabel = "Temuan Lapangan";
                        } else if (v.confidence_smoking != null) {
                            confLabel = `${Math.round(v.confidence_smoking * 100)}%`;
                        }

                        return {
                            id: v.id,
                            date: dateStr,
                            time: timeStr,
                            location: v.location,
                            camera: v.location_group || "Gedung PLT",
                            confidence: confLabel,
                            studentName: v.student_name,
                            studentId: v.student_id || "-",
                            studentDepartment: v.student_department || undefined,
                            studentEmail: v.student_email || undefined,
                            status: v.status,
                            statusLabel: statusMap[v.status] || v.status,
                            notes: v.notes || "-",
                            evidence_image_url: v.evidence_image_url,
                            verifiedBy: v.verified_by || undefined,
                            verifiedAt: v.verified_at
                                ? new Date(v.verified_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })
                                : undefined,
                            sp_number: v.sp_number || undefined,
                            sp_file_url: v.sp_file_url || undefined,
                        };
                    });
                    setRecords(mapped);
                    setLoadError(null);
                }
            })
            .catch((err: unknown) => {
                if (isInitial) {
                    setLoadError(err instanceof Error ? err.message : "Gagal memuat data pelanggaran.");
                }
            })
            .finally(() => {
                setLoadingRecords(false);
            });
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => loadViolations(false), 0);
        const interval = setInterval(() => loadViolations(false), 4000);
        return () => {
            clearTimeout(timer);
            clearInterval(interval);
        };
    }, [loadViolations]);

    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        setIsCameraActive(false);
    }, []);

    const handleCloseModal = useCallback(() => {
        stopCamera();
        setCameraError(null);
        setManualFormError(null);
        setIsManualModalOpen(false);
    }, [stopCamera]);

    // Tutup modal dengan Escape (R-32)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                if (selectedRecord) {
                    setSelectedRecord(null);
                } else if (isManualModalOpen && !isSubmitting) {
                    handleCloseModal();
                }
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [selectedRecord, isManualModalOpen, isSubmitting, handleCloseModal]);

    const startCamera = async () => {
        setCameraError(null);
        try {
            if (!navigator.mediaDevices?.getUserMedia) {
                throw new Error("Perangkat atau browser tidak mendukung akses kamera langsung.");
            }
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
                audio: false,
            });
            streamRef.current = stream;
            setIsCameraActive(true);
        } catch (err: unknown) {
            const errorMsg = err instanceof Error ? err.message : "Tidak dapat mengakses kamera.";
            setCameraError(
                errorMsg.includes("Permission") || errorMsg.includes("NotAllowed")
                    ? "Akses kamera ditolak. Izinkan akses kamera pada browser Anda."
                    : errorMsg
            );
        }
    };

    useEffect(() => {
        if (isCameraActive && videoRef.current && streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
            videoRef.current.play().catch(() => {});
        }
    }, [isCameraActive]);

    useEffect(() => {
        return () => {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach((track) => track.stop());
                streamRef.current = null;
            }
        };
    }, []);

    const handleCapturePhoto = () => {
        if (!videoRef.current) return;
        const video = videoRef.current;
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 1280;
        canvas.height = video.videoHeight || 720;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
            (blob) => {
                if (!blob) return;
                const now = Date.now();
                const file = new File([blob], `bukti_kamera_${now}.jpg`, { type: "image/jpeg" });
                setFormImageFile(file);
                setFormImagePreview(URL.createObjectURL(blob));
                stopCamera();
            },
            "image/jpeg",
            0.85
        );
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setFormImageFile(file);
            const previewUrl = URL.createObjectURL(file);
            setFormImagePreview(previewUrl);
            stopCamera();
        }
        e.target.value = "";
    };

    const handleRemovePhoto = () => {
        setFormImageFile(null);
        if (formImagePreview) {
            URL.revokeObjectURL(formImagePreview);
            setFormImagePreview(null);
        }
    };

    const handleSearchMahasiswa = (query: string) => {
        setFormNIM(query);
        if (!query.trim() || query.trim().length < 2) {
            setStudentSuggestions([]);
            return;
        }

        setIsSearchingStudent(true);
        fetch(`/api/students?search=${encodeURIComponent(query.trim())}&limit=5`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (data?.success && Array.isArray(data.data)) {
                    setStudentSuggestions(data.data);
                } else {
                    setStudentSuggestions([]);
                }
            })
            .catch(() => {
                setStudentSuggestions([]);
            })
            .finally(() => {
                setIsSearchingStudent(false);
            });
    };

    const handleSelectStudent = (student: {
        student_id?: string;
        full_name?: string;
        department?: string;
        nim?: string;
        nama_lengkap?: string;
        jurusan?: string;
    }) => {
        setFormNIM(student.student_id || student.nim || "");
        setFormStudentName(student.full_name || student.nama_lengkap || "");
        setFormDepartment(student.department || student.jurusan || "");
        setStudentSuggestions([]);
    };

    const handleSubmitManual = async (e: React.FormEvent) => {
        e.preventDefault();
        setManualFormError(null);

        const finalLocation =
            formLocationOption === "Lainnya (Tulis Manual)" ? formCustomLocation.trim() : formLocationOption;

        if (!finalLocation) {
            setManualFormError("Pilih atau tuliskan lokasi kejadian.");
            return;
        }

        if (!formStudentName.trim()) {
            setManualFormError("Nama mahasiswa wajib diisi.");
            return;
        }

        if (!formImageFile) {
            setManualFormError("Lampirkan 1 foto bukti kejadian.");
            return;
        }

        setIsSubmitting(true);
        setUploadProgressText("Mengunggah foto...");

        try {
            const uploadFormData = new FormData();
            uploadFormData.append("file", formImageFile);
            uploadFormData.append("location", finalLocation);

            const uploadRes = await fetch("/api/violations/upload", {
                method: "POST",
                body: uploadFormData,
            });

            const uploadData = await uploadRes.json();
            if (!uploadRes.ok || !uploadData.success || !uploadData.url) {
                throw new Error(uploadData.message || "Gagal mengunggah foto bukti.");
            }

            const imageUrl = uploadData.url;
            setUploadProgressText("Menyimpan laporan...");

            const staffReporterName = currentUser?.name || currentUser?.username || "Petugas";

            const postPayload = {
                location: finalLocation,
                location_group: finalLocation.includes("5")
                    ? "Lantai 5"
                    : finalLocation.includes("6")
                    ? "Lantai 6"
                    : "Gedung PLT",
                evidence_image_url: imageUrl,
                student_id: formNIM.trim() || undefined,
                student_name: formStudentName.trim(),
                student_department: formDepartment.trim() || undefined,
                status: "verified_staff",
                notes: formNotes.trim() || "Ditemukan langsung di lokasi.",
                verified_by: staffReporterName,
            };

            const violationRes = await fetch("/api/violations", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(postPayload),
            });

            const violationData = await violationRes.json();
            if (!violationRes.ok || !violationData.success) {
                throw new Error(violationData.message || "Gagal menyimpan data pelanggaran.");
            }

            setFormNIM("");
            setFormStudentName("");
            setFormDepartment("");
            setFormLocationOption("Lab Riset Lantai 5");
            setFormCustomLocation("");
            setFormNotes("");
            handleRemovePhoto();
            handleCloseModal();
            loadViolations(false);
        } catch (err: unknown) {
            setManualFormError(err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan laporan.");
        } finally {
            setIsSubmitting(false);
            setUploadProgressText("");
        }
    };

    const handleVerifyAction = async (record: ViolationRecord, action: "acc" | "reject") => {
        const nextStatus = action === "acc" ? "verified" : "rejected";
        const adminName = currentUser?.name || currentUser?.username || "Admin";
        const finalNotes = adminNotes.trim();

        setIsVerifyingSp(true);
        try {
            const res = await fetch("/api/violations", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: record.id,
                    status: nextStatus,
                    verified_by: adminName,
                    notes: finalNotes,
                }),
            });
            const data = await res.json();
            const updatedV = data?.violation;

            setRecords((prev) =>
                prev.map((r) => {
                    if (r.id === record.id) {
                        return {
                            ...r,
                            status: nextStatus,
                            statusLabel: nextStatus === "verified" ? "Terverifikasi" : "Ditolak",
                            verifiedBy: adminName,
                            notes: finalNotes || "-",
                            sp_number: updatedV?.sp_number || r.sp_number,
                            sp_file_url: updatedV?.sp_file_url || r.sp_file_url,
                        };
                    }
                    return r;
                })
            );
        } catch {
            // fallback
        } finally {
            setIsVerifyingSp(false);
            setSelectedRecord(null);
            setAdminNotes("");
        }
    };

    const baseRecords = isStaff ? records.filter((r) => isVerified(r.status)) : records;

    const filteredRecords = baseRecords.filter((item) => {
        const matchesSearch =
            item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (item.studentName && item.studentName.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (item.studentId && item.studentId.includes(searchQuery));

        if (!matchesSearch) return false;
        if (selectedStatus === "all") return true;
        if (selectedStatus === "verified") return isVerified(item.status);
        return item.status === selectedStatus;
    });

    const pendingCount = records.filter((r) => r.status === "pending").length;
    const verifiedCount = records.filter((r) => isVerified(r.status)).length;
    const rejectedCount = records.filter((r) => r.status === "rejected").length;

    return (
        <div className="space-y-4 sm:space-y-5">
            {/* Header Halaman */}
            <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                            Catatan Pelanggaran
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                            {isStaff
                                ? "Daftar pelanggaran yang telah diverifikasi."
                                : "Tinjau laporan, verifikasi bukti, dan cetak surat peringatan."}
                        </p>
                    </div>

                    {isStaff && (
                        <button
                            type="button"
                            onClick={() => setIsManualModalOpen(true)}
                            className="min-h-[44px] inline-flex items-center justify-center space-x-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Tambah Laporan Manual</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Filter & Pencarian */}
            <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4">
                <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                    <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 text-slate-500 dark:text-slate-300 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari nomor berkas, nama, NIM, atau lokasi..."
                            aria-label="Cari catatan pelanggaran"
                            className="w-full min-h-[42px] pl-9 pr-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 rounded-lg text-xs text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-blue-700"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <button
                            type="button"
                            onClick={() => setSelectedStatus("all")}
                            className={`min-h-[38px] px-3 py-1.5 rounded-lg font-medium transition-colors ${
                                selectedStatus === "all"
                                    ? "bg-slate-900 dark:bg-neutral-700 text-white font-semibold"
                                    : "bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                            }`}
                        >
                            Semua ({baseRecords.length})
                        </button>

                        {isAdmin && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => setSelectedStatus("pending")}
                                    className={`min-h-[38px] px-3 py-1.5 rounded-lg font-medium transition-colors ${
                                        selectedStatus === "pending"
                                            ? "bg-amber-600 text-white font-semibold"
                                            : "bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                                    }`}
                                >
                                    Menunggu ({pendingCount})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedStatus("verified")}
                                    className={`min-h-[38px] px-3 py-1.5 rounded-lg font-medium transition-colors ${
                                        selectedStatus === "verified"
                                            ? "bg-emerald-700 text-white font-semibold"
                                            : "bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                                    }`}
                                >
                                    Terverifikasi ({verifiedCount})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedStatus("rejected")}
                                    className={`min-h-[38px] px-3 py-1.5 rounded-lg font-medium transition-colors ${
                                        selectedStatus === "rejected"
                                            ? "bg-slate-700 text-white font-semibold"
                                            : "bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                                    }`}
                                >
                                    Ditolak ({rejectedCount})
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Daftar Berkas (Reflow Kartu di HP, Tabel di Desktop) */}
            <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                {loadingRecords ? (
                    <div className="py-16 text-center text-slate-600 dark:text-slate-300 text-xs">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-700 dark:text-blue-400" />
                        <span>Memuat catatan pelanggaran...</span>
                    </div>
                ) : loadError ? (
                    <div className="py-14 px-4 text-center space-y-3">
                        <AlertCircle className="w-8 h-8 text-rose-600 dark:text-rose-400 mx-auto" />
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">{loadError}</p>
                        <button
                            type="button"
                            onClick={() => loadViolations(true)}
                            className="min-h-[44px] px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg"
                        >
                            Muat Ulang
                        </button>
                    </div>
                ) : filteredRecords.length === 0 ? (
                    <div className="py-16 px-4 text-center text-slate-600 dark:text-slate-300">
                        <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-600 dark:text-emerald-400" />
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            Tidak Ada Data Pelanggaran
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                            {isStaff
                                ? "Belum ada catatan pelanggaran yang terverifikasi."
                                : "Ubah kata kunci pencarian atau filter status untuk melihat data lain."}
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Tampilan Kartu Mobile (< md) */}
                        <div className="divide-y divide-slate-200 dark:divide-neutral-800 md:hidden">
                            {filteredRecords.map((item) => (
                                <div key={item.id} className="p-4 space-y-2.5 text-xs">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                                                {item.id}
                                            </span>
                                            <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                                                {item.date}, {item.time}
                                            </p>
                                        </div>
                                        <span
                                            className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold shrink-0 ${
                                                item.status === "pending"
                                                    ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300"
                                                    : isVerified(item.status)
                                                    ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                                                    : "bg-slate-200 text-slate-800 dark:bg-neutral-800 dark:text-slate-300"
                                            }`}
                                        >
                                            {isVerified(item.status) && <Check className="w-3 h-3 mr-1 shrink-0" />}
                                            {item.statusLabel}
                                        </span>
                                    </div>

                                    <div className="space-y-0.5">
                                        <p className="font-semibold text-slate-900 dark:text-white">{item.location}</p>
                                        <p className="text-slate-700 dark:text-slate-200">
                                            {item.studentName || "Belum terdata"}{" "}
                                            <span className="font-mono text-slate-600 dark:text-slate-300">
                                                (NIM: {item.studentId || "-"})
                                            </span>
                                        </p>
                                    </div>

                                    <div className="flex items-center justify-end gap-2 pt-1">
                                        {(isVerified(item.status) || item.sp_file_url) && (
                                            <a
                                                href={`/api/violations/sp-preview?id=${item.id}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="min-h-[40px] px-3 py-1.5 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200 rounded-lg font-semibold text-xs border border-blue-200 dark:border-blue-800 inline-flex items-center space-x-1.5"
                                            >
                                                <Printer className="w-3.5 h-3.5" />
                                                <span>Cetak SP</span>
                                            </a>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedRecord(item);
                                                setAdminNotes(
                                                    item.status === "pending" ? "" : item.notes !== "-" ? item.notes : ""
                                                );
                                            }}
                                            className="min-h-[40px] px-3.5 py-1.5 bg-slate-100 dark:bg-neutral-800 text-slate-800 dark:text-slate-100 rounded-lg font-semibold text-xs border border-slate-200 dark:border-neutral-700 inline-flex items-center space-x-1.5"
                                        >
                                            <Eye className="w-3.5 h-3.5" />
                                            <span>Detail</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Tampilan Tabel Desktop (>= md) */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-slate-50 dark:bg-neutral-800/60 border-b border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-slate-200 font-semibold">
                                    <tr>
                                        <th className="py-3 px-4">No. Berkas</th>
                                        <th className="py-3 px-3">Waktu</th>
                                        <th className="py-3 px-3">Lokasi</th>
                                        <th className="py-3 px-3">Sumber</th>
                                        <th className="py-3 px-3">Pelanggar</th>
                                        <th className="py-3 px-3">Status</th>
                                        <th className="py-3 px-4 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                                    {filteredRecords.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="hover:bg-slate-50 dark:hover:bg-neutral-800/40 transition-colors"
                                        >
                                            <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                                                {item.id}
                                            </td>
                                            <td className="py-3.5 px-3">
                                                <p className="font-medium text-slate-900 dark:text-slate-100">
                                                    {item.time}
                                                </p>
                                                <span className="text-[11px] text-slate-600 dark:text-slate-300">
                                                    {item.date}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-3">
                                                <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                    {item.location}
                                                </p>
                                                <span className="text-[11px] text-slate-600 dark:text-slate-300">
                                                    {item.camera}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-3">
                                                <span className="font-mono text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-neutral-800 px-2 py-0.5 rounded border border-slate-200 dark:border-neutral-700">
                                                    {item.confidence}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-3">
                                                <p className="font-medium text-slate-900 dark:text-slate-100">
                                                    {item.studentName || "Belum Terdata"}
                                                </p>
                                                <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                                                    NIM: {item.studentId || "-"}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-3">
                                                <span
                                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                                                        item.status === "pending"
                                                            ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300"
                                                            : isVerified(item.status)
                                                            ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                                                            : "bg-slate-200 text-slate-800 dark:bg-neutral-800 dark:text-slate-300"
                                                    }`}
                                                >
                                                    {isVerified(item.status) && (
                                                        <Check className="w-3 h-3 mr-1 shrink-0" />
                                                    )}
                                                    {item.statusLabel}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                <div className="flex items-center justify-end space-x-1.5">
                                                    {(isVerified(item.status) || item.sp_file_url) && (
                                                        <a
                                                            href={`/api/violations/sp-preview?id=${item.id}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            title={`Cetak Surat Peringatan (${item.sp_number || "SP"})`}
                                                            className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 dark:hover:bg-blue-900/50 text-blue-800 dark:text-blue-200 rounded-lg font-medium text-xs transition-colors border border-blue-200 dark:border-blue-800/80 inline-flex items-center space-x-1"
                                                        >
                                                            <Printer className="w-3.5 h-3.5" />
                                                            <span>Cetak SP</span>
                                                        </a>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedRecord(item);
                                                            setAdminNotes(
                                                                item.status === "pending"
                                                                    ? ""
                                                                    : item.notes !== "-"
                                                                    ? item.notes
                                                                    : ""
                                                            );
                                                        }}
                                                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-slate-100 rounded-lg font-medium text-xs transition-colors border border-slate-200 dark:border-neutral-700 inline-flex items-center space-x-1"
                                                    >
                                                        <Eye className="w-3.5 h-3.5" />
                                                        <span>Detail</span>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            {/* Modal Detail Berkas */}
            {selectedRecord && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="detail-modal-title"
                    className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
                    onClick={() => setSelectedRecord(null)}
                >
                    <div
                        className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl max-w-xl w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-6 shadow-xl relative my-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            aria-label="Tutup modal"
                            onClick={() => setSelectedRecord(null)}
                            className="absolute top-3 right-3 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="mb-4 pr-10">
                            <h3 id="detail-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                                Berkas {selectedRecord.id}
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                                {selectedRecord.location} - {selectedRecord.date} {selectedRecord.time}
                            </p>
                        </div>

                        {/* Snapshot Bukti */}
                        <div className="bg-neutral-950 rounded-lg p-2 text-center border border-neutral-800 mb-4">
                            <div className="aspect-video w-full bg-neutral-900 rounded flex flex-col items-center justify-center text-slate-300 border border-neutral-800 relative overflow-hidden">
                                {selectedRecord.evidence_image_url ? (
                                    <>
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={selectedRecord.evidence_image_url}
                                            alt="Bukti Pelanggaran"
                                            className="w-full h-full object-contain bg-black"
                                        />
                                        <a
                                            href={selectedRecord.evidence_image_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="absolute bottom-2 right-2 min-h-[34px] px-2.5 py-1 bg-black/85 hover:bg-black text-white text-[11px] rounded inline-flex items-center space-x-1"
                                        >
                                            <ExternalLink className="w-3 h-3" />
                                            <span>Lihat Penuh</span>
                                        </a>
                                    </>
                                ) : (
                                    <>
                                        <Building2 className="w-10 h-10 mb-2 text-slate-400" />
                                        <span className="text-xs font-mono text-slate-300">
                                            {selectedRecord.camera}
                                        </span>
                                    </>
                                )}
                                <div className="absolute top-2 left-2 bg-black/85 px-2 py-0.5 rounded text-[11px] font-mono text-emerald-300">
                                    {selectedRecord.time}
                                </div>
                            </div>
                        </div>

                        {/* Rincian Berkas */}
                        <div className="space-y-2 text-xs border-t border-slate-100 dark:border-neutral-800 pt-3">
                            <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4 py-1.5 border-b border-slate-100 dark:border-neutral-800/60">
                                <span className="text-slate-600 dark:text-slate-300">Pelanggar:</span>
                                <span className="font-semibold text-slate-900 dark:text-white sm:text-right">
                                    {selectedRecord.studentName} ({selectedRecord.studentId})
                                    {selectedRecord.studentDepartment ? ` - ${selectedRecord.studentDepartment}` : ""}
                                </span>
                            </div>
                            <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4 py-1.5 border-b border-slate-100 dark:border-neutral-800/60">
                                <span className="text-slate-600 dark:text-slate-300">Status:</span>
                                <span
                                    className={`font-semibold ${
                                        isVerified(selectedRecord.status)
                                            ? "text-emerald-700 dark:text-emerald-400"
                                            : selectedRecord.status === "pending"
                                            ? "text-amber-700 dark:text-amber-400"
                                            : "text-slate-700 dark:text-slate-300"
                                    }`}
                                >
                                    {selectedRecord.statusLabel}
                                </span>
                            </div>
                            {selectedRecord.verifiedBy && (
                                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4 py-1.5 border-b border-slate-100 dark:border-neutral-800/60">
                                    <span className="text-slate-600 dark:text-slate-300">Diverifikasi Oleh:</span>
                                    <span className="font-medium text-slate-900 dark:text-white">
                                        {selectedRecord.verifiedBy}
                                    </span>
                                </div>
                            )}

                            {selectedRecord.sp_number && (
                                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4 py-1.5 border-b border-slate-100 dark:border-neutral-800/60">
                                    <span className="text-slate-600 dark:text-slate-300">Nomor SP:</span>
                                    <span className="font-mono font-bold text-blue-700 dark:text-blue-400">
                                        {selectedRecord.sp_number}
                                    </span>
                                </div>
                            )}

                            {isVerified(selectedRecord.status) && (
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2.5 bg-blue-50/70 dark:bg-blue-950/30 px-3 rounded-lg my-1.5 border border-blue-200 dark:border-blue-900/60">
                                    <div className="flex items-center space-x-2">
                                        <FileText className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                                        <div>
                                            <p className="font-semibold text-slate-900 dark:text-slate-100 text-xs">
                                                Surat Peringatan Resmi
                                            </p>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-300">
                                                Dokumen FST UIN Jakarta
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <a
                                            href={`/api/violations/sp-preview?id=${selectedRecord.id}&print=1`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="min-h-[38px] inline-flex items-center justify-center space-x-1.5 px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-semibold transition-colors shrink-0"
                                        >
                                            <Printer className="w-3.5 h-3.5" />
                                            <span>Cetak PDF</span>
                                        </a>
                                        <a
                                            href={`/api/violations/sp-preview?id=${selectedRecord.id}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="min-h-[38px] inline-flex items-center justify-center space-x-1 px-3 py-1.5 bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-neutral-700 rounded-lg text-xs font-medium transition-colors shrink-0"
                                        >
                                            <Eye className="w-3.5 h-3.5" />
                                            <span>Lihat</span>
                                        </a>
                                    </div>
                                </div>
                            )}

                            <div className="py-1">
                                <label
                                    htmlFor="admin-notes"
                                    className="text-slate-700 dark:text-slate-200 font-medium block mb-1"
                                >
                                    Catatan
                                </label>
                                {isAdmin && selectedRecord.status === "pending" ? (
                                    <textarea
                                        id="admin-notes"
                                        value={adminNotes}
                                        onChange={(e) => setAdminNotes(e.target.value)}
                                        placeholder="Tulis catatan evaluasi (opsional)..."
                                        rows={3}
                                        className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 text-slate-900 dark:text-white placeholder:text-slate-500 text-xs focus:border-blue-700 resize-none"
                                    />
                                ) : (
                                    <p className="p-2.5 rounded-lg bg-slate-50 dark:bg-neutral-800 text-slate-800 dark:text-slate-200">
                                        {selectedRecord.notes || "-"}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Area Aksi */}
                        <div className="mt-5 pt-3 border-t border-slate-100 dark:border-neutral-800 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2">
                            {isAdmin && selectedRecord.status === "pending" ? (
                                <>
                                    <span className="text-xs text-slate-600 dark:text-slate-300 hidden sm:inline">
                                        Evaluasi Berkas
                                    </span>
                                    <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                                        <button
                                            type="button"
                                            disabled={isVerifyingSp}
                                            onClick={() => handleVerifyAction(selectedRecord, "reject")}
                                            className="min-h-[44px] px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 disabled:opacity-50 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors"
                                        >
                                            Tolak
                                        </button>
                                        <button
                                            type="button"
                                            disabled={isVerifyingSp}
                                            onClick={() => handleVerifyAction(selectedRecord, "acc")}
                                            className="min-h-[44px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center space-x-1.5"
                                        >
                                            {isVerifyingSp && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                            <span>{isVerifyingSp ? "Memproses..." : "ACC Pelanggaran"}</span>
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <div className="w-full flex justify-end">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedRecord(null)}
                                        className="min-h-[44px] w-full sm:w-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors"
                                    >
                                        Tutup
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Input Pelanggaran Manual (Staff) */}
            {isStaff && isManualModalOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="manual-modal-title"
                    className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
                    onClick={() => !isSubmitting && handleCloseModal()}
                >
                    <div
                        className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-6 shadow-xl relative my-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            aria-label="Tutup modal"
                            disabled={isSubmitting}
                            onClick={handleCloseModal}
                            className="absolute top-3 right-3 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="mb-4 pr-10">
                            <h3 id="manual-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                                Tambah Laporan Manual
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                                Catat temuan pelanggaran langsung di lokasi.
                            </p>
                        </div>

                        {manualFormError && (
                            <div
                                role="alert"
                                className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-900 dark:text-rose-200 text-xs flex items-start space-x-2"
                            >
                                <AlertCircle className="w-4 h-4 shrink-0 text-rose-700 dark:text-rose-400 mt-0.5" />
                                <span>{manualFormError}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmitManual} className="space-y-4 text-xs">
                            <div className="space-y-3 bg-slate-50 dark:bg-neutral-800/60 p-3.5 rounded-lg border border-slate-200 dark:border-neutral-700">
                                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                    <User className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                                    <span>Identitas Mahasiswa</span>
                                </span>

                                <div className="relative">
                                    <label htmlFor="manual-nim" className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1">
                                        NIM Mahasiswa
                                    </label>
                                    <input
                                        id="manual-nim"
                                        type="text"
                                        value={formNIM}
                                        onChange={(e) => handleSearchMahasiswa(e.target.value)}
                                        placeholder="Ketik NIM untuk mencari..."
                                        className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-neutral-900 border border-slate-300 dark:border-neutral-700 rounded-lg focus:border-blue-700 text-slate-900 dark:text-white text-xs"
                                    />
                                    {isSearchingStudent && (
                                        <div className="absolute right-3 top-9">
                                            <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-500" />
                                        </div>
                                    )}

                                    {studentSuggestions.length > 0 && (
                                        <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 rounded-lg shadow-lg z-20 max-h-44 overflow-y-auto">
                                            {studentSuggestions.map((s, idx) => (
                                                <button
                                                    key={s.student_id || s.nim || idx}
                                                    type="button"
                                                    onClick={() => handleSelectStudent(s)}
                                                    className="w-full min-h-[44px] text-left px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 border-b border-slate-100 dark:border-neutral-700/60 last:border-b-0 transition-colors"
                                                >
                                                    <p className="font-semibold text-slate-900 dark:text-white">
                                                        {s.full_name || s.nama_lengkap}
                                                    </p>
                                                    <p className="text-[11px] text-slate-600 dark:text-slate-300 font-mono">
                                                        NIM: {s.student_id || s.nim} - {s.department || s.jurusan}
                                                    </p>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="manual-name" className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1">
                                        Nama Lengkap <span className="text-rose-600">*</span>
                                    </label>
                                    <input
                                        id="manual-name"
                                        type="text"
                                        required
                                        value={formStudentName}
                                        onChange={(e) => setFormStudentName(e.target.value)}
                                        placeholder="Nama mahasiswa"
                                        className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-neutral-900 border border-slate-300 dark:border-neutral-700 rounded-lg focus:border-blue-700 text-slate-900 dark:text-white text-xs"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="manual-dept" className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1">
                                        Program Studi
                                    </label>
                                    <input
                                        id="manual-dept"
                                        type="text"
                                        value={formDepartment}
                                        onChange={(e) => setFormDepartment(e.target.value)}
                                        placeholder="Contoh: Teknik Informatika"
                                        className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-neutral-900 border border-slate-300 dark:border-neutral-700 rounded-lg focus:border-blue-700 text-slate-900 dark:text-white text-xs"
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="manual-location" className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                                    <span>
                                        Lokasi Kejadian <span className="text-rose-600">*</span>
                                    </span>
                                </label>
                                <select
                                    id="manual-location"
                                    value={formLocationOption}
                                    onChange={(e) => setFormLocationOption(e.target.value)}
                                    className="w-full min-h-[42px] px-3 py-2 bg-white dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg focus:border-blue-700 text-slate-900 dark:text-white text-xs"
                                >
                                    {PREDEFINED_LOCATIONS.map((loc) => (
                                        <option key={loc} value={loc}>
                                            {loc}
                                        </option>
                                    ))}
                                </select>

                                {formLocationOption === "Lainnya (Tulis Manual)" && (
                                    <input
                                        type="text"
                                        required
                                        value={formCustomLocation}
                                        onChange={(e) => setFormCustomLocation(e.target.value)}
                                        placeholder="Tuliskan nama area atau lokasi..."
                                        className="w-full min-h-[42px] mt-2 px-3 py-2 bg-white dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg focus:border-blue-700 text-slate-900 dark:text-white text-xs"
                                    />
                                )}
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1">
                                        <Camera className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                                        <span>
                                            Foto Bukti <span className="text-rose-600">*</span>
                                        </span>
                                    </span>
                                    <span className="text-[11px] text-slate-600 dark:text-slate-300">
                                        Maksimal 1 foto
                                    </span>
                                </div>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    capture="environment"
                                    onChange={handleFileChange}
                                    className="hidden"
                                />

                                {isCameraActive ? (
                                    <div className="border border-slate-200 dark:border-neutral-700 rounded-lg p-3 bg-neutral-950 text-center space-y-3">
                                        <div className="relative aspect-video w-full max-h-60 rounded overflow-hidden bg-black flex items-center justify-center">
                                            <video
                                                ref={videoRef}
                                                autoPlay
                                                playsInline
                                                muted
                                                className="w-full h-full object-cover"
                                            />
                                        </div>

                                        <div className="flex items-center justify-center gap-2">
                                            <button
                                                type="button"
                                                onClick={stopCamera}
                                                className="min-h-[44px] px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-slate-200 text-xs rounded-lg transition-colors"
                                            >
                                                Tutup Kamera
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleCapturePhoto}
                                                className="min-h-[44px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg inline-flex items-center space-x-1.5"
                                            >
                                                <Camera className="w-4 h-4" />
                                                <span>Ambil Foto</span>
                                            </button>
                                        </div>
                                    </div>
                                ) : formImagePreview ? (
                                    <div className="border border-slate-200 dark:border-neutral-700 rounded-lg p-3 bg-slate-50 dark:bg-neutral-800/40 space-y-2.5">
                                        <div className="relative max-h-48 rounded overflow-hidden border border-slate-200 dark:border-neutral-700 bg-black flex items-center justify-center">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={formImagePreview}
                                                alt="Foto Bukti Terpilih"
                                                className="max-h-48 w-auto object-contain"
                                            />
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 pt-1">
                                            <span className="truncate max-w-[180px] font-mono text-[11px]">
                                                {formImageFile?.name || "bukti_foto.jpg"}
                                            </span>
                                            <div className="flex items-center space-x-3">
                                                <button
                                                    type="button"
                                                    onClick={startCamera}
                                                    className="min-h-[36px] inline-flex items-center space-x-1 text-blue-700 dark:text-blue-400 font-semibold"
                                                >
                                                    <RefreshCw className="w-3.5 h-3.5" />
                                                    <span>Ambil Ulang</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={handleRemovePhoto}
                                                    className="min-h-[36px] inline-flex items-center space-x-1 text-rose-700 dark:text-rose-400 font-semibold"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                    <span>Hapus</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="border-2 border-dashed border-slate-300 dark:border-neutral-700 rounded-lg p-4 text-center bg-slate-50 dark:bg-neutral-800/40 space-y-3">
                                        <div className="flex flex-col items-center justify-center">
                                            <Camera className="w-8 h-8 text-slate-600 dark:text-slate-300 mb-1" />
                                            <p className="text-xs text-slate-800 dark:text-slate-200 font-medium">
                                                Ambil foto langsung atau pilih gambar
                                            </p>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                                                Format JPG atau PNG
                                            </p>
                                        </div>

                                        {cameraError && (
                                            <div className="flex items-center justify-center space-x-1.5 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 p-2 rounded">
                                                <AlertCircle className="w-4 h-4 shrink-0" />
                                                <span>{cameraError}</span>
                                            </div>
                                        )}

                                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 pt-1">
                                            <button
                                                type="button"
                                                onClick={startCamera}
                                                className="min-h-[44px] px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-semibold inline-flex items-center justify-center space-x-1.5 transition-colors"
                                            >
                                                <Camera className="w-4 h-4" />
                                                <span>Buka Kamera</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => fileInputRef.current?.click()}
                                                className="min-h-[44px] px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-slate-900 dark:text-slate-100 rounded-lg text-xs font-semibold inline-flex items-center justify-center space-x-1.5 transition-colors"
                                            >
                                                <UploadCloud className="w-4 h-4" />
                                                <span>Pilih File</span>
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div>
                                <label htmlFor="manual-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-1">
                                    <FileText className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                                    <span>Keterangan</span>
                                </label>
                                <textarea
                                    id="manual-notes"
                                    rows={2}
                                    value={formNotes}
                                    onChange={(e) => setFormNotes(e.target.value)}
                                    placeholder="Keterangan singkat temuan..."
                                    className="w-full px-3 py-2 bg-white dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg focus:border-blue-700 text-slate-900 dark:text-white text-xs resize-none"
                                />
                            </div>

                            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                                <button
                                    type="button"
                                    disabled={isSubmitting}
                                    onClick={handleCloseModal}
                                    className="min-h-[44px] px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-slate-200 rounded-lg font-medium text-xs transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="min-h-[44px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold text-xs transition-colors inline-flex items-center justify-center space-x-1.5 disabled:opacity-50"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>{uploadProgressText || "Menyimpan..."}</span>
                                        </>
                                    ) : (
                                        <>
                                            <Check className="w-4 h-4" />
                                            <span>Simpan Laporan</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
