const GH = 'https://github.com/oybek2009-chess/';
const GAME = { uz: "O'yin", en: 'Game' };
const PAGES = 'https://oybek2009-chess.github.io/';

export const projects = [
  {
    id: 'shaxmat',
    title: { uz: 'Shaxmat Akademiyasi', en: 'Chess Academy' },
    desc: { uz: "O'zbek tilidagi shaxmat ilovasi: o'ynash va o'rganish.", en: 'A chess app in Uzbek: play and learn.' },
    tags: ['JavaScript', 'PWA'],
    repo: GH + 'shaxmat', live: PAGES + 'shaxmat/', img: 'img/shaxmat.webp',
  },
  {
    id: 'alloma',
    title: { uz: 'Alloma', en: 'Alloma' },
    desc: { uz: "O'zbek allomalari, ismlar ma'nosi va xalq maqollari to'plami.", en: 'Uzbek scholars, name meanings and folk proverbs in one place.' },
    tags: ['JavaScript'],
    repo: GH + 'alloma', live: PAGES + 'alloma/', img: 'img/alloma.webp',
  },
  {
    id: 'tezyoz',
    title: { uz: 'Tezyoz', en: 'Tezyoz' },
    desc: { uz: "O'zbek va ingliz tillarida yozish tezligi testi.", en: 'Typing speed test in Uzbek and English.' },
    tags: ['JavaScript'],
    repo: GH + 'tezyoz', live: PAGES + 'tezyoz/', img: 'img/tezyoz.webp',
  },
  {
    id: 'aktyorni-top',
    title: { uz: 'Aktyorni top!', en: 'Guess the Actor!' },
    desc: { uz: "Rasmga qarab aktyorni topish viktorinasi: Hollywood, o'zbek va xalqaro.", en: 'Guess the actor from a photo: Hollywood, Uzbek and international.' },
    tags: ['JavaScript', GAME],
    repo: GH + 'aktyorni-top', live: PAGES + 'aktyorni-top/', img: 'img/aktyorni-top.webp',
  },
  {
    id: 'kunimiz',
    title: { uz: 'Kunimiz', en: 'Kunimiz' },
    desc: { uz: "Vazifalar, odatlar va qaydlar. Ma'lumotlar faqat qurilmangizda saqlanadi.", en: 'Tasks, habits and notes. Your data stays on your device.' },
    tags: ['Next.js', 'PWA'],
    repo: GH + 'kunimiz-app', live: PAGES + 'kunimiz-app/', img: 'img/kunimiz.webp',
  },
  {
    id: 'foydali-ilovalar',
    title: { uz: 'Foydali ilovalar', en: 'Handy Apps' },
    desc: { uz: "O'zbek tilidagi 12 ta foydali brauzer ilovasi.", en: '12 handy browser apps in Uzbek.' },
    tags: ['HTML', 'JavaScript'],
    repo: GH + 'foydali-ilovalar', live: PAGES + 'foydali-ilovalar/', img: 'img/foydali-ilovalar.webp',
  },
  {
    id: '100-oyin',
    title: { uz: "100 ta o'yin", en: '100 Games' },
    desc: { uz: "Brauzerda o'ynaladigan 100 ta har xil o'yin.", en: '100 different games that run in the browser.' },
    tags: ['JavaScript', GAME],
    repo: GH + '100-oyin', live: PAGES + '100-oyin/', img: 'img/100-oyin.webp',
  },
  {
    id: 'gazeta-dokoni',
    title: { uz: "Gazeta do'koni", en: 'Gazeta' },
    desc: { uz: 'Gazeta uslubidagi tezkor yangiliklar sayti.', en: 'A fast, newspaper-style news site.' },
    tags: ['HTML', 'CSS'],
    repo: GH + 'gazeta-dokoni', live: PAGES + 'gazeta-dokoni/', img: 'img/gazeta-dokoni.webp',
  },
];

export const skills = ['JavaScript', 'HTML & CSS', 'PWA', 'TypeScript', 'Next.js', 'NestJS', 'PostgreSQL', { uz: 'Telegram botlar', en: 'Telegram bots' }, 'Cloudflare Workers', 'Git & GitHub'];

export const i18n = {
  uz: {
    tagline: "O'zbek tilida ta'lim va o'yin veb-ilovalari yarataman.",
    hello: 'Salom, men',
    seeProjects: "Loyihalarni ko'rish",
    projects: 'Loyihalar',
    projectsSub: "Hammasi bepul, brauzerda ishlaydi va o'zbek tilida.",
    skills: "Ko'nikmalar",
    open: 'Ochish',
    code: 'Kod',
    footer: "Sayt oddiy HTML, CSS va JavaScript'da yozilgan.",
    themeToDark: "Qorong'i mavzuga o'tish",
    themeToLight: "Yorug' mavzuga o'tish",
    langLabel: 'EN: Switch to English',
    skip: "Asosiy qismga o'tish",
    newTab: 'yangi oynada ochiladi',
    skillsSub: 'Ishlatadigan texnologiyalarim.',
    loadError: "Loyihalarni ko'rsatib bo'lmadi. Barcha kodlar GitHub'da.",
    menuOpen: 'Menyuni ochish',
    menuClose: 'Menyuni yopish',
    menuNav: 'Menyu',
  },
  en: {
    tagline: 'I build educational apps and games in Uzbek.',
    hello: "Hi, I'm",
    seeProjects: 'See projects',
    projects: 'Projects',
    projectsSub: 'All free, all in the browser, all in Uzbek.',
    skills: 'Skills',
    open: 'Open',
    code: 'Code',
    footer: 'Built with plain HTML, CSS and JavaScript.',
    themeToDark: 'Switch to dark theme',
    themeToLight: 'Switch to light theme',
    langLabel: "UZ: O'zbek tiliga o'tish",
    skip: 'Skip to content',
    newTab: 'opens in a new tab',
    skillsSub: 'Tools I work with.',
    loadError: 'Could not show the projects. All the code is on GitHub.',
    menuOpen: 'Open menu',
    menuClose: 'Close menu',
    menuNav: 'Menu',
  },
};
