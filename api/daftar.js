import { createClient } from "@supabase/supabase-js";

export const config = {
  api: {
    bodyParser: false, // Diperlukan jika membaca multipart/form-data mentah
  },
};

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Variabel lingkungan SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diatur.");
  }
  return createClient(url, key);
}

// Parser multipart/form-data sederhana menggunakan Web Request API
async function parseMultipart(req) {
  const protocol = req.headers["x-forwarded-proto"] || "http";
  const host = req.headers.host || "localhost:3000";
  const fullUrl = `${protocol}://${host}${req.url}`;

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const bodyBuffer = Buffer.concat(chunks);

  const webReq = new Request(fullUrl, {
    method: req.method,
    headers: req.headers,
    body: req.method === "GET" || req.method === "HEAD" ? undefined : bodyBuffer,
  });

  const formData = await webReq.formData();
  const fields = {};
  let file = null;

  for (const [key, value] of formData.entries()) {
    if (typeof value === "object" && value !== null && "arrayBuffer" in value) {
      file = value;
    } else {
      fields[key] = String(value).trim();
    }
  }

  return { fields, file };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const { fields, file } = await parseMultipart(req);

    const nama_lengkap = fields.nama_lengkap || "";
    const profesi = fields.profesi || "";
    const no_wa = fields.no_wa || "";
    const asal_instansi = fields.asal_instansi || "";

    if (!nama_lengkap || !profesi || !no_wa || !asal_instansi) {
      return res.status(400).json({ message: "Semua kolom wajib diisi." });
    }

    if (!file || file.size === 0) {
      return res.status(400).json({ message: "Bukti screenshot wajib diunggah." });
    }

    if (!file.type.startsWith("image/")) {
      return res.status(400).json({ message: "File bukti harus berupa gambar." });
    }

    const maxSizeBytes = 5 * 1024 * 1024; // 5 MB
    if (file.size > maxSizeBytes) {
      return res.status(400).json({ message: "Ukuran gambar maksimal 5 MB." });
    }

    const supabase = getSupabaseAdmin();
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const filePath = `follow-ig/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from("bukti-follow-ig")
      .upload(filePath, Buffer.from(arrayBuffer), {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Gagal mengunggah bukti: ${uploadError.message}`);
    }

    const { data: publicUrlData } = supabase.storage
      .from("bukti-follow-ig")
      .getPublicUrl(filePath);

    const { error: insertError } = await supabase.from("pendaftar").insert([
      {
        nama_lengkap,
        profesi,
        no_wa,
        asal_instansi,
        screenshot_url: publicUrlData?.publicUrl || filePath,
      },
    ]);

    if (insertError) {
      throw new Error(`Gagal menyimpan data pendaftaran: ${insertError.message}`);
    }

    return res.status(200).json({
      message: "Pendaftaran berhasil",
      telegramUrl: process.env.TELEGRAM_GROUP_URL || "https://t.me/+iO9vq8vfGotlNjY1",
    });
  } catch (err) {
    return res.status(500).json({
      message: err.message || "Terjadi kesalahan pada server.",
    });
  }
}
