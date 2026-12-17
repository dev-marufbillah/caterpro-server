const express=require('express'); const router=express.Router();
const { requireAuth, requireRole }=require('../middleware/auth');
const pkg=require('../controllers/packageController');
const cat=require('../controllers/categoryController');
const booking=require('../controllers/bookingController');
const pay=require('../controllers/paymentController');
const dash=require('../controllers/dashboardController');
const misc=require('../controllers/miscController');
const admin=require('../controllers/adminController');

router.get('/health',(req,res)=>res.json({ success:true, message:'CaterPro API running', time:new Date() }));
router.get('/me', requireAuth, admin.me);
router.put('/profile', requireAuth, admin.updateProfile);

// Packages - Challenge 1 backend queries
router.get('/packages', pkg.list);
router.get('/packages/:id', pkg.getOne);
router.post('/packages', requireAuth, requireRole('manager','admin'), pkg.create);
router.get('/manager/packages', requireAuth, requireRole('manager','admin'), pkg.myPackages);
router.put('/packages/:id', requireAuth, requireRole('manager','admin'), pkg.update);
router.delete('/packages/:id', requireAuth, requireRole('manager','admin'), pkg.remove);
router.get('/admin/packages', requireAuth, requireRole('admin'), pkg.adminList);

// Categories
router.get('/categories', cat.list);
router.get('/admin/categories', requireAuth, requireRole('admin'), cat.adminList);
router.post('/categories', requireAuth, requireRole('admin'), cat.create);
router.put('/categories/:id', requireAuth, requireRole('admin'), cat.update);
router.delete('/categories/:id', requireAuth, requireRole('admin'), cat.remove);

// Bookings
router.post('/bookings', requireAuth, requireRole('customer'), booking.create);
router.get('/bookings/my', requireAuth, requireRole('customer'), booking.myBookings);
router.get('/bookings/manager', requireAuth, requireRole('manager'), booking.managerBookings);
router.get('/bookings/events', requireAuth, requireRole('manager'), booking.managerEvents);
router.get('/admin/bookings', requireAuth, requireRole('admin'), booking.adminBookings);
router.get('/bookings/:id', requireAuth, booking.getOne);
router.patch('/bookings/:id/cancel', requireAuth, requireRole('customer'), booking.cancel);
router.patch('/bookings/:id/status', requireAuth, requireRole('manager','admin'), booking.updateStatus);
router.post('/bookings/:id/review', requireAuth, requireRole('customer'), booking.review);
router.get('/bookings/:id/pdf', requireAuth, misc.pdfQuotation);

// Payments
router.post('/payments/initiate/:bookingId', requireAuth, requireRole('customer'), pay.initiate);
router.post('/payments/verify', pay.verify);
router.get('/payments/my', requireAuth, pay.myPayments);
router.get('/payments/manager', requireAuth, requireRole('manager'), pay.managerPayments);
router.get('/admin/transactions', requireAuth, requireRole('admin'), pay.adminTransactions);
router.get('/payments/:id', requireAuth, pay.getOne);

// Dashboards - aggregation
router.get('/dashboard/customer', requireAuth, requireRole('customer'), dash.customer);
router.get('/dashboard/manager', requireAuth, requireRole('manager'), dash.manager);
router.get('/dashboard/admin', requireAuth, requireRole('admin'), dash.admin);

// Admin users
router.get('/admin/users', requireAuth, requireRole('admin'), admin.listUsers);
router.post('/admin/managers', requireAuth, requireRole('admin'), admin.createManager);
router.patch('/admin/users/:id', requireAuth, requireRole('admin'), admin.updateUser);
router.get('/admin/users/:id', requireAuth, requireRole('admin'), admin.getUser);

// Misc
router.get('/testimonials', misc.testimonials);
router.post('/testimonials', misc.createTestimonial);
router.post('/wishlist', requireAuth, requireRole('customer'), misc.wishlistAdd);
router.get('/wishlist', requireAuth, requireRole('customer'), misc.wishlistList);
router.delete('/wishlist/:packageId', requireAuth, requireRole('customer'), misc.wishlistRemove);
router.post('/ai/chat', misc.aiChat);

module.exports=router;
