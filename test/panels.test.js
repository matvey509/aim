import {test} from 'node:test';
import assert from 'node:assert/strict';
import {panel,ticketMeta} from '../src/panels.js';
const base='https://radar-shop.vladislavmoiseev474.chatgpt.site';
test('catalog has exactly three correctly mapped checkout-page links',()=>{
 const p=panel('products',base);const buttons=p.components[0].toJSON().components;
 assert.deepEqual(buttons.map(b=>b.label),['Rob Run Internal','Temp Woofer','Graphics']);
 assert.deepEqual(buttons.map(b=>b.url),['robrun','temp','graphics'].map(id=>`${base}/products/${id}.html`));
 assert.ok(buttons.every(b=>b.style===5&&!b.custom_id));
});
test('tickets only expose media/support',()=>{assert.deepEqual(panel('tickets',base).components[0].toJSON().components.map(b=>b.custom_id),['ticket:support','ticket:media']);});
test('malformed or unrelated channel topics do not become tickets',()=>{
 for(const t of [null,'other','{}','{"app":"other","owner":"1","type":"media"}','{"app":"radar","owner":"bad","type":"media"}'])assert.equal(ticketMeta(t),null);
 assert.equal(ticketMeta('{"app":"radar","owner":"123","type":"media","status":"open"}').owner,'123');
});
