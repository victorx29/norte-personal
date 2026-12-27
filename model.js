export const funds=['Emergencia','Vehículo','Metas','Caprichos','Hogar'];
export const categories=['Alimentación','Transporte','Casa','Servicios','Salud','Mascotas','Ocio','Ropa','Deuda','Ahorro','Otros'];
export const money=n=>n===null||n===undefined||!Number.isFinite(Number(n))?'—':new Intl.NumberFormat('es-VE',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(Number(n));
export const num=n=>n===''||n===null||n===undefined?null:Number.isFinite(Number(n))?Number(n):null;
export const dateISO=d=>d instanceof Date?String(d.getFullYear()).padStart(4,'0')+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'):typeof d==='number'?new Date(Date.UTC(1899,11,30)+d*86400000).toISOString().slice(0,10):String(d||'').slice(0,10);
export const today=()=>dateISO(new Date());
export const monthLabel=m=>new Date(m+'-01T12:00:00').toLocaleDateString('es',{month:'long',year:'numeric'});
export const id=()=>globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
export function parsePlan(r){
 const [summary,budget,forecast,calendar,wishes,history,closing]=r;
 return {budget:(budget||[]).map(x=>({name:x[0],amount:num(x[1]),detail:x[2]})).filter(x=>x.name),
 income:num(budget?.[5]?.[1])??null,
 summary:(summary||[]).map(x=>({name:x[0],value:num(x[1]),detail:x[2]})),
 forecast:(forecast||[]).filter(x=>x[0]).map(x=>({month:dateISO(x[0]).slice(0,7),income:num(x[1]),cost:num(x[2]),remaining:num(x[3]),balances:{Emergencia:num(x[5]),Vehículo:num(x[8]),Metas:num(x[11]),Caprichos:num(x[14]),Hogar:num(x[17])},utility:num(x[18])})),
 calendar:(calendar||[]).map((x,i)=>({id:'plan-'+(7+i),date:dateISO(x[0]),type:x[1],name:x[2],fund:x[3],amount:num(x[4]),actual:num(x[5]),status:x[6]||'Pendiente',notes:x[8]})).filter(x=>x.date&&x.name),
 wishes:(wishes||[]).map((x,i)=>({id:'wish-'+(7+i),name:x[1],fund:x[2],priority:x[3],amount:num(x[4]),desired:dateISO(x[5]),date:dateISO(x[6]),status:x[7],notes:x[10]})).filter(x=>x.name),
 history:(history||[]).map((x,i)=>({id:'history-'+i,kind:'gasto',date:dateISO(x[0]),name:x[1],category:x[2],method:x[3],amount:num(x[4]),currency:x[5],original:num(x[6]),notes:x[7]})).filter(x=>x.date&&x.name&&x.amount!==null),
 closing:closing||[]};
}
export function stateView(plan,events){
 const tx=[...(plan?.history||[])], debts=new Map(), wishes=new Map((plan?.wishes||[]).map(x=>[x.id,x])), calendar=new Map((plan?.calendar||[]).map(x=>[x.id,x])), confirmations={};
 for(const e of events){
  if(e.type==='movement')tx.push(e);
  if(e.type==='debt')debts.set(e.id,{...e,remaining:e.amount});
  if(e.type==='debt_payment'){const d=debts.get(e.ref);if(d)d.remaining=Math.max(0,d.remaining-e.amount)}
  if(e.type==='wish')wishes.set(e.ref||e.id,{...wishes.get(e.ref),...e,id:e.ref||e.id});
  if(e.type==='reminder')calendar.set(e.id,e);
  if(e.type==='calendar_status'){const c=calendar.get(e.ref);if(c)calendar.set(e.ref,{...c,status:e.status,actual:e.amount})}
  if(e.type==='balance')confirmations[e.fund]=e;
 }
 return {tx:tx.sort((a,b)=>b.date.localeCompare(a.date)),debts:[...debts.values()],wishes:[...wishes.values()],calendar:[...calendar.values()].sort((a,b)=>a.date.localeCompare(b.date)),confirmations};
}
export function evaluate({amount,date,fund,confirmed,plan,events,view,stale=false}) {
 if(!(amount>0)||!date||!fund)return {level:'maybe',title:'Datos incompletos',reason:'Indica monto, fecha y fondo.'};
 if(fund==='Emergencia')return {level:'no',title:'No autorizado',reason:'El fondo de emergencia no financia compras ordinarias.'};
 const forecast=plan?.forecast?.find(x=>x.month===date.slice(0,7))?.balances?.[fund];
 const reserved=view.wishes.filter(w=>w.fund===fund&&w.status==='Aprobado'&&w.amount>0&&w.id!==undefined).reduce((sum,w)=>sum+w.amount,0);
 const actual=confirmed?.[fund];
 if(forecast!=null&&amount>Math.max(0,forecast))return {level:'no',title:'No conviene',reason:'Supera incluso el saldo proyectado del fondo ('+money(forecast)+').'};
 if(!actual||actual.amount==null||date<actual.date)return {level:'maybe',title:'Aún no confirmado',reason:'La proyección no es dinero disponible. Confirma el saldo real del fondo antes de comprometerte.'};
 const spent=events.filter(e=>e.type==='movement'&&e.kind==='gasto'&&e.fund===fund&&e.date>=actual.date).reduce((s,e)=>s+e.amount,0);
 const available=Math.max(0,actual.amount-spent-reserved);
 if(amount>available)return {level:'no',title:'No autorizado',reason:'Disponible real sin comprometer: '+money(available)+'. No desbalancees tus fondos.'};
 if(!plan)return {level:'maybe',title:'Conecta el plan primero',reason:'No hay presupuesto maestro sincronizado para verificar tus obligaciones.'};
 if(stale)return {level:'maybe',title:'Sincroniza antes de decidir',reason:'No puedo confirmar que el presupuesto local esté actualizado. Reconecta Google y sincroniza.'};
 if((plan.closing||[]).some(x=>x[5]==='Pago'&&num(x[4])===null))return {level:'maybe',title:'Conciliar cierre 2026',reason:'Hay obligaciones de cierre de 2026 sin importe real confirmado. Verifica que no queden pendientes.'};
 if(view.debts.some(d=>d.remaining>0&&d.date<=date))return {level:'maybe',title:'Revisar deuda primero',reason:'Hay deudas registradas pendientes. Verifica que sus pagos estén cubiertos.'};
 if(view.calendar.some(c=>c.type==='Pagar'&&c.date<=date&&c.status!=='Realizado'&&c.amount>0))return {level:'maybe',title:'Revisar pagos primero',reason:'Hay pagos programados pendientes hasta la fecha de compra. Confirma que están cubiertos.'};
 if(date>today()||actual.date!==today())return {level:'maybe',title:'Viable, sujeto a verificación',reason:'Disponible registrado: '+money(available)+'. Confirma saldo y compromisos el día de compra.'};
 return {level:'yes',title:'Viable según registros',reason:'Quedan '+money(available-amount)+' en el fondo tras la compra. Verifica obligaciones no registradas.'};
}
export function voiceDraft(text){const m=text.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:d[oó]lares?|usd|usdt)?/i);return {amount:m?Number(m[1].replace(',','.')):'',name:text.trim(),kind:/\b(recib[ií]|cobr[eé]|ingreso)\b/i.test(text)?'ingreso':'gasto'};}
export function ics(items){const esc=x=>String(x||'').replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll(',','\\,').replaceAll(';','\\;');return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//NORTE//ES',...items.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)).flatMap(x=>['BEGIN:VEVENT','UID:'+esc(x.id)+'@norte.local','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART;VALUE=DATE:'+x.date.replaceAll('-',''),'SUMMARY:'+esc(x.name),'DESCRIPTION:'+esc(money(x.amount)+' | '+(x.status||'Pendiente')),'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Revisar pago','END:VALARM','END:VEVENT']),'END:VCALENDAR'].join('\r\n')+'\r\n'}
