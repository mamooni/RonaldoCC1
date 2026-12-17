(function(){
"use strict";var root=document.getElementById("ticketList");if(!root)return;
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function date(v){return v?new Date(Number(v)*1000).toLocaleString():"";}
function load(){fetch("api/support/tickets",{credentials:"same-origin"}).then(function(r){if(!r.ok)throw new Error("Could not load your tickets.");return r.json();}).then(function(data){
var tickets=data.tickets||[];if(!tickets.length){root.textContent="You have not opened a support ticket yet.";return;}
root.innerHTML=tickets.map(function(t){return '<article class="ticket-card"><h2>Ticket #'+esc(t.id)+' — '+esc(t.subject)+'</h2><p>Status: <strong>'+esc(t.status)+'</strong> · Updated '+esc(date(t.updated_at))+'</p>'+(t.replies||[]).map(function(r){return '<div class="ticket-reply '+esc(r.sender_role)+'"><strong>'+ (r.sender_role==="admin"?"Northlight Support":"You")+'</strong><small> · '+esc(date(r.created_at))+'</small><p>'+esc(r.message).replace(/\n/g,"<br>")+'</p></div>';}).join("")+'<form data-reply="'+esc(t.id)+'"><textarea name="message" rows="3" minlength="2" maxlength="8000" required placeholder="Write a reply…"></textarea><p><button type="submit">Send reply</button></p></form></article>';}).join("");
}).catch(function(e){root.textContent=e.message;});}
root.addEventListener("submit",function(e){var f=e.target.closest("form[data-reply]");if(!f)return;e.preventDefault();var b=f.querySelector("button");b.disabled=true;fetch("api/support/reply",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({ticket_id:Number(f.getAttribute("data-reply")),message:f.message.value.trim()})}).then(function(r){return r.json().catch(function(){return {};}).then(function(x){if(!r.ok)throw new Error(x.error||"Reply failed.");});}).then(load).catch(function(err){alert(err.message);b.disabled=false;});});
load();
})();