"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
    Video,
    UserPlus,
    Users,
    Save,
    CheckCircle2,
    AlertCircle,
    Loader2,
    Plus,
    Trash2,
    Edit3,
    RefreshCw,
    Eye,
    EyeOff,
    Search,
    Database,
    Radio,
    Tag,
    X,
    ShieldAlert,
    Server,
} from "lucide-react";
import { getGroupBadgeColor } from "@/utils/colors";

interface UserItem {
    id: string;
    username: string;
    role: string;
    name: string;
    created_at: string;
}

export interface StreamItem {
    id: number | string;
    label: string;
    location_group: string;
    ip_address: string;
    port: number;
    username_rtsp: string;
    password_rtsp: string;
    server_id?: number | string | null;
    server_name?: string;
    server_base_url?: string;
    created_at?: string;
    updated_at?: string;
}

interface StreamingServerItem {
    id: number | string;
    name: string;
    base_url: string;
    created_at?: string;
}

interface GroupItem {
    id: number | string;
    name: string;
}

export default function SettingsPage() {
    const router = useRouter();

    const [currentUser, setCurrentUser] = useState<{ id: string; username: string; role: string; name?: string } | null>(null);
    const [activeTab, setActiveTab] = useState<"cctv_crud" | "servers" | "users">("cctv_crud");

    // State Daftar Kamera
    const [streams, setStreams] = useState<StreamItem[]>([]);
    const [loadingStreams, setLoadingStreams] = useState(true);
    const [dbTableMissing, setDbTableMissing] = useState(false);
    const [streamSearch, setStreamSearch] = useState("");
    const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>("all");
    const [revealedPasswords, setRevealedPasswords] = useState<Record<string | number, boolean>>({});
    const [isSyncing, setIsSyncing] = useState(false);

    // Toast Notification
    const [alertToast, setAlertToast] = useState<{
        type: "success" | "error" | "info";
        title: string;
        message: string;
    } | null>(null);

    const showAlert = (type: "success" | "error" | "info", message: string, title?: string) => {
        const defaultTitle = type === "success" ? "Berhasil" : type === "error" ? "Terjadi Kesalahan" : "Informasi";
        setAlertToast({
            type,
            title: title || defaultTitle,
            message,
        });
    };

    useEffect(() => {
        if (!alertToast) return;
        const timer = setTimeout(() => {
            setAlertToast(null);
        }, 5000);
        return () => clearTimeout(timer);
    }, [alertToast]);

    // Streaming Servers State
    const [servers, setServers] = useState<StreamingServerItem[]>([]);
    const [loadingServers, setLoadingServers] = useState(true);
    const [isServerModalOpen, setIsServerModalOpen] = useState(false);
    const [serverModalMode, setServerModalMode] = useState<"add" | "edit">("add");
    const [serverForm, setServerForm] = useState({
        id: undefined as number | string | undefined,
        name: "",
        base_url: "",
    });
    const [serverSubmitting, setServerSubmitting] = useState(false);
    const [serverModalError, setServerModalError] = useState<string | null>(null);
    const [deleteServerTarget, setDeleteServerTarget] = useState<StreamingServerItem | null>(null);
    const [isDeletingServer, setIsDeletingServer] = useState(false);
    const [deleteServerError, setDeleteServerError] = useState<string | null>(null);

    // Grouping Lokasi State
    const [groups, setGroups] = useState<GroupItem[]>([
        { id: 1, name: "Lantai 5 Gedung PLT" },
        { id: 2, name: "Lantai 6 Gedung PLT" },
    ]);
    const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
    const [newGroupName, setNewGroupName] = useState("");
    const [groupSubmitting, setGroupSubmitting] = useState(false);
    const [groupModalMsg, setGroupModalMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

    // Modal Form Kamera (Tambah & Edit)
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<"add" | "edit">("add");
    const [formSubmitting, setFormSubmitting] = useState(false);
    const [showFormPassword, setShowFormPassword] = useState(false);
    const [cameraModalError, setCameraModalError] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        id: undefined as number | string | undefined,
        label: "",
        ip_address: "",
        port: 554,
        username_rtsp: "",
        password_rtsp: "",
        location_group: "Lantai 5 Gedung PLT",
        server_id: "" as string | number,
    });

    // Modal Konfirmasi Hapus Kamera
    const [deleteTarget, setDeleteTarget] = useState<StreamItem | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteModalError, setDeleteModalError] = useState<string | null>(null);

    // Manajemen Pengguna
    const [users, setUsers] = useState<UserItem[]>([]);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [userForm, setUserForm] = useState({
        username: "",
        password: "",
        name: "",
        role: "admin",
    });
    const [userSubmitting, setUserSubmitting] = useState(false);
    const [userMessage, setUserMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

    // Tutup modal dengan Escape (R-32)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                if (deleteServerTarget) {
                    setDeleteServerTarget(null);
                    setDeleteServerError(null);
                } else if (isServerModalOpen) {
                    setIsServerModalOpen(false);
                    setServerModalError(null);
                } else if (deleteTarget) {
                    setDeleteTarget(null);
                    setDeleteModalError(null);
                } else if (isGroupModalOpen) {
                    setIsGroupModalOpen(false);
                    setGroupModalMsg(null);
                } else if (isModalOpen) {
                    setIsModalOpen(false);
                    setCameraModalError(null);
                }
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [deleteServerTarget, isServerModalOpen, deleteTarget, isGroupModalOpen, isModalOpen]);

    // Cek sesi Superadmin
    useEffect(() => {
        fetch("/api/auth/me")
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (data?.authenticated && data?.user) {
                    setCurrentUser(data.user);
                    if (data.user.role === "superadmin") {
                        setActiveTab("cctv_crud");
                    } else {
                        router.replace("/");
                    }
                } else {
                    router.replace("/login");
                }
            })
            .catch(() => {});
    }, [router]);

    const loadServers = async () => {
        setLoadingServers(true);
        try {
            const res = await fetch("/api/streaming/servers");
            const data = await res.json();
            if (res.ok && data.success && Array.isArray(data.servers)) {
                setServers(data.servers);
            }
        } catch {
            showAlert("error", "Gagal memuat daftar streaming server.");
        } finally {
            setLoadingServers(false);
        }
    };

    const loadGroups = async () => {
        try {
            const res = await fetch("/api/streaming/groups");
            const data = await res.json();
            if (res.ok && data.success && Array.isArray(data.groups)) {
                setGroups(data.groups);
            }
        } catch {
            // fallback
        }
    };

    const loadStreams = async () => {
        setLoadingStreams(true);
        try {
            const res = await fetch("/api/streaming");
            const data = await res.json();
            if (res.ok && data.success && Array.isArray(data.streams)) {
                setStreams(data.streams);
                setDbTableMissing(Boolean(data.db_table_missing));
            } else if (data.message) {
                showAlert("error", data.message);
            }
        } catch {
            showAlert("error", "Gagal memuat daftar kamera dari server.");
        } finally {
            setLoadingStreams(false);
        }
    };

    const loadUsers = async () => {
        setLoadingUsers(true);
        try {
            const res = await fetch("/api/users");
            const data = await res.json();
            if (res.ok && data.success && Array.isArray(data.users)) {
                setUsers(data.users);
            }
        } catch {
            // fallback
        } finally {
            setLoadingUsers(false);
        }
    };

    useEffect(() => {
        let isMounted = true;

        fetch("/api/streaming/servers")
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (isMounted && data?.success && Array.isArray(data.servers)) {
                    setServers(data.servers);
                }
            })
            .catch(() => {})
            .finally(() => {
                if (isMounted) {
                    setLoadingServers(false);
                }
            });

        fetch("/api/streaming/groups")
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (isMounted && data?.success && Array.isArray(data.groups)) {
                    setGroups(data.groups);
                }
            })
            .catch(() => {});

        fetch("/api/streaming")
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (isMounted && data?.success && Array.isArray(data.streams)) {
                    setStreams(data.streams);
                    setDbTableMissing(Boolean(data.db_table_missing));
                }
            })
            .catch(() => {})
            .finally(() => {
                if (isMounted) {
                    setLoadingStreams(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, []);

    const handleTabChange = (tab: "cctv_crud" | "servers" | "users") => {
        setActiveTab(tab);
        if (tab === "cctv_crud") {
            loadStreams();
            loadServers();
        } else if (tab === "servers") {
            loadServers();
        } else if (tab === "users") {
            loadUsers();
        }
    };

    const handleOpenAddServer = () => {
        setServerModalMode("add");
        setServerModalError(null);
        setServerForm({ id: undefined, name: "", base_url: "" });
        setIsServerModalOpen(true);
    };

    const handleOpenEditServer = (srv: StreamingServerItem) => {
        setServerModalMode("edit");
        setServerModalError(null);
        setServerForm({ id: srv.id, name: srv.name, base_url: srv.base_url });
        setIsServerModalOpen(true);
    };

    const handleSubmitServerForm = async (e: React.FormEvent) => {
        e.preventDefault();
        setServerSubmitting(true);
        setServerModalError(null);

        try {
            const method = serverModalMode === "add" ? "POST" : "PATCH";
            const res = await fetch("/api/streaming/servers", {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(serverForm),
            });
            const data = await res.json();
            if (res.ok && data.success) {
                showAlert("success", data.message || `Streaming server "${serverForm.name}" berhasil disimpan.`);
                setIsServerModalOpen(false);
                loadServers();
                loadStreams();
            } else {
                const errMsg = data.message || "Gagal menyimpan streaming server.";
                setServerModalError(errMsg);
            }
        } catch {
            setServerModalError("Terjadi kesalahan jaringan saat menyimpan streaming server.");
        } finally {
            setServerSubmitting(false);
        }
    };

    const handleConfirmDeleteServer = async () => {
        if (!deleteServerTarget) return;
        setIsDeletingServer(true);
        setDeleteServerError(null);

        try {
            const res = await fetch(`/api/streaming/servers?id=${encodeURIComponent(String(deleteServerTarget.id))}`, {
                method: "DELETE",
            });
            const data = await res.json();
            if (res.ok && data.success) {
                showAlert("success", data.message || `Streaming server "${deleteServerTarget.name}" berhasil dihapus.`);
                setDeleteServerTarget(null);
                loadServers();
            } else {
                setDeleteServerError(data.message || "Gagal menghapus streaming server.");
            }
        } catch {
            setDeleteServerError("Terjadi kesalahan jaringan saat menghapus streaming server.");
        } finally {
            setIsDeletingServer(false);
        }
    };

    const handleOpenAdd = () => {
        setModalMode("add");
        setCameraModalError(null);
        setFormData({
            id: undefined,
            label: "",
            ip_address: "",
            port: 554,
            username_rtsp: "",
            password_rtsp: "",
            location_group: groups[0]?.name || "Lantai 5 Gedung PLT",
            server_id: servers[0]?.id ? String(servers[0].id) : "",
        });
        setIsModalOpen(true);
    };

    const handleOpenEdit = (item: StreamItem) => {
        setModalMode("edit");
        setCameraModalError(null);
        setFormData({
            id: item.id,
            label: item.label,
            ip_address: item.ip_address,
            port: item.port || 554,
            username_rtsp: item.username_rtsp || "",
            password_rtsp: item.password_rtsp || "",
            location_group: item.location_group || "Lantai 5 Gedung PLT",
            server_id: item.server_id ? String(item.server_id) : servers[0]?.id ? String(servers[0].id) : "",
        });
        setIsModalOpen(true);
    };

    const handleSubmitForm = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormSubmitting(true);
        setCameraModalError(null);

        try {
            const method = modalMode === "add" ? "POST" : "PATCH";
            const res = await fetch("/api/streaming", {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });
            const data = await res.json();

            if (res.ok && data.success) {
                showAlert("success", data.message || `Kamera "${formData.label}" berhasil disimpan.`);
                setIsModalOpen(false);
                loadStreams();
            } else {
                const errMsg = data.message || "Gagal menyimpan data kamera.";
                setCameraModalError(errMsg);
                showAlert("error", errMsg);
            }
        } catch {
            const errMsg = "Terjadi kesalahan jaringan saat menyimpan kamera.";
            setCameraModalError(errMsg);
            showAlert("error", errMsg);
        } finally {
            setFormSubmitting(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        setIsDeleting(true);
        setDeleteModalError(null);

        try {
            const res = await fetch(`/api/streaming?id=${deleteTarget.id}&label=${encodeURIComponent(deleteTarget.label)}`, {
                method: "DELETE",
            });
            const data = await res.json();

            if (res.ok && data.success) {
                showAlert("success", data.message || `Kamera "${deleteTarget.label}" berhasil dihapus.`);
                setDeleteTarget(null);
                loadStreams();
            } else {
                const errMsg = data.message || "Gagal menghapus kamera.";
                setDeleteModalError(errMsg);
                showAlert("error", errMsg);
            }
        } catch {
            const errMsg = "Terjadi kesalahan jaringan saat menghapus kamera.";
            setDeleteModalError(errMsg);
            showAlert("error", errMsg);
        } finally {
            setIsDeleting(false);
        }
    };

    const handleSyncStreams = async () => {
        setIsSyncing(true);

        try {
            const res = await fetch("/api/streaming/sync", { method: "POST" });
            const data = await res.json();

            if (res.ok && data.success) {
                showAlert("success", data.message || "Daftar kamera berhasil disinkronkan.");
                loadStreams();
            } else {
                showAlert("error", data.message || "Gagal menyinkronkan daftar kamera.");
            }
        } catch {
            showAlert("error", "Gagal terhubung ke server streaming.");
        } finally {
            setIsSyncing(false);
        }
    };

    const handleAddGroup = async (e: React.FormEvent) => {
        e.preventDefault();
        const cleanName = newGroupName.trim();
        if (!cleanName) {
            setGroupModalMsg({ type: "error", text: "Nama lokasi tidak boleh kosong." });
            return;
        }
        setGroupSubmitting(true);
        setGroupModalMsg(null);

        try {
            const res = await fetch("/api/streaming/groups", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: cleanName }),
            });
            const data = await res.json();
            if (res.ok && data.success) {
                setNewGroupName("");
                loadGroups();
                setGroupModalMsg({ type: "success", text: data.message || `Lokasi "${cleanName}" ditambahkan.` });
            } else {
                setGroupModalMsg({ type: "error", text: data.message || "Gagal menambah lokasi." });
            }
        } catch {
            setGroupModalMsg({ type: "error", text: "Terjadi kesalahan jaringan saat menambah lokasi." });
        } finally {
            setGroupSubmitting(false);
        }
    };

    const handleDeleteGroup = async (groupName: string) => {
        if (!confirm(`Hapus lokasi "${groupName}"?`)) return;
        setGroupModalMsg(null);

        try {
            const res = await fetch(`/api/streaming/groups?name=${encodeURIComponent(groupName)}`, {
                method: "DELETE",
            });
            const data = await res.json();
            if (res.ok && data.success) {
                loadGroups();
                if (selectedGroupFilter === groupName) {
                    setSelectedGroupFilter("all");
                }
                setGroupModalMsg({ type: "success", text: data.message || `Lokasi "${groupName}" dihapus.` });
            } else {
                setGroupModalMsg({ type: "error", text: data.message || "Gagal menghapus lokasi." });
            }
        } catch {
            setGroupModalMsg({ type: "error", text: "Terjadi kesalahan jaringan saat menghapus lokasi." });
        }
    };

    const toggleRevealPassword = (id: string | number) => {
        setRevealedPasswords((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const filteredStreams = streams.filter((item) => {
        const matchesGroup = selectedGroupFilter === "all" || item.location_group === selectedGroupFilter;
        const q = streamSearch.toLowerCase();
        const matchesSearch =
            !streamSearch ||
            item.label.toLowerCase().includes(q) ||
            item.ip_address.toLowerCase().includes(q) ||
            item.location_group.toLowerCase().includes(q);
        return matchesGroup && matchesSearch;
    });

    const isSuperadmin = currentUser?.role === "superadmin";

    const handleCreateUser = async (e: React.FormEvent) => {
        e.preventDefault();
        setUserSubmitting(true);
        setUserMessage(null);

        try {
            const res = await fetch("/api/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(userForm),
            });
            const data = await res.json();

            if (res.ok && data.success) {
                const successMsg = data.message || "Pengguna berhasil ditambahkan.";
                setUserMessage({ type: "success", text: successMsg });
                showAlert("success", successMsg);
                setUserForm({ username: "", password: "", name: "", role: "admin" });
                loadUsers();
            } else {
                const errMsg = data.message || "Gagal menambahkan pengguna.";
                setUserMessage({ type: "error", text: errMsg });
                showAlert("error", errMsg);
            }
        } catch {
            const errMsg = "Terjadi kesalahan jaringan saat menambahkan pengguna.";
            setUserMessage({ type: "error", text: errMsg });
            showAlert("error", errMsg);
        } finally {
            setUserSubmitting(false);
        }
    };

    const handleDeleteUser = async (user: UserItem) => {
        if (!confirm(`Hapus pengguna "${user.name || user.username}"?`)) {
            return;
        }
        setDeletingUserId(user.id);
        setUserMessage(null);

        try {
            const res = await fetch(
                `/api/users?id=${encodeURIComponent(user.id)}&username=${encodeURIComponent(user.username)}`,
                { method: "DELETE" },
            );
            const data = await res.json();

            if (res.ok && data.success) {
                const successMsg = data.message || `Pengguna "${user.name || user.username}" dihapus.`;
                setUserMessage({ type: "success", text: successMsg });
                showAlert("success", successMsg);
                loadUsers();
            } else {
                const errMsg = data.message || "Gagal menghapus pengguna.";
                setUserMessage({ type: "error", text: errMsg });
                showAlert("error", errMsg);
            }
        } catch {
            const errMsg = "Terjadi kesalahan jaringan saat menghapus pengguna.";
            setUserMessage({ type: "error", text: errMsg });
            showAlert("error", errMsg);
        } finally {
            setDeletingUserId(null);
        }
    };

    if (currentUser && currentUser.role !== "superadmin") {
        return (
            <div className="py-20 text-center space-y-3">
                <ShieldAlert className="w-12 h-12 text-rose-600 mx-auto" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Akses Terbatas</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-sm mx-auto">
                    Halaman pengaturan hanya dapat diakses oleh Superadmin.
                </p>
                <div className="pt-2">
                    <Link
                        href="/"
                        className="min-h-[44px] px-4 py-2 bg-blue-700 text-white rounded-lg text-xs font-semibold inline-flex items-center"
                    >
                        Kembali ke Dasbor
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4 sm:space-y-5">
            {/* Toast Notification */}
            {alertToast && (
                <div role="status" className="fixed top-4 right-3 left-3 sm:left-auto sm:right-6 z-[100] sm:max-w-md w-auto">
                    <div
                        className={`p-4 rounded-xl border shadow-xl flex items-start justify-between gap-3 bg-white dark:bg-neutral-900 ${
                            alertToast.type === "success"
                                ? "border-emerald-500 text-slate-900 dark:text-white"
                                : alertToast.type === "error"
                                  ? "border-rose-500 text-slate-900 dark:text-white"
                                  : "border-blue-600 text-slate-900 dark:text-white"
                        }`}
                    >
                        <div className="flex items-start space-x-3">
                            <div
                                className={`p-2 rounded-lg shrink-0 ${
                                    alertToast.type === "success"
                                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                                        : alertToast.type === "error"
                                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400"
                                          : "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400"
                                }`}
                            >
                                {alertToast.type === "success" ? (
                                    <CheckCircle2 className="w-5 h-5" />
                                ) : alertToast.type === "error" ? (
                                    <AlertCircle className="w-5 h-5" />
                                ) : (
                                    <Radio className="w-5 h-5" />
                                )}
                            </div>
                            <div className="space-y-0.5">
                                <h4
                                    className={`text-xs font-bold leading-tight ${
                                        alertToast.type === "success"
                                            ? "text-emerald-800 dark:text-emerald-400"
                                            : alertToast.type === "error"
                                              ? "text-rose-800 dark:text-rose-400"
                                              : "text-blue-800 dark:text-blue-400"
                                    }`}
                                >
                                    {alertToast.title}
                                </h4>
                                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{alertToast.message}</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setAlertToast(null)}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg shrink-0"
                            aria-label="Tutup pemberitahuan"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Header & Tab Navigasi */}
            <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
                <div>
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Pengaturan</h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                        Kelola kamera CCTV, streaming server, lokasi, dan akun pengguna.
                    </p>
                </div>

                <div className="flex items-center overflow-x-auto border-b border-slate-200 dark:border-neutral-800 mt-4 gap-4 text-xs sm:text-sm font-semibold">
                    <button
                        type="button"
                        onClick={() => handleTabChange("cctv_crud")}
                        className={`min-h-[44px] pb-2.5 flex items-center space-x-2 whitespace-nowrap transition-colors border-b-2 -mb-[1px] shrink-0 ${
                            activeTab === "cctv_crud"
                                ? "border-blue-700 text-blue-700 dark:text-blue-400 dark:border-blue-400"
                                : "border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                    >
                        <Radio className="w-4 h-4" />
                        <span>Kamera CCTV</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleTabChange("servers")}
                        className={`min-h-[44px] pb-2.5 flex items-center space-x-2 whitespace-nowrap transition-colors border-b-2 -mb-[1px] shrink-0 ${
                            activeTab === "servers"
                                ? "border-blue-700 text-blue-700 dark:text-blue-400 dark:border-blue-400"
                                : "border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                    >
                        <Server className="w-4 h-4" />
                        <span>Streaming Server</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleTabChange("users")}
                        className={`min-h-[44px] pb-2.5 flex items-center space-x-2 whitespace-nowrap transition-colors border-b-2 -mb-[1px] shrink-0 ${
                            activeTab === "users"
                                ? "border-blue-700 text-blue-700 dark:text-blue-400 dark:border-blue-400"
                                : "border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                    >
                        <Users className="w-4 h-4" />
                        <span>Pengguna</span>
                    </button>
                </div>
            </div>

            {/* TAB KAMERA CCTV */}
            {activeTab === "cctv_crud" && isSuperadmin && (
                <div className="space-y-4">
                    {dbTableMissing && (
                        <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-xs space-y-1.5 text-amber-900 dark:text-amber-200">
                            <div className="flex items-center space-x-2 font-bold">
                                <Database className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                                <span>Penyimpanan Database Belum Aktif</span>
                            </div>
                            <p className="leading-relaxed">
                                Daftar kamera saat ini dimuat langsung dari server streaming. Jalankan skema{" "}
                                <code className="font-mono font-bold">streaming_schema.sql</code> untuk penyimpanan permanen.
                            </p>
                        </div>
                    )}

                    {/* Action Bar & Filter */}
                    <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5 space-y-4">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Daftar Kamera CCTV</h3>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                                    Tambah, ubah, atau kelompokkan kamera berdasarkan lokasi.
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setIsGroupModalOpen(true)}
                                    className="min-h-[44px] px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-slate-100 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center space-x-1.5"
                                >
                                    <Tag className="w-3.5 h-3.5" />
                                    <span>Lokasi ({groups.length})</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleSyncStreams}
                                    disabled={isSyncing}
                                    className="min-h-[44px] px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-slate-100 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center space-x-1.5 disabled:opacity-60"
                                >
                                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                                    <span>{isSyncing ? "Menyinkronkan..." : "Sinkronkan Kamera"}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleOpenAdd}
                                    className="min-h-[44px] px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center space-x-1.5"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>Tambah Kamera</span>
                                </button>
                            </div>
                        </div>

                        {/* Filter Lokasi & Pencarian */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-neutral-800">
                            <div className="flex items-center space-x-2 text-xs overflow-x-auto pb-1 sm:pb-0">
                                <div className="inline-flex bg-slate-100 dark:bg-neutral-800 p-1 rounded-lg border border-slate-200 dark:border-neutral-700">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedGroupFilter("all")}
                                        className={`min-h-[34px] px-3 py-1 rounded text-xs font-medium transition-colors shrink-0 ${
                                            selectedGroupFilter === "all"
                                                ? "bg-white dark:bg-neutral-900 text-slate-900 dark:text-white font-semibold"
                                                : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                                        }`}
                                    >
                                        Semua ({streams.length})
                                    </button>
                                    {groups.map((grp) => (
                                        <button
                                            key={grp.id}
                                            type="button"
                                            onClick={() => setSelectedGroupFilter(grp.name)}
                                            className={`min-h-[34px] px-3 py-1 rounded text-xs font-medium transition-colors shrink-0 ${
                                                selectedGroupFilter === grp.name
                                                    ? "bg-white dark:bg-neutral-900 text-slate-900 dark:text-white font-semibold"
                                                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                                            }`}
                                        >
                                            {grp.name}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="relative w-full sm:w-64 shrink-0">
                                <Search className="w-4 h-4 text-slate-500 dark:text-slate-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    value={streamSearch}
                                    onChange={(e) => setStreamSearch(e.target.value)}
                                    placeholder="Cari nama kamera atau IP..."
                                    aria-label="Cari kamera"
                                    className="w-full min-h-[42px] pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-blue-700"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Daftar Kamera (Reflow Kartu di HP, Tabel di Desktop) */}
                    <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                        {loadingStreams ? (
                            <div className="py-16 text-center text-slate-600 dark:text-slate-300 text-xs">
                                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-700 dark:text-blue-400" />
                                <span>Memuat daftar kamera...</span>
                            </div>
                        ) : filteredStreams.length === 0 ? (
                            <div className="py-16 px-4 text-center text-slate-600 dark:text-slate-300 text-xs space-y-2">
                                <Video className="w-8 h-8 mx-auto text-slate-500 dark:text-slate-400" />
                                <p className="font-semibold text-slate-900 dark:text-white">
                                    {streamSearch
                                        ? "Tidak ada kamera yang cocok dengan pencarian."
                                        : "Belum ada kamera terdaftar."}
                                </p>
                                <p>Tekan Tambah Kamera untuk mendaftarkan kamera baru.</p>
                            </div>
                        ) : (
                            <>
                                {/* Tampilan Kartu Mobile (< md) */}
                                <div className="divide-y divide-slate-200 dark:divide-neutral-800 md:hidden">
                                    {filteredStreams.map((item) => {
                                        const isPassRevealed = Boolean(revealedPasswords[item.id]);
                                        const hasAuth = Boolean(item.username_rtsp);
                                        return (
                                            <div key={item.id} className="p-4 space-y-2.5 text-xs">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="font-bold text-sm text-slate-900 dark:text-white">
                                                            {item.label}
                                                        </p>
                                                        <p className="font-mono text-slate-700 dark:text-slate-300 mt-0.5">
                                                            {item.ip_address}:{item.port || 554}
                                                        </p>
                                                        {item.server_name && (
                                                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                                                                Server: {item.server_name}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <span
                                                        className={`px-2 py-0.5 rounded text-[11px] font-semibold border shrink-0 ${getGroupBadgeColor(
                                                            item.location_group,
                                                        )}`}
                                                    >
                                                        {item.location_group}
                                                    </span>
                                                </div>

                                                <div className="text-xs text-slate-700 dark:text-slate-300">
                                                    {hasAuth ? (
                                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono bg-slate-50 dark:bg-neutral-800/60 px-2.5 py-1.5 rounded-lg">
                                                            <span>User: {item.username_rtsp}</span>
                                                            <div className="flex items-center space-x-1">
                                                                <span>
                                                                    Pass: {isPassRevealed ? item.password_rtsp : "••••••••"}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => toggleRevealPassword(item.id)}
                                                                    className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-slate-600 dark:text-slate-300"
                                                                    aria-label={
                                                                        isPassRevealed ? "Sembunyikan password" : "Lihat password"
                                                                    }
                                                                >
                                                                    {isPassRevealed ? (
                                                                        <EyeOff className="w-3.5 h-3.5" />
                                                                    ) : (
                                                                        <Eye className="w-3.5 h-3.5" />
                                                                    )}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-600 dark:text-slate-300">
                                                            Tanpa autentikasi RTSP
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex items-center justify-end gap-2 pt-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenEdit(item)}
                                                        className="min-h-[40px] px-3 py-1.5 bg-slate-100 dark:bg-neutral-800 text-slate-800 dark:text-slate-100 rounded-lg font-semibold inline-flex items-center space-x-1.5"
                                                    >
                                                        <Edit3 className="w-3.5 h-3.5" />
                                                        <span>Ubah</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteTarget(item)}
                                                        className="min-h-[40px] px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-lg font-semibold inline-flex items-center space-x-1.5"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                        <span>Hapus</span>
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Tampilan Tabel Desktop (>= md) */}
                                <div className="hidden md:block overflow-x-auto">
                                    <table className="w-full text-left text-xs border-collapse">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-neutral-800/80 border-b border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-slate-200 font-semibold">
                                                <th className="py-3 px-4">Nama Kamera</th>
                                                <th className="py-3 px-4">Alamat IP & Port</th>
                                                <th className="py-3 px-4">Akses RTSP</th>
                                                <th className="py-3 px-4">Streaming Server</th>
                                                <th className="py-3 px-4">Lokasi</th>
                                                <th className="py-3 px-4 text-right">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                                            {filteredStreams.map((item) => {
                                                const isPassRevealed = Boolean(revealedPasswords[item.id]);
                                                const hasAuth = Boolean(item.username_rtsp);

                                                return (
                                                    <tr
                                                        key={item.id}
                                                        className="hover:bg-slate-50/70 dark:hover:bg-neutral-800/50 transition-colors"
                                                    >
                                                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                                                            {item.label}
                                                        </td>

                                                        <td className="py-3 px-4">
                                                            <div className="font-mono text-slate-900 dark:text-slate-100 font-semibold">
                                                                {item.ip_address}
                                                            </div>
                                                            <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                                                                Port {item.port || 554}
                                                            </div>
                                                        </td>

                                                        <td className="py-3 px-4">
                                                            {hasAuth ? (
                                                                <div className="space-y-0.5 font-mono text-slate-800 dark:text-slate-200">
                                                                    <div>
                                                                        <span className="text-slate-600 dark:text-slate-300">
                                                                            user:{" "}
                                                                        </span>
                                                                        <span className="font-semibold">
                                                                            {item.username_rtsp}
                                                                        </span>
                                                                    </div>
                                                                    <div className="flex items-center space-x-1.5">
                                                                        <span className="text-slate-600 dark:text-slate-300">
                                                                            pass:
                                                                        </span>
                                                                        <span>
                                                                            {isPassRevealed ? item.password_rtsp : "••••••••"}
                                                                        </span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => toggleRevealPassword(item.id)}
                                                                            className="p-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded"
                                                                            aria-label={
                                                                                isPassRevealed
                                                                                    ? "Sembunyikan password"
                                                                                    : "Lihat password"
                                                                            }
                                                                        >
                                                                            {isPassRevealed ? (
                                                                                <EyeOff className="w-3.5 h-3.5" />
                                                                            ) : (
                                                                                <Eye className="w-3.5 h-3.5" />
                                                                            )}
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <span className="inline-block px-2 py-0.5 rounded text-[11px] bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-slate-300">
                                                                    Tanpa autentikasi
                                                                </span>
                                                            )}
                                                        </td>

                                                        <td className="py-3 px-4">
                                                            <div className="font-medium text-slate-900 dark:text-slate-100">
                                                                {item.server_name || "Default"}
                                                            </div>
                                                            {item.server_base_url && (
                                                                <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate max-w-[200px]">
                                                                    {item.server_base_url}
                                                                </div>
                                                            )}
                                                        </td>

                                                        <td className="py-3 px-4">
                                                            <span
                                                                className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-semibold border ${getGroupBadgeColor(
                                                                    item.location_group,
                                                                )}`}
                                                            >
                                                                {item.location_group}
                                                            </span>
                                                        </td>

                                                        <td className="py-3 px-4 text-right">
                                                            <div className="flex items-center justify-end space-x-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleOpenEdit(item)}
                                                                    className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors"
                                                                    title="Ubah kamera"
                                                                    aria-label={`Ubah ${item.label}`}
                                                                >
                                                                    <Edit3 className="w-4 h-4" />
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => setDeleteTarget(item)}
                                                                    className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                                                                    title="Hapus kamera"
                                                                    aria-label={`Hapus ${item.label}`}
                                                                >
                                                                    <Trash2 className="w-4 h-4" />
                                                                </button>
                                                            </div>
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
            )}

            {/* MODAL FORM TAMBAH / EDIT KAMERA */}
            {isModalOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="camera-modal-title"
                    className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
                    onClick={() => setIsModalOpen(false)}
                >
                    <div
                        className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-5 shadow-xl space-y-4 my-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
                            <div className="flex items-center space-x-2">
                                <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-blue-700 dark:text-blue-400">
                                    <Video className="w-4 h-4" />
                                </div>
                                <h3 id="camera-modal-title" className="font-bold text-slate-900 dark:text-white text-sm">
                                    {modalMode === "add" ? "Tambah Kamera Baru" : `Ubah Kamera: ${formData.label}`}
                                </h3>
                            </div>
                            <button
                                type="button"
                                aria-label="Tutup modal kamera"
                                onClick={() => setIsModalOpen(false)}
                                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {cameraModalError && (
                            <div
                                role="alert"
                                className="p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-800 dark:text-rose-200 text-xs flex items-start justify-between gap-2"
                            >
                                <div className="flex items-start space-x-2">
                                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-700 dark:text-rose-400 mt-0.5" />
                                    <span className="font-medium leading-relaxed">{cameraModalError}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setCameraModalError(null)}
                                    className="text-slate-600 dark:text-slate-300 p-1"
                                    aria-label="Tutup pesan error"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}

                        <form onSubmit={handleSubmitForm} autoComplete="off" className="space-y-3.5 text-xs">
                            <div className="space-y-1">
                                <label htmlFor="cam-label" className="font-semibold text-slate-800 dark:text-slate-200 block">
                                    Nama Kamera <span className="text-rose-600">*</span>
                                </label>
                                <input
                                    id="cam-label"
                                    type="text"
                                    value={formData.label}
                                    onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                                    placeholder="Contoh: Lab Riset Lt 5"
                                    required
                                    autoFocus
                                    autoComplete="off"
                                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white focus:border-blue-700"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="sm:col-span-2 space-y-1">
                                    <label htmlFor="cam-ip" className="font-semibold text-slate-800 dark:text-slate-200 block">
                                        Alamat IP CCTV <span className="text-rose-600">*</span>
                                    </label>
                                    <input
                                        id="cam-ip"
                                        type="text"
                                        value={formData.ip_address}
                                        onChange={(e) => setFormData({ ...formData, ip_address: e.target.value })}
                                        placeholder="172.20.32.44"
                                        required
                                        autoComplete="off"
                                        className="w-full min-h-[42px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white font-mono focus:border-blue-700"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label htmlFor="cam-port" className="font-semibold text-slate-800 dark:text-slate-200 block">
                                        Port RTSP
                                    </label>
                                    <input
                                        id="cam-port"
                                        type="number"
                                        value={formData.port}
                                        onChange={(e) => setFormData({ ...formData, port: parseInt(e.target.value, 10) || 554 })}
                                        placeholder="554"
                                        autoComplete="off"
                                        className="w-full min-h-[42px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white font-mono focus:border-blue-700"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label htmlFor="cam-user" className="font-semibold text-slate-800 dark:text-slate-200 block">
                                        Username RTSP{" "}
                                        <span className="text-slate-600 dark:text-slate-300 font-normal">(Opsional)</span>
                                    </label>
                                    <input
                                        id="cam-user"
                                        type="text"
                                        name={`cam_user_field_${modalMode}`}
                                        value={formData.username_rtsp}
                                        onChange={(e) => setFormData({ ...formData, username_rtsp: e.target.value })}
                                        autoComplete="off"
                                        spellCheck={false}
                                        className="w-full min-h-[42px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white font-mono focus:border-blue-700"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label htmlFor="cam-pass" className="font-semibold text-slate-800 dark:text-slate-200 block">
                                        Password RTSP{" "}
                                        <span className="text-slate-600 dark:text-slate-300 font-normal">(Opsional)</span>
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="cam-pass"
                                            type={showFormPassword ? "text" : "password"}
                                            name={`cam_pwd_field_${modalMode}`}
                                            value={formData.password_rtsp}
                                            onChange={(e) => setFormData({ ...formData, password_rtsp: e.target.value })}
                                            autoComplete="new-password"
                                            className="w-full min-h-[42px] pl-3 pr-11 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white font-mono focus:border-blue-700"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowFormPassword(!showFormPassword)}
                                            aria-label={showFormPassword ? "Sembunyikan password" : "Lihat password"}
                                            className="absolute inset-y-0 right-0 min-w-[40px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                                        >
                                            {showFormPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <label htmlFor="cam-server" className="font-semibold text-slate-800 dark:text-slate-200">
                                        Streaming Server <span className="text-rose-600">*</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsModalOpen(false);
                                            handleTabChange("servers");
                                        }}
                                        className="text-blue-700 dark:text-blue-400 hover:underline text-xs font-semibold flex items-center space-x-1 py-1"
                                    >
                                        <Server className="w-3.5 h-3.5" />
                                        <span>Kelola Server</span>
                                    </button>
                                </div>
                                <select
                                    id="cam-server"
                                    required={servers.length > 0}
                                    value={String(formData.server_id)}
                                    onChange={(e) => setFormData({ ...formData, server_id: e.target.value })}
                                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white focus:border-blue-700"
                                >
                                    {servers.length === 0 ? (
                                        <option value="">Belum ada streaming server</option>
                                    ) : (
                                        servers.map((srv) => (
                                            <option key={srv.id} value={String(srv.id)}>
                                                {srv.name} ({srv.base_url})
                                            </option>
                                        ))
                                    )}
                                </select>
                            </div>

                            <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <label htmlFor="cam-group" className="font-semibold text-slate-800 dark:text-slate-200">
                                        Lokasi
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setIsGroupModalOpen(true)}
                                        className="text-blue-700 dark:text-blue-400 hover:underline text-xs font-semibold flex items-center space-x-1 py-1"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>Kelola Lokasi</span>
                                    </button>
                                </div>
                                <select
                                    id="cam-group"
                                    value={formData.location_group}
                                    onChange={(e) => setFormData({ ...formData, location_group: e.target.value })}
                                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white focus:border-blue-700"
                                >
                                    {groups.map((grp) => (
                                        <option key={grp.id} value={grp.name}>
                                            {grp.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-neutral-800">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="min-h-[44px] px-4 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg font-medium transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={formSubmitting}
                                    className="min-h-[44px] px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold flex items-center justify-center space-x-1.5 transition-colors disabled:opacity-60"
                                >
                                    {formSubmitting ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>Menyimpan...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-4 h-4" />
                                            <span>{modalMode === "add" ? "Simpan Kamera" : "Simpan Perubahan"}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL KELOLA LOKASI */}
            {isGroupModalOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="group-modal-title"
                    className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
                    onClick={() => {
                        setIsGroupModalOpen(false);
                        setGroupModalMsg(null);
                    }}
                >
                    <div
                        className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-5 shadow-xl space-y-4 my-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
                            <div className="flex items-center space-x-2">
                                <Tag className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                                <h3 id="group-modal-title" className="font-bold text-slate-900 dark:text-white text-sm">
                                    Kelola Lokasi Kamera
                                </h3>
                            </div>
                            <button
                                type="button"
                                aria-label="Tutup modal lokasi"
                                onClick={() => {
                                    setIsGroupModalOpen(false);
                                    setGroupModalMsg(null);
                                }}
                                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {groupModalMsg && (
                            <div
                                role="status"
                                className={`p-3 rounded-lg border text-xs flex items-start justify-between gap-2 ${
                                    groupModalMsg.type === "success"
                                        ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
                                        : "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200"
                                }`}
                            >
                                <div className="flex items-start space-x-2">
                                    {groupModalMsg.type === "success" ? (
                                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700 dark:text-emerald-400 mt-0.5" />
                                    ) : (
                                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-700 dark:text-rose-400 mt-0.5" />
                                    )}
                                    <span className="font-medium leading-relaxed">{groupModalMsg.text}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setGroupModalMsg(null)}
                                    className="text-slate-600 dark:text-slate-300 p-1"
                                    aria-label="Tutup pesan"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}

                        <form onSubmit={handleAddGroup} className="space-y-2">
                            <label
                                htmlFor="new-group-input"
                                className="text-xs font-semibold text-slate-800 dark:text-slate-200 block"
                            >
                                Tambah Lokasi Baru
                            </label>
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                <input
                                    id="new-group-input"
                                    type="text"
                                    value={newGroupName}
                                    onChange={(e) => setNewGroupName(e.target.value)}
                                    placeholder="Contoh: Gedung Dekanat Lt. 1"
                                    className="flex-1 min-h-[42px] px-3 py-2 text-xs bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white focus:border-blue-700"
                                    required
                                />
                                <button
                                    type="submit"
                                    disabled={groupSubmitting}
                                    className="min-h-[42px] px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center space-x-1 disabled:opacity-60 shrink-0"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>Tambah</span>
                                </button>
                            </div>
                        </form>

                        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Lokasi Tersedia</p>
                            <div className="space-y-1.5 max-h-52 overflow-y-auto">
                                {groups.map((grp) => {
                                    const isDefault = grp.name === "Lantai 5 Gedung PLT" || grp.name === "Lantai 6 Gedung PLT";
                                    return (
                                        <div
                                            key={grp.id}
                                            className="p-2.5 bg-slate-50 dark:bg-neutral-800 rounded-lg border border-slate-200 dark:border-neutral-700 flex items-center justify-between gap-2 text-xs"
                                        >
                                            <div className="flex items-center space-x-2 min-w-0">
                                                <span className="font-semibold text-slate-900 dark:text-white truncate">
                                                    {grp.name}
                                                </span>
                                                {isDefault && (
                                                    <span className="text-[11px] text-slate-600 dark:text-slate-300 shrink-0">
                                                        (Default)
                                                    </span>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => handleDeleteGroup(grp.name)}
                                                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-rose-700 rounded-lg shrink-0"
                                                title={`Hapus lokasi ${grp.name}`}
                                                aria-label={`Hapus lokasi ${grp.name}`}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="pt-2 flex justify-end border-t border-slate-100 dark:border-neutral-800">
                            <button
                                type="button"
                                onClick={() => setIsGroupModalOpen(false)}
                                className="min-h-[42px] px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-slate-100 rounded-lg text-xs font-semibold transition-colors"
                            >
                                Selesai
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL KONFIRMASI HAPUS KAMERA */}
            {deleteTarget && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="delete-modal-title"
                    className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
                    onClick={() => {
                        setDeleteTarget(null);
                        setDeleteModalError(null);
                    }}
                >
                    <div
                        className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl max-w-sm w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-5 shadow-xl space-y-4 my-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center space-x-3 text-rose-700 dark:text-rose-400">
                            <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center shrink-0">
                                <Trash2 className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 id="delete-modal-title" className="font-bold text-slate-900 dark:text-white text-sm">
                                    Hapus Kamera?
                                </h3>
                                <p className="text-xs text-slate-600 dark:text-slate-300">Tindakan ini tidak dapat dibatalkan.</p>
                            </div>
                        </div>

                        <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                            Kamera <span className="font-bold text-slate-900 dark:text-white">{deleteTarget.label}</span> akan
                            dihapus dari daftar pemantauan.
                        </p>

                        {deleteModalError && (
                            <div
                                role="alert"
                                className="p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-900 dark:text-rose-200 text-xs flex items-start justify-between gap-2"
                            >
                                <div className="flex items-start space-x-2">
                                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-700 dark:text-rose-400 mt-0.5" />
                                    <span className="font-medium leading-relaxed">{deleteModalError}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setDeleteModalError(null)}
                                    className="text-slate-600 dark:text-slate-300 p-1"
                                    aria-label="Tutup error"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}

                        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-neutral-800 text-xs">
                            <button
                                type="button"
                                onClick={() => {
                                    setDeleteTarget(null);
                                    setDeleteModalError(null);
                                }}
                                className="min-h-[44px] px-4 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg font-medium transition-colors"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmDelete}
                                disabled={isDeleting}
                                className="min-h-[44px] px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold flex items-center justify-center space-x-1.5 transition-colors disabled:opacity-60"
                            >
                                {isDeleting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Menghapus...</span>
                                    </>
                                ) : (
                                    <>
                                        <Trash2 className="w-4 h-4" />
                                        <span>Hapus Kamera</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB STREAMING SERVER */}
            {activeTab === "servers" && isSuperadmin && (
                <div className="space-y-4">
                    <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Manajemen Streaming Server</h3>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                                    Atur daftar server beserta URL utama untuk akses streaming kamera.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={handleOpenAddServer}
                                className="min-h-[44px] px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center space-x-1.5"
                            >
                                <Plus className="w-4 h-4" />
                                <span>Tambah Server</span>
                            </button>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                        {loadingServers ? (
                            <div className="py-14 text-center text-slate-600 dark:text-slate-300 text-xs">
                                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-700 dark:text-blue-400" />
                                <span>Memuat daftar streaming server...</span>
                            </div>
                        ) : servers.length === 0 ? (
                            <div className="py-14 px-4 text-center text-slate-600 dark:text-slate-300 text-xs space-y-2">
                                <Server className="w-8 h-8 mx-auto text-slate-500 dark:text-slate-400" />
                                <p className="font-semibold text-slate-900 dark:text-white">
                                    Belum ada streaming server terdaftar.
                                </p>
                                <p>Tekan Tambah Server untuk menambahkan server baru.</p>
                            </div>
                        ) : (
                            <>
                                {/* Tampilan Kartu Mobile (< md) */}
                                <div className="divide-y divide-slate-200 dark:divide-neutral-800 md:hidden">
                                    {servers.map((srv) => (
                                        <div key={srv.id} className="p-4 space-y-2.5 text-xs">
                                            <div>
                                                <p className="font-bold text-sm text-slate-900 dark:text-white">{srv.name}</p>
                                                <p className="font-mono text-slate-700 dark:text-slate-300 mt-0.5 break-all">
                                                    {srv.base_url}
                                                </p>
                                            </div>
                                            <div className="flex items-center justify-end gap-2 pt-1">
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenEditServer(srv)}
                                                    className="min-h-[40px] px-3 py-1.5 bg-slate-100 dark:bg-neutral-800 text-slate-800 dark:text-slate-100 rounded-lg font-semibold inline-flex items-center space-x-1.5"
                                                >
                                                    <Edit3 className="w-3.5 h-3.5" />
                                                    <span>Ubah</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setDeleteServerError(null);
                                                        setDeleteServerTarget(srv);
                                                    }}
                                                    className="min-h-[40px] px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-lg font-semibold inline-flex items-center space-x-1.5"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                    <span>Hapus</span>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Tampilan Tabel Desktop (>= md) */}
                                <div className="hidden md:block overflow-x-auto">
                                    <table className="w-full text-left text-xs border-collapse">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-neutral-800/80 border-b border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-slate-200 font-semibold">
                                                <th className="py-3 px-4">Nama Streaming Server</th>
                                                <th className="py-3 px-4">URL</th>
                                                <th className="py-3 px-4 text-right">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                                            {servers.map((srv) => (
                                                <tr
                                                    key={srv.id}
                                                    className="hover:bg-slate-50/70 dark:hover:bg-neutral-800/50 transition-colors"
                                                >
                                                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                                                        {srv.name}
                                                    </td>
                                                    <td className="py-3.5 px-4 font-mono text-slate-800 dark:text-slate-200">
                                                        {srv.base_url}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-right">
                                                        <div className="flex items-center justify-end space-x-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleOpenEditServer(srv)}
                                                                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors"
                                                                title="Ubah server"
                                                                aria-label={`Ubah ${srv.name}`}
                                                            >
                                                                <Edit3 className="w-4 h-4" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setDeleteServerError(null);
                                                                    setDeleteServerTarget(srv);
                                                                }}
                                                                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                                                                title="Hapus server"
                                                                aria-label={`Hapus ${srv.name}`}
                                                            >
                                                                <Trash2 className="w-4 h-4" />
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
                </div>
            )}

            {/* MODAL TAMBAH / UBAH STREAMING SERVER */}
            {isServerModalOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="server-modal-title"
                    className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
                    onClick={() => setIsServerModalOpen(false)}
                >
                    <div
                        className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-5 shadow-xl space-y-4 my-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
                            <div className="flex items-center space-x-2">
                                <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-blue-700 dark:text-blue-400">
                                    <Server className="w-4 h-4" />
                                </div>
                                <h3 id="server-modal-title" className="font-bold text-slate-900 dark:text-white text-sm">
                                    {serverModalMode === "add" ? "Tambah Streaming Server" : `Ubah Server: ${serverForm.name}`}
                                </h3>
                            </div>
                            <button
                                type="button"
                                aria-label="Tutup modal server"
                                onClick={() => setIsServerModalOpen(false)}
                                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {serverModalError && (
                            <div
                                role="alert"
                                className="p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-800 dark:text-rose-200 text-xs flex items-start justify-between gap-2"
                            >
                                <div className="flex items-start space-x-2">
                                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-700 dark:text-rose-400 mt-0.5" />
                                    <span className="font-medium leading-relaxed">{serverModalError}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setServerModalError(null)}
                                    className="text-slate-600 dark:text-slate-300 p-1"
                                    aria-label="Tutup error"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}

                        <form onSubmit={handleSubmitServerForm} className="space-y-3.5 text-xs">
                            <div className="space-y-1">
                                <label htmlFor="server-name" className="font-semibold text-slate-800 dark:text-slate-200 block">
                                    Nama Streaming Server <span className="text-rose-600">*</span>
                                </label>
                                <input
                                    id="server-name"
                                    type="text"
                                    value={serverForm.name}
                                    onChange={(e) => setServerForm({ ...serverForm, name: e.target.value })}
                                    placeholder="Contoh: Server Utama PLT"
                                    required
                                    autoFocus
                                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white focus:border-blue-700"
                                />
                            </div>

                            <div className="space-y-1">
                                <label htmlFor="server-url" className="font-semibold text-slate-800 dark:text-slate-200 block">
                                    URL <span className="text-rose-600">*</span>
                                </label>
                                <input
                                    id="server-url"
                                    type="url"
                                    value={serverForm.base_url}
                                    onChange={(e) => setServerForm({ ...serverForm, base_url: e.target.value })}
                                    placeholder="https://stream.com"
                                    required
                                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white font-mono focus:border-blue-700"
                                />
                            </div>

                            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-neutral-800">
                                <button
                                    type="button"
                                    onClick={() => setIsServerModalOpen(false)}
                                    className="min-h-[44px] px-4 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg font-medium transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={serverSubmitting}
                                    className="min-h-[44px] px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold flex items-center justify-center space-x-1.5 transition-colors disabled:opacity-60"
                                >
                                    {serverSubmitting ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>Menyimpan...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-4 h-4" />
                                            <span>{serverModalMode === "add" ? "Simpan Server" : "Simpan Perubahan"}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL KONFIRMASI HAPUS STREAMING SERVER */}
            {deleteServerTarget && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="delete-server-title"
                    className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
                    onClick={() => {
                        setDeleteServerTarget(null);
                        setDeleteServerError(null);
                    }}
                >
                    <div
                        className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl max-w-sm w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-5 shadow-xl space-y-4 my-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center space-x-3 text-rose-700 dark:text-rose-400">
                            <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center shrink-0">
                                <Trash2 className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 id="delete-server-title" className="font-bold text-slate-900 dark:text-white text-sm">
                                    Hapus Streaming Server?
                                </h3>
                                <p className="text-xs text-slate-600 dark:text-slate-300">Tindakan ini tidak dapat dibatalkan.</p>
                            </div>
                        </div>

                        <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                            Server <span className="font-bold text-slate-900 dark:text-white">{deleteServerTarget.name}</span> (
                            <span className="font-mono">{deleteServerTarget.base_url}</span>) akan dihapus dari daftar.
                        </p>

                        {deleteServerError && (
                            <div
                                role="alert"
                                className="p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-900 dark:text-rose-200 text-xs flex items-start justify-between gap-2"
                            >
                                <div className="flex items-start space-x-2">
                                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-700 dark:text-rose-400 mt-0.5" />
                                    <span className="font-medium leading-relaxed">{deleteServerError}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setDeleteServerError(null)}
                                    className="text-slate-600 dark:text-slate-300 p-1"
                                    aria-label="Tutup error"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}

                        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-neutral-800 text-xs">
                            <button
                                type="button"
                                onClick={() => {
                                    setDeleteServerTarget(null);
                                    setDeleteServerError(null);
                                }}
                                className="min-h-[44px] px-4 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg font-medium transition-colors"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmDeleteServer}
                                disabled={isDeletingServer}
                                className="min-h-[44px] px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold flex items-center justify-center space-x-1.5 transition-colors disabled:opacity-60"
                            >
                                {isDeletingServer ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Menghapus...</span>
                                    </>
                                ) : (
                                    <>
                                        <Trash2 className="w-4 h-4" />
                                        <span>Hapus Server</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB PENGGUNA */}
            {activeTab === "users" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
                    <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
                        <div className="flex items-center space-x-2 mb-1">
                            <UserPlus className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Tambah Akun</h3>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mb-4">
                            Buat akun baru untuk operator atau administrator.
                        </p>

                        {userMessage && (
                            <div
                                role="status"
                                className={`mb-4 p-3 rounded-lg border text-xs flex items-center space-x-2 ${
                                    userMessage.type === "success"
                                        ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                                        : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200"
                                }`}
                            >
                                {userMessage.type === "success" ? (
                                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                                ) : (
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                )}
                                <span>{userMessage.text}</span>
                            </div>
                        )}

                        <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
                            <div className="space-y-1">
                                <label htmlFor="user-name" className="font-semibold text-slate-800 dark:text-slate-200 block">
                                    Nama Lengkap
                                </label>
                                <input
                                    id="user-name"
                                    type="text"
                                    value={userForm.name}
                                    onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                                    placeholder="Nama lengkap petugas"
                                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white focus:border-blue-700"
                                />
                            </div>

                            <div className="space-y-1">
                                <label htmlFor="user-username" className="font-semibold text-slate-800 dark:text-slate-200 block">
                                    Username
                                </label>
                                <input
                                    id="user-username"
                                    type="text"
                                    value={userForm.username}
                                    onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                                    placeholder="Contoh: laboran-sisdig"
                                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white focus:border-blue-700"
                                    required
                                />
                            </div>

                            <div className="space-y-1">
                                <label htmlFor="user-password" className="font-semibold text-slate-800 dark:text-slate-200 block">
                                    Kata Sandi
                                </label>
                                <input
                                    id="user-password"
                                    type="password"
                                    value={userForm.password}
                                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                                    placeholder="Minimal 6 karakter"
                                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white focus:border-blue-700"
                                    required
                                />
                            </div>

                            <div className="space-y-1">
                                <label htmlFor="user-role" className="font-semibold text-slate-800 dark:text-slate-200 block">
                                    Peran
                                </label>
                                <select
                                    id="user-role"
                                    value={userForm.role}
                                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-slate-900 dark:text-white focus:border-blue-700"
                                >
                                    <option value="admin">Admin (Verifikasi Pelanggaran)</option>
                                    <option value="staff">Staff (Pantau CCTV & Laporan Manual)</option>
                                </select>
                            </div>

                            <button
                                type="submit"
                                disabled={userSubmitting}
                                className="w-full min-h-[44px] py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold flex items-center justify-center space-x-2 transition-colors disabled:opacity-70 mt-2"
                            >
                                {userSubmitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Menyimpan...</span>
                                    </>
                                ) : (
                                    <>
                                        <UserPlus className="w-4 h-4" />
                                        <span>Tambahkan Akun</span>
                                    </>
                                )}
                            </button>
                        </form>
                    </div>

                    <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-4 sm:p-5">
                        <div className="flex items-center justify-between mb-4 gap-2">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Daftar Pengguna</h3>
                                <p className="text-xs text-slate-600 dark:text-slate-300">Akun yang memiliki akses ke sistem.</p>
                            </div>
                            <button
                                type="button"
                                onClick={loadUsers}
                                className="min-h-[36px] px-2.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                            >
                                Muat Ulang
                            </button>
                        </div>

                        {loadingUsers ? (
                            <div className="py-12 text-center text-slate-600 dark:text-slate-300">
                                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-700 dark:text-blue-400" />
                                <span className="text-xs">Memuat daftar pengguna...</span>
                            </div>
                        ) : users.length === 0 ? (
                            <div className="py-8 text-center text-slate-600 dark:text-slate-300 text-xs">
                                Belum ada data pengguna.
                            </div>
                        ) : (
                            <div className="space-y-2.5 max-h-96 overflow-y-auto">
                                {users.map((u) => (
                                    <div
                                        key={u.id}
                                        className="p-3 bg-slate-50 dark:bg-neutral-800/60 border border-slate-200/80 dark:border-neutral-700/60 rounded-lg flex items-center justify-between gap-2 text-xs"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-semibold text-slate-900 dark:text-white truncate">
                                                {u.name || u.username}
                                            </p>
                                            <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate">
                                                @{u.username}
                                            </p>
                                        </div>
                                        <div className="flex items-center space-x-2 shrink-0">
                                            <span
                                                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                                                    u.role === "superadmin"
                                                        ? "bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200"
                                                        : u.role === "admin"
                                                          ? "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200"
                                                          : "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
                                                }`}
                                            >
                                                {u.role}
                                            </span>
                                            {currentUser?.username !== u.username && currentUser?.id !== u.id && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteUser(u)}
                                                    disabled={deletingUserId === u.id}
                                                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors disabled:opacity-50"
                                                    title={`Hapus pengguna ${u.username}`}
                                                    aria-label={`Hapus pengguna ${u.username}`}
                                                >
                                                    {deletingUserId === u.id ? (
                                                        <Loader2 className="w-4 h-4 animate-spin text-rose-700" />
                                                    ) : (
                                                        <Trash2 className="w-4 h-4" />
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
