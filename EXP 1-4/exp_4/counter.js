const counterRoot = ReactDOM.createRoot(document.getElementById("reactUpdateCounter"));

function UpdateCounter({ customerId, customerName, counter }) {
    return React.createElement(
        "div",
        { className: "react-counter-content" },
        React.createElement("span", { className: "counter-customer" },
            customerId ? `${customerId} — ${customerName || "Customer"}` : "Select a customer"),
        React.createElement("strong", { className: "counter-value" },
            `Count = ${Number(counter) || 0}`)
    );
}

function renderUpdateCounter(customerId, customerName, counter) {
    counterRoot.render(
        React.createElement(UpdateCounter, {
            customerId,
            customerName,
            counter
        })
    );
}

async function refreshUpdateCounter(customerId) {
    if (!customerId) {
        renderUpdateCounter("", "", 0);
        return;
    }

    try {
        const response = await fetch("/api/count", { cache: "no-store" });
        const rows = await response.json();
        if (!response.ok) throw new Error(rows.error || "Unable to load update count.");

        const item = Array.isArray(rows)
            ? rows.find(row => String(row.id).toUpperCase() === String(customerId).toUpperCase())
            : null;

        const selected = Array.isArray(window.records)
            ? window.records.find(row => row.customerId === customerId)
            : null;

        renderUpdateCounter(
            customerId,
            item?.name || selected?.customerName || "",
            item?.counter || 0
        );
    } catch (error) {
        renderUpdateCounter(customerId, "", "Unavailable");
    }
}

renderUpdateCounter("", "", 0);
