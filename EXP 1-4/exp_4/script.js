const $ = id => document.getElementById(id);

let operation = "create";
let records = [];
window.records = records;
let alteredRecords = [];

function setStatus(message, type = "") {
    $("operationStatus").innerText = message || "";
    $("operationStatus").className = `status ${type}`.trim();
}

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function getData() {
    return {
        customerId: $("customerId").value.trim(),
        customerName: $("customerName").value.trim(),
        usn: $("usn").value.trim(),
        branch: $("branch").value.trim(),
        cupboardLength: Number($("cupboardLength").value),
        racks: Number($("racks").value),
        shelves: Number($("shelves").value),
        width: Number($("width").value),
        height: Number($("height").value),
        depth: Number($("depth").value),
        door: $("door").value
    };
}

function validate(d) {
    if (!d.customerName) return "Please enter Customer Name.";
    if (!d.cupboardLength || d.cupboardLength <= 0) return "Enter valid cupboard length.";
    if (!Number.isInteger(d.racks) || d.racks < 1 || d.racks > 5) return "Racks must be between 1 and 5.";
    if (!Number.isInteger(d.shelves) || d.shelves < 1 || d.shelves > 8) return "Shelves must be between 1 and 8.";
    if (d.width < 30 || d.width > 300) return "Width must be 30-300 cm.";
    if (d.height < 50 || d.height > 300) return "Height must be 50-300 cm.";
    if (d.depth < 20 || d.depth > 100) return "Depth must be 20-100 cm.";
    return "";
}

function suggest(d) {
    let message = "";
    if (d.racks > 3) message = "Suggestion: Use 2 or 3 racks.";
    else if (d.shelves > 6) message = "Suggestion: Use 4 to 6 shelves.";
    else if (d.width / d.racks < 50) message = "Suggestion: Increase width or reduce racks.";
    else if (d.height > 250) message = "Suggestion: Try height around 200-220 cm.";
    else if (d.depth > 70) message = "Suggestion: Try depth around 40-60 cm.";

    $("notification").innerText = message;
    $("notification").style.display = message ? "block" : "none";
}

function preview() {
    const d = getData();
    const errorText = validate(d);
    $("error").innerText = errorText;

    if (errorText) {
        $("preview").innerHTML = "";
        return;
    }

    suggest(d);
    $("dimensions").innerText = `Width: ${d.width} cm | Height: ${d.height} cm | Depth: ${d.depth} cm`;
    $("preview").innerHTML = "";

    for (let i = 0; i < d.racks; i++) {
        const rack = document.createElement("div");
        rack.className = "rack";

        const shelfBox = document.createElement("div");
        shelfBox.className = "shelves";

        for (let j = 0; j < d.shelves; j++) {
            const shelf = document.createElement("div");
            shelf.className = "shelf";
            shelfBox.appendChild(shelf);
        }

        rack.appendChild(shelfBox);

        if (d.door !== "open") {
            const door = document.createElement("div");
            door.className = `door ${d.door}`;
            door.innerText = d.door.toUpperCase();
            door.onclick = function () {
                this.classList.toggle("open");
            };
            rack.appendChild(door);
        }

        $("preview").appendChild(rack);
    }
}

function arrangementFromForm() {
    const d = getData();

    return {
        cupboardLength: d.cupboardLength,
        noOfCupboards: 1,
        noOfRacks: d.racks,
        noOfShelvesPerRack: d.shelves,
        doorType: d.door,
        width: d.width,
        height: d.height,
        depth: d.depth
    };
}

function fillForm(record) {
    if (!record) return;
    if (typeof refreshUpdateCounter === "function") {
        refreshUpdateCounter(record.customerId);
    }

    const a = record.currentArrangement || {};

    $("customerId").value = record.customerId || "";
    $("customerName").value = record.customerName || "";
    $("usn").value = record.usn || "";
    $("branch").value = record.branch || "";
    $("cupboardLength").value = a.cupboardLength ?? "";
    $("racks").value = a.noOfRacks ?? "";
    $("shelves").value = a.noOfShelvesPerRack ?? "";
    $("width").value = a.width ?? "";
    $("height").value = a.height ?? "";
    $("depth").value = a.depth ?? "";
    $("door").value = a.doorType || "sliding";
    $("error").innerText = "";

    preview();
}

function updateSelector() {
    const selector = $("recordSelector");
    const selected = selector.value;

    selector.innerHTML =
        `<option value="">-- Select a record --</option>`;

    for (const record of records) {
        const option = document.createElement("option");
        option.value = record.customerId;
        option.textContent =
            `${record.customerId} — ${record.customerName || "Unnamed"}`;
        selector.appendChild(option);
    }

    if (records.some(r => r.customerId === selected)) {
        selector.value = selected;
    }
}

