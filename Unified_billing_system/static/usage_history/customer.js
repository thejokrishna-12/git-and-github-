//  SAMPLE USAGE RECORDS
let usageRecords = [

    {
        id: "USG-001",
        customerId: "CUST001",
        customer: "Vishnu",
        period: "Nov 2026",
        units: "500 units",
        status: "Saved / Verified"
    },

    {
        id: "USG-002",
        customerId: "CUST002",
        customer: "Hemanth",
        period: "Sep 2026",
        units: "700 units",
        status: "Pending Verification"
    },

    {
        id: "USG-003",
        customerId: "CUST003",
        customer: "Dhanapal",
        period: "Oct 2026",
        units: "850 units",
        status: "Saved / Verified"
    },

    {
        id: "USG-004",
        customerId: "CUST004",
        customer: "Charan",
        period: "Nov 2026",
        units: "120 units",
        status: "Saved / Verified"
    },

    {
        id: "USG-005",
        customerId: "CUST005",
        customer: "Varun Kumar",
        period: "Oct 2026",
        units: "950 units",
        status: "Saved / Verified"
    },

    {
        id: "USG-006",
        customerId: "CUST006",
        customer: "Dilli",
        period: "Nov 2026",
        units: "1020 units",
        status: "Pending Verification"
    },

    {
        id: "USG-007",
        customerId: "CUST007",
        customer: "Srikar Vamsi",
        period: "Dec 2026",
        units: "700 units",
        status: "Saved / Verified"
    }

];

// ACCESS CONTROL
// Customers each role is allowed to view (sample rule).
// A role that is not listed here sees nothing.

const currentRole = "Billing Operator";

const roleAccess = {
    "Billing Operator": ["CUST001", "CUST002", "CUST003", "CUST004", "CUST005", "CUST007"]
};

function getAllowedRecords() {

    const allowed = roleAccess[currentRole] || [];

    return usageRecords.filter(record => allowed.includes(record.customerId));

}

// Remove restricted customers from the dropdown

document.querySelectorAll("#customer option").forEach(option => {

    const allowed = roleAccess[currentRole] || [];

    if (option.value !== "ALL" && !allowed.includes(option.value)) {

        option.remove();

    }

});

let displayedRecords = getAllowedRecords();

// DISPLAY TABLE FUNCTION

