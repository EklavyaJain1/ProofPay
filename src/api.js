let csrf='';
export async function api(path,data){
const response=await fetch('/api/'+path,{method:data===undefined?'GET':'POST',credentials:'same-origin',headers:data===undefined?{}:{'Content-Type':'application/json','X-ProofPay-CSRF':csrf},body:data===undefined?undefined:JSON.stringify(data)});
let result;try{result=await response.json()}catch{throw new Error('The local backend is unavailable. Start the app with npm run dev.')}
if(!response.ok)throw new Error(result.error||'Request failed.');
if(result.csrf)csrf=result.csrf;return result;
}

