// Render only the audited workbook grammar. Never mount arbitrary uploaded HTML.
const htmlTags=new Set("section h2 p div strong figure img figcaption table thead tbody tr th td".split(" "));
const mathTags=new Set("math semantics annotation msup mi mo mrow mn msub mfrac mspace msubsup msqrt mover mtable mtr mtd munder mtext munderover".split(" "));
const classes=new Set("chapter-group chapter chapter-meta question q-title answer-box given math display inline".split(" "));
const mathAttrs=new Set("display mathvariant accent minsize stretchy form maxsize encoding width columnalign".split(" "));
const mathNS="http://www.w3.org/1998/Math/MathML";
const chapters=[[1,7],[8,29],[30,36],[37,41],[42,60]];
export function prepareWorkbook(html){
 if(typeof html!=="string"||html.length>8*1024*1024)throw Error("فایل دفترچه معتبر نیست.");
 const t=document.createElement("template");t.innerHTML=html;
 const groups=Array.from(t.content.querySelectorAll("section.chapter-group"));
 const slots=new Set();
 if(groups.length!==5)throw Error("ساختار فصل‌های دفترچه معتبر نیست.");
 groups.forEach((g,i)=>{
  if(g.id!=="chapter-"+(i+1))throw Error("شماره فصل نامعتبر است.");
  const found=Array.from(g.querySelectorAll("div.answer-box[data-submission-id]"));
  if(found.length!==chapters[i][1]-chapters[i][0]+1)throw Error("تعداد مسائل فصل صحیح نیست.");
  found.forEach((x,j)=>{const q=String(chapters[i][0]+j);if(x.dataset.submissionId!==q||x.closest("section.question")?.id!=="question-"+q||slots.has(q))throw Error("شماره مسئله نامعتبر است.");slots.add(q);});
 });
 return {groups,slots};
}
export function renderWorkbook(source,container,chapter,onOpen){
 const {groups,slots}=typeof source==="string"?prepareWorkbook(source):source;
 const rendered=new Map();
 function copy(n){
  if(n.nodeType===3)return document.createTextNode(n.nodeValue||"");
  if(n.nodeType!==1)return null;
  const tag=n.localName,math=n.namespaceURI===mathNS;
  if(math?!mathTags.has(tag):!htmlTags.has(tag))return null;
  const e=math?document.createElementNS(mathNS,tag):document.createElement(tag);
  if(math){for(const a of n.attributes){if(mathAttrs.has(a.name)&&a.value.length<=128)e.setAttribute(a.name,a.value);}if(tag==="math")e.setAttribute("dir","ltr");}
  else{
   const cls=(n.getAttribute("class")||"").split(/\s+/).filter(c=>classes.has(c));if(cls.length)e.className=cls.join(" ");
   if(/^(?:chapter-[1-5]|question-(?:[1-9]|[1-5][0-9]|60))$/.test(n.id||""))e.id=n.id;
   const dir=n.getAttribute("dir");if(dir==="ltr"||dir==="rtl")e.dir=dir;
   if(tag==="img"){
    const src=n.getAttribute("src")||"";
    if(!/^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/=\r\n]+$/i.test(src)||src.length>4*1024*1024)return null;
    e.src=src;e.alt=(n.getAttribute("alt")||"").slice(0,500);e.loading="lazy";e.decoding="async";return e;
   }
   if(tag==="div"&&n.classList.contains("answer-box")&&slots.has(n.dataset.submissionId)){
    const q=n.dataset.submissionId;
    const status=document.createElement("p"),button=document.createElement("button"),mount=document.createElement("div");
    button.type="button";button.className="secondary";button.textContent="بارگذاری پاسخ";button.setAttribute("aria-label","بارگذاری پاسخ مسئله "+q);
    button.addEventListener("click",()=>onOpen(q,mount));
    status.className="submission-status muted small";status.hidden=true;e.append(button,status,mount);rendered.set(q,{status,mount,button});return e;
   }
  }
  for(const child of n.childNodes){const c=copy(child);if(c)e.append(c);}
  return e;
 }
 const fragment=document.createDocumentFragment();
 for(const group of groups){if(chapter&&group.id!=="chapter-"+chapter)continue;const node=copy(group);if(node)fragment.append(node);}
 container.replaceChildren(fragment);
 return rendered;
}
export function updateWorkbookStatus(rendered,submissions){
 for(const [q,{status,button}] of rendered){
  const s=submissions.get(q);
  status.hidden=!s;
  button.classList.toggle("submitted-button",!!s);
  status.textContent=s?(s.reviewStatus==="graded"?"نمره: "+s.score:s.reviewStatus==="revision"?"نیازمند اصلاح":"پاسخ ثبت شد؛ در انتظار تصحیح"):"";
  button.textContent=s?"مشاهده پاسخ ثبت‌شده":"بارگذاری پاسخ";
  button.setAttribute("aria-label",button.textContent+" مسئله "+q);
 }
}
