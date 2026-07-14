const seedAppointments = [
  {id:1,patient:"Мария Соколова",phone:"+7 917 440-18-22",service:"Имплантология",doctor:"Доктор Хасун",date:todayISO(),time:"09:30",status:"pending",note:"Консультация по Straumann"},
  {id:2,patient:"Ильдар Каримов",phone:"+7 927 110-34-09",service:"Терапия",doctor:"Доктор Алиева",date:todayISO(),time:"11:00",status:"confirmed",note:"Боль в зубе"},
  {id:3,patient:"Анна Лебедева",phone:"+7 987 223-71-55",service:"Ортодонтия",doctor:"Доктор Каримов",date:todayISO(),time:"13:30",status:"confirmed",note:"Повторный приём"},
  {id:4,patient:"Руслан Мухин",phone:"+7 960 080-92-10",service:"Протезирование",doctor:"Доктор Хасун",date:todayISO(),time:"16:00",status:"pending",note:"Коронка"},
  {id:5,patient:"Елена Фёдорова",phone:"+7 905 320-66-12",service:"Хирургия",doctor:"Доктор Хасун",date:addDaysISO(1),time:"10:00",status:"confirmed",note:"Удаление зуба"},
  {id:6,patient:"Тимур Аббасов",phone:"+7 917 200-11-04",service:"Имплантология",doctor:"Доктор Хасун",date:addDaysISO(2),time:"14:00",status:"confirmed",note:"Установка Osstem"}
];

function todayISO(){return new Date().toISOString().slice(0,10)}
function addDaysISO(n){const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)}

let appointments = JSON.parse(localStorage.getItem("clinicflow_appointments")) || seedAppointments;
let currentRole = "admin";
let notifications = [
  {title:"Новая запись",text:"Мария Соколова — имплантология, 09:30"},
  {title:"Ожидает подтверждения",text:"Руслан Мухин — сегодня в 16:00"},
  {title:"Напоминание",text:"Через 30 минут приём Ильдара Каримова"}
];

const statusLabels={pending:"Ожидает",confirmed:"Подтверждена",cancelled:"Отменена",completed:"Завершена"};
const views=document.querySelectorAll(".view");
const menuItems=document.querySelectorAll(".menu-item");
const toast=document.getElementById("toast");

function save(){localStorage.setItem("clinicflow_appointments",JSON.stringify(appointments))}
function showToast(text){toast.textContent=text;toast.classList.add("show");setTimeout(()=>toast.classList.remove("show"),2600)}

function setView(id){
  views.forEach(v=>v.classList.toggle("active",v.id===id));
  menuItems.forEach(b=>b.classList.toggle("active",b.dataset.view===id));
  document.getElementById("pageTitle").textContent=document.querySelector(`[data-view="${id}"]`)?.textContent || "ClinicFlow";
  if(id==="appointments") renderAppointments();
  if(id==="calendar") renderCalendar();
  if(id==="patients") renderPatients();
}

menuItems.forEach(b=>b.addEventListener("click",()=>{setView(b.dataset.view);document.querySelector(".sidebar").classList.remove("show")}));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.go)));

document.querySelectorAll(".role-btn").forEach(btn=>btn.addEventListener("click",()=>{
  currentRole=btn.dataset.role;
  document.body.dataset.role=currentRole;
  document.querySelectorAll(".role-btn").forEach(b=>b.classList.toggle("active",b===btn));
  document.getElementById("profileName").textContent=currentRole==="admin"?"Администратор":"Доктор Хасун";
  document.getElementById("profileRole").textContent=currentRole==="admin"?"Главный аккаунт":"Стоматолог-имплантолог";
  if(currentRole==="doctor" && document.querySelector(".view.active").id==="patients") setView("dashboard");
  renderAll();
}));

function filteredByRole(items){
  return currentRole==="doctor" ? items.filter(a=>a.doctor==="Доктор Хасун") : items;
}

function updateStats(){
  const today=filteredByRole(appointments.filter(a=>a.date===todayISO()));
  document.getElementById("statToday").textContent=today.length;
  document.getElementById("statPending").textContent=today.filter(a=>a.status==="pending").length;
  document.getElementById("statConfirmed").textContent=today.filter(a=>a.status==="confirmed").length;
  document.getElementById("statNewPatients").textContent=new Set(appointments.slice(-5).map(a=>a.phone)).size;
}

