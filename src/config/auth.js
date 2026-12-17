// BetterAuth configuration with MongoDB adapter + JWT plugin
// Docs: https://www.better-auth.com/docs/plugins/jwt
let auth = null;
async function initAuth(){
  if(auth) return auth;
  const { getDb, getMongoClient } = require('./db');
  const db = getDb(); const client = getMongoClient();
  if(!db){ console.warn('⚠️ BetterAuth skipped - DB not connected'); return null; }
  try{
    const secret=process.env.BETTER_AUTH_SECRET;
    if(!secret && process.env.NODE_ENV==='production') throw new Error('BETTER_AUTH_SECRET must be set in production');
    const { betterAuth } = require('better-auth');
    let mongodbAdapter;
    try{ ({ mongodbAdapter } = require('better-auth/adapters/mongodb')); }
    catch(e){ ({ mongodbAdapter } = require('@better-auth/mongo-adapter')); }
    const { jwt } = require('better-auth/plugins');
    const socialProviders = {};
    if(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET){
      socialProviders.google = { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET };
    }
    auth = betterAuth({
      secret: secret || require('crypto').randomBytes(32).toString('hex'),
      baseURL: process.env.BETTER_AUTH_URL || `http://localhost:${process.env.PORT||5000}`,
      database: mongodbAdapter(db, client ? { client } : {}),
      emailAndPassword: { enabled: true, minPasswordLength: 6 },
      socialProviders,
      session: { expiresIn: 60*60*24*7, updateAge: 60*60*24, cookieCache: { enabled: true, maxAge: 5*60 } },
      user: { additionalFields: {
        role: { type: 'string', required: false, defaultValue: 'customer', input: false },
        phone: { type: 'string', required: false, input: true },
        businessName: { type: 'string', required: false, input: true },
        businessDescription: { type: 'string', required: false, input: true },
        address: { type: 'string', required: false, input: true },
        isActive: { type: 'boolean', required: false, defaultValue: true, input: false },
      }},
      plugins: [ jwt() ],
      advanced: { defaultCookieAttributes: { sameSite: process.env.NODE_ENV==='production' ? 'none' : 'lax', secure: process.env.NODE_ENV==='production', httpOnly:true } },
      trustedOrigins: (process.env.CLIENT_URL || 'http://localhost:3000').split(',').map(x=>x.trim()),
    });
    console.log('✅ BetterAuth initialized (MongoDB adapter + JWT plugin)');
  }catch(e){ console.error('BetterAuth init failed:', e.message); }
  return auth;
}
function getAuth(){ return auth; }
module.exports = { initAuth, getAuth };
