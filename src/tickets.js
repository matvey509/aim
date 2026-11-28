import {ActionRowBuilder,ButtonBuilder,ButtonStyle,EmbedBuilder,StringSelectMenuBuilder,ModalBuilder,TextInputBuilder,TextInputStyle} from 'discord.js';
import {types} from './panels.js';
import {getEmoji} from './emojis.js';
export const platforms={youtube:'YouTube',tiktok:'TikTok'};
export function validAccount(raw,platform){
 try{const u=new URL(raw.trim());if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 const hosts=platform==='youtube'?['youtube.com','www.youtube.com','m.youtube.com']:platform==='tiktok'?['tiktok.com','www.tiktok.com']:[];
 if(!hosts.includes(u.hostname)||!u.pathname||u.pathname==='/')return null;
 if(platform==='youtube'&&!/^\/(?:@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)\/?$/.test(u.pathname))return null;
 if(platform==='tiktok'&&!/^\/@[^/]+\/?$/.test(u.pathname))return null;
 u.search='';u.hash='';return u.href;
 }catch{return null;}
}
export function mediaChoice(guild){return {content:'Соцсеть, где хотите сотрудничать',components:[new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId('media-platform').setPlaceholder('Выберите соцсеть').addOptions(Object.entries(platforms).map(([id,label])=>({label,value:id,emoji:getEmoji(guild,'radar_media','▶️')}))))]};}
export function mediaForm(platform){return new ModalBuilder().setCustomId(`request:media:${platform}`).setTitle(`Медиа · ${platforms[platform]}`).addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('account').setLabel('Вставьте ссылку на ваш аккаунт').setPlaceholder(platform==='youtube'?'https://www.youtube.com/@yourname':'https://www.tiktok.com/@yourname').setStyle(TextInputStyle.Short).setMaxLength(300).setRequired(true)));}
const symbol=(guild,name,fallback)=>{const e=getEmoji(guild,name,fallback);return e.id?`<:${e.name}:${e.id}>`:e.name;};
export function ticketCard(meta,description,guild){
 const closed=meta.status==='closed';const assigned=Boolean(meta.assignee);
 const embed=new EmbedBuilder().setColor(closed?0x72796c:0xc6f65b).setTitle(`${types[meta.type]||'Поддержка'} · #${meta.number||meta.owner.slice(-6)}`)
 .setDescription(description||'Описание пока не добавлено — напиши вопрос сообщением ниже.\n\nПоддержка ответит в этом канале.')
 .addFields({name:`${symbol(guild,'radar_clock','◷')} Статус`,value:closed?'Закрыт':assigned?'В работе':'Ожидает ответа',inline:true},{name:`${symbol(guild,'radar_info','●')} Автор`,value:`<@${meta.owner}>`,inline:true},{name:`${symbol(guild,'radar_support','🎧')} Специалист`,value:assigned?`<@${meta.assignee}>`:'Пока не назначен',inline:true})
 .setFooter({text:'RADAR SHOP · SUPPORT CENTER'});
 const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('claim').setLabel(assigned?'Тикет в работе':'Взять тикет').setEmoji(getEmoji(guild,'radar_support','🎧')).setStyle(ButtonStyle.Primary).setDisabled(assigned||closed),new ButtonBuilder().setCustomId('close').setLabel(closed?'Тикет закрыт':'Закрыть тикет').setEmoji(getEmoji(guild,'radar_lock','🔒')).setStyle(ButtonStyle.Secondary).setDisabled(closed));
 return {embeds:[embed],components:[row],allowedMentions:{parse:[]}};
}
export async function refreshTicket(channel,meta){
 if(!meta.messageId)return; // Older tickets have no stored card; their controls remain usable.
 const message=await channel.messages.fetch(meta.messageId);
 await message.edit(ticketCard(meta,message.embeds[0]?.description,channel.guild));
}
