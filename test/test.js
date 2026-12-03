const fs=require('fs'),vm=require('vm'),{chromium}=require('playwright');
const dir=__dirname+'/../src/';
const sheets={},props={ADMIN_PIN:'1234'};let n=0;
const mk=()=>{const d=[];return{appendRow:r=>d.push([...r]),getDataRange:()=>({getValues:()=>d.map(r=>[...r])}),deleteRow:i=>d.splice(i-1,1),getLastRow:()=>d.length}};
const ctx={SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:k=>sheets[k],insertSheet:k=>sheets[k]=mk()}),flush(){}},
PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>props[k]=v})},
LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},Utilities:{getUuid:()=>String(++n).padStart(8,'0')+'-x'}};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(dir+'Code.gs','utf8'),ctx);
const shot=require('os').tmpdir()+'/';
(async()=>{
 const b=await chromium.launch();
 const open=async(page,w)=>{const p=await b.newPage({viewport:{width:w,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.exposeFunction('srv',(f,a)=>{try{return{ok:ctx[f](...a)}}catch(e){return{err:e.message}}});
  const html=fs.readFileSync(dir+'Index.html','utf8').replace('<?= eventName ?>','Annual Dinner 2026').replace('<?!= JSON.stringify(page) ?>',JSON.stringify(page)).replace('<?!= JSON.stringify(url) ?>','"https://script.google.com/macros/s/EXAMPLE/exec"').replace(/<script src=[^>]+><\/script>/,'')
  .replace('<script>',`<script>window.google={script:{get run(){let s,f;const o=new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?h=>(s=h,o):k==='withFailureHandler'?h=>(f=h,o):(...a)=>srv(k,a).then(r=>r.err?f(new Error(r.err)):s(r.ok))});return o}}};</script><script>`);
  await p.setContent(html);return{p,errs}};
 // upload through the organiser page
 const a=await open('admin',900);
 await a.p.fill('input[type=password]','1234');await a.p.click('text=Open organiser panel');
 const png=await a.p.evaluate(()=>{const c=document.createElement('canvas');c.width=900;c.height=1200;const x=c.getContext('2d');const d=x.createImageData(900,1200);for(let i=0;i<d.data.length;i++)d.data[i]=Math.random()*255;x.putImageData(d,0,0);return c.toDataURL().split(',')[1]});
 const people=[['Sample A','Female'],['Sample B','Female'],['Sample C','Female'],['Sample D','Male'],['Sample E','Male'],['Sample F','Male']];
 for(const[i,[nm,c]]of people.entries()){await a.p.fill('input[placeholder="Candidate name"]',nm);await a.p.selectOption('select',c);await a.p.setInputFiles('input[type=file]',{name:'p.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await a.p.click('text=Add candidate >> nth=-1');await a.p.waitForSelector(`text=Candidates (${i+1})`)}
 await a.p.click('text=Open voting');await a.p.waitForSelector('text=Voting is OPEN');
 const v=await open('vote',390);
 await v.p.fill('input','00123');await v.p.click('button.person:has-text("Sample A")');await v.p.click('button.person:has-text("Sample D")');
 await v.p.screenshot({path:shot+'vote.png'});
 await v.p.click('text=Submit my vote');await v.p.waitForSelector('text=your vote is in');
 const ids=ctx.list_().map(c=>c.id);
 const dup=(()=>{try{ctx.submitVote('00123',ids[0],ids[3]);return'ACCEPTED'}catch(e){return e.message}})();
 console.log('duplicate:',dup);
 [['S2',1,3],['S3',0,4],['S4',0,3],['S5',1,4],['S6',2,5]].forEach(([s,f,m])=>ctx.submitVote(s,ids[f],ids[m]));
 console.log('hidden before reveal:',ctx.getScreen().female.length===0);
 ctx.setSetting('1234','reveal',true);
 const s=await open('screen',1200);await s.p.waitForSelector('text=Top 3 Female');await s.p.screenshot({path:shot+'screen.png',fullPage:true});
 console.log(ctx.getScreen().female.map(c=>[c.name,c.votes,c.rank]),'errors:',a.errs,v.errs,s.errs);
 await b.close();
})();