function appointmentCard(a){
  return `<article class="appointment-card">
    <div class="appointment-time">${a.time}</div>
    <div class="appointment-main"><strong>${a.patient}</strong><span>${a.service} · ${a.doctor}</span></div>
    <div class="appointment-actions">
      <span class="badge ${a.status}">${statusLabels[a.status]}</span>
      ${a.status==="pending"?`<button class="mini-btn confirm" onclick="setStatus(${a.id},'confirmed')">Подтвердить</button>`:""}
      ${!["cancelled","completed"].includes(a.status)?`<button class="mini-btn reschedule" onclick="reschedule(${a.id})">Перенести</button><button class="mini-btn cancel" onclick="setStatus(${a.id},'cancelled')">Отменить</button>`:""}
      <button class="mini-btn details" onclick="openDetails(${a.id})">Открыть</button>
    </div>
  </article>`;
}

function renderDashboard(){
  updateStats();
  const today=filteredByRole(appointments.filter(a=>a.date===todayISO()).sort((a,b)=>a.time.localeCompare(b.time)));
  document.getElementById("todayAppointments").innerHTML=today.length?today.map(appointmentCard).join(""):`<p class="empty">На сегодня записей нет.</p>`;
  document.getElementById("alertsList").innerHTML=notifications.slice(0,4).map(n=>`<div class="alert-item"><strong>${n.title}</strong><span>${n.text}</span></div>`).join("");
}

window.setStatus=function(id,status){
  const a=appointments.find(x=>x.id===id); if(!a)return;
  a.status=status; save(); renderAll();
  const action=status==="confirmed"?"подтверждена":status==="cancelled"?"отменена":"обновлена";
  notifications.unshift({title:`Запись ${action}`,text:`${a.patient} — ${a.date} в ${a.time}`});
  renderNotifications();
  showToast(`Запись ${action}`);
}

window.reschedule=function(id){
  const a=appointments.find(x=>x.id===id); if(!a)return;
  const newTime=prompt("Введите новое время (например 15:30):",a.time);
  if(newTime){a.time=newTime;save();renderAll();notifications.unshift({title:"Запись перенесена",text:`${a.patient} — новое время ${newTime}`});renderNotifications();showToast("Время записи изменено")}
}

window.openDetails=function(id){
  const a=appointments.find(x=>x.id===id);if(!a)return;
  document.getElementById("detailPatient").textContent=a.patient;
  document.getElementById("detailsContent").innerHTML=`
    <div class="detail-grid">
      <div class="detail-box"><span>Телефон</span><strong>${a.phone}</strong></div>
      <div class="detail-box"><span>Статус</span><strong>${statusLabels[a.status]}</strong></div>
      <div class="detail-box"><span>Услуга</span><strong>${a.service}</strong></div>
      <div class="detail-box"><span>Врач</span><strong>${a.doctor}</strong></div>
      <div class="detail-box"><span>Дата</span><strong>${a.date}</strong></div>
      <div class="detail-box"><span>Время</span><strong>${a.time}</strong></div>
      <div class="detail-box full"><span>Комментарий</span><strong>${a.note||"Нет комментария"}</strong></div>
    </div>
    <div class="form-actions" style="margin-top:20px">
      <button class="secondary-btn" onclick="setStatus(${a.id},'cancelled');closeDetails()">Отменить запись</button>
      <button class="primary-btn" onclick="setStatus(${a.id},'confirmed');closeDetails()">Подтвердить</button>
    </div>`;
  document.getElementById("detailsModal").classList.add("show");
}
window.closeDetails=()=>document.getElementById("detailsModal").classList.remove("show");

function renderAppointments(){
  const q=document.getElementById("appointmentSearch").value.toLowerCase();
  const status=document.getElementById("statusFilter").value;
  const doctor=document.getElementById("doctorFilter").value;
  let rows=filteredByRole(appointments).filter(a=>{
    const hit=[a.patient,a.phone,a.service].join(" ").toLowerCase().includes(q);
    return hit&&(status==="all"||a.status===status)&&(doctor==="all"||a.doctor===doctor);
  }).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  document.getElementById("appointmentsTable").innerHTML=`<table>
    <thead><tr><th>Дата</th><th>Время</th><th>Пациент</th><th>Услуга</th><th>Врач</th><th>Статус</th><th>Действия</th></tr></thead>
    <tbody>${rows.map(a=>`<tr><td>${a.date}</td><td>${a.time}</td><td><strong>${a.patient}</strong><br><small>${a.phone}</small></td><td>${a.service}</td><td>${a.doctor}</td><td><span class="badge ${a.status}">${statusLabels[a.status]}</span></td><td><div class="row-actions"><button class="mini-btn details" onclick="openDetails(${a.id})">Открыть</button>${a.status==="pending"?`<button class="mini-btn confirm" onclick="setStatus(${a.id},'confirmed')">✓</button>`:""}<button class="mini-btn cancel" onclick="setStatus(${a.id},'cancelled')">✕</button></div></td></tr>`).join("")}</tbody>
  </table>`;
}

