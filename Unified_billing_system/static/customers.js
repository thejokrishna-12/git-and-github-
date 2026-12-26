// Shared customer data for classroom practice (not a secure database).
const KEY = "ubs_customers_v1";
const fields = ["name","dob","gender","type","email","phone","alternate","address","city","state","pin"];
const seeds = ["Vishnu","Varun Kumar","Srikar Vamsi"].map((name,i)=>({id:"CUST00"+(i+1),name,email:"customer"+(i+1)+"@example.com",phone:"900000000"+(i+1),address:"Sample address",city:"Bengaluru",state:"Karnataka",pin:"560001",type:"Individual",dob:"",gender:"",alternate:"",active:i!==2}));
const el = id => document.getElementById(id);
function readCustomers(){ const data=localStorage.getItem(KEY); return data===null ? seeds : JSON.parse(data); }
function saveCustomers(data){localStorage.setItem(KEY,JSON.stringify(data));}
function message(text,ok=false){el("message").textContent=text;el("message").style.color=ok?"#167344":"#b42318";}
const form=el("customerForm");
if(form){
 const mode=form.dataset.mode;
 el("dob").max=new Date().toLocaleDateString("en-CA");
 if(mode==="add") el("id").addEventListener("input",()=>{el("id").value=el("id").value.toUpperCase();});
 else {
  for(const c of readCustomers()){const option=document.createElement("option");option.value=c.id;option.textContent=c.id+" — "+c.name;el("id").append(option);}
  function load(){const c=readCustomers().find(c=>c.id===el("id").value);for(const field of fields)el(field).value=c?.[field]||"";for(const input of form.querySelectorAll("input")){input.setCustomValidity("");input.removeAttribute("aria-invalid");}for(const error of form.querySelectorAll(".field-error"))error.textContent="";message("");}
  el("id").addEventListener("change",load);el("id").value=new URLSearchParams(location.search).get("id")||"";load();
 }
 form.addEventListener("submit",event=>{
  event.preventDefault();
  const id=el("id").value.trim().toUpperCase();const data=readCustomers();const index=data.findIndex(c=>c.id===id);
  const customer={id};for(const field of fields)customer[field]=el(field).value.trim();
  if(!/^CUST[0-9]{3,}$/.test(id)||!customer.name||!customer.address||!customer.city||!customer.state){message("Enter a valid ID and all required details.");return;}
  if(mode==="add"&&index!==-1){message("Customer ID already exists.");return;}
  if(mode==="update"&&index===-1){message("Customer not found.");return;}
  if(!confirm(mode==="add"?"Register this customer?":"Save these changes?"))return;
  if(mode==="add")data.push({...customer,active:true});else data[index]={...data[index],...customer};
  try{saveCustomers(data);message(mode==="add"?"Customer registered successfully. Find the record in Search.":"Customer updated successfully.",true);if(mode==="add")form.reset();}catch(error){message("Could not save. Check browser storage settings.");}
 });
}
const records=el("records");
if(records){
 function render(){const query=el("search").value.trim().toLowerCase();const data=readCustomers().filter(c=>c.id.toLowerCase().includes(query)||c.name.toLowerCase().includes(query));el("rows").replaceChildren();el("count").textContent=data.length+" customer(s) found";
 for(const c of data){const row=document.createElement("tr");for(const value of [c.id,c.name,c.email,c.phone,c.active?"Active":"Inactive"]){const cell=row.insertCell();cell.textContent=value;}row.cells[4].className="status "+(c.active?"active":"inactive");const button=document.createElement("button");button.type="button";button.textContent=records.dataset.mode==="search"?"Edit":c.active?"Deactivate":"Activate";if(records.dataset.mode==="status"&&c.active)button.className="danger";button.addEventListener("click",()=>{if(records.dataset.mode==="search"){location.href="update_customer.html?id="+encodeURIComponent(c.id);return;}if(confirm((c.active?"Deactivate ":"Activate ")+c.name+"?")){const latest=readCustomers();const target=latest.find(item=>item.id===c.id);if(target){target.active=!target.active;try{saveCustomers(latest);render();}catch(error){alert("Could not save status.");}}}});row.insertCell().append(button);el("rows").append(row);}}
 el("search").addEventListener("input",render);render();
}
if(el("total")){const data=readCustomers();el("total").textContent=data.length;el("active").textContent=data.filter(c=>c.active).length;el("inactive").textContent=data.filter(c=>!c.active).length;}
