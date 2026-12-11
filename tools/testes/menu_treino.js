// Teste do menu de golpes no Treinamento (melhorias 001, 014, 070, 083): node tools/testes/menu_treino.js
const path=require('path');const {chromium}=require('playwright');
const ok=(c,m)=>{console.log((c?'ok: ':'FALHOU: ')+m); if(!c) process.exitCode=1;};
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{ sessionStorage.setItem('ff_livre_def', JSON.stringify({ id:'treino', saga:'treino', titulo:'Treinamento', cenario:'campo', musica:'tournament_theme', escala:2.5, posicoes:{herois:[170],inimigos:[915]}, herois:['goku'], inimigos:['raditz'], ajustes:{}, treino:{cpuAcao:'normal',cpuGuarda:'nunca',vida:'ambos',kiInf:true,furia:false,cpuGolpe:''} })); });
await p.goto('file://'+require("path").resolve(__dirname,"..","..")+'/index.html?livre=1');
await p.waitForFunction(()=>document.querySelector('#menu').classList.contains('open'),null,{timeout:90000});
await p.waitForTimeout(600);
await p.screenshot({path:'/tmp/m112_plan.png'});
// 001 (11/12, seletor estilo Octopath): clicar no lutador abre o arco; clicar no medalhão abre a lista e tirar o mouse não fecha
const hp=await p.evaluate(()=>{const h=FF.battle.heroes[0],r=document.getElementById('tela').getBoundingClientRect();return{x:r.left+h.x/FF.W*r.width,y:r.top+(h.y-60)/FF.H*r.height};});
await p.mouse.click(hp.x,hp.y); await p.waitForTimeout(500);
const ab1=await p.evaluate(()=>document.querySelector('#menu').classList.contains('aberto'));
const bt=await p.$('#menu .mg-cat-corpo'); const bb=await bt.boundingBox();
await p.mouse.click(bb.x+bb.width/2, bb.y+bb.height/2); await p.waitForTimeout(250);
const ab2=await p.evaluate(()=>document.querySelector('#menu').classList.contains('lista'));
await p.mouse.move(5,5); await p.waitForTimeout(500);
const ab3=await p.evaluate(()=>document.querySelector('#menu').classList.contains('lista'));
ok(ab1&&ab2&&ab3,'001: clique no lutador abre o arco, clique no medalhão abre a lista, tirar o mouse não fecha ('+[ab1,ab2,ab3]+')');
await p.screenshot({path:'/tmp/m112_aberto.png'});
// escolhe o 1º golpe que pode
await p.evaluate(()=>{const x=document.querySelector('#menu .mg-golpe:not(.bloq)'); x.click();});
await p.waitForFunction(()=>FF.battle && FF.battle.tentativas!==undefined || !document.querySelector('#menu').classList.contains('open'),null,{timeout:5000}).catch(()=>{});
// espera o próximo menu e confere o 🔁 Repetir
await p.waitForFunction(()=>document.querySelector('#menu').classList.contains('open') && !document.querySelector('#menu').classList.contains('alvos'),null,{timeout:120000});
await p.waitForTimeout(400);
await p.keyboard.press('Enter'); await p.waitForTimeout(400);   // abre o arco do lutador (o 🔁 Repetir fica ao lado dele)
const rep=await p.evaluate(()=>{const r=document.querySelector('#menu .mg-repetir'); return r && r.textContent;});
ok(!!rep,'083: botão 🔁 Repetir no treino ('+rep+')');
const ia=await p.evaluate(()=>FF.AI.explicar(FF.AI.ultimo));
ok(/escolheu/.test(ia),'014: explicação da IA registrada');
const ev=await p.evaluate(()=>(FF.battle.eventos||[]).map(e=>e.tipo));
ok(ev.includes('acao') && ev.includes('contato'),'070: eventos registrados ('+[...new Set(ev)].join(',')+')');
await p.screenshot({path:'/tmp/m112_rep.png'});
ok(!errs.length,'sem erros '+errs.join('|'));
await b.close();})();
