require('dotenv').config();
const mongoose=require('mongoose');
const { connectDB, getDb }=require('./config/db');
const { initAuth, getAuth }=require('./config/auth');
(async()=>{
  await connectDB(); await initAuth();
  const Category=require('./models/Category');
  const db=getDb(); const auth=getAuth();
  if(!db||!auth){ console.error('DB/Auth not ready. Set MONGODB_URI in .env first.'); process.exit(1); }
  // Categories
  const cats=[
    { name:'Wedding Catering', description:'Elegant wedding feasts with live counters', image:'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800', icon:'💍' },
    { name:'Corporate Catering', description:'Professional corporate lunches & galas', image:'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800', icon:'💼' },
    { name:'Birthday Catering', description:'Fun, colourful birthday spreads', image:'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=800', icon:'🎂' },
    { name:'Outdoor Event Catering', description:'BBQ, picnic & outdoor celebrations', image:'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800', icon:'🌿' },
    { name:'Family Gathering Catering', description:'Warm family-style sharing platters', image:'https://images.unsplash.com/photo-1529543544282-ea669407fca3?w=800', icon:'👨‍👩‍👧' },
  ];
  for(const c of cats) await Category.findOneAndUpdate({ name:c.name }, c, { upsert:true, new:true });
  console.log('Categories seeded');
  // Users via BetterAuth
  async function ensureUser(name,email,password,role,extra={}){
    let u = await db.collection('user').findOne({ email });
    if(u){ await db.collection('user').updateOne({ _id:u._id }, { $set:{ role, ...extra } }); return u._id; }
    const r = await auth.api.signUpEmail({ body:{ name, email, password }, headers:new Headers() });
    const id = r.user?.id || r.id;
    await db.collection('user').updateOne({ _id:id }, { $set:{ role, ...extra } });
    console.log(`Created ${role}: ${email}`); return id;
  }
  const adminEmail=process.env.SEED_ADMIN_EMAIL, adminPassword=process.env.SEED_ADMIN_PASSWORD;
  const managerEmail=process.env.SEED_MANAGER_EMAIL, managerPassword=process.env.SEED_MANAGER_PASSWORD;
  if(!adminEmail||!adminPassword){ console.error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in the private .env before seeding.'); process.exit(1); }
  await ensureUser(process.env.SEED_ADMIN_NAME||'CaterPro Admin',adminEmail,adminPassword,'admin');
  if(managerEmail||managerPassword){
    if(!managerEmail||!managerPassword){console.error('To optionally seed a manager, set both SEED_MANAGER_EMAIL and SEED_MANAGER_PASSWORD.');process.exit(1);}
    await ensureUser(process.env.SEED_MANAGER_NAME||'Catering Partner',managerEmail,managerPassword,'manager',{businessName:process.env.SEED_BUSINESS_NAME||'CaterPro Partner',businessDescription:'Catering partner profile',phone:process.env.SEED_MANAGER_PHONE||'',address:process.env.SEED_MANAGER_ADDRESS||''});
  }
  console.log(`Admin account provisioned${managerEmail?' with an optional manager account':''}. No fake package prices, availability or testimonials are seeded; managers must publish real package data.`);
  console.log('\n✅ Seed complete. Seeded credentials are never printed.');
  await mongoose.disconnect(); process.exit(0);
})();
