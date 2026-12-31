const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const script=fs.readFileSync(__dirname+'/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];const sandbox={module:{exports:{}}};vm.runInNewContext(script,sandbox);const R=sandbox.module.exports;
const plain=x=>JSON.parse(JSON.stringify(x));
assert.deepEqual(plain(R.parse('A\n B \nA\n\nC')),['A','B','C']);
for(let n=2;n<=100;n++){
 const names=Array.from({length:n},(_,i)=>String(i));
 for(const mode of ['ascending','descending','tie','mixed']){
  let s=R.start(names),last=0,steps=0;
  while(!s.done){const a=Number(s.pair.left[0][0]),b=Number(s.pair.right[0][0]);let c=mode==='tie'?'tie':mode==='ascending'?(a<b?'left':'right'):mode==='descending'?(a>b?'left':'right'):a%3===b%3?'tie':a%3<b%3?'left':'right';s=R.choose(s,c);assert(R.progress(s)>=last);last=R.progress(s);assert(++steps<10000);s=JSON.parse(JSON.stringify(s));}
  const rows=plain(R.rows(s));assert.equal(rows.length,n);assert.equal(new Set(rows.map(r=>r.name)).size,n);assert.equal(R.progress(s),100);
  if(mode==='ascending')assert.deepEqual(rows.map(r=>r.name),names);
  if(mode==='descending')assert.deepEqual(rows.map(r=>r.name),[...names].reverse());
  if(mode==='tie')assert(rows.every(r=>r.rank===1));
  if(mode==='mixed')for(let i=1;i<rows.length;i++){assert(Number(rows[i-1].name)%3<=Number(rows[i].name)%3);if(Number(rows[i-1].name)%3===Number(rows[i].name)%3)assert.equal(rows[i-1].rank,rows[i].rank);}
 }
}
console.log('Passed sorting, tied ranks, monotonic progress, serialization and duplicate tests.');
