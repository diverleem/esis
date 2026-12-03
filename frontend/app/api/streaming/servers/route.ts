import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/utils/auth";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const DEFAULT_SERVERS = [{ id: 1, name: "Server Utama PLT", base_url: "https://stream.ucim.my.id" }];

function getSupabaseClient() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!supabaseUrl || !supabaseKey) {
        throw new Error("Supabase environment variables are missing.");
    }
    return createClient(supabaseUrl, supabaseKey);
}

function normalizeBaseUrl(rawUrl: string): string | null {
    const trimmed = rawUrl.trim().replace(/\/+$/, "");
    if (!trimmed) return null;
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            return null;
        }
        return trimmed;
    } catch {
        return null;
    }
}

// GET /api/streaming/servers - Mengambil daftar streaming server
export async function GET() {
    try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase
            .from("streaming_servers")
            .select("id, name, base_url, created_at")
            .order("id", { ascending: true });

        if (error) {
            return NextResponse.json({
                success: true,
                servers: DEFAULT_SERVERS,
                is_fallback: true,
            });
        }

        return NextResponse.json({
            success: true,
            servers: data || [],
            is_fallback: false,
        });
    } catch {
        return NextResponse.json({
            success: true,
            servers: DEFAULT_SERVERS,
            is_fallback: true,
        });
    }
}

// POST /api/streaming/servers - Menambah streaming server baru (Superadmin)
export async function POST(request: NextRequest) {
    const token = request.cookies.get("session_token")?.value;
    const session = token ? await verifySession(token) : null;

    if (!session || session.role !== "superadmin") {
        return NextResponse.json(
            { success: false, message: "Akses ditolak. Fitur ini khusus untuk superadmin." },
            { status: 403 },
        );
    }

    try {
        const body = await request.json();
        const rawName = typeof body?.name === "string" ? body.name.trim() : "";
        const rawUrl = typeof body?.base_url === "string" ? body.base_url : "";

        if (!rawName) {
            return NextResponse.json({ success: false, message: "Nama streaming server wajib diisi." }, { status: 400 });
        }

        const cleanUrl = normalizeBaseUrl(rawUrl);
        if (!cleanUrl) {
            return NextResponse.json(
                { success: false, message: "URL streaming tidak valid. Gunakan awalan http:// atau https://." },
                { status: 400 },
            );
        }

        const supabase = getSupabaseClient();

        const { data: existingServer } = await supabase
            .from("streaming_servers")
            .select("id, name")
            .ilike("name", rawName)
            .maybeSingle();

        if (existingServer) {
            return NextResponse.json(
                { success: false, message: `Streaming server "${existingServer.name}" sudah terdaftar.` },
                { status: 400 },
            );
        }

        const { data, error } = await supabase
            .from("streaming_servers")
            .insert({ name: rawName, base_url: cleanUrl })
            .select("id, name, base_url, created_at")
            .single();

        if (error) {
            return NextResponse.json({ success: false, message: error.message }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            message: `Streaming server "${rawName}" berhasil ditambahkan.`,
            server: data,
        });
    } catch (err: unknown) {
        console.error("POST /api/streaming/servers error:", err);
        return NextResponse.json(
            { success: false, message: "Terjadi kesalahan saat menambahkan streaming server." },
            { status: 500 },
        );
    }
}

// PATCH /api/streaming/servers - Mengubah nama atau URL streaming server (Superadmin)
export async function PATCH(request: NextRequest) {
    const token = request.cookies.get("session_token")?.value;
    const session = token ? await verifySession(token) : null;

    if (!session || session.role !== "superadmin") {
        return NextResponse.json(
            { success: false, message: "Akses ditolak. Fitur ini khusus untuk superadmin." },
            { status: 403 },
        );
    }

    try {
        const body = await request.json();
        const id = body?.id;
        const rawName = typeof body?.name === "string" ? body.name.trim() : "";
        const rawUrl = typeof body?.base_url === "string" ? body.base_url : "";

        if (!id) {
            return NextResponse.json({ success: false, message: "ID server wajib disertakan." }, { status: 400 });
        }
        if (!rawName) {
            return NextResponse.json({ success: false, message: "Nama streaming server wajib diisi." }, { status: 400 });
        }

        const cleanUrl = normalizeBaseUrl(rawUrl);
        if (!cleanUrl) {
            return NextResponse.json(
                { success: false, message: "URL tidak valid. Gunakan awalan http:// atau https://." },
                { status: 400 },
            );
        }

        const supabase = getSupabaseClient();
        const { data, error } = await supabase
            .from("streaming_servers")
            .update({ name: rawName, base_url: cleanUrl })
            .eq("id", id)
            .select("id, name, base_url, created_at")
            .single();

        if (error) {
            return NextResponse.json({ success: false, message: error.message }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            message: `Streaming server "${rawName}" berhasil diperbarui.`,
            server: data,
        });
    } catch (err: unknown) {
        console.error("PATCH /api/streaming/servers error:", err);
        return NextResponse.json(
            { success: false, message: "Terjadi kesalahan saat memperbarui streaming server." },
            { status: 500 },
        );
    }
}

// DELETE /api/streaming/servers - Menghapus streaming server (Superadmin)
export async function DELETE(request: NextRequest) {
    const token = request.cookies.get("session_token")?.value;
    const session = token ? await verifySession(token) : null;

    if (!session || session.role !== "superadmin") {
        return NextResponse.json(
            { success: false, message: "Akses ditolak. Fitur ini khusus untuk superadmin." },
            { status: 403 },
        );
    }

    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json({ success: false, message: "ID streaming server wajib disertakan." }, { status: 400 });
        }

        const supabase = getSupabaseClient();

        const { data: targetServer, error: findError } = await supabase
            .from("streaming_servers")
            .select("id, name")
            .eq("id", id)
            .maybeSingle();

        if (findError) {
            return NextResponse.json({ success: false, message: findError.message }, { status: 500 });
        }

        if (!targetServer) {
            return NextResponse.json({ success: false, message: "Streaming server tidak ditemukan." }, { status: 404 });
        }

        // Cek apakah masih ada kamera yang menggunakan streaming server ini
        const { count } = await supabase
            .from("streaming")
            .select("id", { count: "exact", head: true })
            .eq("server_id", targetServer.id);

        if (count && count > 0) {
            return NextResponse.json(
                {
                    success: false,
                    message: `Server "${targetServer.name}" tidak dapat dihapus karena masih dipakai oleh ${count} kamera.`,
                },
                { status: 400 },
            );
        }

        const { error: deleteError } = await supabase.from("streaming_servers").delete().eq("id", targetServer.id);

        if (deleteError) {
            return NextResponse.json({ success: false, message: deleteError.message }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            message: `Streaming server "${targetServer.name}" berhasil dihapus.`,
        });
    } catch (err: unknown) {
        console.error("DELETE /api/streaming/servers error:", err);
        return NextResponse.json(
            { success: false, message: "Terjadi kesalahan saat menghapus streaming server." },
            { status: 500 },
        );
    }
}
