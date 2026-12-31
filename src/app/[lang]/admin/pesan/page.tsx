import { ReadToggle } from "@/components/admin-forms";
import { getLocale } from "@/i18n/server";
import { requireDesk } from "@/lib/auth";
import { all } from "@/lib/db";

type Message = { id: number; name: string; email: string; subject: string; body: string; created_at: number; read_at: number | null };

export default async function AdminMessages() {
  const { lang, t, dateTime } = await getLocale();
  const { demo } = await requireDesk(lang);
  const messages = await all<Message>("SELECT * FROM messages WHERE demo IS ? ORDER BY read_at IS NOT NULL, created_at DESC LIMIT 200", [demo]);
  return (
    <>
      <h1 className="title-section">{t("Pesan masuk", "Messages")}</h1>
      {messages.length === 0 && <p className="mt-6 rounded-2xl bg-white p-6 text-slate">{t("Belum ada pesan dari halaman Kontak.", "No messages from the Contact page yet.")}</p>}
      <ul className="mt-6 grid gap-3">
        {messages.map((m) => (
          <li key={m.id} className={`grid items-start gap-x-8 gap-y-3 rounded-2xl p-4 sm:p-7 md:grid-cols-[minmax(0,1fr)_auto] md:gap-y-4 ${m.read_at ? "ring-1 ring-rule ring-inset" : "bg-white"}`}>
            <div className="min-w-0">
              <h2 className={`flex items-center gap-2.5 text-lg md:text-xl ${m.read_at ? "font-normal" : "font-bold"}`}>{!m.read_at && <span className="size-2.5 shrink-0 rounded-full bg-red"><span className="sr-only">{t("Belum dibaca", "Unread")}</span></span>}{m.subject}</h2>
              <p className="mt-1 break-words text-slate">{m.name}, <a href={`mailto:${m.email}`} className="link">{m.email}</a>, {dateTime(m.created_at)}</p>
            </div>
            <p className="max-w-[75ch] min-w-0 break-words whitespace-pre-line md:col-span-2">{m.body}</p>
            <div className="md:col-start-2 md:row-start-1"><ReadToggle id={m.id} read={m.read_at !== null} /></div>
          </li>
        ))}
      </ul>
    </>
  );
}
