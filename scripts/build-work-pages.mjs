/* Собирает страницы просмотра видео public/work/*.html и public/sitemap.xml.
   Тексты проектов берутся из массива `projects` в public/nadina-portfolio.html,
   поэтому править их нужно ТАМ, а потом запустить: node scripts/build-work-pages.mjs
   Здесь лежит только то, чего нет на главной: адреса, даты публикации, ключевой запрос.
   Запускается и сам перед каждой сборкой (prebuild): если у видео чего-то не хватает
   для индексации, сборка останавливается и на сайт остаётся прежняя версия. */
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../public/", import.meta.url));
const SITE = "https://www.inmorphostudio.com";
const UPDATED = "2026-12-20"; // lastmod в sitemap: менять при реальной правке страниц

const home = readFileSync(ROOT + "nadina-portfolio.html", "utf8").replace(/\r\n/g, "\n");
const grab = (name, end) => {
  const start = home.indexOf(`const ${name} = `);
  if (start < 0) throw new Error("не найден " + name);
  const from = start + `const ${name} = `.length;
  const to = home.indexOf("\n" + end + ";", from) + 1 + end.length;
  return new Function("return " + home.slice(from, to))();
};
const projects = grab("projects", "]");
const categories = grab("categories", "}");
const badges = grab("badges", "}");
const homeVideos = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])["@graph"]
  .filter(x => x["@type"] === "VideoObject");

/* query = запрос, по которому страницу должны находить: один на страницу, без повторов.
   type   = подпись с этим запросом, идёт в title, в описание и видна на странице.
   uploadDate = самая ранняя подтверждённая публикация ролика.
   Vimeo: дата загрузки из открытого профиля vimeo.com/inmorphostudio (API отдаёт время США, Восток).
   coffintaxi: на Vimeo его нет, взята дата выхода на этом сайте (деплой 6a91d96). */
