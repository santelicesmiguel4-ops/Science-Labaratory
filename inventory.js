document.addEventListener("DOMContentLoaded", () => {

const ADMIN_PASSWORD = "admin123";

const add = document.getElementById("add1");
const login = document.getElementById("login1");
const adminLink = document.getElementById("admincontrols");
const inventoryContainer = document.getElementById("inventory");
const float = document.getElementById("floating2");
const cancel = document.getElementById("cancel");
const save = document.getElementById("save");

const reqform = document.getElementById("reqform");
const cancelreq = document.getElementById("cancelreq");
const submitreq = document.getElementById("submitreq");

const home = document.getElementById("home1");

const adminlogin = document.getElementById("adminlogin");
const submit = document.getElementById("submitpass");
const cancel1 = document.getElementById("cancelpass");
const passwordInput = document.getElementById("adminpass");

const daysInput = document.getElementById("days");
const imgInput = document.getElementById("img");

let currentIndex = null;
let editIndex = null;

/* ----------------------
BACKEND API
---------------------- */

async function getItems(){
const res = await fetch("/inventory");
return await res.json();
}

async function updateItems(items){
await fetch("/inventory/update",{
method:"PUT",
headers:{"Content-Type":"application/json"},
body:JSON.stringify(items)
});
}

/* ----------------------
UI UPDATE
---------------------- */

async function updateUI(){

const role = localStorage.getItem("role");

if(role==="admin"){
if(add) add.style.display="inline-block";
if(adminLink) adminLink.style.display="inline-block";
if(login) login.textContent="Logout (Admin)";
if(home) home.style.marginLeft="460px";
}else{
if(add) add.style.display="none";
if(adminLink) adminLink.style.display="none";
if(login) login.textContent="Log-in as Admin";
if(home) home.style.marginLeft="650px";
}

const items = await getItems();
displayItems(items);
}

/* ----------------------
ADMIN LOGIN
---------------------- */

if(login){
login.addEventListener("click",()=>{

const role = localStorage.getItem("role");

if(role==="admin"){
localStorage.removeItem("role");
alert("Logged out");
updateUI();
}else{
adminlogin.style.display="flex";
passwordInput.value="";
}

});
}

if(submit){
submit.addEventListener("click",()=>{

const password = passwordInput.value;

if(password===ADMIN_PASSWORD){
localStorage.setItem("role","admin");
alert("Logged in as Admin");
adminlogin.style.display="none";
updateUI();
}else{
alert("Wrong password");
}

});
}

passwordInput.addEventListener("keypress",(e)=>{
if(e.key==="Enter") submit.click();
});

if(cancel1){
cancel1.addEventListener("click",()=>{
adminlogin.style.display="none";
});
}

/* ----------------------
ADD / EDIT ITEM
---------------------- */

if(add){
add.addEventListener("click",()=>{

editIndex=null;

document.getElementById("name").value="";
document.getElementById("type").value="";
document.getElementById("quantity").value="";
document.getElementById("location").value="";
imgInput.value="";

float.style.display="flex";

});
}

if(cancel){
cancel.addEventListener("click",()=>{
float.style.display="none";
});
}

if(save){

save.addEventListener("click",async ()=>{

const name = document.getElementById("name").value.trim();
const type = document.getElementById("type").value;
const quantity = parseInt(document.getElementById("quantity").value) || 0;
const location = document.getElementById("location").value.trim();

if(!name || !type || !location){
alert("Please complete all fields");
return;
}

if(quantity < 0){
alert("Quantity cannot be negative");
return;
}

const items = await getItems();

const exists = items.some((i,idx)=>
(i.name || "").toLowerCase() === name.toLowerCase() && idx !== editIndex
);

if(exists){
alert("Item already exists");
return;
}

let image = "logo.jpg";

if(imgInput.files.length > 0){
image = imgInput.files[0].name;
}else if(editIndex !== null){
image = items[editIndex].image || "logo.jpg";
}

const newItem = {
name,
type,
quantity,
location,
image
};

if(editIndex !== null){
items[editIndex] = newItem;
}else{
items.push(newItem);
}

items.sort((a,b)=>a.name.localeCompare(b.name));

await updateItems(items);

await updateUI();

float.style.display="none";

});

}

/* ----------------------
DISPLAY INVENTORY
---------------------- */

async function displayItems(items){

if(!inventoryContainer) return;

inventoryContainer.innerHTML="";

items.forEach((item,index)=>{

const div = document.createElement("div");
div.classList.add("item-card");

div.innerHTML = ` <img src="${item.image || 'logo.jpg'}" width="100%" onerror="this.src='logo.jpg'">

<div class="item-info">
<h4><u>${item.name}</u></h4>
<p>Quantity: ${item.quantity ?? 0}</p>
<p>Location: ${item.location || "Unknown"}</p>
<p>Type: ${item.type}</p>
</div>
`;

const borrowBtn = document.createElement("button");

borrowBtn.textContent = item.quantity===0 ? "Out of Stock" : "Borrow";
borrowBtn.disabled = item.quantity===0;

borrowBtn.style.backgroundColor = item.quantity===0 ? "red" : "green";
borrowBtn.style.color="white";

borrowBtn.addEventListener("click",()=>{

if(item.quantity <= 0){
alert("Item is out of stock");
return;
}

currentIndex = index;

if(item.type==="consumable"){
daysInput.style.display="none";
daysInput.removeAttribute("required");
}else{
daysInput.style.display="block";
daysInput.setAttribute("required","true");
}

reqform.style.display="flex";

});

div.appendChild(borrowBtn);

/* ADMIN BUTTONS */

if(localStorage.getItem("role")==="admin"){

const editBtn=document.createElement("button");
editBtn.textContent="Edit";
editBtn.style.background="orange";
editBtn.style.color="white";
editBtn.style.marginLeft="5px";

editBtn.addEventListener("click",()=>{

editIndex=index;

document.getElementById("name").value=item.name;
document.getElementById("type").value=item.type;
document.getElementById("quantity").value=item.quantity;
document.getElementById("location").value=item.location;

float.style.display="flex";

});

div.appendChild(editBtn);

const deleteBtn=document.createElement("button");

deleteBtn.textContent="Delete";
deleteBtn.style.background="red";
deleteBtn.style.color="white";
deleteBtn.style.marginLeft="5px";

deleteBtn.addEventListener("click",async ()=>{

if(!confirm("Delete this item?")) return;

const items = await getItems();

items.splice(index,1);

await updateItems(items);

await updateUI();

});

div.appendChild(deleteBtn);

}

inventoryContainer.appendChild(div);

});

}

/* ----------------------
SUBMIT REQUEST
---------------------- */

if(submitreq){

submitreq.addEventListener("click",async ()=>{

if(currentIndex===null){
alert("No item selected");
return;
}

const items = await getItems();
const item = items[currentIndex];

if(!item){
alert("Item not found");
reqform.style.display="none";
return;
}

const res = await fetch("/requests");
const requests = res.ok ? await res.json() : [];

const student = document.getElementById("reqname").value.trim();
const section = document.getElementById("section").value.trim();
const lrn = document.getElementById("lrn1").value.trim();
const quantity = parseInt(document.getElementById("quantity1").value) || 1;
const days = parseInt(daysInput.value) || 0;

if(!student || !section || !lrn){
alert("Please complete all fields");
return;
}

if(quantity > item.quantity){
alert("Not enough stock available");
return;
}

const requestObj = {
itemName: item.name,
student,
section,
lrn,
quantity,
days,
status: "Pending"
};

requests.push(requestObj);

await fetch("/requests/update",{
method:"PUT",
headers:{"Content-Type":"application/json"},
body:JSON.stringify(requests)
});

alert("Request submitted");

reqform.style.display="none";

document.getElementById("reqname").value="";
document.getElementById("section").value="";
document.getElementById("lrn1").value="";
document.getElementById("quantity1").value="";
daysInput.value="";

});

}

if(cancelreq){
cancelreq.addEventListener("click",()=>{
reqform.style.display="none";
});
}

updateUI();

});
