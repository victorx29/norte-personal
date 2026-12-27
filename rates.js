// Public reference feed. No authentication, personal data or transaction data.
export const ENDPOINT='https://turepo.com/api/tasas';
export const PROVIDER='Tu Repo · referencias BCV y Binance P2P';
const DAY=86400000,HOUR=3600000;
export const caracasDate=(now=Date.now())=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Caracas',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now)).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const positive=x=>typeof x==='number'&&Number.isFinite(x)&&x>0?x:null;
const stamp=(s,now)=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&Date.parse(s)<=now+5*60000?new Date(s).toISOString():null;
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s));
export function parseRatePayload(raw,now=Date.now()){
 if(!raw||typeof raw!=='object')throw Error('Respuesta de tasas inválida');
 const official=positive(raw.bcv),market=positive(raw.binance);
 const bcvAt=stamp(raw.bcv_ts,now),marketAt=stamp(raw.binance_ts,now),effective=validDate(raw.bcv_fecha_valor)?raw.bcv_fecha_valor:null;
 if(!official||!market||!bcvAt||!marketAt||!effective)throw Error('La fuente no publicó ambas referencias con fecha válida');
 return {bcv:official,market,bcvAt,marketAt,effective,fetchedAt:new Date(now).toISOString(),bcvSource:String(raw.fuentes?.bcv||'No informado'),marketSource:String(raw.fuentes?.binance||'No informado')};
}
// A BCV date in the future is a published upcoming reference, not today's rate.
export function rateStatus(snapshot,now=Date.now()){
 if(!snapshot)return {bcvUsable:false,marketUsable:false,upcoming:false};
 const upcoming=snapshot.effective>caracasDate(now);
 return {upcoming,bcvUsable:!upcoming&&now-Date.parse(snapshot.bcvAt)<=2*DAY,marketUsable:now-Date.parse(snapshot.marketAt)<=6*HOUR};
}
export function mergeRateSnapshot(previous,fresh,now=Date.now()){
 const today=caracasDate(now),candidates=[previous?.prior,previous,fresh].filter(x=>x&&x.effective<=today&&positive(x.bcv)&&stamp(x.bcvAt,now));
 candidates.sort((a,b)=>b.effective.localeCompare(a.effective)||Date.parse(b.bcvAt)-Date.parse(a.bcvAt));
 const p=candidates[0];return {...fresh,prior:p?{bcv:p.bcv,bcvAt:p.bcvAt,effective:p.effective}:null};
}
export function chooseRates(snapshot,manual,now=Date.now()){
 const status=rateStatus(snapshot,now),manualToday=manual?.date===caracasDate(now);
 const prior=status.upcoming&&snapshot.prior&&snapshot.prior.effective<=caracasDate(now)&&now-Date.parse(snapshot.prior.bcvAt)<=2*DAY?snapshot.prior:null;
 const current=status.bcvUsable?snapshot:prior;
 return {bcv:current?current.bcv:manualToday?positive(manual.bcv):null,market:status.marketUsable?snapshot.market:manualToday?positive(manual.market):null,
 bcvDate:current?.effective||(manualToday&&positive(manual.bcv)?manual.date:null),bcvOrigin:current?'Automática · BCV (Tu Repo)':manualToday&&positive(manual.bcv)?'Manual · BCV':null,
 marketOrigin:status.marketUsable?'Automática · Binance P2P (Tu Repo)':manualToday&&positive(manual.market)?'Manual · USDT':null};
}
export async function fetchRates(fetcher=fetch,now=Date.now()){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{const response=await fetcher(ENDPOINT,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
 if(!response.ok)throw Error('Fuente de tasas no disponible ('+response.status+')');
 return parseRatePayload(await response.json(),now)}finally{clearTimeout(timer)}
}
