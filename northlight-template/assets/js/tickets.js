(function () {
"use strict";
var form=document.getElementById("ticketForm"); if(!form)return;
var note=document.getElementById("ticketNote"),button=document.getElementById("ticketSubmit");
form.addEventListener("submit",function(e){
 e.preventDefault(); var subject=document.getElementById("ticketSubject").value.trim(),message=document.getElementById("ticketMessage").value.trim();
 if(!subject||message.length<10){note.textContent="Add a subject and a message of at least 10 characters.";return;}
 button.disabled=true;button.textContent="Sending…";note.textContent="";
 fetch("api/support/tickets",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({subject:subject,message:message})})
 .then(function(r){return r.json().catch(function(){return {};}).then(function(b){if(!r.ok)throw new Error(b.error||"Could not submit your ticket.");return b;});})
 .then(function(b){form.reset();note.textContent="Ticket #"+b.ticket_id+" has been sent to support. You can follow replies in My support tickets.";})
 .catch(function(err){note.textContent=err.message||"Could not reach support. Please try again.";})
 .then(function(){button.disabled=false;button.textContent="Send ticket";});
});
})();