const pages = [
  { slug: "le-smoking", video: "le-smoking", project: "le-smoking", ld: "le-smoking", w: 720, h: 540, sec: 61,
    uploadDate: "2026-09-18T10:59:55-04:00", // vimeo.com/1228103341
    query: "ai fashion film", en: { type: "AI Fashion Film" }, ru: { type: "AI-короткометражка о моде" } },
  { slug: "agmes-heart", video: "agmes-heart", project: "agmes", ld: "agmes-heart", w: 480, h: 854, sec: 19,
    uploadDate: "2026-09-02T07:36:14-04:00", // vimeo.com/1223316814
    query: "ai jewelry film", en: { type: "AI Jewelry Film", h1: "AGMES — Heart", format: "Part of a three-part brand video series, 19 seconds",
          lead: "She crosses the desert thirsting for something real and finds a pendant waiting at a hidden spring." },
    ru: { type: "AI-видео о подвеске", h1: "AGMES — Heart", format: "Часть серии из трёх видео для бренда, 19 секунд",
          lead: "Героиня идёт через пустыню в поисках чего-то настоящего и находит подвеску у скрытого источника." } },
  { slug: "agmes-bracelets", video: "agmes-bracelets", project: "agmes", ld: "agmes-bracelets", w: 480, h: 854, sec: 18,
    uploadDate: "2026-09-02T07:30:54-04:00", // vimeo.com/1223315563
    query: "ai jewelry video", en: { type: "AI Jewelry Video", h1: "AGMES — Bracelets", format: "Part of a three-part brand video series, 18 seconds",
          lead: "Wind erases the dunes, while the form of a sculptural silver bracelet remains unchanged." },
    ru: { type: "AI-видео о браслетах", h1: "AGMES — Bracelets", format: "Часть серии из трёх видео для бренда, 18 секунд",
          lead: "Ветер стирает дюны, а форма скульптурного серебряного браслета остаётся неизменной." } },
  { slug: "agmes-earrings", video: "agmes-earrings", project: "agmes", ld: "agmes-earrings", w: 480, h: 854, sec: 15,
    uploadDate: "2026-09-02T08:19:08-04:00", // vimeo.com/1223327493
    query: "ai jewelry ad", en: { type: "AI Jewelry Ad Concept", h1: "AGMES — Earrings", format: "Part of a three-part brand video series, 15 seconds",
          lead: "Light moves on and the shadow fades with it. A pair of silver earrings holds the line the wind erases." },
    ru: { type: "AI-видео о серьгах", h1: "AGMES — Earrings", format: "Часть серии из трёх видео для бренда, 15 секунд",
          lead: "Свет уходит, и вместе с ним тает тень. Серебряные серьги держат линию, которую стирает ветер." } },
  { slug: "mushrooms", video: "mushrooms", project: "mushrooms", ld: "mushrooms", w: 720, h: 1280, sec: 36,
    uploadDate: "2026-06-09T08:44:06-04:00", // vimeo.com/1199747089
    query: "ai short film", en: { type: "AI Short Film About Nature and Jewelry" }, ru: { type: "AI-ролик о природе и украшениях" } },
  { slug: "splendid", video: "hotel-splendid", project: "splendid", ld: "splendid", w: 1612, h: 1080, sec: 14,
    uploadDate: "2026-08-10T08:57:18-04:00", // vimeo.com/1216988999
    query: "ai hotel video", en: { type: "AI Hotel Video" }, ru: { type: "AI-видео отеля" } },
  { slug: "coffin-taxi", video: "coffintaxi", project: "coffintaxi", ld: "coffintaxi", w: 1280, h: 720, sec: 118,
    uploadDate: "2026-11-30T14:16:17+01:00",
    query: "ai animated short film", en: { type: "AI Animated Short Film" }, ru: { type: "анимационная AI-короткометражка" } },
  { slug: "pomegranate", video: "pomegranate", project: "pomegranate", ld: "pomegranate", w: 480, h: 858, sec: 36,
    uploadDate: "2026-06-05T11:19:07-04:00", // vimeo.com/1198801953
    query: "cinematic ai video", en: { type: "Cinematic AI Video" }, ru: { type: "кинематографичное AI-видео" } },
  { slug: "miu-miu", video: "miumiu", project: "miumiu", ld: "miumiu", w: 480, h: 854, sec: 26,
    uploadDate: "2026-06-05T11:38:04-04:00", // vimeo.com/1198807873
    query: "ai fashion video", en: { type: "AI Fashion Video, Backstage" }, ru: { type: "AI-бэкстейдж фешн-съёмки" } },
];

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const jsonLd = o => JSON.stringify(o, null, 2).replace(/</g, "\\u003c");
const upper = s => s[0].toUpperCase() + s.slice(1);
const ui = {
  en: { home: "Home", about: "About", work: "AI Projects", contact: "Contact", task: "The task:", idea: "The idea:", role: "My role:", tools: "Tools", more: "More films", back: "All projects", name: "Nadina Shirina" },
  ru: { home: "Главная", about: "Обо мне", work: "AI-проекты", contact: "Контакты", task: "Задача:", idea: "Идея:", role: "Моя роль:", tools: "Инструменты", more: "Другие видео", back: "Все проекты", name: "Надина Ширина" },
};
const both = f => `<span data-l="en" lang="en">${f("en")}</span><span data-l="ru" lang="ru">${f("ru")}</span>`;
/* описание для поиска: целые предложения, минимум 90 знаков, дальше пока помещаются в 175 */
const meta = text => {
  const parts = text.replace(/<[^>]+>/g, " ").match(/[^.!?]+[.!?]+/g).map(s => s.trim());
  let out = parts[0];
  for (const s of parts.slice(1)) { if (out.length >= 90 && (out + " " + s).length > 175) break; out += " " + s; }
  return out;
};

const problems = [];
const need = (ok, p, text) => { if (!ok) problems.push(`${p}: ${text}`); };
/* видео есть в projects, а страницы нет: без этого новое видео в поиск не попадёт */
for (const pr of projects)
  for (const v of pr.series ? pr.series.map(x => x.id) : pr.video ? [pr.video] : [])
    need(pages.some(p => p.project === pr.id && p.video === v), v, "видео стоит на главной, но для него нет записи в pages (страницы просмотра)");

