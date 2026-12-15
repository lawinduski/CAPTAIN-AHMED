// Dashboard pages that control what visitors see: offers, testimonials, gallery, site settings.
import { db, state, nowStr, compressImage, safeUrl } from "../core.js";
import { doc, addDoc, setDoc, updateDoc, deleteDoc, collection } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { store, subscribe, logAction } from "./store.js";
import { $, ic, esc, val, toast, fail, confirmBox, empty } from "./ui.js";

const DEFAULT_IMG = "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80";
const input = (id, label, attrs = "") => `<label class="a-label"><span>${label}</span><input id="${id}" class="a-input" ${attrs}></label>`;
const area = (id, label, attrs = "") => `<label class="a-label"><span>${label}</span><textarea id="${id}" rows="2" class="a-input" ${attrs}></textarea></label>`;

/* ================= offers and courses ================= */
const OFFER_FIELDS = { oTitle: "title", oPrice: "price", oDiscount: "discountPrice", oDuration: "duration", oImgUrl: "image", oDesc: "desc",
  oTitleAr: "title_ar", oTitleEn: "title_en", oDescAr: "desc_ar", oDescEn: "desc_en", oDurAr: "duration_ar", oDurEn: "duration_en" };

export const offers = {
  mount(root) {
    let editing = null;
    root.innerHTML = `<div class="a-card space-y-4"><h3 class="view-title" id="oTitleHead">زێدەکرنا گەشت یان کۆرسەکێ نوو</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label class="a-label"><span>جۆر</span><select id="oCat" class="a-input"><option value="travel">گەشت و ڤیزا</option><option value="institute">کۆرسێن C.G.T</option></select></label>
        ${input("oTitle", "ناڤ (بادینی) *", 'maxlength="120"')}
        ${input("oPrice", "نرخ *", 'maxlength="30" placeholder="$450"')}
        ${input("oDiscount", "نرخێ داشکاندنێ (ئارەزوومەندانە)", 'maxlength="30"')}
        ${input("oDuration", "ماوە", 'maxlength="60" placeholder="٧ شەڤ و ٨ ڕۆژ"')}
        ${input("oImgUrl", "لینکێ وێنەی (https) یان فایلەکێ هەلبژێرە", 'dir="ltr" maxlength="600"')}
        <label class="a-label"><span>وێنە ژ مۆبایل/کۆمپیوتەری</span><input id="oImgFile" type="file" accept="image/*" class="a-input"></label>
        ${area("oDesc", "وردەکاری (بادینی)", 'maxlength="500"')}
      </div>
      <details class="rounded-xl border border-slate-700 p-3"><summary class="text-xs font-bold text-sky-400 cursor-pointer">وەرگێڕان بۆ عەرەبی و ئینگلیزی (ئارەزوومەندانە)</summary>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
          ${input("oTitleAr", "ناڤ بۆ عەرەبی", 'maxlength="120"')}${input("oTitleEn", "Title in English", 'dir="ltr" maxlength="120"')}
          ${input("oDurAr", "ماوە بۆ عەرەبی", 'maxlength="60"')}${input("oDurEn", "Duration in English", 'dir="ltr" maxlength="60"')}
          ${area("oDescAr", "وردەکاری بۆ عەرەبی", 'maxlength="500"')}${area("oDescEn", "Details in English", 'dir="ltr" maxlength="500"')}
        </div></details>
      <div class="flex gap-2"><button id="oSave" class="a-btn gold">${ic("check", "ic-sm")} بەلاڤکرن</button><button id="oCancel" class="a-btn hidden">پاشگەزبوون</button></div></div>
      <div id="oList" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"></div>`;

    const reset = () => {
      editing = null;
      Object.keys(OFFER_FIELDS).forEach((i) => { $("#" + i).value = ""; });
      $("#oImgFile").value = ""; $("#oCat").value = "travel";
      $("#oTitleHead").textContent = "زێدەکرنا گەشت یان کۆرسەکێ نوو";
      $("#oCancel").classList.add("hidden");
    };
    const draw = () => {
      $("#oList").innerHTML = store.offers.length ? store.offers.map((o) => `<article class="a-card space-y-3" data-id="${esc(o.id)}">
        ${safeUrl(o.image) ? `<img src="${esc(safeUrl(o.image))}" alt="" loading="lazy" class="w-full h-32 object-cover rounded-xl">` : ""}
        <div class="flex items-start justify-between gap-2"><h4 class="font-extrabold text-white text-sm">${esc(o.title)}</h4><span class="chip">${o.category === "travel" ? "گەشت" : "کۆرس"}</span></div>
        <div class="text-sm font-extrabold text-amber-400">${esc(o.discountPrice || o.price)}</div>
        <div class="flex gap-2"><button data-act="edit" class="a-btn">${ic("edit", "ic-sm")} دەستکاری</button><button data-act="del" class="a-btn danger">${ic("trash", "ic-sm")}</button></div></article>`).join("") : `<div class="col-span-full">${empty()}</div>`;
    };
    async function save() {
      const title = val("oTitle"), price = val("oPrice");
      if (!title || !price) return toast("ناڤ و نرخی بنڤیسە.", "bad");
      $("#oSave").disabled = true;
      try {
        const file = $("#oImgFile").files[0];
        const payload = { category: $("#oCat").value };
        Object.entries(OFFER_FIELDS).forEach(([id, k]) => { payload[k] = val(id); });
        payload.image = file ? await compressImage(file) : (payload.image || DEFAULT_IMG);
        payload.duration = payload.duration || "بەردەستە";
        if (editing) { await updateDoc(doc(db, "offers", editing), payload); logAction("offer.update", editing); }
        else { const r = await addDoc(collection(db, "offers"), { ...payload, createdAt: Date.now() }); logAction("offer.create", r.id); }
        reset(); toast("هاتە بەلاڤکرن.");
      } catch (e) { fail(e); } finally { $("#oSave").disabled = false; }
    }
    root.onclick = async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.id === "oSave") return save();
      if (b.id === "oCancel") return reset();
      const id = b.closest("[data-id]")?.dataset.id, o = store.offers.find((x) => x.id === id);
      if (!o) return;
      if (b.dataset.act === "edit") {
        editing = id; $("#oCat").value = o.category;
        Object.entries(OFFER_FIELDS).forEach(([i, k]) => { $("#" + i).value = o[k] || ""; });
        $("#oTitleHead").textContent = "دەستکاریکرنا: " + o.title; $("#oCancel").classList.remove("hidden");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (await confirmBox(`(${o.title}) بهێتە ژێبرن؟`)) {
        try { await deleteDoc(doc(db, "offers", id)); logAction("offer.delete", id); toast("هاتە ژێبرن."); } catch (err) { fail(err); }
      }
    };
    return subscribe("offers", draw);
  }
};

