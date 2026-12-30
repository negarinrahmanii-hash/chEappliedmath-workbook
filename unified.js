import {createCourseClient} from "./unified-client.js?v=20261229-unified1";
import {mountStudent} from "./student-view.js?v=20261229-release1";
import {mountStaff} from "./staff-view.js?v=20261230-ta-rank-view1";
import {mountProfessor} from "./professor-view.js?v=20261229-release1";
let PILOT_ONLY=true;
const anonKey="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZxeXV4cXVncnZoZ2FtcnluY3hkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0NzE3NTIsImV4cCI6MjExNDA0Nzc1Mn0.Z1LXhCROOEJcImyCsLCmLE9IoIbYO2MgZQGKV5HVScU";
let client=createCourseClient({anonKey,pilotOnly:PILOT_ONLY});
const $=id=>document.getElementById(id);
const auth=$("auth-panel"),change=$("auth-change"),root=$("app-root"),button=$("auth-submit");
let ready=false,busy=false;
const status=t=>{$("auth-status").textContent=t;$("auth-status").hidden=!t;};
function modeOK(s){return PILOT_ONLY?s.pilotEnabled===true&&s.signInEnabled===false:s.signInEnabled===true&&s.pilotEnabled===false;}
function showLogin(message=""){root.replaceChildren();root.className="";root.hidden=true;change.hidden=true;auth.hidden=false;button.disabled=!ready;status(message);}
function mount(p){auth.hidden=true;change.hidden=true;status("");root.hidden=false;const student=p.role==="student",professor=p.role==="professor";root.className=student?"student-view":professor?"professor-view":"staff-view";root.replaceChildren($(student?"student-template":professor?"professor-template":"staff-template").content.cloneNode(true));const onExit=message=>showLogin(typeof message==="string"?message:"");if(student)mountStudent(root,client,p,onExit);else if(professor)mountProfessor(root,client,p,onExit,PILOT_ONLY);else mountStaff(root,client,p,onExit,PILOT_ONLY);}
client.status().then(s=>{PILOT_ONLY=s.pilotEnabled===true&&s.signInEnabled===false;ready=modeOK(s)&&s.privateWorkbookReady===true&&s.scoreScale===100;client=createCourseClient({anonKey,pilotOnly:PILOT_ONLY});$("auth-pilot-note").hidden=!PILOT_ONLY;button.disabled=!ready;status(ready?"":"ورود به این نسخه هنوز فعال نشده است.");}).catch(e=>{ready=false;button.disabled=true;status(e.message);});
$("auth-form").addEventListener("submit",async e=>{e.preventDefault();if(!ready||busy)return;busy=true;button.disabled=true;const email=$("auth-email").value.trim(),password=$("auth-password").value;$("auth-password").value="";status("در حال ورود…");try{const p=await client.login(email,password);if(p.mustChangePassword){auth.hidden=true;change.hidden=false;status("");}else mount(p);}catch(e){try{await client.logout();}catch{}showLogin(e.message);}finally{busy=false;button.disabled=!ready;}});
$("auth-change-form").addEventListener("submit",async e=>{e.preventDefault();if(busy)return;busy=true;const submit=$("auth-change-submit");submit.disabled=true;const old=$("auth-current").value,next=$("auth-new").value;$("auth-current").value="";$("auth-new").value="";try{await client.changePassword(old,next);showLogin("رمز تغییر کرد؛ دوباره وارد شوید.");}catch(e){status(e.message);}finally{busy=false;submit.disabled=false;}});
$("auth-cancel").addEventListener("click",async()=>{if(busy)return;busy=true;try{await client.logout();}finally{busy=false;showLogin();}});
