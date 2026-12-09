import type { Metadata } from "next";
import { Legal } from "@/components/legal";
import { getTr } from "@/lib/i18n-server";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTr())("Приватність", "Privacy") });

export default async function Privacy() {
  return (await getTr())(<Ukrainian />, <English />);
}

function Ukrainian() {
  return (
    <Legal title="Приватність">
      <p>Коротко: у грі немає акаунтів, реклами й аналітики. Файли cookie пам&apos;ятають мову, твою машину й останні обрані авто.</p>

      <h2>Що лишається у твоєму браузері</h2>
      <ul>
        <li>Вибір коробки: механіка чи автомат, і чи пройдено заїзд із підказками.</li>
        <li>Твоя машина з «Мого гаража». Вона лежить і в cookie: сервер читає його, щоб одразу показати її в гаражі.</li>
        <li>Останнє обране авто й суперник. Вони лежать і в cookie: сервер читає його, щоб одразу показати ці авто на сторінці заїзду.</li>
        <li>Чи ввімкнене радіо.</li>
        <li>Обрана мова. Вона теж у cookie: сервер читає його, щоб віддати сторінку потрібною мовою.</li>
        <li>Вибір і три спроби в заїзді дня.</li>
        <li>Особисті рекорди на кожному авто й серія днів у «Заїзді дня».</li>
        <li>Останні надіслані виклики, щоб упізнати власне посилання.</li>
      </ul>
      <p>Решта це дані гри в локальному сховищі. Самі вони на сервер не надсилаються, а зникають, коли очистиш дані сайту.</p>

      <p>Посилання-виклик містить авто, реакцію, моменти перемикань, а також вигляд та ім&apos;я твоєї машини, якщо ти їдеш на ній. Його бачать ті, кому ти його надішлеш, і сервер, коли його відкриють.</p>

      <h2>Авто гравців</h2>
      <p>Якщо надіслати машину на сторінку гравців, ми збережемо її вигляд, ім&apos;я, історію й позначку «Їжджу на такій». Після перевірки їх бачать усі. Прибрати машину можна в «Моєму гаражі» з того самого браузера. Відео фінішу створюється у браузері й нікуди не завантажується.</p>

      <h2>Що бачить сервер</h2>
      <p>
        Щоб віддати сторінку, хостинг отримує IP-адресу, тип браузера й адресу сторінки та може недовго зберігати їх у
        технічних журналах. Підстава: законний інтерес у роботі й захисті сайту. Ми не використовуємо ці дані, щоб
        впізнати тебе, і не продаємо їх.
      </p>

      <h2>Чужі сервіси</h2>
      <p>Шрифти, фото, музика й звуки лежать на нашому сайті, тож гра не звертається до сторонніх сервісів. Посилання на джерела ведуть на інші сайти зі своїми правилами.</p>

      <h2>Твої права</h2>
      <p>Ти можеш запитати, які дані про тебе є, попросити їх видалити або поскаржитися до органу захисту даних у своїй країні.</p>
    </Legal>
  );
}

function English() {
  return (
    <Legal title="Privacy">
      <p>In short: the game has no accounts, ads or analytics. Cookies remember the language, your car and the last cars you picked.</p>

      <h2>What stays in your browser</h2>
      <ul>
        <li>Your gearbox choice, manual or automatic, and whether you have done the guided race.</li>
        <li>Your car from My garage. It is also kept in a cookie: the server reads it to show it in the garage straight away.</li>
        <li>The last car and rival you picked. They are also kept in a cookie: the server reads it to show these cars on the race page straight away.</li>
        <li>Whether the radio is on.</li>
        <li>The chosen language. It is also a cookie: the server reads it to send the page in the right language.</li>
        <li>Your pick and three attempts in the race of the day.</li>
        <li>Personal bests for each car and your daily streak.</li>
        <li>The last challenges you sent, to recognise your own link.</li>
      </ul>
      <p>The rest is game data in local storage. It is not sent to the server by itself and disappears when you clear the site data.</p>

      <p>A challenge link contains the car, your reaction, the shift moments, and the look and name of your car if you drive it. It is visible to the people you send it to, and to the server when they open it.</p>

      <h2>Players&apos; cars</h2>
      <p>If you send a car to the players&apos; page, we store its look, name, story and the “I drive one” mark. After a review everyone can see them. You can remove the car in My garage from the same browser. The finish video is made in your browser and is not uploaded anywhere.</p>

      <h2>What the server sees</h2>
      <p>
        To deliver a page, the hosting provider receives your IP address, browser type and the page address, and may keep them briefly
        in technical logs. Legal basis: legitimate interest in running and protecting the site. We do not use this data to
        identify you and do not sell it.
      </p>

      <h2>Third-party services</h2>
      <p>Fonts, photos, music and sounds are hosted on our site, so the game does not contact third-party services. Source links lead to other sites with their own rules.</p>

      <h2>Your rights</h2>
      <p>You can ask what data we hold about you, ask us to delete it, or complain to the data protection authority in your country.</p>
    </Legal>
  );
}
