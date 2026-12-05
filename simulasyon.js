/* =========================================================
   YZ Simülasyonu — 7 istasyon
   Tamamen tarayıcıda çalışır; gerçek bir YZ'ye bağlanmaz.
   Hesaplamalar (parçalama, vektör, benzerlik, gradyan inişi,
   k-NN, bigram dil modeli) gerçekten yapılır, ama küçük ölçekte.
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const fold = s => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Retina uyumlu tuval */
  function fit(c) {
    const d = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const ctx = c.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0);
    return { ctx, w, h };
  }
  const C = { gold: '#e0b354', gold2: '#f5d48a', teal: '#2fc4b2', violet: '#9a8cff', rose: '#ff7a90', green: '#6ed47a', sky: '#5fb4ff', muted: '#a3acc6', text: '#eef1f8', grid: 'rgba(255,255,255,.06)' };

  /* =================== İstasyon gezinmesi =================== */
  const stations = $$('.station');
  const navBtns = $$('#stNav button');
  const shown = {};
  const onShow = {};
  let st = 0;
  function goSt(i, push = true) {
    st = Math.max(0, Math.min(stations.length - 1, i));
    stations.forEach((s, j) => s.classList.toggle('on', j === st));
    navBtns.forEach((b, j) => { b.classList.toggle('cur', j === st); if (j === st) { b.classList.add('seen'); b.scrollIntoView({ block: 'nearest', inline: 'center' }); } });
    $('#stPrev').disabled = st === 0;
    $('#stNext').textContent = st === stations.length - 1 ? 'Prompt Atölyesi’ne geç →' : 'Sonraki istasyon →';
    if (push) history.replaceState(null, '', '#' + (st + 1));
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => (onShow[st] || []).forEach(f => f(!shown[st])) || (shown[st] = true));
  }
  const when = (i, f) => (onShow[i] ||= []).push(f);
  $('#stNav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) goSt(+b.dataset.s); });
  $('#stPrev').onclick = () => goSt(st - 1);
  $('#stNext').onclick = () => st === stations.length - 1 ? (location.href = 'atolye.html') : goSt(st + 1);
  const topH = () => document.documentElement.style.setProperty('--top-h', $('.lab-top').offsetHeight + 'px');
  addEventListener('resize', () => { topH(); (onShow[st] || []).forEach(f => f(false)); });

  /* =================== 1 · Asistanın parçaları =================== */
  (function parts() {
    const P = [
      { k: 'llm', i: '🧠', n: 'Beyin', d: 'LLM: dili anlar, düşünür, yazar' },
      { k: 'tal', i: '🪪', n: 'Kimlik', d: 'Sistem talimatı: rol, üslup, sınırlar' },
      { k: 'bil', i: '📚', n: 'Kütüphane', d: 'Yüklenen belgeler (RAG)' },
      { k: 'arc', i: '🛠️', n: 'Eller', d: 'Araçlar: takvim, arama, dosya (MCP)' },
      { k: 'haf', i: '💾', n: 'Hafıza', d: 'Önceki sohbetleri hatırlama' },
    ];
    const on = { llm: true };
    $('#parts').innerHTML = P.map(p => `<div class="part" data-k="${p.k}" role="button" tabindex="0" aria-pressed="false"><span class="ico">${p.i}</span><b>${p.n}</b><small>${p.d}</small><span class="st"></span></div>`).join('');
    function render() {
      $$('.part').forEach(el => { const k = el.dataset.k; el.classList.toggle('on', !!on[k]); el.setAttribute('aria-pressed', !!on[k]); $('.st', el).textContent = on[k] ? '✓ takılı' : '+ tak'; });
      let h = '';
      if (!on.llm) h = `<p class="bad">… (cevap yok)</p><p class="dim">Beyin olmadan diğer parçalar bir işe yaramaz: talimatı okuyacak, belgeyi anlayacak, aracı çağıracak bir model gerekir.</p>`;
      else {
        if (on.haf) h += `<p class="ok">💾 Geçen hafta istihsanı kıyasla karıştırmıştın; bu yüzden sonunda ikisinin farkını da ekledim.</p>`;
        if (on.tal) h += `<p>Kıyasın dört rüknü vardır: <b>asıl</b>, <b>fer'</b>, <b>illet</b> ve <b>aslın hükmü</b>.</p>`;
        else h += `<p>Tabii! Kıyas, İslam hukukunda çok önemli bir kavramdır ve genel olarak benzetme yoluyla hüküm çıkarmaktır. Kıyasın rükünleri hakkında farklı görüşler bulunmakla birlikte…</p>`;
        if (on.bil) h += `<p>Ders kitabınızda örnek olarak şarabın sarhoşluk verme illetiyle diğer sarhoş edici içeceklere kıyası verilmiş. <span class="cite">[Usûl Ders Kitabı, s. 112]</span></p>`;
        else h += on.tal ? `<p class="bad">⚠️ Ders kitabınız bana yüklenmediği için “kitabınıza göre” cevap veremiyorum; yukarıdaki genel bilgidir, doğrulamanız gerekir.</p>` : `<p class="bad">(Kitabınızdan habersiz; sayfa numarası da uydurabilir: “Kaynak: Usûl Kitabı s. 47”) 🎲</p>`;
        h += on.arc ? `<p class="ok">📅 Takviminize eklendi: <b>Yarın 10.00 · Kıyas tekrarı</b></p>` : `<p class="bad">⏰ Hatırlatma kuramıyorum; takviminize erişimim yok.</p>`;
        if (!on.tal) h += `<p class="dim">(Kimlik olmadığı için uzun, dağınık ve sizin seviyenize göre ayarlanmamış bir cevap.)</p>`;
      }
      $('#partsAns').innerHTML = h;
      const miss = P.filter(p => !on[p.k]);
      $('#partsMissing').innerHTML = miss.length ? miss.map(p => `<span class="tag rose">Eksik: ${p.i} ${p.n}</span>`).join('') : `<span class="tag teal">🎉 Tam donanımlı asistan! Her parçanın cevaba ne kattığını gördünüz.</span>`;
    }
    $('#parts').addEventListener('click', e => { const el = e.target.closest('.part'); if (!el) return; on[el.dataset.k] = !on[el.dataset.k]; render(); });
    $('#parts').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.part')) { e.preventDefault(); e.target.click(); } });
    render();
  })();

  /* =================== Ortak: örnek belge ve oyuncak vektörler =================== */
  const DOC = {
    name: 'İlim Ahlakı Ders Notu',
    pages: [
      `İlim, İslam geleneğinde hem bir ibadet hem de bir sorumluluktur. Klasik âlimler ilim talebini niyetle başlatır; ilmin Allah rızası için öğrenilmesi gerektiğini vurgular. Talebe, hocasına saygı göstermeli ve öğrendiğini amelle süslemelidir. Edep, ilimden önce gelir.`,
      `Kitap ve hoca, ilim yolculuğunun iki temel unsurudur. Zernûcî'nin Ta'lîmü'l-müteallim adlı eseri, talebenin hoca ve ders seçimi, sabır ve devam gibi konularda öğütler verir. Ders tekrar etmek, not almak ve düzenli çalışmak bu öğütlerin başında gelir.`,
    ],
    raw: [
      `İLİM AHLAKI · DERS NOTU                    Sayfa 1\nİlim, İslam geleneğinde hem bir ibadet hem de bir so-\nrumluluktur. Klasik âlimler ilim talebini niyetle baş-\nlatır; ilmin Allah rızası için öğrenilmesi gerektiğini\nvurgular. Talebe, hocasına saygı göstermeli ve öğren-\ndiğini amelle süslemelidir. Edep, ilimden önce gelir.\n— 1 —`,
      `İLİM AHLAKI · DERS NOTU                    Sayfa 2\nKitap ve hoca, ilim yolculuğunun iki temel unsurudur.\nZernûcî'nin Ta'lîmü'l-müteallim adlı eseri, talebenin\nhoca ve ders seçimi, sabır ve devam gibi konularda\nöğütler verir. Ders tekrar etmek, not almak ve düzenli\nçalışmak bu öğütlerin başında gelir.\n— 2 —`,
    ],
  };
  // 6 "anlam boyutu" (gerçek modellerde 1024 boyut ve öğrenilmiş anlamlar)
  const DIMS = [
    { n: 'ilim', c: C.teal, w: ['ilim', 'ilm', 'ogren', 'talebe', 'ders', 'muteallim', 'bilgi'] },
    { n: 'hoca', c: C.violet, w: ['hoca', 'alim', 'ogret', 'muallim', 'zernuci'] },
    { n: 'kitap', c: C.sky, w: ['kitap', 'eser', 'not', 'oku', 'yaz'] },
    { n: 'edep', c: C.gold, w: ['edep', 'saygi', 'ahlak', 'niyet', 'davran', 'hurmet'] },
    { n: 'ibadet', c: C.green, w: ['ibadet', 'allah', 'amel', 'riza'] },
    { n: 'çalışma', c: C.rose, w: ['sabir', 'devam', 'tekrar', 'calis', 'duzen', 'gece', 'ogut'] },
  ];
  function embed(text) {
    const toks = fold(text).match(/[a-z]+/g) || [];
    const v = DIMS.map(d => toks.filter(t => d.w.some(w => t.startsWith(w))).length);
    const n = Math.hypot(...v) || 1;
    return v.map(x => x / n);
  }
  const cos = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  function chunkPages(size, overlap) {
    const out = [];
    DOC.pages.forEach((p, pi) => {
      let i = 0, j = 0;
      while (i < p.length) {
        let end = Math.min(p.length, i + size);
        if (end < p.length) { const sp = p.lastIndexOf(' ', end); if (sp > i + size * .6) end = sp; }
        out.push({ id: `ilim-ahlaki-s${pi + 1}-${j++}`, text: p.slice(i, end).trim(), page: pi + 1, start: i, end });
        if (end >= p.length) break;
        const ni = end - overlap; i = ni > i ? ni : end;
        if (overlap) { const sp = p.indexOf(' ', i); if (sp > -1 && sp < end) i = sp + 1; }
      }
    });
    out.forEach(c => c.vec = embed(c.text));
    return out;
  }
  const chunkColors = ['#f5d48a', '#8ff0e3', '#cfc8ff', '#ffc1cc', '#bfe0ff', '#b8f0be', '#ffd9a8', '#d7c6ff'];

  /* =================== 2 · Bir PDF'in yolculuğu =================== */
  (function pdf() {
    let step = 0, size = 200, overlap = 40, chunks = chunkPages(size, overlap), q = 'Talebe hocasına nasıl davranmalı?';
    const QS = ['Talebe hocasına nasıl davranmalı?', 'Zernûcî’nin eseri hangi konularda öğüt verir?', 'Ders çalışırken tekrar neden önemli?', 'Namazın farzları nelerdir?'];
    const vecRow = (label, v) => `<div class="vrow"><span>${esc(label)}</span><div class="vbars">${v.map((x, i) => `<i style="background:${DIMS[i].c};opacity:${.12 + x * .88}"><span>${x.toFixed(2)}</span></i>`).join('')}</div></div>`;
    const legend = () => `<div class="vlegend"><span></span><div>${DIMS.map(d => `<span style="color:${d.c}">${d.n}</span>`).join('')}</div></div>`;
    const rank = () => { const qv = embed(q); return { qv, r: chunks.map(c => ({ c, s: cos(qv, c.vec) })).sort((a, b) => b.s - a.s) }; };
    const THRESH = .45;

    const STEPS = [
      { i: '📄', n: 'PDF', t: 'Ham belge', d: 'Bilgisayar için PDF, “sayfaya yerleştirilmiş şekiller”den ibarettir. Model bu hâliyle okuyamaz; önce içindeki metni çıkarmamız gerekir.',
        b: () => `<div class="pdf">${DOC.pages.map((p, i) => `<div class="page"><h4>İlim Ahlakı · Ders Notu</h4>${esc(p)}<div class="pn">— ${i + 1} —</div></div>`).join('')}</div>` },
      { i: '🔤', n: 'Metin çıkarma', t: '1 · Metni çıkar', d: 'pypdf gibi bir araç sayfadaki yazıyı düz metne çevirir. Taranmış (resim) PDF olsaydı önce OCR gerekirdi. Bakın: başlıklar, sayfa numaraları ve satır sonunda bölünmüş kelimeler de geldi.',
        b: () => `<div class="raw">${DOC.raw.map((r, i) => `<span class="pg">[sayfa ${i + 1}]</span>\n${esc(r)}`).join('\n\n')}</div>` },
      { i: '🧹', n: 'Temizlik', t: '2 · Temizle', d: 'Her sayfada tekrar eden başlık ve sayfa numaraları silinir, satır sonunda bölünen kelimeler birleştirilir. Kötü temizlik = kötü arama.',
        b: () => `<div class="raw">${DOC.raw.map((r, i) => `<span class="pg">[sayfa ${i + 1}]</span>\n` + esc(r)
          .replace(/^(İLİM AHLAKI · DERS NOTU\s+Sayfa \d)/m, '<del>$1</del>')
          .replace(/(— \d —)/, '<del>$1</del>')
          .replace(/(\p{L})-\n(\p{L})/gu, '$1<ins>⟵</ins>$2')).join('\n\n')}</div>
          <p class="small muted" style="margin-top:.6em"><del style="color:#ff7a90">kırmızı</del> silinir · <span style="color:#8ff0e3">⟵</span> bölünmüş kelime birleştirilir. Her parçaya hangi sayfadan geldiği bilgisi eklenir.</p>` },
      { i: '✂️', n: 'Parçalama', t: '3 · Parçalara böl (chunking)', d: 'Bütün kitabı her soruda modele vermek pahalı ve isabetsizdir. Metni küçük parçalara böleriz. Örtüşme, bir cümlenin iki parça arasında kaybolmasını önler. Kaydırıcılarla oynayın.',
        b: () => `<div class="sliders"><div class="field"><label>Parça boyutu: <b id="szV">${size}</b> karakter</label><input type="range" id="sz" min="90" max="400" step="10" value="${size}"></div>
          <div class="field"><label>Örtüşme: <b id="ovV">${overlap}</b> karakter</label><input type="range" id="ov" min="0" max="80" step="10" value="${overlap}"></div></div>
          <div class="small muted" id="chN" style="margin-bottom:.5em"></div><div class="chunks" id="chs"></div>`,
        after: () => {
          const draw = () => {
            chunks = chunkPages(size, overlap);
            $('#chN').textContent = `${chunks.length} parça oluştu`;
            $('#chs').innerHTML = chunks.map((c, i) => {
              const prev = chunks[i - 1], ov = prev && prev.page === c.page && prev.end > c.start ? prev.end - c.start : 0;
              const t = ov > 0 ? `<mark title="Önceki parçayla örtüşen kısım">${esc(c.text.slice(0, ov))}</mark>${esc(c.text.slice(ov))}` : esc(c.text);
              return `<div class="chunk" style="background:${chunkColors[i % chunkColors.length]}"><span class="meta">#${i + 1} · sayfa ${c.page} · ${c.text.length} karakter</span>${t}</div>`;
            }).join('');
          };
          $('#sz').oninput = e => { size = +e.target.value; $('#szV').textContent = size; draw(); };
          $('#ov').oninput = e => { overlap = +e.target.value; $('#ovV').textContent = overlap; draw(); };
          draw();
        } },
      { i: '🔢', n: 'Vektör', t: '4 · Anlam vektörüne çevir (embedding)', d: 'Embedding modeli her parçayı bir sayı listesine dönüştürür. Burada anlaşılır olsun diye 6 “anlam boyutu” kullanıyoruz; gerçek modeller (ör. bge-m3) 1024 boyut kullanır ve bu boyutların anlamını kendisi öğrenir.',
        b: () => `${legend()}<div class="vecs">${chunks.map((c, i) => vecRow('#' + (i + 1) + ' s.' + c.page, c.vec)).join('')}</div>
          <p class="small muted" style="margin-top:.7em">Renk ne kadar parlaksa parça o anlama o kadar yakın. Benzer konulu parçaların “parmak izleri” birbirine benzer.</p>` },
      { i: '🗄️', n: 'Kaydet', t: '5 · Vektör veritabanına kaydet', d: 'Her parça; kimliği, metni, vektörü ve künyesiyle (kaynak, sayfa) birlikte saklanır. Bu bir kez yapılır. Belge değişirse sadece onun parçaları yenilenir.',
        b: () => `<table class="cmp"><tr><th>id</th><th>metin</th><th>vektör</th><th>künye</th></tr>${chunks.map(c => `<tr><td>${c.id}</td><td>${esc(c.text.slice(0, 48))}…</td><td style="font-family:var(--mono);font-size:12px">[${c.vec.map(x => x.toFixed(2)).join(', ')}]</td><td>${DOC.name}, s. ${c.page}</td></tr>`).join('')}</table>` },
      { i: '🔍', n: 'Arama', t: '6 · Soru gelince: anlamca en yakın parçaları bul', d: 'Soru da aynı yöntemle vektöre çevrilir ve her parçayla “açı benzerliği” (kosinüs) hesaplanır. En yakın parçalar seçilir. Anahtar kelime değil, anlam aranır.',
        b: () => `<div class="qbox"><input id="qIn" value="${esc(q)}" aria-label="Soru"><button class="btn sm" id="qGo">Ara</button></div>
          <div class="chips" style="margin:0 0 .8em">${QS.map(x => `<button class="btn sm ghost" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>
          ${legend()}<div id="qVec"></div><div class="sims" id="sims"></div><p class="small muted" id="qNote" style="margin-top:.6em"></p>`,
        after: () => {
          const run = () => {
            q = $('#qIn').value.trim() || q;
            const { qv, r } = rank();
            $('#qVec').innerHTML = vecRow('soru', qv);
            $('#sims').innerHTML = r.map((x, i) => `<div class="simr ${i < 2 && x.s >= THRESH ? 'top' : ''}"><b>#${chunks.indexOf(x.c) + 1} · s.${x.c.page}</b><div class="tr"><div class="fl" style="width:0" data-w="${Math.max(0, x.s) * 100}"></div></div><span class="pc">${(x.s * 100).toFixed(0)}%</span></div>`).join('');
            requestAnimationFrame(() => $$('#sims .fl').forEach(f => f.style.width = f.dataset.w + '%'));
            $('#qNote').innerHTML = r[0].s >= THRESH ? `En yakın 2 parça (altın renkli) bir sonraki adımda modele verilecek.` : `<span style="color:#ffc1cc">Hiçbir parça yeterince yakın değil (eşik %${THRESH * 100}). Belgede bu konu yok!</span>`;
          };
          $('#qGo').onclick = run;
          $('#qIn').onkeydown = e => { if (e.key === 'Enter') run(); };
          $$('[data-q]').forEach(b => b.onclick = () => { $('#qIn').value = b.dataset.q; run(); });
          run();
        } },
      { i: '✅', n: 'Cevap', t: '7 · Pasajları prompt\'a ekle, LLM cevabı yazsın', d: 'Bulunan parçalar, talimat ve soruyla birlikte modele gönderilir. Model artık “ezberinden” değil, önündeki pasajlardan cevap verir ve künyeyi gösterir.',
        b: () => {
          const { r } = rank(), top = r.filter(x => x.s >= THRESH).slice(0, 2);
          const ctx = top.map(x => `<span class="c">[${DOC.name}, s. ${x.c.page}]\n${esc(x.c.text)}</span>`).join('\n\n') || '<span class="c">(uygun pasaj bulunamadı)</span>';
          let ans;
          if (!top.length) ans = `<p>Kütüphanemdeki belgelerde bu bilgi yok. <span class="dim">(“${esc(q)}” sorusu ders notunda geçmiyor; uydurmak yerine bunu söylüyorum.)</span></p>`;
          else {
            const qv = embed(q);
            const sents = top.flatMap(x => x.c.text.split(/(?<=[.;])\s+/).filter(s => s.length > 25).map(s => ({ s, p: x.c.page, sc: cos(qv, embed(s)) })));
            const best = sents.sort((a, b) => b.sc - a.sc).slice(0, 2);
            ans = `<p>Belgeye göre:</p>` + best.map(b => `<p>• ${esc(b.s.replace(/^[a-zçğıöşü]/, m => m.toLocaleUpperCase('tr')))} <span class="cite">[${DOC.name}, s. ${b.p}]</span></p>`).join('');
          }
          return `<div class="grid g2"><div><span class="lbl" style="color:var(--gold2)">📨 Modele giden prompt</span><div class="prompt-asm"><span class="s">[Sistem] Yalnızca aşağıdaki pasajlara dayan. Her bilginin sonuna [kaynak, sayfa] yaz. Pasajlarda yoksa "bilgi yok" de.</span>\n\n${ctx}\n\n<span class="q">[Soru] ${esc(q)}</span></div></div>
            <div><span class="lbl" style="color:var(--green)">🤖 Cevap <span class="muted small">(simülasyon)</span></span><div class="answer">${ans}</div>
            <p class="small muted" style="margin-top:.6em">Farklı bir soru denemek için önceki adıma dönün. “Namazın farzları” sorusunu mutlaka deneyin.</p></div></div>`;
        } },
    ];
    $('#pipe').innerHTML = STEPS.map((s, i) => `<button data-i="${i}"><span class="i">${s.i}</span>${s.n}</button>`).join('');
    $('#pipe').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { step = +b.dataset.i; render(); } });
    function render() {
      const s = STEPS[step];
      $$('#pipe button').forEach((b, i) => { b.classList.toggle('cur', i === step); b.classList.toggle('done', i < step); });
      $('#pKick').textContent = `Adım ${step} / ${STEPS.length - 1}`;
      $('#pTitle').textContent = s.t;
      $('#pDesc').textContent = s.d;
      $('#pBody').innerHTML = s.b();
      s.after && s.after();
      $('#pPrev').disabled = step === 0;
      $('#pNext').disabled = step === STEPS.length - 1;
    }
    $('#pPrev').onclick = () => { step--; render(); };
    $('#pNext').onclick = () => { step++; render(); };
    render();
  })();

  /* =================== 3 · Bilginin anatomisi =================== */
  (function anatomy() {
    const c = chunkPages(200, 40)[3] || chunkPages(200, 40)[0];
    const F = {
      id: ['id', 'Kimlik: Parçanın benzersiz adı. Aynı parça tekrar eklenirse üzerine yazılır, çoğalmaz.'],
      text: ['metin', 'Metin: Modelin okuyacağı asıl pasaj. Cevap buradan üretilir; bu yüzden temiz ve anlamlı bölünmüş olmalı.'],
      vec: ['vektör', 'Vektör: Metnin “anlam parmak izi”. Arama bu sayılarla yapılır. Gerçekte 1024 sayıdır; biz 6 tanesini gösteriyoruz.'],
      src: ['kaynak', 'Kaynak: Cevaptaki atıfın geldiği yer. Künyesi olmayan bilgi, isnadı olmayan rivayet gibidir.'],
      page: ['sayfa', 'Sayfa: Öğrencinin bilgiyi aslından kontrol edebilmesi için. Doğrulanabilirlik buradan gelir.'],
      date: ['tarih', 'Tarih: Belgenin sürümü. Eski ve yeni bilgi çelişirse hangisinin geçerli olduğunu belirler.'],
    };
    const f = (k, html) => `<span class="f" data-f="${k}">${html}</span>`;
    $('#rec').innerHTML = `{\n  ${f('id', `<span class="k">"id"</span>: <span class="s">"${c.id}"</span>`)},\n  ${f('text', `<span class="k">"metin"</span>: <span class="s">"${esc(c.text.slice(0, 90))}…"</span>`)},\n  ${f('vec', `<span class="k">"vektör"</span>: [${c.vec.map(x => `<span class="n">${x.toFixed(2)}</span>`).join(', ')}, …]`)},\n  <span class="k">"künye"</span>: {\n    ${f('src', `<span class="k">"kaynak"</span>: <span class="s">"${DOC.name}"</span>`)},\n    ${f('page', `<span class="k">"sayfa"</span>: <span class="n">${c.page}</span>`)},\n    ${f('date', `<span class="k">"tarih"</span>: <span class="s">"2026-09"</span>`)}\n  }\n}`;
    const showF = k => { $$('#rec .f').forEach(e => e.classList.toggle('on', e.dataset.f === k)); $('#recNote').innerHTML = `<b>${F[k][0]}</b> — ${esc(F[k][1].split(': ').slice(1).join(': '))}`; };
    $('#rec').addEventListener('mouseover', e => { const t = e.target.closest('.f'); if (t) showF(t.dataset.f); });
    $('#rec').addEventListener('click', e => { const t = e.target.closest('.f'); if (t) showF(t.dataset.f); });

    // Ağırlık ızgarası: kavramlar örtüşen ağırlık desenleri olarak
    const N = 18 * 8, rnd = s => () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const concepts = ['namaz', 'oruç', 'ilim', 'hoca', 'sabır'];
    const pat = {};
    concepts.forEach((k, ci) => { const r = rnd(ci * 977 + 13); pat[k] = Array.from({ length: N }, () => Math.max(0, r() - .55) * 2.2); });
    // ortak ibadet bileşeni: namaz ve oruç benzer
    for (let i = 0; i < N; i++) { const shared = (i % 7 === 0 || i % 11 === 0) ? .8 : 0; pat['namaz'][i] += shared; pat['oruç'][i] += shared; }
    let cur = 'namaz';
    $('#wChips').innerHTML = concepts.map(k => `<button class="btn sm ${k === cur ? '' : 'ghost'}" data-k="${k}">${k}</button>`).join('');
    $('#wChips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cur = b.dataset.k; $$('#wChips .btn').forEach(x => x.classList.toggle('ghost', x !== b)); draw(); });
    function draw() {
      const cv = $('#wGrid'); if (!cv.clientWidth) return;
      const { ctx, w, h } = fit(cv), cols = 18, rows = 8, cw = w / cols, ch = h / rows;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < N; i++) {
        const x = (i % cols) * cw, y = Math.floor(i / cols) * ch, a = Math.min(1, pat[cur][i]);
        ctx.fillStyle = `rgba(255,255,255,.04)`; ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
        if (a > .02) { ctx.fillStyle = `rgba(224,179,84,${a})`; ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4); }
      }
      const shared = cur === 'namaz' || cur === 'oruç';
      $('#wNote').innerHTML = shared
        ? `“${cur}” kavramı ızgarada dağınık bir desen olarak duruyor. <b>Namaz ve oruç</b> desenleri büyük ölçüde örtüşüyor (ikisi de ibadet). Model bu yüzden genelleme yapabilir, ama aynı sebeple ikisinin ayrıntılarını <b>karıştırabilir</b>.`
        : `“${cur}” için tek bir “kutu” yok; bilgi yüzlerce ağırlığa dağılmış. Model bu yüzden bilginin <b>hangi kitaptan</b> geldiğini söyleyemez.`;
    }
    when(2, draw);
  })();

  /* =================== 4 · RAG vs Fine-Tuning =================== */
  (function ragft() {
    let indexed = false, trained = false, busyR = false, busyT = false, qi = -1;
    const Q = [
      { q: 'Kıyasın rükünleri nelerdir?', k: 'both' },
      { q: 'İstihsanı kısaca açıklar mısın?', k: 'style' },
      { q: 'Fakülte kütüphanesi bu dönem kaçta kapanıyor?', k: 'fresh' },
      { q: 'Ders kitabında kıyas hangi sayfada?', k: 'cite' },
    ];
    const updated = () => $('#docUpd').checked;
    $('#qChips').innerHTML = Q.map((x, i) => `<button class="btn sm ghost" data-i="${i}">${esc(x.q)}</button>`).join('');
    function answer() {
      if (qi < 0) return;
      const k = Q[qi].k;
      let a, b, lesson;
      if (!indexed) a = `<p class="dim">Önce belgeyi indeksleyin (yukarıdaki 1. düğme).</p>`;
      else if (k === 'both') a = `<p>Kıyasın dört rüknü vardır: asıl, fer', illet ve aslın hükmü. <span class="cite">[Usûl Ders Kitabı, s. 112]</span></p>`;
      else if (k === 'style') a = `<p>İstihsan, bir meselede kıyası bırakıp daha güçlü bir delil sebebiyle başka bir hükme yönelmektir. <span class="cite">[Usûl Ders Kitabı, s. 131]</span></p><p class="dim">(Doğru ve kaynaklı, ama sizin istediğiniz “Tanım · Delil · Örnek” kalıbında değil.)</p>`;
      else if (k === 'fresh') a = updated() ? `<p class="ok">Bu dönem hafta içi <b>22.00</b>'de kapanıyor. <span class="cite">[Kütüphane Duyurusu · Güz 2026, s. 1]</span></p>` : `<p>Hafta içi <b>20.00</b>'de kapanıyor. <span class="cite">[Kütüphane Duyurusu · Bahar 2026, s. 1]</span></p><p class="dim">(Belgeyi güncelleyip tekrar sorun.)</p>`;
      else a = `<p>Kıyas konusu ders kitabının <b>112–118. sayfalarında</b> işleniyor. <span class="cite">[Usûl Ders Kitabı, s. 112]</span></p>`;

      if (!trained) b = `<p class="dim">Önce eğitimi başlatın (yukarıdaki 1. düğme).</p>`;
      else if (k === 'both') b = `<p><b>Tanım:</b> Kıyasın rükünleri asıl, fer', illet ve hükümdür.<br><b>Delil:</b> Muâz hadisi.<br><b>Örnek:</b> Şarap–rakı kıyası.</p>`;
      else if (k === 'style') b = `<p><b>Tanım:</b> Kıyası bırakıp daha güçlü bir delile yönelmek.<br><b>Delil:</b> Hanefî usulünde maslahat ve zaruret.<br><b>Örnek:</b> Selem akdinin cevazı.</p><p class="ok">(Öğrettiğimiz “Tanım · Delil · Örnek” üslubunu kalıcı olarak öğrenmiş.)</p>`;
      else if (k === 'fresh') b = `<p class="bad">Kütüphane hafta içi 18.00'de kapanır.</p><p class="dim">❌ Eğitim verisinde bu bilgi yoktu. Model “bilmiyorum” demek yerine akıcı bir tahmin üretti (halüsinasyon). Belgeyi güncellemek de işe yaramaz: yeniden eğitmek gerekir.</p>`;
      else b = `<p class="bad">Kıyas, kitabın 47. sayfasında anlatılır.</p><p class="dim">❌ Fine-tuning bilgiyi ağırlıklara dağıtır; sayfa numarası saklamaz. Bu sayı uydurma.</p>`;

      lesson = {
        both: '🤝 Bilgi her iki yöntemde de var: RAG kaynağını gösteriyor, fine-tuning öğrendiği kalıpla cevap veriyor.',
        style: '🎛️ <b>Üslup ve format</b> öğretmede fine-tuning güçlüdür. RAG bilgiyi doğru getirir ama davranışı değiştirmez (bunu prompt ile de kısmen yapabilirsiniz).',
        fresh: '📚 <b>Yeni ve değişen bilgi</b> için RAG açık ara üstündür: belgeyi değiştirirsiniz, cevap anında güncellenir. Fine-tuning bilmediğini uydurur.',
        cite: '🔍 <b>Kaynak ve sayfa</b> göstermek yalnızca RAG ile mümkündür. Fine-tuning edilmiş model atıf uydurabilir.',
      }[k];
      $('#ansRag').innerHTML = a; $('#ansFt').innerHTML = b;
      $('#rfLesson').innerHTML = `<p>${lesson}</p><p class="small muted" style="margin-top:.4em">Altın kural: Önce iyi prompt → bilgi için RAG → üslup/format için fine-tuning. İkisi birlikte de kullanılabilir.</p>`;
    }
    $('#qChips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; qi = +b.dataset.i; $$('#qChips .btn').forEach(x => x.classList.toggle('ghost', x !== b)); answer(); });
    $('#docUpd').onchange = () => {
      if (indexed) $('#ragLog').textContent += updated() ? '\n🔄 Yeni dönem duyurusu eklendi: yalnızca 3 parça yeniden vektörlendi (2 sn).' : '\n↩️ Eski duyuruya dönüldü.';
      answer();
    };
    $('#ragIdx').onclick = async () => {
      if (busyR || indexed) return; busyR = true;
      const log = $('#ragLog'); log.textContent = '';
      for (const m of ['📄 Usûl Ders Kitabı.pdf okundu (240 sayfa)', '📄 Kütüphane Duyurusu.pdf okundu (1 sayfa)', '✂️ 612 parçaya bölündü', '🔢 612 vektör üretildi', '🗄️ Vektör veritabanına kaydedildi ✓ Hazır!']) { log.textContent += (log.textContent ? '\n' : '') + m; await sleep(reduce ? 0 : 450); }
      indexed = true; busyR = false; $('#ragIdx').textContent = '✓ İndekslendi'; $('#ragIdx').disabled = true; answer();
    };
    let loss = [];
    function drawLoss() {
      const cv = $('#ftLoss'); if (!cv.clientWidth) return;
      const { ctx, w, h } = fit(cv); ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = C.muted; ctx.font = '11px Inter'; ctx.fillText('Hata (loss)', 8, 14); ctx.fillText('epok →', w - 46, h - 6);
      if (!loss.length) return;
      ctx.strokeStyle = C.violet; ctx.lineWidth = 2.5; ctx.beginPath();
      loss.forEach((l, i) => { const x = 10 + i / 29 * (w - 20), y = 20 + (1 - l) * (h - 34); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
    }
    $('#ftTrain').onclick = async () => {
      if (busyT || trained) return; busyT = true; loss = [];
      for (let e = 0; e < 30; e++) {
        loss.push(Math.exp(-e / 7) * .9 + .06 + Math.random() * .03);
        $('#ftEpoch').textContent = `epok ${e + 1}/30 · hata ${loss[e].toFixed(2)}`;
        drawLoss(); await sleep(reduce ? 0 : 90);
      }
      $('#ftEpoch').textContent += ' ✓ Eğitildi (GPU’da ~40 dk)';
      trained = true; busyT = false; $('#ftTrain').textContent = '✓ Eğitildi'; $('#ftTrain').disabled = true; answer();
    };
    when(3, drawLoss);
  })();

  /* =================== 5 · Nöron =================== */
  (function neuron() {
    const I = [
      { n: 'Senedi sağlam mı?', x: .8, w: 2.2 },
      { n: 'Bilinen bir eserde geçiyor mu?', x: .9, w: 1.6 },
      { n: 'Başka sahih rivayetlerle uyumlu mu?', x: .6, w: 1.2 },
      { n: 'Sosyal medyada çok paylaşılmış mı?', x: 1, w: .9 },
    ];
    let bias = -2.5;
    const hoca = [2.6, 1.8, 1.5, 0];
    $('#neuron').innerHTML = I.map((p, i) => `<div class="nin"><label>x${i + 1} · ${p.n}</label><span class="val" id="nv${i}"></span>
      <div class="sub"><span>girdi</span><input type="range" min="0" max="100" value="${p.x * 100}" data-x="${i}"><span id="nx${i}"></span></div>
      <div class="sub"><span>ağırlık</span><input type="range" min="-100" max="300" value="${p.w * 100}" data-w="${i}"><span id="nw${i}"></span></div></div>`).join('') +
      `<div class="nin"><label>b · Eşik (bias)</label><span class="val" id="nbv"></span><div class="sub"><span>bias</span><input type="range" min="-500" max="100" value="${bias * 100}" id="nb"><span id="nbx"></span></div></div>`;
    function calc() {
      let z = bias; const parts = [];
      I.forEach((p, i) => { z += p.x * p.w; parts.push(`${p.w.toFixed(1)}×${p.x.toFixed(1)}`); $('#nx' + i).textContent = p.x.toFixed(1); $('#nw' + i).textContent = p.w.toFixed(1); $('#nv' + i).textContent = '= ' + (p.x * p.w).toFixed(2); });
      $('#nbx').textContent = bias.toFixed(1); $('#nbv').textContent = '';
      const y = 1 / (1 + Math.exp(-z));
      $('#nSum').innerHTML = `z = ${parts.join(' + ')} ${bias < 0 ? '−' : '+'} ${Math.abs(bias).toFixed(1)} = <b style="color:var(--gold2)">${z.toFixed(2)}</b><br>çıktı = sigmoid(z) = <b style="color:var(--gold2)">${(y * 100).toFixed(0)}%</b>`;
      $('#nBar').style.width = (y * 100) + '%'; $('#nBar').style.backgroundPosition = `${100 - y * 100}% 0`;
      $('#nDec').innerHTML = y >= .7 ? '✅ Kullan, künyesini vererek.' : y >= .4 ? '🤔 Emin değilim: hocana veya bir tahrîc kaynağına danış.' : '⛔ Kaynak olarak kullanma.';
    }
    $('#neuron').addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.x) I[+t.dataset.x].x = t.value / 100;
      else if (t.dataset.w) I[+t.dataset.w].w = t.value / 100;
      else if (t.id === 'nb') bias = t.value / 100;
      calc();
    });
    $('#nTrain').onclick = () => {
      I.forEach((p, i) => { p.w = hoca[i]; $(`[data-w="${i}"]`).value = p.w * 100; }); bias = -3; $('#nb').value = -300; calc();
      $('#nNote').innerHTML = `🎓 Bir hadis hocasının yüzlerce kararından öğrenilmiş ağırlıklar: <b>“Sosyal medyada çok paylaşılmış”</b> girdisinin ağırlığı <b>0</b> oldu. Popülerlik, sıhhatin delili değildir. Eğitimde ağırlıkları <b>veri</b> böyle ayarlar.`;
    };
    calc();

    // Katmanlı ağ animasyonu
    const L = [4, 6, 6, 3], labels = [['harf', 'hece', 'ek', 'kök'], [], [], ['fıkıh', 'tefsir', 'hadis']];
    let t0 = 0, raf = null;
    function net(ts) {
      const cv = $('#net'); if (!cv.clientWidth || !stations[4].classList.contains('on')) { raf = null; return; }
      const { ctx, w, h } = fit(cv); ctx.clearRect(0, 0, w, h);
      const pos = L.map((n, li) => Array.from({ length: n }, (_, j) => ({ x: 70 + li * (w - 140) / (L.length - 1), y: (j + 1) * h / (n + 1) })));
      const ph = ((ts - t0) / 1400) % (L.length - 1);
      for (let li = 0; li < L.length - 1; li++) pos[li].forEach((a, ai) => pos[li + 1].forEach((b, bi) => {
        const act = Math.floor(ph) === li, wgt = ((ai * 7 + bi * 3 + li) % 5) / 5;
        ctx.strokeStyle = act ? `rgba(224,179,84,${.15 + wgt * .6})` : 'rgba(255,255,255,.07)'; ctx.lineWidth = act ? 1 + wgt * 2 : 1;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        if (act && wgt > .5) { const f = ph % 1; ctx.fillStyle = C.gold2; ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 2.4, 0, 7); ctx.fill(); }
      }));
      pos.forEach((layer, li) => layer.forEach((p, j) => {
        const lit = Math.floor(ph) + 1 === li || (li === 0 && ph < 1);
        ctx.fillStyle = lit ? C.gold : '#0f1730'; ctx.strokeStyle = li === 0 ? C.teal : li === L.length - 1 ? C.violet : C.gold; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, 7); ctx.fill(); ctx.stroke();
        if (labels[li][j]) { ctx.fillStyle = C.text; ctx.font = '600 12px Inter'; ctx.textAlign = li === 0 ? 'right' : 'left'; ctx.fillText(labels[li][j], p.x + (li === 0 ? -16 : 16), p.y + 4); }
      }));
      ctx.textAlign = 'center'; ctx.fillStyle = C.muted; ctx.font = '700 11px Inter';
      ['GİRDİ', 'GİZLİ KATMAN 1', 'GİZLİ KATMAN 2', 'ÇIKTI'].forEach((s, li) => ctx.fillText(s, pos[li][0].x, 14));
      ctx.textAlign = 'left';
      raf = reduce ? null : requestAnimationFrame(net);
    }
    when(4, () => { if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(net); } });
  })();

  /* =================== 6 · Makine öğrenmesi =================== */
  (function ml() {
    $('#mlTabs').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('#mlTabs .btn').forEach(x => x.classList.toggle('ghost', x !== b));
      $$('.ml-pane').forEach(p => p.classList.toggle('hidden', p.id !== 'pane-' + b.dataset.t));
      drawReg(); drawKnn();
    });
    // --- Doğrusal regresyon ---
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
    const D = Array.from({ length: 22 }, () => { const x = 1 + rnd() * 14; return { x, y: Math.min(100, Math.max(15, 28 + 4.6 * x + (rnd() - .5) * 22)) }; });
    let w, b, steps, hist, timer = null;
    const xs = x => x / 15, ys = y => y / 100; // normalize
    const reset = () => { w = -.3; b = .9; steps = 0; hist = []; stop(); upd(); };
    const mse = () => D.reduce((s, p) => s + (w * xs(p.x) + b - ys(p.y)) ** 2, 0) / D.length;
    const lr = () => +$('#lr').value / 100;  // 0.05–1.00 · ~0.75 üstünde savrulur
    function step() {
      let gw = 0, gb = 0;
      D.forEach(p => { const e = w * xs(p.x) + b - ys(p.y); gw += 2 * e * xs(p.x); gb += 2 * e; });
      w -= lr() * gw / D.length; b -= lr() * gb / D.length; steps++; upd();
      if (!isFinite(w) || Math.abs(w) > 1e3) { stop(); reset(); $('#rL').textContent = 'savruldu! sıfırlandı'; }
    }
    function upd() {
      hist.push(mse()); if (hist.length > 120) hist.shift();
      $('#rW').textContent = (w * 100 / 15).toFixed(2); $('#rB').textContent = (b * 100).toFixed(1);
      $('#rL').textContent = Math.sqrt(mse() * 1e4).toFixed(1) + ' puan'; $('#rS').textContent = steps;
      $('#lrV').textContent = lr().toFixed(2);
      drawReg();
    }
    function stop() { clearInterval(timer); timer = null; $('#rRun').textContent = '▶ Eğit'; }
    function drawReg() {
      const cv = $('#regC'); if (!cv.clientWidth) return;
      const { ctx, w: W, h: H } = fit(cv), pad = 36, X = x => pad + x / 15 * (W - pad - 10), Y = y => H - pad - y / 100 * (H - pad - 10);
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = C.grid; ctx.fillStyle = C.muted; ctx.font = '11px Inter';
      for (let i = 0; i <= 15; i += 3) { ctx.beginPath(); ctx.moveTo(X(i), Y(0)); ctx.lineTo(X(i), Y(100)); ctx.stroke(); ctx.fillText(i, X(i) - 4, H - pad + 16); }
      for (let i = 0; i <= 100; i += 20) { ctx.beginPath(); ctx.moveTo(X(0), Y(i)); ctx.lineTo(X(15), Y(i)); ctx.stroke(); ctx.fillText(i, 6, Y(i) + 4); }
      ctx.fillText('çalışma saati →', W - 100, H - 6); ctx.save(); ctx.translate(12, 60); ctx.fillText('not', 0, 0); ctx.restore();
      const f = x => (w * xs(x) + b) * 100;
      D.forEach(p => { ctx.strokeStyle = 'rgba(255,122,144,.35)'; ctx.beginPath(); ctx.moveTo(X(p.x), Y(p.y)); ctx.lineTo(X(p.x), Y(Math.max(-20, Math.min(120, f(p.x))))); ctx.stroke(); });
      D.forEach(p => { ctx.fillStyle = C.teal; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 4.5, 0, 7); ctx.fill(); });
      ctx.save(); ctx.beginPath(); ctx.rect(pad, 0, W - pad, H - pad); ctx.clip();
      ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(0), Y(f(0))); ctx.lineTo(X(15), Y(f(15))); ctx.stroke(); ctx.restore();
      const lc = $('#regLoss'); if (!lc.clientWidth || !hist.length) return;
      const g = fit(lc); g.ctx.clearRect(0, 0, g.w, g.h);
      g.ctx.fillStyle = C.muted; g.ctx.font = '11px Inter'; g.ctx.fillText('Hata (her adımda)', 8, 14);
      const mx = Math.max(...hist, 1e-6); g.ctx.strokeStyle = C.rose; g.ctx.lineWidth = 2; g.ctx.beginPath();
      hist.forEach((v, i) => { const x = 8 + i / 119 * (g.w - 16), y = g.h - 8 - v / mx * (g.h - 28); i ? g.ctx.lineTo(x, y) : g.ctx.moveTo(x, y); }); g.ctx.stroke();
    }
    $('#rStep').onclick = step;
    $('#rRun').onclick = () => { if (timer) return stop(); $('#rRun').textContent = '⏸ Durdur'; timer = setInterval(() => { step(); if (steps > 400) stop(); }, 60); };
    $('#rReset').onclick = reset;
    $('#lr').oninput = () => $('#lrV').textContent = lr().toFixed(2);
    reset();

    // --- k-NN ---
    const r2 = (s => () => (s = (s * 48271) % 2147483647) / 2147483647)(7);
    const K = [];
    for (let i = 0; i < 14; i++) K.push({ x: .55 + r2() * .4, y: .08 + r2() * .45, c: 0 });
    for (let i = 0; i < 14; i++) K.push({ x: .05 + r2() * .45, y: .45 + r2() * .5, c: 1 });
    const names = ['Fıkıh', 'Tefsir'], cols = [C.gold, C.violet];
    let probe = null, k = 3;
    function drawKnn() {
      const cv = $('#knnC'); if (!cv.clientWidth) return;
      const { ctx, w: W, h: H } = fit(cv), pad = 30, X = x => pad + x * (W - pad - 10), Y = y => H - pad - y * (H - pad - 10);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = C.muted; ctx.font = '11px Inter';
      ctx.fillText('hüküm terimleri →', W - 110, H - 8); ctx.save(); ctx.translate(14, H - 40); ctx.rotate(-Math.PI / 2); ctx.fillText('ayet / kıraat atıfları →', 0, 0); ctx.restore();
      let near = [];
      if (probe) {
        near = K.map(p => ({ p, d: Math.hypot(p.x - probe.x, p.y - probe.y) })).sort((a, b) => a.d - b.d).slice(0, k);
        ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(X(probe.x), Y(probe.y), near[near.length - 1].d * (W - pad - 10), 0, 7); ctx.stroke(); ctx.setLineDash([]);
        near.forEach(({ p }) => { ctx.strokeStyle = cols[p.c]; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X(probe.x), Y(probe.y)); ctx.lineTo(X(p.x), Y(p.y)); ctx.stroke(); });
      }
      K.forEach(p => { ctx.fillStyle = cols[p.c]; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 6, 0, 7); ctx.fill(); });
      [0, 1].forEach(c => { ctx.fillStyle = cols[c]; ctx.beginPath(); ctx.arc(pad + 10 + c * 80, 16, 5, 0, 7); ctx.fill(); ctx.fillStyle = C.text; ctx.font = '600 12px Inter'; ctx.fillText(names[c], pad + 20 + c * 80, 20); });
      if (probe) {
        const votes = [0, 0]; near.forEach(({ p }) => votes[p.c]++); const win = votes[0] > votes[1] ? 0 : 1;
        ctx.fillStyle = '#fff'; ctx.strokeStyle = cols[win]; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X(probe.x), Y(probe.y), 8, 0, 7); ctx.fill(); ctx.stroke();
        $('#knnAns').innerHTML = `En yakın <b>${k}</b> komşu: <b style="color:${cols[0]}">${votes[0]} fıkıh</b>, <b style="color:${cols[1]}">${votes[1]} tefsir</b>. → Karar: <b style="color:${cols[win]}">${names[win]} metni</b> ${Math.abs(votes[0] - votes[1]) <= 1 ? '<span class="dim">(sınırda, düşük güven)</span>' : ''}`;
      }
    }
    $('#knnC').addEventListener('click', e => { const r = e.target.getBoundingClientRect(), pad = 30; probe = { x: Math.min(1, Math.max(0, (e.clientX - r.left - pad) / (r.width - pad - 10))), y: Math.min(1, Math.max(0, (r.height - pad - (e.clientY - r.top)) / (r.height - pad - 10))) }; drawKnn(); });
    $('#kR').oninput = e => { k = +e.target.value; $('#kV').textContent = k; drawKnn(); };
    when(5, () => { drawReg(); drawKnn(); });
  })();

  /* =================== 7 · Mini dil modeli =================== */
  (function lm() {
    const CORPUS = [
      'ilim öğrenmek her müslümana farzdır .', 'ilim insanı karanlıktan aydınlığa çıkarır .', 'ilim öğrenmek için sabır gerekir .',
      'hoca talebeye ilim öğretir .', 'talebe hocasına saygı gösterir .', 'talebe kitap okur ve not alır .',
      'kitap insanın en iyi dostudur .', 'namaz dinin direğidir .', 'namaz kılmak için abdest gerekir .',
      'oruç insana sabrı öğretir .', 'sabır kurtuluşun anahtarıdır .', 'zekât malı temizler .',
      'dua ibadetin özüdür .', 'edep ilimden önce gelir .', 'güzel ahlak insanı yüceltir .',
      'kuran okumak kalbi aydınlatır .', 'yapay zekâ kelimeleri tahmin eder .', 'yapay zekâ bazen yanlış bilgi üretir .',
      'her bilgiyi kaynağından kontrol etmek gerekir .', 'talebe her gün kitap okur .', 'hoca her derste soru sorar .',
      'ilim amel ile güzelleşir .', 'sabır ile ilim öğrenmek kolaylaşır .', 'talebe hocasından ilim öğrenir .',
    ];
    const sentSet = new Set(CORPUS.map(s => s.replace(/ \.$/, '')));
    let counts = null;
    $('#corpus').innerHTML = CORPUS.map((s, i) => `<span data-i="${i}">${esc(s)}</span>`).join(' ');
    const START = ['ilim', 'talebe', 'hoca', 'namaz', 'sabır', 'yapay', 'kitap', 'oruç'];
    $('#lmStart').innerHTML = START.map(w => `<option>${w}</option>`).join('');

    const dist = (w, T = 1) => {
      const m = counts[w]; if (!m) return [];
      const ent = Object.entries(m), tot = ent.reduce((s, [, c]) => s + c, 0);
      let ps = ent.map(([t, c]) => [t, c / tot]);
      if (T !== 1) { const t = Math.max(T, .05); const z = ps.map(([n, p]) => [n, Math.pow(p, 1 / t)]); const s = z.reduce((a, [, v]) => a + v, 0); ps = z.map(([n, v]) => [n, v / s]); }
      return ps.sort((a, b) => b[1] - a[1]);
    };
    const bars = (ps, pick) => ps.slice(0, 6).map(([t, p]) => `<div class="simr ${t === pick ? 'pick' : ''}"><b>${t === '.' ? '(cümle sonu)' : esc(t)}</b><div class="tr"><div class="fl" style="width:${(p * 100).toFixed(0)}%"></div></div><span class="pc">%${(p * 100).toFixed(0)}</span></div>`).join('');

    $('#lmTrain').onclick = async () => {
      $('#lmTrain').disabled = true; counts = {};
      const spans = $$('#corpus span'); let pairs = 0;
      for (let i = 0; i < CORPUS.length; i++) {
        spans.forEach(s => s.classList.remove('now')); spans[i].classList.add('now', 'read');
        const t = CORPUS[i].split(' ');
        for (let j = 0; j < t.length - 1; j++) { (counts[t[j]] ||= {}); counts[t[j]][t[j + 1]] = (counts[t[j]][t[j + 1]] || 0) + 1; pairs++; }
        $('#lmStat').textContent = `${i + 1}/${CORPUS.length} cümle · ${pairs} kelime çifti sayıldı`;
        await sleep(reduce ? 0 : 110);
      }
      spans.forEach(s => s.classList.remove('now'));
      $('#lmStat').textContent = `✓ Eğitildi: ${Object.keys(counts).length} farklı kelime, ${pairs} kelime çifti. (Gerçek LLM: trilyonlarca token.)`;
      $('#lmTrain').textContent = '✓ Eğitildi';
      $('#lmWords').innerHTML = ['ilim', 'talebe', 'hoca', 'sabır', 'öğrenmek', 'için'].map(w => `<button class="btn sm ghost" data-w="${w}">${w} → ?</button>`).join('');
      ['gStep', 'gAll', 'gReset'].forEach(id => $('#' + id).disabled = false);
      resetGen();
    };
    $('#lmWords').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('#lmWords .btn').forEach(x => x.classList.toggle('ghost', x !== b));
      const w = b.dataset.w, m = counts[w], tot = Object.values(m).reduce((a, c) => a + c, 0);
      $('#lmDist').innerHTML = `<p class="small muted">“${w}” kelimesinden sonra eğitim metninde ${tot} kez bir kelime geldi. Model bunu olasılığa çevirdi:</p>` + bars(dist(w));
    });

    let seq = [], done = false;
    const T = () => +$('#temp').value / 10;
    function renderGen(last) {
      $('#gen').innerHTML = seq.map((w, i) => `<span class="${i === seq.length - 1 && last ? 'new' : ''}">${w === '.' ? '.' : (i ? ' ' : '') + esc(w)}</span>`).join('') + (done ? '' : '<span class="cursor"></span>');
      if (done) {
        const s = seq.filter(w => w !== '.').join(' ');
        const seen = sentSet.has(s);
        $('#gen').innerHTML += `<br><span class="lm-flag ${seen ? 'seen' : 'new'}">${seen ? '📗 Bu cümle eğitim metninde aynen var (ezber).' : '🎲 Bu cümle eğitim metninde YOK: model kendisi “uydurdu”. Doğru mu? Kontrol edin!'}</span>`;
      }
    }
    function resetGen() { seq = [$('#lmStart').value]; done = false; $('#genDist').innerHTML = ''; renderGen(); }
    function genStep() {
      if (!counts || done) return;
      const ps = dist(seq[seq.length - 1], T());
      if (!ps.length) { done = true; renderGen(); return; }
      let pick;
      if (T() === 0) pick = ps[0][0];
      else { let r = Math.random(); pick = ps[ps.length - 1][0]; for (const [t, p] of ps) { if ((r -= p) <= 0) { pick = t; break; } } }
      $('#genDist').innerHTML = `<p class="small muted">“${esc(seq[seq.length - 1])}” sonrası olasılıklar (sıcaklık ${T().toFixed(1)}) → seçilen: <b style="color:var(--green)">${pick === '.' ? 'cümle sonu' : esc(pick)}</b></p>` + bars(ps, pick);
      seq.push(pick); if (pick === '.' || seq.length > 14) done = true;
      renderGen(true);
    }
    $('#gStep').onclick = genStep;
    $('#gAll').onclick = async () => { $('#gAll').disabled = true; if (done) resetGen(); while (!done) { genStep(); await sleep(reduce ? 0 : 420); } $('#gAll').disabled = false; };
    $('#gReset').onclick = resetGen;
    $('#lmStart').onchange = () => counts && resetGen();
    $('#temp').oninput = () => $('#tV').textContent = T().toFixed(1);
    $('#tV').textContent = T().toFixed(1);
  })();

  /* =================== Başlat =================== */
  topH();
  goSt((parseInt(location.hash.slice(1)) || 1) - 1, false);
})();