for (const p of pages) {
  const pr = projects.find(x => x.id === p.project);
  const ld = homeVideos.find(x => x["@id"].endsWith("#video-" + p.ld));
  if (!pr || !ld) throw new Error("нет данных для " + p.slug);
  p.pr = pr; p.ld = ld;
  p.url = `${SITE}/work/${p.slug}`;
  p.poster = ld.thumbnailUrl.replace(SITE, "");
  for (const l of ["en", "ru"]) {
    const t = pr[l];
    p[l].h1 ??= t.title;
    p[l].format ??= t.format;
    /* у серии AGMES последнее предложение общего текста перечисляет все три части, на странице одной части оно лишнее */
    const base = p[l].lead ? t.desc.match(/[^.!?]+[.!?]+/g).slice(0, -1).join("").trim() : t.desc;
    p[l].desc = p[l].lead ? p[l].lead + " " + base : base;
    p[l].title = `${p[l].h1.replace(" — ", " ")}: ${p[l].type} | InMorpho Studio`;
    p[l].meta = meta(upper(p[l].type) + ". " + p[l].desc);
  }
}

/* ===== ПРОВЕРКА ПЕРЕД СБОРКОЙ ===== */
const queries = new Set();
for (const p of pages) {
  const s = p.slug, low = x => x.toLowerCase();
  need(/^[a-z0-9-]+$/.test(s), s, "адрес: только латиница, цифры и дефис");
  need(p.query, s, "не указан ключевой запрос query");
  need(!queries.has(p.query), s, "запрос уже занят другой страницей: " + p.query);
  queries.add(p.query);
  need(p.query && low(p.en.title).includes(p.query), s, "запроса нет в title: " + p.query);
  for (const l of ["en", "ru"]) {
    need(p[l].meta.length >= 70, s, `описание ${l} короче 70 знаков`);
    need(pr_ok(p.pr[l]), s, `не заполнены task / role / footnote (${l})`);
  }
  need(!/—/.test(p.ru.type + p.ru.format + p.ru.desc), s, "длинное тире в русском тексте");
  need(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/.test(p.uploadDate || ""), s, "uploadDate: нужна дата, время и часовой пояс");
  need(new Date(p.uploadDate) <= new Date(), s, "uploadDate в будущем");
  need(p.ld.uploadDate === p.uploadDate, s, "uploadDate в JSON-LD главной другая");
  need(p.ld.url === p.url, s, "url в JSON-LD главной не ведёт на страницу просмотра");
  need(home.includes(`<a href="/work/${s}">`), s, "нет ссылки в подвале главной (.foot-films)");
  need((p.pr.page || "").startsWith("/work/"), s, "у проекта на главной не заполнено поле page");
  const file = `${ROOT}media/work/${p.video}.mp4`;
  need(existsSync(file), s, "нет файла видео " + p.video + ".mp4");
  need(!existsSync(file) || statSync(file).size < 100 * 1024 * 1024, s, "видео больше 100 МБ, GitHub его не примет");
  need(existsSync(ROOT + p.poster.slice(1)), s, "нет обложки " + p.poster);
  /* размеры и длительность сверяются, если на компьютере есть ffprobe (на Vercel его нет) */
  const probe = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", file], { encoding: "utf8" });
  if (!probe.error && probe.status === 0) {
    const j = JSON.parse(probe.stdout), iso = (p.ld.duration.match(/PT(?:(\d+)M)?(?:(\d+)S)?/) || []).slice(1).map(x => +(x || 0));
    need(j.streams[0].width === p.w && j.streams[0].height === p.h, s, `размер кадра на самом деле ${j.streams[0].width}x${j.streams[0].height}`);
    need(Math.abs(j.format.duration - p.sec) <= 1, s, "sec не совпадает с длиной видео " + j.format.duration);
    need(iso[0] * 60 + iso[1] === p.sec, s, "duration в JSON-LD главной не совпадает с sec");
  }
}
function pr_ok(t) { return Boolean(t.task && t.role && t.footnote && t.desc && t.title); }
if (problems.length) {
  console.error("СБОРКА ОСТАНОВЛЕНА, видео не готово к индексации:\n- " + problems.join("\n- "));
  process.exit(1);
}

