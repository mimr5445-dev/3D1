const {chromium}=require('/tmp/browser/node_modules/playwright');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader']});try{
 const p=await b.newPage({viewport:{width:1440,height:900}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))});
 await p.goto(process.env.PREVIEW||'http://localhost:5173',{waitUntil:'networkidle'});p.setDefaultTimeout(20000);
 for(const arg of process.argv.slice(2)){
  const [size,actions='']=arg.split(':');const [width,height]=size.split('x').map(Number);await p.setViewportSize({width,height});await p.waitForTimeout(400);
  for(const a of actions.split(',')){
   if(a==='civil')await p.locator('.role-filters button').nth(2).click();
   if(a==='mil')await p.locator('.role-filters button').nth(1).click();
   if(a==='all')await p.locator('.role-filters button').first().click();
   if(a.startsWith('c') && !['civil','chars'].includes(a))await p.locator(`[data-character="${a.slice(1)}"]`).click();
   if(a==='moves')await p.locator('.library-tabs button').nth(1).click();
   if(a==='chars')await p.locator('.library-tabs button').first().click();
   if(a==='play')await p.locator('.play').click();
   if(a==='exp')await p.locator('.export').click();
   if(a==='orbit'){await p.mouse.move(width*.45,height*.44);await p.mouse.down();await p.mouse.move(width*.45-75,height*.44+22,{steps:4});await p.mouse.up()}
   if(a==='reset')await p.keyboard.press('r');
  }
  await p.mouse.move(width*.25,height-1);await p.waitForTimeout(700);console.log(arg,await p.locator('.file-name').innerText(),await p.locator('.person-card').count());
  await p.screenshot({path:`cast-${arg.replaceAll(':','-')}.png`});
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
