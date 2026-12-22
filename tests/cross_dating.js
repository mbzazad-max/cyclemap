/* Study behind the weekly SMA cross check (22 Dec 2026), not run by the build. usage: node tests/cross_dating.js */
// Which dating method would have been closer in past cycles? standing k weeks after each past low, use each EARLIER cycle:
//  calendar: cross at the same week-after-low as the earlier cycle; path: earlier cycle's weekly closes (same %) replayed from today's close, then real SMAs.
'use strict';
const fs=require('fs'),path=require('path'),PUB=path.resolve(__dirname,'..','public');
const html=fs.readFileSync(path.join(PUB,'index.html'),'utf8');
const g=n=>html.match(new RegExp('(?:const|let) '+n+'="([^"]*)"'))[1].split(',').map(Number);
const snap=JSON.parse(fs.readFileSync(path.join(PUB,'snapshot.json'))).docs;
const wk=(k)=>snap['snap/'+k].WK_BN.split(',').map(Number);
const S={BTC:{w0:'2011-09-12',c:[...g('WK_PRE'),...g('WK_BS'),...wk('cycle')],lows:['2015-01-14','2018-12-15','2022-11-21']},
 ETH:{w0:'2015-08-03',c:[...g('ETH_PRE'),...wk('cycle_eth')],lows:['2018-12-15','2022-06-18']},
 BNB:{w0:'2017-11-06',c:wk('cycle_bnb'),lows:['2018-12-07','2022-06-18']},
 XRP:{w0:'2013-07-29',c:wk('cycle_xrp'),lows:['2020-03-13','2022-06-18']}};
const m=(c,n,i)=>{const a=Math.max(0,i-n+1);let s=0;for(let j=a;j<=i;j++)s+=c[j];return s/(i-a+1)};
const gc=(c,b,from)=>{for(let i=b+from+1;i<c.length&&i<b+130;i++)if(m(c,20,i-1)<=m(c,50,i-1)&&m(c,20,i)>m(c,50,i))return i-b;return null};
const E={};
for(const k0 of [3,8,13])for(const [s,{w0,c,lows}] of Object.entries(S)){const W=d=>Math.floor((Date.parse(d)-Date.parse(w0))/6048e5);
 for(let a=1;a<lows.length;a++)for(let r=0;r<a;r++){const b=W(lows[a]),q=W(lows[r]),act=gc(c,b,k0),cal=gc(c,q,k0);
  const x=c.slice(0,b+k0+1);const p=x[x.length-1];for(let j=1;j<110;j++)x.push(p*c[q+k0+j]/c[q+k0]);const path=gc(x,b,k0);
  // flat = price stays where it is
  const f=c.slice(0,b+k0+1);for(let j=1;j<110;j++)f.push(p);const flat=gc(f,b,k0);
  (E[k0]??=[]).push([act,cal,path]);
  console.log(`wk${k0} ${s} low ${lows[a]} using ${lows[r].slice(0,4)}: actual ${act} calendar ${cal} path ${path} flat ${flat}`)}}
for(const k in E){const med=v=>{v.sort((a,b)=>a-b);const n=v.length;return n%2?v[n>>1]:(v[n/2-1]+v[n/2])/2};
 const ok=E[k].filter(r=>r.every(v=>v!=null));console.log('wk',k,'n',ok.length,'of',E[k].length,'median abs err calendar',med(ok.map(r=>Math.abs(r[1]-r[0]))),'path',med(ok.map(r=>Math.abs(r[2]-r[0]))),'path closer',ok.filter(r=>Math.abs(r[2]-r[0])<Math.abs(r[1]-r[0])).length,'cal closer',ok.filter(r=>Math.abs(r[2]-r[0])>Math.abs(r[1]-r[0])).length)}
