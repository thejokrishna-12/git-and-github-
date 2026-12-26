// Today's date in local time
const today = new Date();
today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
document.getElementById("invoiceDate").value = today.toISOString().split("T")[0];
function addProduct() {
    let table = document.getElementById("productTable");
    let row = table.insertRow();
    row.innerHTML = `
        <td>
            <input type="text" placeholder="Product Name">
        </td>
        <td>
            <input type="number" class="price"
            min="0" step="0.01" placeholder="Price">
        </td>
        <td>
            <input type="number" class="quantity"
            min="1" step="1" value="1">
        </td>
        <td class="amount">₹0.00</td>
        <td>
            <button class="delete"
            onclick="removeProduct(this)">Delete</button>
        </td>
    `;
}
function removeProduct(button) {
    button.closest("tr").remove();
    calculateTotal();
}
function printinvoice(){
    window.print();
}
function roundMoney(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

// Returns an error message, or "" when all values are valid
function checkInputs() {
    for (const input of document.querySelectorAll(".price, .quantity, #discount, #gst")) {
        const value = Number(input.value);

        if (input.validity.badInput || value < 0) {
            return "Values cannot be negative or invalid.";
        }
        if (input.matches(".quantity") && (!Number.isInteger(value) || value < 1)) {
            return "Quantity must be a whole number, 1 or more.";
        }
        if (input.matches("#discount, #gst") && value > 100) {
            return "Discount and GST must be between 0 and 100.";
        }
    }
    return "";
}

function calculateTotal() {
    const error = checkInputs();
    document.getElementById("errorMessage").textContent = error;

    // Do not show a total for invalid values
    if (error) {
        ["subtotal", "discountAmount", "gstAmount", "grandTotal"].forEach(function(id) {
            document.getElementById(id).textContent = "--";
        });
        return;
    }

    let rows = document.querySelectorAll("#productTable tr");
    let subtotal = 0;
    rows.forEach(function(row) { 
        let price = Number(row.querySelector(".price").value) || 0;

        let quantity = Number(row.querySelector(".quantity").value) || 0;

        let amount = roundMoney(price * quantity);

        row.querySelector(".amount").textContent =
            "₹" + amount.toFixed(2);

        subtotal += amount;

    });


    let discountPercent =
        Number(document.getElementById("discount").value) || 0;

    let gstPercent =
        Number(document.getElementById("gst").value) || 0;



    let discountAmount = roundMoney(subtotal * discountPercent / 100);

    let taxableAmount = subtotal - discountAmount;

    let gstAmount = roundMoney(taxableAmount * gstPercent / 100);

    let grandTotal = taxableAmount + gstAmount;


    document.getElementById("subtotal").textContent =
        "₹" + subtotal.toFixed(2);

    document.getElementById("discountAmount").textContent =
        "₹" + discountAmount.toFixed(2);

    document.getElementById("gstAmount").textContent =
        "₹" + gstAmount.toFixed(2);

    document.getElementById("grandTotal").textContent =
        "₹" + grandTotal.toFixed(2);

}


// Automatically calculate when values change
document.addEventListener("input", function(event) {

    if (event.target.matches(
        ".price, .quantity, #discount, #gst"
    )) {

        calculateTotal();

    }


});
