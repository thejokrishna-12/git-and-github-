
// Plan details

const planDetails = {

    "Basic Plan": {
        price: 199,
        frequency: "Monthly"
    },

    "Standard Plan": {
        price: 499,
        frequency: "Quarterly"
    },

    "Premium Plan": {
        price: 999,
        frequency: "Yearly"
    },

    "Enterprise Plan": {
        price: 1999,
        frequency: "Yearly"
    }

};


// Get HTML elements

const planName = document.getElementById("planName");
const planPrice = document.getElementById("planPrice");
const billingFrequency = document.getElementById("billingFrequency");
const planForm = document.getElementById("planForm");
const planTable = document.getElementById("planTable");
const message = document.getElementById("message");


// Store subscription plans

let plans = [];

try {
    const savedPlans = JSON.parse(localStorage.getItem("ubs_uc11_plans") || "[]");
    if (Array.isArray(savedPlans)) {
        plans = savedPlans;
    }
} catch (error) {
    console.warn("Saved subscription plans could not be loaded.", error);
}

function savePlans() {
    try {
        localStorage.setItem("ubs_uc11_plans", JSON.stringify(plans));
        return true;
    } catch (error) {
        return false;
    }
}


// Automatically change price and frequency

planName.addEventListener("change", function () {

    const selectedPlan = planName.value;

    if (planDetails[selectedPlan]) {

        planPrice.value = planDetails[selectedPlan].price;

        billingFrequency.value =
            planDetails[selectedPlan].frequency;

    } else {

        planPrice.value = "";
        billingFrequency.value = "";

    }

    billingFrequency.classList.toggle("frequency-selected", Boolean(billingFrequency.value));

});


// Save subscription plan

planForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const name = planName.value;
    const price = Number(planPrice.value);
    const frequency = billingFrequency.value;

    // Validation

    if (!name || !price || price <= 0 || !frequency) {

        message.innerText = "Please select a valid plan.";
        message.style.color = "red";

        return;
    }

    // Duplicate validation

    const duplicate = plans.some(function (plan) {
        return plan.name === name &&
               plan.frequency === frequency;
    });

    if (duplicate) {

        message.innerText = "This plan already exists!";
        message.style.color = "red";

        return;
    }

    // Create plan object

    const newPlan = {
        name: name,
        price: price,
        frequency: frequency,
        status: "Active"
    };

    plans.push(newPlan);

    displayPlans();

    if (savePlans()) {
        message.innerText = "Subscription Plan Saved Successfully!";
        message.style.color = "green";
    } else {
        message.innerText = "Plan added for this session only. Browser storage is unavailable.";
        message.style.color = "red";
    }

    planForm.reset();
    billingFrequency.classList.remove("frequency-selected");

});


// Display plans in table

function displayPlans() {

    planTable.innerHTML = "";

    plans.forEach(function (plan, index) {

        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = plan.name;

        const priceCell = document.createElement("td");
        priceCell.textContent = "₹" + plan.price;

        const frequencyCell = document.createElement("td");
        const frequencyBadge = document.createElement("span");
        frequencyBadge.className = "frequency-badge";
        frequencyBadge.textContent = plan.frequency;
        frequencyCell.appendChild(frequencyBadge);

        const statusCell = document.createElement("td");
        statusCell.textContent = plan.status;

        const actionCell = document.createElement("td");

        const button = document.createElement("button");

        button.className = "action-btn";

        button.textContent =
            plan.status === "Active" ? "Deactivate" : "Activate";

        button.addEventListener("click", function () {

            toggleStatus(index);

        });

        actionCell.appendChild(button);

        row.appendChild(nameCell);
        row.appendChild(priceCell);
        row.appendChild(frequencyCell);
        row.appendChild(statusCell);
        row.appendChild(actionCell);

        planTable.appendChild(row);

    });

}


// Activate / Deactivate plan

function toggleStatus(index) {

    if (plans[index].status === "Active") {

        plans[index].status = "Inactive";

    } else {

        plans[index].status = "Active";

    }

    displayPlans();

    if (!savePlans()) {
        message.innerText = "Status changed for this session only. Browser storage is unavailable.";
        message.style.color = "red";
    }

}

// Display saved subscription plans when the page loads.
displayPlans();
