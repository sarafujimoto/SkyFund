import Link from "next/link";
import { CaptureClient } from "@/components/CaptureClient";

export default function CapturePage() {
  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6">
      <header className="flex items-baseline justify-between">
        <h1 className="text-xl font-semibold text-slate-900">Capture award results</h1>
        <Link href="/" className="text-sm text-sky-700 underline">Back to search</Link>
      </header>
      <CaptureClient />
    </main>
  );
}
