import 'dotenv/config';
import {platforms,validAccount,mediaChoice,mediaForm,ticketCard,refreshTicket} from './tickets.js';
import {buyerRole,reviewButton,handleReview} from './reviews.js';
import {installEmojis} from './emojis.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, Client, EmbedBuilder, Events, GatewayIntentBits, MessageFlags, ModalBuilder, PermissionFlagsBits as P, SlashCommandBuilder, TextInputBuilder, TextInputStyle } from 'discord.js';
import {panel,types,ticketMeta} from './panels.js';
const env=process.env;
for(const key of ['DISCORD_TOKEN','GUILD_ID','STAFF_ROLE_ID']) if(!env[key]) throw new Error(`Заполни ${key} в .env`);
const configuredSite=env.SITE_URL?.trim();
const site=!configuredSite || new URL(configuredSite).hostname==='radar-shop.vladislavmoiseev474.chatgpt.site' ? 'https://radarshop.shop' : configuredSite;
if(new URL(site).protocol!=='https:') throw new Error('SITE_URL должен использовать HTTPS');
const client=new Client({intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildMembers]});
const memberRoleId=env.MEMBER_ROLE_ID?.trim()||'1576016690792366242';
const locks=new Set();
let categoryId=env.TICKET_CATEGORY_ID;
const roleFor=type=>type==='media'?(env.MEDIA_ROLE_ID||env.STAFF_ROLE_ID):env.STAFF_ROLE_ID;
const staff=(i,type)=>i.memberPermissions.has(P.Administrator)||i.member.roles.cache.has(roleFor(type));
const ephemeral=content=>({content,flags:MessageFlags.Ephemeral,allowedMentions:{parse:[]}});
client.once(Events.ClientReady,async()=>{
 try{
 const guild=await client.guilds.fetch(env.GUILD_ID);
 await guild.emojis.fetch();
 const memberRole=await guild.roles.fetch(memberRoleId);
 if(!memberRole||memberRole.managed||memberRole.id===guild.id)throw new Error('MEMBER_ROLE_ID должен указывать на обычную роль Мембер');
 const me=await guild.members.fetchMe();
 if(!me.permissions.has(P.ManageRoles)||me.roles.highest.comparePositionTo(memberRole)<=0)throw new Error('Выдай боту право Управлять ролями и поставь его роль выше Мембер');
 if(!categoryId){const all=await guild.channels.fetch();categoryId=all.find(c=>c?.type===ChannelType.GuildCategory&&c.name==='Обращения Radar Shop')?.id;}
 const category=categoryId?await guild.channels.fetch(categoryId):await guild.channels.create({name:'Обращения Radar Shop',type:ChannelType.GuildCategory,permissionOverwrites:[{id:guild.id,deny:[P.ViewChannel]},{id:client.user.id,allow:[P.ViewChannel,P.ManageChannels]}]});
 categoryId=category.id;
 if(category?.type!==ChannelType.GuildCategory) throw new Error('TICKET_CATEGORY_ID должен быть категорией');
 for(const id of new Set([env.STAFF_ROLE_ID,roleFor('media')])) if(!await guild.roles.fetch(id)) throw new Error('Роль сотрудников не найдена');
 // Upsert only our own command; never replace other server commands.
 await guild.commands.create(new SlashCommandBuilder().setName('radar-panel').setDescription('Опубликовать панель Radar Shop').setDefaultMemberPermissions(P.Administrator).addStringOption(o=>o.setName('type').setDescription('Панель').setRequired(true).addChoices({name:'Товары',value:'products'},{name:'Тикеты',value:'tickets'})).toJSON());
 await guild.commands.create(new SlashCommandBuilder().setName('radar-emojis').setDescription('Загрузить фирменный пак эмодзи Radar Shop').setDefaultMemberPermissions(P.Administrator).toJSON());
 await guild.commands.create(new SlashCommandBuilder().setName('готов').setDescription('Выдать роль покупателя и попросить отзыв').setDefaultMemberPermissions(P.Administrator).addUserOption(o=>o.setName('покупатель').setDescription('Кому выдать роль покупателя').setRequired(true)).toJSON());
 console.log(`Radar Shop готов: ${client.user.tag}`);
 }catch(e){console.error('Ошибка настройки:',e.message);client.destroy();process.exitCode=1;}
});
client.on(Events.GuildMemberAdd,async member=>{
 if(member.guild.id!==env.GUILD_ID||member.user.bot)return;
 try{await member.roles.add(memberRoleId,'Автовыдача роли при входе в Radar Shop');}
 catch(e){console.error('Не удалось выдать Мембер:',member.id,e.code||e.name);}
});
client.on(Events.InteractionCreate,async i=>{
 if(i.guildId && i.guildId!==env.GUILD_ID) return;
 try{
 if(await handleReview(i,client,env.GUILD_ID))return;
 if(!i.inGuild())return;
 if(i.isChatInputCommand()&&!i.memberPermissions.has(P.Administrator))return i.reply(ephemeral('Команды бота доступны только администраторам.'));
 if(i.isChatInputCommand()&&i.commandName==='готов'){
 await i.deferReply({flags:MessageFlags.Ephemeral});
 const user=i.options.getUser('покупатель',true);
 if(user.bot)return i.editReply('Выбери покупателя, а не бота.');
 const member=await i.guild.members.fetch(user.id).catch(()=>null);
 if(!member)return i.editReply('Покупатель должен быть на сервере.');
 await member.roles.add(buyerRole,'Заказ выполнен — /готов');
 const request={content:'Спасибо за покупку в Radar Shop! Оставь, пожалуйста, честный отзыв — это поможет другим покупателям.',components:[reviewButton()],allowedMentions:{parse:[]}};
 try{await user.send(request);return i.editReply('Роль покупателя выдана. Просьба оставить отзыв отправлена в личку.');}
 catch{
 const meta=ticketMeta(i.channel?.topic);
 if(meta?.owner===user.id){await i.channel.send({...request,content:`<@${user.id}>, спасибо за покупку! Оставь, пожалуйста, отзыв о Radar Shop.`,allowedMentions:{users:[user.id]}});return i.editReply('Роль выдана. Личка закрыта — кнопка отзыва отправлена в этот тикет.');}
 return i.editReply('Роль покупателя выдана, но личка закрыта. Попроси покупателя разрешить личные сообщения от участников сервера и повтори /готов, либо вызови /готов в его тикете.');
 }
 }
 if(i.isChatInputCommand() && i.commandName==='radar-emojis'){
 if(!i.memberPermissions.has(P.Administrator))return i.reply(ephemeral('Доступно администратору.'));
 await i.deferReply({flags:MessageFlags.Ephemeral});
 if(locks.has('emoji-install'))return i.editReply('Загрузка эмодзи уже идёт.');
 locks.add('emoji-install');
 try{return await i.editReply(await installEmojis(i.guild));}finally{locks.delete('emoji-install');}
 }
 if(i.isChatInputCommand() && i.commandName==='radar-panel'){
 if(!i.memberPermissions.has(P.Administrator))return i.reply(ephemeral('Доступно администратору.'));
 await i.deferReply({flags:MessageFlags.Ephemeral});
 await i.channel.send(panel(i.options.getString('type',true),site,i.guild));
 return i.editReply('Панель опубликована.');
 }
 if((i.isStringSelectMenu() && i.customId==='ticket-topic') || (i.isButton() && i.customId.startsWith('ticket:'))){
 const type=i.isStringSelectMenu()?i.values[0]:i.customId.split(':')[1]; if(!types[type])return;
 if(type==='media')return i.reply({...mediaChoice(i.guild),flags:MessageFlags.Ephemeral});
 const modal=new ModalBuilder().setCustomId(`request:${type}`).setTitle(types[type]);
 modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('body').setLabel(type==='media'?'Расскажи о сотрудничестве':'Опиши вопрос и укажи товар').setPlaceholder('Не отправляй пароли, токены или данные карты.').setStyle(TextInputStyle.Paragraph).setMaxLength(1800).setRequired(false)));
 return i.showModal(modal);
 }
 if(i.isStringSelectMenu()&&i.customId==='media-platform'){
 const platform=i.values[0];if(!platforms[platform])return;return i.showModal(mediaForm(platform));
 }
 if(i.isModalSubmit() && i.customId.startsWith('request:')){
 const type=i.customId.split(':')[1];if(!types[type])return;
 const platform=i.customId.split(':')[2];
 let description=type==='media'&&platform?'':i.fields.getTextInputValue('body');
 if(type==='media'&&platform){
 const account=validAccount(i.fields.getTextInputValue('account'),platform);
 if(!account)return i.reply(ephemeral('Укажи HTTPS-ссылку на аккаунт выбранной соцсети: youtube.com/@имя или tiktok.com/@имя. Открой форму заново через выбор соцсети.'));
 description=`Соцсеть: ${platforms[platform]}\nАккаунт: ${account}\n\nОпиши предложение по сотрудничеству сообщением ниже.`;
 }
 await i.deferReply({flags:MessageFlags.Ephemeral});
 const key=`${i.guildId}:${i.user.id}`;
 if(locks.has(key))return i.editReply('Обращение уже создаётся.');
 locks.add(key);
 try{
 const channels=await i.guild.channels.fetch();
 const existing=channels.find(c=>{const m=ticketMeta(c?.topic);return m?.owner===i.user.id && m.status!=='closed';});
 if(existing)return i.editReply(`У тебя уже есть открытое обращение: ${existing}`);
 const meta={app:'radar',owner:i.user.id,type,status:'open',...(platforms[platform]?{platform}: {})};
 const channel=await i.guild.channels.create({name:`${type}-${i.user.id}`,type:ChannelType.GuildText,parent:categoryId,topic:JSON.stringify(meta),permissionOverwrites:[{id:i.guild.id,deny:[P.ViewChannel]},{id:i.user.id,allow:[P.ViewChannel,P.SendMessages,P.ReadMessageHistory,P.AttachFiles]},{id:roleFor(type),allow:[P.ViewChannel,P.SendMessages,P.ReadMessageHistory,P.AttachFiles]},{id:client.user.id,allow:[P.ViewChannel,P.SendMessages,P.ReadMessageHistory,P.ManageChannels,P.EmbedLinks,P.AttachFiles]}]});
 try{
 meta.number=channel.id.slice(-6);
 const card=await channel.send({...ticketCard(meta,description,i.guild),content:`<@${i.user.id}> · <@&${roleFor(type)}>`,allowedMentions:{users:[i.user.id],roles:[roleFor(type)]}});
 meta.messageId=card.id;
 await channel.setTopic(JSON.stringify(meta));
 }catch(e){await channel.delete('Не удалось создать сообщение тикета').catch(()=>{});throw e;}
 return i.editReply(`Обращение создано: ${channel}`);
 }finally{locks.delete(key);}
 }
 if(i.isButton() && ['claim','close','confirm-close','cancel-close'].includes(i.customId)){
 const meta=ticketMeta(i.channel.topic);if(!meta)return i.reply(ephemeral('Это не канал обращения Radar Shop.'));
 if(!staff(i,meta.type)&&meta.owner!==i.user.id)return i.reply(ephemeral('Нет доступа.'));
 if(meta.status==='closed')return i.reply(ephemeral('Обращение уже закрыто.'));
 if(i.customId==='claim'){
 if(!staff(i,meta.type))return i.reply(ephemeral('Кнопка доступна сотрудникам.'));
 await i.deferReply({flags:MessageFlags.Ephemeral});
 const claimKey=`claim:${i.channelId}`;
 if(locks.has(claimKey))return i.editReply('Тикет уже берут в работу.');
 locks.add(claimKey);
 try{
 const current=ticketMeta((await i.channel.fetch()).topic);
 if(!current||current.status==='closed')return i.editReply('Тикет уже закрыт.');
 if(current.assignee)return i.editReply({content:`Тикет уже в работе у <@${current.assignee}>.`,allowedMentions:{parse:[]}});
 current.assignee=i.user.id;
 await i.channel.setTopic(JSON.stringify(current));
 await refreshTicket(i.channel,current);
 return i.editReply('Ты взял тикет в работу.');
 }finally{locks.delete(claimKey);}
 }
 if(i.customId==='close')return i.reply({...ephemeral('Закрыть обращение? Переписка сохранится для сотрудников.'),components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('confirm-close').setLabel('Да, закрыть').setStyle(ButtonStyle.Danger),new ButtonBuilder().setCustomId('cancel-close').setLabel('Отмена').setStyle(ButtonStyle.Secondary))]});
 if(i.customId==='cancel-close')return i.update({content:'Закрытие отменено.',components:[]});
 await i.deferUpdate();
 await i.channel.permissionOverwrites.edit(meta.owner,{ViewChannel:false,SendMessages:false});
 meta.status='closed';meta.closedBy=i.user.id;meta.closedAt=new Date().toISOString();
 await i.channel.setTopic(JSON.stringify(meta));await refreshTicket(i.channel,meta);await i.channel.setName(`closed-${meta.type}-${meta.owner}`);
 await i.channel.send({content:`Обращение закрыто. ID автора: ${meta.owner}. Переписка сохранена.`,allowedMentions:{parse:[]}});
 return i.editReply({content:'Обращение закрыто.',components:[]});
 }
 }catch(e){console.error('Ошибка обработки:',e.code||e.name);const message=ephemeral('Не получилось выполнить действие. Попроси администратора проверить права бота и настройки.');if(i.deferred||i.replied)await i.editReply({content:message.content}).catch(()=>{});else await i.reply(message).catch(()=>{});}
});
client.on(Events.Error,e=>console.error('Discord:',e.code||e.name));
process.on('SIGTERM',()=>client.destroy());process.on('SIGINT',()=>client.destroy());
client.login(env.DISCORD_TOKEN).catch(e=>{console.error('Вход не выполнен:',e.code||e.name);process.exitCode=1;});
