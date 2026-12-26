const paymentForm = document.getElementById("paymentForm");

const invoiceNo = document.getElementById("invoiceNo");
const amount = document.getElementById("amount");
const paymentDate = document.getElementById("paymentDate");
const paymentMode = document.getElementById("paymentMode");
const transactionRef = document.getElementById("transactionRef");
const paymentNotes = document.getElementById("paymentNotes");

const invoiceDetails = document.getElementById("invoiceDetails");
const referenceNote = document.getElementById("referenceNote");

const paymentTableBody = document.getElementById("paymentTableBody");
const searchPayment = document.getElementById("searchPayment");

const message = document.getElementById("message");
const emptyMessage = document.getElementById("emptyMessage");

const totalPayments = document.getElementById("totalPayments");
const todayPayments = document.getElementById("todayPayments");
const successfulPayments = document.getElementById("successfulPayments");

const detailsModal = document.getElementById("detailsModal");
const paymentDetails = document.getElementById("paymentDetails");

const closeModal = document.getElementById("closeModal");
const closeDetails = document.getElementById("closeDetails");

const recordButton = document.getElementById("recordButton");

let invoices = [];
let payments = [];

function getTodayDate() {

    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}

function formatCurrency(value) {

    return "₹" + Number(value).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

}

function formatDate(value) {

    if (!value) return "-";

    const parts = value.split("-");

    return `${parts[2]}-${parts[1]}-${parts[0]}`;

}

async function apiRequest(url, options = {}) {

    const response = await fetch(url, options);

    const data = await response.json();

    if (!response.ok) {

        throw new Error(data.message || "Request failed");

    }

    return data;

}

function showMessage(text, type) {
    message.textContent = text;
    message.className = "message " + type;
    message.hidden = false;
}

function hideMessage() {
    message.hidden = true;
    message.textContent = "";
}

function getSelectedInvoice() {
    return invoices.find(function(invoice) {
        return invoice.invoice_no === invoiceNo.value;
    });
}

function updateInvoiceDetails() {
    const invoice = getSelectedInvoice();
    invoiceDetails.replaceChildren();
    if (!invoice) {
        invoiceDetails.textContent =
            "Select an invoice to view customer and outstanding balance.";
        amount.removeAttribute("max");
        amount.placeholder = "Enter payment amount";
        return;
    }

    const details = [
        "Customer: " + invoice.customer_name,
        "Original Amount: " + formatCurrency(invoice.total_amount),
        "Paid Amount: " + formatCurrency(invoice.paid_amount),
        "Remaining Balance: " + formatCurrency(invoice.balance)
    ];

    details.forEach(function(detail) {
        const paragraph = document.createElement("p");
        paragraph.textContent = detail;
        invoiceDetails.appendChild(paragraph);
    });

    amount.max = invoice.balance;

    amount.placeholder =
        "Maximum payable: " + formatCurrency(invoice.balance);

}

function updateInvoiceOptions() {

    const previousSelection = invoiceNo.value;

    invoiceNo.replaceChildren();

    const defaultOption = document.createElement("option");

    defaultOption.value = "";
    defaultOption.textContent = "Select Invoice";

    invoiceNo.appendChild(defaultOption);

    invoices.forEach(function(invoice) {

        const option = document.createElement("option");

        option.value = invoice.invoice_no;

        option.textContent =
            `${invoice.invoice_no} - ${invoice.customer_name} ` +
            `(Balance: ${formatCurrency(invoice.balance)})`;

        if (Number(invoice.balance) <= 0) {

            option.disabled = true;

        }

        invoiceNo.appendChild(option);

    });

    if (invoices.some(function(invoice) {
        return invoice.invoice_no === previousSelection &&
               Number(invoice.balance) > 0;
    })) {

        invoiceNo.value = previousSelection;

    }

    updateInvoiceDetails();

}

function updateTransactionReference() {

    const required = paymentMode.value !== "" &&
                     paymentMode.value !== "Cash";

    transactionRef.required = required;

    referenceNote.textContent = required
        ? "Transaction reference is compulsory for this payment mode."
        : "Transaction reference is optional for Cash payments.";

}

async function loadInvoices() {

    invoices = await apiRequest("/uc21/api/invoices");

    updateInvoiceOptions();

}

async function loadPayments() {

    payments = await apiRequest("/uc21/api/payments");

    displayPayments();

    updateSummary();

}

