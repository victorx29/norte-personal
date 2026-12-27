import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=resolve(root,'dist');
const files=['index.html','style.css','app.js','model.js','sheets.js','store.js','rates.js','sw.js','manifest.webmanifest','icon-192.png','icon-512.png'];
const hash=createHash('sha256');
for (const name of files) hash.update(await readFile(resolve(root,name)));
const version=hash.digest('hex').slice(0,12);
await mkdir(output,{recursive:true});
for (const name of files) {
  const dest=resolve(output,name);
  if(name==='sw.js'){
    const source=await readFile(resolve(root,name),'utf8');
    await writeFile(dest,source.replace("const CACHE='norte-v1'","const CACHE='norte-"+version+"'"));
  } else await copyFile(resolve(root,name),dest);
}
await writeFile(resolve(output,'.nojekyll'),'');
console.log('NORTE: compilación '+version+' lista para Pages');
