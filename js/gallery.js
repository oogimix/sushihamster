console.log('[gallery] init');

(async function () {
  const wrap = document.getElementById('gallery');
  if (!wrap) { console.warn('[gallery] no #gallery'); return; }

  // 二重実行ガード
  if (wrap.dataset.hydrated === '1') {
    console.log('[gallery] already hydrated, skip');
    return;
  }
  wrap.dataset.hydrated = '1';
  wrap.innerHTML = '';

  async function loadJSON(url) {
    const res = await fetch(url + '?' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error(url + ' HTTP ' + res.status);
    const txt = await res.text();
    if (!txt || !txt.trim()) return [];
    try { return JSON.parse(txt); }
    catch (e) { console.error('[gallery] JSON parse error:', url, e); return []; }
  }

  // 日時の解決（画像・動画で共通）
  // 優先度: date（ISO文字列・手編集用） > ts（epoch ms / ISO / 数値文字列） > 並び順のidx
  function resolveTs(o, idx) {
    for (const v of [o && o.date, o && o.ts]) {
      if (v == null || v === '') continue;
      if (typeof v === 'number' && isFinite(v)) return v;
      const parsed = Date.parse(v);
      if (!isNaN(parsed)) return parsed;
      const num = Number(v);
      if (isFinite(num)) return num;
    }
    return idx; // 日時不明なものは最下部へ
  }

  // --- データ取得（画像＋動画） ---
  let items = [];
  try {
    const imgsRaw = await loadJSON('asset/gallery/images.json');
    const imgs = imgsRaw.map((it, idx) => ({
      kind: 'img',
      ts: resolveTs(it, idx),
      data: it
    }));

    const vidsRaw = await loadJSON('asset/gallery/videos.json');
    const vids = vidsRaw.map((v, idx) => ({
      kind: 'video',
      ts: resolveTs(v, idx),
      data: v
    }));

    // マージして ts 降順（新しいほど上）
    items = imgs.concat(vids).sort((a, b) => b.ts - a.ts);
  } catch (e) {
    console.error('[gallery] load failed', e);
  }

  // --- 描画 ---
  const seenYT = new Set(); // 動画ID重複ガード
  const byImgId = new Set();
  const orderedCards = []; // 新着順を保ったままリサイズ後も再配置する

  // ===== 列への振り分け（左→右、新しい順） =====
  // CSSのcolumn-countだと「左列を全部埋めてから右列」になり、新着が右列の途中から
  // 始まって見えてしまうので、JSで「その時点で一番短い列」に順番に入れていく。
  // サイドバー表示幅以上のPCは3列、スマホは2列。縦横すべて同じ列幅。
  const desktopColumns = window.matchMedia('(min-width: 769px)');
  const colCount = () => desktopColumns.matches ? 3 : 2;

  let cols = [];        // { el, h } の配列。h は推定の高さ（列幅=1 としたときの比率）
  function buildCols(n) {
    wrap.innerHTML = '';
    cols = [];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div');
      c.className = 'masonry-col';
      wrap.appendChild(c);
      cols.push({ el: c, h: 0 });
    }
  }

  // 画像の読み込みを待たずに済むよう、w/h から高さを見積もる
  function place(fig, ratio, remember = true) {
    if (remember) orderedCards.push({fig, ratio});
    let min = cols[0];
    for (const c of cols) if (c.h < min.h) min = c;
    fig.dataset.masonryRatio = ratio;
    min.el.appendChild(fig);
    min.h += ratio + 0.04; // 0.04 は余白ぶんの補正
  }

  function openMedia(trigger, label, media, kind) {
    if (document.querySelector('dialog.gallery-viewer[open]')) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'gallery-viewer gallery-viewer--' + kind;
    dialog.setAttribute('aria-label', label);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'gallery-viewer-close';
    close.textContent = '×';
    const l = document.documentElement.lang.split('-')[0];
    close.setAttribute('aria-label', ({ja:'閉じる',ko:'닫기',zh:'关闭',id:'Tutup',pt:'Fechar',es:'Cerrar',fr:'Fermer',de:'Schließen',it:'Chiudi'})[l] || 'Close');
    dialog.append(close, media);
    const onRoute = () => dialog.close();
    dialog.addEventListener('close', () => {
      window.removeEventListener('hashchange', onRoute);
      dialog.remove();
      if (trigger.isConnected) trigger.focus({preventScroll:true});
    }, {once:true});
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
    document.body.appendChild(dialog);
    dialog.showModal();
    close.focus({preventScroll:true});
    window.addEventListener('hashchange', onRoute, {once:true});
  }

  buildCols(colCount());

  for (const it of items) {
    if (it.kind === 'img') {
      const d = it.data;
      if (!d || !d.src) continue;
      if (d.id && byImgId.has(d.id)) continue;
      if (d.id) byImgId.add(d.id);

      const fig = document.createElement('figure');
      fig.className = 'card';

      const img = document.createElement('img');
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = d.alt || '';
      if (d.w && d.h) { img.width = d.w; img.height = d.h; }

      img.src = d.src.thumb || d.src.medium || d.src.full;
      const srcset = [];
      if (d.src.thumb)  srcset.push(`${d.src.thumb} 480w`);
      if (d.src.medium) srcset.push(`${d.src.medium} 960w`);
      if (d.src.full)   srcset.push(`${d.src.full} 1600w`);
      if (srcset.length) {
        img.srcset = srcset.join(', ');
        img.sizes = '(max-width: 768px) calc(50vw - 24px), 250px';
      }

      const zoom = document.createElement('button');
      zoom.type = 'button';
      zoom.className = 'gallery-zoom';
      zoom.setAttribute('aria-label', d.alt || d.title || 'Image');
      zoom.appendChild(img);
      zoom.addEventListener('click', () => {
        const full = new Image();
        full.alt = img.alt;
        full.src = d.src.full || d.src.medium || d.src.thumb;
        openMedia(zoom, zoom.getAttribute('aria-label'), full, 'image');
      });
      fig.appendChild(zoom);
      place(fig, (d.w && d.h) ? d.h / d.w : 0.75);
    } else if (it.kind === 'video') {
      const v = it.data;
      if (!v || !v.id) continue;
      if (seenYT.has(v.id) || wrap.querySelector(`[data-ytid="${v.id}"]`)) continue;
      seenYT.add(v.id);

      const fig = document.createElement('figure');
      fig.className = 'card video';
      const isShort = v.short === true;
      const aspect = isShort ? '9 / 16' : '16 / 9';
      fig.setAttribute('data-ytid', v.id);
      fig.setAttribute('aria-label', v.title || 'YouTube video');

      const thumb = document.createElement('img');
      thumb.className = 'video-thumb';
      thumb.loading = 'lazy';
      thumb.decoding = 'async';
      thumb.alt = v.title || 'YouTube thumbnail';
      thumb.src = `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
      // 最低限の保険（CSS未読みでも崩れない）
      Object.assign(thumb.style, {
        width: '100%', display: 'block', aspectRatio: aspect, objectFit: 'cover', borderRadius: '10px'
      });

      const overlay = document.createElement('div');
      overlay.className = 'play-overlay';
      overlay.innerHTML = '<button type="button" class="play-button"><div class="triangle"></div></button>';
      const play = overlay.querySelector('button');
      play.setAttribute('aria-label', v.title || 'YouTube video');

      fig.appendChild(thumb);
      fig.appendChild(overlay);

      fig.addEventListener('click', function () {
        const id = this.dataset.ytid;
        const box = document.createElement('div');
        box.className = 'video-box';
        Object.assign(box.style, {
          position: 'relative', width: '100%', aspectRatio: aspect, overflow: 'hidden', borderRadius: '10px'
        });

        const iframe = document.createElement('iframe');
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.title = v.title || 'YouTube video';
        iframe.allowFullscreen = true;
        iframe.loading = 'lazy';
        iframe.src = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
        Object.assign(iframe.style, {
          position: 'absolute', inset: '0', width: '100%', height: '100%', border: '0', display: 'block'
        });

        box.appendChild(iframe);
        openMedia(play, iframe.title, box, isShort ? 'short' : 'video');
      });

      place(fig, isShort ? 16 / 9 : 9 / 16);
    }
  }

  if (!wrap.querySelector('.card')) {
    wrap.innerHTML = '<p style="opacity:.6">ギャラリーに表示できる項目がありません</p>';
  }

  // 列数が変わる時だけカードを移動。動画/画像のボタンや既存の表示状態は保持する。
  const relayout = () => {
    if (!wrap.isConnected) {
      desktopColumns.removeEventListener('change', relayout);
      return;
    }
    const n = colCount();
    if (!orderedCards.length || n === cols.length) return;
    buildCols(n);
    orderedCards.forEach(({fig, ratio}) => place(fig, ratio, false));
  };
  desktopColumns.addEventListener('change', relayout);
  window.addEventListener('hashchange', () => desktopColumns.removeEventListener('change', relayout), {once:true});

  // フェードイン（IO）
  try {
    const cards = Array.from(document.querySelectorAll('#gallery .card'));
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      }
    }, { root: null, rootMargin: '80px 0px', threshold: 0.01 });
    cards.forEach(c => io.observe(c));
  } catch {
    document.querySelectorAll('#gallery .card').forEach(c => c.classList.add('is-in'));
  }
})();
