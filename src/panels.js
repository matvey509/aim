import { ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, StringSelectMenuBuilder } from 'discord.js';
import {getEmoji} from './emojis.js';
import { fileURLToPath } from 'node:url';
export const products = [['Rob Run Internal','robrun'],['Temp Woofer','temp'],['Graphics','graphics']];
export const types = {support:'Поддержка',media:'Медиа',eu_payment:'Оплата ЕУ'};
export function productUrl(base,id){return new URL(`products/${id}.html`,base.replace(/\/?$/,'/')).href;}
export function panel(kind,base,guild){
 const shop=kind==='products';
 const file=shop?'products.png':'tickets.png';
 const embed=new EmbedBuilder().setColor(0xc6f65b).setTitle(shop?'Radar Shop — товары':'Radar Shop — обращения')
 .setDescription(shop?'Выбери товар. Срок доступа и способ оплаты RU / EU доступны на странице товара.':'Поддержка — вопросы о покупке и запуске.\nМедиа — сотрудничество и публикации.\nОплата ЕУ — помощь с оплатой из Европы.')
 .setImage(`attachment://${file}`);
 const row=new ActionRowBuilder().addComponents(shop?products.map(([name,id])=>new ButtonBuilder().setLabel(name).setEmoji(getEmoji(guild,{robrun:'radar_target',temp:'radar_shield',graphics:'radar_graphics'}[id],{robrun:'🎯',temp:'🛡️',graphics:'🖥️'}[id])).setStyle(ButtonStyle.Link).setURL(productUrl(base,id))):[new StringSelectMenuBuilder().setCustomId('ticket-topic').setPlaceholder('Выбрать тему обращения').setMinValues(1).setMaxValues(1).addOptions(
 {label:'Поддержка',value:'support',description:'Вопрос по покупке или запуску',emoji:getEmoji(guild,'radar_support','🎧')},
 {label:'Медиа',value:'media',description:'Сотрудничество и медиа-заявки',emoji:getEmoji(guild,'radar_media','▶️')},
 {label:'Оплата ЕУ',value:'eu_payment',description:'Помощь с оплатой из Европы',emoji:getEmoji(guild,'radar_cart','🛒')}
 )]);
 return {embeds:[embed],components:[row],files:[new AttachmentBuilder(fileURLToPath(new URL(`../assets/${file}`,import.meta.url)))]};
}
export function ticketMeta(topic){try {const m=JSON.parse(topic); return m.app==='radar' && /^\d+$/.test(m.owner) && types[m.type]?m:null;}catch{return null;}}
