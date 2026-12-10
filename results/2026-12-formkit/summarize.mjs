import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const keys = ['open','measurements','edit','required','cleared','add','remove','submit'];
const arms = ['vue','mn','react'];
const sort = a => [...a].sort((x,y)=>x-y);
const quantile = (sorted,p) => {
  if(!sorted.length)return null;
  const i=(sorted.length-1)*p;
  return sorted[Math.floor(i)]*(1-(i%1))+sorted[Math.ceil(i)]*(i%1);
};
const describe = a => {
 const s=sort(a);
 return {n:s.length,median:quantile(s,0.5),p75:quantile(s,0.75),min:s.at(0)??null,max:s.at(-1)??null};
};
// Distribution-free order-statistic interval for the population median of
// matched block differences (at least 95% under independent continuous blocks).
// Repeated blocks on one machine are not independent devices.
function medianInterval(values){
  const s=sort(values),n=s.length;
  let prob=2**-n,cumulative=0,rank=0;
  for(let k=0;k<Math.floor(n/2);k++){
    cumulative+=prob;
    if(cumulative*2>.05)break;
    rank=k+1; prob*= (n-k)/(k+1);
  }
  return rank ? [s[rank-1],s[n-rank]] : null;
}
function summarize(file){
 const rows=readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line));
 const inputs=rows[0];
 assert.equal(inputs?.type,'inputs');
 const all=rows.slice(1);
 const plan=inputs.sessions*inputs.sizes.length*3;
 const statuses={planned:plan,recorded:all.length,passed:all.filter(r=>r.ok).length,failures:all.filter(r=>!r.ok).map(({arm,size,session,orderIndex,step,error})=>({arm,size,session,orderIndex,step,error}))};
 assert.ok(all.length<=plan);
 const bySize={};
 for(const size of inputs.sizes){
  const records=all.filter(x=>x.size===size);
  const line=key=>Object.fromEntries(arms.map(arm=>[arm,describe(records.filter(r=>r.ok&&r.arm===arm).map(r=>r.marks[key]?.elapsed).filter(Number.isFinite))]));
  const paired=key=>Object.fromEntries([['mn','vue'],['react','vue'],['react','mn']].map(([a,b])=>{
   const diffs=records.filter(r=>r.ok&&r.arm===a).flatMap(x=>{
    const y=records.find(r=>r.ok&&r.arm===b&&r.session===x.session&&r.orderIndex===x.orderIndex);
    return y?[x.marks[key]?.elapsed-y.marks[key]?.elapsed]:[];
   }).filter(Number.isFinite);
   return [a+'-'+b,{...describe(diffs),medianOrderStatistic95:medianInterval(diffs),favorsFirst:diffs.filter(d=>d<0).length,beyond16ms:diffs.filter(d=>Math.abs(d)>16).length}];
  }));
  bySize[size]={metrics:Object.fromEntries(keys.map(k=>[k,line(k)])),paired:Object.fromEntries(keys.map(k=>[k,paired(k)]))};
 }
 return {inputs,statuses,bySize};
}
for(const f of process.argv.slice(2))console.log(JSON.stringify(summarize(f),null,2));
