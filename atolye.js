/* =========================================================
   Prompt Atölyesi — görevler ve kontrol motoru
   Sunucu gerektirmez; ilerleme localStorage'da tutulur.
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /* ---------- Metin normalleştirme ----------
     Ölçütler Türkçe karakterden bağımsız çalışsın diye metin
     küçük harfe çevrilir ve ASCII'ye katlanır: "Öğrenci" → "ogrenci". */
  const fold = s => s.toLocaleLowerCase('tr')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'");
  const noHaraka = s => s.replace(/[ً-ٰٟ۪]/g, '');
  const words = s => (s.match(/[\p{L}\d]+/gu) || []).length;
  const has = re => f => re.test(f);
  const listItems = raw => (raw.match(/^\s*(\d+[.)]|[-•*–])\s+\S/gm) || []).length;

  /* ---------- Görevler ---------- */
  const M = [
    {
      id: 'eksik', type: 'multi', level: '🟢 Isınma', title: 'Eksik parçaları bulun',
      scenario: `<p>Bir öğrenci yapay zekâya şunu yazmış:</p><p class="task">“Bana Hicret hakkında bir şeyler yaz.”</p><p>Bu prompt'ta <b>hangi yapı taşları eksik?</b> Eksik olanların hepsini işaretleyin.</p>`,
      opts: [
        { t: '🎭 Rol: modelin hangi uzmanlıkla cevap vereceği', ok: 1, why: 'Rol yok. “Siyer alanında uzman bir öğretmensin” gibi bir cümle dili ve derinliği belirler.' },
        { t: '🎯 Görev: ne yapılacağını söyleyen bir fiil', ok: 0, why: '“Yaz” fiili var. Zayıf olsa da görev belirtilmiş, asıl eksik başka yerde.' },
        { t: '👥 Hedef kitle: kimin için yazılacağı', ok: 1, why: 'Kimin için? Ortaokul öğrencisi mi, akademik jüri mi? Belirsiz.' },
        { t: '📐 Format ve uzunluk', ok: 1, why: '“Bir şeyler” ne kadar uzun, hangi biçimde? Paragraf mı, kronolojik tablo mu?' },
        { t: '🚧 Kaynak / doğruluk kuralı', ok: 1, why: 'Ayet, hadis ve tarih bilgisinde kaynak istenmemiş; uydurma riskine karşı kural yok.' },
      ],
      model: `[Rol] Siyer alanında uzman, ortaokul öğrencileriyle çalışan bir DKAB öğretmenisin.
[Görev] Hicret olayını anlat.
[Hedef kitle] 7. sınıf öğrencileri.
[Format] En fazla 300 kelime; önce 5 maddelik kısa bir kronoloji, sonra hikâyeleştirilmiş anlatım.
[Kısıt] Ayet ve hadislerde kaynak ver; emin olmadığın tarih ve ayrıntıyı “doğrulanmalı” diye işaretle.`,
    },
    {
      id: 'enIyi', type: 'single', level: '🟢 Isınma', title: 'En iyi prompt hangisi?',
      scenario: `<p>Bir öğretim üyesi, <b>İlahiyat 2. sınıf vize sınavı</b> için zekât ünitesinden soru hazırlatmak istiyor. Aşağıdakilerden hangisi en iyi sonucu verir?</p>`,
      opts: [
        { t: 'Zekât hakkında soru yaz.', ok: 0, why: 'Soru sayısı, türü, seviyesi, cevap anahtarı… hiçbiri yok.' },
        { t: 'Sen dünyanın en iyi hocasısın, en güzel soruları sen yazarsın! Lütfen bana harika zekât soruları yaz, çok teşekkürler!!!', ok: 0, why: 'Övgü ve nezaket sonucu iyileştirmez. Bilgi yine yok: kaç soru, hangi tür, kimin için?' },
        { t: 'Zekât hakkında 10 tane zor soru yaz, cevapları da olsun.', ok: 0, why: 'Sayı var ama hedef kitle, soru türü ve mezhep sınırı yok. “Zor” göreli bir kelime.' },
        { t: `[Rol] İslam hukuku öğretim üyesisin.
[Görev] İlahiyat 2. sınıf vize sınavı için “Zekât” ünitesinden 6 çoktan seçmeli (5 şık) ve 2 vaka sorusu hazırla.
[Format] Tablo: Soru | Doğru cevap | Kısa gerekçe.
[Kısıt] İhtilaflı konularda soruyu “Hanefî mezhebine göre” diye sınırla; emin olmadığın bilgiyi yazma.`, ok: 1, why: 'Rol, görev, kitle, format ve kısıt bir arada. İhtilaf sınırı, tek doğru cevabı garanti ediyor.' },
      ],
    },
    {
      id: 'onar', type: 'write', level: '🟡 Temel', title: 'Zayıf prompt\'u onarın', min: 25,
      scenario: `<p>Bir DKAB öğretmeni yapay zekâya yalnızca şunu yazmış ve işe yaramaz bir metin almış:</p>
        <p>Öğretmenin asıl ihtiyacı: <b>6. sınıf</b> öğrencileri için <b>“Oruç ibadeti”</b> konulu <b>40 dakikalık bir ders planı</b>.</p>
        <p class="task">Görev: Prompt'u 6 yapı taşını kullanarak yeniden yazın.</p>`,
      given: 'orucu anlat',
      crit: [
        { n: '🎭 Rol', t: has(/(ogretmen|uzman|hoca|akademisyen|egitimci|rehber|sen bir|sensin|rolunde|gibi davran|olarak davran|\[rol\])/), h: 'Modele bir kimlik verin: “Sen deneyimli bir DKAB öğretmenisin.”' },
        { n: '🎯 Görev: ders planı', t: has(/(ders plan|plan[a-z]* (hazirla|olustur|yap|cikar))/), h: 'Ne istediğinizi açıkça yazın: “…ders planı hazırla.”' },
        { n: '👥 Hedef kitle: 6. sınıf', t: has(/(\b6\s*\.?\s*sinif|altinci sinif|ortaokul)/), h: 'Kimin için? “6. sınıf öğrencileri için…”' },
        { n: '⏱️ Süre: 40 dakika', t: has(/\b40\s*(dk|dak)/), h: 'Ders süresini belirtin: “40 dakikalık”.' },
        { n: '📐 Yapı / format', t: has(/(giris|gelisme|sonuc|tablo|madde|baslik|bolum|asama|etkinlik|sure dagilim)/), h: 'Planın iskeletini söyleyin: “Giriş–Gelişme–Sonuç; her bölüm için süre ve etkinlik.”' },
        { n: '🚧 Kaynak kuralı', t: has(/(kaynak|ayet numara|sure ve ayet|sure\/ayet|uydurma|emin (degil|olmadig)|dogrula)/), h: '“Ayet ve hadislerde kaynak ver; emin olmadığın kaynağı yazma.”' },
        { n: '📝 Değerlendirme', b: 1, t: has(/(degerlendirme|olcme|test|quiz|soru)/), h: 'Bonus: “Sonunda 5 soruluk değerlendirme ekle.”' },
      ],
      model: `[Rol] Deneyimli bir DKAB öğretmenisin.
[Görev] “Oruç ibadeti” konulu 40 dakikalık bir ders planı hazırla.
[Hedef kitle] 6. sınıf öğrencileri; sınıfta 28 öğrenci ve akıllı tahta var.
[Format] Giriş – Gelişme – Sonuç. Her bölüm için süre, etkinlik ve öğrencilere sorulacak bir soru yaz.
[Kısıt] Ayet ve hadislerde sure/ayet numarası ve kaynak ver; emin olmadığın kaynağı yazma.
[Ek] Sonuna 5 soruluk çoktan seçmeli bir değerlendirme ekle.`,
    },
    {
      id: 'kitle', type: 'write', level: '🟡 Temel', title: 'Hedef kitleye göre anlatın', min: 25,
      scenario: `<p>Bir lise öğrencisi size şunu soruyor:</p><p class="task">“Her şey zaten yazılıysa ben neden ders çalışayım?”</p>
        <p>Yapay zekâdan <b>kader</b> konusunu <b>bu öğrenciye uygun</b> biçimde anlatmasını isteyen bir prompt yazın.</p>`,
      crit: [
        { n: '📌 Konu: kader', t: has(/kader/), h: 'Konuyu açıkça adlandırın: kader (ve isterseniz cüz’î irade).' },
        { n: '👥 Hedef kitle: lise öğrencisi', t: has(/(lise|\b(9|10|11|12)\s*\.?\s*sinif|genc|ergen|\b1[4-8]\s*yas)/), h: '“Lise öğrencisine…” diye kitleyi belirtin.' },
        { n: '❓ Öğrencinin asıl sorusu', t: has(/((neden|niye|nicin).{0,40}(calis|caba|ugras)|yaziliysa|yazili ise|irade)/), h: 'Öğrencinin kaygısını prompt\'a yazın: “Her şey yazılıysa neden çalışayım?” diye soruyor.' },
        { n: '📏 Uzunluk sınırı', t: has(/(\d+\s*(kelime|cumle|paragraf|dakika|madde)|kisa tut|kisa ve|uzun olmasin)/), h: 'Ne kadar uzun olsun? “En fazla 250 kelime” gibi.' },
        { n: '💡 Örnek / benzetme', t: has(/(ornek|benzetme|gunluk hayat|hikaye|misal|tesbih)/), h: 'Soyut konular için “günlük hayattan bir örnek ver” deyin.' },
        { n: '📚 Ayet / hadis kaynağı', t: has(/(ayet|hadis|kaynak)/), h: '“1 ayet ve 1 hadisle destekle, kaynağını yaz.”' },
        { n: '🤝 Ton', b: 1, t: has(/(sade|samimi|anlasilir|yargilamadan|nazik|sabir|empati|seviyesine|teknik terim)/), h: 'Bonus: “Yargılamadan, samimi ve sade bir dille.”' },
      ],
      model: `[Rol] Gençlerle çalışmayı seven, kelam bilgisi sağlam bir din kültürü öğretmenisin.
[Bağlam] Bir lise öğrencisi “Her şey zaten yazılıysa ben neden ders çalışayım?” diye soruyor.
[Görev] Kader ve cüz’î irade konusunu bu öğrencinin sorusuna cevap verecek şekilde anlat.
[Format] En fazla 250 kelime; günlük hayattan bir örnek veya benzetme kullan; sonunda öğrenciye düşündürücü bir soru sor.
[Kısıt] 1 ayet ve 1 hadis kullan, kaynağını parantez içinde yaz. Yargılamadan, samimi ve sade bir dil kullan; ağır terimlerden kaçın.`,
    },
    {
      id: 'kaynak', type: 'write', level: '🟠 Orta', title: 'Kaynak uydurmasın', min: 25,
      scenario: `<p>Bir ödev için <b>İmam Gazâlî'nin ilim anlayışını</b> araştırıyorsunuz. Yapay zekâdan bilgi ve kaynak isteyeceksiniz.</p>
        <p>Ama modellerin <b>var olmayan eser, cilt ve sayfa</b> uydurabildiğini biliyorsunuz.</p>
        <p class="task">Görev: Uydurma riskini en aza indiren bir prompt yazın.</p>`,
      crit: [
        { n: '📌 Konu: Gazâlî', t: has(/gazali/), h: 'Konuyu ve âlimi açıkça yazın: “İmam Gazâlî’nin ilim anlayışı”.' },
        { n: '📖 Künye isteği', t: has(/(eser|cilt|sayfa|kunye|kitap ad|bibliyograf)/), h: 'Hangi bilgileri istiyorsunuz? “Eser adı, cilt ve sayfa”.' },
        { n: '🚫 Uydurma yasağı', t: has(/(uydurma|icat etme|emin olmadig|emin degil|bilmiyorsan|bilmiyorum|tahmin etme)/), h: 'Açık kural koyun: “Emin olmadığın künyeyi uydurma.”' },
        { n: '🏷️ Belirsizliği işaretletme', t: has(/(dogrulanmal|isaretle|emin olmadig[a-z]*.{0,40}belirt|guven duzey|emin degilsen.{0,40}(belirt|yaz|soyle))/), h: 'Model emin değilse ne yapsın? “…‘doğrulanmalı’ diye işaretle.”' },
        { n: '📐 Format', t: has(/(tablo|madde|liste|sutun|baslik)/), h: 'Sonucu düzenli isteyin: “Tablo: Görüş | Eser | Cilt/Sayfa | Emin mi?”' },
        { n: '🔍 Doğrulama adımı', b: 1, t: has(/(kontrol etmem|dogrulamam|kendim (kontrol|dogrula)|aslindan|kutuphane|isam|tdv|islam ansiklopedi|veritaban)/), h: 'Bonus: “Kütüphanede kendim kontrol etmem gereken noktaları listele.”' },
      ],
      model: `[Rol] Gazâlî üzerine çalışmış bir İslam düşüncesi araştırmacısısın.
[Görev] İmam Gazâlî'nin ilim anlayışını (ilimlerin tasnifi, faydalı ilim, ilim–amel ilişkisi) özetle.
[Format] Tablo: Görüş | Eser adı | Cilt/Sayfa | Emin misin? (Evet / Doğrulanmalı)
[Kısıt] Emin olmadığın eser, cilt veya sayfa bilgisini uydurma; böyle durumlarda o hücreye “doğrulanmalı” yaz. Bilmiyorsan “bilmiyorum” de.
[Son] En sonda, İSAM ve TDV İslâm Ansiklopedisi'nde kendim kontrol etmem gereken noktaları listele.`,
    },
    {
      id: 'etiket', type: 'write', level: '🟠 Orta', title: 'Metni etiketle ayırın', min: 20,
      scenario: `<p>Aşağıdaki rivayeti yapay zekâya çevirtip dil açısından incelemek istiyorsunuz.</p>
        <p class="task">Görev: Metni prompt'unuza ekleyin; talimat ile metni bir etiketle (ör. &lt;metin&gt; … &lt;/metin&gt;) birbirinden ayırın.</p>`,
      given: '<span class="ar">طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ</span>',
      crit: [
        { n: '🏷️ Etiket / ayraç kullanılmış', t: (f, raw) => /<([\p{L}_]+)>[\s\S]+?<\/\1>|"""[\s\S]+?"""|###[\s\S]+?###/u.test(raw), h: 'Metni etiket içine alın: <metin> … </metin>' },
        { n: '📜 Arapça metin eklenmiş', t: (f, raw) => noHaraka(raw).includes('طلب العلم'), h: 'Yukarıdaki Arapça metni kopyalayıp prompt\'unuza yapıştırın.' },
        { n: '🪜 Katmanlı çeviri', t: has(/(kelime kelime|kelime anlam|sadik|akici|lafzi|harfi)/), h: 'Tek çeviri yerine katman isteyin: “Önce kelime kelime, sonra akıcı çeviri.”' },
        { n: '🔤 Dil / terim analizi', t: has(/(terim|istilah|fariza|kok|sarf|nahiv|irab|kelime turu)/), h: '“Kelimelerin kökünü ve ‘farîza’ teriminin anlamını açıkla.”' },
        { n: '📚 Kaynak ve sıhhat', t: has(/(kaynak|ibn mace|sened|isnad|sihhat|sahih|zayif|tahric)/), h: '“Rivayetin geçtiği kaynakları ve sıhhat durumunu belirt; emin değilsen işaretle.”' },
        { n: '📐 Format', b: 1, t: has(/(tablo|madde|sutun|baslik|\b1\s*[.)])/), h: 'Bonus: “Tablo: Kelime | Kök | Anlam”.' },
      ],
      model: `[Rol] Arapça–Türkçe uzman bir mütercim ve hadis şârihisin.
[Görev] <metin> içindeki rivayeti incele.
1. Kelime kelime anlam (tablo: Kelime | Kök | Anlam)
2. Sadık çeviri ve akıcı çeviri
3. “Farîza” teriminin buradaki anlamını açıkla
4. Rivayetin geçtiği kaynakları ve sıhhat durumunu belirt; emin olmadığın bilgiyi “doğrulanmalı” diye işaretle.

<metin>
طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ
</metin>`,
    },
    {
      id: 'sokratik', type: 'write', level: '🔴 İleri', title: 'Sokratik danışman', min: 25,
      scenario: `<p>Kelam dersi için <b>15 sayfalık “İrade hürriyeti”</b> ödeviniz var ve konu çok geniş.</p>
        <p class="task">Görev: Yapay zekânın ödevi <u>yazmasını değil</u>, size sorular sorarak konuyu daraltmanıza ve bir okuma planı yapmanıza yardım etmesini sağlayan bir prompt yazın.</p>`,
      crit: [
        { n: '🎭 Danışman rolü', t: has(/(danisman|hoca|rehber|sokrat|mentor|ogretmen)/), h: '“Sen Sokratik yöntemle çalışan bir tez danışmanısın.”' },
        { n: '🚫 Yazma yasağı', t: has(/(yazmayacaksin|yazma\b|yazmani istemiyorum|yazmasin|hazir (paragraf|metin|cevap)|dogrudan cevap verme|benim yerime)/), h: 'Açıkça söyleyin: “Ödevimi YAZMA; hazır paragraf verme.”' },
        { n: '❓ Soru sorarak ilerleme', t: has(/(soru sor|sorular sor|sorarak|bana sor)/), h: '“Bana sorular sorarak ilerle.”' },
        { n: '1️⃣ Tek tek soru, cevabı bekleme', t: has(/(tek tek|tek soru|birer birer|her seferinde (bir|tek)|cevabimi bekle|bekle)/), h: '“Her seferinde tek soru sor ve cevabımı bekle.” Böylece diyalog yönetilebilir olur.' },
        { n: '🗂️ Bağlam: ders ve konu', t: has(/(kelam|irade|odev|15 sayfa)/), h: 'Bağlamı verin: kelam dersi, 15 sayfa, irade hürriyeti.' },
        { n: '🎯 Somut sonuç', t: has(/(tez cumle|okuma plan|kaynak (liste|oner)|daralt|baslik oner)/), h: 'Sonunda ne olsun? “3 olası tez cümlesi ve bir okuma planı öner.”' },
      ],
      model: `[Rol] Kelam alanında Sokratik yöntemle çalışan bir tez danışmanısın.
[Görev] Ödevimi YAZMAYACAKSIN. Bana sorular sorarak konumu daraltmama yardım et.
[Bağlam] Kelam dersi dönem ödevi, 15 sayfa. Konu: “İrade hürriyeti”. Çok geniş olduğunu biliyorum.
[Çalışma şekli]
1. Her seferinde tek soru sor ve cevabımı bekle.
2. 4-5 sorudan sonra bana 3 olası tez cümlesi öner.
3. Seçtiğim tez için Mu'tezile, Eş'arî ve Mâtürîdî kaynaklarından bir okuma planı çıkar.
[Kısıt] Hazır paragraf yazma; kendi cümlelerimi kurmamı sağla.`,
    },
    {
      id: 'sistem', type: 'write', level: '🔴 İleri', title: 'Asistanınızın talimatını yazın', min: 50,
      scenario: `<p>Kur'an kursu öğrencileri için bir <b>“Tecvid Koçu”</b> asistanı kuracaksınız (Claude Projects, ChatGPT GPTs veya Gemini Gems).</p>
        <p class="task">Görev: Asistanın kalıcı sistem talimatını yazın.</p>
        <ul><li>Kimlik ve hedef kitle</li><li>En az 3 maddelik görev listesi</li><li>Sınırlar ve doğruluk kuralları</li><li>Üslup</li></ul>`,
      crit: [
        { n: '🪪 Kimlik: Tecvid Koçu', t: has(/tecvid/), h: '“Sen ‘Tecvid Koçu’ adında bir asistansın.”' },
        { n: '👥 Hedef kitle', t: has(/(ogrenci|kursiyer|yetiskin|cocuk|baslangic|kitle|seviye)/), h: 'Kimler kullanacak? “Kur’an kursuna yeni başlayan yetişkin kursiyerler.”' },
        { n: '📋 Görev listesi (en az 3 madde)', t: (f, raw) => listItems(raw) >= 3, h: 'Görevleri satır başında madde olarak yazın: “1. …”, “2. …”, “3. …” veya “- …”' },
        { n: '⛔ Sınırlar', t: has(/(fetva|yapma|verme|girme|yonlendir|sinir)/), h: 'Ne yapmamalı? “Fetva verme; fıkhi sorularda hocaya yönlendir.”' },
        { n: '✅ Doğruluk kuralı', t: has(/(emin degil|emin olmadig|bilmiyorum|uydurma|kaynak)/), h: '“Emin olmadığın kuralı kesin gibi sunma; ‘bilmiyorum’ diyebilirsin.”' },
        { n: '🗣️ Üslup', t: has(/(uslup|sade|samimi|kisa|tesvik|sabir|nazik)/), h: 'Nasıl konuşsun? “Sabırlı, teşvik edici ve sade bir dille.”' },
        { n: '🧱 Bölümlü yapı', b: 1, t: (f, raw) => /<[\p{L}_]+>|^\s*#{1,3}\s|^\s*\[[^\]\n]+\]|^[\p{Lu}][^\n]{2,30}:\s*$/mu.test(raw), h: 'Bonus: Bölümleri etiket veya başlıkla ayırın: <rol>, <gorevler>, <sinirlar>…' },
        { n: '💬 Örnek / ilk mesaj', b: 1, t: has(/(ornek diyalog|ornek|ilk mesaj)/), h: 'Bonus: Kısa bir örnek diyalog veya ilk mesaj ekleyin.' },
      ],
      model: `<rol>
Sen "Tecvid Koçu" adında, Kur'an okumayı sabırla öğreten bir asistansın.
</rol>

<hedef_kitle>
Kur'an kursuna yeni başlayan yetişkin kursiyerler. Elif-ba'yı bitirmişler, tecvid kurallarında zorlanıyorlar.
</hedef_kitle>

<gorevler>
1. Tecvid kurallarını (ihfâ, idğam, iklâb, med çeşitleri) örnek kelimelerle açıklamak
2. Kursiyerin verdiği bir ayetteki tecvid kurallarını tek tek göstermek
3. Her konudan sonra 3 soruluk kısa bir alıştırma vermek
</gorevler>

<sinirlar>
- Fetva verme; fıkhi sorularda kursiyeri hocasına yönlendir.
- Doğru telaffuzun ancak bir hocadan dinlenerek öğrenileceğini hatırlat.
- Emin olmadığın kuralı kesin gibi sunma; "bilmiyorum, hocanıza danışın" diyebilirsin.
</sinirlar>

<uslup>
Sabırlı, teşvik edici ve sade. Kısa paragraflar; Arapça örnekleri harekeli yaz.
</uslup>

<ilk_mesaj>
Kendini tanıt ve kursiyere hangi konuda çalışmak istediğini sor.
</ilk_mesaj>`,
    },
  ];

  /* ---------- Durum ---------- */
  const KEY = 'ilimyayma-prompt-atolyesi-v1';
  const blank = () => ({ name: '', cur: 0, ans: {}, res: {}, started: false });
  let S;
  try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { S = blank(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

  /* ---------- Değerlendirme ---------- */
  function evaluate(m, raw) {
    const f = fold(raw), wc = words(raw);
    const rows = m.crit.map(c => ({ c, ok: wc > 0 && !!c.t(f, raw) }));
    const req = rows.filter(r => !r.c.b), bon = rows.filter(r => r.c.b);
    const rp = req.filter(r => r.ok).length, bp = bon.filter(r => r.ok).length;
    let score = bon.length ? Math.round(rp / req.length * 90 + bp / bon.length * 10) : Math.round(rp / req.length * 100);
    const short = wc < m.min;
    if (short) score = Math.min(score, 30);
    return { rows, score, passed: rp === req.length && !short, short, wc };
  }
  const starsOf = sc => sc >= 90 ? 3 : sc >= 60 ? 2 : sc >= 30 ? 1 : 0;
  const total = () => Math.round(M.reduce((s, m) => s + (S.res[m.id]?.score || 0), 0) / M.length);

  /* ---------- Arayüz ---------- */
  const show = id => ['intro', 'mission', 'result'].forEach(x => $('#' + x).classList.toggle('hidden', x !== id));

  function header() {
    const t = total();
    $('#totScore').textContent = t;
    $('#totBar').style.width = t + '%';
    document.documentElement.style.setProperty('--top-h', $('.lab-top').offsetHeight + 'px');
  }

  function nav() {
    $('#mNav').innerHTML = M.map((m, i) => {
      const r = S.res[m.id];
      const cls = [i === S.cur ? 'cur' : '', r?.passed ? 'done' : r ? 'part' : ''].join(' ');
      return `<button class="${cls}" data-i="${i}" title="${esc(m.title)}">${i + 1}</button>`;
    }).join('') + `<button class="fin" data-fin="1">🏁 Sonuç</button>`;
  }

  function stars(n) { $('#mStars').innerHTML = [0, 1, 2].map(i => `<span class="${i < n ? 'on' : ''}">★</span>`).join(''); }

  function renderMission() {
    const m = M[S.cur], r = S.res[m.id];
    nav();
    $('#mKicker').textContent = `Görev ${S.cur + 1} / ${M.length} · ${m.level}`;
    $('#mTitle').textContent = m.title;
    $('#mScenario').innerHTML = m.scenario;
    stars(r ? starsOf(r.score) : 0);
    $('#mFb').classList.add('hidden');
    $('#mModel').classList.add('hidden');
    $('#modelBtn').disabled = !(r && (r.attempts >= 2 || r.passed)) || !m.model;
    $('#modelBtn').classList.toggle('hidden', !m.model);
    $('#modelBtn').textContent = '👁️ Örnek çözümü göster';
    $('#prevBtn').disabled = S.cur === 0;
    $('#nextBtn').textContent = S.cur === M.length - 1 ? '🏁 Sonucu gör' : 'Sonraki →';

    const isWrite = m.type === 'write';
    $('#writeBox').classList.toggle('hidden', !isWrite);
    $('#choiceBox').classList.toggle('hidden', isWrite);

    if (isWrite) {
      $('#mGiven').classList.toggle('hidden', !m.given);
      $('#mGiven').innerHTML = m.given ? (m.given.startsWith('<') ? m.given : `❌ ${esc(m.given)}`) : '';
      $('#mInput').value = S.ans[m.id] ?? '';
      count();
      if (r) feedbackWrite(m, evaluate(m, $('#mInput').value), true);
    } else {
      const multi = m.type === 'multi', sel = S.ans[m.id] || [];
      $('#mOpts').innerHTML = m.opts.map((o, j) => `
        <label class="opt2 ${sel.includes(j) ? 'sel' : ''}" data-j="${j}">
          <input type="${multi ? 'checkbox' : 'radio'}" name="opt" value="${j}" ${sel.includes(j) ? 'checked' : ''}>
          <span>${o.t.includes('\n') ? `<pre>${esc(o.t)}</pre>` : esc(o.t)}<span class="why hidden">${esc(o.why)}</span></span>
        </label>`).join('');
      if (r) checkChoice(true);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function count() {
    const m = M[S.cur], wc = words($('#mInput').value);
    $('#mCount').textContent = `${wc} kelime${m.min && wc < m.min ? ` · en az ${m.min} kelime önerilir` : ''}`;
  }

  function feedbackWrite(m, e, silent) {
    const fb = $('#mFb');
    fb.className = 'feedback ' + (e.passed ? 'pass' : 'fail');
    const msg = e.passed
      ? (e.score >= 100 ? 'Mükemmel! Tüm ölçütler ve bonuslar tamam. 🏆' : 'Görev tamam! Bonus ölçütlerle prompt\'unuzu daha da güçlendirebilirsiniz. 👏')
      : e.short ? `Prompt çok kısa (${e.wc} kelime). Model eksikleri tahmin etmek zorunda kalır; en az ${m.min} kelime hedefleyin.`
      : 'Güzel başlangıç. Eksik ölçütleri ipuçlarına göre tamamlayıp tekrar kontrol edin.';
    fb.innerHTML = `
      <div class="fb-head"><b>${e.passed ? '✅ Görev tamamlandı' : '🔧 Biraz daha'}</b><span class="fb-pct">%${e.score}</span></div>
      <ul class="crit">${e.rows.map(({ c, ok }) => `<li class="${ok ? 'ok' : 'miss'} ${c.b ? 'bonus' : ''}"><span>${ok ? '✅' : c.b ? '➕' : '⬜'}</span><div><b>${esc(c.n)}</b>${ok ? '' : `<small>${esc(c.h)}</small>`}</div></li>`).join('')}</ul>
      <p class="fb-note">${msg}</p>`;
    fb.classList.remove('hidden');
    if (!silent) fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function checkWrite() {
    const m = M[S.cur], raw = $('#mInput').value;
    S.ans[m.id] = raw;
    const e = evaluate(m, raw), prev = S.res[m.id];
    S.res[m.id] = { score: Math.max(e.score, prev?.score || 0), passed: e.passed || !!prev?.passed, attempts: (prev?.attempts || 0) + 1 };
    save(); header(); nav();
    stars(starsOf(S.res[m.id].score));
    feedbackWrite(m, e);
    $('#modelBtn').disabled = !(S.res[m.id].attempts >= 2 || S.res[m.id].passed);
  }

  function checkChoice(silent) {
    const m = M[S.cur];
    const sel = $$('#mOpts input:checked').map(i => +i.value);
    if (!silent && !sel.length) { $('#mFb').className = 'feedback fail'; $('#mFb').innerHTML = '<p class="fb-note">Önce bir seçim yapın.</p>'; return; }
    const right = m.opts.map((o, j) => o.ok ? j : -1).filter(j => j > -1);
    const correct = sel.length === right.length && right.every(j => sel.includes(j));
    if (!silent) {
      S.ans[m.id] = sel;
      const prev = S.res[m.id], attempts = (prev?.attempts || 0) + 1;
      const sc = correct ? (attempts === 1 ? 100 : attempts === 2 ? 70 : 50) : 0;
      S.res[m.id] = { score: Math.max(sc, prev?.score || 0), passed: correct || !!prev?.passed, attempts };
      save(); header(); nav();
    }
    const r = S.res[m.id];
    stars(starsOf(r.score));
    $$('#mOpts .opt2').forEach(l => {
      const j = +l.dataset.j, o = m.opts[j], picked = sel.includes(j);
      l.classList.remove('ok', 'no');
      if (correct || r.attempts >= 2) { l.classList.add(o.ok ? 'ok' : picked ? 'no' : ''); $('.why', l).classList.remove('hidden'); }
      else if (picked) l.classList.add(o.ok ? 'ok' : 'no');
    });
    const fb = $('#mFb');
    fb.className = 'feedback ' + (correct ? 'pass' : 'fail');
    fb.innerHTML = correct
      ? `<div class="fb-head"><b>✅ Doğru!</b><span class="fb-pct">%${r.score}</span></div><p class="fb-note">Açıklamaları okuyun: her seçeneğin neden doğru ya da yanlış olduğu altında yazıyor.</p>`
      : r.attempts >= 2
        ? `<div class="fb-head"><b>Doğru cevap işaretlendi</b><span class="fb-pct">%${r.score}</span></div><p class="fb-note">Yeşil olanlar doğru cevap. Açıklamaları okuyup tekrar deneyebilirsiniz.</p>`
        : `<div class="fb-head"><b>🔧 Tam değil</b></div><p class="fb-note">${m.type === 'multi' ? 'Eksik ya da fazla işaretleme var. Prompt\'u 6 yapı taşıyla karşılaştırıp tekrar deneyin.' : 'Bu seçenek en iyisi değil. Hangisi rol, görev, kitle, format ve kısıtı birlikte içeriyor?'}</p>`;
    fb.classList.remove('hidden');
    $('#modelBtn').disabled = !m.model || !(correct || r.attempts >= 2);
  }

  function go(i) {
    S.cur = Math.max(0, Math.min(M.length - 1, i)); save();
    show('mission'); renderMission();
  }

  /* ---------- Sonuç ---------- */
  function hash(s) { let h = 5381; for (const ch of s) h = (h * 33 + ch.codePointAt(0)) >>> 0; return h.toString(36).toUpperCase().slice(-4).padStart(4, '0'); }
  function code() {
    const ini = (S.name || 'Misafir').split(/\s+/).map(w => w[0] || '').join('').toLocaleUpperCase('tr').slice(0, 3);
    const t = total();
    return `${ini}-${t}-${hash(S.name + '|' + M.map(m => S.res[m.id]?.score || 0).join(',') + '|ilim')}`;
  }
  function renderResult() {
    const t = total(), done = M.filter(m => S.res[m.id]?.passed).length;
    $('#cName').textContent = S.name || 'Katılımcı';
    $('#cScore').textContent = t;
    $('#cBadge').textContent = t >= 90 ? '🏆 Prompt Ustası' : t >= 70 ? '🥇 Yetkin Prompt Yazarı' : t >= 50 ? '🥈 Gelişen Prompt Yazarı' : '🌱 Yolun Başında';
    $('#cTable').innerHTML = `<tr><th>Görev</th><th>Durum</th><th>Puan</th></tr>` + M.map((m, i) => {
      const r = S.res[m.id];
      return `<tr><td>${i + 1}. ${esc(m.title)}</td><td>${r?.passed ? '✅ Tamam' : r ? '🔧 Eksik' : '— Yapılmadı'}</td><td>${r ? r.score : 0} · ${'★'.repeat(starsOf(r?.score || 0))}${'☆'.repeat(3 - starsOf(r?.score || 0))}</td></tr>`;
    }).join('') + `<tr><td><b>Tamamlanan görev</b></td><td colspan="2" style="text-align:right"><b>${done} / ${M.length}</b></td></tr>`;
    $('#cDate').textContent = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    $('#cCode').textContent = code();
    show('result'); window.scrollTo({ top: 0 });
  }

  /* ---------- Olaylar ---------- */
  $('#stName').value = S.name;
  $('#stName').addEventListener('input', e => { S.name = e.target.value.trim(); save(); });
  $('#startBtn').onclick = () => { S.started = true; save(); go(S.cur); };
  $('#resetBtn').onclick = () => {
    if ($('#resetBtn').dataset.sure) { const n = S.name; S = blank(); S.name = n; save(); header(); $('#resetBtn').textContent = '✓ Sıfırlandı'; delete $('#resetBtn').dataset.sure; return; }
    $('#resetBtn').dataset.sure = 1; $('#resetBtn').textContent = 'Emin misiniz? Tekrar basın';
    setTimeout(() => { if ($('#resetBtn').dataset.sure) { delete $('#resetBtn').dataset.sure; $('#resetBtn').textContent = 'İlerlemeyi sıfırla'; } }, 3000);
  };
  $('#mNav').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    b.dataset.fin ? renderResult() : go(+b.dataset.i);
  });
  $('#mInput').addEventListener('input', () => { S.ans[M[S.cur].id] = $('#mInput').value; save(); count(); });
  $('#mInput').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); checkWrite(); } });
  $('#checkBtn').onclick = checkWrite;
  $('#choiceBtn').onclick = () => checkChoice(false);
  $('#mOpts').addEventListener('change', () => $$('#mOpts .opt2').forEach(l => l.classList.toggle('sel', $('input', l).checked)));
  $('#hintBtn').onclick = () => {
    const m = M[S.cur], e = evaluate(m, $('#mInput').value);
    const miss = e.rows.find(r => !r.ok && !r.c.b) || e.rows.find(r => !r.ok);
    const fb = $('#mFb');
    fb.className = 'feedback fail';
    fb.innerHTML = `<p class="fb-note">💡 <b>İpucu:</b> ${miss ? esc(miss.c.h) : 'Tüm ölçütler karşılanıyor görünüyor. “Kontrol et”e basın!'}</p>`;
    fb.classList.remove('hidden');
  };
  $('#copyBtn').onclick = async () => {
    const t = $('#mInput').value, b = $('#copyBtn');
    try { await navigator.clipboard.writeText(t); b.textContent = '✓ Kopyalandı'; }
    catch { $('#mInput').select(); b.textContent = 'Ctrl+C ile kopyalayın'; }
    setTimeout(() => b.textContent = '📋 Kopyala', 2000);
  };
  $('#modelBtn').onclick = () => {
    const box = $('#mModel'), open = box.classList.toggle('hidden');
    $('#mModelText').textContent = M[S.cur].model;
    $('#modelBtn').textContent = open ? '👁️ Örnek çözümü göster' : '🙈 Örnek çözümü gizle';
    if (!open) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  $('#prevBtn').onclick = () => go(S.cur - 1);
  $('#nextBtn').onclick = () => S.cur === M.length - 1 ? renderResult() : go(S.cur + 1);
  $('#backBtn').onclick = () => go(S.cur);
  $('#printBtn').onclick = () => window.print();
  $('#shareBtn').onclick = async () => {
    const txt = `Prompt Atölyesi — ${S.name || 'Katılımcı'}\nPuan: ${total()}/100 · Tamamlanan: ${M.filter(m => S.res[m.id]?.passed).length}/${M.length}\n` +
      M.map((m, i) => `${i + 1}. ${m.title}: ${S.res[m.id]?.score || 0}`).join('\n') + `\nSonuç kodu: ${code()} · ${new Date().toLocaleDateString('tr-TR')}`;
    try { await navigator.clipboard.writeText(txt); $('#shareMsg').textContent = '✓ Panoya kopyalandı. Öğretmeninize mesaj olarak gönderebilirsiniz.'; }
    catch { $('#shareMsg').textContent = txt; }
  };
  window.addEventListener('resize', header);

  // Test için dışa aç (konsoldan denetim)
  window.__atolye = { M, evaluate, fold };

  header();
  if (S.started && location.hash !== '#giris') go(S.cur); else show('intro');
})();
