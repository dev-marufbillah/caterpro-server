const crypto = require('crypto');
// Stripe + SSLCommerz integration with server-side verification
// Never trust frontend payment response. Only backend verification updates Paid.
function genTxId(){ return 'CP' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(4).toString('hex').toUpperCase(); }
async function initiateStripePayment(booking, tx){
  const key = process.env.STRIPE_SECRET_KEY;
  if(!key) return { provider:'Stripe', mode:'sandbox-missing-key', message:'STRIPE_SECRET_KEY not configured. Set it in .env to enable live Stripe checkout.', checkoutUrl:null, transactionId: tx.transactionId };
  const Stripe = require('stripe'); const stripe = new Stripe(key);
  const session = await stripe.checkout.sessions.create({
    payment_method_types:['card'], mode:'payment',
    line_items:[{ price_data:{ currency:'bdt', product_data:{ name:`CaterPro - ${booking.packageName}` }, unit_amount: Math.round(booking.totalAmount) }, quantity:1 }],
    metadata:{ transactionId: tx.transactionId, bookingId: String(booking._id) },
    success_url: `${process.env.CLIENT_URL||'http://localhost:3000'}/payment/success?tx=${tx.transactionId}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.CLIENT_URL||'http://localhost:3000'}/payment/cancel?tx=${tx.transactionId}`,
  });
  tx.gatewaySessionId = session.id; await tx.save();
  return { provider:'Stripe', checkoutUrl: session.url, transactionId: tx.transactionId };
}
async function verifyStripeSession(sessionId, tx){
  const Stripe = require('stripe'); const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  return session.payment_status === 'paid' && session.metadata?.transactionId === tx.transactionId && session.metadata?.bookingId === String(tx.bookingId) && Number(session.amount_total) === Math.round(Number(tx.amount));
}
async function initiateSSLCommerz(booking, tx){
  // SSLCommerz init API - requires store credentials
  if(!process.env.SSLCOMMERZ_STORE_ID) return { provider:'SSLCommerz', mode:'sandbox-missing-key', message:'SSLCommerz credentials not configured.', checkoutUrl:null, transactionId: tx.transactionId };
  const axios = require('axios');
  const base = process.env.SSLCOMMERZ_IS_LIVE==='true' ? 'https://securepay.sslcommerz.com' : 'https://sandbox.sslcommerz.com';
  const serverUrl=(process.env.SERVER_URL||process.env.BETTER_AUTH_URL||'').replace(/\/$/,'');
  const clientUrl=(process.env.CLIENT_URL||'').split(',')[0].trim().replace(/\/$/,'');
  if(!serverUrl||!clientUrl) throw new Error('SERVER_URL and CLIENT_URL are required for SSLCommerz callbacks');
  const params = new URLSearchParams({
    store_id: process.env.SSLCOMMERZ_STORE_ID, store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD,
    total_amount: String(booking.totalAmount), currency:'BDT', tran_id: tx.transactionId,
    success_url: `${serverUrl}/api/payments/sslcommerz/success`, fail_url: `${serverUrl}/api/payments/sslcommerz/fail`, cancel_url: `${serverUrl}/api/payments/sslcommerz/cancel`, ipn_url: `${serverUrl}/api/payments/sslcommerz/ipn`,
    cus_name: booking.customerName||'Customer', cus_email: booking.customerEmail||'no-reply@caterpro.invalid', cus_phone:booking.customerPhone||'0000000000', cus_add1:'Dhaka', cus_city:'Dhaka', cus_country:'Bangladesh',
    shipping_method:'NO', product_name: booking.packageName, product_category:'Catering', product_profile:'general',
    value_a: String(booking._id), value_b: tx.transactionId,
  });
  const res = await axios.post(`${base}/gwprocess/v4/api.php`, params, {timeout:15000});
  return { provider:'SSLCommerz', checkoutUrl: res.data.GatewayPageURL || null, transactionId: tx.transactionId, raw: res.data };
}
async function verifySSLCommerz(val_id, tran_id, amount, currency){
  // Server-side validation via SSLCommerz validation API
  if(!process.env.SSLCOMMERZ_STORE_ID) return false;
  const axios = require('axios');
  const base = process.env.SSLCOMMERZ_IS_LIVE==='true' ? 'https://securepay.sslcommerz.com' : 'https://sandbox.sslcommerz.com';
  const res = await axios.get(`${base}/validator/api/validationserverAPI.php`, { params:{ val_id, store_id: process.env.SSLCOMMERZ_STORE_ID, store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD, v:'1', format:'json' }, timeout:12000 });
  return ['VALID','VALIDATED'].includes(res.data.status) && res.data.tran_id === tran_id && Number(res.data.amount) === Number(amount) && String(res.data.currency).toUpperCase() === String(currency).toUpperCase();
}
module.exports = { genTxId, initiateStripePayment, verifyStripeSession, initiateSSLCommerz, verifySSLCommerz };
