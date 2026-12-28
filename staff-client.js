// Dedicated staff pilot adapter. Only existing staff accounts, using course-only credentials.
// The anon JWT is public by design; it is not the student's session or a service-role key.
// Avoid persistent browser storage because GitHub project sites share an origin.
export function createCourseClient({anonKey}){
 const endpoint="https://fqyuxqugrvhgamryncxd.supabase.co/functions/v1/course-auth";
 if(typeof anonKey!=="string"||!/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(anonKey))throw Error("Missing public gateway JWT");
 let token="";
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
  status:()=>call("status"),
  async login(email,password){
   token="";
   const mode=await call("status");if(mode.pilotEnabled!==true||mode.signInEnabled!==false)throw Error("آزمایش مدرس غیرفعال است.");
   const r=await call("login",{email,password});
   if(typeof r.sessionToken!=="string"||! /^[A-Za-z0-9_-]{43}$/.test(r.sessionToken))throw Error("نشست نامعتبر");
   token=r.sessionToken;
   const profile=await call("me");if(!["admin","professor"].includes(profile.role)){try{await call("logout");}finally{token="";}throw Error("این حساب مجوز پنل مدرس ندارد.");}return profile;
  },
  me:()=>call("me"),
  async logout(){try{if(token)await call("logout");}finally{token="";}},
  async changePassword(currentPassword,newPassword){const r=await call("change-password",{currentPassword,newPassword});if(r.signInAgain)token="";return r;},
  request(action,fields){if(["login","logout","change-password","status"].includes(action))throw Error("Use dedicated method");if(!token)throw Error("ابتدا وارد حساب شوید.");if(["student-overview","progress-list","progress-save","notes-list","notes-save","submission-upload","rubric-save"].includes(action))throw Error("عملیات خارج از محدوده آزمایش مدرس است.");if(fields?.studentNumber&&!["TEST-WORKBOOK-A","TEST-WORKBOOK-B"].includes(fields.studentNumber))throw Error("فقط حساب ساختگی مجاز است.");return call(action,fields);}
 });
}
