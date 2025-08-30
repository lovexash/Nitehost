
// Nitehost Fake Status – zero-dependency simulator
const servicesEl = document.getElementById('services');
const announcementsEl = document.getElementById('announcements');
const noIncidentsEl = document.getElementById('noIncidents');

const overallDot = document.getElementById('overallDot');
const overallText = document.getElementById('overallText');
const uptime24 = document.getElementById('uptime24');
const latencyGlobal = document.getElementById('latencyGlobal');
const players = document.getElementById('players');
const incidentsCount = document.getElementById('incidentsCount');

const adminBtn = document.getElementById('adminBtn');
const adminPanel = document.getElementById('adminPanel');
const refreshBtn = document.getElementById('refreshBtn');

const serviceSelect = document.getElementById('serviceSelect');
const newStatus = document.getElementById('newStatus');
const applyStatus = document.getElementById('applyStatus');

const incidentTitle = document.getElementById('incidentTitle');
const incidentImpact = document.getElementById('incidentImpact');
const incidentBody = document.getElementById('incidentBody');
const postIncident = document.getElementById('postIncident');
const clearIncidents = document.getElementById('clearIncidents');
const simulateSpike = document.getElementById('simulateSpike');
const simNote = document.getElementById('simNote');
const webhook = document.getElementById('webhook');
const sendWebhook = document.getElementById('sendWebhook');

const STATUS_META = {
  operational: { label: "Operational", dot: "dot-good" },
  degraded: { label: "Degraded", dot: "dot-warn" },
  partial: { label: "Partial Outage", dot: "dot-warn" },
  major: { label: "Major Outage", dot: "dot-bad" },
  maintenance: { label: "Maintenance", dot: "dot-warn" }
};

let state = JSON.parse(localStorage.getItem("nitehost-state") || "null") || {
  services: [
    { id:"login", name:"Login & Auth", status:"operational", meta:"OAuth, Epic ID" },
    { id:"matchmaking", name:"Matchmaking", status:"operational", meta:"Queues, parties" },
    { id:"friends", name:"Friends & Social", status:"operational", meta:"Presence, invites" },
    { id:"lobby", name:"Lobby", status:"operational", meta:"Parties, ready check" },
    { id:"store", name:"Item Shop", status:"operational", meta:"Purchases, V-Bucks" },
    { id:"inventory", name:"Profiles & Inventory", status:"operational", meta:"Cosmetics, loadouts" },
    { id:"game", name:"Game Servers", status:"operational", meta:"Realms, region pools" },
    { id:"voice", name:"Voice Chat", status:"operational", meta:"Vivox" }
  ],
  incidents: [],
  latency: 36,
  players: 1204512,
  uptime24: 100
};

// Render helpers
function statusDot(cls){ const span = document.createElement('span'); span.className = "status-dot " + cls; return span; }
function serviceRow(svc){
  const meta = STATUS_META[svc.status];
  const row = document.createElement('div');
  row.className = "service";
  row.dataset.id = svc.id;

  const left = document.createElement('div');
  left.appendChild(statusDot(meta.dot));
  const name = document.createElement('span');
  name.className = "name";
  name.textContent = svc.name;
  left.appendChild(name);
  const sub = document.createElement('div');
  sub.className = "meta";
  sub.textContent = svc.meta;
  left.appendChild(sub);

  const right = document.createElement('div');
  right.className = "meta";
  right.textContent = meta.label;

  row.appendChild(left);
  row.appendChild(right);
  return row;
}

