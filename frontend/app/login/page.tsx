"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { User, Lock, AlertCircle, Loader2, Shield, Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
    const router = useRouter();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg("");
        setIsLoading(true);

        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password }),
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                setErrorMsg(data.message || "Gagal masuk. Periksa nama pengguna dan kata sandi Anda.");
                setIsLoading(false);
                return;
            }

            router.replace("/");
        } catch {
            setErrorMsg("Gagal terhubung ke server. Silakan coba lagi nanti.");
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-dvh w-full flex bg-slate-50 dark:bg-neutral-950 font-sans">
            {/* Sisi Kiri: Identitas Sistem (Desktop) */}
            <div className="hidden lg:flex lg:w-1/2 bg-slate-900 text-white flex-col justify-between p-12 border-r border-slate-800">
                <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-700 flex items-center justify-center text-white">
                        <Shield className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-xl font-extrabold tracking-tight">E.S.I.S</h2>
                        <p className="text-xs text-slate-300">Pusat Laboratorium Terpadu</p>
                    </div>
                </div>

                <div className="max-w-md space-y-4">
                    <h1 className="text-3xl font-extrabold tracking-tight leading-tight text-white">
                        Pengawasan Kawasan Tanpa Rokok Laboratorium Kampus
                    </h1>
                    <p className="text-sm text-slate-300 leading-relaxed">
                        Pemantauan kamera CCTV laboratorium, verifikasi laporan pelanggaran, dan penerbitan surat peringatan dalam
                        satu panel admin.
                    </p>
                </div>

                <div className="text-xs text-slate-300 font-medium">
                    Pusat Laboratorium Terpadu - Akses Petugas dan Administrator
                </div>
            </div>

            {/* Sisi Kanan: Formulir Masuk */}
            <div className="w-full lg:w-1/2 min-h-dvh flex items-center justify-center p-5 sm:p-8 lg:p-10 bg-white dark:bg-neutral-900">
                <div className="w-full max-w-sm space-y-6">
                    {/* Identitas Ringkas di Mobile */}
                    <div className="flex items-center space-x-2.5 lg:hidden">
                        <div className="w-9 h-9 rounded-lg bg-blue-700 flex items-center justify-center text-white">
                            <Shield className="w-4 h-4" />
                        </div>
                        <div>
                            <p className="text-sm font-extrabold text-slate-900 dark:text-white leading-none">E.S.I.S</p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Pusat Laboratorium Terpadu</p>
                        </div>
                    </div>

                    <div>
                        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Masuk ke Sistem</h2>
                        <p className="text-slate-600 dark:text-slate-300 mt-1 text-xs sm:text-sm">
                            Masukkan akun petugas atau administrator laboratorium.
                        </p>
                    </div>

                    {errorMsg && (
                        <div
                            role="alert"
                            className="flex items-start space-x-2 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg text-rose-700 dark:text-rose-300 text-xs"
                        >
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="space-y-4 text-xs sm:text-sm">
                        <div className="space-y-1.5">
                            <label
                                htmlFor="login-username"
                                className="font-semibold text-slate-800 dark:text-slate-200 block text-xs"
                            >
                                Nama Pengguna
                            </label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500 dark:text-slate-300">
                                    <User className="w-4 h-4" />
                                </span>
                                <input
                                    id="login-username"
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="w-full min-h-[44px] pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-sm text-slate-900 dark:text-white focus:border-blue-700 focus:bg-white dark:focus:bg-neutral-800 transition-colors"
                                    placeholder="Nama pengguna"
                                    required
                                    autoFocus
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label
                                htmlFor="login-password"
                                className="font-semibold text-slate-800 dark:text-slate-200 block text-xs"
                            >
                                Kata Sandi
                            </label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500 dark:text-slate-300">
                                    <Lock className="w-4 h-4" />
                                </span>
                                <input
                                    id="login-password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full min-h-[44px] pl-9 pr-12 py-2.5 bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg text-sm text-slate-900 dark:text-white focus:border-blue-700 focus:bg-white dark:focus:bg-neutral-800 transition-colors"
                                    placeholder="Kata sandi"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute inset-y-0 right-0 min-w-[44px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full min-h-[44px] bg-blue-700 hover:bg-blue-800 text-white font-semibold py-2.5 rounded-lg transition-colors flex items-center justify-center space-x-2 disabled:opacity-70 disabled:cursor-not-allowed text-sm mt-2"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>Memverifikasi...</span>
                                </>
                            ) : (
                                <span>Masuk</span>
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
