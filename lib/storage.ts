import { createClient } from "@/lib/supabase/client";

export const PRODUCT_STORAGE_BUCKET = "product-images";

/**
 * Uploads an image file to Supabase Storage bucket `product-images`.
 * Returns the public URL of the uploaded image.
 */
export async function uploadProductImage(file: File): Promise<string> {
  const supabase = createClient();
  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }

  // Create clean, unique filename
  const cleanBase = file.name.toLowerCase().replace(/[^a-z0-9.]/g, "-");
  const ext = cleanBase.split(".").pop() || "jpg";
  const uniqueName = `prod-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;

  const { data, error } = await supabase.storage
    .from(PRODUCT_STORAGE_BUCKET)
    .upload(uniqueName, file, {
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    console.error("Supabase Storage Upload Error:", error);
    throw new Error(error.message || "Failed to upload image to Supabase Storage");
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(PRODUCT_STORAGE_BUCKET).getPublicUrl(data.path);

  return publicUrl;
}
