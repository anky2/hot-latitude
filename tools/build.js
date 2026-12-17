const fs=require('fs'),tc=require('topojson-client'),ts=require('topojson-simplify'),tsv=require('topojson-server');
const OUT=require('path').join(__dirname,'..','countries.json');
const wc=require('world-countries');
const w50=require('world-atlas/countries-50m.json'),w10=require('world-atlas/countries-10m.json');
const play=wc.filter(c=>c.unMember||['XKX','UNK','PSE','TWN','VAT'].includes(c.cca3));
const feats=tc.feature(w50,w50.objects.countries).features;
const polys=f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
const by={};const rest=[];
const ids=new Map(play.map(c=>[c.ccn3,c.cca3]));
const codeOf=f=>ids.get(f.id)||({Kosovo:play.find(c=>c.cca2==='XK')?.cca3,Somaliland:'SOM','N. Cyprus':'CYP','Siachen Glacier':'IND'})[f.properties.name];
const home={FRA:p=>p[0][0][0]>-10&&p[0][0][0]<12&&p[0][0][1]>40,NLD:p=>p[0][0][1]>45,NOR:p=>p[0][0][1]>50};
for(const f of feats){const c=codeOf(f);for(const p of polys(f)){if(c&&(!home[c]||home[c](p)))(by[c]??=[]).push(p);else rest.push(p)}}
const miss=play.filter(c=>!by[c.cca3]);
for(const c of miss){const f=tc.feature(w10,w10.objects.countries).features.find(f=>f.id===c.ccn3);if(f)by[c.cca3]=polys(f);else console.log('NO GEOM',c.name.common)}
console.log('play',play.length,'missing in 50m',miss.map(c=>c.name.common),'unmatched',feats.filter(f=>!codeOf(f)).map(f=>f.properties.name).join(', '));
const R=6371.0088,rad=Math.PI/180;
const vec=([x,y])=>{const c=Math.cos(y*rad);return[c*Math.cos(x*rad),c*Math.sin(x*rad),Math.sin(y*rad)]};
const list=play.sort((a,b)=>a.name.common.localeCompare(b.name.common,'en'));
const V=list.map(c=>{const o=[];for(const p of by[c.cca3])for(const r of p)for(const q of r)o.push(...vec(q));return Float64Array.from(o)});
console.log('pts',V.reduce((s,v)=>s+v.length/3,0));
const dist=(A,B)=>{let m=-2;for(let i=0;i<A.length;i+=3){const x=A[i],y=A[i+1],z=A[i+2];for(let j=0;j<B.length;j+=3){const d=x*B[j]+y*B[j+1]+z*B[j+2];if(d>m)m=d}}return m>1-1e-12?0:Math.max(1,Math.round(Math.acos(m)*R))};
const D=list.map((_,i)=>list.slice(0,i).map((_,j)=>dist(V[i],V[j])));
// simplify jointly
const fc={type:'FeatureCollection',features:[...list.map(c=>({type:'Feature',id:c.cca3,properties:{},geometry:{type:'MultiPolygon',coordinates:by[c.cca3]}})),{type:'Feature',id:'REST',properties:{},geometry:{type:'MultiPolygon',coordinates:rest}}]};
let t=tsv.topology({c:fc});t=ts.presimplify(t,ts.sphericalTriangleArea);
const s=ts.simplify(t,+process.argv[2]||2e-6);
const out=tc.feature(s,s.objects.c).features;
const area=r=>{let a=0;for(let i=0;i<r.length-1;i++){const[p,q]=[r[i],r[i+1]];let dl=q[0]-p[0];if(dl>180)dl-=360;if(dl<-180)dl+=360;a+=dl*rad*(2+Math.sin(p[1]*rad)+Math.sin(q[1]*rad))}return Math.abs(a/2)*R*R};
let n=0;
const enc=(polys,keepBig)=>{const ps=polys.map(p=>({p,a:area(p[0])})).sort((a,b)=>b.a-a.a);
 return ps.filter((x,i)=>i===0&&keepBig||x.a>60).map(x=>x.p.map(r=>{const o=[];let lx,ly;for(const q of r){const X=Math.round(q[0]*100),Y=Math.round(q[1]*100);if(X===lx&&Y===ly)continue;o.push(X,Y);lx=X;ly=Y}n+=o.length/2;return o}).filter((r,i)=>r.length>=8||i===0&&keepBig))};