function displayLiveData() {
    $("jsonOutput").textContent =
        JSON.stringify(records, null, 2);

    $("alteredJsonOutput").textContent =
        JSON.stringify(alteredRecords, null, 2);

    updateSelector();
}

async function loadData(showStatus = false) {
    try {
        const response = await fetch(
            "/api/data",
            { cache: "no-store" }
        );

        const payload = await response.json();

        if (!response.ok) {
            throw new Error(
                payload.error || "Unable to read both synchronized main data.json files."
            );
        }

        records =
            Array.isArray(payload)
                ? payload
                : [];
        window.records = records;

        displayLiveData();

        if (showStatus) {
            setStatus(
                `GET successful — ${records.length} record(s) loaded from the synchronized main data.json files.`,
                "success"
            );
        }
    } catch (error) {
        $("jsonOutput").textContent =
            `Unable to load data.json.\n${error.message}`;

        setStatus(error.message, "error");
    }
}

async function loadAlteredData() {
    try {
        const response = await fetch(
            "/api/alter",
            { cache: "no-store" }
        );

        const payload = await response.json();

        if (!response.ok) {
            throw new Error(
                payload.error || "Unable to read alter.json."
            );
        }

        alteredRecords =
            Array.isArray(payload)
                ? payload
                : [];

        $("alteredJsonOutput").textContent =
            JSON.stringify(alteredRecords, null, 2);
    } catch (error) {
        $("alteredJsonOutput").textContent =
            `Unable to load alter.json.\n${error.message}`;
    }
}

function setOperation(nextOperation) {
    operation = nextOperation;

    document.querySelectorAll(".operation-btn")
        .forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.operation === operation
            );
        });

    const selectorNeeded =
        ["update", "alter", "delete"].includes(operation);

    $("recordSelectorWrap")
        .classList.toggle("hidden", !selectorNeeded);

    $("updateCounterWrap")
        .classList.toggle("hidden", operation !== "update");

    $("deletePanel")
        .classList.toggle(
            "hidden",
            operation !== "delete"
        );

    $("alterInputWrap")
        .classList.toggle(
            "hidden",
            operation !== "alter"
        );

    if (operation !== "alter") {
        $("alterError").innerText = "";
    }

    $("configuration")
        .classList.toggle(
            "delete-mode",
            operation === "delete"
        );

    if (operation === "create") {
        $("formTitle").innerText =
            "Create Customer";

        $("submit").innerText =
            "Create Customer (POST)";

        $("customerId").value = "";
        $("customerName").value = "";
        $("usn").value = "";
        $("branch").value = "";

        setStatus(
            "CREATE uses POST /api/data. Customer ID will be generated from both synchronized main data.json files."
        );
    } else if (operation === "update") {
        $("formTitle").innerText =
            "Update Customer";

        $("submit").innerText =
            "Update Customer (PUT)";

        setStatus(
            "UPDATE uses PUT /api/data/:id. The same Customer ID is kept in both synchronized main data.json files."
        );
    } else if (operation === "alter") {
        $("formTitle").innerText =
            "Alter Customer / Rack Configuration";

        $("submit").innerText =
            "Alter Customer (POST)";

        setStatus(
            "ALTER uses POST /api/alter/:id. The both synchronized main data.json files stays unchanged; only alter.json is updated."
        );
    } else {
        $("formTitle").innerText =
            "Delete Customer";

        $("submit").innerText =
            "Delete uses the panel below";

        setStatus(
            "DELETE uses DELETE /api/data/:id and removes the record from both synchronized main data.json files."
        );
    }

    const selectedRecord =
        records.find(
            r => r.customerId === $("recordSelector").value
        );

    if (selectorNeeded && selectedRecord) {
        fillForm(selectedRecord);
    }

    // Refresh the React counter whenever UPDATE is opened, including when
    // the customer was selected before switching to UPDATE.
    if (operation === "update" && selectedRecord && typeof window.refreshUpdateCounter === "function") {
        window.refreshUpdateCounter(selectedRecord.customerId);
    }

    if (operation === "delete") {
        updateDeletePreview();
    }
}

function updateDeletePreview() {
    const id = $("recordSelector").value;

    const record =
        records.find(r => r.customerId === id);

    $("deleteRecordPreview").innerHTML =
        record
            ? `<strong>Customer ID:</strong> ${escapeHtml(record.customerId)}
               <br><strong>Customer Name:</strong> ${escapeHtml(record.customerName)}
               <br><strong>Rack Data:</strong>
               <pre>${escapeHtml(JSON.stringify(record.currentArrangement || {}, null, 2))}</pre>`
            : "Select a record above to see what will be deleted.";
}

