import { lang } from "next/root-params";
import { locales } from "./locale";
import { asLang } from "./routes";

/** Bahasa halaman yang sedang dibuat, dibaca dari alamatnya. Aksi server dan route handler tidak punya alamat ini, jadi menerima bahasanya sebagai argumen. */
export const getLocale = async () => locales[asLang(await lang())];
