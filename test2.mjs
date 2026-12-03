import assert from 'node:assert';import fs from 'node:fs';
import * as E from './public/engine.js';import * as A from './public/advise.js';import {builds} from './server.mjs';
const u=A.understand, q=(t,o)=>{const r=u(t);for(const k in o)assert.equal(r[k],o[k],t+' '+k+' '+JSON.stringify(r))};
q('имам приист които искам да го играя на шадол но докато вдигам левел в дънжъни ще хилвам',{cls:'priest',tree:2,side:'heal',level:true,use:'pve'});
q('Rogue комбат за вдигане на нива',{cls:'rogue',tree:1,side:'none',level:true});
q('искам друид ферал и да танкувам в дънжъните докато левелвам',{cls:'druid',tree:1,level:true,side:'tank'});
q('маг фрост за пвп',{cls:'mage',tree:2,use:'pvp',level:false,side:'none'});
q('воин танк',{cls:'warrior',tree:2}); q('паладин ретри, но в дънжъни хилвам докато качвам нива',{cls:'paladin',tree:2,side:'heal',level:true});
q('шаман елем не искам да хилвам',{cls:'shaman',tree:0,side:'none'}); q('rogue heal',{cls:'rogue',impossible:'heal',side:'none'}); q('холи прийст',{cls:'priest',tree:1,side:'none'});q('варлок афли',{cls:'warlock',tree:0});
for(const c of Object.keys(A.CL)){const d=JSON.parse(fs.readFileSync('data/'+c+'.json')),T=E.flat(d),b=await builds(c,process.argv[2]==='fresh');
 const by={};for(const x of b.builds){assert(E.legal(T,x.ranks));by[x.site+' '+x.how]=(by[x.site+' '+x.how]||0)+1}console.log(c,b.pages,'pages',b.builds.length,JSON.stringify(by),'rej',b.rejected,b.errors.join(' '));
 for(let t=0;t<3;t++)for(const lv of[true,false]){const o=A.advise(T,b.builds,{cls:c,tree:t,use:'pve',level:lv,side:A.HEAL[c]&&!A.HEAL[c].includes(t)?'heal':'none'});assert(o.length,c+t);for(const x of o){assert(E.legal(T,x.ranks)&&E.sum(x.ranks)===51);const ord=E.orderFor(d,E.DEF,'burst4',x.ranks,false,{},x.order||[]);assert.equal(ord.length,51)}
  if(c==='priest'&&t===2&&lv)for(const x of o)console.log('  ',x.title,A.split(T,x.ranks).join('/'),x.url,x.sites.length,x.score.toFixed(1))}}
console.log('ALL OK 2');process.exit(0)
