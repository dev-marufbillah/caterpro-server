const express=require('express'); const router=express.Router();
const asyncRoute=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const {validate}=require('../middleware/validate');
const schemas=require('../validation/schemas');
const { requireAuth, requireRole }=require('../middleware/auth');
const pkg=require('../controllers/packageController');
const cat=require('../controllers/categoryController');
const booking=require('../controllers/bookingController');
const pay=require('../controllers/paymentController');
const dash=require('../controllers/dashboardController');
const misc=require('../controllers/miscController');
const admin=require('../controllers/adminController');

router.get('/health',(req,res)=>{const mongoose=require('mongoose');const database=mongoose.connection.readyState===1?'connected':'unavailable';const ready=database==='connected'&&!!require('../config/auth').getAuth();res.status(ready?200:503).json({success:ready,service:'CaterPro API',database,authentication:require('../config/auth').getAuth()?'ready':'unavailable',time:new Date().toISOString()})});
router.get('/health/live',(req,res)=>res.json({success:true,service:'CaterPro API',time:new Date().toISOString()}));
router.get('/me', requireAuth, asyncRoute(admin.me));
router.put('/profile', requireAuth, validate(schemas.profileUpdate), asyncRoute(admin.updateProfile));

// Packages - Challenge 1 backend queries
router.get('/packages', asyncRoute(pkg.list));
router.get('/packages/:id', asyncRoute(pkg.getOne));
router.post('/packages', requireAuth, requireRole('manager','admin'), validate(schemas.packageCreate), asyncRoute(pkg.create));
router.get('/manager/packages', requireAuth, requireRole('manager','admin'), asyncRoute(pkg.myPackages));
router.put('/packages/:id', requireAuth, requireRole('manager','admin'), asyncRoute(pkg.update));
router.delete('/packages/:id', requireAuth, requireRole('manager','admin'), asyncRoute(pkg.remove));
router.get('/admin/packages', requireAuth, requireRole('admin'), asyncRoute(pkg.adminList));

// Categories
router.get('/categories', asyncRoute(cat.list));
router.get('/admin/categories', requireAuth, requireRole('admin'), asyncRoute(cat.adminList));
router.post('/categories', requireAuth, requireRole('admin'), validate(schemas.categoryCreate), asyncRoute(cat.create));
router.put('/categories/:id', requireAuth, requireRole('admin'), asyncRoute(cat.update));
router.delete('/categories/:id', requireAuth, requireRole('admin'), asyncRoute(cat.remove));

// Bookings
router.post('/bookings', requireAuth, requireRole('customer'), validate(schemas.bookingCreate), asyncRoute(booking.create));
router.get('/bookings/my', requireAuth, requireRole('customer'), asyncRoute(booking.myBookings));
router.get('/bookings/manager', requireAuth, requireRole('manager'), asyncRoute(booking.managerBookings));
router.get('/bookings/events', requireAuth, requireRole('manager'), asyncRoute(booking.managerEvents));
router.get('/admin/bookings', requireAuth, requireRole('admin'), asyncRoute(booking.adminBookings));
router.get('/bookings/:id', requireAuth, asyncRoute(booking.getOne));
router.patch('/bookings/:id/cancel', requireAuth, requireRole('customer'), asyncRoute(booking.cancel));
router.patch('/bookings/:id/status', requireAuth, requireRole('manager','admin'), validate(schemas.bookingStatus), asyncRoute(booking.updateStatus));
router.post('/bookings/:id/review', requireAuth, requireRole('customer'), validate(schemas.review), asyncRoute(booking.review));
router.get('/bookings/:id/pdf', requireAuth, asyncRoute(misc.pdfQuotation));

// Payments
router.post('/payments/initiate/:bookingId', requireAuth, requireRole('customer'), asyncRoute(pay.initiate));
router.post('/payments/verify', asyncRoute(pay.verify));
router.post('/payments/sslcommerz/ipn', asyncRoute(pay.sslcommerzIPN));
router.all('/payments/sslcommerz/success', asyncRoute(pay.sslcommerzSuccess));
router.all('/payments/sslcommerz/fail', asyncRoute(pay.sslcommerzFail));
router.all('/payments/sslcommerz/cancel', asyncRoute(pay.sslcommerzCancel));
router.get('/payments/my', requireAuth, requireRole('customer'), asyncRoute(pay.myPayments));
router.get('/payments/manager', requireAuth, requireRole('manager'), asyncRoute(pay.managerPayments));
router.get('/admin/transactions', requireAuth, requireRole('admin'), asyncRoute(pay.adminTransactions));
router.get('/payments/:id', requireAuth, asyncRoute(pay.getOne));

// Dashboards - aggregation
router.get('/dashboard/customer', requireAuth, requireRole('customer'), asyncRoute(dash.customer));
router.get('/dashboard/manager', requireAuth, requireRole('manager'), asyncRoute(dash.manager));
router.get('/dashboard/admin', requireAuth, requireRole('admin'), asyncRoute(dash.admin));

// Admin users
router.get('/admin/users', requireAuth, requireRole('admin'), asyncRoute(admin.listUsers));
router.post('/admin/managers', requireAuth, requireRole('admin'), validate(schemas.managerCreate), asyncRoute(admin.createManager));
router.patch('/admin/users/:id', requireAuth, requireRole('admin'), validate(schemas.adminUserUpdate), asyncRoute(admin.updateUser));
router.get('/admin/users/:id', requireAuth, requireRole('admin'), asyncRoute(admin.getUser));

// Misc
router.get('/testimonials', asyncRoute(misc.testimonials));
router.post('/testimonials', requireAuth, requireRole('admin'), asyncRoute(misc.createTestimonial));
router.post('/wishlist', requireAuth, requireRole('customer'), asyncRoute(misc.wishlistAdd));
router.get('/wishlist', requireAuth, requireRole('customer'), asyncRoute(misc.wishlistList));
router.delete('/wishlist/:packageId', requireAuth, requireRole('customer'), asyncRoute(misc.wishlistRemove));
router.post('/ai/chat', validate(schemas.aiChat), asyncRoute(misc.aiChat));

module.exports=router;
