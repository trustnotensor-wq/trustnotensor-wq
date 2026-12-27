import { discover } from "./sources";
import { summarize } from "./skills";
const mint = "#65efd0", violet = "#b6a0ff", white = "#f1f6fc", gray = "#a0b2ca", line = "#27364a";
const label = (x:number,y:number,t:string,size=16,color=white,bold=400) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${bold}">${Bun.escapeHTML(t)}</text>`;
const rect = (x:number,y:number,w:number,h:number,fill:string,r=4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const path = (d:string,c:string,opacity=1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="1.5" opacity="${opacity}"/>`;
const mesh = Array.from({length:22},(_,i)=>path(`M480 ${94+i*2} C600 ${95-i*3} 654 ${-30+i*8} 750 ${65+i*2} S865 ${146-i*6} 1000 ${18+i*3}`,i<11?mint:violet,0.32+i%11*0.035)).join("");
export const render=(stats:ReturnType<typeof summarize>)=>{
  const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kolkata"}).format(new Date());
  const ai=new Set(["PyTorch","TensorFlow","NumPy","pandas","SciPy","NLTK","scikit-learn","spaCy","Streamlit","Transformers","Anthropic SDK","Chroma","Google ADK","Google GenAI","OpenAI SDK","LangChain","LangGraph","TanStack AI","Ultralytics","Gradio","Polars","XGBoost","LlamaIndex","Ollama"]);
  const models=stats.tools.filter(t=>ai.has(t.name));
  const tools=stats.tools.filter(t=>!ai.has(t.name));
  const column=(x:number,title:string,values:typeof stats.tools,color:string)=>
    label(x,216,title,18,color,700)+values.slice(0,8).map(({name,count},i)=>{
      const y=260+38*i;
      return label(x,y,name.slice(0,17),17)+rect(x+183,y-12,185,12,line,6)+rect(x+183,y-12,185*count/stats.projects,12,color,6)+label(x+384,y,String(count),17,gray);
    }).join("");
  const height=665+Math.ceil(models.length/4)*51;
  const tiles=models.map(({name,count},i)=>{
    const x=34+i%4*226,y=615+Math.floor(i/4)*51;
    return rect(x,y,213,40,"#17263a",8)+label(x+12,y+26,name,16,white)+label(x+177,y+26,String(count),16,mint,700);
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${height}" viewBox="0 0 960 ${height}" font-family="DejaVu Sans Mono,Menlo,monospace">
<title>Engineering skills across ${stats.projects} public repositories</title>
<desc>${stats.gitlab} GitLab and ${stats.github} GitHub repositories. Each number counts distinct repositories. ${[...stats.languages,...stats.tools].map(t=>Bun.escapeHTML(t.name)+" "+t.count).join(", ")}.</desc>
${rect(0,0,960,height,"#0b1321",18)}${mesh}
${label(34,44,"PUBLIC REPOSITORIES  /  "+today,16,mint,700)}
${label(32,96,"Engineering stack",38,white,700)}
${label(34,135,stats.gitlab+" GitLab  +  "+stats.github+" GitHub",18,gray)}
${path("M34 164 H926 M34 554 H926 M466 205 V526",line)}
${column(34,"LANGUAGES",stats.languages,mint)}
${column(500,"FRAMEWORKS + TOOLS",tools,violet)}
${label(34,594,"AI + DATA",18,mint,700)}
${tiles}
${label(34,height-21,"Counts show distinct repositories using each technology.",15,gray)}
</svg>\n`;
};
if(import.meta.main){
  const stats=summarize(await discover());
  if(!stats.tools.length||!stats.languages.length)throw Error("Incomplete scan");
  await Bun.write("dashboard.svg",render(stats));
  console.log(stats.gitlab,"GitLab +",stats.github,"GitHub");
}
