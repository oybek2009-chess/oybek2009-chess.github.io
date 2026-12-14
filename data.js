const GH = 'https://github.com/oybek2009-chess/';
const PAGES = 'https://oybek2009-chess.github.io/';

export const projects = [
  {
    id: 'shaxmat',
    title: { uz: 'Shaxmat Akademiyasi', en: 'Chess Academy' },
    desc: { uz: "O'zbek tilidagi shaxmat ilovasi: o'ynash va o'rganish.", en: 'A chess app in Uzbek: play and learn.' },
    tags: ['JavaScript', 'PWA'],
    repo: GH + 'shaxmat', live: PAGES + 'shaxmat/', img: 'img/shaxmat.png',
  },
  {
    id: 'alloma',
    title: { uz: 'Alloma', en: 'Alloma' },
    desc: { uz: "O'zbek allomalari, ismlar ma'nosi va xalq maqollari to'plami.", en: 'Uzbek scholars, name meanings and folk proverbs in one place.' },
    tags: ['JavaScript'],
    repo: GH + 'alloma', live: PAGES + 'alloma/', img: 'img/alloma.png',
  },
  {
    id: 'tezyoz',
    title: { uz: 'Tezyoz', en: 'Tezyoz' },
    desc: { uz: "O'zbek va ingliz tillarida yozish tezligi testi.", en: 'Typing speed test in Uzbek and English.' },
    tags: ['JavaScript'],
    repo: GH + 'tezyoz', live: PAGES + 'tezyoz/', img: 'img/tezyoz.png',
  },
  {
    id: 'aktyorni-top',
    title: { uz: 'Aktyorni top!', en: 'Guess the Actor!' },
    desc: { uz: "Rasmga qarab aktyorni topish viktorinasi: Hollywood, o'zbek va xalqaro.", en: 'Guess the actor from a photo: Hollywood, Uzbek and international.' },
    tags: ['JavaScript', "O'yin"],
    repo: GH + 'aktyorni-top', live: PAGES + 'aktyorni-top/', img: 'img/aktyorni-top.png',
  },
  {
    id: 'kunimiz',
    title: { uz: 'Kunimiz', en: 'Kunimiz' },
    desc: { uz: "Vazifalar, odatlar va qaydlar. Ma'lumotlar faqat qurilmangizda saqlanadi.", en: 'Tasks, habits and notes. Your data stays on your device.' },
    tags: ['Next.js', 'PWA'],
    repo: GH + 'kunimiz-app', live: PAGES + 'kunimiz-app/', img: 'img/kunimiz.png',
  },
  {
    id: 'foydali-ilovalar',
    title: { uz: 'Foydali ilovalar', en: 'Handy Apps' },
    desc: { uz: "O'zbek tilidagi 12 ta foydali brauzer ilovasi.", en: '12 handy browser apps in Uzbek.' },
    tags: ['HTML', 'JavaScript'],
    repo: GH + 'foydali-ilovalar', live: PAGES + 'foydali-ilovalar/', img: 'img/foydali-ilovalar.png',
  },
  {
    id: '100-oyin',
    title: { uz: "100 ta o'yin", en: '100 Games' },
    desc: { uz: "Brauzerda o'ynaladigan 100 ta har xil o'yin.", en: '100 different games that run in the browser.' },
    tags: ['JavaScript', "O'yin"],
    repo: GH + '100-oyin', img: 'img/100-oyin.png',
  },
  {
    id: 'gazeta-dokoni',
    title: { uz: "Gazeta do'koni", en: 'Gazeta' },
    desc: { uz: 'Gazeta uslubidagi tezkor yangiliklar sayti.', en: 'A fast, newspaper-style news site.' },
    tags: ['HTML', 'CSS'],
    repo: GH + 'gazeta-dokoni', img: 'img/gazeta-dokoni.png',
  },
];

export const skills = ['JavaScript', 'HTML & CSS', 'PWA', 'TypeScript', 'Next.js', 'NestJS', 'PostgreSQL', 'Telegram botlar', 'Cloudflare Workers', 'Git & GitHub'];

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
    themeLabel: "Mavzuni almashtirish",
    noscript: "Loyihalarni ko'rish uchun JavaScript'ni yoqing.",
    langLabel: 'Switch to English',
    skip: "Asosiy qismga o'tish",
    newTab: 'yangi oynada ochiladi',
    skillsSub: 'Ishlatadigan texnologiyalarim.',
    loadError: "Loyihalarni ko'rsatib bo'lmadi. Barcha kodlar GitHub'da.",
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
    themeLabel: 'Toggle theme',
    noscript: 'Enable JavaScript to see the projects.',
    langLabel: "O'zbek tiliga o'tish",
    skip: 'Skip to content',
    newTab: 'opens in a new tab',
    skillsSub: 'Tools I work with.',
    loadError: 'Could not show the projects. All the code is on GitHub.',
  },
};
