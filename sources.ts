import { $ } from "bun";

export type Project = { host:"GitLab"|"GitHub"; name:string; languages:string[]; files:Map<string,string> };
const relevant = (path:string) => !/(^|\/)(node_modules|vendor|dist|build|\.venv|\.next|site-packages)\//.test(path) &&
  /(^|\/)(package\.json|pyproject\.toml|requirements[\w.-]*\.txt|Dockerfile(?:\..+)?|Pipfile|Cargo\.toml|go\.mod|bun\.lockb?|docker-compose\.ya?ml|compose\.ya?ml)$|^\.github\/workflows\/[^/]+\.ya?ml$/i.test(path);
const needsContent = (path:string) => /(?:package\.json|pyproject\.toml|requirements[\w.-]*\.txt|Pipfile|Cargo\.toml|go\.mod)$/i.test(path);
const request=async(url:string,opts:RequestInit={})=>{
  for(let attempt=0;attempt<3;attempt++){
    const r=await fetch(url,{...opts,signal:AbortSignal.timeout(30000)});
    if(r.ok)return r.json();
    const wait=Number(r.headers.get("retry-after")||3);
    if((r.status!==429&&r.status<500)||wait>60)throw Error("Source HTTP "+r.status+" at "+new URL(url).hostname);
    await Bun.sleep(wait*1000*(attempt+1));
  }
  throw Error("Source unavailable");
};
const lab=async(query:string)=>{
  const result=process.env.LOCAL_GLAB==="1"
    ? await $`glab api graphql -f ${"query="+query}`.quiet().json()
    : await request("https://gitlab.com/api/graphql",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query})});
  if(result.errors)throw Error(JSON.stringify(result.errors));
  return result.data;
};
const pages=async <T>(read:(after:string)=>Promise<{nodes:T[],pageInfo:{hasNextPage:boolean,endCursor:string}}>)=>{
  const all:T[]=[];let after="null";
  for(;;){
    const {nodes,pageInfo}=await read(after);
    all.push(...nodes);
    if(!pageInfo.hasNextPage)return all;
    const next=JSON.stringify(pageInfo.endCursor);
    if(next===after||!pageInfo.endCursor)throw Error("Missing page cursor");
    after=next;
  }
};
const page="pageInfo{hasNextPage endCursor}";
type LabRepo={path_with_namespace:string;visibility:string;default_branch:string;empty_repo:boolean};
const gitlab=async()=>{
  const projects:LabRepo[]=[];
  for(let n=1;;n++){
    const path="users/ksuryaremanan/projects?visibility=public&per_page=100&page="+n;
    const list=process.env.LOCAL_GLAB==="1"?await $`glab api ${path}`.quiet().json():await request("https://gitlab.com/api/v4/"+path);
    projects.push(...list);
    if(list.length<100)break;
  }
  const output:Project[]=[];
  for(const p of projects){
    if(p.visibility!=="public"||p.empty_repo||!p.default_branch)continue;
    const repo=async(fields:string)=>(await lab(`{project(fullPath:${JSON.stringify(p.path_with_namespace)}){repository{${fields}}}}`)).project.repository;
    const tree:{path:string}[]=[];
    const dirs=[""];
    while(dirs.length){
      const group=dirs.splice(0,8);
      const results=await repo(group.map((path,i)=>"t"+i+":tree(path:"+JSON.stringify(path)+"){trees(first:100){"+page+" nodes{path}} blobs(first:100){"+page+" nodes{path}}}").join(" "));
      for(const [i,path] of group.entries()){
        for(const kind of ["trees","blobs"]){
          const entries=await pages<{path:string}>(async after=>after==="null"?results["t"+i][kind]:(await repo("tree(path:"+JSON.stringify(path)+"){"+kind+"(first:100,after:"+after+"){"+page+" nodes{path}}}")).tree[kind]);
          if(kind==="blobs")tree.push(...entries);
          else for(const item of entries){
            if(!/(^|\/)(node_modules|vendor|dist|build|\.venv|venv|\.next|site-packages|__pycache__|\.git|\.ipynb_checkpoints|coverage|target|test_images|runs|images|labels|datasets|assets|\.cache)$/i.test(item.path))dirs.push(item.path);
          }
        }
      }
    }
    const files=new Map(tree.filter(f=>relevant(f.path)).map(f=>[f.path,""]));
    const paths=[...files.keys()].filter(needsContent);
    for(let i=0;i<paths.length;i+=10){
      const batch=paths.slice(i,i+10);
      const blobs=(await repo(`blobs(paths:${JSON.stringify(batch)}){nodes{path rawTextBlob}}`)).blobs.nodes;
      for(const path of batch){
        const text=blobs.find((b:{path:string})=>b.path===path)?.rawTextBlob;
        if(typeof text!=="string")throw Error("Missing manifest: "+p.path_with_namespace+"/"+path);
        files.set(path,text);
      }
    }
    output.push({host:"GitLab",name:p.path_with_namespace,languages:(await lab(`{project(fullPath:${JSON.stringify(p.path_with_namespace)}){languages{name}}}`)).project.languages.map((l:{name:string})=>l.name),files});
  }
  return output;
};
const github=async()=>{
  const api=(path:string)=>request("https://api.github.com/"+path,{headers:process.env.GH_TOKEN?{Authorization:"Bearer "+process.env.GH_TOKEN}:{}});
  const output:Project[]=[];
  for(let n=1;;n++){
    const list=await api("users/trustnotensor-wq/repos?type=owner&per_page=100&page="+n);
    for(const p of list){
      if(p.private||p.visibility!=="public")continue;
      const root="repos/"+p.full_name;
      const languages=Object.keys(await api(root+"/languages"));
      const files=new Map<string,string>();
      const scan=async(sha:string,prefix="")=>{
        const result=await api(root+"/git/trees/"+encodeURIComponent(sha)+"?recursive=1");
        const entries=result.truncated?(await api(root+"/git/trees/"+encodeURIComponent(sha))).tree:result.tree;
        for(const f of entries){
          const path=prefix+f.path;
          if(result.truncated&&f.type==="tree")await scan(f.sha,path+"/");
          if(f.type!=="blob"||!relevant(path))continue;
          files.set(path,needsContent(path)?Buffer.from((await api(root+"/git/blobs/"+f.sha)).content,"base64").toString():"");
        }
      };
      if(p.size||languages.length)await scan(p.default_branch);
      else if((await api(root+"/branches?per_page=1")).length)await scan(p.default_branch);
      else continue;
      output.push({host:"GitHub",name:p.full_name,languages,files});
    }
    if(list.length<100)break;
  }
  return output;
};
export const discover=async()=>{
  const [gl,gh]=await Promise.all([gitlab(),github()]);
  if(!gl.length||!gh.length)throw Error("Incomplete project inventory");
  return [...gl,...gh];
};
if(import.meta.main)for(const p of await discover())console.log(p.name,p.languages.join(","),[...p.files.keys()].join(","));