/* ================= testimonials ================= */
export const testimonials = {
  mount(root) {
    root.innerHTML = `<div class="a-card space-y-3"><h3 class="view-title">بۆچوونەکا نوو</h3>
      <p class="text-[11px] text-slate-400">تەنها بۆچوونێن ڕاستەقینە یێن کڕیارێن خۆ بنڤیسە. دێ ل پەڕەیا سەرەکی و پەڕەیا «دەربارە» دیار بن.</p>
      ${input("tName", "ناڤێ کڕیاری *", 'maxlength="60"')}${area("tText", "بۆچوون *", 'maxlength="400" rows="3"')}
      <button id="tSave" class="a-btn gold w-fit">${ic("check", "ic-sm")} زێدەکرن</button></div><div id="tList" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>`;
    const draw = () => {
      $("#tList").innerHTML = store.testimonials.length ? store.testimonials.map((x) => `<article class="a-card space-y-2" data-id="${esc(x.id)}">
        <p class="text-sm text-slate-200 leading-relaxed">${esc(x.text)}</p><div class="flex items-center justify-between"><b class="text-xs text-amber-400">${esc(x.name)}</b>
        <button data-act="del" class="a-btn danger">${ic("trash", "ic-sm")}</button></div></article>`).join("") : `<div class="col-span-full">${empty()}</div>`;
    };
    root.onclick = async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.id === "tSave") {
        const name = val("tName"), text = val("tText");
        if (name.length < 2 || text.length < 5) return toast("ناڤ و بۆچوونێ بنڤیسە.", "bad");
        try { const r = await addDoc(collection(db, "testimonials"), { name, text, createdAt: Date.now() }); logAction("testimonial.create", r.id); $("#tName").value = $("#tText").value = ""; toast("هاتە زێدەکرن."); } catch (err) { fail(err); }
      } else if (b.dataset.act === "del" && await confirmBox("ئەڤ بۆچوونە بهێتە ژێبرن؟")) {
        try { const id = b.closest("[data-id]").dataset.id; await deleteDoc(doc(db, "testimonials", id)); logAction("testimonial.delete", id); } catch (err) { fail(err); }
      }
    };
    return subscribe("testimonials", draw);
  }
};

