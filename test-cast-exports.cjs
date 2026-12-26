const {chromium}=require('/tmp/browser/node_modules/playwright');const fs=require('node:fs');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader']});try{
 const p=await b.newPage({viewport:{width:1200,height:760},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))});
 await p.goto('http://localhost:5173',{waitUntil:'networkidle'});p.setDefaultTimeout(65000);
 for(const [id,kind] of [['sadeeq','glb'],['amara','fbx']]){
  await p.locator(`[data-character="${id}"]`).click();await p.locator('.play').click().catch(()=>{});await p.locator('.export').click();
  const [dl]=await Promise.all([p.waitForEvent('download'),p.locator('.export-menu button').filter({hasText:kind.toUpperCase()}).click()]);
  await dl.saveAs(`${id}.${kind}`);console.log('downloaded',id,kind,fs.statSync(`${id}.${kind}`).size);
 }
 const data=await p.evaluate(async()=>{
  const {validateFbxBinary}=await import('/node_modules/@fourthtemple/fbx-exporter/src/index.js');
  const T=await import('/node_modules/three/build/three.module.js');const {FBXLoader}=await import('/node_modules/three/examples/jsm/loaders/FBXLoader.js');const {GLTFLoader}=await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
  const fbx=await (await fetch('/amara.fbx')).arrayBuffer();const check=validateFbxBinary(new Uint8Array(fbx));
  const model=new FBXLoader().parse(fbx,'/');const glb=await new GLTFLoader().loadAsync('/sadeeq.glb');
  const scene=new T.Scene();scene.background=new T.Color('#e2e2e2');scene.add(model);scene.add(new T.AmbientLight(0xffffff,2));
  const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  const cam=new T.OrthographicCamera(-1.2,1.2,1.2,-1.2,.01,20);cam.position.set(0,center.y,4);cam.lookAt(center);
  const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(800,800);document.body.replaceChildren(r.domElement);
  const mixer=new T.AnimationMixer(model);const clips=model.animations;
  window.shot=(name,t,angle)=>{mixer.stopAllAction();const clip=clips.find(c=>c.name===name)||clips[0];if(clip){mixer.clipAction(clip).play();mixer.setTime(clip.duration*t)}cam.position.set(Math.sin(angle)*4,center.y,Math.cos(angle)*4);cam.lookAt(center);r.render(scene,cam)};
  window.shot('base',0,0);window.fbxJoint=n=>model.getObjectByName(n).getWorldPosition(new T.Vector3()).toArray();
  return {check,scale:model.scale.toArray(),materials:(()=>{const types=[];model.traverse(o=>{if(o.material)types.push([o.material.type,!!o.material.map,!!o.material.emissiveMap])});return types.slice(0,4)})(),fbxAnimations:clips.map(c=>c.name),glbAnimations:glb.animations.map(c=>c.name),fbxSize:size.toArray(),glbSize:new T.Box3().setFromObject(glb.scene).getSize(new T.Vector3()).toArray()};
 });console.log(JSON.stringify(data,null,2));await p.screenshot({path:'fbx-amara-rest.png'});
 await p.evaluate(()=>window.shot('walk',.4,0));await p.screenshot({path:'fbx-amara-walk.png'});
 console.log('joints',await p.evaluate(async()=>{const {createCharacter}=await import('/src/model/people.ts');const {pose}=await import('/src/model/moves.ts');const T=await import('/node_modules/three/build/three.module.js');const rig=createCharacter('amara');pose(rig,'walk',.4);return ['Arm_R','Forearm_R','Hand_R'].map(n=>[n,rig.joints[n].bone.getWorldPosition(new T.Vector3()).toArray(),window.fbxJoint(n)])}));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
