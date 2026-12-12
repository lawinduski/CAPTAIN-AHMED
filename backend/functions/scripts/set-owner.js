// Usage: node scripts/set-owner.js owner@example.com   (needs GOOGLE_APPLICATION_CREDENTIALS)
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
initializeApp();
(async () => {
  const user = await getAuth().getUserByEmail(process.argv[2]);
  await getAuth().setCustomUserClaims(user.uid, { role: 'owner' });
  console.log('owner role set for', user.uid);
})();
