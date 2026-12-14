// Shared by the public site and the admin panel: Firebase connection + small helpers.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Public web config (it is not a secret). Your data is protected by firestore.rules.
export const firebaseConfig = {
  apiKey: "AIzaSyDUX0oMIwiPDdbPxSKJkjHoIcUkZQbGMBE",
  authDomain: "captain-ahmed.firebaseapp.com",
  projectId: "captain-ahmed",
  storageBucket: "captain-ahmed.firebasestorage.app",
  messagingSenderId: "168385308763",
  appId: "1:168385308763:web:789245165da46d552c377e"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Who is signed in (null for normal visitors) and the offers loaded from the database.
export const state = { me: null, offers: {} };
export const can = (perm) => !!state.me && (state.me.role === "owner" || state.me.perms?.[perm] === true);

export const $ = (id) => document.getElementById(id);
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const nowStr = () => new Date().toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" });
export const safeUrl = (u) => (/^(https:\/\/|data:image\/)/.test(u || "") ? u : "");

// Makes a picked photo small enough for a database document (max 1000px JPEG).
export function compressImage(file, maxSide = 1000, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image")); };
    img.src = url;
  });
}

// Random private visa code like CA-7KQ2MX (no look-alike characters).
export function randomCode() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const r = new Uint32Array(6);
  crypto.getRandomValues(r);
  return "CA-" + Array.from(r, (n) => A[n % A.length]).join("");
}
