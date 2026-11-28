// Experiment 4 React customer update counter.
// This file intentionally uses React.createElement so app.jsx runs directly
// in the browser without requiring Babel or a build step.
(function () {
    const mount = document.getElementById("reactUpdateCounter");
    if (!mount || !window.React || !window.ReactDOM) {
        console.error("React counter could not start: React libraries or mount element missing.");
        return;
    }
    const root = ReactDOM.createRoot(mount);

    function Counter(props) {
        return React.createElement("div", { className: "react-counter-content" },
            React.createElement("span", { className: "counter-customer" },
                props.customerId ? props.customerId + " — " + (props.customerName || "Customer") : "Select a customer"),
            React.createElement("p", { className: "counter-value" },
                "Update Count: " + (props.error ? "Unavailable" : Number(props.count) || 0))
        );
    }

    function render(customerId, customerName, count, error) {
        root.render(React.createElement(Counter, {
            customerId: customerId || "",
            customerName: customerName || "",
            count: count == null ? 0 : count,
            error: !!error
        }));
    }

    async function refresh(customerId) {
        if (!customerId) { render("", "", 0, false); return; }
        try {
            const key = String(customerId).trim().toUpperCase();
            const responses = await Promise.all([
                fetch("/api/count", { cache: "no-store" }),
                fetch("/api/data", { cache: "no-store" })
            ]);
            const countRows = await responses[0].json();
            const records = await responses[1].json();
            if (!responses[0].ok) throw new Error("Unable to load count.json");
            if (!responses[1].ok) throw new Error("Unable to load customer data");
            const countRow = Array.isArray(countRows) ? countRows.find(x => String(x.id || "").trim().toUpperCase() === key) : null;
            const record = Array.isArray(records) ? records.find(x => String(x.customerId || "").trim().toUpperCase() === key) : null;
            render(customerId, (countRow && countRow.name) || (record && record.customerName) || "", countRow ? countRow.counter : 0, false);
        } catch (err) {
            console.error("Customer update counter refresh failed:", err);
            render(customerId, "", 0, true);
        }
    }

    window.renderUpdateCounter = render;
    window.refreshUpdateCounter = refresh;
    render("", "", 0, false);
})();
