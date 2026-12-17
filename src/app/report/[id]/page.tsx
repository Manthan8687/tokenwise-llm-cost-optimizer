
import { notFound } from "next/navigation";
import type { Report } from "@/lib/types";
import SharedReportClient from "./SharedReportClient";

export default async function SharedReport({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) notFound();

  const r = await fetch(
    `${url}/rest/v1/reports?id=eq.${encodeURIComponent(id)}&select=report`,
    {
      headers: {
        apikey: key,
        ...(key.startsWith("sb_secret_")
          ? {}
          : { Authorization: `Bearer ${key}` }),
      },
      cache: "no-store",
    }
  );

  if (!r.ok) notFound();

  const rows: { report: Report }[] = await r.json();

  if (!rows?.[0]?.report) notFound();

  return <SharedReportClient report={rows[0].report} />;
}
