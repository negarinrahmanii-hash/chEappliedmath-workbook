export const CHAPTERS=[{name:"فصل ۱ — مدل‌سازی ریاضی",start:1,end:7,color:"#5484c1"},{name:"فصل ۲ — معادلات دیفرانسیل معمولی",start:8,end:29,color:"#3e9b86"},{name:"فصل ۳ — حل سری و توابع خاص",start:30,end:36,color:"#9274be"},{name:"فصل ۴ — توابع انتگرالی",start:37,end:41,color:"#c79b42"},{name:"فصل ۵ — معادلات دیفرانسیل جزئی",start:42,end:60,color:"#c7777d"}];
export function computeMastery(students,{threshold=80,coverage=50,maxScore=100}={}){
 if(!Array.isArray(students)||!Number.isFinite(maxScore)||maxScore<=0||![70,80,90].includes(threshold)||![50,75,100].includes(coverage))throw Error("Invalid mastery settings");
 return CHAPTERS.map(ch=>{const questions=ch.end-ch.start+1,minGraded=Math.ceil(questions*coverage/100);let mastered=0,needs=0,unknown=0;
 for(const s of students){const scores=new Map();for(const a of Array.isArray(s.answers)?s.answers:[]){const q=Number(a.question_id),v=a.score;if(!Number.isInteger(q)||q<ch.start||q>ch.end||a.review_status!=="graded"||v==null||(typeof v!=="number"&&typeof v!=="string")||(typeof v==="string"&&!v.trim()))continue;const score=Number(v);if(Number.isFinite(score)&&score>=0&&score<=maxScore)scores.set(q,score);}
 if(scores.size<minGraded){unknown++;continue;}const sum=[...scores.values()].reduce((a,b)=>a+b,0);if(sum*100>=scores.size*maxScore*threshold-1e-8)mastered++;else needs++;}
 const total=students.length;return {...ch,questions,minGraded,total,mastered,needs,unknown,percent:total?100*mastered/total:null};});
}
export function mountMastery(panel,{refresh,onError=()=>{}}){
 const q=s=>panel.querySelector(s),fa=n=>Number(n).toLocaleString("fa-IR",{maximumFractionDigits:1});let data=null,last=null,refreshing=false,disposed=false;
 function el(tag,txt,cls){const node=document.createElement(tag);if(txt!==undefined)node.textContent=String(txt);if(cls)node.className=cls;return node;}
 function render(){if(disposed)return;const target=q(".mastery-rows");target.replaceChildren();if(!data){target.append(el("p","در حال دریافت داده‌های کلاس…","muted"));return;}
 for(const r of computeMastery(data,{threshold:Number(q(".mastery-threshold").value),coverage:Number(q(".mastery-coverage").value)})){
 const card=el("article",undefined,"mastery-chapter"),header=el("div",undefined,"mastery-header"),title=el("div"),value=el("strong",r.total?fa(r.percent)+"٪":"—","mastery-percent");card.style.setProperty("--chapter-color",r.color);title.append(el("h3",r.name),el("small",fa(r.questions)+" مسئله · حداقل "+fa(r.minGraded)+" سؤال تصحیح‌شده","muted"));header.append(title,value);
 const bar=el("div",undefined,"mastery-bar");bar.setAttribute("role","img");bar.setAttribute("aria-label",fa(r.mastered)+" دارای تسلط، "+fa(r.needs)+" نیاز به تقویت، "+fa(r.unknown)+" شواهد ناکافی");
 for(const [cls,count] of [["mastered",r.mastered],["needs",r.needs],["unknown",r.unknown]]){const seg=el("div",undefined,"mastery-segment "+cls);seg.style.width=(r.total?100*count/r.total:0)+"%";bar.append(seg);}
 const info=el("div",undefined,"mastery-counts");for(const [cls,label,count] of [["mastered","تسلط",r.mastered],["needs","نیاز به تقویت",r.needs],["unknown","شواهد ناکافی",r.unknown]]){const item=el("span");item.append(el("i",undefined,"mastery-dot "+cls),el("span",label+" "+fa(count)+(r.total?" از "+fa(r.total):"")));info.append(item);}
 card.append(header,bar,info);target.append(card);}
 q(".mastery-updated").textContent=last?"آخرین به‌روزرسانی: "+last.toLocaleTimeString("fa-IR"):"هنوز داده دریافت نشده است.";
 }
 function setData(next){if(disposed)return;data=next;last=new Date();render();}
 async function update(){if(refreshing||disposed||panel.hidden||document.hidden)return;refreshing=true;const b=q(".mastery-refresh");b.disabled=true;try{const next=await refresh();if(Array.isArray(next))setData(next);}catch(e){if(!disposed){q(".mastery-updated").textContent="تازه‌سازی ناموفق؛ اطلاعات قبلی ممکن است قدیمی باشد.";onError(e);}}finally{refreshing=false;b.disabled=false;}}
 q(".mastery-threshold").addEventListener("change",render);q(".mastery-coverage").addEventListener("change",render);q(".mastery-refresh").addEventListener("click",update);
 const timer=setInterval(update,60000);
 return {setData,update,dispose(){disposed=true;clearInterval(timer);data=null;}};
}