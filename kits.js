// SPDX-License-Identifier: MIT
// Interactive examples only. All values are fictional.
(() => {
  "use strict";
  const id = key => document.getElementById(key);
  const copy = [...document.querySelectorAll("[data-zh]")].map(el => [el, el.textContent]);
  const supplied = new URLSearchParams(location.search).get("lang");
  let zh = supplied === "zh" || (supplied !== "en" && /^zh/i.test(navigator.language));
  const text = (en, cn) => zh ? cn : en;
  const set = (key, value) => { id(key).textContent = value; };
  const select = (keys, current) => keys.forEach(key => {
    id(key).setAttribute("aria-pressed", String(key === current));
  });
  const namespace = "http://www.w3.org/2000/svg";
  // Independent dot plot illustration using four fixed example groups.
  const observations = [
    [8.2,8.9,7.6,8.6,9.4,7.8,8.4,9.0,7.1],
    [11.4,10.7,10.1,12.3,11.1,9.5],
    [10.9,11.6,10,12.5,11.2,13.6,12.8,11.9,11.7,11.4],
    [14.6,12.8,13.2,14,12.5,13.9,13.4,12.4]
  ];
  const colors = ["#078274", "#5067ba", "#ce5b32", "#7959a4"];
  let showStats = true;
  function plot() {
    const root = id("plot-data");
    root.replaceChildren();
    function svg(tag, attrs, value) {
      const n = document.createElementNS(namespace,tag);
      for(const [k,v] of Object.entries(attrs)) n.setAttribute(k,String(v));
      if(value !== undefined) n.textContent = value;
      root.append(n);
    }
    const y = v => 179 - (v - 6) * 16;
    const bar = (x1,y1,x2,y2,w=2.6,col="#193e42") =>
      svg("line",{x1,y1,x2,y2,stroke:col,"stroke-width":w,"stroke-linecap":"round"});
    const label = (x,y,str,anchor="middle") =>
      svg("text",{x,y,fill:"#415c5b","font-size":16,"text-anchor":anchor},str);
    for(let value=6;value<=16;value+=2) {
      label(26,y(value)+5,String(value),"end");
      bar(37,y(value),531,y(value),1.15,"#dee7e2");
    }
    const names = ["A","B","C","D"];
    const desc=[];
    observations.forEach((group,i) => {
      const center = 96+i*124;
      const average=group.reduce((a,v)=>a+v,0)/group.length;
      const sd=Math.sqrt(group.reduce((a,v)=>a+(v-average)**2,0)/(group.length-1));
      const positions=[];
      const x=center-(showStats?14:0);
      for(const value of [...group].sort((a,b)=>a-b)) {
        const yy=y(value);
        const dx=[0,-13,13,-26,26,-39,39].find(d=>positions.every(p=>Math.hypot(p[0]-d,p[1]-yy)>=12.5)) ?? 0;
        positions.push([dx,yy]);
        svg("circle",{cx:x+dx,cy:yy,r:5.7,fill:colors[i]});
      }
      if(showStats) {
        const right=center+32, top=y(average+sd), bottom=y(average-sd);
        bar(right,top,right,bottom,2.1);
        for(const at of [top,bottom]) bar(right-6,at,right+6,at,2.1);
        bar(right-12,y(average),right+12,y(average),3.5);
      }
      label(center,206,names[i]+" · n="+group.length);
      desc.push(names[i]+" "+text("mean ","均值 ")+average.toFixed(2)+", SD "+sd.toFixed(2));
    });
    set("plot-desc",text("33 sample values. ","33 个虚构观测值。")+desc.join(". "));
    select(["points","bars"],showStats ? "bars":"points");
    set("chart-explainer",showStats?text("Whiskers show one sample SD","误差线表示一个样本标准差"):text("33 observations in total","共 33 次观测"));
  }
  function printCheck() {
    const width=Number(id("width").value);
    const calc=window.FigureFit.check(1200,800,width,300);
    set("read-width",width+" mm");
    set("ppi",calc.ppi.toFixed(1)+" PPI");
    id("ppibox").classList.toggle("fail",!calc.pass);
    set("verdict",calc.pass?text("Meets 300 PPI","达到 300 PPI"):text(calc.missingPx+" px short","还差 "+calc.missingPx+" 像素"));
    set("pixels",text("Minimum "+calc.minWidthPx+" px","至少需 "+calc.minWidthPx+" 像素"));
    select(["narrow","wide"],width===85?"narrow":width===180?"wide":null);
  }
  let crop=false;
  function frame() {
    const image=id("sample-img");
    // The landscape source is 240:172. Both methods keep that ratio.
    const w=crop?240:172, h=crop?172:172*172/240;
    for(const [key,value] of Object.entries({width:w,height:h,x:(172-w)/2,y:(172-h)/2}))
      image.setAttribute(key,value.toString());
    select(["fit","crop"],crop?"crop":"fit");
    set("frame-status",crop?text("The square is full, but part of the handle is cropped.","图片铺满方框，右侧的杯柄被裁掉一部分。"):text("The full handle stays visible with white space above and below.","保留完整杯柄，图片上下留白。"));
  }
  const items=[
    ["0012",24,27,18,13],
    ["MUG-07",12.5,12.5,8,0],
    ["BAG-01",36,30,14,14],
    ["PEN-02",4,4,40,40]
  ];
  let filter="all",restocked=false;
  const filters=["all","price","stockout"];
  function compare(){
    const rows=id("rows");
    rows.replaceChildren();
    let shown=0, empty=0;
    for(const [sku,oldPrice,price,previous,stock] of items){
      const after=restocked && sku==="MUG-07" ? 6:stock;
      const out=previous>0 && after===0;
      const changed=oldPrice!==price;
      if (out) empty++;
      if((filter==="stockout"&&!out)||(filter==="price"&&!changed))continue;
      const tr=rows.insertRow();
      const th=document.createElement("th");
      th.scope="row";th.textContent=sku;tr.append(th);
      const pair=(a,b)=> a===b?String(a):a+" → "+b;
      tr.insertCell().textContent=pair(oldPrice,price);
      tr.insertCell().textContent=pair(previous,after);
      const status=document.createElement("small");
      const [label,color]=out ? [text("Sold out","缺货"),"low"]:
        changed ? price>oldPrice ? [text("Price up","涨价"),"up"]:[text("Price cut","降价"),""]:
        previous!==after?[text("Stock edit","库存变动"),"up"]:[text("No change","无变化"),"still"];
      status.textContent=label;status.className=color;
      tr.insertCell().append(status);
      shown++;
    }
    if(!shown){
      const cell=rows.insertRow().insertCell();
      cell.colSpan=4;
      cell.textContent=text("No new stockouts after the restock.","补货后，没有新增缺货。");
    }
    select(filters,filter);
    set("count",text("Showing "+shown+" of 4 · "+empty+" sold out","显示 "+shown+" / 4 行 · "+empty+" 项缺货"));
    id("restock").setAttribute("aria-pressed",String(restocked));
    set("restock",restocked?text("Undo restock","撤销补货"):text("Restock MUG-07","给 MUG-07 补货"));
  }
  function switchKit(){
    const catalog=location.hash==="#catalog";
    id("kit-catalog").hidden=!catalog;
    id("kit-figures").hidden=catalog;
    document.body.classList.toggle("catalog",catalog);
    id(catalog?"pick-catalog":"pick-figures").setAttribute("aria-current","page");
    id(catalog?"pick-figures":"pick-catalog").removeAttribute("aria-current");
    document.title=(catalog?text("Try Catalog Kit","试用电商工具套装"):text("Try Figure Kit","试用科研制图套装"))+" | DataKit";
  }
  function translate(){
    document.documentElement.lang=zh?"zh-CN":"en";
    for(const [el,english] of copy)el.textContent=text(english,el.dataset.zh);
    id("lang").lang=zh?"en":"zh-CN";
    set("lang",text("中文","English"));
    switchKit();plot();printCheck();frame();compare();
  }
  for(const key of ["points","bars"])id(key).onclick=()=>{showStats=key==="bars";plot()};
  for(const [key,value] of [["narrow",85],["wide",180]]) id(key).onclick=()=>{id("width").value=String(value);printCheck()};
  id("width").oninput=printCheck;
  for(const key of ["fit","crop"])id(key).onclick=()=>{crop=key==="crop";frame()};
  for(const key of filters)id(key).onclick=()=>{filter=key;compare()};
  id("restock").onclick=()=>{restocked=!restocked;compare()};
  id("lang").onclick=()=>{zh=!zh;translate()};
  window.addEventListener("hashchange",switchKit);
  translate();
})();
