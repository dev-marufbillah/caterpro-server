const { z } = require('zod');
function validate(schema){ return (req,res,next)=>{ const r = schema.safeParse(req.body); if(!r.success) return res.status(400).json({ success:false, message:'Validation failed', errors: r.error.flatten().fieldErrors }); req.body = r.data; next(); }; }
module.exports = { validate, z };
