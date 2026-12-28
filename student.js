import {createCourseClient} from "./course-client.js?v=20261229-4";
import {prepareWorkbook,renderWorkbook,updateWorkbookStatus} from "./workbook-view.js?v=20261229-4";
// Public anon gateway key, not a service-role key. No course session is persisted.
const client=createCourseClient({anonKey:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZxeXV4cXVncnZoZ2FtcnluY3hkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0NzE3NTIsImV4cCI6MjExNDA0Nzc1Mn0.Z1LXhCROOEJcImyCsLCmLE9IoIbYO2MgZQGKV5HVScU"});
const $=id=>document.getElementById(id);
const panels=["login-panel","change-panel","student-panel","workbook-panel"];
const loginButton=$("login-form").querySelector("button");
let pilotReady=false;
let profile=null,progress=new Map(),notes=new Map(),submissions=new Map(),bookSource=null,overviewFlight=null,generation=0,busy=false,rendered=new Map();
const tell=(message)=>{$("status").textContent=message;$("status").classList.toggle("hidden",!message);};
const bookTell=message=>{$("book-status").textContent=message;const tools=$("exercise-tools");if(!tools.hidden){let status=tools.querySelector(".inline-book-status");if(!status){status=document.createElement("p");status.className="inline-book-status muted";status.setAttribute("role","status");tools.append(status);}status.textContent=message;}};
function show(name){for(const id of panels)$(id).classList.toggle("hidden",id!==name);tell("");}
function wipe(){
 generation++;profile=null;progress.clear();notes.clear();submissions.clear();bookSource=null;overviewFlight=null;$("book-readiness").textContent="";
 parkTools();$("book-content").replaceChildren();rendered.clear();$("solution").value="";$("note").value="";$("answer-file").value="";$("submission-info").textContent="";$("download-answer").disabled=true;
}
async function run(button,fn){if(busy)return;busy=true;button.disabled=true;const g=generation;try{await fn(g);}catch(e){if(g===generation){if(!$("workbook-panel").classList.contains("hidden"))bookTell(e.message);else tell(e.message);}}finally{busy=false;button.disabled=button===loginButton?!pilotReady:button.id==="download-answer"&&!submissions.has(q());}}
function base64(bytes){let s="";for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);}
function parkTools(){
 const tools=$("exercise-tools");$("tools-parking").append(tools);tools.hidden=true;
}
function hasUnsaved(){
 if($("exercise-tools").hidden)return false;
 const x=progress.get(q()),n=notes.get(p());
 return $("solution").value!==(x?.solutionText||"")||$("solved").checked!==!!x?.solved||$("note").value!==(n?.noteText||"")||!!$("answer-file").files[0];
}
function openQuestion(id,mount){
 if(busy)return;
 if(hasUnsaved()&&!confirm("تغییرات ذخیره‌نشده باقی می‌ماند. بدون ذخیره ادامه می‌دهید؟"))return;
 parkTools();$("question").value=id;$("page").value=id;syncProgress();syncNote();syncSubmission();
 mount.append($("exercise-tools"));$("exercise-tools").hidden=false;
}
function renderBook(chapter){
 parkTools();rendered=renderWorkbook(bookSource,$("book-content"),chapter,openQuestion);
 updateWorkbookStatus(rendered,progress,submissions);
}
async function loadOverview(g,force){
 if(g!==generation)return;
 // Keep the parsed workbook and current account data only in the active page.
 // Explicit refresh reloads grades/answers; navigating chapters never waits for a new request.
 if(overviewFlight)return overviewFlight;
 if(bookSource&&!force)return;
 const flight=(async()=>{
  const data=await client.request("student-overview",{includeWorkbook:!bookSource});
  if(g!==generation)return;
  if(!Array.isArray(data.progress)||!Array.isArray(data.notes)||!Array.isArray(data.submissions))throw Error("پاسخ سامانه ناقص است.");
  if(typeof data.html==="string")bookSource=prepareWorkbook(data.html);
  if(!bookSource)throw Error("دفترچه دریافت نشد.");
  progress=new Map(data.progress.map(x=>[String(x.questionId),x]));
  notes=new Map(data.notes.map(x=>[Number(x.pageNumber),x]));
  submissions=new Map(data.submissions.map(x=>[String(x.questionId),x]));
 })();
 overviewFlight=flight;
 try{await flight;}finally{if(overviewFlight===flight)overviewFlight=null;}
}
$("refresh-book").addEventListener("click",e=>run(e.currentTarget,async(g)=>{
 if(hasUnsaved()&&!confirm("تغییرات ذخیره‌نشده وجود دارد. ادامه می‌دهید؟"))return;
 bookTell("در حال تازه‌سازی پاسخ‌ها و نمرات…");await loadOverview(g,true);
 if(g!==generation)return;updateWorkbookStatus(rendered,progress,submissions);syncProgress();syncNote();syncSubmission();bookTell("اطلاعات به‌روز شد.");
}));
function q(){return $("question").value;}
function p(){return Number($("page").value);}
function syncProgress(){const x=progress.get(q());$("solved").checked=!!x?.solved;$("solution").value=x?.solutionText||"";}
function syncNote(){$("note").value=notes.get(p())?.noteText||"";}
function syncSubmission(){const x=submissions.get(q());$("submission-info").textContent=x?("فایل ثبت‌شده: "+x.name+" | "+(x.reviewStatus==="graded"?"نمره: "+x.score:x.reviewStatus==="revision"?"نیاز به اصلاح":"در انتظار تصحیح")+(x.feedback?" | بازخورد: "+x.feedback:"")):"هنوز فایلی ثبت نشده است.";$("download-answer").disabled=!x;$("answer-file").value="";}
function enter(){show("student-panel");$("student-name").textContent=[profile.firstName,profile.lastName].filter(Boolean).join(" ");$("student-id").textContent="شماره دانشجویی: "+profile.studentNumber;
 const g=generation;
 if(bookSource){$("book-readiness").textContent="دفترچه آماده است." ;return;}
 $("book-readiness").textContent="در حال آماده‌سازی دفترچه…";
 void loadOverview(g,false).then(()=>{if(g===generation)$("book-readiness").textContent="دفترچه آماده است.";}).catch(()=>{if(g===generation)$("book-readiness").textContent="دریافت دفترچه کامل نشد؛ با انتخاب فصل دوباره تلاش می‌شود.";});
}
for(let i=1;i<=60;i++){const o=document.createElement("option");o.value=String(i);o.textContent="مسئله "+i;$("question").append(o);}
show("login-panel");loginButton.disabled=true;
tell("در حال بررسی وضعیت سامانه…");
client.status().then(s=>{pilotReady=s.pilotEnabled===true&&s.signInEnabled===false;loginButton.disabled=!pilotReady;tell(pilotReady?"آماده آزمایش با حساب ساختگی A یا B.":"آزمایش در حال حاضر غیرفعال است.");}).catch(e=>{pilotReady=false;loginButton.disabled=true;tell(e.message);});
$("login-form").addEventListener("submit",e=>{e.preventDefault();if(!pilotReady||!["workbook-test-a@example.invalid","workbook-test-b@example.invalid"].includes($("identifier").value))return;run(loginButton,async()=>{
 const password=$("password").value;$("password").value="";tell("در حال ورود امن به حساب…");
 try{profile=await client.login($("identifier").value.trim(),password);if(profile.role!=="student"||!["TEST-WORKBOOK-A","TEST-WORKBOOK-B"].includes(profile.studentNumber)){await client.logout();wipe();throw Error("برای حساب مدرس از پنل اختصاصی مدرس استفاده کنید.");}if(profile.mustChangePassword)show("change-panel");else enter();}catch(e){profile=null;throw e;}
 });});
$("change-form").addEventListener("submit",e=>{e.preventDefault();const button=e.currentTarget.querySelector("button");run(button,async()=>{
 const old=$("current-password").value,next=$("new-password").value;$("current-password").value="";$("new-password").value="";
 await client.changePassword(old,next);wipe();show("login-panel");tell("رمز تغییر کرد. با رمز جدید وارد شوید.");
 });});
for(const button of document.querySelectorAll(".logout"))button.addEventListener("click",()=>run(button,async()=>{try{await client.logout();}finally{wipe();show("login-panel");}}));
for(const a of $("student-panel").querySelectorAll('a[href^="#"]'))a.addEventListener("click",e=>{e.preventDefault();if(busy||!profile)return;run(loginButton,async(g)=>{
 show("workbook-panel");bookTell("در حال دریافت دفترچه و اطلاعات حساب…");
 const chapter=/^#chapter-([1-5])$/.exec(a.getAttribute("href"))?.[1];
 await loadOverview(g,false);
 if(g!==generation)return;
 if(chapter)$("question").value=String([1,8,30,37,42][Number(chapter)-1]);
 renderBook(chapter);syncProgress();syncNote();syncSubmission();bookTell("");
 });});
$("close-book").addEventListener("click",()=>{if(busy||hasUnsaved()&&!confirm("تغییرات ذخیره‌نشده باقی می‌ماند. ادامه می‌دهید؟"))return;parkTools();$("book-content").replaceChildren();rendered.clear();enter();});
$("question").addEventListener("change",()=>{syncProgress();syncSubmission();});
$("page").addEventListener("change",syncNote);
$("save-progress").addEventListener("click",e=>run(e.currentTarget,async()=>{const v={questionId:q(),solved:$("solved").checked,solutionText:$("solution").value};await client.request("progress-save",v);progress.set(v.questionId,v);updateWorkbookStatus(rendered,progress,submissions);bookTell("پیشرفت ذخیره شد.");}));
$("save-note").addEventListener("click",e=>run(e.currentTarget,async()=>{const v={pageNumber:p(),noteText:$("note").value};await client.request("notes-save",v);notes.set(v.pageNumber,v);bookTell("یادداشت ذخیره شد.");}));
$("upload-answer").addEventListener("click",e=>run(e.currentTarget,async()=>{
 const f=$("answer-file").files[0],id=q(),old=submissions.get(id);
 if(!f||!f.size)throw Error("یک فایل غیرخالی انتخاب کنید.");
 const type=f.type||(/\.pdf$/i.test(f.name)?"application/pdf":/\.jpe?g$/i.test(f.name)?"image/jpeg":/\.png$/i.test(f.name)?"image/png":"");
 if(!["application/pdf","image/jpeg","image/png"].includes(type))throw Error("فرمت فایل نامعتبر است.");
 const limit=(type==="application/pdf"?5:3)*1024*1024;if(f.size>limit)throw Error(type==="application/pdf"?"حداکثر حجم PDF پنج مگابایت است.":"حداکثر حجم تصویر سه مگابایت است.");
 bookTell("در حال بارگذاری پاسخ…");
 if(old&&!confirm("پاسخ جدید جایگزین پاسخ قبلی می‌شود؛ نمره و بازخورد فعلی بازنشانی می‌شوند. ادامه می‌دهید؟"))return;
 const r=await client.request("submission-upload",{questionId:id,filename:f.name,mimeType:type,fileBase64:base64(new Uint8Array(await f.arrayBuffer())),expectedVersion:old?.version||""});
 submissions.set(id,r.item);updateWorkbookStatus(rendered,progress,submissions);if(q()===id)syncSubmission();bookTell("پاسخ ثبت شد.");
 }));
$("download-answer").addEventListener("click",e=>run(e.currentTarget,async()=>{
 const id=q(),v=submissions.get(id);if(!v)return;
 const r=await client.request("submission-read",{questionId:id,version:v.version});
 const bytes=Uint8Array.from(atob(r.fileBase64),c=>c.charCodeAt(0));
 const url=URL.createObjectURL(new Blob([bytes],{type:"application/octet-stream"})),a=document.createElement("a");
 a.href=url;a.download=r.filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }));
