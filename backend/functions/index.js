const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const crypto = require('crypto');

initializeApp();
const db = getFirestore();
const digits = (v) => String(v || '').replace(/\D/g, '');
const WINDOW = 15 * 60 * 1000;

// Returns true when the key has used up its attempts inside the window.
async function limited(key, max) {
  const ref = db.doc(`rate_limits/${key}`);
  return db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    const now = Date.now();
    const d = s.exists && now - s.data().start < WINDOW ? s.data() : { start: now, n: 0 };
    if (d.n >= max) return true;
    tx.set(ref, { start: d.start, n: d.n + 1 });
    return false;
  });
}

// Public visa lookup: needs the private code AND the phone number on the file.
// Only status fields are returned; name and phone never leave the server.
exports.trackVisa = onCall({ region: 'europe-west1', maxInstances: 5 }, async (req) => {
  const code = String(req.data?.code || '').trim().toUpperCase();
  const phone = digits(req.data?.phone);
  if (!/^[A-Z0-9-]{4,20}$/.test(code) || phone.length < 9) throw new HttpsError('invalid-argument', 'invalid');

  const ip = String(req.rawRequest?.ip || 'unknown').replace(/[^\w]/g, '_');
  if ((await limited(`ip_${ip}`, 20)) || (await limited(`code_${code}`, 8))) {
    throw new HttpsError('resource-exhausted', 'rate_limited');
  }

  const snap = await db.doc(`visas/${code}`).get();
  const v = snap.data();
  if (!snap.exists || digits(v.phone).slice(-9) !== phone.slice(-9)) throw new HttpsError('not-found', 'not_found');

  return {
    status: v.status,
    visaType: v.visaType || v.country || '',
    publicNote: v.publicNote || '',
    updatedAt: v.updatedAtTs?.toMillis?.() ?? null // real timestamp only; never invented
  };
});

/* ---------------- Admin functions ---------------- */
const REGION = 'europe-west1';
const STATUSES = ['received', 'reviewing', 'prepared', 'sent', 'pending', 'approved', 'rejected', 'completed', 'cancelled'];
const PERMS = ['offers', 'bookings', 'visas', 'messages'];
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
const bad = () => new HttpsError('invalid-argument', 'invalid');
const denied = () => new HttpsError('permission-denied', 'denied');

function str(v, max, min = 0) {
  const s = String(v ?? '').trim();
  if (s.length < min || s.length > max) throw bad();
  return s;
}
const newCode = () => 'CA-' + Array.from({ length: 6 }, () => ALPHA[crypto.randomInt(ALPHA.length)]).join('');

// Checks the LIVE user record (not just the token), so disabled/removed staff are refused immediately.
async function guard(req, perm, ownerOnly = false) {
  if (!req.auth) throw new HttpsError('unauthenticated', 'auth');
  const u = await getAuth().getUser(req.auth.uid);
  const c = u.customClaims || {};
  if (u.disabled || !['owner', 'admin'].includes(c.role)) throw denied();
  if (ownerOnly && c.role !== 'owner') throw denied();
  if (perm && c.role !== 'owner' && !(c.perms || []).includes(perm)) throw denied();
  return { uid: u.uid, email: u.email, role: c.role };
}
const auditRef = () => db.collection('audit_logs').doc();
const auditDoc = (me, action, target) => ({ actor: me.email, action, target: String(target).slice(0, 120), at: FieldValue.serverTimestamp() });

exports.saveVisa = onCall({ region: REGION, maxInstances: 5 }, async (req) => {
  const me = await guard(req, 'visas');
  const d = req.data || {};
  const rec = {
    name: str(d.name, 80, 2), phone: digits(d.phone), visaType: str(d.visaType, 120, 2),
    status: d.status, publicNote: str(d.publicNote, 300), internalNote: str(d.internalNote, 1000)
  };
  if (!STATUSES.includes(rec.status) || rec.phone.length < 9 || rec.phone.length > 15) throw bad();
  const given = String(d.code || '').trim().toUpperCase();
  if (given && !/^[A-Z0-9-]{4,20}$/.test(given)) throw bad();

  return db.runTransaction(async (tx) => {
    let code = given, ref, snap;
    if (code) { ref = db.doc(`visas/${code}`); snap = await tx.get(ref); }
    else {
      for (let i = 0; i < 8; i++) { code = newCode(); ref = db.doc(`visas/${code}`); snap = await tx.get(ref); if (!snap.exists) break; }
      if (snap.exists) throw new HttpsError('internal', 'code_generation');
    }
    const prev = snap.exists ? snap.data() : null;
    tx.set(ref, {
      ...rec, code, updatedAtTs: FieldValue.serverTimestamp(),
      ...(prev ? {} : { createdAtTs: FieldValue.serverTimestamp(), createdBy: me.email })
    }, { merge: true });
    if (!prev || prev.status !== rec.status || (prev.publicNote || '') !== rec.publicNote) {
      tx.set(ref.collection('history').doc(), { status: rec.status, publicNote: rec.publicNote, by: me.email, at: FieldValue.serverTimestamp() });
    }
    tx.set(auditRef(), auditDoc(me, prev ? 'visa.update' : 'visa.create', code));
    return { code, created: !prev };
  });
});

