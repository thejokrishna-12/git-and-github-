
function showcustomername() {

    let customername = document.getElementById("customername").value;

    document.getElementById("result").innerText =
        "Welcome " + customername;
}




// GET HTML ELEMENTS

const form = document.getElementById("usageform");
const table = document.getElementById("usagetable");

// GET SAVED DATA

let usageData = [];

try {
    usageData = JSON.parse(localStorage.getItem("usageData")) || [];
} catch (error) {
    usageData = [];
}


// CUSTOMER NAME DISPLAY

function showcustomername() {

    let customername =
        document.getElementById("customername").value.trim();

    document.getElementById("result").innerText =
        customername ? "Welcome " + customername : "";

}


// USAGE ID VALIDATION

function checkusage_id() {

    let usage_id =
        document.getElementById("usage_id").value.toUpperCase();

    document.getElementById("usage_id").value = usage_id;

    let message =
        document.getElementById("usage_idmessage");

    let usagepattern = /^CUST[0-9]{4}$/;

    if (usage_id === "") {

        message.innerText = "";

    }

    else if (!usagepattern.test(usage_id)) {

        message.innerText =
            "Please enter valid ID. Example: CUST1234";

        message.style.color = "red";

    }

    else {

        message.innerText = "Usage ID is valid";

        message.style.color = "green";

    }

}


// SAVE USAGE RECORD

if (form) {

    form.addEventListener("submit", function(event) {

        event.preventDefault();

        const usage_id =
            document.getElementById("usage_id").value.trim().toUpperCase();

        const customer =
            document.getElementById("customername").value.trim();

        const product =
            document.getElementById("product").value.trim();

        const quantity =
            document.getElementById("quantity").value;

        const fromDate =
            document.getElementById("fromDate").value;

        const toDate =
            document.getElementById("toDate").value;

        const usagepattern = /^CUST[0-9]{4}$/;

        if (!usagepattern.test(usage_id)) {
            alert("Please enter a valid Usage ID.");
            return;
        }

        if (!customer || !product || !quantity || !fromDate || !toDate) {
            alert("Please fill all fields.");
            return;
        }

        if (Number(quantity) <= 0 || !Number.isFinite(Number(quantity))) {
            alert("Please enter a valid quantity.");
            return;
        }

        if (new Date(fromDate) > new Date(toDate)) {
            alert("From date cannot be greater than To date.");
            return;
        }

        let record = {
            usage_id: usage_id,
            customer: customer,
            product: product,
            quantity: quantity,
            fromDate: fromDate,
            toDate: toDate
        };

        usageData.push(record);

        localStorage.setItem(
            "usageData",
            JSON.stringify(usageData)
        );

        alert("Usage record saved successfully!");

        form.reset();

        document.getElementById("result").innerText = "";
        document.getElementById("usage_idmessage").innerText = "";

        displayUsage();

    });

}


// DISPLAY SAVED RECORDS

function displayUsage() {

    if (!table) {
        return;
    }

    table.innerHTML = "";

    usageData.forEach(function(item, index) {

        let row = table.insertRow();

        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${escapeHTML(item.usage_id)}</td>
            <td>${escapeHTML(item.customer)}</td>
            <td>${escapeHTML(item.product)}</td>
            <td>${escapeHTML(item.quantity)}</td>
            <td>${escapeHTML(item.fromDate)}</td>
            <td>${escapeHTML(item.toDate)}</td>
            <td>
                <button
                    type="button"
                    class="delete-btn"
                    onclick="deleteUsage(${index})">
                    DELETE
                </button>
            </td>
        `;

    });

}


// DELETE RECORD

function deleteUsage(index) {

    if (confirm("Are you sure you want to delete this record?")) {

        usageData.splice(index, 1);

        localStorage.setItem(
            "usageData",
            JSON.stringify(usageData)
        );

        displayUsage();

    }

}


// HTML OUTPUT ESCAPING

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function(char) {

        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char];

    });

}


// DISPLAY RECORDS WHEN PAGE LOADS

document.addEventListener("DOMContentLoaded", function() {

    displayUsage();

});


document.getElementById("usage_id")?.addEventListener("input", function() {

    this.value = this.value.toUpperCase();

});
document.getElementById("quantity")?.addEventListener("input", function () {
    this.value = this.value.replace(/[^0-9]/g, "");
});
// DISPLAY SAVED RECORDS

function displayUsage() {

    if (!table) {
        return;
    }

    let selectedProduct =
        document.getElementById("ProductFilter")?.value || "";

    table.innerHTML = "";

    let filteredData = usageData.filter(function(item) {

        return selectedProduct === "" ||
            item.product.toLowerCase() === selectedProduct.toLowerCase();

    });

    if (filteredData.length === 0) {

        table.innerHTML = `
            <tr>
                <td colspan="8">No records found</td>
            </tr>
        `;

        return;
    }

    filteredData.forEach(function(item, index) {

        let row = table.insertRow();

        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${escapeHTML(item.usage_id)}</td>
            <td>${escapeHTML(item.customer)}</td>
            <td>${escapeHTML(item.product)}</td>
            <td>${escapeHTML(item.quantity)}</td>
            <td>${escapeHTML(item.fromDate)}</td>
            <td>${escapeHTML(item.toDate)}</td>
            <td>
                <button
                    type="button"
                    class="delete-btn"
                    onclick="deleteUsage(${usageData.indexOf(item)})">
                    DELETE
                </button>
            </td>
        `;

    });

}
function FilterProduct() {

    displayUsage();

}
function deleteUsage(index) {

    if (confirm("Are you sure you want to delete this record?")) {

        usageData.splice(index, 1);

        localStorage.setItem(
            "usageData",
            JSON.stringify(usageData)
        );

        displayUsage();

    }

}