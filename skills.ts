import type { Project } from "./sources";

const catalog:Record<string,string>={
  react:"React",next:"Next.js",fastapi:"FastAPI",torch:"PyTorch",tensorflow:"TensorFlow",convex:"Convex",langchain:"LangChain",langgraph:"LangGraph","google-adk":"Google ADK",ultralytics:"Ultralytics",transformers:"Transformers","scikit-learn":"scikit-learn",pandas:"pandas",numpy:"NumPy",flask:"Flask",express:"Express",vite:"Vite","@google/genai":"Google GenAI","google-genai":"Google GenAI",openai:"OpenAI SDK",pydantic:"Pydantic",streamlit:"Streamlit",django:"Django",tailwindcss:"Tailwind CSS",supabase:"Supabase","@supabase/supabase-js":"Supabase",anthropic:"Anthropic SDK",chromadb:"Chroma",spacy:"spaCy",nltk:"NLTK",scipy:"SciPy",playwright:"Playwright",pytest:"pytest","@tanstack/ai":"TanStack AI","@forge/api":"Forge",vue:"Vue",svelte:"Svelte",vitest:"Vitest",redis:"Redis",prisma:"Prisma",zod:"Zod",gradio:"Gradio",polars:"Polars",xgboost:"XGBoost",llamaindex:"LlamaIndex","llama-index":"LlamaIndex",ollama:"Ollama"
};
const analyze=(p:Project)=>{
  const langs=new Set(p.languages.map(l=>l==="TSX"?"TypeScript":l==="Jupyter Notebook"?"Jupyter":l).filter(l=>l!=="Dockerfile"));
  const tools=new Set<string>();
  for(const [file,source] of p.files){
    const base=file.split("/").at(-1)!;
    if(/^(Dockerfile|(?:docker-)?compose\.ya?ml)/i.test(base))tools.add("Docker");
    if(file.startsWith(".github/workflows/"))tools.add("GitHub Actions");
    if(base.startsWith("bun.lock"))tools.add("Bun");
    if(base==="Cargo.toml")langs.add("Rust");
    if(base==="go.mod")langs.add("Go");
    let deps:string[]=[];
    if(base==="package.json"){
      const pkg=JSON.parse(source);
      deps=Object.keys({...pkg.dependencies,...pkg.devDependencies});
    }else if(base==="pyproject.toml"||base==="Pipfile"){
      const toml=Bun.TOML.parse(source) as any;
      deps=[...(toml.project?.dependencies??[]),...Object.keys(toml.tool?.poetry?.dependencies??{}),...Object.keys(toml.packages??{})];
    }else if(base.startsWith("requirements"))deps=source.split("\n");
    for(const spec of deps){
      const key=spec.trim().toLowerCase().match(/^[@\w./-]+/)?.[0];
      if(key&&Object.hasOwn(catalog,key))tools.add(catalog[key]);
    }
  }
  return {langs,tools};
};
export const summarize=(projects:Project[])=>{
  const result=projects.map(analyze);
  const rank=(key:"langs"|"tools")=>{
    const counts=new Map<string,number>();
    for(const p of result)for(const name of p[key])counts.set(name,(counts.get(name)??0)+1);
    return [...counts].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  };
  return {projects:projects.length,gitlab:projects.filter(p=>p.host==="GitLab").length,github:projects.filter(p=>p.host==="GitHub").length,languages:rank("langs"),tools:rank("tools")};
};
