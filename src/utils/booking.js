const transitions={
  Pending:['Confirmed','Rejected'],
  Confirmed:['Preparation'],
  Preparation:['In Progress'],
  'In Progress':['Completed'],
};
function calculateBookingTotal(pricePerPerson,guestCount){
  const price=Number(pricePerPerson),guests=Number(guestCount);
  if(!Number.isFinite(price)||price<=0||!Number.isInteger(guests)||guests<1)throw new Error('Invalid package price or guest count');
  return Math.round(price*guests);
}
function canTransition(from,to){return (transitions[from]||[]).includes(to)}
module.exports={calculateBookingTotal,canTransition};
