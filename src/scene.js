import * as THREE from 'three';
import {gsap} from 'gsap';

export function createScene(container,reduced=false){
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(34,1,.1,100);
 camera.position.set(0,1,8.5);
 camera.lookAt(0,0,0);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
 renderer.setClearColor(0x000000,0);
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.5;
 container.appendChild(renderer.domElement);
 scene.add(new THREE.AmbientLight(0xffffff,2.3));
 const key=new THREE.DirectionalLight(0xfff9e8,4);key.position.set(-3,5,5);scene.add(key);
 const fill=new THREE.DirectionalLight(0x9cffe0,2);fill.position.set(4,-1,3);scene.add(fill);
 const assembly=new THREE.Group();scene.add(assembly);
 assembly.rotation.set(.2,-.42,-.18);assembly.position.set(.04,.04,0);
 const material=new THREE.MeshPhysicalMaterial({color:0x5da88e,metalness:.18,roughness:.24,clearcoat:1,clearcoatRoughness:.12});
 const ring=new THREE.Mesh(new THREE.TorusGeometry(1.18,.29,32,100),material);
 assembly.add(ring);
 const ringEdge=new THREE.Mesh(new THREE.TorusGeometry(1.18,.065,16,100),new THREE.MeshStandardMaterial({color:0xc3eedc,metalness:.3,roughness:.2}));
 ringEdge.position.z=.27;assembly.add(ringEdge);
 const inner=new THREE.Mesh(new THREE.CylinderGeometry(.83,.83,.15,64),new THREE.MeshPhysicalMaterial({color:0xe7fff1,metalness:.08,roughness:.2,transparent:true,opacity:.8}));
 inner.rotation.x=Math.PI/2;inner.position.z=.01;assembly.add(inner);
 // Raised check mark made from two solid rounded tubes.
 const checkPath=new THREE.CatmullRomCurve3([new THREE.Vector3(-.4,0,.17),new THREE.Vector3(-.1,-.27,.17),new THREE.Vector3(.45,.35,.17)]);
 const check=new THREE.Mesh(new THREE.TubeGeometry(checkPath,24,.075,12,false),new THREE.MeshStandardMaterial({color:0x368a71,roughness:.35,metalness:.1}));
 assembly.add(check);
 const orbit=new THREE.Group();scene.add(orbit);orbit.rotation.set(.55,-.3,-.25);
 const orbitCurve=new THREE.EllipseCurve(0,0,2.05,1.67,0,2*Math.PI,false,0);
 const line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(orbitCurve.getPoints(120).map(p=>new THREE.Vector3(p.x,p.y,0))),new THREE.LineBasicMaterial({color:0x9fc7b9,transparent:true,opacity:.45}));
 orbit.add(line);
 const coinGroup=new THREE.Group();scene.add(coinGroup);
 const coin=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.13,48),new THREE.MeshPhysicalMaterial({color:0xe6a08b,metalness:.2,roughness:.28,clearcoat:1}));
 coin.rotation.x=Math.PI/2;coinGroup.add(coin);
 const face=new THREE.Mesh(new THREE.TorusGeometry(.30,.022,8,50),new THREE.MeshStandardMaterial({color:0xffd2b8,metalness:.3,roughness:.3}));face.position.z=.075;coinGroup.add(face);
 const barMat=new THREE.MeshStandardMaterial({color:0xffddc6,metalness:.2,roughness:.35});
 for(const x of [-.07,.07]){const bar=new THREE.Mesh(new THREE.BoxGeometry(.055,.29,.035),barMat);bar.position.set(x,0,.085);coinGroup.add(bar)}
 coinGroup.position.set(1.42,1.15,.4);coinGroup.rotation.set(.2,-.35,-.3);
 const small=new THREE.Mesh(new THREE.IcosahedronGeometry(.15,1),new THREE.MeshStandardMaterial({color:0xb8cbb7,metalness:.15,roughness:.4}));
 small.position.set(-1.72,-.85,.3);scene.add(small);
 const bead=new THREE.Mesh(new THREE.SphereGeometry(.085,20,20),new THREE.MeshStandardMaterial({color:0xe5ab91,roughness:.3}));bead.position.set(-1.6,1.1,.6);scene.add(bead);
 // A soft painted shadow keeps the object grounded without expensive shadow maps.
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;
 const ctx=shadowCanvas.getContext('2d');const grad=ctx.createRadialGradient(64,64,1,64,64,64);grad.addColorStop(0,'rgba(63,119,94,.25)');grad.addColorStop(1,'rgba(63,119,94,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
 const shadowTexture=new THREE.CanvasTexture(shadowCanvas);
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(4.2,1.2),new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false}));shadow.position.set(0,-1.65,-.8);scene.add(shadow);
 let paused=reduced,visible=true;
 const motions=gsap.context(()=>{
 if(!reduced){
 gsap.from(assembly.scale,{x:.7,y:.7,z:.7,duration:1.4,ease:'power3.out'});
 gsap.to(assembly.position,{y:.18,duration:3,yoyo:true,repeat:-1,ease:'sine.inOut'});
 gsap.to(assembly.rotation,{z:.08,duration:5,yoyo:true,repeat:-1,ease:'sine.inOut'});
 gsap.to(coinGroup.position,{y:.93,duration:2.7,yoyo:true,repeat:-1,ease:'sine.inOut'});
 gsap.to(coinGroup.rotation,{y:.4,z:.1,duration:4,yoyo:true,repeat:-1,ease:'sine.inOut'});
 gsap.to(small.rotation,{y:Math.PI*2,x:Math.PI*2,duration:20,repeat:-1,ease:'none'});
 }
 });
 const render=()=>renderer.render(scene,camera);
 const resize=()=>{const {width,height}=container.getBoundingClientRect();renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix();render()};
 const ro=new ResizeObserver(resize);ro.observe(container);
 const loop=()=>{if(!paused&&visible)render()};
 renderer.setAnimationLoop(loop);
 const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;motions.getTweens().forEach(t=>visible&&!paused?t.resume():t.pause());if(visible)render()});io.observe(container);
 const pointer=e=>{if(paused||reduced)return;const rect=container.getBoundingClientRect();gsap.to(assembly.rotation,{x:.2+(e.clientY-rect.top-rect.height/2)/rect.height*.25,y:-.42+(e.clientX-rect.left-rect.width/2)/rect.width*.45,duration:1,overwrite:'auto'})};
 container.addEventListener('pointermove',pointer);
 const onVisibility=()=>{if(document.hidden) renderer.setAnimationLoop(null);else{renderer.setAnimationLoop(loop);render()}};
 document.addEventListener('visibilitychange',onVisibility);
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const onReduced=()=>{paused=media.matches;motions.getTweens().forEach(t=>paused?t.pause():t.resume());render()};
 media.addEventListener('change',onReduced);
 resize();
 return {toggle(){paused=!paused;motions.getTweens().forEach(t=>paused?t.pause():t.resume());render();return paused},
 dispose(){motions.revert();gsap.killTweensOf(assembly.rotation);ro.disconnect();io.disconnect();container.removeEventListener('pointermove',pointer);document.removeEventListener('visibilitychange',onVisibility);media.removeEventListener('change',onReduced);renderer.setAnimationLoop(null);scene.traverse(obj=>{obj.geometry?.dispose();if(obj.material){obj.material.map?.dispose();obj.material.dispose()}});renderer.dispose();renderer.domElement.remove()}};
}