function render(){
  servicesEl.innerHTML = "";
  state.services.forEach(s => servicesEl.appendChild(serviceRow(s)));

  // overall
  const worst = state.services.reduce((acc, s)=>{
    const order = ["operational","maintenance","degraded","partial","major"]; // simple severity sort
    return order.indexOf(s.status) > order.indexOf(acc) ? s.status : acc;
  }, "operational");
  const meta = STATUS_META[worst];
  overallDot.className = "status-dot " + meta.dot;
  overallText.textContent = (worst==="operational" ? "All Systems Operational" : ("System Status: " + meta.label));

  // KPIs
  latencyGlobal.textContent = `${state.latency} ms`;
  players.textContent = state.players.toLocaleString();
  incidentsCount.textContent = state.incidents.length;
  uptime24.textContent = `${state.uptime24}%`;

  // announcements
  announcementsEl.querySelectorAll(".dyn").forEach(n => n.remove());
  if(state.incidents.length === 0){
    noIncidentsEl.style.display = "";
  } else {
    noIncidentsEl.style.display = "none";
    state.incidents.slice().reverse().forEach(inc => {
      const box = document.createElement('div');
      box.className = "incident dyn" + (inc.impact === "critical" ? " critical" : "");
      box.innerHTML = `<strong>${inc.title}</strong>
        <div class="small">${new Date(inc.ts).toLocaleString()} • Impact: ${inc.impact}</div>
        <div>${inc.body}</div>`;
      announcementsEl.appendChild(box);
    });
  }

  // admin select
  serviceSelect.innerHTML = "";
  state.services.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id; opt.textContent = `${s.name} (${STATUS_META[s.status].label})`;
    serviceSelect.appendChild(opt);
  });

  localStorage.setItem("nitehost-state", JSON.stringify(state));
}

// Admin toggles
adminBtn.addEventListener('click', () => {
  const current = adminBtn.getAttribute('aria-pressed') === 'true';
  adminBtn.setAttribute('aria-pressed', String(!current));
  adminPanel.style.display = current ? "none" : "";
});

applyStatus.addEventListener('click', () => {
  const id = serviceSelect.value;
  const st = newStatus.value;
  const svc = state.services.find(s => s.id === id);
  if(svc){ svc.status = st; render(); }
});

postIncident.addEventListener('click', () => {
  const inc = {
    id: Math.random().toString(36).slice(2),
    title: incidentTitle.value || "Unspecified Incident",
    impact: incidentImpact.value,
    body: incidentBody.value || "Investigating...",
    ts: Date.now()
  };
  state.incidents.push(inc);
  render();
});

clearIncidents.addEventListener('click', () => {
  state.incidents = [];
  render();
});

simulateSpike.addEventListener('click', () => {
  const spike = 60 + Math.floor(Math.random()*120);
  state.latency = spike;
  state.players = Math.max(300000, state.players - Math.floor(Math.random()*80000));
  state.uptime24 = Math.max(85, 100 - Math.floor(Math.random()*15));
  simNote.textContent = `Simulated latency spike to ${spike} ms for ~5 minutes (visual only).`;
  setTimeout(() => { state.latency = 36; state.players = 1204512; state.uptime24 = 100; render(); simNote.textContent = ""; }, 300000);
  render();
});

refreshBtn.addEventListener('click', () => {
  // tiny random walk
  state.latency = Math.max(20, Math.min(160, state.latency + (Math.random() < .5 ? -1 : 1) * Math.floor(Math.random()*6)));
  state.players = Math.max(250000, Math.min(2500000, state.players + (Math.random() < .5 ? -1 : 1) * Math.floor(Math.random()*30000)));
  render();
});

sendWebhook.addEventListener('click', async () => {
  const url = webhook.value.trim();
  if(!url) return alert("Paste a Discord webhook URL first.");
  const payload = {
    username: "Nitehost Status",
    embeds: [{
      title: incidentTitle.value || "Unspecified Incident",
      description: incidentBody.value || "Investigating...",
      color: incidentImpact.value === "critical" ? 0xED4545 : incidentImpact.value === "major" ? 0xF59E0B : 0x22C55E,
      footer: { text: "Simulated by Nitehost • " + new Date().toLocaleString() }
    }]
  };
  try{
    const res = await fetch(url, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(payload)});
    if(res.ok){ alert("Webhook sent!"); } else { alert("Webhook failed: " + res.status); }
  }catch(e){
    alert("Webhook error: " + e.message);
  }
});

// Boot
render();
