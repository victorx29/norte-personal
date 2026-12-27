const open=name=>new Promise((resolve,reject)=>{const req=indexedDB.open(name,1);req.onupgradeneeded=()=>req.result.createObjectStore('kv');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
const dbPromise=open('norte-local');
const read=(db,key)=>new Promise((res,rej)=>{const r=db.transaction('kv').objectStore('kv').get(key);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
export async function get(key){const db=await dbPromise;const value=await read(db,key);if(value!==undefined||key!=='state')return value;
 // One-time migration of local data from the initial prototype, without deleting the source.
 let legacy;try{legacy=await open('finanzas360-local');const old=await read(legacy,key);if(old!==undefined)await put(key,old);return old}catch(e){console.warn('No se pudo migrar la copia local anterior',e);return undefined}finally{legacy?.close()}}
export async function put(key,value){const db=await dbPromise;return new Promise((res,rej)=>{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(value,key);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)})}