async function submitAlter(customerId, alterFields) {
    try {
        const response = await fetch(
            `/api/alter/${encodeURIComponent(customerId)}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    customerId,
                    alterFields
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "ALTER request failed."
            );
        }

        // ALTER is intentionally separate from the synchronized main data.
        await loadData(false);
        await loadAlteredData();

        $("customerId").value = customerId;
        $("alterFields").innerHTML = "";
        addAlterField();
        $("alterError").innerText = "";

        setStatus(
            `ALTER successful — ${customerId} was stored only in Experiment 3 alter.json.`,
            "success"
        );

        const previous = result.record?.previousArrangement || {};
        const current = result.record?.currentArrangement || {};

        $("result").innerHTML =
            `<strong>✓ ALTER successful.</strong>
             <br><br>
             <strong>Customer ID:</strong> ${escapeHtml(result.record?.customerId || customerId)}
             <br><strong>USN:</strong> ${escapeHtml(result.record?.usn || "")}
             <br><strong>Branch:</strong> ${escapeHtml(result.record?.branch || "")}
             <br><br><strong>Previous Arrangement</strong>
             <pre>${escapeHtml(JSON.stringify(previous, null, 2))}</pre>
             <strong>Current Arrangement</strong>
             <pre>${escapeHtml(JSON.stringify(current, null, 2))}</pre>`;

        $("result").style.color = "green";
    } catch (error) {
        setStatus(error.message, "error");
        $("alterError").innerText = error.message;
        $("result").innerText = error.message;
        $("result").style.color = "red";
    }
}

function addAlterField() {
    const container = $("alterFields");

    const row = document.createElement("div");
    row.className = "alter-field-row";

    row.innerHTML = `
        <div class="alter-field-input">
            <label>Field Name</label>
            <input type="text" class="alter-field-name" placeholder="e.g. Address">
        </div>
        <div class="alter-field-input">
            <label>New Value</label>
            <input type="text" class="alter-field-value" placeholder="e.g. Bangalore">
        </div>
        <button type="button" class="remove-alter-field danger">Remove</button>
    `;

    row.querySelector(".remove-alter-field").onclick = () => {
        row.remove();

        if (!container.children.length) {
            addAlterField();
        }
    };

    container.appendChild(row);
}

function getAlterFields() {
    const fields = {};

    document.querySelectorAll(".alter-field-row").forEach(row => {
        const fieldName = row.querySelector(".alter-field-name").value.trim();
        const fieldValue = row.querySelector(".alter-field-value").value.trim();

        if (fieldName) {
            fields[fieldName] = fieldValue;
        }
    });

    return fields;
}

async function submitRecord() {
    if (operation === "delete") {
        return;
    }

    const d = getData();

    // ALTER has its own input and validation. It must not depend on or
    // submit the normal CREATE/UPDATE rack configuration fields.
    if (operation === "alter") {
        if (!d.customerId) {
            setStatus(
                "Select an existing Customer ID first.",
                "error"
            );
            return;
        }

        const alterFields = getAlterFields();
        $("alterError").innerText = "";

        if (!Object.keys(alterFields).length) {
            $("alterError").innerText = "Please add at least one ALTER field and enter a value.";
            setStatus(
                "Please add at least one ALTER field and enter a value.",
                "error"
            );
            return;
        }

        for (const [fieldName, fieldValue] of Object.entries(alterFields)) {
            if (!fieldValue) {
                $("alterError").innerText =
                    `Please enter a value for "${fieldName}".`;
                setStatus(
                    `Please enter a value for "${fieldName}".`,
                    "error"
                );
                return;
            }
        }

        await submitAlter(d.customerId, alterFields);
        return;
    }

    const errorText = validate(d);

    if (errorText) {
        $("error").innerText = errorText;
        return;
    }

    const selectedRecord =
        records.find(
            r => r.customerId === d.customerId
        );

    const payload = {
        customerName: d.customerName,
        usn: d.usn,
        branch: d.branch,
        previousArrangement:
            operation === "create"
                ? null
                : (
                    selectedRecord?.currentArrangement ||
                    null
                ),
        currentArrangement:
            arrangementFromForm()
    };

    let url = "/api/data";
    let method = "POST";

    if (operation === "update") {
        if (!d.customerId) {
            setStatus(
                "Select an existing Customer ID first.",
                "error"
            );
            return;
        }

        url =
            `/api/data/${encodeURIComponent(d.customerId)}`;

        method = "PUT";
    }

    try {
        const response = await fetch(url, {
            method,
            headers: {
                "Content-Type":
                    "application/json"
            },
            body:
                JSON.stringify(payload)
        });

        const result =
            await response.json();

        if (!response.ok) {
            throw new Error(
                result.error ||
                "Request failed."
            );
        }

        await loadData(false);
        await loadAlteredData();

        if (operation === "update" && typeof window.refreshUpdateCounter === "function") {
            await window.refreshUpdateCounter(d.customerId);
        }

        const savedId =
            result.record?.customerId ||
            d.customerId;

        $("customerId").value =
            savedId;

        setStatus(
            `${method} successful — ${savedId} is now saved in the synchronized main data.json files.`,
            "success"
        );

        $("result").innerText =
            result.message ||
            "Operation successful.";

        $("result").style.color =
            "green";
    } catch (error) {
        setStatus(
            error.message,
            "error"
        );

        $("result").innerText =
            error.message;

        $("result").style.color =
            "red";
    }
}

async function deleteRecord() {
    const id =
        $("recordSelector").value;

    const record =
        records.find(
            r => r.customerId === id
        );

    if (!record) {
        setStatus(
            "Select a record to delete.",
            "error"
        );
        return;
    }

    if (
        !confirm(
            `Delete ${record.customerId} (${record.customerName}) from Experiment 2/data.json, Experiment 3/data.json, and Experiment 3/alter.json?`
        )
    ) {
        return;
    }

    try {
        const response =
            await fetch(
                `/api/data/${encodeURIComponent(id)}`,
                {
                    method: "DELETE"
                }
            );

        const result =
            await response.json();

        if (!response.ok) {
            throw new Error(
                result.error ||
                "Delete failed."
            );
        }

        await loadData(false);
        await loadAlteredData();

        $("customerId").value = "";

        setStatus(
            `DELETE successful — ${id} was removed from Experiment 2/data.json, Experiment 3/data.json, and Experiment 3/alter.json.`,
            "success"
        );

        $("result").innerText =
            result.message;

        $("result").style.color =
            "green";

        updateDeletePreview();
    } catch (error) {
        setStatus(
            error.message,
            "error"
        );

        $("result").innerText =
            error.message;

        $("result").style.color =
            "red";
    }
}

$("addAlterField").onclick =
    addAlterField;

$("submit").onclick =
    submitRecord;

$("confirmDelete").onclick =
    deleteRecord;

$("refreshData").onclick =
    async () => {
        await loadData(true);
        await loadAlteredData();
    };

document.querySelectorAll(".operation-btn")
    .forEach(button => {
        button.onclick =
            () => setOperation(
                button.dataset.operation
            );
    });

$("recordSelector").onchange =
    function () {
        const record =
            records.find(
                r => r.customerId === this.value
            );

        if (record) {
            fillForm(record);
        }

        if (operation === "delete") {
            updateDeletePreview();
        }
    };

$("redesign").onclick =
    function () {
        const id =
            $("customerId").value;

        const name =
            $("customerName").value;

        $("cupboardLength").value = "6";
        $("racks").value = "2";
        $("shelves").value = "4";
        $("width").value = "100";
        $("height").value = "200";
        $("depth").value = "40";
        $("door").value = "sliding";

        $("customerId").value = id;
        $("customerName").value = name;

        $("result").innerText =
            id
                ? "Design reset. Customer ID and Name kept."
                : "Design reset. Customer ID will be generated automatically when you submit.";

        $("result").style.color =
            "#b13b32";

        preview();
    };

$("yes").onclick =
    function () {
        $("result").innerText =
            "✓ Design approved.";

        $("result").style.color =
            "green";
    };

$("no").onclick =
    function () {
        $("result").innerText =
            "Change the values above. Preview updates instantly.";

        $("result").style.color =
            "#b13b32";
    };

[
    "cupboardLength",
    "racks",
    "shelves",
    "width",
    "height",
    "depth"
].forEach(id => {
    $(id).addEventListener(
        "input",
        preview
    );
});

$("door").addEventListener(
    "change",
    preview
);

preview();
addAlterField();

$("recordSelector").addEventListener("change", () => {
    const selected = records.find(
        record => record.customerId === $("recordSelector").value
    );
    if (selected && typeof refreshUpdateCounter === "function") {
        refreshUpdateCounter(selected.customerId);
    } else if (typeof renderUpdateCounter === "function") {
        renderUpdateCounter("", "", 0);
    }
});

loadData();
loadAlteredData();
