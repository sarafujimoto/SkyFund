"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { resolveSearch } from "@/lib/resolve-search";
import { buildTrip } from "@/lib/trip";
import { tripStore } from "@/lib/trips-store";

// No auth: this is a single-user app for now. Add auth before deploying publicly.

export async function saveTrip(formData: FormData) {
  const query = String(formData.get("query") ?? "");
  // Rebuild the trip on the server from the search params instead of trusting posted data.
  const resolved = await resolveSearch(Object.fromEntries(new URLSearchParams(query)));
  if ("error" in resolved) return;
  const summary = buildTrip(resolved);
  if (!summary.dates) return;

  const name = String(formData.get("name") ?? "").trim().slice(0, 100);
  await tripStore.save({
    id: randomUUID(),
    name: name || `${resolved.query.origin} → ${resolved.query.destination}`,
    savedAt: new Date().toISOString(),
    searchUrl: `/?${query}`,
    summary,
  });
  revalidatePath("/trips");
  redirect("/trips");
}

export async function deleteTrip(formData: FormData) {
  await tripStore.remove(String(formData.get("id")));
  revalidatePath("/trips");
}
