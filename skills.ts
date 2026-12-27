const get = async (url:string) => {
  const r=await fetch(url,{headers:process.env.GH_TOKEN?{Authorization:"Bearer "+process.env.GH_TOKEN}:{},signal:AbortSignal.timeout(18000)});
  if(r.status===429){await Bun.sleep(61000);const retry=await fetch(url);if(retry.ok)return retry.json()}
  if (!r.ok) throw Error(`${r.status}: ${url}`);
  return r.json();
};
// Verified GitLab baseline. New public GitHub projects are discovered daily.
const legacy = [
  {name:"ship-fast",languages:["TypeScript","JavaScript","TSX","CSS","HTML"],deps:["Convex"]},
  {name:"S.A.G.E",languages:["Python","Dockerfile","Shell"],deps:["FastAPI","Docker"]},
  {name:"BatteryForgeAI",languages:["JavaScript","Python","Dockerfile","HTML","CSS"],deps:["Google ADK","Docker"]},
  {name:"Damaged-Car-parts-prediction-using-YOLOv8",languages:["Jupyter Notebook","Python"],deps:["React","FastAPI","YOLOv8"]}
];
const gh="https://api.github.com";
const hub=await get(gh+"/users/trustnotensor-wq/repos?type=owner&sort=pushed&per_page=100");
type Repo={name:string;size:number;fork:boolean;archived:boolean};
const repos=hub.filter((p:Repo)=>p.size>0&&!legacy.some(old=>old.name.toLowerCase()===p.name.toLowerCase())&&!p.fork&&!p.archived&&p.name!=="trustnotensor-wq")
  .map((p:Repo)=>gh+"/repos/trustnotensor-wq/"+encodeURIComponent(p.name)).slice(0,20);
const tools:Record<string,string>={react:"React",next:"Next.js",fastapi:"FastAPI",torch:"PyTorch",tensorflow:"TensorFlow",convex:"Convex",langchain:"LangChain",langgraph:"LangGraph","google-adk":"Google ADK",ultralytics:"Ultralytics",transformers:"Transformers","scikit-learn":"scikit-learn",pandas:"pandas",numpy:"NumPy",flask:"Flask",express:"Express",vite:"Vite","@google/genai":"Google GenAI","google-genai":"Google GenAI",openai:"OpenAI SDK",pydantic:"Pydantic",streamlit:"Streamlit",django:"Django",tailwindcss:"Tailwind CSS",supabase:"Supabase","@supabase/supabase-js":"Supabase"};
const inspect=async (root:string)=>{
  const languages=Object.keys(await get(root+"/languages")).filter(l=>/^[a-zA-Z0-9+#. -]{1,24}$/.test(l));
  const files=async(dir:string):Promise<string[]>=>{
    const entries=await get(root+"/contents/"+dir);
    const results:string[]=[];
    for(const entry of entries){
      if (!dir && /^(backend|frontend|server|client|frontend-next|api)$/.test(entry.name)&&["tree","dir"].includes(entry.type)) results.push(...await files(entry.name));
      if (/^(package.json|pyproject.toml|requirements.txt|Dockerfile)$/.test(entry.name)&&["blob","file"].includes(entry.type)) results.push(entry.path);
    }
    return results;
  };
  const deps=new Set<string>();
  for(const name of await files("")){
    if(name.endsWith("Dockerfile")){deps.add("Docker");continue}
    const source=Buffer.from((await get(root+"/contents/"+name)).content,"base64").toString();
    const names:string[]=name.endsWith(".json")?Object.keys(JSON.parse(source).dependencies??{}):
      [...source.matchAll(/(?:^|["'])\s*([\w.-]+)(?=[\[<>=~!;\s"']|$)/gm)].map(m=>m[1].toLowerCase());
    for(const dep of names) if(Object.hasOwn(tools,dep)) deps.add(tools[dep]);
  }
  return {languages,deps:[...deps]};
};
const data:Awaited<ReturnType<typeof inspect>>[]=[];
for(let i=0;i<repos.length;i+=2) data.push(...await Promise.all(repos.slice(i,i+2).map(inspect)));
data.push(...legacy);
const rank=(values:string[])=>[...new Set(values)].map(name=>({name,count:values.filter(v=>v===name).length})).sort((a,b)=>b.count-a.count).slice(0,6);
export const skills={projects:data.length,languages:rank(data.flatMap(p=>p.languages.filter(l=>l!=="Dockerfile"&&l!=="TSX"&&l!=="Jupyter Notebook"))),tools:rank(data.flatMap(p=>p.deps))};
if(!skills.projects||!skills.languages.length||!skills.tools.length)throw Error("Missing project data");
if(import.meta.main)console.log(skills);