/* ================= gallery ================= */
export const gallery = {
  mount(root) {
    root.innerHTML = `<div class="a-card space-y-3"><h3 class="view-title">وێنەیێن نوو</h3>
      <p class="text-[11px] text-slate-400">وێنەیێن ڕاستەقینە یێن نڤیسینگەهێ، ستافی و کڕیاران. هەتا ١٢ وێنەیێن دوماهیێ ل وێبسایتی دیار دبن.</p>
      <input id="gFiles" type="file" accept="image/*" multiple class="a-input"><button id="gSave" class="a-btn gold w-fit">${ic("check", "ic-sm")} بارکرن</button></div>
      <div id="gList" class="grid grid-cols-2 md:grid-cols-4 gap-3"></div>`;
    const draw = () => {
      $("#gList").innerHTML = store.gallery.length ? store.gallery.map((x) => `<div class="a-card p-2 space-y-2" data-id="${esc(x.id)}">
        <img src="${esc(safeUrl(x.image))}" alt="" loading="lazy" class="w-full h-32 object-cover rounded-xl"><button data-act="del" class="a-btn danger w-full">${ic("trash", "ic-sm")}</button></div>`).join("") : `<div class="col-span-full">${empty()}</div>`;
    };
    root.onclick = async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.id === "gSave") {
        const files = [...$("#gFiles").files].slice(0, 10);
        if (!files.length) return toast("وێنەیەکێ هەلبژێرە.", "bad");
        b.disabled = true;
        try {
          for (const f of files) {
            let img = await compressImage(f, 1000, 0.8);
            if (img.length > 700000) img = await compressImage(f, 800, 0.65); // keep every picture well under the database limit
            await addDoc(collection(db, "gallery"), { image: img, createdAt: Date.now() });
          }
          logAction("gallery.add", files.length + " images"); $("#gFiles").value = ""; toast("هاتە بارکرن.");
        } catch (err) { fail(err); } finally { b.disabled = false; }
      } else if (b.dataset.act === "del" && await confirmBox("ئەڤ وێنە بهێتە ژێبرن؟")) {
        try { const id = b.closest("[data-id]").dataset.id; await deleteDoc(doc(db, "gallery", id)); logAction("gallery.delete", id); } catch (err) { fail(err); }
      }
    };
    return subscribe("gallery", draw);
  }
};

/* ================= site settings (owner only) ================= */
const SETTING_FIELDS = ["whatsapp", "phone1", "phone2", "phone3", "address_ku", "address_ar", "address_en", "hours_ku", "hours_ar", "hours_en", "mapsUrl", "facebook", "instagram", "tiktok", "telegram"];
export const settings = {
  mount(root) {
    let filled = false;
    root.innerHTML = `<div class="a-card space-y-4"><h3 class="view-title">ژمارە، ناونیشان و سۆشیال میدیا</h3>
      <p class="text-[11px] text-slate-400">ئەڤە ل هەمی پەڕەیێن وێبسایتی دیار دبن (پەیوەندی، دوگمەیێن WhatsApp و تەلەفۆنێ). خانەیێن بەتاڵ ناهێنە نیشاندان.</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${input("s_whatsapp", "ژمارا WhatsApp (ب کۆدێ وەلاتی، بێ + )", 'dir="ltr" placeholder="9647505559095" maxlength="20"')}
        ${input("s_phone1", "ژمارا تەلەفۆنێ ١", 'dir="ltr" maxlength="20"')}${input("s_phone2", "ژمارا تەلەفۆنێ ٢", 'dir="ltr" maxlength="20"')}${input("s_phone3", "ژمارا تەلەفۆنێ ٣", 'dir="ltr" maxlength="20"')}
        ${input("s_address_ku", "ناونیشان (بادینی)", 'maxlength="200"')}${input("s_address_ar", "العنوان (عربي)", 'maxlength="200"')}${input("s_address_en", "Address (English)", 'dir="ltr" maxlength="200"')}
        ${input("s_hours_ku", "دەمێن کار (بادینی)", 'maxlength="120" placeholder="شەمبی - پێنج شەمبی: ٩ - ٦"')}${input("s_hours_ar", "ساعات العمل (عربي)", 'maxlength="120"')}${input("s_hours_en", "Working hours (English)", 'dir="ltr" maxlength="120"')}
        ${input("s_mapsUrl", "لینکێ Google Maps", 'dir="ltr" placeholder="https://maps.google.com/..." maxlength="500"')}
        ${input("s_facebook", "Facebook (لینک)", 'dir="ltr" maxlength="300"')}${input("s_instagram", "Instagram (لینک)", 'dir="ltr" maxlength="300"')}
        ${input("s_tiktok", "TikTok (لینک)", 'dir="ltr" maxlength="300"')}${input("s_telegram", "Telegram (لینک)", 'dir="ltr" maxlength="300"')}
      </div><button id="sSave" class="a-btn gold w-fit">${ic("check", "ic-sm")} خەزنکرن</button></div>`;
    root.onclick = async (e) => {
      if (e.target.closest("#sSave")) {
        const data = {};
        for (const k of SETTING_FIELDS) data[k] = val("s_" + k);
        data.whatsapp = data.whatsapp.replace(/\D/g, "");
        for (const k of ["mapsUrl", "facebook", "instagram", "tiktok", "telegram"]) {
          if (data[k] && !/^https?:\/\//i.test(data[k])) return toast("لینک دڤێت ب https:// دەست پێ بکەت.", "bad");
        }
        try { await setDoc(doc(db, "settings", "site"), { ...data, updatedAt: nowStr() }, { merge: true }); logAction("settings.update", "site"); toast("هاتە خەزنکرن."); } catch (err) { fail(err); }
      }
    };
    return subscribe("settings", (s) => {
      if (!s || filled) return;
      filled = true; // fill once, so typing is never overwritten
      SETTING_FIELDS.forEach((k) => { $("#s_" + k).value = s[k] || ""; });
    });
  }
};
