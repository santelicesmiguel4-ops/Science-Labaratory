document.addEventListener("DOMContentLoaded", async () => {

  const dashboard = document.getElementById("dashboard");
  const requestsContainer = document.getElementById("requests");

  /* ----------------------
  BACKEND API
  ---------------------- */

  async function getItems() {
    const res = await fetch("/inventory");
    return await res.json();
  }

  async function updateItems(items) {
    await fetch("/inventory/update", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(items)
    });
  }

  async function getRequests() {
    const res = await fetch("/requests");
    return res.ok ? await res.json() : [];
  }

  async function updateRequests(requests) {
    await fetch("/requests/update", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requests)
    });
  }

  /* ----------------------
  DASHBOARD
  ---------------------- */

  async function updateDashboard() {

    const items = await getItems();
    const requests = await getRequests();

    const totalItems = items.length;

    const totalStock = items.reduce(
      (sum, i) => sum + (i.quantity || 0),
      0
    );

    const pending = requests.filter(r => r.status === "Pending").length;
    const approved = requests.filter(r => r.status === "Approved").length;
    const returned = requests.filter(r => r.status === "Returned").length;

    if (dashboard) {

      dashboard.innerHTML = `
        <p><strong>Total Items:</strong> ${totalItems}</p>
        <p><strong>Total Stock Left:</strong> ${totalStock}</p>
        <p><strong>Pending Requests:</strong> ${pending}</p>
        <p><strong>Items Borrowed:</strong> ${approved}</p>
        <p><strong>Returned:</strong> ${returned}</p>
      `;
    }
  }

  /* ----------------------
  DISPLAY REQUESTS
  ---------------------- */

  async function displayRequests() {

    const items = await getItems();
    const requests = await getRequests();

    if (!requestsContainer) return;

    requestsContainer.innerHTML = "";

    requests.forEach((req, index) => {

      let item = items.find(i =>
        (i.name || "").trim().toLowerCase() ===
        (req.itemName || "").trim().toLowerCase()
      );

      if (!item) {
        item = {
          name: req.itemName,
          image: "logo.jpg",
          type: "returnable",
          quantity: 0
        };
      }

      const div = document.createElement("div");

      div.style.border = "1px solid #ccc";
      div.style.padding = "15px";
      div.style.marginBottom = "15px";
      div.style.background = "#0804cc";
      div.style.color = "white";

      const itemImage = item.image || "logo.jpg";

      div.innerHTML = `
        <img src="${itemImage}" width="120" style="display:block;margin-bottom:10px;">
        <p><strong>Item:</strong> ${req.itemName}</p>
        <p><strong>Student:</strong> ${req.student}</p>
        <p><strong>Section:</strong> ${req.section}</p>
        <p><strong>LRN:</strong> ${req.lrn}</p>
        <p><strong>Quantity:</strong> ${req.quantity || 0}</p>
        <p><strong>Status:</strong> ${req.status}</p>
      `;

      /* ---------------- DELETE BUTTON FIRST (REJECT) ---------------- */

      if (req.status === "Pending" || req.status === "Returned")  {

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Reject / Delete";

        deleteBtn.style.background = "red";
        deleteBtn.style.color = "white";
        deleteBtn.style.marginRight = "5px";

        deleteBtn.onclick = async () => {

          if (!confirm("Reject and delete this request?")) return;

          requests.splice(index, 1);

          await updateRequests(requests);

          await displayRequests();
          await updateDashboard();
        };

        div.appendChild(deleteBtn);
      }

      /* ---------------- APPROVE BUTTON ---------------- */

      if (req.status === "Pending") {

        const approveBtn = document.createElement("button");
        approveBtn.textContent = "Approve";

        approveBtn.style.background = "green";
        approveBtn.style.color = "white";
        approveBtn.style.marginRight = "5px";

        approveBtn.onclick = async () => {

          if ((req.quantity || 0) > (item.quantity || 0)) {
            alert("Not enough stock.");
            return;
          }

          item.quantity -= req.quantity;

          requests[index].status = "Approved";

          await updateItems(items);
          await updateRequests(requests);

          await displayRequests();
          await updateDashboard();
        };

        div.appendChild(approveBtn);
      }

      /* ---------------- RETURN BUTTON ---------------- */

      if (item.type === "returnable" && req.status === "Approved") {

        const returnBtn = document.createElement("button");
        returnBtn.textContent = "Mark Returned";

        returnBtn.style.background = "blue";
        returnBtn.style.color = "white";

        returnBtn.onclick = async () => {

          item.quantity += req.quantity;

          requests[index].status = "Returned";

          await updateItems(items);
          await updateRequests(requests);

          await displayRequests();
          await updateDashboard();
        };

        div.appendChild(returnBtn);
      }

      requestsContainer.appendChild(div);
    });
  }

  /* ----------------------
  INITIALIZE
  ---------------------- */

  await updateDashboard();
  await displayRequests();

});