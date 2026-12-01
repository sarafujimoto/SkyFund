"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveCapture, type SaveResult } from "@/app/capture/actions";
import { AIRPORTS } from "@/config/airports";
import { FLIGHT_BOOKING } from "@/config/booking-links";
import { parsePage, type PageCapture } from "@/lib/capture/parse";
import { CABIN_LABELS, type Cabin } from "@/lib/types";
import { LAUNCH_KEY } from "./SearchLauncher";

// Flow: the bookmarklet (run on an airline results page) opens this page and
// sends it the page text with postMessage. If the airline page blocks that,
// the bookmarklet also copied the text, so pasting here works too.


type Row = { include: boolean; cabin: Cabin | ""; points: string; fees: string; stops: string; snippet: string };
type Context = { program: string; origin: string; destination: string; date: string };

const CABINS = Object.keys(CABIN_LABELS) as Cabin[];
const input = "rounded-md border border-slate-300 bg-white px-2 py-1 text-sm";

function bookmarkletCode(appOrigin: string) {
  const code = `(()=>{const A=${JSON.stringify(appOrigin)};const d={skyfund:1,url:location.href,title:document.title,text:document.body.innerText.slice(0,300000)};try{navigator.clipboard.writeText(JSON.stringify(d))}catch(e){}const w=window.open(A+"/capture","skyfund-capture");const h=e=>{if(e.origin===A&&e.data==="skyfund-ready"&&w){w.postMessage(d,A);removeEventListener("message",h)}};addEventListener("message",h)})()`;
  return "javascript:" + encodeURIComponent(code);
}