["appointmentSearch","statusFilter","doctorFilter"].forEach(id=>document.getElementById(id)?.addEventListener("input",renderAppointments));

function renderCalendar(){
  const days=["Вс","Пн","Вт","Ср","Чт","Пт","Сб"];
  let html="";
  for(let i=0;i<7;i++){
    const d=new Date();d.setDate(d.getDate()+i);const iso=d.toISOString().slice(0,10);
    const events=filteredByRole(appointments.filter(a=>a.date===iso).sort((a,b)=>a.time.localeCompare(b.time)));
    html+=`<div class="day-column"><h3>${days[d.getDay()]}, ${d.toLocaleDateString("ru-RU",{day:"numeric",month:"short"})}</h3>${events.map(a=>`<div class="calendar-event"><strong>${a.time} · ${a.patient}</strong><span>${a.service}</span><span>${a.doctor}</span></div>`).join("")||"<span class='panel-kicker'>Свободно</span>"}</div>`;
  }
  document.getElementById("weekCalendar").innerHTML=html;
}

function renderPatients(){
  const map={};
  appointments.forEach(a=>{map[a.phone]=map[a.phone]||{name:a.patient,phone:a.phone,count:0,last:a.date,services:new Set()};map[a.phone].count++;map[a.phone].services.add(a.service);if(a.date>map[a.phone].last)map[a.phone].last=a.date});
  document.getElementById("patientsList").innerHTML=Object.values(map).map(p=>`<article class="patient-card"><strong>${p.name}</strong><span>${p.phone}</span><span>Записей: ${p.count}</span><span>Услуги: ${[...p.services].join(", ")}</span><span>Последняя запись: ${p.last}</span></article>`).join("");
}

document.getElementById("newAppointmentBtn").addEventListener("click",()=>{
  const d=new Date();d.setDate(d.getDate()+1);
  document.querySelector('#appointmentForm [name="date"]').value=d.toISOString().slice(0,10);
  document.getElementById("appointmentModal").classList.add("show");
});
document.querySelectorAll(".close-modal").forEach(b=>b.addEventListener("click",()=>document.getElementById("appointmentModal").classList.remove("show")));
document.querySelectorAll(".close-details").forEach(b=>b.addEventListener("click",closeDetails));
document.getElementById("appointmentForm").addEventListener("submit",e=>{
  e.preventDefault();const f=new FormData(e.target);
  appointments.push({id:Date.now(),patient:f.get("patient"),phone:f.get("phone"),service:f.get("service"),doctor:f.get("doctor"),date:f.get("date"),time:f.get("time"),note:f.get("note"),status:"pending"});
  save();e.target.reset();document.getElementById("appointmentModal").classList.remove("show");
  notifications.unshift({title:"Новая запись создана",text:`${f.get("patient")} — ${f.get("date")} в ${f.get("time")}`});renderAll();renderNotifications();showToast("Новая запись добавлена");
});

function renderNotifications(){
  document.getElementById("notificationCount").textContent=notifications.length;
  document.getElementById("notificationItems").innerHTML=notifications.length?notifications.map(n=>`<div class="notification-item"><strong>${n.title}</strong><span>${n.text}</span></div>`).join(""):"<p>Новых уведомлений нет.</p>";
}
document.getElementById("notifyBtn").addEventListener("click",()=>document.getElementById("notificationPanel").classList.toggle("show"));
document.getElementById("clearNotifications").addEventListener("click",()=>{notifications=[];renderNotifications()});
document.getElementById("mobileMenu").addEventListener("click",()=>document.querySelector(".sidebar").classList.toggle("show"));

function renderAll(){renderDashboard();renderAppointments();renderCalendar();renderPatients()}
document.getElementById("todayLabel").textContent=new Date().toLocaleDateString("ru-RU",{weekday:"long",day:"numeric",month:"long"});
renderNotifications();renderAll();

if("serviceWorker" in navigator){navigator.serviceWorker.register("service-worker.js").catch(()=>{})}
