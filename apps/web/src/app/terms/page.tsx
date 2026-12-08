import type { Metadata } from "next";
import Link from "next/link";
import { Legal } from "@/components/legal";
import { getTr } from "@/lib/i18n-server";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTr())("Умови користування", "Terms of use") });

export default async function Terms() {
  return (await getTr())(<Ukrainian />, <English />);
}

function Ukrainian() {
  return (
    <Legal title="Умови користування">
      <p>402 це безкоштовна некомерційна браузерна гра. Граючи, ти погоджуєшся з цими умовами.</p>

      <h2>Це гра, а не інструкція</h2>
      <ul>
        <li>Усі заїзди віртуальні. Не влаштовуй перегонів на дорогах загального користування: це небезпечно й незаконно. Для справжніх заїздів є закриті траси.</li>
        <li>Не грай за кермом.</li>
        <li>Глядачі на трасі намальовані, вигадані й повнолітні. Алкоголь і тютюн шкодять здоров&apos;ю, гра їх не рекламує.</li>
      </ul>

      <h2>Точність даних</h2>
      <p>
        Час розгону рахує модель, частина параметрів авто наближена. Рекорди зібрані з відкритих джерел, посилання стоїть
        біля кожного результату. Не спирайся на ці цифри, коли купуєш, ремонтуєш чи тюнінгуєш авто.
      </p>

      <h2>Торгові марки</h2>
      <p>
        Назви марок і моделей належать їхнім власникам і вжиті лише для того, щоб назвати авто. Проєкт не пов&apos;язаний з
        автовиробниками, тюнерами чи видавцями інших ігор, не спонсорований і не схвалений ними.
      </p>

      <h2>Чужі матеріали</h2>
      <p>
        Фото, музика й записи двигунів використані за вільними ліцензіями. Автори, ліцензії та внесені зміни перелічені на
        сторінці <Link href="/credits">Автори</Link>. Ці матеріали можна брати далі лише на умовах їхніх ліцензій.
      </p>

      <h2>Твої треки</h2>
      <p>Файли, додані кнопкою «Свої треки», грають лише у твоєму браузері й нікуди не завантажуються. За право їх слухати відповідаєш ти.</p>

      <h2>Твоя машина на сторінці гравців</h2>
      <p>
        Надсилаючи машину, ти дозволяєш показувати її всім разом з ім&apos;ям та історією. Не пиши чужих персональних даних, образ і реклами.
        Кожну машину ми перевіряємо вручну й можемо відхилити або прибрати.
      </p>

      <h2>Відео фінішу</h2>
      <p>Роликом можна вільно ділитися. Звук моторів у ньому має ліцензії Creative Commons, тож лишай підпис у кадрі.</p>

      <h2>Якщо твій матеріал тут помилково</h2>
      <p>Напиши, який саме матеріал і чому він твій. Ми приберемо його або виправимо підпис.</p>

      <h2>Відповідальність</h2>
      <p>
        Гра надається «як є», без гарантій безперебійної роботи. Наскільки це дозволяє закон, ми не відповідаємо за збитки
        від її використання. Твої права споживача за законом ці умови не обмежують.
      </p>

      <h2>Зміни</h2>
      <p>Умови можуть змінюватися. Дата вгорі показує, коли набула чинності поточна версія.</p>
    </Legal>
  );
}

function English() {
  return (
    <Legal title="Terms of use">
      <p>402 is a free, non-commercial browser game. By playing you accept these terms.</p>

      <h2>This is a game, not a manual</h2>
      <ul>
        <li>All races are virtual. Do not race on public roads: it is dangerous and illegal. Real racing belongs on closed tracks.</li>
        <li>Do not play while driving.</li>
        <li>The spectators are drawn, fictional and adult. Alcohol and tobacco harm your health; the game does not promote them.</li>
      </ul>

      <h2>Accuracy</h2>
      <p>
        Acceleration times come from a model and some car parameters are estimates. Records were collected from public sources,
        linked next to each result. Do not rely on these figures when buying, repairing or tuning a car.
      </p>

      <h2>Trademarks</h2>
      <p>
        Make and model names belong to their owners and are used only to identify the cars. The project is not affiliated with,
        sponsored or endorsed by car makers, tuners or publishers of other games.
      </p>

      <h2>Third-party material</h2>
      <p>
        Photos, music and engine recordings are used under free licences. Authors, licences and changes are listed on
        the <Link href="/credits">Credits</Link> page. You may reuse this material only under its own licence.
      </p>

      <h2>Your tracks</h2>
      <p>Files you add with the “Add your own tracks” button play only in your browser and are not uploaded anywhere. You are responsible for having the right to listen to them.</p>

      <h2>Your car on the players&apos; page</h2>
      <p>
        By sending a car you allow us to show it to everyone with its name and story. Do not include other people&apos;s personal data,
        insults or advertising. We review every car by hand and may reject or remove it.
      </p>

      <h2>Finish video</h2>
      <p>You may share the clip freely. Its engine sounds are under Creative Commons licences, so keep the caption in the frame.</p>

      <h2>If your material is here by mistake</h2>
      <p>Tell us which material it is and why it is yours. We will remove it or correct the credit.</p>

      <h2>Liability</h2>
      <p>
        The game is provided “as is”, with no guarantee of uninterrupted operation. As far as the law allows, we are not liable for
        damage arising from its use. These terms do not limit your statutory consumer rights.
      </p>

      <h2>Changes</h2>
      <p>These terms may change. The date at the top shows when the current version took effect.</p>
    </Legal>
  );
}
