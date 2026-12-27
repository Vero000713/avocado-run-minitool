// The map is rendered once into a scrollable canvas. Buttons remain HTML.
let atlasCanvas;
function makeAtlasArt(){
  if(atlasCanvas)return atlasCanvas;
  const art=document.createElement('canvas');
  art.width=600;art.height=1800;
  art.className='atlas-art';art.setAttribute('aria-hidden','true');
  const ink=art.getContext('2d');
  try{
    const view=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
    view.setSize(600,1800,false);
    const set=new T.Scene();
    const camera=new T.OrthographicCamera(-5,5,15,-15,.1,80);
    camera.position.z=40;
    const sky=new T.HemisphereLight(0xfff4d7,0x93abad,2);
    const sun=new T.DirectionalLight(0xffe2aa,2.1);
    sun.position.set(-5,8,10);
    set.add(sky,sun);
    const mat=color=>new T.MeshStandardMaterial({color,roughness:.8});
    const object=(geo,material,x,y,z)=>{
      const mesh=new T.Mesh(geo,material);mesh.position.set(x,y,z);set.add(mesh);return mesh;
    };
    const wood=mat(0xaf673a), trim=mat(0x754528), cream=mat(0xf4d48d);
    const rose=mat(0xe27d8d), sponge=mat(0xd38950), mint=mat(0x42aa96);
    const leaves=mat(0x5e913e), berry=mat(0xe8443e), gold=mat(0xffc24f);
    const patchMats=[wood,mint,rose,leaves];
    const sphere=new T.SphereGeometry(1,15,10),cube=new T.BoxGeometry(1,1,1);
    let seed=3441;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    const add=(g,m,x,y,z,sx,sy,sz)=>{
      const o=object(g,m,x,y,z);o.scale.set(sx,sy,sz);return o;
    };
    set.background=new T.Color(0x70bdb2);
    for(let i=0;i<200;i++){
      const x=random()*10-5,y=random()*30-15,r=.02+random()*.09;
      add(sphere,i%3?mint:cream,x,y,-.6,r*(i%3?4:1),r,r);
    }
    const centers=coords.map(([x,y])=>new T.Vector3(x/10-5,15-y*.3,0));
    const track=new T.CatmullRomCurve3(centers);
    const bridgeBed=new T.TubeGeometry(track,160,.49,8,false);
    bridgeBed.scale(1,1,.19);
    object(bridgeBed,trim,0,-.12,.29);
    const sleeper=new T.BoxGeometry(1,1,1);
    for(let i=0;i<=155;i++){
      const p=track.getPoint(i/155), t=track.getTangent(i/155);
      const plank=add(sleeper,i%4===0?cream:sponge,p.x,p.y-.12,.45,1.06,.18,.28);
      plank.rotation.z=Math.atan2(t.y,t.x)-Math.PI/2;
      if(i%4===0){
        for(const side of [-1,1]) add(cube,trim,p.x+t.y*.51*side,p.y-t.x*.51*side-.09,.55,.085,.085,.35);
      }
    }
    const islandShadow=mat(0x47958a);
    const cap=new T.CylinderGeometry(1,1,1,48);
    centers.forEach((p,i)=>{
      const theme=i<2?0:i<4?1:i<6?2:i%4;
      const material=patchMats[theme];
      const disk=(m,y,z,rx,ry,depth)=>{
        const base=add(cap,m,p.x,p.y+y,z,rx,depth,ry);
        base.rotation.x=Math.PI/2;
      };
      disk(islandShadow,-.38,.03,1.54,1.14,.03);
      disk(trim,-.26,.49,1.43,1.05,.27);
      disk(theme===2?sponge:material,-.12,.68,1.42,1.04,.28);
      disk(theme===0?cream:material,0,.95,1.38,1.0,.24);
      for(let j=0;j<7;j++){
        const side=j%2?1:-1, x=p.x+side*(1.06+random()*.6), y=p.y+(random()-.5)*1.65;
        const base=theme===2?berry:theme===1?cream:leaves;
        const o=add(sphere,base,x,y,.92,.14+random()*.22,.17+random()*.2,.2);
        o.rotation.z=random()*2;
        if(theme===2&&j%2===0)add(sphere,leaves,x,y+.16,1.1,.1,.13,.09);
      }
      if(i%2===1){
        const x=p.x+(p.x>0?-2.24:2.22),y=p.y-.42;
        if(theme===1){
          add(sphere,gold,x,y,.14,.45,.29,.23);
          add(sphere,gold,x+.28,y+.22,.2,.21,.21,.22);
          add(sphere,sponge,x+.47,y+.17,.25,.12,.065,.08);
        } else {
          add(cube,trim,x,y,.06,.7,.78,.25).rotation.z=.14;
          add(cube,theme===2?rose:cream,x,y+.07,.28,.61,.69,.33).rotation.z=.14;
          for(let k=0;k<3;k++)add(sphere,theme===2?berry:sponge,x+.21*(k-1),y+.16,.52,.075,.09,.08);
        }
      }
    });
    view.render(set,camera);
    ink.drawImage(view.domElement,0,0);
    const geometries=new Set(),materials=new Set();
    set.traverse(node=>{if(node.isMesh){geometries.add(node.geometry);materials.add(node.material)}});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    view.dispose();view.forceContextLoss();
    atlasCanvas=art;
  }catch(error){
    return null;
  }
  return atlasCanvas;
}
