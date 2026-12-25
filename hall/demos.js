/* The live demos inside the project pages. */
{
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));

/* ---------- AVL tree ---------- */
const H=n=>n?n.h:0;
class AVL{
  constructor(){this.root=null;this.size=0}
  fix(n){n.h=1+Math.max(H(n.l),H(n.r));return n}
  right(y){const x=y.l;y.l=x.r;x.r=y;this.fix(y);return this.fix(x)}
  left(x){const y=x.r;x.r=y.l;y.l=x;this.fix(x);return this.fix(y)}
  put(k,n=this.root,top=true){
    let r;
    if(!n){this.size++;r={k,l:null,r:null,h:1}}
    else if(k===n.k)r=n;
    else{
      if(k<n.k)n.l=this.put(k,n.l,false);else n.r=this.put(k,n.r,false);
      this.fix(n);const b=H(n.l)-H(n.r);r=n;
      if(b>1){if(H(n.l.l)<H(n.l.r))n.l=this.left(n.l);r=this.right(n)}
      else if(b<-1){if(H(n.r.r)<H(n.r.l))n.r=this.right(n.r);r=this.left(n)}
    }
    if(top)this.root=r;return r}
  walk(f,n=this.root,d=0,p=null){if(!n)return;this.walk(f,n.l,d+1,n);f(n,d,p);this.walk(f,n.r,d+1,n)}
  path(k){const a=[];let n=this.root;while(n){a.push(n.k);if(k===n.k)break;n=k<n.k?n.l:n.r}return a}
}

/* ---------- SkyBook: the race for the last seat ---------- */
const RACE={safe:{steps:[['A','D','UPDATE if > 0'],['B','D','UPDATE if > 0'],['D','A','1 row changed'],['D','B','0 rows changed']],seats:[[0,'1 seat'],[1,'0 seats']],end:['200 Confirmed','409 No seats left'],
  say:'One seat, one ticket. The second customer gets a clear answer instead of a double booking.'},
 naive:{steps:[['A','D','Read seats'],['B','D','Read seats'],['D','A','1 left'],['D','B','1 left'],['A','D','Write 0'],['B','D','Write 0']],seats:[[0,'1 seat'],[5,'0 seats']],end:['200 Confirmed','200 Confirmed'],
  say:'One seat, two tickets. Both customers were told yes, and one of them will be standing at the gate.'}};
let mode='safe',rt=99,raf;
function seq(){
  const s=$('seq'),w=s.clientWidth||320,h=430,r=RACE[mode],X={A:Math.max(54,w*.13),D:w/2,B:w-Math.max(54,w*.13)},n=r.steps.length,y0=74,gap=(h-y0-62)/n;
  let o=`<text x="${X.A}" y="18">Customer A</text><text x="${X.B}" y="18">Customer B</text><text x="${X.D}" y="18">Database</text>`;
  for(const k of'ADB')o+=`<line x1="${X[k]}" x2="${X[k]}" y1="${k==='D'?58:30}" y2="${h-46}" stroke="var(--line)" stroke-width="1.5"/>`;
  r.steps.forEach(([a,b,l],i)=>{const p=clamp(rt-i);if(!p)return;
    const y=y0+i*gap+18,x1=X[a],x2=lerp(X[a],X[b],p),dir=Math.sign(X[b]-X[a]),c=l[0]==='0'?'var(--bad)':a==='D'?'var(--hi)':'var(--ink)';
    o+=`<line x1="${x1}" x2="${x2}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="1.8"/><path d="M${x2} ${y}l${-9*dir} -5v10z" fill="${c}"/><text x="${(X[a]+X[b])/2}" y="${y-9}" class="${l[0]==='0'?'b':a==='D'?'h':''}">${esc(l)}</text>`});
  let seat='';for(const[i,t]of r.seats)if(!i||rt>=i)seat=t;
  o+=`<rect x="${X.D-44}" y="28" width="88" height="30" fill="var(--ink)"/><text x="${X.D}" y="48" style="fill:var(--bg);font-weight:700">${seat}</text>`;
  if(rt>=n)r.end.forEach((t,i)=>{const bad=t[0]==='4'||mode==='naive'&&i;const x=i?X.B:X.A,[c,...m]=t.split(' ');o+=`<text x="${x}" y="${h-24}" class="${bad?'b':'h'}" style="font-weight:700;font-size:17px">${c}</text><text x="${w<520?(i?w-2:X.A):x}" y="${h-4}" style="text-anchor:${w<520&&i?'end':'middle'}" class="${bad?'b':'h'}">${m.join(' ')}</text>`});
  s.innerHTML=o;$('verdict').textContent=rt>=n?r.say:''}
