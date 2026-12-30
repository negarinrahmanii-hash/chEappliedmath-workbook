// Rank only the count of unique accepted answers. Never reorder the gradebook.
export function rankStudents(students) {
 const rows=students.map(s=>{
  const a=new Map();
  for(const x of Array.isArray(s.answers)?s.answers:[]){
   const q=Number(x.question_id);
   if(Number.isInteger(q)&&q>=1&&q<=60)a.set(q,x);
  }
  return {student:s,count:a.size,graded:[...a.values()].filter(x=>x.review_status==="graded").length};
 });
 rows.sort((a,b)=>b.count-a.count);
 return rows.map((r,i)=>({...r,rank:i&&rows[i-1].count===r.count?rows.findIndex(x=>x.count===r.count)+1:i+1,remaining:60-r.count,percent:Math.round(r.count/60*100)}));
}
