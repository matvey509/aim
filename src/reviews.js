import {ActionRowBuilder,ButtonBuilder,ButtonStyle,EmbedBuilder,ModalBuilder,TextInputBuilder,TextInputStyle,MessageFlags} from 'discord.js';
export const buyerRole=process.env.BUYER_ROLE_ID||'1575610556495167749';
export const reviewsChannel=process.env.REVIEWS_CHANNEL_ID||'1574843001392472265';
export const reviewButton=()=>new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('radar-review').setLabel('Оставить отзыв').setEmoji('⭐').setStyle(ButtonStyle.Primary));
export function parseRating(value){return /^[1-5]$/.test(value.trim())?Number(value.trim()):null;}
export async function handleReview(i,client,guildId){
 if(!(i.isButton()&&i.customId==='radar-review')&&!(i.isModalSubmit()&&i.customId==='radar-review-form'))return false;
 const privateReply=content=>i.reply({content,flags:MessageFlags.Ephemeral,allowedMentions:{parse:[]}});
 const guild=await client.guilds.fetch(guildId);
 const member=await guild.members.fetch(i.user.id).catch(()=>null);
 if(!member?.roles.cache.has(buyerRole)){await privateReply('Оставить отзыв могут участники сервера с ролью покупателя.');return true;}
 if(i.isButton()){
 const modal=new ModalBuilder().setCustomId('radar-review-form').setTitle('Отзыв о Radar Shop').addComponents(
 new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('rating').setLabel('Оценка от 1 до 5').setStyle(TextInputStyle.Short).setMaxLength(1).setRequired(true)),
 new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('text').setLabel('Что покупал и как всё прошло?').setStyle(TextInputStyle.Paragraph).setMinLength(5).setMaxLength(1500).setRequired(true)));
 await i.showModal(modal);return true;
 }
 const rating=parseRating(i.fields.getTextInputValue('rating'));
 if(!rating){await privateReply('Оценка должна быть числом от 1 до 5. Нажми кнопку и заполни форму заново.');return true;}
 await i.deferReply({flags:MessageFlags.Ephemeral});
 const channel=await guild.channels.fetch(reviewsChannel);
 if(!channel?.isTextBased()||!channel.send)throw new Error('Reviews channel is not writable');
 await channel.send({embeds:[new EmbedBuilder().setColor(0xc6f65b).setAuthor({name:i.user.username,iconURL:i.user.displayAvatarURL()}).setTitle('★'.repeat(rating)+'☆'.repeat(5-rating)).setDescription(i.fields.getTextInputValue('text')).setFooter({text:`Покупатель • ID ${i.user.id}`}).setTimestamp()],allowedMentions:{parse:[]}});
 await i.editReply('Спасибо! Твой отзыв опубликован.');return true;
}
