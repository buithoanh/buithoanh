// Dán toàn bộ đoạn này vào DevTools > Console, trên trang Schaeffler đang mở
// (vehiclelifetimesolutions.schaeffler.in/...p-TA-298-WB16FL4000). Chờ đến khi tải xong file schaeffler-wb.json.
(async () => {
  const CODES = ["WB24FL6000","WB20FL5000","WB16FM4005","WB18FL4500","WB16FL4000","WB21FL5250","WB28FL7000",
    "WB17FL4250","WB26FL6500","WB22FL5500","WB18CN4500","WB22FM5505","WB24CN6000","WB14FL3500","WB22CN5500",
    "WB20CN5000","WB26CN6500","WB14CN3500","WB19FL4750","WB16CN4000"];
  const urls = performance.getEntriesByType("resource").map(e => e.name);
  const apiUrl = urls.find(u => /\/components\?/.test(u)) || urls.find(u => /\/occ\/v2\//.test(u));
  const out = { found_api: apiUrl || null, resource_sample: urls.filter(u => !/\.(js|css|woff2?|svg|png|jpe?g|webp)(\?|$)/.test(u)).slice(0, 80), products: {} };
  if (!apiUrl) { console.warn("Không thấy API trong Network, hãy F5 trang rồi chạy lại."); }
  const u = apiUrl ? new URL(apiUrl) : null;
  const base = u ? u.origin + u.pathname.replace(/\/cms\/components$|\/components$/, "").replace(/\/cms$/, "") : "";
  const qs = u ? `lang=${u.searchParams.get("lang") || "en_GB"}&curr=${u.searchParams.get("curr") || "INR"}` : "";
  out.base = base;
  const toDataUrl = async (src) => {
    try { const r = await fetch(src, { credentials: "include" }); if (!r.ok) return null;
      const b = await r.blob(); return await new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); });
    } catch (e) { return null; }
  };
  for (const code of CODES) {
    const rec = { code };
    const tries = [
      `${base}/products/TA-298-${code}?fields=FULL&${qs}`,
      `${base}/products/search?query=${code}&fields=FULL&${qs}`,
    ];
    for (const t of tries) {
      try { const r = await fetch(t, { credentials: "include", headers: { Accept: "application/json" } });
        rec[t] = r.status; if (r.ok) { rec.data = await r.json(); rec.from = t; break; }
      } catch (e) { rec[t] = String(e); }
    }
    // Ảnh: lấy mọi URL ảnh trong dữ liệu, tải về dạng base64
    const imgs = new Set();
    JSON.stringify(rec.data || {}).replace(/"url"\s*:\s*"([^"]+\.(?:jpe?g|png|webp)[^"]*)"/gi, (_, x) => imgs.add(x));
    rec.images = [];
    for (const src of imgs) {
      const abs = src.startsWith("http") ? src : location.origin + src;
      rec.images.push({ src: abs, data: await toDataUrl(abs) });
    }
    out.products[code] = rec;
    console.log(code, rec.data ? "OK" : "KHÔNG CÓ DỮ LIỆU", rec.images.length, "ảnh");
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: "application/json" }));
  a.download = "schaeffler-wb.json"; a.click();
  console.log("XONG — gửi file schaeffler-wb.json cho Claude.");
})();
