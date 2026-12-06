import React from "react";

export const test = () => {
    return <div>test</div>;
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
