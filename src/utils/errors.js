function publicError(error,fallback='Request failed'){
  if(process.env.NODE_ENV==='production')return fallback;
  return error?.message||fallback;
}
module.exports={publicError};
