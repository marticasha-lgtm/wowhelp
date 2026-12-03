import { cancel } from './api.js';
import { draw } from './icons.js';
import { SIZE } from './simpool.js';
export const WEB = true, SPEED = SIZE >= 6 ? .25 : .12, stopSim = cancel;
export const OFFLINE = 'Няма връзка със сайта. Провери интернета и опитай пак.', STOPPED = 'Няма връзка със сайта.', NODATA = 'Данните не се заредиха. Провери интернета и презареди страницата.';
export const READING = 'Зареждам билдовете.', COMPARING = 'Пробвам всеки билд';
// the game's own icons; our drawn sign only when the picture does not load
export const iconSrc = x => `https://wow.zamimg.com/images/wow/icons/large/${encodeURIComponent(x.icon)}.jpg`, iconAlt = x => draw(x.icon, x.name);
export const LINKS = c => [['talentsforever.com', `https://talentsforever.com/${c}/builds`], ['wowforever.be', `https://wowforever.be/classes/${c}/`], ['wowforeverbuilds.com', `https://wowforeverbuilds.com/guides/${c}`], ['damagemeters.com', `https://damagemeters.com/forever/builds/${c}`]];
export const HOWWEB = {
  '1.': ['1. Взима истинските таланти', 'Данните са от talentsforever.com и се проверяват автоматично. Те четат файловете на играта и добавят поправките на Blizzard. Датата е горе вдясно.'],
  '3.': ['3. Откъде са билдовете', 'Събира билдове от няколко сайта: точките и реда им, с име на сайта и връзка към страницата. Добавя билдовете на авторите на WoWSims Forever и билдове, които сме сметнали със симулатора.'],
  '4.': ['4. Отхвърля невалидните', 'Всеки билд се пробва в сегашното дърво. Ако Blizzard е сменила нещо и билдът вече не става, той отпада.'],
  '6.': ['6. Нашите билдове и редът по нива', 'Сметнатите тук билдове тръгват от билд на WoWSims. Точките се местят една по една и остава само това, което вдига демиджа повече от случайната грешка. Снаряжението е началното в „Снаряжение“. Ако сайтът дава ред по нива, ползва него. Иначе слага първо основното дърво.'],
  '7.': ['7. Смята демидж за всички класове', 'Ползва WoWSims Forever, безплатен симулатор с отворен код. Той работи в твоя браузър и играе стотици боеве: умения, крит, пропуски, броня, мана и домашни любимци. Първия път се теглят около 7 MB. На телефон е по-бавно.'],
};
