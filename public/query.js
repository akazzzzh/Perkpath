const keywords = ['grocery','groceries','cashback','lounge','discount','restaurant','offers','book','movie','fuel','petrol','travel','shopping','மளிகை','தள்ளுபடி','புத்தகம்','உணவு','சினிமா','பெட்ரோல்','லவுஞ்ச்','zaitoon','a2b','adyar','ananda','bhavan','irukka','kidaikkuma','maligai','puthagam','sapadu','saapadu','padam'];
const aliases = {'ஜைட்டூன்':'zaitoon','ஜைதூன்':'zaitoon','ஜைடூன்':'zaitoon','ஜைட்டுன்':'zaitoon','ஜாய்டூன்':'zaitoon','ஏ2பி':'a2b','அடையார்':'adyar','ஆனந்த':'ananda','பவன்':'bhavan',irka:'irukka',iruka:'irukka',kedikuma:'kidaikkuma',disocunts:'discount',disocunt:'discount',discunts:'discount',grosry:'grocery',grocry:'grocery',cshbck:'cashback',lounj:'lounge',buk:'book',buks:'book',movi:'movie',puthakam:'puthagam',puthagam:'book',pusthagam:'book',maligai:'grocery',malikai:'grocery',saapadu:'food',sapadu:'food',padam:'movie'};
const tokens = s => s.match(/[\p{L}\p{M}]+/gu)||[];
const skeleton = s => s.replace(/[aeiou]/g,'').replace(/(.)\1+/g,'$1');
const phonetic = s => s.replace(/ph/g,'f').replace(/ck|qu/g,'k').replace(/sh/g,'s').replace(/th/g,'t').replace(/zh/g,'l');
export function distance(a,b) {
 let row=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]!==b[j-1]));row=next;}return row[b.length];
}
export function normalizeQuestion(q, vocabulary=[]) {
 const words=[...new Set([...keywords,...tokens(vocabulary.join(' ').normalize('NFC').toLowerCase())])];
 const canonical=w=>aliases[w]||w;
 const fix=w=>{
  if (["other","others","more","next","can","any","the","for","with","what","how","are","you","have","get","not","only","under","near","and","this","that","card","cards"].includes(w)) return w;
  if(aliases[w])return aliases[w];
  if(words.includes(w))return w;
  const reduced=w.replace(/(.)\1{2,}/gu,'$1');
  if(aliases[reduced])return aliases[reduced];
  if(words.includes(reduced))return reduced;
  if(w.length<3)return w;
  const tamil=/[\u0b80-\u0bff]/.test(w);
  const ranked=words.filter(x=>x.length>=3 && /[\u0b80-\u0bff]/.test(x)===tamil).map(x=>{
   let score=distance(reduced,x);
   if(!tamil && skeleton(reduced).length>=3 && skeleton(reduced)===skeleton(x))score=Math.min(score,.5);
   if(!tamil && phonetic(reduced)===phonetic(x))score=Math.min(score,.25);
   return [x,score];
  }).sort((a,b)=>a[1]-b[1]);
  const limit=tamil?1:reduced.length>=6?2:1;
  return ranked[0] && ranked[0][1]<=limit && (!ranked[1] || ranked[0][1]<ranked[1][1] || canonical(ranked[0][0])===canonical(ranked[1][0])) ? canonical(ranked[0][0]) : reduced;
 };
 return q.normalize('NFC').toLowerCase().replace(/ஏ\s*2\s*பி/g,'a2b').replace(/(?:ஜைட்டூன்|ஜைதூன்|ஜைடூன்|ஜைட்டுன்|ஜாய்டூன்)(?:இல்|ல|லில்|க்கு)?/g,'zaitoon').replace(/\ba\s*2\s*b\b/g,'a2b').replace(/cash back|money back|cash rewards/g,'cashback').replace(/weekly shop|food shopping|super market|provisions/g,'groceries').replace(/airport waiting room/g,'lounge').replace(/[\p{L}\p{M}]+/gu,fix).replace(/[^\p{L}\p{M}\p{N}\s₹.]/gu,' ').replace(/\s+/g,' ').trim();
}
