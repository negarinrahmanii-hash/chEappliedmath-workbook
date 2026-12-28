// Staged browser adapter. Keep in private migration branch until release gates pass.
// The anon JWT is public by design; it is not the student's session or a service-role key.
// Avoid persistent browser storage because GitHub project sites share an origin.
export function createCourseClient({anonKey,pilotOnly}){
 const endpoint="https://fqyuxqugrvhgamryncxd.supabase.co/functions/v1/course-auth";
 if(typeof anonKey!=="string"||!/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(anonKey))throw Error("Missing public gateway JWT");
 let token="",role=null,lastMode=null;
 const isTest=id=>["TEST-WORKBOOK-A","TEST-WORKBOOK-B"].includes(id);
 const modeOK=s=>pilotOnly?s.pilotEnabled===true&&s.signInEnabled===false:s.signInEnabled===true&&s.pilotEnabled===false;
 const allowed=new Set(["status","login","me","logout","change-password","student-overview","progress-list","progress-save","notes-list","notes-save","gradebook","grading-queue","rubric-save","grade-save","submissions-list","workbook-read","submission-read","submission-upload"]);
 async function call(action,fields={}){
  if(!allowed.has(action))throw Error("Unknown action");
  const headers={"Content-Type":"application/json","Authorization":"Bearer "+anonKey,apikey:anonKey};
  if(token)headers["x-course-session"]=token;
  let response;
  try{
   response=await fetch(endpoint,{method:"POST",headers,body:JSON.stringify({...fields,action}),credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"});
  }catch{throw Error("ارتباط با سامانه برقرار نشد.");}
  let data;
  try{data=await response.json();}catch{throw Error("پاسخ سرور نامعتبر است.");}
  if(!response.ok){
   if(response.status===401&&action!=="login"&&action!=="change-password")token="";
   throw Error(data.error||"درخواست ناموفق بود (HTTP "+response.status+")");
  }
  return data;
 }
 return Object.freeze({
  async status(){lastMode=await call("status");return lastMode;},
  async login(email,password){
   token="";role=null;
   const mode=await call("status");if(!modeOK(mode))throw Error("ورود در این نسخه فعال نیست.");
   const r=await call("login",{email,password});
   if(typeof r.sessionToken!=="string"||! /^[A-Za-z0-9_-]{43}$/.test(r.sessionToken))throw Error("نشست نامعتبر");
   token=r.sessionToken;
   const p=await call("me");if(!["student","admin","professor"].includes(p.role)||(p.role==="student"&&isTest(p.studentNumber)!==pilotOnly)){try{await call("logout");}finally{token="";}throw Error("این حساب در این نسخه مجاز نیست.");}role=p.role;return p;
  },
  me:()=>call("me"),
  async logout(){try{if(token)await call("logout");}finally{token="";role=null;}},
  async changePassword(currentPassword,newPassword){const r=await call("change-password",{currentPassword,newPassword});if(r.signInAgain)token="";return r;},
  request(action,fields){if(["login","logout","change-password","status"].includes(action))throw Error("Use dedicated method");if(!token)throw Error("ابتدا وارد حساب شوید.");if(pilotOnly&&fields?.studentNumber&&!isTest(fields.studentNumber))throw Error("فقط حساب آزمایشی مجاز است.");if(pilotOnly&&action==="rubric-save")throw Error("ویرایش معیار در نسخه آزمایشی بسته است.");if(role==="student"&&["gradebook","grading-queue","grade-save","rubric-save"].includes(action))throw Error("دسترسی مجاز نیست.");return call(action,fields);}
 });
}
