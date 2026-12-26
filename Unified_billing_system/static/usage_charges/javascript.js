
function calculate() {

    const customer = document.getElementById("customer").value.trim();
    const quantity = document.getElementById("quantity").valueAsNumber;
    const rate = document.getElementById("rate").valueAsNumber;
    const result = document.getElementById("result");

    result.className = "error";

    // Customer ID validation
    const customerPattern = /^CUST[0-9]{4}$/;

    if (!customerPattern.test(customer)) {
        result.textContent =
            "Invalid Customer ID! Enter CUST followed by exactly 4 digits (Example: CUST1234).";
        return;
    }

    // Usage quantity validation
    if (!Number.isFinite(quantity) || quantity <= 0) {
        result.textContent =
            "Enter a usage quantity greater than zero.";
        return;
    }

    // Rate validation
    if (!Number.isFinite(rate) || rate <= 0) {
        result.textContent =
            "Enter a rate greater than zero.";
        return;
    }

    // Calculate total charge
    const total = quantity * rate;

    if (!Number.isFinite(total)) {
        result.textContent =
            "These numbers are too large. Enter smaller values.";
        return;
    }

    // Display successful result
    result.className = "success";

    result.textContent =
        "Customer ID: " + customer +
        " | Total usage charge: ₹" + total.toFixed(2);
}


// Clear result when inputs change
function clearResult() {

    const result = document.getElementById("result");

    result.className = "";

    result.textContent =
        "Click Calculate Charges to see the total.";
}

function checkCustomer() {

    const customerInput = document.getElementById("customer");
    const message = document.getElementById("customerMessage");

    // Get only numbers
    let numbers = customerInput.value.replace(/\D/g, "");

    // Allow only 4 digits
    numbers = numbers.slice(0, 4);

    // Add CUST automatically
    customerInput.value = "CUST" + numbers;

    message.style.color = "red";

    if (numbers.length === 0) {
        message.textContent = "Warning! Customer ID must be 8 characters.";
    }

    else if (numbers.length < 4) {
        message.textContent =
            "Warning! Customer ID must be 8 characters. Currently entered: " +
            (4 + numbers.length) + "/8";
    }

    else {
        message.style.color = "green";
        message.textContent = "Valid Customer ID! (8/8 characters)";
    }
}
window.addEventListener("DOMContentLoaded", clearResult);