function readLaunch(): Partial<Context> {
  try {
    return JSON.parse(localStorage.getItem(LAUNCH_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function CaptureClient() {
  const bookmarklet = useRef<HTMLAnchorElement>(null);
  const [page, setPage] = useState<PageCapture>();
  const [ctx, setCtx] = useState<Context>({ program: "", origin: "", destination: "", date: "" });
  const [rows, setRows] = useState<Row[]>([]);
  const [none, setNone] = useState<Cabin[]>([]);
  const [feeCurrency, setFeeCurrency] = useState<string>();
  const [result, setResult] = useState<SaveResult>();
  const [pending, startTransition] = useTransition();

  function load(p: PageCapture) {
    const parsed = parsePage(p);
    const launch = readLaunch();
    setPage(p);
    setResult(undefined);
    setNone([]);
    setFeeCurrency(parsed.feeCurrency);
    setCtx({
      program: parsed.program ?? launch.program ?? "",
      origin: parsed.origin ?? launch.origin ?? "",
      destination: parsed.destination ?? launch.destination ?? "",
      date: parsed.date ?? launch.date ?? "",
    });
    setRows(
      parsed.candidates.map((c) => ({
        include: !!c.cabin,
        cabin: c.cabin ?? "",
        points: String(c.points),
        fees: c.fees === undefined ? "" : String(c.fees),
        stops: c.stops === undefined ? "" : String(c.stops),
        snippet: c.snippet,
      })),
    );
  }

  useEffect(() => {
    // React blocks javascript: URLs in JSX, so set the bookmarklet's href directly.
    bookmarklet.current?.setAttribute("href", bookmarkletCode(window.location.origin));

    const onMessage = (e: MessageEvent) => {
      const d = e.data;
      if (d && d.skyfund === 1 && typeof d.text === "string") load({ url: String(d.url), title: String(d.title), text: d.text });
    };
    const onPaste = (e: ClipboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea, select")) return;
      const text = e.clipboardData?.getData("text") ?? "";
      if (!text) return;
      try {
        const d = JSON.parse(text);
        if (d.skyfund === 1) return load({ url: String(d.url), title: String(d.title), text: String(d.text) });
      } catch {}
      load({ url: "", title: "Pasted text", text });
    };
    window.addEventListener("message", onMessage);
    document.addEventListener("paste", onPaste);
    window.opener?.postMessage("skyfund-ready", "*"); // tell the bookmarklet we're ready
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("paste", onPaste);
    };
  }, []);

  const setRow = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  function save() {
    if (!page) return;
    const selected = rows.filter((r) => r.include);
    startTransition(async () => {
      setResult(
        await saveCapture({
          page,
          ...ctx,
          rows: selected.map((r) => ({
            cabin: r.cabin as Cabin,
            points: Number(r.points),
            fees: r.fees === "" ? undefined : Number(r.fees),
            stops: r.stops === "" ? undefined : Number(r.stops),
          })),
          none,
        }),
      );
    });
  }

  return (
    <div className="space-y-4">
      {/* Install */}
      <section className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700">
        <p>
          Drag this to your bookmarks bar:{" "}
          <a ref={bookmarklet} className="rounded-md bg-sky-600 px-2.5 py-1 font-medium text-white" onClick={(e) => e.preventDefault()}>
            Save to SkyFund
          </a>
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Search award flights on a program&apos;s site (use the links on the search page), then click the bookmark on the
          results page. This page opens with what it found for you to check. If nothing shows up, click here and press ⌘V.
        </p>
      </section>

      {!page && <p className="text-sm text-slate-500">Waiting for a results page…</p>}

      {page && (
        <section className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 text-sm">
          <div className="text-xs text-slate-500">
            From <span className="font-medium text-slate-700">{page.title || "page"}</span>
            {page.url && <> · {(() => { try { return new URL(page.url).hostname; } catch { return page.url; } })()}</>}
            {" "}· {rows.length} prices found
          </div>

          {/* Search context */}
          <div className="flex flex-wrap items-center gap-2">
            <select value={ctx.program} onChange={(e) => setCtx({ ...ctx, program: e.target.value })} className={input}>
              <option value="">Program…</option>
              {Object.keys(FLIGHT_BOOKING).map((p) => <option key={p}>{p}</option>)}
            </select>
            <select value={ctx.origin} onChange={(e) => setCtx({ ...ctx, origin: e.target.value })} className={input}>
              <option value="">From…</option>
              {Object.keys(AIRPORTS).map((a) => <option key={a}>{a}</option>)}
            </select>
            <span className="text-slate-400">→</span>
            <select value={ctx.destination} onChange={(e) => setCtx({ ...ctx, destination: e.target.value })} className={input}>
              <option value="">To…</option>
              {Object.keys(AIRPORTS).map((a) => <option key={a}>{a}</option>)}
            </select>
            <input type="date" value={ctx.date} onChange={(e) => setCtx({ ...ctx, date: e.target.value })} className={input} />
          </div>
          {feeCurrency && (
            <p className="text-xs text-amber-700">Fees on this page look like {feeCurrency}. Enter them in USD before saving.</p>
          )}

          {/* Found prices */}
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr>
                <th className="w-8"></th>
                <th>Cabin</th>
                <th>Points</th>
                <th>Fees (USD)</th>
                <th>Stops</th>
                <th className="hidden md:table-cell">Found in</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className={`border-t border-slate-100 ${r.include ? "" : "opacity-50"}`}>
                  <td><input type="checkbox" checked={r.include} onChange={(e) => setRow(i, { include: e.target.checked })} /></td>
                  <td className="py-1">
                    <select value={r.cabin} onChange={(e) => setRow(i, { cabin: e.target.value as Cabin })} className={input}>
                      <option value="">?</option>
                      {CABINS.map((c) => <option key={c} value={c}>{CABIN_LABELS[c]}</option>)}
                    </select>
                  </td>
                  <td><input value={r.points} onChange={(e) => setRow(i, { points: e.target.value })} className={`${input} w-24`} inputMode="numeric" /></td>
                  <td><input value={r.fees} onChange={(e) => setRow(i, { fees: e.target.value })} className={`${input} w-20`} inputMode="decimal" /></td>
                  <td><input value={r.stops} onChange={(e) => setRow(i, { stops: e.target.value })} className={`${input} w-12`} inputMode="numeric" /></td>
                  <td className="hidden max-w-xs truncate text-xs text-slate-400 md:table-cell" title={r.snippet}>{r.snippet}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            type="button"
            onClick={() => setRows((rs) => [...rs, { include: true, cabin: "", points: "", fees: "", stops: "", snippet: "Added by hand" }])}
            className="text-xs text-sky-700 underline"
          >
            + Add a row by hand
          </button>

          {/* No award space */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span>Searched, but no award space in:</span>
            {CABINS.map((c) => (
              <label key={c} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={none.includes(c)}
                  onChange={(e) => setNone((n) => (e.target.checked ? [...n, c] : n.filter((x) => x !== c)))}
                />
                {CABIN_LABELS[c]}
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={save}
              disabled={pending}
              className="rounded-md bg-slate-900 px-3 py-1.5 font-medium text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {pending ? "Saving…" : "Save results"}
            </button>
            {result?.ok === false && <span className="text-red-700">{result.error}</span>}
            {result?.ok && (
              <span className="text-emerald-700">
                Saved {result.saved}.{" "}
                <Link href={result.searchUrl} className="underline">See it in search →</Link>
              </span>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