const strip=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const extra={USA:['america','us','usa'],GBR:['uk','britain','england','great britain'],ARE:['uae','emirates'],COD:['drc','dr congo','congo kinshasa','democratic republic of congo'],COG:['congo','congo brazzaville','congo republic'],CZE:['czech republic'],MMR:['burma'],SWZ:['swaziland'],MKD:['macedonia'],CIV:['ivory coast',"cote d'ivoire"],TLS:['east timor'],CPV:['cabo verde'],TUR:['turkiye'],KOR:['korea'],IND:['bharat','hindustan'],NLD:['holland'],BIH:['bosnia'],PNG:['png'],CAF:['car'],SAU:['ksa'],NZL:['nz'],VAT:['holy see','vatican'],BOL:['plurinational state of bolivia'],LKA:['ceylon'],IRN:['persia'],KHM:['kampuchea'],BLR:['byelorussia'],WSM:['western samoa'],FSM:['fsm'],ZAF:['rsa']};
const nm={COD:'DR Congo',COG:'Republic of the Congo',CPV:'Cape Verde',TUR:'Turkey',MMR:'Myanmar'};
const rows=list.map((c,i)=>{const f=out[i],g=enc(f.geometry.coordinates,true);
 const main=by[c.cca3].map(p=>({p,a:area(p[0])})).sort((a,b)=>b.a-a.a)[0];let m=[0,0,0];for(const q of main.p[0]){const v=vec(q);m=m.map((z,k)=>z+v[k])}
 const l=Math.hypot(...m);m=m.map(z=>z/l);const tot=by[c.cca3].reduce((s,p)=>s+area(p[0]),0);
 return{code:c.cca2,name:nm[c.cca3]||c.name.common,also:[...new Set([...(extra[c.cca3]||[]),strip(c.name.official).toLowerCase()])],region:c.region==='Americas'?(c.subregion==='South America'?'South America':'North America'):c.region,capital:c.capital?.[0]||'',at:[+(Math.atan2(m[1],m[0])/rad).toFixed(1),+(Math.asin(m[2])/rad).toFixed(1)],area:Math.round(tot),km:D[i],shape:g}});
rows.push({code:'',name:'Other land',shape:enc(out.at(-1).geometry.coordinates,false)});
fs.writeFileSync(OUT,'[\n'+rows.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n');
console.log('points',n,'KB',fs.statSync(OUT).size>>10);
const ix=n=>list.findIndex(c=>c.name.common===n),q=(a,b)=>{let i=ix(a),j=ix(b);if(i<j)[i,j]=[j,i];return D[i][j]};
for(const[a,b]of[['India','Pakistan'],['India','Sri Lanka'],['France','Brazil'],['Singapore','Malaysia'],['Mexico','India'],['Italy','Vatican City'],['Spain','Morocco'],['Australia','Indonesia'],['New Zealand','Spain'],['Russia','United States'],['Cyprus','Turkey'],['Somalia','Ethiopia'],['India','China'],['India','Afghanistan'],['Denmark','Canada'],['Egypt','Jordan']])console.log(a,b,q(a,b));
console.log('max',Math.max(...D.flat()),'tiny<2500',rows.filter(r=>r.area<2500&&r.code).map(r=>r.name).join(', '));
console.log([...new Set(rows.map(r=>r.region))],rows.filter(r=>r.code&&!r.shape.length).map(r=>r.name),rows.map(r=>r.name).join('|'));
