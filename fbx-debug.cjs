const {chromium}=require('/tmp/browser/node_modules/playwright');const fs=require('node:fs');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader']});try{
 const p=await b.newPage({viewport:{width:800,height:800},reducedMotion:'reduce'});p.on('pageerror',console.log);p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,400))});await p.goto('http://localhost:5173',{waitUntil:'networkidle'});
 for(const variant of ['raw','bound']){
 const result=await p.evaluate(async(variant)=>{
  const {createCharacter}=await import('/src/model/people.ts');const {bake}=await import('/src/model/moves.ts');const {exportCharacterFbx,validateFbxBinary}=await import('/node_modules/@fourthtemple/fbx-exporter/src/index.js');
  const T=await import('/node_modules/three/build/three.module.js');const {FBXLoader}=await import('/node_modules/three/examples/jsm/loaders/FBXLoader.js');
  const rig=createCharacter('amara'),animations=bake(rig),scene=new T.Scene();scene.add(rig.root);
  for(const {mesh} of rig.parts){mesh.geometry.deleteAttribute('topology');if(mesh.isSkinnedMesh)scene.add(mesh)}
  if(variant==='bound') {for(const {mesh} of rig.parts)mesh.geometry.scale(1.78/789,1.78/789,1.78/789);rig.skeleton.bones.forEach(b=>b.position.multiplyScalar(1.78/789));animations.forEach(c=>c.tracks.forEach(t=>{if(t.name.endsWith('.position'))for(let i=0;i<t.values.length;i++)t.values[i]*=1.78/789}));for(const {mesh} of rig.parts)if(mesh.isSkinnedMesh)mesh.bindMatrix.makeScale(1.78/789,1.78/789,1.78/789)}
  const materials=new Set();scene.traverse(o=>{if(o.material)materials.add(o.material)});materials.forEach(m=>Object.assign(m,{emissive:m.color.clone(),emissiveIntensity:1,emissiveMap:m.map}));
  scene.updateMatrixWorld(true);rig.skeleton.calculateInverses();
  const bytes=exportCharacterFbx({object3D:scene,animations,frameRate:30},{target:'threejs',unitScale:1,upAxis:'Y',forwardAxis:'Z',coordAxis:'X',bakeAnimations:true,embedTextures:true,textureTransformMode:'direct'});
  window.fbxBytes=Array.from(bytes);
  const model=new FBXLoader().parse(bytes.buffer,'/');const show=new T.Scene();show.background=new T.Color('#e2e2e2');show.add(model);show.add(new T.AmbientLight(0xffffff,1));
  model.updateMatrixWorld(true);const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  const camera=new T.OrthographicCamera(-size.x*.65,size.x*.65,size.y*.62,-size.y*.62,.01,10000);camera.position.set(0,center.y,Math.max(size.z*3,size.y*3));camera.lookAt(center);
  const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(800,800);document.body.replaceChildren(r.domElement);r.render(show,camera);
  return {check:validateFbxBinary(bytes),size:size.toArray(),center:center.toArray(),scale:model.scale.toArray(),names:model.children.map(o=>[o.name,o.type,o.position.toArray()]).slice(0,8)};
 },variant);console.log(variant,JSON.stringify(result,null,2));await p.screenshot({path:`fbx-debug-${variant}.png`});fs.writeFileSync(`debug-${variant}.fbx`,Buffer.from(await p.evaluate(()=>window.fbxBytes)));
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
