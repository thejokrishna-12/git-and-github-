const byId = id => document.getElementById(id);
let allCustomers = [];
let allInvoices = [];

const money = value => "₹" + value.toLocaleString("en-IN", { minimumFractionDigits: 2 });

async function getJSON(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Server error " + response.status);
    return response.json();
}

function showInvoices(list) {
    byId("invoiceTable").replaceChildren();
    for (const invoice of list) {
        const row = byId("invoiceTable").insertRow();
        const values = [invoice.invoice_id, invoice.customer_name, invoice.invoice_date,
            money(invoice.total), invoice.status];
        for (const value of values) row.insertCell().textContent = value;
        row.cells[4].className = "status " + invoice.status;
    }
    const value = list.filter(i => i.status !== "Cancelled").reduce((sum, i) => sum + i.total, 0);
    byId("totalInvoices").textContent = list.length;
    byId("totalValue").textContent = money(value);
    byId("recordCount").textContent = list.length
        ? "Showing " + list.length + " invoice records"
        : "No matching invoices found.";
}

function showCustomer() {
    const customer = allCustomers.find(c => c.customer_id === byId("customer").value);
    byId("customerDetails").classList.toggle("hidden", !customer);
    if (!customer) return;
    byId("customerId").textContent = customer.customer_id;
    byId("customerName").textContent = customer.customer_name;
    byId("customerPhone").textContent = customer.phone;
    byId("customerEmail").textContent = customer.email;
    byId("customerAddress").textContent = customer.address;
}

function searchInvoices() {
    const customer = byId("customer").value;
    const from = byId("fromDate").value;
    const to = byId("toDate").value;
    if (from && to && from > to) {
        showInvoices([]);
        byId("recordCount").textContent = "From Date cannot be after To Date.";
        return;
    }
    showInvoices(allInvoices.filter(i =>
        (!customer || i.customer_id === customer) &&
        (!from || i.invoice_date >= from) &&
        (!to || i.invoice_date <= to)));
}

function resetFilters() {
    for (const id of ["customer", "fromDate", "toDate"]) byId(id).value = "";
    showCustomer();
    showInvoices(allInvoices);
}

async function start() {
    try {
        [allCustomers, allInvoices] = await Promise.all([getJSON("/uc20/customers"), getJSON("/uc20/invoices")]);
        for (const c of allCustomers) {
            byId("customer").add(new Option(c.customer_id + " - " + c.customer_name, c.customer_id));
        }
        byId("customer").addEventListener("change", showCustomer);
        showInvoices(allInvoices);
    } catch (error) {
        byId("recordCount").textContent = "Could not load invoices: " + error.message;
    }
}

start();
