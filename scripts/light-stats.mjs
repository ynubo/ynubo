/* Светлая версия карточки статистики.
   Expressive Profile рисует только stats-dark.svg, хотя README ссылается и на
   светлый файл. Чтобы светлая тема не ломалась, перекрашиваем тёмную карточку
   в те же серые, что и остальные светлые блоки. */
import { readFile, writeFile } from "node:fs/promises";

const SRC = "assets/stats-dark.svg";
const OUT = "assets/stats-light.svg";

const MAP = {
  "#2a2a2a": "#e8e8e8", // плитки
  "#353535": "#ededed", // ячейки календаря
  "#474747": "#d4d4d4", // пунктир будущих дней
  "#868686": "#c9c9c9", // уровень активности 1
  "#b8b8b8": "#a6a6a6", // уровень активности 2
  "#c6c6c6": "#3b3b3b", // подписи
  "#d4d4d4": "#3b3b3b", // иконки
  "#e2e2e2": "#1b1b1b", // числа и заголовок
  "#000000": "#ffffff", // вырезы в иконках
};

const dark = await readFile(SRC, "utf8");

let light = dark
  // фон карточки
  .replace(
    'width="840" height="310" rx="32" fill="#1b1b1b"',
    'width="840" height="310" rx="32" fill="#f3f3f3"',
  )
  // обводка выбранного дня
  .replace('stroke="#ffffff" stroke-width="2"', 'stroke="#1b1b1b" stroke-width="2"');

light = light.replace(/#[0-9a-fA-F]{6}/g, (hex) => MAP[hex.toLowerCase()] ?? hex);

await writeFile(OUT, light);
console.log(`${OUT}: ${dark.length} -> ${light.length} байт`);
