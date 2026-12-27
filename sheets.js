let token=null, expires=0;
const load=(url)=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=url;s.onload=resolve;s.onerror=()=>reject(new Error('No se pudo cargar Google'));document.head.append(s)});
let gis,picker;
export async function authorize(config){
 if(!config.clientId||!config.apiKey||!config.projectNumber)throw Error('Completa la configuración de Google Cloud.');
 gis??=load('https://accounts.google.com/gsi/client');await gis;
 const result=await new Promise((resolve,reject)=>{const client=google.accounts.oauth2.initTokenClient({client_id:config.clientId,scope:'https://www.googleapis.com/auth/drive.file',callback:r=>r.error?reject(Error(r.error_description||r.error)):resolve(r),error_callback:r=>reject(Error(r.message||r.type||'Autorización cancelada'))});client.requestAccessToken({prompt:''})});
 token=result.access_token;expires=Date.now()+Number(result.expires_in||3600)*1000;return true;
}
export const connected=()=>!!token&&Date.now()<expires-30000;
export function disconnect(){token=null;expires=0}
export async function selectSheet(config){
 if(!connected())throw Error('Autoriza Google antes de elegir el archivo.');
 picker??=load('https://apis.google.com/js/api.js').then(()=>new Promise((resolve,reject)=>gapi.load('picker',{callback:resolve,onerror:reject})));await picker;
 return new Promise((resolve,reject)=>new google.picker.PickerBuilder().setOAuthToken(token).setDeveloperKey(config.apiKey).setAppId(config.projectNumber).setOrigin(location.origin).addView(new google.picker.DocsView(google.picker.ViewId.SPREADSHEETS)).setCallback(data=>{if(data.action===google.picker.Action.PICKED)resolve(data.docs[0].id);if(data.action===google.picker.Action.CANCEL)reject(Error('Selección cancelada'))}).build().setVisible(true));
}
async function api(path,options={}){
 if(!connected())throw Error('Sesión caducada. Reconecta Google.');
 const res=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+path,{...options,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(options.headers||{})}});
 if(res.status===401){disconnect();throw Error('Sesión caducada. Reconecta Google.')}
 if(!res.ok){const body=await res.json().catch(()=>({}));throw Error(body.error?.message||'Google Sheets: '+res.status)}
 return res.json();
}
export const EVENT_TAB='App Registro';
const required=['Resumen','Presupuesto','Fondos 2027','Cronograma','Deseos','Registro','Cierre 2026'];
const ranges=["'Resumen'!B7:D16","'Presupuesto'!B7:E42","'Fondos 2027'!B7:T18","'Cronograma'!B7:J273","'Deseos'!B7:L66","'Registro'!B7:I206","'Cierre 2026'!B11:G31"];
export async function inspect(sheet){
 const meta=await api(encodeURIComponent(sheet)+'?fields=properties(title),sheets(properties(title))');
 const titles=meta.sheets.map(x=>x.properties.title);if(required.some(x=>!titles.includes(x)))throw Error('Este archivo no coincide con el maestro financiero 2027.');
 return {title:meta.properties.title,hasEvents:titles.includes(EVENT_TAB)};
}
export async function init(sheet){const info=await inspect(sheet);if(!info.hasEvents){await api(encodeURIComponent(sheet)+':batchUpdate',{method:'POST',body:JSON.stringify({requests:[{addSheet:{properties:{title:EVENT_TAB,gridProperties:{frozenRowCount:1}}}}]})});await api(encodeURIComponent(sheet)+'/values/'+encodeURIComponent("'App Registro'!A1:K1")+'?valueInputOption=RAW',{method:'PUT',body:JSON.stringify({values:[['ID','Fecha','Tipo','Datos JSON','Concepto','Fondo','Categoría','Medio','Monto USD','Estado','Notas']]})})}}
export async function pull(sheet){
 const info=await inspect(sheet);const all=[...ranges,...(info.hasEvents?["'App Registro'!A2:D"]:[])];
 const qs=new URLSearchParams({valueRenderOption:'UNFORMATTED_VALUE',dateTimeRenderOption:'SERIAL_NUMBER'});all.forEach(r=>qs.append('ranges',r));
 const res=await api(encodeURIComponent(sheet)+'/values:batchGet?'+qs);
 const rows=res.valueRanges.map(r=>r.values||[]);const events=(rows[7]||[]).map(r=>{try{const e=JSON.parse(r[3]);return e.id===r[0]?e:null}catch{return null}}).filter(Boolean);
 return {info,rows:rows.slice(0,7),events:[...new Map(events.map(e=>[e.id,e])).values()]};
}
export async function append(sheet,events){if(!events.length)return;await api(encodeURIComponent(sheet)+'/values/'+encodeURIComponent("'App Registro'!A:K")+':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',{method:'POST',body:JSON.stringify({values:events.map(e=>[e.id,e.date,e.type,JSON.stringify(e),e.name||e.ref||'',e.fund||'',e.category||'',e.method||'',e.amount??'',e.status||e.kind||'',e.notes||''])})})}
