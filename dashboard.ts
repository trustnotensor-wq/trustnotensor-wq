import { $ } from "bun";

const today = new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Kolkata"}).format(new Date());
const query = `query { user(login:"trustnotensor-wq") { contributionsCollection(to:"${today}T23:59:59+05:30") {
  contributionCalendar { weeks { contributionDays { date contributionCount } } }
} } }`;
const response = await $`gh api graphql -f query=${query}`.json();
type Day = { date: string; contributionCount: number };
const weeks: Day[][] = response.data.user.contributionsCollection.contributionCalendar.weeks
  .slice(-26).map((week: { contributionDays: Day[] }) => week.contributionDays);
const days = weeks.flat();
if (weeks.length !== 26 || days.length < 176 || days.some(d => !Number.isInteger(d.contributionCount))) throw Error("Incomplete calendar");
const total = days.reduce((n, d) => n + d.contributionCount, 0);
const active = days.filter(d => d.contributionCount > 0).length;
const peak = Math.max(...days.map(d => d.contributionCount));
const mint = "#65efd0", violet = "#b6a0ff", white = "#f1f6fc", gray = "#a0b2ca", line = "#27364a";
const label = (x:number,y:number,t:string,size=16,color=white,bold=400) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${bold}">${t}</text>`;
const rect = (x:number,y:number,w:number,h:number,fill:string,r=4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const path = (d:string,c:string,opacity=1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="1.5" opacity="${opacity}"/>`;
const colors = ["#213147","#1e5c60","#248e82","#36baa1",mint];
const tier = (n:number) => n===0?0:n===1?1:n<=3?2:n<=6?3:4;
const mesh = Array.from({length:22},(_,i)=>path(`M480 ${94+i*2} C600 ${95-i*3} 654 ${-30+i*8} 750 ${65+i*2} S865 ${146-i*6} 1000 ${18+i*3}`,i<11?mint:violet,0.32+i%11*0.035)).join("");
const grid = weeks.map((week,i) => {
  const x=262+i*25;
  const month = week.find(d=>d.date.endsWith("-01"));
  return (month && i<25 ? label(x,213,new Date(month.date).toLocaleString("en-US",{month:"short",timeZone:"UTC"}),15,gray):"") +
    week.map(d=>rect(x,229+new Date(d.date).getUTCDay()*23,20,18,colors[tier(d.contributionCount)])).join("");
}).join("");
const legend = ["0","1","2–3","4–6","7+"].map((v,i)=>rect(523+i*81,412,15,15,colors[i],3)+label(545+i*81,425,v,15,gray)).join("");
const stack = [
  ["01","INTERFACE","React","TypeScript","Gemini Live"],
  ["02","SERVING","FastAPI","Python","Convex"],
  ["03","INFERENCE","PyTorch","YOLOv8","Google ADK"],
  ["04","OPERATIONS","Docker","GitHub Actions","Git"]
].map(([id,title,...items],i)=>{
  const x=34+i*229;
  return rect(x,531,205,161,"#142135",10)+label(x+15,562,id,15,mint,700)+label(x+47,562,title,16,gray,700)+
    items.map((t,j)=>label(x+15,600+31*j,t,18,white,500)).join("")+
    (i<3?path(`M${x+205} 611 h24 m-7 -5 l7 5 -7 5`,violet):"");
}).join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="730" viewBox="0 0 960 730" font-family="DejaVu Sans Mono,Menlo,monospace">
<title>GitHub activity and AI engineering stack</title>
<desc>${total} contributions across ${active} active day${active===1?"":"s"} in the last 26 calendar weeks. Updated ${days.at(-1)!.date}.</desc>
${rect(0,0,960,730,"#0b1321",18)}
${mesh}
${label(34,47,"@trustnotensor-wq",20,mint,700)}
${label(32,98,"AI engineering",38,white,700)}
${path("M34 145 H926 M34 463 H926",line)}
${label(34,185,"GITHUB ACTIVITY",19,white,700)}
${label(262,185,"26 WEEKS",16,mint,700)}
${label(705,185,"AS OF "+days.at(-1)!.date,16,gray)}
${label(32,267,String(total),53,mint,700)}
${label(34,296,total===1?"contribution":"contributions",17,gray)}
${label(34,346,String(active)+" active day"+(active===1?"":"s"),17)}
${label(34,378,peak+" peak / day",17)}
${["M","W","F"].map((d,i)=>label(236,267+i*46,d,15,gray)).join("")}
${grid}${legend}
${label(34,506,"TECH STACK",19,white,700)}
${stack}
</svg>\n`;
await Bun.write("dashboard.svg",svg);
console.log({total,active,peak,through:days.at(-1)!.date});