const css = `
:root{--bg:#e4e6eb;--text:#1b1c20;--muted:#6b6e76;--accent:#3a4a8a;--frame:#17181b;--font-display:"Bricolage Grotesque",-apple-system,BlinkMacSystemFont,"SF Pro Display","Helvetica Neue",Arial,sans-serif;--ease:cubic-bezier(.22,.8,.2,1);color-scheme:light}
*,*::before,*::after{box-sizing:border-box;margin:0}
body{background:var(--frame);color:#fff;font:100%/1.55 -apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue","Segoe UI",Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:hidden}
html[lang="en"] [data-l="ru"],html[lang="ru"] [data-l="en"]{display:none}
a{color:inherit;text-decoration:none}img,video{display:block;max-width:100%}
:focus-visible{outline:2px solid #a9b6ea;outline-offset:4px;border-radius:8px}
.wrap{width:min(100% - 40px,1240px);margin-inline:auto}
.nav{position:sticky;top:0;z-index:50;padding-top:env(safe-area-inset-top,0px);background:rgba(228,230,235,.94);color:var(--text)}
.nav .wrap{display:flex;align-items:center;justify-content:space-between;min-height:60px;gap:16px}
.brand{display:inline-flex;align-items:center;gap:10px;font-family:var(--font-display);font-weight:600;font-size:.95rem;letter-spacing:-.01em;white-space:nowrap}
.brand img{width:32px;height:32px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 1px rgba(0,0,0,.08)}
.role{font-weight:400;color:var(--muted)}
.tabs{display:flex;gap:2px;padding:4px;background:rgba(0,0,0,.055);border-radius:999px}
.tabs a{padding:7px 16px;border-radius:999px;font-size:.85rem;font-weight:500;color:#5d6068;white-space:nowrap;text-align:center;transition:color .3s var(--ease)}
.tabs a:hover{color:var(--text)}
.tabs a[aria-current]{color:var(--text);background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.12),0 0 0 .5px rgba(0,0,0,.05)}
.lang{display:flex;background:rgba(0,0,0,.055);border-radius:999px;padding:3px}
.lang button{font:inherit;font-size:.75rem;font-weight:600;letter-spacing:.02em;color:#5d6068;background:none;border:0;border-radius:999px;padding:5px 11px;cursor:pointer}
html[lang="en"] .lang [data-lang="en"],html[lang="ru"] .lang [data-lang="ru"]{background:var(--text);color:#fff}
.watch{padding:clamp(20px,4vw,48px) 0 clamp(40px,6vw,72px)}
.watch .wrap{display:grid;gap:28px;justify-items:center}
.stage{width:100%;display:flex;justify-content:center}
.stage video{width:auto;height:auto;max-width:100%;max-height:min(68vh,620px);border-radius:10px;background:#000}
.type{color:#a9b6ea;font-size:.95rem;font-weight:500}
.badge{display:inline-block;margin-left:10px;padding:3px 10px;border-radius:999px;background:rgba(0,0,0,.35);color:#fff;font-size:.7rem;font-weight:600;letter-spacing:.03em;vertical-align:2px}
h1{font-family:var(--font-display);font-size:clamp(1.7rem,2.6vw,2.3rem);font-weight:600;line-height:1.12;letter-spacing:-.015em;margin-top:10px}
.format{color:rgba(255,255,255,.65);margin-top:10px}
.desc{color:rgba(255,255,255,.78);margin-top:12px}
.desc strong{color:rgba(255,255,255,.92)}
.tl{color:rgba(255,255,255,.6);font-size:.82rem;margin-top:18px}
.tools{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.tools li{padding:6px 13px;border-radius:999px;background:rgba(255,255,255,.12);font-size:.82rem;font-weight:500}
.note{color:rgba(255,255,255,.6);font-size:.78rem;font-style:italic;margin-top:16px}
.info{width:100%;max-width:640px}
.more{border-top:1px solid rgba(255,255,255,.12);padding:clamp(28px,4vw,48px) 0 clamp(40px,6vw,72px)}
.more h2{font-family:var(--font-display);font-size:1.4rem;font-weight:600;letter-spacing:-.015em}
.grid{list-style:none;padding:0;display:grid;grid-template-columns:repeat(2,1fr);gap:18px 10px;margin-top:20px}
.grid img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:14px;background:#000;transition:transform .45s var(--ease)}
.grid a:hover img{transform:translateY(-3px)}
.grid span{display:block;margin-top:8px;font-size:.88rem;color:rgba(255,255,255,.8)}
footer{border-top:1px solid rgba(255,255,255,.12);padding:28px 0 36px;font-size:.85rem;color:rgba(255,255,255,.7)}
footer .wrap{display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px}
footer a{text-decoration:underline;text-underline-offset:3px}
@media(min-width:640px){.grid{grid-template-columns:repeat(4,1fr);gap:24px 16px}}
@media(min-width:900px){
.watch .wrap{grid-template-columns:minmax(280px,380px) auto;justify-content:center;align-items:center;gap:clamp(24px,4vw,56px);min-height:min(78vh,720px)}
.stage{grid-column:2;grid-row:1}.info{grid-column:1;grid-row:1;text-align:right}.tools{justify-content:flex-end}
.stage video{max-height:min(76vh,680px)}}
@media(max-width:760px){.nav .wrap{flex-wrap:wrap;row-gap:0;padding-bottom:10px}.tabs{order:3;width:100%}.tabs a{flex:1;padding:7px 4px;font-size:.8rem}}
@media(max-width:420px){.brand{font-size:.85rem;gap:8px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}`.trim();

