import type { CatalogCar } from "@402/core";
import { chassis } from "./car";

const LETTERS: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", ґ: "g", д: "d", е: "e", є: "e", ж: "zh", з: "z", и: "i", і: "i", ї: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p",
  р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sh", ь: "", ю: "u", я: "a", э: "e", ы: "i", ъ: "", ё: "e", "'": "", "’": "",
};
/** Народні назви, які транслітерація не вгадає. */
const NAMES: Record<string, string> = {
  бмв: "bmw", бумер: "bmw", беха: "bmw", ауді: "audi", ауди: "audi", фольксваген: "volkswagen", фольц: "volkswagen", тойота: "toyota", мерседес: "mercedes", мерс: "mercedes",
  порше: "porsche", шевроле: "chevrolet", шкода: "skoda", хонда: "honda", цивік: "civic", сівік: "civic", ніссан: "nissan", нісан: "nissan", скайлайн: "skyline", сільвія: "silvia",
  мазда: "mazda", міата: "mx-5", міні: "mini", купер: "cooper", деу: "daewoo", джип: "jeep", черокі: "cherokee", чероки: "cherokee", додж: "dodge", челенджер: "challenger", челленджер: "challenger",
  чарджер: "charger", вайпер: "viper", гадюка: "viper", хеллкет: "hellcat", хелкет: "hellcat", мустанг: "mustang", камаро: "camaro", корвет: "corvette", форд: "ford", фокус: "focus", фієста: "fiesta",
  крайслер: "chrysler", тесла: "tesla", пежо: "peugeot", рено: "renault", меган: "megane", кіа: "kia", стінгер: "stinger", хюндай: "hyundai", хундай: "hyundai", субару: "subaru", імпреза: "impreza",
  міцубісі: "mitsubishi", мітсубісі: "mitsubishi", лансер: "lancer", ево: "evo", пассат: "passat", пасат: "passat", гольф: "golf", артеон: "arteon", супра: "supra", ярис: "yaris", королла: "corolla", камрі: "camry",
  авенсіс: "avensis", октавія: "octavia", альфа: "alfa", джулія: "giulia", тайкан: "taycan", кайман: "cayman", дизель: "diesel", серія: "series", серії: "series", серия: "series", клас: "class", електро: "electric",
};
/** Кирилична «е39» і «м5» на вигляд такі самі, як латинські. */
const LOOKALIKE: Record<string, string> = { а: "a", в: "b", е: "e", к: "k", м: "m", н: "h", о: "o", р: "p", с: "c", т: "t", х: "x", і: "i" };
const swap = (word: string, map: Record<string, string>) => [...word].map((c) => map[c] ?? c).join("");

/** 0 не підходить, 1 частина слова, 2 ціле слово: «м3» це спершу M3, а вже потім M340i. */
export function matcher(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean).map((w) => (/[а-яіїєґё]/.test(w) ? [...new Set([NAMES[w], ...Object.keys(NAMES).filter((n) => w.length > 2 && n.startsWith(w)).map((n) => NAMES[n]), swap(w, LETTERS), swap(w, LOOKALIKE)])].filter(Boolean) : [w]));
  return (c: CatalogCar) => {
    const text = `${c.make} ${c.model} ${c.generation} ${chassis(c)} ${c.name} ${c.engine.name} ${c.engine.fuel}`.toLowerCase();
    if (!words.every((options) => options.some((w) => text.includes(w)))) return 0;
    const whole = text.split(/\s+/);
    return words.every((options) => options.some((w) => whole.includes(w!))) ? 2 : 1;
  };
}
