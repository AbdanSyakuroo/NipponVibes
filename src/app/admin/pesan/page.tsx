import { ReadToggle } from "@/components/admin-forms";
import { requireAdmin } from "@/lib/auth";
import { all } from "@/lib/db";
import { dateTime } from "@/lib/format";

type Message = { id: number; name: string; email: string; subject: string; body: string; created_at: number; read_at: number | null };

export default async function AdminMessages() {
  await requireAdmin();
  const messages = await all<Message>("SELECT * FROM messages ORDER BY read_at IS NOT NULL, created_at DESC LIMIT 200");
  return (
    <>
      <h1 className="title-section">Pesan masuk</h1>
      {messages.length === 0 && <p className="mt-6 rounded-2xl bg-white p-6 text-slate">Belum ada pesan dari halaman Kontak.</p>}
      <ul className="mt-6 grid gap-3">
        {messages.map((m) => (
          <li key={m.id} className={`rounded-2xl p-6 sm:p-7 ${m.read_at ? "ring-1 ring-rule ring-inset" : "bg-white"}`}>
            <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
              <div className="min-w-0">
                <h2 className={`flex items-center gap-2.5 text-xl ${m.read_at ? "font-normal" : "font-bold"}`}>{!m.read_at && <span className="size-2.5 shrink-0 rounded-full bg-red"><span className="sr-only">Belum dibaca</span></span>}{m.subject}</h2>
                <p className="mt-1 break-words text-slate">{m.name}, <a href={`mailto:${m.email}`} className="link">{m.email}</a>, {dateTime(m.created_at)}</p>
              </div>
              <ReadToggle id={m.id} read={m.read_at !== null} />
            </div>
            <p className="mt-4 max-w-[75ch] break-words whitespace-pre-line">{m.body}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