exports.bulkVisaStatus = onCall({ region: REGION, maxInstances: 5 }, async (req) => {
  const me = await guard(req, 'visas');
  const d = req.data || {};
  const codes = [...new Set((Array.isArray(d.codes) ? d.codes : []).map((c) => String(c).toUpperCase()))].slice(0, 50);
  if (!codes.length || !STATUSES.includes(d.status)) throw bad();
  const note = str(d.publicNote, 300);
  const batch = db.batch();
  let n = 0;
  for (const c of codes) {
    const ref = db.doc(`visas/${c}`);
    const s = await ref.get();
    if (!s.exists) continue;
    batch.update(ref, { status: d.status, ...(note ? { publicNote: note } : {}), updatedAtTs: FieldValue.serverTimestamp() });
    batch.set(ref.collection('history').doc(), { status: d.status, publicNote: note || s.data().publicNote || '', by: me.email, at: FieldValue.serverTimestamp() });
    n++;
  }
  batch.set(auditRef(), auditDoc(me, 'visa.bulk', `${n} files -> ${d.status}`));
  await batch.commit();
  return { updated: n };
});

exports.deleteVisa = onCall({ region: REGION, maxInstances: 5 }, async (req) => {
  const me = await guard(req, null, true);
  const code = String(req.data?.code || '').trim().toUpperCase();
  if (!/^[A-Z0-9-]{4,20}$/.test(code)) throw bad();
  await db.recursiveDelete(db.doc(`visas/${code}`));
  await auditRef().set(auditDoc(me, 'visa.delete', code));
  return { ok: true };
});

/* ---- staff management: owner only; the owner role can never be created or changed here ---- */
exports.listStaff = onCall({ region: REGION, maxInstances: 3 }, async (req) => {
  await guard(req, null, true);
  const out = [];
  let token;
  do {
    const page = await getAuth().listUsers(1000, token);
    for (const u of page.users) {
      const c = u.customClaims || {};
      if (['owner', 'admin'].includes(c.role)) out.push({ uid: u.uid, email: u.email, role: c.role, perms: c.perms || [], disabled: u.disabled });
    }
    token = page.pageToken;
  } while (token);
  return out;
});

exports.createStaff = onCall({ region: REGION, maxInstances: 3 }, async (req) => {
  const me = await guard(req, null, true);
  const d = req.data || {};
  const email = str(d.email, 120, 5).toLowerCase();
  const password = String(d.password || '');
  if (password.length < 10 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw bad();
  let user;
  try { user = await getAuth().createUser({ email, password }); }
  catch { throw new HttpsError('already-exists', 'exists'); }
  await getAuth().setCustomUserClaims(user.uid, { role: 'admin', perms: (d.perms || []).filter((p) => PERMS.includes(p)) });
  await auditRef().set(auditDoc(me, 'staff.create', email));
  return { uid: user.uid };
});

exports.updateStaff = onCall({ region: REGION, maxInstances: 3 }, async (req) => {
  const me = await guard(req, null, true);
  const d = req.data || {};
  const target = await getAuth().getUser(String(d.uid || ''));
  if (target.uid === me.uid || (target.customClaims || {}).role !== 'admin') throw denied(); // never self, never another owner
  if (Array.isArray(d.perms)) {
    await getAuth().setCustomUserClaims(target.uid, { role: 'admin', perms: d.perms.filter((p) => PERMS.includes(p)) });
  }
  if (typeof d.disabled === 'boolean') {
    await getAuth().updateUser(target.uid, { disabled: d.disabled });
    if (d.disabled) await getAuth().revokeRefreshTokens(target.uid);
  }
  await auditRef().set(auditDoc(me, 'staff.update', target.email));
  return { ok: true };
});
