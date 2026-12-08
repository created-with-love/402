export type Lang = "uk" | "en";
/** Українська й англійська поруч: tr(...text) бере потрібну. */
export type Text = readonly [uk: string, en: string];
export type Tr = <T>(uk: T, en: T) => T;

export const LANG_COOKIE = "lang";
export const toLang = (value: unknown): Lang | null => (value === "uk" || value === "en" ? value : null);
export const translator = (lang: Lang): Tr => (uk, en) => (lang === "uk" ? uk : en);

/** Українська, якщо вона є серед мов браузера, хай і не перша; решті англійська. */
export const fromBrowser = (accept: string | null): Lang => (/(^|[,\s])uk\b/i.test(accept ?? "") ? "uk" : "en");