const FONTS = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;600;700&display=swap";

function page(p) {
  const { pr, en, ru } = p;
  const abs = SITE + p.poster;
  const tab = (href, key, cur) => `<a href="${href}"${cur ? ' aria-current="true"' : ""}>${both(l => ui[l][key])}</a>`;
  const line = (key, field) => `<p class="desc"><strong>${both(l => ui[l][key])}</strong> ${both(l => pr[l][field])}</p>`;
  const badge = pr.badge ? `<span class="badge">${both(l => badges[pr.badge][l])}</span>` : "";
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": p.url + "#webpage", url: p.url, name: en.title, description: en.meta,
        inLanguage: ["en", "ru"], isPartOf: { "@id": SITE + "/#website" },
        primaryImageOfPage: abs, mainEntity: { "@id": p.ld["@id"] }, breadcrumb: { "@id": p.url + "#breadcrumb" } },
      { "@type": "VideoObject", "@id": p.ld["@id"], name: en.h1, description: en.desc,
        thumbnailUrl: [abs], uploadDate: p.uploadDate, duration: p.ld.duration,
        contentUrl: p.ld.contentUrl, url: p.url, mainEntityOfPage: { "@id": p.url + "#webpage" },
        width: p.w, height: p.h, keywords: [p.query, p.ru.type], creditText: pr.en.footnote,
        creator: { "@type": "Person", "@id": SITE + "/#person", name: "Nadina Shirina", url: SITE + "/" },
        publisher: { "@type": "Organization", "@id": SITE + "/#organization", name: "InMorpho Studio", url: SITE + "/", logo: SITE + "/media/avatar.jpg" } },
      { "@type": "BreadcrumbList", "@id": p.url + "#breadcrumb", itemListElement: [
        { "@type": "ListItem", position: 1, name: "InMorpho Studio", item: SITE + "/" },
        { "@type": "ListItem", position: 2, name: en.h1, item: p.url } ] },
    ],
  };
  return `<!DOCTYPE html>
<!-- Файл собран скриптом scripts/build-work-pages.mjs, руками не править -->
<html lang="en" data-title-en="${esc(en.title)}" data-title-ru="${esc(ru.title)}" data-desc-en="${esc(en.meta)}" data-desc-ru="${esc(ru.meta)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(en.title)}</title>
<meta name="description" content="${esc(en.meta)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-video-preview:-1">
<link rel="canonical" href="${p.url}">
<link rel="icon" href="/media/avatar.jpg" type="image/jpeg">
<link rel="apple-touch-icon" href="/media/avatar.jpg">
<meta property="og:type" content="video.other">
<meta property="og:site_name" content="InMorpho Studio">
<meta property="og:title" content="${esc(en.title)}">
<meta property="og:description" content="${esc(en.meta)}">
<meta property="og:url" content="${p.url}">
<meta property="og:image" content="${abs}">
<meta property="og:video" content="${p.ld.contentUrl}">
<meta property="og:video:type" content="video/mp4">
<meta property="og:video:width" content="${p.w}">
<meta property="og:video:height" content="${p.h}">
<meta property="og:locale" content="en_US">
<meta property="og:locale:alternate" content="ru_RU">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(en.title)}">
<meta name="twitter:description" content="${esc(en.meta)}">
<meta name="twitter:image" content="${abs}">
<meta name="theme-color" content="#e4e6eb">
<script>
function setLang(l,save){var d=document.documentElement;l=l==="ru"?"ru":"en";d.lang=l;document.title=d.getAttribute("data-title-"+l);document.querySelector('meta[name="description"]').content=d.getAttribute("data-desc-"+l);document.querySelectorAll(".lang button").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.lang===l))});if(save)try{localStorage.setItem("lang",l)}catch(e){}}
try{if(localStorage.getItem("lang")==="ru")setLang("ru")}catch(e){}
</script>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}" media="print" onload="this.media='all'">
<style>
${css}
</style>
<script type="application/ld+json">
${jsonLd(graph)}
</script>
</head>
<body>
<header class="nav">
  <div class="wrap">
    <a class="brand" href="/"><img src="/media/avatar.jpg" alt="" width="32" height="32"><span>Nadina Shirina<span class="role"> — AI Filmmaker</span></span></a>
    <nav class="tabs" aria-label="Sections">
      ${tab("/", "home")}
      ${tab("/#about", "about")}
      ${tab("/#work", "work", true)}
      ${tab("/#contact", "contact")}
    </nav>
    <div class="lang" role="group" aria-label="Language">
      <button type="button" data-lang="ru" aria-pressed="false">RU</button>
      <button type="button" data-lang="en" aria-pressed="true">EN</button>
    </div>
  </div>
</header>

<main>
  <article class="watch">
    <div class="wrap">
      <div class="stage">
        <video src="/media/work/${p.video}.mp4" poster="${p.poster}" width="${p.w}" height="${p.h}" style="aspect-ratio:${p.w}/${p.h}" controls muted playsinline preload="metadata" title="${esc(en.h1)}"></video>
      </div>
      <div class="info">
        <p class="type">${both(l => categories[pr.category][l])}${badge}</p>
        <h1>${esc(en.h1)}</h1>
        <p class="format">${both(l => upper(p[l].type) + " · " + p[l].format)}</p>
        <p class="desc">${both(l => p[l].desc)}</p>
        ${line(pr.taskKind === "idea" ? "idea" : "task", "task")}
        ${line("role", "role")}
        <p class="tl">${both(l => ui[l].tools)}</p>
        <ul class="tools">${pr.tools.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
        <p class="note">${both(l => pr[l].footnote)}</p>
      </div>
    </div>
  </article>

  <section class="more">
    <div class="wrap">
      <h2>${both(l => ui[l].more)}</h2>
      <ul class="grid">
${pages.filter(x => x !== p).map(x => `        <li><a href="/work/${x.slug}"><img src="${x.poster}" alt="" loading="lazy"><span>${esc(x.en.h1)}</span></a></li>`).join("\n")}
      </ul>
    </div>
  </section>
</main>

<footer>
  <div class="wrap">
    <span>© 2026 InMorpho Studio</span>
    <a href="/#work">${both(l => ui[l].back)}</a>
    <span>${both(l => ui[l].name)}</span>
  </div>
</footer>
<script>
setLang(document.documentElement.lang);
document.querySelectorAll(".lang button").forEach(function(b){b.addEventListener("click",function(){setLang(b.dataset.lang,true)})});
</script>
</body>
</html>
`;
}

mkdirSync(ROOT + "work", { recursive: true });
for (const p of pages) writeFileSync(`${ROOT}work/${p.slug}.html`, page(p));

writeFileSync(ROOT + "sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
  <url>
    <loc>${SITE}/</loc>
    <lastmod>${UPDATED}</lastmod>
  </url>
${pages.map(p => `  <url>
    <loc>${p.url}</loc>
    <lastmod>${UPDATED}</lastmod>
    <video:video>
      <video:thumbnail_loc>${SITE}${p.poster}</video:thumbnail_loc>
      <video:title>${esc(p.en.h1)}</video:title>
      <video:description>${esc(p.en.desc)}</video:description>
      <video:content_loc>${p.ld.contentUrl}</video:content_loc>
      <video:duration>${p.sec}</video:duration>
      <video:publication_date>${p.uploadDate}</video:publication_date>
    </video:video>
  </url>`).join("\n")}
</urlset>
`);

console.log("собрано страниц:", pages.length);
for (const p of pages) for (const l of ["en", "ru"]) console.log(l, "|", p[l].title, "|", p[l].meta.length, p[l].meta);
