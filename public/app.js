const $ = id => document.getElementById(id);
const fmt = n => Number(n || 0).toLocaleString("en-IN");
function esc(s){return String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function load(){
  try{
    const res=await fetch("/api/data"); const data=await res.json();
    const players=data.players||[];
    $("total").textContent=players.length;
    $("g1count").textContent=players.filter(p=>p.group==="Group 1").length+" / 4";
    $("g2count").textContent=players.filter(p=>p.group==="Group 2").length+" / 4";
    $("leaderboard").innerHTML=players.length?players.map((p,i)=>`<tr><td class="rank">#${i+1}</td><td>${esc(p.name)}</td><td>${esc(p.uid)}</td><td>${esc(p.group)}</td><td class="glory">${fmt(p.glory)}</td></tr>`).join(""):'<tr><td colspan="5" class="empty">এখনও Player যোগ হয়নি। Admin CSV Upload করো।</td></tr>';
    for(const [group,id] of [["Group 1","group1"],["Group 2","group2"]]){
      const list=players.filter(p=>p.group===group).sort((a,b)=>b.glory-a.glory);
      $(id).innerHTML=list.length?list.map(p=>`<div class="player"><div><strong>${esc(p.name)}</strong><small>UID: ${esc(p.uid)}</small></div><b>${fmt(p.glory)}</b></div>`).join(""):'<p class="empty">No players yet</p>';
    }
    const history=data.history||[];
    $("history").innerHTML=history.length?history.slice(0,12).map(h=>`<div class="history-row"><div><strong>${esc(h.name)}</strong><br><small>${esc(h.group)} • ${new Date(h.at).toLocaleString()}</small></div><div class="glory">${fmt(h.glory)}${h.change===null?"":` (${h.change>=0?"+":""}${fmt(h.change)})`}</div></div>`).join(""):'<p class="empty">কোনো History নেই।</p>';
  }catch(e){$("message").textContent="Server-এর সঙ্গে যোগাযোগ করা যাচ্ছে না।";}
}
$("refresh").addEventListener("click",load);
$("uploadForm").addEventListener("submit",async e=>{
  e.preventDefault(); $("message").textContent="Uploading...";
  const fd=new FormData(); fd.append("file",$("csvFile").files[0]);
  try{
    const res=await fetch("/api/upload",{method:"POST",headers:{"x-admin-key":$("adminKey").value},body:fd});
    const result=await res.json();
    if(!res.ok) throw new Error(result.error||"Upload failed");
    $("message").textContent=`সফল! ${result.updated} জন Player-এর Glory আপডেট হয়েছে।`;
    $("csvFile").value=""; await load();
  }catch(err){$("message").textContent=err.message;}
});
load();
setInterval(load,60000);