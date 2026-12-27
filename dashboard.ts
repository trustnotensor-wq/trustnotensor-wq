import { skills } from "./skills";
import { stats } from "./leetcode";
const {today,counts,days}=stats;
const mint = "#65efd0", violet = "#b6a0ff", white = "#f1f6fc", gray = "#a0b2ca", line = "#27364a";
const label = (x:number,y:number,t:string,size=16,color=white,bold=400) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${bold}">${t}</text>`;
const rect = (x:number,y:number,w:number,h:number,fill:string,r=4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const path = (d:string,c:string,opacity=1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="1.5" opacity="${opacity}"/>`;
const mesh = Array.from({length:22},(_,i)=>path(`M480 ${94+i*2} C600 ${95-i*3} 654 ${-30+i*8} 750 ${65+i*2} S865 ${146-i*6} 1000 ${18+i*3}`,i<11?mint:violet,0.32+i%11*0.035)).join("");
const palette=[mint,"#ffbf68","#f8809a"];
let offset=0;
const arcs=["Easy","Medium","Hard"].map((key,i)=>{
  const length=counts[key]/counts.All*100;
  const arc=length?`<circle cx="132" cy="289" r="75" fill="none" stroke="${palette[i]}" stroke-width="15" stroke-dasharray="${length*4.712389} 472" stroke-dashoffset="${-offset*4.712389}" transform="rotate(-90 132 289)"/>`:"";
  offset+=length;
  return arc+rect(246,234+i*47,13,13,palette[i])+label(274,247+i*47,key,18,gray)+label(370,247+i*47,String(counts[key]),20,white,700);
}).join("");
const submissions=days.reduce((a,b)=>a+b,0);
const bars=days.map((n,i)=>{
  const x=482+i*16,h=100*n/Math.max(1,...days);
  return rect(x,342-Math.max(4,h),11,Math.max(4,h),n?violet:line,3)+(n?label(x-1,333-h,String(n),13,white):"");
}).join("");
const column=(x:number,title:string,values:typeof skills.tools,color:string)=>
  label(x,497,title,17,color,700)+values.map(({name,count},i)=>{
    const y=536+37*i;
    return label(x,y,name.slice(0,16),17)+rect(x+175,y-12,191,12,line,6)+rect(x+175,y-12,191*count/skills.projects,12,color,6)+label(x+384,y,String(count),17,gray);
  }).join("");
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="780" viewBox="0 0 960 780" font-family="DejaVu Sans Mono,Menlo,monospace">
<title>LeetCode and project skills</title>
<desc>${counts.All} solved: ${counts.Easy} easy, ${counts.Medium} medium, ${counts.Hard} hard. ${submissions} submissions over 28 days. ${skills.projects} projects.</desc>
${rect(0,0,960,780,"#0b1321",18)}${mesh}
${label(34,44,"@ksuryaremanan",18,mint,700)}
${label(32,96,"LeetCode",40,white,700)}
${label(34,130,"Updated "+today,16,gray)}
${path("M34 155 H926 M34 404 H926 M442 190 V375 M466 486 V730",line)}
${label(34,191,"SOLVED BY DIFFICULTY",17,gray,700)}
${arcs}
<g text-anchor="middle">${label(132,293,String(counts.All),42,white,700)}${label(132,321,"solved",16,gray)}</g>
${label(482,191,"SUBMISSIONS  /  28 DAYS",17,gray,700)}
${label(482,232,String(submissions)+" attempts",23,violet,700)}
${label(482,370,"27 days ago",15,gray)}${label(875,370,"Today",15,gray)}
${bars}
${label(34,452,"Project skills",28,white,700)}
${label(578,450,"Projects using each tool · "+skills.projects+" total",16,gray)}
${column(34,"LANGUAGES",skills.languages,mint)}
${column(500,"FRAMEWORKS + TOOLS",skills.tools,violet)}
${label(34,759,"4 GitLab projects + "+(skills.projects-4)+" public GitHub projects",15,gray)}
</svg>\n`;
if(/NaN|undefined/.test(svg))throw Error("Invalid chart");
await Bun.write("dashboard.svg",svg);
console.log(today,counts,skills.projects);
