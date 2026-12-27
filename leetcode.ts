const response=await fetch("https://leetcode.com/graphql/",{
 method:"POST",headers:{"Content-Type":"application/json",Referer:"https://leetcode.com/u/ksuryaremanan/"},
 body:JSON.stringify({query:'{matchedUser(username:"ksuryaremanan"){username submitStatsGlobal{acSubmissionNum{difficulty count}} userCalendar{submissionCalendar}}}'}),
 signal:AbortSignal.timeout(20000)
});
if(!response.ok)throw Error("LeetCode HTTP "+response.status);
const user=(await response.json()).data?.matchedUser;
if(user?.username!=="ksuryaremanan")throw Error("LeetCode profile unavailable");
const counts:Record<string,number>=Object.fromEntries(user.submitStatsGlobal.acSubmissionNum.map(({difficulty,count}:{difficulty:string;count:number})=>[difficulty,count]));
if(counts.All!==counts.Easy+counts.Medium+counts.Hard||!counts.All)throw Error("Incomplete totals");
const calendar=JSON.parse(user.userCalendar.submissionCalendar);
const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kolkata"}).format(new Date());
const days=Array.from({length:28},(_,i)=>{const t=Date.parse(today)/1000-(27-i)*86400;return Number(calendar[t]??0)});
export const stats={today,counts,days};
if(import.meta.main)console.log(stats);
