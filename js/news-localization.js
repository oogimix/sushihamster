// Localize the existing article markup without duplicating images, dates, and links.
(function () {
  const labels = {
  "ja": "イベント詳細|日時|会場|出演DJ|出演|VJ|ライブペインティング|スペシャルドリンク|入場|ゲスト|ジャンル|フード|ポップアップ|音楽|映像|シェアする|← 前の記事へ|お知らせ一覧へ戻る|次の記事へ →|配信|ドリンク1杯付き|1オーダー（¥600〜）|Discord参加で¥500引き|3日間|トルティーヤチップス、フライドポテト、チキンナゲット、餃子、ビーフストロガノフ|記事が見つかりませんでした。|読み込みに失敗しました。",
  "en": "Event details|Date & time|Venue|DJs|Lineup|VJ|Live painting|Special drinks|Admission|Guests|Genres|Food|Pop-up|Music|Visuals|Share|← Previous post|Back to news|Next post →|Online stream|includes 1 drink|one order (from ¥600)|¥500 off if you join on Discord|all three days|Tortilla chips, fries, chicken nuggets, gyoza and beef stroganoff|No posts found.|Couldn’t load the news.",
  "ko": "행사 안내|일시|장소|출연 DJ|라인업|VJ|라이브 페인팅|특별 음료|입장료|게스트|장르|음식|팝업|음악|영상|공유하기|← 이전 글|소식 목록으로|다음 글 →|온라인 방송|음료 1잔 포함|메뉴 1개 주문(¥600부터)|Discord 참여 시 ¥500 할인|3일 내내|토르티야 칩, 감자튀김, 치킨 너겟, 교자, 비프 스트로가노프|게시물이 없습니다.|소식을 불러오지 못했습니다.",
  "zh": "活动详情|日期和时间|地点|DJ 阵容|演出阵容|VJ|现场绘画|特饮|入场费|嘉宾|音乐类型|餐点|快闪摊位|音乐|影像|分享|← 上一篇|返回公告列表|下一篇 →|线上直播|含一杯饮品|须点一份（¥600起）|加入 Discord 可减 ¥500|连续三天|玉米片、薯条、鸡块、煎饺、俄式奶油牛肉|暂无公告。|无法加载公告。",
  "id": "Detail acara|Tanggal & waktu|Lokasi|DJ|Daftar penampil|VJ|Melukis langsung|Minuman spesial|Tiket masuk|Bintang tamu|Genre|Makanan|Pop-up|Musik|Visual|Bagikan|← Kabar sebelumnya|Kembali ke daftar kabar|Kabar berikutnya →|Siaran online|termasuk 1 minuman|satu pesanan (mulai ¥600)|Diskon ¥500 jika bergabung di Discord|selama tiga hari|Keripik tortilla, kentang goreng, nugget ayam, gyoza, dan beef stroganoff|Belum ada kabar.|Kabar tidak dapat dimuat.",
  "pt-br": "Detalhes do evento|Data e horário|Local|DJs|Atrações|VJ|Pintura ao vivo|Bebidas especiais|Entrada|Convidados|Gêneros|Comidas|Pop-up|Música|Visuais|Compartilhar|← Post anterior|Voltar às notícias|Próximo post →|Transmissão online|inclui 1 bebida|um pedido (a partir de ¥600)|¥500 de desconto ao participar pelo Discord|nos três dias|Chips de tortilha, batata frita, nuggets de frango, gyoza e estrogonofe de carne|Nenhum post encontrado.|Não foi possível carregar as notícias.",
  "es": "Detalles del evento|Fecha y hora|Lugar|DJs|Artistas|VJ|Pintura en directo|Bebidas especiales|Entrada|Invitados|Géneros|Comida|Puesto pop-up|Música|Visuales|Compartir|← Publicación anterior|Volver a noticias|Siguiente publicación →|Transmisión en línea|incluye 1 bebida|un pedido (desde ¥600)|¥500 de descuento si te unes en Discord|los tres días|Nachos, patatas fritas, nuggets de pollo, gyozas y estrogonofe de ternera|No hay publicaciones.|No se pudieron cargar las noticias.",
  "fr": "Infos sur l’événement|Date et heure|Lieu|DJs|Programmation|VJ|Peinture en direct|Boissons spéciales|Entrée|Invités|Genres|Restauration|Stand éphémère|Musique|Visuels|Partager|← Actu précédente|Retour aux actus|Actu suivante →|Diffusion en ligne|1 boisson incluse|une commande (à partir de 600 ¥)|500 ¥ de réduction en rejoignant le Discord|les trois jours|Chips de tortilla, frites, nuggets de poulet, gyozas et bœuf Stroganoff|Aucune actu trouvée.|Impossible de charger les actus.",
  "de": "Veranstaltungsinfos|Datum & Uhrzeit|Ort|DJs|Line-up|VJ|Live-Malerei|Besondere Getränke|Eintritt|Gäste|Genres|Essen|Pop-up|Musik|Visuals|Teilen|← Voriger Beitrag|Zurück zu den Neuigkeiten|Nächster Beitrag →|Online-Stream|inkl. 1 Getränk|eine Bestellung (ab ¥600)|¥500 Rabatt bei Teilnahme über Discord|an allen drei Tagen|Tortillachips, Pommes, Chicken Nuggets, Gyoza und Boeuf Stroganoff|Keine Beiträge gefunden.|Die Neuigkeiten konnten nicht geladen werden.",
  "it": "Dettagli dell’evento|Data e ora|Luogo|DJ|Line-up|VJ|Pittura dal vivo|Bevande speciali|Ingresso|Ospiti|Generi|Cibo|Pop-up|Musica|Visual|Condividi|← Post precedente|Torna alle notizie|Post successivo →|Diretta online|1 bevanda inclusa|una consumazione (da ¥600)|¥500 di sconto partecipando su Discord|tutti e tre i giorni|Chips di tortilla, patatine fritte, nuggets di pollo, gyoza e manzo alla Stroganoff|Nessun post trovato.|Impossibile caricare le notizie."
};
  const words = Object.fromEntries(Object.entries(labels).map(([locale, row]) => [locale, row.split("|")]));
  const originals = new WeakMap();
  const places = new Map(Object.entries({
    "SWIPE 池尻大橋": "SWIPE, Ikejiri-Ohashi",
    "SWIPE池尻大橋": "SWIPE, Ikejiri-Ohashi",
    "阿佐ヶ谷Drift": "Drift, Asagaya",
    "中目黒HVEN": "HVEN, Nakameguro",
    "浦和 クニハウス": "KUNI HOUSE, Urawa",
    "浦和 KUNI HOUSE": "KUNI HOUSE, Urawa",
    "LIVRE: Meidaimae（東京都世田谷区松原2-42-5 2F / 明大前）": "LIVRE: Meidaimae (2F, 2-42-5 Matsubara, Setagaya, Tokyo)",
    "R Lounge 7F（東京都渋谷区宇田川町4-7 トウセン宇田川町ビル7F）": "R Lounge (7F, Tosen Udagawacho Building, 4-7 Udagawacho, Shibuya, Tokyo)",
    "KOBUSHI BEER LOUNGE & BAR（東京都渋谷区道玄坂2丁目17-2 トップ美奄 2F）": "KOBUSHI BEER LOUNGE & BAR (2F, 2-17-2 Dogenzaka, Shibuya, Tokyo)",
    "SWIPE 池尻大橋（エメロード大坂 22-2, Ohashi 2-chome, Meguro, Tokyo 153-0044）": "SWIPE, Ikejiri-Ohashi (Emerald Osaka, 2-22-2 Ohashi, Meguro, Tokyo 153-0044)"
  }));
  const kind = new Map(Object.entries({
    "日時":1, "会場":2, "出演DJ":3, "出演":4, "VJ":5, "LIVE PAINTING":6,
    "SPECIAL DRINK":7, "DOOR":8, "入場":8, "GUEST":9, "ジャンル":10,
    "フード":11, "POP-UP":12, "POP UP":12, "おんがく":13, "えいぞう":14,
    "DJ":3, "DJ LINEUP":3
  }));
  const locales = {en:"en-GB", ko:"ko-KR", zh:"zh-Hans", id:"id-ID", "pt-br":"pt-BR", es:"es", fr:"fr-FR", de:"de-DE", it:"it-IT"};
  const langNow = () => window.getCurrentLang?.() || "ja";
  const label = (idx, locale = langNow()) => (words[locale] || words.ja)[idx];
  let request;
  const load = () => request ||= fetch("/news/translations.json", {cache:"no-cache"})
    .then(response => response.ok ? response.json() : {})
    .catch(() => ({}));

  function original(node) {
    if (!originals.has(node)) originals.set(node, node.nodeValue);
    return originals.get(node);
  }
  function nodes(root) {
    if (!root) return [];
    const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const result = [];
    while (walker.nextNode()) {
      if (original(walker.currentNode).trim()) result.push(walker.currentNode);
    }
    return result;
  }
  function replace(node, value) {
    if (!node) return;
    const raw = original(node);
    node.nodeValue = value == null ? raw : raw.match(/^\s*/)[0] + value + raw.match(/\s*$/)[0];
  }

  function dateText(value, lang) {
    const match = value.match(/^(\d{4})年\s*(\d{1,2})月\s*(\d{1,2})日(?:[（(][日月火水木金土][）)])?\s*(.*)$/);
    if (!match) return value;
    const [, y, m, d, times] = match;
    const day = new Date(Date.UTC(Number(y), Number(m)-1, Number(d)));
    const dayLabel = new Intl.DateTimeFormat(locales[lang], {
      year:"numeric", month:"short", day:"numeric", timeZone:"UTC"
    }).format(day);
    const clock = times.trim().replace(/\s*[〜～]\s*/g, "–");
    return clock ? dayLabel + " · " + clock : dayLabel;
  }

  function detailText(raw, lang, special) {
    if (raw.trim() === "🎧 新年をブラストする大絶叫パーティを開催!!!!") return special;
    const pair = raw.trim().match(/^(.+?)\s*[:：]\s*([\s\S]*)$/);
    if (!pair) return null;
    const [, prefix, source] = pair;
    const emoji = prefix.match(/^(🗓|📍|🎧|🎨|🖼|🍺|💰|🎥|🍟|🎵|🎤|☆)\s*/u)?.[0] || "";
    const name = prefix.slice(emoji.length).trim();
    const type = kind.get(name.replace(/（.*?）$/, ""));
    if (type == null) return null;
    let value = source.trim();
    if (type === 1) value = dateText(value, lang);
    if (type === 2) value = value === "STREAMING" ? label(19,lang) : (places.get(value) || value);
    if (type === 6) value = value.replace("（3DAYS）", " (" + label(23,lang) + ")");
    if (type === 8) value = value.replace(/（(?:w 1D|1D付き)）/, " (" + label(20,lang) + ")")
      .replace("1 Order（from ¥600）", label(21,lang))
      .replace("Discord参加で500円OFF", label(22,lang));
    if (type === 11 && value === "トルティーヤチップス、フライドポテト、チキンナゲット、餃子、ビーフストロガノフ") value = label(24,lang);
    let suffix = "";
    if (name === "出演DJ（6/13）") {
      suffix = " (" + new Intl.DateTimeFormat(locales[lang], {month:"short", day:"numeric", timeZone:"UTC"}).format(new Date(Date.UTC(2026,5,13))) + ")";
    }
    return emoji + label(type,lang) + suffix + ":" + (value ? " " + value : "");
  }

  function apply(root, filename, data, language = langNow()) {
    const article = root.querySelector(".news");
    if (!article) return;
    const entry = data?.[filename];
    const lang = language === "ja" ? "ja" : (entry?.[language]?.length ? language : entry?.en?.length ? "en" : "ja");
    const copy = lang === "ja" ? [] : entry[lang];
    const heading = article.querySelector("h2");
    replace(nodes(heading)[0], copy[0]);
    const preview = nodes(article.querySelector(".news-preview"));
    // This legacy article wraps the event title in a separate bold node.
    if (filename === "2024-08-31-vibesmania.html" && copy[1]) {
      replace(preview[0], copy[1]);
      preview.slice(1).forEach(n => replace(n,""));
    } else {
      preview.forEach((n, i) => replace(n, copy[i+1]));
    }
    const image = article.querySelector(".news-feature img, .news-thumb");
    if (image) {
      if (image.dataset.originalAlt === undefined) image.dataset.originalAlt = image.alt;
      image.alt = copy[0] || image.dataset.originalAlt;
    }
    article.querySelectorAll(".news-embed h3").forEach(el => {
      const n = nodes(el)[0];
      if (n && original(n).trim() === "🎉 Event Summary") replace(n, lang === "ja" ? null : "🎉 " + label(0,lang));
    });
    article.querySelectorAll(".news-embed li").forEach(li => {
      // Translate only the line itself, not nested artist names.
      const inLine = [...li.childNodes].flatMap(n =>
        n.nodeType === 3 && original(n).trim() ? [n] : n.nodeName === "P" ? nodes(n) : []);
      inLine.forEach(n => replace(n, lang === "ja" ? null : detailText(original(n),lang,copy[1])));
    });
    replace(nodes(article.querySelector("#twitter-share-btn"))[0], language === "ja" ? null : label(15,language));
    article.lang = lang;
  }

  window.newsLocale = {load, apply, label};
})();