function displayPayments() {

    paymentTableBody.replaceChildren();

    const searchText = searchPayment.value.trim().toLowerCase();

    const filtered = payments.filter(function(payment) {

        return (
            payment.invoice_no.toLowerCase().includes(searchText) ||
            payment.customer_name.toLowerCase().includes(searchText) ||
            payment.payment_mode.toLowerCase().includes(searchText) ||
            (payment.transaction_ref || "").toLowerCase().includes(searchText)
        );

    });

    filtered.forEach(function(payment, index) {

        const row = document.createElement("tr");

        const values = [
            index + 1,
            payment.invoice_no,
            payment.customer_name,
            formatCurrency(payment.amount),
            formatDate(payment.payment_date),
            payment.payment_mode,
            payment.transaction_ref || "-"
        ];

        values.forEach(function(value) {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        const statusCell = document.createElement("td");

        const badge = document.createElement("span");

        badge.className = "status-success";
        badge.textContent = payment.status;

        statusCell.appendChild(badge);

        row.appendChild(statusCell);

        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");

        viewButton.type = "button";
        viewButton.className = "view-btn";
        viewButton.textContent = "View";
        viewButton.dataset.id = payment.payment_id;

        actionCell.appendChild(viewButton);

        row.appendChild(actionCell);

        paymentTableBody.appendChild(row);

    });

    emptyMessage.hidden = filtered.length > 0;

}

function updateSummary() {

    let total = 0;
    let todayTotal = 0;
    let count = 0;

    const today = getTodayDate();

    payments.forEach(function(payment) {

        if (payment.status === "Successful") {

            total += Number(payment.amount);

            count++;

            if (payment.payment_date === today) {

                todayTotal += Number(payment.amount);

            }

        }

    });

    totalPayments.textContent = formatCurrency(total);

    todayPayments.textContent = formatCurrency(todayTotal);

    successfulPayments.textContent = count;

}

async function refreshPage() {

    await loadInvoices();

    await loadPayments();

}

function openPaymentDetails(paymentId) {

    const payment = payments.find(function(item) {

        return String(item.payment_id) === String(paymentId);

    });

    if (!payment) return;

    paymentDetails.replaceChildren();

    const details = [
        ["Payment ID", payment.payment_id],
        ["Invoice Number", payment.invoice_no],
        ["Customer Name", payment.customer_name],
        ["Amount", formatCurrency(payment.amount)],
        ["Payment Date", formatDate(payment.payment_date)],
        ["Payment Mode", payment.payment_mode],
        ["Transaction Reference", payment.transaction_ref || "Not applicable"],
        ["Notes", payment.notes || "No notes"],
        ["Status", payment.status]
    ];

    details.forEach(function(item) {

        const paragraph = document.createElement("p");

        const label = document.createElement("strong");
        label.textContent = item[0] + ": ";

        const value = document.createElement("span");
        value.textContent = item[1];

        paragraph.appendChild(label);
        paragraph.appendChild(value);

        paymentDetails.appendChild(paragraph);

    });

    detailsModal.hidden = false;

}

function closePaymentDetails() {

    detailsModal.hidden = true;

}

invoiceNo.addEventListener("change", function() {

    updateInvoiceDetails();
    hideMessage();

});

paymentMode.addEventListener("change", function() {

    updateTransactionReference();

});

paymentForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    hideMessage();

    const selectedInvoice = getSelectedInvoice();

    if (!selectedInvoice) {

        showMessage("Please select a valid invoice.", "error");
        return;

    }

    const enteredAmount = Number(amount.value);

    const enteredDate = paymentDate.value;

    const selectedMode = paymentMode.value;

    const enteredReference = transactionRef.value.trim();

    const enteredNotes = paymentNotes.value.trim();

    if (!Number.isFinite(enteredAmount) || enteredAmount <= 0) {

        showMessage("Payment amount must be greater than zero.", "error");
        return;

    }

    if (enteredAmount > Number(selectedInvoice.balance)) {

        showMessage("Payment cannot exceed the outstanding balance.", "error");
        return;

    }

    if (!enteredDate || enteredDate > getTodayDate()) {

        showMessage("Please enter a valid payment date.", "error");
        return;

    }

    if (
        !["UPI", "Cash", "Card", "Bank Transfer"].includes(selectedMode)
    ) {

        showMessage("Please select a valid payment mode.", "error");
        return;

    }

    if (selectedMode !== "Cash" && !enteredReference) {

        showMessage(
            "Transaction reference is required for this payment mode.",
            "error"
        );

        return;

    }

    const paymentData = {

        invoiceNo: selectedInvoice.invoice_no,

        amount: enteredAmount,

        paymentDate: enteredDate,

        paymentMode: selectedMode,

        transactionRef: enteredReference,

        notes: enteredNotes

    };

    recordButton.disabled = true;
    recordButton.textContent = "Recording...";

    try {

        const result = await apiRequest("/uc21/api/payments", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(paymentData)

        });

        paymentForm.reset();

        paymentDate.value = getTodayDate();

        updateTransactionReference();

        await refreshPage();

        showMessage(result.message, "success");

    } catch (error) {

        showMessage(error.message, "error");

    } finally {

        recordButton.disabled = false;
        recordButton.textContent = "💾 Record Payment";

    }

});

searchPayment.addEventListener("input", function() {

    displayPayments();

});

paymentTableBody.addEventListener("click", function(event) {

    const button = event.target.closest(".view-btn");

    if (!button) return;

    openPaymentDetails(button.dataset.id);

});

closeModal.addEventListener("click", closePaymentDetails);

closeDetails.addEventListener("click", closePaymentDetails);

detailsModal.addEventListener("click", function(event) {

    if (event.target === detailsModal) {

        closePaymentDetails();

    }

});

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {

        closePaymentDetails();

    }

});

paymentForm.addEventListener("reset", function() {

    setTimeout(function() {

        paymentDate.value = getTodayDate();

        updateTransactionReference();

        updateInvoiceDetails();

        hideMessage();

    }, 0);

});

async function initializePage() {

    paymentDate.max = getTodayDate();

    paymentDate.value = getTodayDate();

    updateTransactionReference();

    try {

        await refreshPage();

    } catch (error) {

        showMessage(
            "Could not load UBS data: " + error.message,
            "error"
        );

    }

}

initializePage();
