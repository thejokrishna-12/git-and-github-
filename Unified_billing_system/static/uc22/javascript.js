// Filter invoices by payment status and calculate the visible total.
document.addEventListener("DOMContentLoaded", function () {
    const table = document.getElementById("customer-record");
    const filteredTotal = document.getElementById("filteredtotal");
    const filterButtons = document.querySelectorAll(".filter-button");

    function filterstatus(status) {
        const rows = table.querySelectorAll("tbody tr:not(.empty-row)");
        let total = 0;
        let visibleCount = 0;

        rows.forEach(function (row) {
            const paymentStatus = row.dataset.status;
            const amountCell = row.querySelector(".amount-cell");
            const amount = Number(amountCell.dataset.amount);

            if (status === "all" || paymentStatus === status) {
                row.style.display = "";
                total += amount;
                visibleCount += 1;
            } else {
                row.style.display = "none";
            }
        });

        filteredTotal.textContent =
            "FILTERED TOTAL : ₹" +
            total.toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });

        const emptyRow = table.querySelector(".empty-row");
        if (emptyRow) {
            emptyRow.style.display = visibleCount === 0 ? "" : "none";
        }

        filterButtons.forEach(function (button) {
            button.classList.toggle("active", button.dataset.filter === status);
        });
    }

    filterButtons.forEach(function (button) {
        button.addEventListener("click", function () {
            filterstatus(button.dataset.filter);
        });
    });

    // Confirm before deleting an invoice.
    document.querySelectorAll(".delete-form").forEach(function (form) {
        form.addEventListener("submit", function (event) {
            if (!window.confirm("Are you sure you want to delete this invoice?")) {
                event.preventDefault();
            }
        });
    });

    filterstatus("all");
});
