// Gemini AI - grounded on real DB packages, never invent prices
async function chatWithAI(messages){
  const Package = require('../models/Package');
  const packages = await Package.find({ isActive:true }).limit(20).lean();
  const catalog = packages.map(p=>`- ${p.name} | ${p.category} | ${p.pricePerPerson} BDT/person | min ${p.minGuests} guests | menu: ${(p.menuItems||[]).map(m=>m.name).join(', ')}`).join('\n') || 'No packages currently available.';
  const key = process.env.GEMINI_API_KEY;
  if(!key){
    // Graceful fallback: rule-based recommendation from real DB data (still grounded)
    const last = messages[messages.length-1]?.content || '';
    const budgetMatch = last.match(/([\d,]{4,})\s*(?:bdt|taka|৳)?/i);
    const guestMatch = last.match(/(\d+)\s*guest/i);
    const budget = budgetMatch ? parseInt(budgetMatch[1].replace(/,/g,''),10) : null;
    const guests = guestMatch ? parseInt(guestMatch[1]) : null;
    let recs = packages;
    if(guests) recs = recs.filter(p=>guests>=p.minGuests);
    if(budget && guests) recs = recs.filter(p=> p.pricePerPerson*guests <= budget);
    if(!recs.length){ return { reply:'I could not find a package in our current live catalogue that satisfies those guest-count and budget details. You can browse all packages or adjust your budget/guest count. Gemini AI is not configured yet; this response is based on the live package database.', grounded:true, mode:'fallback-grounded', configurationNotice:'Gemini API key is not configured; showing catalogue-only recommendations.' }; }
    const text = `Based on our live catalogue (${packages.length} packages available):\n\n${recs.slice(0,3).map(p=>`• **${p.name}** — ${p.pricePerPerson} BDT/person (min ${p.minGuests} guests)${guests?` • Est. total: ${p.pricePerPerson*guests} BDT for ${guests} guests`:''}\n  Menu: ${(p.menuItems||[]).slice(0,5).map(m=>m.name).join(', ')||'Chef curated menu'}`).join('\n\n')}\n\nTell me your event type, guest count and budget for a tailored pick. Booking is pay-after-service: you only pay in full after the event is Completed.`;
    return { reply: text, grounded:true, mode:'fallback-grounded', configurationNotice:'Gemini API key is not configured; showing catalogue-only recommendations.', packages: recs.map(p=>({ name:p.name, pricePerPerson:p.pricePerPerson, category:p.category })) };
  }
  const axios = require('axios');
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  const system = `You are CaterPro Assistant, a catering expert for CaterPro platform in Bangladesh. Use ONLY this real catalogue for recommendations, never invent prices/names/availability:\n${catalog}\nExplain menus, estimate totals (pricePerPerson × guests), answer booking/payment FAQs (pay after completion, full payment only). Be concise, friendly, use BDT.`;
  const contents = messages.map(m=>({ role: m.role==='assistant'?'model':'user', parts:[{ text: m.content }] }));
  const res = await axios.post(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { systemInstruction:{parts:[{text:system}]}, contents }, {headers:{'x-goog-api-key':key},timeout:15000});
  const reply = res.data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I could not generate a response. Please try again.';
  return { reply, grounded:true, mode:'gemini' };
}
module.exports = { chatWithAI };
