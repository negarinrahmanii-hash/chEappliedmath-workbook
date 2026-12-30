// Only server-authorized PDF/JPEG/PNG response bytes. No remote viewer or public URLs.
export function responseBlob(r){
 const type=r?.mimeType,limits={"application/pdf":5*1024*1024,"image/jpeg":3*1024*1024,"image/png":3*1024*1024};
 if(!Object.hasOwn(limits,type)||typeof r.fileBase64!=="string"||r.fileBase64.length>4*Math.ceil(limits[type]/3))throw Error("فایل نامعتبر است.");
 const b=Uint8Array.from(atob(r.fileBase64),c=>c.charCodeAt(0));
 if(!b.length||b.length>limits[type])throw Error("حجم فایل نامعتبر است.");
 const sig=type==="application/pdf"?[37,80,68,70,45]:type==="image/jpeg"?[255,216,255]:[137,80,78,71,13,10,26,10];
 if(!sig.every((v,i)=>b[i]===v))throw Error("فرمت واقعی فایل نامعتبر است.");
 return new Blob([b],{type});
}
export function mountAnswerPreview(container,blob){
 if(!["application/pdf","image/jpeg","image/png"].includes(blob.type))throw Error("فایل نامعتبر است.");
 container.replaceChildren();
 const make=(t,txt,cls)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e;};
 const url=URL.createObjectURL(blob),wrap=make("div",null,"answer-viewer"),tools=make("div",null,"answer-viewer-tools"),close=make("button","بستن نمایش","secondary"),full=make("button","نمایش بزرگ‌تر","secondary");
 close.type=full.type="button";
 const body=make("div",null,"answer-viewer-body");
 let disposed=false;
 const dispose=()=>{if(disposed)return;disposed=true;wrap.remove();URL.revokeObjectURL(url);};
 close.addEventListener("click",dispose);
 full.addEventListener("click",()=>{const big=wrap.classList.toggle("answer-viewer-expanded");full.textContent=big?"نمایش معمولی":"نمایش بزرگ‌تر";});
 tools.append(full,close);
 if(blob.type==="application/pdf"){
  if(navigator.pdfViewerEnabled===false){body.append(make("p","نمایشگر داخلی PDF در این مرورگر فعال نیست. برای مشاهده در پنل، از نسخه دسکتاپ Chrome، Edge یا Firefox استفاده کنید.","muted small"));}
  else{
   const frame=make("iframe",null,"answer-pdf");frame.title="پیش‌نمایش پاسخ PDF دانشجو";frame.referrerPolicy="no-referrer";
   frame.src=url+"#page=1&toolbar=1&navpanes=0";body.append(frame);
   tools.prepend(make("span","ورق‌زدن و بزرگ‌نمایی از نوار ابزار PDF","muted small"));
  }
 }else{
  const img=make("img",null,"answer-image");img.alt="تصویر پاسخ دانشجو";img.src=url;img.referrerPolicy="no-referrer";
  const zoom=make("input");zoom.type="range";zoom.min="100";zoom.max="250";zoom.step="25";zoom.value="100";zoom.setAttribute("aria-label","بزرگ‌نمایی تصویر");
  zoom.addEventListener("input",()=>{img.style.width=zoom.value+"%";img.style.maxWidth="none";});
  tools.prepend(zoom);body.append(img);
 }
 wrap.append(tools,body);container.append(wrap);return dispose;
}
