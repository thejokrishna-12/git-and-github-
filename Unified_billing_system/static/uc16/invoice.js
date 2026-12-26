
let customers = {};

const form = document.getElementById("invoiceForm");

const customerId = document.getElementById("customerId");

const customerName = document.getElementById("customerName");

const customerStatus = document.getElementById("customerStatus");

const itemTable = document.getElementById("itemTable");

const message = document.getElementById("message");

const invoiceNumber = document.getElementById("invoiceNumber");
const generateButton = document.querySelector(".generate-btn");
let saving = false;


async function api(url, options = {}) {
    const response = await fetch(url, options);
    const data = await response.json().catch(() => ({message: "Server error (" + response.status + ")."}));
    if (!response.ok) {
        throw new Error(data.message || "Request failed.");
    }
    return data;
}

async function loadCustomers() {
    const records = await api("/uc16/api/customers");
    customers = Object.create(null);
    customerId.replaceChildren(new Option("Select Customer", ""));
    records.forEach(function (customer) {
        customers[customer.id] = customer;
        customerId.appendChild(new Option(customer.id, customer.id));
    });
}


function setInvoiceDate() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, "0");

    const day = String(today.getDate()).padStart(2, "0");

    document.getElementById("invoiceDate").value =
        `${year}-${month}-${day}`;

}




customerId.addEventListener("change", function () {
    invoiceNumber.value = "";

    const customer = customers[customerId.value];

    if (customer) {

        customerName.value = customer.name;

        customerStatus.value = customer.status;

        if (customer.status === "Active") {

            customerStatus.style.color = "green";

            message.innerText = "";

        } else {

            customerStatus.style.color = "red";

            showMessage("Selected customer is inactive.", false);

        }

    } else {

        customerName.value = "";

        customerStatus.value = "";

        message.innerText = "";

    }

});



function addItem() {

    const row = document.createElement("tr");

    row.innerHTML = `

        <td>
            <input type="text" class="itemName"
                   placeholder="Enter item name" required>
        </td>

        <td>
            <input type="number" class="quantity"
                   min="1" step="1" value="1" required>
        </td>

        <td>
            <input type="number" class="price"
                   min="0.01" step="0.01"
                   placeholder="Enter price" required>
        </td>

        <td>
            <input type="text" class="amount"
                   value="0.00" readonly>
        </td>

        <td>
            <button type="button" class="remove-btn">
                Remove
            </button>
        </td>

    `;

    itemTable.appendChild(row);


  

    row.querySelector(".quantity")
        .addEventListener("input", calculateTotal);


    
    row.querySelector(".price")
        .addEventListener("input", calculateTotal);


    

    row.querySelector(".remove-btn")
        .addEventListener("click", function () {

            row.remove();

            calculateTotal();

        });

}




document.getElementById("addItem")
    .addEventListener("click", addItem);



function calculateTotal() {

    let totalPaise = 0;

    const rows = itemTable.querySelectorAll("tr");

    rows.forEach(function (row) {

        const quantity = Number(
            row.querySelector(".quantity").value
        );

        const price = Number(
            row.querySelector(".price").value
        );

        let amountPaise = 0;

        if (quantity > 0 && price > 0) {

            amountPaise = Math.round(price * 100) * quantity;

        }

        row.querySelector(".amount").value =
            (amountPaise / 100).toFixed(2);

        totalPaise += amountPaise;

    });

    const total = totalPaise / 100;

    document.getElementById("totalAmount").innerText =
        total.toFixed(2);

    return total;

}




function showMessage(text, success) {

    message.innerText = text;

    message.style.color = success ? "green" : "red";

}




