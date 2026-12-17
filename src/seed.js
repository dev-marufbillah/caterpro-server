require('dotenv').config();
const mongoose=require('mongoose');
const { connectDB, getDb }=require('./config/db');
const { initAuth, getAuth }=require('./config/auth');
(async()=>{
  await connectDB(); await initAuth();
  const Category=require('./models/Category'); const Package=require('./models/Package'); const Testimonial=require('./models/Testimonial');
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
  if(!adminEmail||!adminPassword||!managerEmail||!managerPassword){ console.error('Set SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_MANAGER_EMAIL and SEED_MANAGER_PASSWORD in the private .env before seeding.'); process.exit(1); }
  await ensureUser(process.env.SEED_ADMIN_NAME||'CaterPro Admin',adminEmail,adminPassword,'admin');
  const managerBusinessName=process.env.SEED_BUSINESS_NAME||'CaterPro Partner';
  const managerId = await ensureUser(process.env.SEED_MANAGER_NAME||'Catering Partner',managerEmail,managerPassword,'manager',{ businessName:managerBusinessName, businessDescription:'Catering partner profile', phone:process.env.SEED_MANAGER_PHONE||'', address:process.env.SEED_MANAGER_ADDRESS||'' });
  // Packages
  const pkgs=[
    { name:'Royal Wedding Feast', description:'A lavish multi-course wedding menu with live counters and desserts.', category:'Wedding Catering', image:'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=900', pricePerPerson:850, minGuests:100, isFeatured:true, menuItems:[{name:'Chicken Biryani',description:'Aromatic basmati with saffron',category:'Main Course'},{name:'Beef Rezala',description:'Slow-cooked creamy beef',category:'Main Course'},{name:'Shahi Paneer',description:'Rich tomato-cashew curry',category:'Main Course'},{name:'Gulab Jamun',description:'Warm syrup-soaked dumplings',category:'Dessert'},{name:'Fresh Lime Juice',description:'Chilled citrus cooler',category:'Beverage'}] },
    { name:'Corporate Executive Lunch', description:'Smart, efficient corporate catering with healthy options.', category:'Corporate Catering', image:'https://images.unsplash.com/photo-1511578314322-379afb476865?w=900', pricePerPerson:550, minGuests:30, isFeatured:true, menuItems:[{name:'Grilled Chicken Sandwich',description:'Herb mayo, toasted brioche',category:'Appetizer'},{name:'Mixed Rice Bowl',description:'Seasonal vegetables & egg',category:'Main Course'},{name:'Fruit Platter',description:'Fresh seasonal fruits',category:'Dessert'},{name:'Iced Tea',description:'Lemon iced tea',category:'Beverage'}] },
    { name:'Birthday Bash Package', description:'Colourful, kid-friendly birthday spread with cakes & snacks.', category:'Birthday Catering', image:'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=900', pricePerPerson:450, minGuests:20, isFeatured:true, menuItems:[{name:'Chicken Nuggets',description:'Crispy golden nuggets',category:'Appetizer'},{name:'Chicken Fried Rice',description:'Wok-tossed with veggies',category:'Main Course'},{name:'Birthday Cake',description:'Custom celebration cake',category:'Dessert'},{name:'Soft Drinks',description:'Assorted chilled drinks',category:'Beverage'}] },
    { name:'Garden Outdoor BBQ', description:'Live BBQ, salads and grilled specials under the open sky.', category:'Outdoor Event Catering', image:'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=900', pricePerPerson:650, minGuests:50, isFeatured:false, menuItems:[{name:'BBQ Chicken Skewers',description:'Charcoal-grilled, smoky',category:'Main Course'},{name:'Garden Salad',description:'Fresh greens & herbs',category:'Salad'},{name:'Grilled Corn',description:'Butter-glazed corn',category:'Side'},{name:'Mint Lemonade',description:'Refreshing mint cooler',category:'Beverage'}] },
    { name:'Family Sharing Platter', description:'Generous family-style platters for gatherings at home.', category:'Family Gathering Catering', image:'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=900', pricePerPerson:500, minGuests:15, isFeatured:false, menuItems:[{name:'Chicken Curry',description:'Homestyle spiced curry',category:'Main Course'},{name:'Dal Tadka',description:'Yellow lentils, garlic tadka',category:'Main Course'},{name:'Jeera Rice',description:'Cumin tempered rice',category:'Side'},{name:'Raita',description:'Cool yogurt cucumber',category:'Side'}] },
    { name:'Premium Gala Dinner', description:'Fine-dining gala experience with plated courses.', category:'Corporate Catering', image:'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=900', pricePerPerson:1200, minGuests:80, isFeatured:true, menuItems:[{name:'Seared Salmon',description:'Herb butter, asparagus',category:'Main Course'},{name:'Caesar Salad',description:'Classic with parmesan',category:'Salad'},{name:'Tiramisu',description:'Espresso-soaked layers',category:'Dessert'},{name:'Sparkling Water',description:'Chilled sparkling water',category:'Beverage'}] },
  ];
  for(const p of pkgs){ await Package.findOneAndUpdate({ name:p.name }, { ...p, managerId, managerName:managerBusinessName }, { upsert:true, new:true }); }
  console.log('Packages seeded');
  const tests=[{name:'Farhana Rahman',role:'Wedding Client',rating:5,comment:'Royal Wedding Feast was unforgettable! Guests are still talking about the biryani.'},{name:'Tanvir Ahmed',role:'Corporate Manager',rating:5,comment:'On-time, professional and the executive lunch was perfect for our team.'},{name:'Nusrat Jahan',role:'Birthday Host',rating:4,comment:'Kids loved the birthday package. Booking was so easy on CaterPro.'}];
  for(const t of tests) await Testimonial.findOneAndUpdate({ name:t.name }, t, { upsert:true, new:true });
  console.log('Testimonials seeded');
  console.log('\n✅ Seed complete. Admin and manager accounts were provisioned from private environment variables. No passwords are printed.');
  await mongoose.disconnect(); process.exit(0);
})();
