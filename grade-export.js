export function gradebookRows(students){
 const rows=[["شماره دانشجویی","نام","نام خانوادگی","نمره حضور TA","نمره کوییز","نمره امتیازی","نمره تمرین","نمره نهایی",...Array.from({length:60},(_,i)=>"مسئله "+(i+1))]];
 for(const s of students){const a=s.answers||[],map=new Map(a.map(x=>[String(x.question_id),x]));rows.push([s.student_number,s.first_name,s.last_name,...["attendanceScore","quizScore","bonusScore","exerciseScore","finalScore"].map(k=>s.assessments?.[k]??""),...Array.from({length:60},(_,i)=>{const x=map.get(String(i+1));return !x?"":x.review_status==="graded"?x.score:x.review_status==="revision"?"نیازمند اصلاح":"در انتظار تصحیح";})]);}return rows;
}
export function exportGradebook(students){
 const safe=v=>{let s=String(v??"");if(/^[\s\u0000-\u001f]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
 const text="\uFEFF"+gradebookRows(students).map(r=>r.map(safe).join(",")).join("\r\n");
 const url=URL.createObjectURL(new Blob([text],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download="course-gradebook.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
