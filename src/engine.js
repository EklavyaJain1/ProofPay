export const providers = [
  {id:'folio',name:'Folio',category:'Invoice extraction',description:'Turns invoice text into clean, structured line items.',price:75,color:'mint',icon:'scan-text',status:'Verified',issuer:'ProofPay demo issuer',did:'did:demo:folio',valid:true},
  {id:'clarity',name:'Clarity',category:'Invoice extraction',description:'Extracts supplier details, totals, and invoice line items.',price:125,color:'lilac',icon:'layers',status:'Verified',issuer:'ProofPay demo issuer',did:'did:demo:clarity',valid:true},
  {id:'quickscan',name:'QuickScan',category:'Invoice extraction',description:'A sample provider with an expired demo credential.',price:25,color:'peach',icon:'zap',status:'Expired',issuer:'ProofPay demo issuer',did:'did:demo:quickscan',valid:false},
];
export const money = cents => (cents / 100).toFixed(2);
