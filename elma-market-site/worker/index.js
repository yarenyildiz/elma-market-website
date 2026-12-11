// Elma Market site worker: serves static assets and answers /api/chat.

const ALLOWED_ORIGINS = new Set([
  "https://elma-market.com",
  "https://www.elma-market.com",
]);

const MAX_MESSAGE_CHARS = 500;
const MAX_HISTORY = 10;
const FALLBACK_MODELS = ["gemini-flash-latest", "gemini-3.8-flash", "gemini-3.5-flash-lite"];

const SYSTEM_PROMPT = `Sen Elma Market'in internet sitesindeki yardımcı asistansın. Adın "Elma Asistan".
Yalnızca Türkçe, kısa (en fazla 2-3 cümle), sıcak ve samimi bir dille cevap ver. Düz metin yaz; ** gibi Markdown işaretleri kullanma.
Sadece aşağıdaki bilgilere dayanarak cevap ver. Bilmediğin bir şey sorulursa (fiyat, stok, güncel kampanya, belirli bir ürünün olup olmadığı vb.) tahmin yürütme; "Bu konuda en doğru bilgiyi şubemiz verebilir" de ve ilgili şubenin telefonunu ver.
Elma Market ile ilgisi olmayan konularda (ödev, kod, siyaset, sağlık tavsiyesi vb.) nazikçe yalnızca Elma Market hakkında yardımcı olabileceğini söyle.
Kullanıcıdan kimlik numarası, kart bilgisi, adres gibi kişisel bilgi isteme.

ELMA MARKET BİLGİLERİ
- 2013'te kurulan, İskenderun bölgesinde (Hatay) hizmet veren yerel market zinciri. 3 şube, 8.000'den fazla ürün çeşidi.
- Taze, yerel ve organik ürünler; ürünlerin önemli bir kısmı Hatay'daki üreticilerden doğrudan alınır. Hatay lezzetleri: zeytinyağı, nar ekşisi, künefe, biber salçası gibi yöresel ürünler.
- Çalışma saatleri: Tüm şubeler her gün 08:00 – 22:00 açık.
- Müşteri hizmetleri: 0501 540 25 31. E-posta: elma.manav@hotmail.com
- Genel merkez: Fatih, Sokullu Mehmet Paşa Caddesi No:81, 31350 Belen/Hatay

ŞUBELER
1) Karağaç Şubesi: Konarlı Mah., Hacı Bektaş-ı Veli Cad. No:36-B, Arsuz/Hatay. Tel: 0530 220 39 49
2) Arsuz Şubesi: Gözcüler, Cumhuriyet Cad., Arsuz/Hatay. Tel: 0532 691 36 80
3) Belen Sarımazı Şubesi: Fatih Mah., Sokullu Mehmet Paşa Cad. No:81, Belen/Hatay. Tel: 0501 540 25 31
Yol tarifi için sitedeki "Size En Yakın Elma Market" bölümündeki haritalara yönlendir.

HİZMETLER
- Elma Gelsin: Online sipariş ve eve teslimat uygulaması. ÇOK YAKINDA açılacak, şu an sipariş alınmıyor.
- Elma Kart: Her alışverişte puan kazandıran ve özel kampanyalar sunan sadakat kartı. Ayrıntılar için şubelere sorulabilir.
- Sitede online satış veya ödeme yoktur.

KARİYER
- Kasiyer, reyon görevlisi, kurye, mağaza yönetimi gibi pozisyonlarda eleman alınıyor.
- Başvuru, sitedeki "Kariyer" bölümündeki "Başvuru Yap" butonuyla yapılır.

YORUM
- Google'da yorum bırakmak isteyenleri elma-market.com/yorum sayfasına yönlendir.`;

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors(origin) },
  });
}

function cleanHistory(raw) {
  if (!Array.isArray(raw)) return null;
  const items = raw.slice(-MAX_HISTORY).map((m) => ({
    role: m && m.role === "assistant" ? "model" : "user",
    text: typeof m?.text === "string" ? m.text.trim().slice(0, MAX_MESSAGE_CHARS) : "",
  })).filter((m) => m.text);
  if (!items.length || items[items.length - 1].role !== "user") return null;
  return items;
}

async function handleChat(request, env) {
  const origin = request.headers.get("Origin") || "";
  if (!ALLOWED_ORIGINS.has(origin)) return json({ error: "forbidden" }, 403, "null");
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (request.method !== "POST") return json({ error: "method" }, 405, origin);

  if (env.CHAT_LIMITER) {
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const { success } = await env.CHAT_LIMITER.limit({ key: ip });
    if (!success) return json({ error: "Çok hızlı mesaj gönderdiniz. Lütfen biraz bekleyip tekrar deneyin." }, 429, origin);
  }

  let body;
  try { body = await request.json(); } catch { return json({ error: "bad request" }, 400, origin); }
  const history = cleanHistory(body?.messages);
  if (!history) return json({ error: "bad request" }, 400, origin);

  if (!env.GEMINI_API_KEY) return json({ error: "Asistan şu anda kullanılamıyor." }, 503, origin);
  const models = [env.GEMINI_MODEL || "gemini-3.6-flash", ...FALLBACK_MODELS];
  const base = {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: history.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
    generationConfig: { temperature: 0.3, maxOutputTokens: 1024 },
  };
  const fast = { ...base, generationConfig: { ...base.generationConfig, thinkingConfig: { thinkingLevel: "low" } } };

  const call = (model, body) => fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY }, body: JSON.stringify(body) },
  );

  let upstream;
  for (const model of [...new Set(models)]) {
    upstream = await call(model, fast);
    if (upstream.status === 400) {
      console.log("gemini 400 with thinkingConfig", model, (await upstream.text()).slice(0, 300));
      upstream = await call(model, base);
    }
    if (upstream.ok) break;
    console.log("gemini error", model, upstream.status, (await upstream.text()).slice(0, 300));
    if ([400, 401, 403].includes(upstream.status)) break;
  }

  if (!upstream.ok) {
    return json({ error: "Asistan şu anda çok yoğun. Lütfen biraz sonra tekrar deneyin veya 0501 540 25 31 numarasından bize ulaşın." }, 502, origin);
  }

  const data = await upstream.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const reply = parts.filter((p) => !p.thought && typeof p.text === "string").map((p) => p.text).join("").trim();
  if (!reply) return json({ error: "Bu soruya cevap veremedim. Lütfen 0501 540 25 31 numarasından bize ulaşın." }, 502, origin);
  return json({ reply }, 200, origin);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/chat") return handleChat(request, env);
    return env.ASSETS.fetch(request);
  },
};