form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (saving) return;

    const customer = customers[customerId.value];

    const startDate = document.getElementById("startDate").value;

    const endDate = document.getElementById("endDate").value;


    
    if (!customer || customer.status !== "Active") {

        showMessage("Please select an active customer.", false);

        return;

    }


    

    if (!startDate || !endDate || startDate > endDate) {

        showMessage("Please select a valid billing period.", false);

        return;

    }


   

    const rows = itemTable.querySelectorAll("tr");

    if (rows.length === 0) {

        showMessage("Please add at least one line item.", false);

        return;

    }

    const lineItems = [];

    for (const row of rows) {

        const itemName = row.querySelector(".itemName").value.trim();

        const quantity = Number(
            row.querySelector(".quantity").value
        );

        const price = Number(
            row.querySelector(".price").value
        );

        if (!itemName ||
            !Number.isInteger(quantity) ||
            quantity <= 0 ||
            !Number.isFinite(price) ||
            price <= 0) {

            showMessage("Please enter valid line item details.", false);

            return;

        }

        lineItems.push({

            itemName: itemName,

            quantity: quantity,

            price: price

        });

    }

    const invoice = {
        invoiceDate: document.getElementById("invoiceDate").value,
        customerId: customerId.value,
        startDate: startDate,
        endDate: endDate,
        items: lineItems
    };

    saving = true;
    const controls = Array.from(form.elements).filter(control => !control.disabled);
    controls.forEach(control => control.disabled = true);
    let result;
    try {
        result = await api("/uc16/api/invoices", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(invoice)
        });
    } catch (error) {
        showMessage("Unable to confirm invoice save: " + error.message +
                    " Check saved invoices before retrying.", false);
        return;
    } finally {
        saving = false;
        controls.forEach(control => control.disabled = false);
    }

    resetForm();
    invoiceNumber.value = result.invoiceNumber;
    showMessage(result.message, true);
    try {
        await displayInvoices();
    } catch (error) {
        showMessage(result.message + " Refresh to update the saved invoice list.", true);
    }
});



async function displayInvoices() {

    const invoices = await api("/uc16/api/invoices");

    const invoiceList = document.getElementById("invoiceList");

    invoiceList.innerHTML = "";

    invoices.forEach(function (invoice) {

        const row = document.createElement("tr");

        const values = [

            invoice.invoiceNumber,

            invoice.customerId,

            invoice.customerName,

            invoice.startDate + " to " + invoice.endDate,

            "₹" + invoice.totalAmount.toFixed(2)

        ];

        values.forEach(function (value) {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");

        viewButton.textContent = "View";

        viewButton.className = "view-btn";

        viewButton.addEventListener("click", function () {

            viewInvoice(invoice.invoiceNumber);

        });

        actionCell.appendChild(viewButton);

        row.appendChild(actionCell);

        invoiceList.appendChild(row);

    });

}


async function viewInvoice(number) {
    let invoice;
    try {
        invoice = await api("/uc16/api/invoices/" + encodeURIComponent(number));
    } catch (error) {
        showMessage(error.message, false);
        return;
    }
    const invoiceNumber = number;
    const details = document.getElementById("invoiceDetails");

    details.innerHTML = "";

    const heading = document.createElement("h3");

    heading.textContent = "Invoice Details - " + invoiceNumber;

    details.appendChild(heading);

    const customer = document.createElement("p");

    customer.textContent = "Customer: " + invoice.customerName;

    details.appendChild(customer);

    invoice.items.forEach(function (item) {

        const line = document.createElement("p");

        line.textContent =
            item.itemName + " | " +
            item.quantity + " × ₹" +
            item.price.toFixed(2) + " = ₹" +
            item.amount.toFixed(2);

        details.appendChild(line);

    });

    const total = document.createElement("h3");

    total.textContent =
        "Total Amount: ₹" + invoice.totalAmount.toFixed(2);

    details.appendChild(total);

}


function resetForm() {
    form.reset();
    invoiceNumber.value = "";
    customerName.value = "";
    customerStatus.value = "";
    customerStatus.style.color = "";
    itemTable.innerHTML = "";
    document.getElementById("invoiceDetails").innerHTML = "";
    message.innerText = "";
    setInvoiceDate();
    addItem();
    calculateTotal();
}

document.querySelector(".reset-btn").addEventListener("click", function (event) {
    event.preventDefault();
    if (!saving) resetForm();
});

form.addEventListener("input", function () {
    // The number of the next invoice is assigned by the server when saved.
    invoiceNumber.value = "";
});

async function initialize() {
    resetForm();
    generateButton.disabled = true;
    try {
        await loadCustomers();
        await displayInvoices();
        generateButton.disabled = false;
    } catch (error) {
        showMessage("Unable to load application: " + error.message, false);
    }
}

initialize();