function race(){cancelAnimationFrame(raf);if(calm){rt=99;return seq()}const t0=performance.now();const f=t=>{rt=(t-t0)/520;seq();if(rt<RACE[mode].steps.length+.1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
const setMode=m=>{mode=m;$('mSafe').ariaPressed=m==='safe';$('mNaive').ariaPressed=m==='naive';race()};
$('mSafe').onclick=()=>setMode('safe');$('mNaive').onclick=()=>setMode('naive');$('send').onclick=race;
const roSeq=new ResizeObserver(()=>seq());roSeq.observe($('seq'));

const G0=[200,200,200],LOG=[401,200,200],CUS=[401,200,403],ADM=[401,403,200];
const API=[['POST','/api/register',G0],['POST','/api/login',G0],['POST','/api/logout',LOG],['GET','/api/flights',G0],['GET','/api/flights/{id}',G0],['POST','/api/flights/{id}/book',CUS],['GET','/api/bookings',CUS],['POST','/api/bookings/{id}/cancel',CUS],['POST','/api/admin/flights',ADM],['PUT','/api/admin/flights/{id}',ADM],['GET','/api/admin/bookings',ADM]];
const WHO=['Guest','Customer','Admin'];
function api(w){
  $('who').innerHTML=WHO.map((n,i)=>`<button type="button" id="who${i}" aria-pressed="${i===w}">${n}</button>`).join('');
  WHO.forEach((_,i)=>$('who'+i).onclick=()=>{api(i);$('who'+i).focus()});
  $('api').innerHTML=API.map(([m,p,c])=>{const s=c[w],t=s===200?'OK':s===401?'Please log in first':c===CUS?'Only customers can do this':'Only admins can do this';return`<li><span class="dim">${m}</span><b>${p}</b><span class="${s===200?'hi':'bad'}">${s} ${t}</span></li>`}).join('')}
api(1);
$('tests').innerHTML=["User is abstract","Register Account","Same email is rejected","Login with wrong password fails","Login","Logout","Admin is loaded as Admin","Add Flight","Same flight number is rejected","Edit Flight","Search Flights","Search with no results","View Flight Details","Book Flight","Seat was reserved","No seats left","Last seat can't be booked twice","View My Bookings","View All Bookings","Can't cancel another customer's booking","Cancel Booking","Seat was released","Can't cancel twice","More seats: 5 total, 4 available","Total seats can't go below booked seats"].map(t=>`<li>${esc(t)}</li>`).join('');

/* ---------- Hotel: the schema, running on SQLite in the page ---------- */
const SCHEMA=`PRAGMA foreign_keys = ON;
CREATE TABLE Guest (Guest_ID INTEGER PRIMARY KEY AUTOINCREMENT, First_Name VARCHAR(50) NOT NULL, Last_Name VARCHAR(50) NOT NULL, Phone VARCHAR(20), Email VARCHAR(100) UNIQUE, National_ID VARCHAR(20) UNIQUE, Address VARCHAR(255));
CREATE TABLE Employee (Employee_ID INTEGER PRIMARY KEY AUTOINCREMENT, First_Name VARCHAR(50) NOT NULL, Last_Name VARCHAR(50) NOT NULL, Job_Title VARCHAR(50), Email VARCHAR(100) UNIQUE, Phone VARCHAR(20), Hire_Date DATE);
CREATE TABLE Room_Type (Room_Type_ID INTEGER PRIMARY KEY AUTOINCREMENT, Type_Name VARCHAR(50) NOT NULL UNIQUE, Description TEXT, Capacity INTEGER CHECK (Capacity > 0), Base_Price DECIMAL(10,2) CHECK (Base_Price >= 0));
CREATE TABLE Room (Room_ID INTEGER PRIMARY KEY AUTOINCREMENT, Room_Number VARCHAR(10) NOT NULL UNIQUE, Floor INTEGER CHECK (Floor >= 0), Status VARCHAR(30) DEFAULT 'Available' CHECK (Status IN ('Available','Occupied','Maintenance')), Room_Type_ID INTEGER NOT NULL REFERENCES Room_Type(Room_Type_ID));
CREATE TABLE Hotel_Service (Service_ID INTEGER PRIMARY KEY AUTOINCREMENT, Service_Name VARCHAR(100) NOT NULL UNIQUE, Description TEXT, Unit_Price DECIMAL(10,2) CHECK (Unit_Price >= 0));
CREATE TABLE Reservation (Reservation_ID INTEGER PRIMARY KEY AUTOINCREMENT, Guest_ID INTEGER NOT NULL REFERENCES Guest(Guest_ID), Employee_ID INTEGER REFERENCES Employee(Employee_ID), Booking_Date DATE NOT NULL, Check_In_Date DATE NOT NULL, Check_Out_Date DATE NOT NULL, Reservation_Status VARCHAR(30) DEFAULT 'Pending' CHECK (Reservation_Status IN ('Pending','Confirmed','Checked-In','Checked-Out','Cancelled')), CONSTRAINT chk_res_dates CHECK (Check_Out_Date > Check_In_Date AND Check_In_Date >= Booking_Date));
CREATE TABLE Reservation_Room (Reservation_Room_ID INTEGER PRIMARY KEY AUTOINCREMENT, Reservation_ID INTEGER NOT NULL REFERENCES Reservation(Reservation_ID) ON DELETE CASCADE, Room_ID INTEGER NOT NULL REFERENCES Room(Room_ID), Number_Of_Guests INTEGER CHECK (Number_Of_Guests > 0), Price_Per_Night DECIMAL(10,2) CHECK (Price_Per_Night >= 0), CONSTRAINT uq_res_room UNIQUE (Reservation_ID, Room_ID));
CREATE TABLE Payment (Payment_ID INTEGER PRIMARY KEY AUTOINCREMENT, Reservation_ID INTEGER NOT NULL REFERENCES Reservation(Reservation_ID), Payment_Date DATE NOT NULL, Amount DECIMAL(10,2) CHECK (Amount > 0), Payment_Method VARCHAR(30) CHECK (Payment_Method IN ('Cash','Credit Card','Debit Card','Bank Transfer','Mobile Wallet')), Payment_Status VARCHAR(30) DEFAULT 'Pending' CHECK (Payment_Status IN ('Pending','Completed','Refunded','Failed')), Transaction_Reference VARCHAR(100));
CREATE TABLE Service_Usage (Reservation_ID INTEGER NOT NULL REFERENCES Reservation(Reservation_ID) ON DELETE CASCADE, Usage_No INTEGER NOT NULL, Service_ID INTEGER NOT NULL REFERENCES Hotel_Service(Service_ID), Usage_Date DATE, Quantity INTEGER CHECK (Quantity > 0), Unit_Price DECIMAL(10,2) CHECK (Unit_Price >= 0), PRIMARY KEY (Reservation_ID, Usage_No));`;
const SAMPLE=`INSERT INTO Guest(First_Name,Last_Name,Email) VALUES ('Laila','Fathy','laila@example.com'),('Omar','Nabil','omar@example.com'),('Jonas','Weber','jonas@example.com'),('Farida','Adel','farida@example.com'),('Priya','Rao','priya@example.com'),('Tarek','Samir','tarek@example.com');
INSERT INTO Employee(First_Name,Last_Name,Job_Title) VALUES ('Nour','Hany','Receptionist'),('Karim','Lotfy','Front Desk Manager');
INSERT INTO Room_Type(Type_Name,Capacity,Base_Price) VALUES ('Single',1,1200),('Double',2,1900),('Twin',2,1800),('Suite',4,4200);
INSERT INTO Room(Room_Number,Floor,Status,Room_Type_ID) VALUES ('101',1,'Available',1),('102',1,'Occupied',2),('201',2,'Available',2),('202',2,'Available',3),('301',3,'Occupied',4),('302',3,'Maintenance',4);
INSERT INTO Hotel_Service(Service_Name,Unit_Price) VALUES ('Breakfast',180),('Laundry',120),('Airport transfer',450),('Spa',700);
INSERT INTO Reservation(Guest_ID,Employee_ID,Booking_Date,Check_In_Date,Check_Out_Date,Reservation_Status) VALUES (1,1,'2026-10-28','2026-11-03','2026-11-06','Checked-Out'),(2,NULL,'2026-11-10','2026-11-20','2026-11-22','Checked-Out'),(3,2,'2026-11-25','2026-12-02','2026-12-07','Checked-Out'),(4,1,'2026-12-10','2026-12-22','2026-12-27','Checked-In'),(5,NULL,'2026-12-15','2026-12-28','2026-12-30','Confirmed');
INSERT INTO Reservation_Room(Reservation_ID,Room_ID,Number_Of_Guests,Price_Per_Night) VALUES (1,2,2,1900),(2,1,1,1200),(3,5,3,4200),(4,2,2,1900),(4,5,4,4200),(5,3,2,1900);
INSERT INTO Payment(Reservation_ID,Payment_Date,Amount,Payment_Method,Payment_Status) VALUES (1,'2026-10-28',2000,'Credit Card','Completed'),(1,'2026-11-06',4600,'Cash','Completed'),(2,'2026-11-22',2400,'Mobile Wallet','Completed'),(3,'2026-12-07',23700,'Credit Card','Completed'),(4,'2026-12-10',10000,'Bank Transfer','Completed');
INSERT INTO Service_Usage VALUES (1,1,1,'2026-11-04',4,180),(1,2,2,'2026-11-05',2,120),(3,1,1,'2026-12-03',10,180),(3,2,3,'2026-12-02',2,450),(4,1,1,'2026-12-23',6,180),(4,2,4,'2026-12-24',2,700),(2,1,1,'2026-11-21',2,180);`;
const Q=[['Popular services',`SELECT s.Service_Name, SUM(u.Quantity) AS Times_Used,
  SUM(u.Quantity * u.Unit_Price) AS Income
FROM Service_Usage u
JOIN Hotel_Service s ON s.Service_ID = u.Service_ID
GROUP BY s.Service_Name
HAVING Times_Used > 1
ORDER BY Income DESC;`],['Rooms never booked',`SELECT Room_Number, Floor, Status
FROM Room
WHERE Room_ID NOT IN
  (SELECT Room_ID FROM Reservation_Room);`],['Reservations without payments',`SELECT r.Reservation_ID, g.First_Name, r.Check_In_Date
FROM Reservation r
JOIN Guest g ON g.Guest_ID = r.Guest_ID
LEFT JOIN Payment p ON p.Reservation_ID = r.Reservation_ID
WHERE p.Payment_ID IS NULL;`],['Monthly revenue',`SELECT strftime('%Y-%m', Payment_Date) AS Month,
  COUNT(*) AS Payments, SUM(Amount) AS Revenue
FROM Payment
WHERE Payment_Status = 'Completed'
GROUP BY Month;`],['Rooms occupied on 25 December',`SELECT m.Room_Number, t.Type_Name, g.First_Name AS Guest
FROM Reservation r
JOIN Reservation_Room x ON x.Reservation_ID = r.Reservation_ID
JOIN Room m ON m.Room_ID = x.Room_ID
JOIN Room_Type t ON t.Room_Type_ID = m.Room_Type_ID
JOIN Guest g ON g.Guest_ID = r.Guest_ID
WHERE '2026-12-25' >= r.Check_In_Date
  AND '2026-12-25' < r.Check_Out_Date;`]];
const BAD=[['Check out before check in',`INSERT INTO Reservation
  (Guest_ID, Booking_Date, Check_In_Date, Check_Out_Date)
VALUES (1, '2026-12-20', '2026-12-28', '2026-12-26');`],['A guest who doesn\'t exist',`INSERT INTO Reservation
  (Guest_ID, Booking_Date, Check_In_Date, Check_Out_Date)
VALUES (999, '2026-12-20', '2026-12-26', '2026-12-28');`],['The same room twice',`INSERT INTO Reservation_Room
  (Reservation_ID, Room_ID, Number_Of_Guests)
VALUES (4, 2, 1);`],['A payment of zero',`INSERT INTO Payment
  (Reservation_ID, Payment_Date, Amount, Payment_Method)
VALUES (5, '2026-12-25', 0, 'Cash');`]];
const TB={Guest:'Guest_ID, First_Name, Last_Name, Phone, Email, National_ID, Address',Employee:'Employee_ID, First_Name, Last_Name, Job_Title, Email, Phone, Hire_Date',Room_Type:'Room_Type_ID, Type_Name, Description, Capacity, Base_Price',Reservation:'Reservation_ID, Guest_ID, Employee_ID, Booking_Date, Check_In_Date, Check_Out_Date, Reservation_Status',Reservation_Room:'Reservation_Room_ID, Reservation_ID, Room_ID, Number_Of_Guests, Price_Per_Night',Room:'Room_ID, Room_Number, Floor, Status, Room_Type_ID',Payment:'Payment_ID, Reservation_ID, Payment_Date, Amount, Payment_Method, Payment_Status, Transaction_Reference',Service_Usage:'Reservation_ID, Usage_No, Service_ID, Usage_Date, Quantity, Unit_Price',Hotel_Service:'Service_ID, Service_Name, Description, Unit_Price'};
const names=Object.keys(TB),FK=[[0,3],[1,3],[2,5],[3,4],[4,5],[3,6],[3,7],[7,8]];
$('erd').innerHTML='<svg aria-hidden="true"></svg>'+names.map((n,i)=>`<button type="button" id="tb${i}">${n.replace('_','_<wbr>')}</button>`).join('');
let used=new Set;
function erd(){const b=$('erd').getBoundingClientRect(),c=i=>{const r=$('tb'+i).getBoundingClientRect();return[r.left-b.left+r.width/2,r.top-b.top+r.height/2]};
  $('erd').firstChild.innerHTML=FK.map(([a,z])=>{const p=c(a),q=c(z);return`<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" class="${used.has(names[a])&&used.has(names[z])?'on':''}"/>`}).join('');
  names.forEach((n,i)=>$('tb'+i).className=used.has(n)?'on':'')}
const roErd=new ResizeObserver(erd);roErd.observe($('erd'));
function describe(){const u=names.filter(n=>used.has(n));$('cols').innerHTML=u.length===1?`<b>${u[0]}</b> holds ${TB[u[0]]}.`:u.length?`This query joins or checks <b>${u.length} of 9</b> tables. Pick any table to see its columns and rows.`:'Pick any table to see its columns and rows.'}
let db,loading;
const boot=()=>loading=loading||new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/sql-asm.js';s.onload=()=>initSqlJs().then(S=>{db=new S.Database;db.run(SCHEMA+SAMPLE);ok()}).catch(no);s.onerror=()=>{loading=null;no()};document.head.append(s)});
async function run(){
  const q=$('sql').value,out=$('out');used=new Set(names.filter(n=>new RegExp('\\b'+n+'\\b','i').test(q)));erd();describe();
  try{if(!db){out.innerHTML='<p class="dim">Starting the database…</p>';await boot()}}catch{out.innerHTML='<p class="bad">The database could not load. Check your connection, then press Run query again.</p>';return}
  try{
    const r=db.exec(q).pop();
    if(!r){out.innerHTML=/^\s*select/i.test(q)?'<p class="dim">No rows match.</p>':`<p class="hi">Saved. ${db.getRowsModified()} row(s) changed.</p>`;return}
    const num=r.columns.map((_,i)=>r.values.every(v=>v[i]===null||typeof v[i]==='number'));
    out.innerHTML=`<table><thead><tr>${r.columns.map((c,i)=>`<th class="${num[i]?'n':''}">${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.values.slice(0,50).map(v=>`<tr>${v.map((x,i)=>`<td class="${num[i]?'n':''}">${x===null?'<span class="dim">NULL</span>':esc(typeof x==='number'&&x>999?x.toLocaleString('en'):x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }catch(e){out.innerHTML=`<p class="bad">Rejected by the database: ${esc(e.message)}</p>`}}
const load=q=>{$('sql').value=q;run()};
$('presets').innerHTML=Q.map((q,i)=>`<button type="button" id="q${i}">${q[0]}</button>`).join('');Q.forEach((q,i)=>$('q'+i).onclick=()=>load(q[1]));
$('breaks').innerHTML=BAD.map((q,i)=>`<button type="button" id="b${i}">${q[0]}</button>`).join('');BAD.forEach((q,i)=>$('b'+i).onclick=()=>{load(q[1]);$('sql').scrollIntoView({block:'center'})});
names.forEach((n,i)=>$('tb'+i).onclick=()=>load(`SELECT * FROM ${n};`));
$('run').onclick=run;$('sql').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run()}};
$('sql').value=Q[0][1];used=new Set(['Service_Usage','Hotel_Service']);describe();
const ioDb=new IntersectionObserver(e=>{if(e[0].isIntersecting){ioDb.disconnect();run()}},{rootMargin:'900px'});ioDb.observe($('p-hotel'));

/* ---------- Student system: plain search tree next to an AVL tree ---------- */
function trees(){
  const n=+$('n').value,t=new AVL;for(let i=1;i<=n;i++)t.put(i);
  $('nv').textContent=n;$('s1').textContent=n;$('s2').textContent=H(t.root);
  const a=$('t1'),w=a.clientWidth||160,h=a.clientHeight||240,r=Math.max(1.8,Math.min(4.5,150/n)),px=i=>10+(w-20)*(i-.5)/n;
  let o='',y=i=>12+(h-24)*(i-1)/Math.max(n-1,1);
  for(let i=1;i<=n;i++){if(i>1)o+=`<line x1="${px(i-1)}" y1="${y(i-1)}" x2="${px(i)}" y2="${y(i)}"/>`;o+=`<circle cx="${px(i)}" cy="${y(i)}" r="${r}"/>`}
  a.innerHTML=o;o='';const step=Math.min(64,(h-24)/Math.max(H(t.root)-1,1));
  t.walk((v,d,p)=>{if(p)o=`<line x1="${px(p.k)}" y1="${12+(d-1)*step}" x2="${px(v.k)}" y2="${12+d*step}"/>`+o;o+=`<circle cx="${px(v.k)}" cy="${12+d*step}" r="${r}"/>`});
  $('t2').innerHTML='<g class="t">'+o+'</g>'}
$('n').oninput=trees;const roT=new ResizeObserver(trees);roT.observe($('t1'));

}
