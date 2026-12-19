import { createClient } from "@supabase/supabase-js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    return res.status(200).json({ items: [] });
  }

  try {
    const supabase = createClient(url, key);
    const { data, error } = await supabase
      .from("pengumuman")
      .select("id, judul, isi, badge, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      return res.status(200).json({ items: [] });
    }

    return res.status(200).json({ items: data || [] });
  } catch (_) {
    return res.status(200).json({ items: [] });
  }
}
