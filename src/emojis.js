import {readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const folder=fileURLToPath(new URL('../emojis/',import.meta.url));
export async function installEmojis(guild){
 const existing=await guild.emojis.fetch();let added=0,skipped=0;
 for(const file of (await readdir(folder)).filter(x=>x.endsWith('.png')).sort()){
 const name=file.slice(0,-4);
 if(existing.some(e=>e.name===name)){skipped++;continue;}
 try{const e=await guild.emojis.create({attachment:`${folder}/${file}`,name,reason:'Radar Shop custom emoji pack'});existing.set(e.id,e);added++;}
 catch(e){return `Загружено: ${added}, уже были: ${skipped}. Загрузка остановлена (код ${e.code||'unknown'}). Проверь право создания эмодзи и свободные слоты; повторная команда пропустит уже загруженные.`;}
 }
 return `Готово! Добавлено: ${added}, уже были: ${skipped}. Теперь заново опубликуй панель тикетов через /radar-panel.`;
}
export function getEmoji(guild,name,fallback){const e=guild?.emojis.cache.find(e=>e.name===name&&e.available);return e?{id:e.id,name:e.name}:{name:fallback};}