function displayRecords(records) {

    const table = document.getElementById("usageTable");

    table.innerHTML = "";

    // Check if records are available

    if (records.length === 0) {

        table.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;padding:30px;">
                    No usage records found.
                </td>
            </tr>
        `;

    } else {

        records.forEach(record => {

            const row = document.createElement("tr");

            // Usage ID

            const idCell = document.createElement("td");

            idCell.textContent = record.id;

            row.appendChild(idCell);


            // Customer

            const customerCell = document.createElement("td");

            customerCell.textContent = record.customer;

            row.appendChild(customerCell);


            // Billing Period

            const periodCell = document.createElement("td");

            periodCell.textContent = record.period;

            row.appendChild(periodCell);


            // Units

            const unitsCell = document.createElement("td");

            unitsCell.textContent = record.units;

            row.appendChild(unitsCell);


            // Status

            const statusCell = document.createElement("td");

            const badge = document.createElement("span");

            const currentStatus =
                String(record.status).trim().toLowerCase();

            if (
                currentStatus.includes("saved") &&
                currentStatus.includes("verified")
            ) {

                badge.className = "status verified";

            } else if (currentStatus.includes("pending")) {

                badge.className = "status pending";

            } else {

                badge.className = "status";

            }

            badge.textContent = record.status;

            statusCell.appendChild(badge);

            row.appendChild(statusCell);

            // Action - View Details

            const actionCell = document.createElement("td");

            const viewButton = document.createElement("button");

            viewButton.className = "view-button";

            viewButton.textContent = "View Details";

            viewButton.addEventListener("click", function () {

                viewDetails(record.id);

            });

            actionCell.appendChild(viewButton);

            row.appendChild(actionCell);

            // Add row to table

            table.appendChild(row);

        });
    }
    // Update record count

    document.getElementById("recordCount").textContent =
        records.length + " Records";

    // Update footer

    document.getElementById("showingText").textContent =

        records.length === 0

            ? "Showing 0 records"

            : "Showing 1–" + records.length +
              " of " + records.length + " records";

}

// FILTER RECORDS FUNCTION

function filterRecords() {

    // Get selected customer

    const customer =document.getElementById("customer").value;

    // Get selected billing period

    const period = document.getElementById("period").value;

    // Filter customer and billing period

    displayedRecords = getAllowedRecords().filter(record => {

        const customerMatch =
            customer === "ALL" ||
            record.customerId === customer;

        const periodMatch =
            period === "ALL" ||
            record.period === period;

        return customerMatch && periodMatch;

    });

    // Display matching records

    displayRecords(displayedRecords);
    showMessage(
        displayedRecords.length + " records found."
    );

}
// RESET FILTERS FUNCTION

function resetFilters() {

    // Reset customer

    document.getElementById("customer").value = "ALL";

    // Reset billing period

    document.getElementById("period").value = "ALL";

   // Display all records

    displayedRecords = getAllowedRecords();

    displayRecords(displayedRecords);

    showMessage("Filters reset successfully!");

}
// EXPORT CSV FUNCTION

function exportCSV() {

    if (displayedRecords.length === 0) {

        showMessage("No records available to export.");

        return;

    }

    // CSV headings

    const headers = [

        "Usage ID",
        "Customer",
        "Customer ID",
        "Billing Period",
        "Units",
        "Status"
    ];

    // Convert records into rows

    const rows = displayedRecords.map(record => [
        record.id,
        record.customer,
        record.customerId,
        record.period,
        record.units,
        record.status

    ]);

    // Convert into CSV format

    const csv = [headers, ...rows]

        .map(row =>

            row.map(value =>

                '"' + String(value).replace(/"/g, '""') + '"'

            ).join(",")

        ).join("\n");

    // Create CSV file

    const blob = new Blob(

        ["\uFEFF" + csv],

        { type: "text/csv;charset=utf-8;" }

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "Usage_Records.csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

    showMessage("CSV exported successfully!");
}

// SYNC RECORDS FUNCTION

function syncRecords() {

    // Apply currently selected filters

    filterRecords();

    showMessage("Records synchronized successfully!");

}

// VIEW DETAILS FUNCTION

function viewDetails(id) {

    // Find selected record

    const record = getAllowedRecords().find(

        item => item.id === id

    );

    if (!record) return;

    const content =
        document.getElementById("detailsContent");

    content.innerHTML = "";

    // Details to display

    const details = [

        ["Usage ID", record.id],

        ["Customer", record.customer],

        ["Customer ID", record.customerId],

        ["Billing Period", record.period],

        ["Units", record.units],

        ["Status", record.status]

    ];

    // Display each detail

    details.forEach(([label, value]) => {

        const row = document.createElement("div");

        row.className = "detail-row";


        const first = document.createElement("span");

        first.textContent = label;


        const second = document.createElement("strong");

        second.textContent = value;


        row.appendChild(first);

        row.appendChild(second);

        content.appendChild(row);

    });

    // Open popup

    document.getElementById("detailsModal").style.display = "flex";

}
// CLOSE DETAILS POPUP

function closeModal() {

    document.getElementById("detailsModal").style.display = "none";

}

// Close popup when clicking outside

document.getElementById("detailsModal").addEventListener(

    "click",

    function(event) {

        if (event.target === this) {

            closeModal();

        }

    }

);

// VERIFY FOR BILLING FUNCTION

function verifyRecords() {

    if (displayedRecords.length === 0) {

        showMessage("No records available to verify.");

        return;

    }

    const pendingRecords = displayedRecords.filter(
        record => record.status !== "Saved / Verified"
    );

    if (pendingRecords.length === 0) {

        showMessage("All shown records are already verified.");

        return;

    }

    // Confirmation

    const confirmVerify = confirm(

        "Are you sure you want to verify " +

        pendingRecords.length +

        " pending record(s) for billing?"

    );

    if (!confirmVerify) return;

    // Update matching original records

    pendingRecords.forEach(record => {

        const originalRecord = usageRecords.find(

            item => item.id === record.id

        );

        if (originalRecord) {

            originalRecord.status = "Saved / Verified";

        }

    });

    // Refresh table (same records stay on screen)

    displayRecords(displayedRecords);


    showMessage("Records verified successfully!");

}

// NOTIFICATION FUNCTION

let messageTimer;

function showMessage(message) {

    const notification =
        document.getElementById("message");

    notification.textContent = message;

    notification.style.display = "block";

    clearTimeout(messageTimer);

    messageTimer = setTimeout(function() {

        notification.style.display = "none";

    }, 2500);

}

displayRecords(displayedRecords);
