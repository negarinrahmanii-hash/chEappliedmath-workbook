// Synthetic-account pilot adapter; general sign-in is not enabled.
// The anon JWT is public by design; it is not the student's session or a service-role key.
// Avoid persistent browser storage because GitHub project sites share an origin.
export function createCourseClient({anonKey}){
 const endpoint="https://fqyuxqugrvhgamryncxd.supabase.co/functions/v1/course-auth";
 if(typeof anonKey!=="string"||!/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(anonKey))throw Error("Missing public gateway JWT");
 let token="",lastStatus=null,statusTime=0;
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
  async status(){lastStatus=await call("status");statusTime=Date.now();return lastStatus;},
  async login(email,password){
   token="";
   if(!["workbook-test-a@example.invalid","workbook-test-b@example.invalid"].includes(email))throw Error("فقط حساب ساختگی مجاز است.");
   const state=lastStatus&&Date.now()-statusTime<60000?lastStatus:await call("status");if(state.pilotEnabled!==true||state.signInEnabled!==false)throw Error("آزمایش غیرفعال است.");
   const r=await call("login",{email,password});
   if(typeof r.sessionToken!=="string"||! /^[A-Za-z0-9_-]{43}$/.test(r.sessionToken))throw Error("نشست نامعتبر");
   token=r.sessionToken;
   return await call("me");
  },
  me:()=>call("me"),
  async logout(){try{if(token)await call("logout");}finally{token="";}},
  async changePassword(currentPassword,newPassword){const r=await call("change-password",{currentPassword,newPassword});if(r.signInAgain)token="";return r;},
  request(action,fields){if(["login","logout","change-password","status"].includes(action))throw Error("Use dedicated method");if(!token)throw Error("ابتدا وارد حساب شوید.");return call(action,fields);}
 });
}
