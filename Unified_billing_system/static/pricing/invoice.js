const pricingForm = document.getElementById("pricingForm");
const pricingTable = document.getElementById("pricingTable");
const searchInput = document.getElementById("searchInput");
const historyList = document.getElementById("historyList");

const planName = document.getElementById("planName");
const oldPrice = document.getElementById("oldPrice");
const newPrice = document.getElementById("newPrice");
const effectiveDate = document.getElementById("effectiveDate");
const status = document.getElementById("status");
const editId = document.getElementById("editId");

const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");

let pricingRules = JSON.parse(
    localStorage.getItem("pricingRules")
) || [
    {
        id: 1,
        name: "Basic Plan",
        oldPrice: 500,
        newPrice: 600,
        date: "2027-01-01",
        status: "Approved"
    },
    {
        id: 2,
        name: "Premium Plan",
        oldPrice: 1000,
        newPrice: 1200,
        date: "2027-02-01",
        status: "Pending"
    },
    {
        id: 3,
        name: "Enterprise Plan",
        oldPrice: 2000,
        newPrice: 2500,
        date: "2027-03-01",
        status: "Approved"
    }
];

let history = JSON.parse(
    localStorage.getItem("pricingHistory")
) || [];

function saveData() {
    localStorage.setItem(
        "pricingRules",
        JSON.stringify(pricingRules)
    );

    localStorage.setItem(
        "pricingHistory",
        JSON.stringify(history)
    );
}

function addHistory(message) {
    history.unshift({
        message: message,
        time: new Date().toLocaleString()
    });

    saveData();
    displayHistory();
}

// Today's date in local time (YYYY-MM-DD)
function getToday() {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().split("T")[0];
}

// Price to use for billing on a given date.
// Only approved rules that are already effective are used.
function getEffectivePrice(plan, billingDate) {
    const matches = pricingRules
        .filter(rule =>
            rule.name === plan &&
            rule.status === "Approved" &&
            rule.date <= billingDate
        )
        .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

    return matches.length ? matches[0].newPrice : null;
}

// Rules that match the search box
function getSearchResults() {
    const searchValue = searchInput.value.toLowerCase();

    return pricingRules.filter(rule =>
        rule.name.toLowerCase().includes(searchValue) ||
        rule.status.toLowerCase().includes(searchValue)
    );
}

