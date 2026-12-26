const fs=require('node:fs');const {chromium}=require('/tmp/browser/node_modules/playwright');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader']});try{
 const p=await b.newPage({viewport:{width:900,height:900}});p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))});
 await p.goto('http://localhost:5173',{waitUntil:'networkidle'});
 const images=await p.evaluate(async()=>{
  const {people}=await import('/src/model/cast.ts');const {createCharacter}=await import('/src/model/people.ts');
  const {ModelRenderer,pointCamera}=await import('/src/studio/render.ts');const T=await import('/node_modules/three/build/three.module.js');
  const out={};
  for(const c of people){
   const rig=createCharacter(c.id),canvas=document.createElement('canvas'),plot=new ModelRenderer(canvas,rig);plot.resize(300,320);
   const camera=new T.OrthographicCamera(-427,427,455,-455,1,4000);pointCamera(camera,-.13,.025,394);
   plot.render(camera,'model');out[c.id]=canvas.toDataURL('image/png');plot.dispose();
  }return out;
 });
 fs.mkdirSync('src/assets/cast',{recursive:true});for(const [id,url] of Object.entries(images))fs.writeFileSync(`src/assets/cast/${id}.png`,Buffer.from(url.split(',')[1],'base64'));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
