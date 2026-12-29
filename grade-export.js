export function gradebookRows(students){
 const rows=[["شماره دانشجویی","نام","نام خانوادگی","تعداد پاسخ","تعداد تصحیح‌شده","تعداد نیازمند اصلاح","میانگین مسائل","حضور TA","غیبت TA","نمره حضور","نمره کوییز","نمره امتیازی","نمره نهایی",...Array.from({length:60},(_,i)=>"مسئله "+(i+1))]];
 for(const s of students){const a=s.answers||[],g=a.filter(x=>x.review_status==="graded"&&x.score!=null),map=new Map(a.map(x=>[String(x.question_id),x]));rows.push([s.student_number,s.first_name,s.last_name,a.length,g.length,a.filter(x=>x.review_status==="revision").length,g.length?(g.reduce((n,x)=>n+Number(x.score),0)/g.length).toFixed(2):"",...["present","absent","attendanceScore","quizScore","bonusScore"].map(k=>s.assessments?.[k]??""),"",...Array.from({length:60},(_,i)=>{const x=map.get(String(i+1));return !x?"":x.review_status==="graded"?x.score:x.review_status==="revision"?"نیازمند اصلاح":"در انتظار تصحیح";})]);}return rows;
}
export function exportGradebook(students){
 const safe=v=>{let s=String(v??"");if(/^[\s\u0000-\u001f]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
 const text="\uFEFF"+gradebookRows(students).map(r=>r.map(safe).join(",")).join("\r\n");
 const url=URL.createObjectURL(new Blob([text],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download="course-gradebook.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