function displayPricingRules(data = getSearchResults()) {

    pricingTable.innerHTML = "";

    if (data.length === 0) {
        pricingTable.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    No pricing rules found
                </td>
            </tr>
        `;
        updateStats();
        return;
    }

    data.forEach(rule => {

        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = rule.name;

        const oldCell = document.createElement("td");
        oldCell.textContent = "₹" + rule.oldPrice;

        const newCell = document.createElement("td");
        newCell.textContent = "₹" + rule.newPrice;

        const dateCell = document.createElement("td");
        dateCell.textContent = rule.date;

        const statusCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = "status " + rule.status;
        badge.textContent = rule.status;
        statusCell.appendChild(badge);

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editPricing(rule.id));

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deletePricing(rule.id));

        actionCell.appendChild(editButton);
        // Approved prices are kept as a record, so they cannot be deleted
        if (rule.status !== "Approved") {
            actionCell.appendChild(deleteButton);
        }

        if (rule.status === "Pending") {
            const approveButton = document.createElement("button");
            approveButton.className = "approve-btn";
            approveButton.textContent = "Approve";
            approveButton.addEventListener("click", () => approvePricing(rule.id));
            actionCell.appendChild(approveButton);
        }

        row.append(
            nameCell,
            oldCell,
            newCell,
            dateCell,
            statusCell,
            actionCell
        );

        pricingTable.appendChild(row);
    });

    updateStats();
}

function updateStats() {

    document.getElementById("totalPlans").textContent =
        pricingRules.length;

    document.getElementById("approvedPlans").textContent =
        pricingRules.filter(rule =>
            rule.status === "Approved"
        ).length;

    document.getElementById("pendingPlans").textContent =
        pricingRules.filter(rule =>
            rule.status === "Pending"
        ).length;
}

pricingForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = planName.value.trim();
    const oldValue = Number(oldPrice.value);
    const newValue = Number(newPrice.value);
    const date = effectiveDate.value;
    const approval = status.value;

    if (!name || !date) {
        alert("Please fill all required fields.");
        return;
    }

    if (
        !Number.isFinite(oldValue) ||
        !Number.isFinite(newValue) ||
        oldValue < 0 ||
        newValue <= 0
    ) {
        alert("Please enter valid prices.");
        return;
    }

    if (date < getToday()) {
        alert("Effective date cannot be in the past.");
        return;
    }

    const sameDateExists = pricingRules.some(item =>
        item.name === name &&
        item.date === date &&
        item.id !== Number(editId.value) &&
        (!editId.value || item.status === "Pending")
    );

    if (sameDateExists) {
        alert("A pricing rule for this plan and date already exists.");
        return;
    }

    const editedRule = pricingRules.find(item =>
        item.id === Number(editId.value)
    );

    if (editedRule && editedRule.status === "Approved") {

        // Keep the approved rule and add the change as a new version
        pricingRules.push({
            id: Date.now(),
            name: name,
            oldPrice: oldValue,
            newPrice: newValue,
            date: date,
            status: "Pending"
        });

        addHistory(
            `New version of ${name}: ₹${oldValue} → ₹${newValue} from ${date}. Status: Pending`
        );

        alert("New price version saved. It needs approval.");

    } else if (editId.value) {

        const id = Number(editId.value);

        const rule = pricingRules.find(item =>
            item.id === id
        );

        if (!rule) return;

        rule.name = name;
        rule.oldPrice = oldValue;
        rule.newPrice = newValue;
        rule.date = date;
        rule.status = approval;

        addHistory(
            `Updated ${name}: ₹${oldValue} → ₹${newValue}. Status: ${approval}`
        );

        alert("Pricing rule updated successfully!");

    } else {

        const newRule = {
            id: Date.now(),
            name: name,
            oldPrice: oldValue,
            newPrice: newValue,
            date: date,
            status: approval
        };

        pricingRules.push(newRule);

        addHistory(
            `Added ${name}: ₹${newValue}. Status: ${approval}`
        );

        alert("New pricing rule added successfully!");
    }

    saveData();
    resetForm();
    displayPricingRules();
});

function editPricing(id) {

    const rule = pricingRules.find(item =>
        item.id === id
    );

    if (!rule) return;

    editId.value = rule.id;
    planName.value = rule.name;
    oldPrice.value = rule.status === "Approved"
        ? rule.newPrice
        : rule.oldPrice;
    newPrice.value = rule.newPrice;
    effectiveDate.value = rule.date;
    status.value = rule.status;

    document.getElementById("formTitle").textContent =
        "Edit Pricing Rule";

    submitBtn.textContent = "Update Pricing Rule";
    cancelBtn.hidden = false;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function approvePricing(id) {

    const rule = pricingRules.find(item =>
        item.id === id
    );

    if (!rule) return;

    if (rule.date < getToday()) {
        alert("Effective date has passed. Edit the rule and choose a new date.");
        return;
    }

    if (confirm(`Approve new pricing for ${rule.name}?`)) {

        rule.status = "Approved";

        saveData();

        addHistory(
            `Approved pricing for ${rule.name}: ₹${rule.newPrice}`
        );

        displayPricingRules();

        alert("Pricing approved successfully!");
    }
}

function deletePricing(id) {

    const rule = pricingRules.find(item =>
        item.id === id
    );

    if (!rule) return;

    if (confirm("Are you sure you want to delete this pricing rule?")) {

        pricingRules = pricingRules.filter(item =>
            item.id !== id
        );

        addHistory(`Deleted pricing rule: ${rule.name}`);

        saveData();
        displayPricingRules();

        alert("Pricing rule deleted successfully!");
    }
}

function resetForm() {

    pricingForm.reset();

    editId.value = "";

    document.getElementById("formTitle").textContent =
        "Add Pricing Rule";

    submitBtn.textContent = "Add Pricing Rule";

    cancelBtn.hidden = true;
}

cancelBtn.addEventListener("click", resetForm);

searchInput.addEventListener("input", function() {

    displayPricingRules();
});

function displayHistory() {

    historyList.innerHTML = "";

    if (history.length === 0) {
        historyList.innerHTML =
            "<li>No pricing history available.</li>";
        return;
    }

    history.forEach(item => {

        const li = document.createElement("li");

        li.textContent =
            item.message + " | " + item.time;

        historyList.appendChild(li);
    });
}

saveData();
displayPricingRules();
displayHistory();