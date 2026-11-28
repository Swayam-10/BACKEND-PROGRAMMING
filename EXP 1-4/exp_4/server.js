const express = require("express");
const fs = require("fs/promises");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const EXP2_DATA_FILE = path.resolve(
    __dirname,
    "../exp_2/exp_2_testing/data.json"
);

const EXP3_DATA_FILE = path.join(
    __dirname,
    "data.json"
);

const ALTER_FILE = path.join(
    __dirname,
    "alter.json"
);

const COUNT_FILE = path.join(
    __dirname,
    "count.json"
);

const PUBLIC_DIR = __dirname;

app.use(express.json({ limit: "1mb" }));

// Serve app.jsx as executable JavaScript (Express static may not assign a
// browser-executable MIME type to the .jsx extension).
app.get("/app.jsx", (req, res) => {
    res.type("application/javascript").sendFile(path.join(__dirname, "app.jsx"));
});

async function readJsonArray(filePath, missingAsEmpty = false) {
    try {
        const raw = await fs.readFile(filePath, "utf8");

        if (!raw.trim()) {
            return [];
        }

        const data = JSON.parse(raw);

        if (!Array.isArray(data)) {
            throw new Error(
                `${path.basename(filePath)} must contain a JSON array.`
            );
        }

        return data;
    } catch (error) {
        if (error.code === "ENOENT" && missingAsEmpty) {
            return [];
        }

        if (error.code === "ENOENT") {
            throw new Error(
                `Required JSON file is missing: ${filePath}`
            );
        }

        if (error instanceof SyntaxError) {
            throw new Error(
                `${path.basename(filePath)} contains invalid JSON.`
            );
        }

        throw error;
    }
}

async function writeJsonArray(filePath, data) {
    const tempFile = `${filePath}.tmp`;

    await fs.writeFile(
        tempFile,
        JSON.stringify(data, null, 2),
        "utf8"
    );

    await fs.rename(tempFile, filePath);
}

// Experiment 2 is the source for synchronization.
// Whenever Experiment 3 reads main data, its own data.json is refreshed
// from Experiment 2's data.json so both files contain the same main data.
async function syncMainData() {
    const data = await readJsonArray(EXP2_DATA_FILE);

    // Backfill the newly introduced fields for older records without
    // changing any existing customer/configuration values.
    const normalizedData = data.map(record => ({
        ...record,
        usn: String(record.usn ?? "").trim(),
        branch: String(record.branch ?? "").trim()
    }));

    await writeJsonArray(EXP2_DATA_FILE, normalizedData);
    await writeJsonArray(EXP3_DATA_FILE, normalizedData);

    return normalizedData;
}

// For CREATE/UPDATE/DELETE in Experiment 3, both main data.json files
// are written from the same in-memory array.
async function writeMainData(data) {
    await writeJsonArray(EXP2_DATA_FILE, data);
    await writeJsonArray(EXP3_DATA_FILE, data);
}

// DELETE must update all three JSON locations before returning success.
// The three temporary files are prepared first so a write failure does not
// leave a successfully deleted record in only one of the locations.
async function writeAllDataFiles(mainData, alterData) {
    const files = [
        [EXP2_DATA_FILE, mainData],
        [EXP3_DATA_FILE, mainData],
        [ALTER_FILE, alterData]
    ];

    const tempFiles = files.map(([filePath]) =>
        `${filePath}.delete-tmp`
    );

    try {
        await Promise.all(
            files.map(([filePath, data], index) =>
                fs.writeFile(
                    tempFiles[index],
                    JSON.stringify(data, null, 2),
                    "utf8"
                )
            )
        );

        // Replace each destination only after every new file has been written.
        for (let index = 0; index < files.length; index++) {
            await fs.rename(tempFiles[index], files[index][0]);
        }
    } catch (error) {
        await Promise.all(
            tempFiles.map(filePath =>
                fs.unlink(filePath).catch(() => {})
            )
        );
        throw error;
    }
}

async function readCountData() {
    return readJsonArray(COUNT_FILE, true);
}

async function writeCountData(data) {
    await writeJsonArray(COUNT_FILE, data);
}

function sameUpdateData(existing, incoming) {
    const oldData = {
        customerName: String(existing.customerName ?? "").trim(),
        usn: String(existing.usn ?? "").trim(),
        branch: String(existing.branch ?? "").trim(),
        currentArrangement: existing.currentArrangement || {}
    };
    const newData = {
        customerName: String(incoming.customerName ?? "").trim(),
        usn: String(incoming.usn ?? "").trim(),
        branch: String(incoming.branch ?? "").trim(),
        currentArrangement: incoming.currentArrangement || {}
    };
    return JSON.stringify(oldData) === JSON.stringify(newData);
}

async function readAlterData() {
    return readJsonArray(ALTER_FILE, true);
}

async function writeAlterData(data) {
    await writeJsonArray(ALTER_FILE, data);
}

function cleanId(id) {
    return String(id ?? "").trim();
}

function findRecordIndex(data, customerId) {
    const wanted = cleanId(customerId).toUpperCase();

    return data.findIndex(
        record =>
            cleanId(record.customerId).toUpperCase() === wanted
    );
}

function validatePayload(payload) {
    if (
        !payload ||
        typeof payload !== "object" ||
        Array.isArray(payload)
    ) {
        return "Request body must contain a JSON object.";
    }

    if (!String(payload.customerName ?? "").trim()) {
        return "Customer Name is required.";
    }

    if (
        !payload.currentArrangement ||
        typeof payload.currentArrangement !== "object" ||
        Array.isArray(payload.currentArrangement)
    ) {
        return "Rack configuration is required.";
    }

    return "";
}

function generateCustomerId(data) {
    const existingIds = new Set(
        data.map(record =>
            cleanId(record.customerId).toUpperCase()
        )
    );

    let highest = 0;

    for (const id of existingIds) {
        const match = /^CUS(\d+)$/.exec(id);

        if (match) {
            highest = Math.max(
                highest,
                Number(match[1])
            );
        }
    }

    let next = highest + 1;

    while (
        existingIds.has(
            `CUS${String(next).padStart(3, "0")}`
        )
    ) {
        next++;
    }

    return `CUS${String(next).padStart(3, "0")}`;
}

// GET main data.
// This also synchronizes Experiment 3/data.json from Experiment 2/data.json.
app.get("/api/data", async (req, res) => {
    try {
        const data = await syncMainData();

        res.status(200).json(data);
    } catch (error) {
        console.error("GET /api/data:", error);

        res.status(500).json({
            error:
                error.message ||
                "Unable to synchronize main data.json files."
        });
    }
});

// GET ALTER data.
app.get("/api/alter", async (req, res) => {
    try {
        const data = await readAlterData();

        res.status(200).json(data);
    } catch (error) {
        console.error("GET /api/alter:", error);

        res.status(500).json({
            error:
                error.message ||
                "Unable to read alter.json."
        });
    }
});

// GET update counters used by the ReactJS counter component.
app.get("/api/count", async (req, res) => {
    try {
        res.status(200).json(await readCountData());
    } catch (error) {
        res.status(500).json({
            error: error.message || "Unable to read count.json."
        });
    }
});

// Backward-compatible GET route for the previous frontend/API name.
app.get("/api/altered", async (req, res) => {
    try {
        const data = await readAlterData();

        res.status(200).json(data);
    } catch (error) {
        console.error("GET /api/altered:", error);

        res.status(500).json({
            error:
                error.message ||
                "Unable to read alter.json."
        });
    }
});

// POST - CREATE.
// Writes the same resulting array to BOTH main data.json files.
app.post("/api/data", async (req, res) => {
    try {
        const validationError =
            validatePayload(req.body);

        if (validationError) {
            return res.status(400).json({
                error: validationError
            });
        }

        const data = await syncMainData();
        const incoming = req.body;

        const customerId =
            generateCustomerId(data);

        const newRecord = {
            customerId,
            customerName:
                String(incoming.customerName).trim(),
            usn:
                String(incoming.usn ?? "").trim(),
            branch:
                String(incoming.branch ?? "").trim(),
            previousArrangement:
                incoming.previousArrangement ?? null,
            currentArrangement:
                incoming.currentArrangement
        };

        data.push(newRecord);

        await writeMainData(data);

        res.status(201).json({
            message:
                "CREATE successful. Both Experiment 2/data.json and Experiment 3/data.json were updated.",
            record: newRecord,
            data
        });
    } catch (error) {
        console.error("POST /api/data:", error);

        res.status(500).json({
            error:
                error.message ||
                "Unable to create record."
        });
    }
});

// PUT - UPDATE.
// Customer ID remains unchanged.
app.put("/api/data/:id", async (req, res) => {
    try {
        const requestedId =
            decodeURIComponent(
                cleanId(req.params.id)
            );

        if (!requestedId) {
            return res.status(400).json({
                error: "Customer ID is required."
            });
        }

        const validationError =
            validatePayload(req.body);

        if (validationError) {
            return res.status(400).json({
                error: validationError
            });
        }

        const data = await syncMainData();
        const index =
            findRecordIndex(
                data,
                requestedId
            );

        if (index === -1) {
            return res.status(404).json({
                error:
                    `Customer ${requestedId} was not found.`
            });
        }

        const existing = data[index];
        const incoming = req.body;
        const hasChanges = !sameUpdateData(existing, incoming);

        const updatedRecord = {
            ...existing,
            customerId:
                existing.customerId,
            customerName:
                String(incoming.customerName).trim(),
            usn:
                String(incoming.usn ?? "").trim(),
            branch:
                String(incoming.branch ?? "").trim(),
            previousArrangement:
                incoming.previousArrangement ??
                existing.previousArrangement ??
                null,
            currentArrangement:
                incoming.currentArrangement
        };

        data[index] = updatedRecord;

        await writeMainData(data);

        // Increment the selected customer's counter only for a real data change.
        const countData = await readCountData();
        const countIndex = countData.findIndex(
            item => cleanId(item.id).toUpperCase() === cleanId(requestedId).toUpperCase()
        );

        let counter = countIndex === -1 ? 0 : Number(countData[countIndex].counter) || 0;
        if (hasChanges) counter += 1;

        const countRecord = {
            id: updatedRecord.customerId,
            name: updatedRecord.customerName,
            counter
        };

        if (countIndex === -1) {
            countData.push(countRecord);
        } else {
            countData[countIndex] = countRecord;
        }
        await writeCountData(countData);

        res.status(200).json({
            message: hasChanges
                ? `UPDATE successful. Update count for ${updatedRecord.customerId} is ${counter}.`
                : `No changes detected. Update count remains ${counter}.`,
            record: updatedRecord,
            counter,
            changed: hasChanges,
            data
        });
    } catch (error) {
        console.error("PUT /api/data/:id:", error);

        res.status(500).json({
            error:
                error.message ||
                "Unable to update record."
        });
    }
});

// DELETE.
// Removes the same Customer ID from Experiment 2/data.json,
// Experiment 3/data.json, and Experiment 3/alter.json.
app.delete("/api/data/:id", async (req, res) => {
    try {
        const requestedId =
            decodeURIComponent(
                cleanId(req.params.id)
            );

        if (!requestedId) {
            return res.status(400).json({
                error: "Customer ID is required."
            });
        }

        // Use Experiment 2 as the source of truth for the main data, then
        // remove the selected Customer ID from all three JSON locations.
        const data = await syncMainData();
        const index =
            findRecordIndex(
                data,
                requestedId
            );

        if (index === -1) {
            return res.status(404).json({
                error:
                    `Customer ${requestedId} was not found in the main data.json.`
            });
        }

        const alterData = await readAlterData();
        const countData = await readCountData();
        const [deletedRecord] =
            data.splice(index, 1);

        // Remove the same Customer ID from alter.json and count.json too.
        const filteredCountData = countData.filter(
            item =>
                cleanId(item.id).toUpperCase() !==
                cleanId(requestedId).toUpperCase()
        );

        // Remove the same Customer ID from alter.json too.
        const filteredAlterData = alterData.filter(
            record =>
                cleanId(record.customerId).toUpperCase() !==
                cleanId(requestedId).toUpperCase()
        );

        // Do not return success until all three files have been written.
        await writeAllDataFiles(
            data,
            filteredAlterData
        );
        await writeCountData(filteredCountData);

        res.status(200).json({
            message:
                "DELETE successful. The record was removed from Experiment 2/data.json, Experiment 3/data.json, and Experiment 3/alter.json.",
            record: deletedRecord,
            data,
            alterData: filteredAlterData
        });
    } catch (error) {
        console.error("DELETE /api/data/:id:", error);

        res.status(500).json({
            error:
                error.message ||
                "Unable to delete record from all JSON files."
        });
    }
});

function validateAlterPayload(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        return "Request body must contain a JSON object.";
    }

    if (
        !payload.alterFields ||
        typeof payload.alterFields !== "object" ||
        Array.isArray(payload.alterFields)
    ) {
        return "At least one ALTER field is required.";
    }

    const entries = Object.entries(payload.alterFields);

    if (!entries.length) {
        return "At least one ALTER field is required.";
    }

    const reservedFields = new Set([
        "customerId",
        "customerName",
        "usn",
        "branch",
        "previousArrangement",
        "currentArrangement"
    ]);

    for (const [fieldName, fieldValue] of entries) {
        const cleanFieldName = String(fieldName ?? "").trim();

        if (!cleanFieldName) {
            return "ALTER Field Name is required.";
        }

        if (reservedFields.has(cleanFieldName)) {
            return `"${cleanFieldName}" is reserved and cannot be used as an ALTER field.`;
        }

        if (!String(fieldValue ?? "").trim()) {
            return `A value is required for ALTER field "${cleanFieldName}".`;
        }
    }

    return "";
}

async function alterRecord(req, res) {
    try {
        const requestedId =
            cleanId(
                req.params.id ??
                req.body?.customerId
            );

        if (!requestedId) {
            return res.status(400).json({
                error: "Customer ID is required."
            });
        }

        const validationError =
            validateAlterPayload(req.body);

        if (validationError) {
            return res.status(400).json({
                error: validationError
            });
        }

        // Experiment 2/data.json is the source of truth for the customer's
        // existing configuration. ALTER never writes back to either main file.
        const mainData =
            await readJsonArray(EXP2_DATA_FILE);

        const index =
            findRecordIndex(
                mainData,
                requestedId
            );

        if (index === -1) {
            return res.status(404).json({
                error:
                    `Customer ${requestedId} was not found in data.json.`
            });
        }

        const original = mainData[index];
        const incomingFields = req.body.alterFields;

        // Snapshot the complete configuration before ALTER.
        const previousArrangement = {
            ...(original.currentArrangement || {})
        };

        // Build the post-ALTER arrangement without changing data.json.
        const currentArrangement = {
            ...previousArrangement
        };

        for (const [fieldName, fieldValue] of Object.entries(incomingFields)) {
            currentArrangement[String(fieldName).trim()] =
                String(fieldValue).trim();
        }

        const alteredRecord = {
            customerId: original.customerId,
            customerName: original.customerName || "",
            usn: original.usn || "",
            branch: original.branch || "",
            previousArrangement,
            currentArrangement,
            alteredFields: Object.fromEntries(
                Object.entries(incomingFields).map(
                    ([fieldName, fieldValue]) => [
                        String(fieldName).trim(),
                        String(fieldValue).trim()
                    ]
                )
            ),
            alteredAt: new Date().toISOString()
        };

        const alterData =
            await readAlterData();

        const alterIndex =
            findRecordIndex(
                alterData,
                original.customerId
            );

        if (alterIndex === -1) {
            alterData.push(alteredRecord);
        } else {
            // Keep one current ALTER record per Customer ID, matching the
            // existing project's behavior and delete synchronization.
            alterData[alterIndex] = alteredRecord;
        }

        // ALTER writes ONLY to Experiment 3/alter.json.
        await writeAlterData(alterData);

        res.status(200).json({
            message:
                "ALTER successful. Previous and current arrangements were saved only in Experiment 3/alter.json. Both main data.json files remain unchanged.",
            record: alteredRecord,
            data: alterData
        });
    } catch (error) {
        console.error("ALTER:", error);

        res.status(500).json({
            error:
                error.message ||
                "Unable to alter record."
        });
    }
}

// User-facing ALTER endpoint.
app.post("/api/alter", alterRecord);

// Compatibility route used by the existing frontend.
// It performs exactly the same ALTER-only behavior.
app.post("/api/alter/:id", alterRecord);

app.use(
    express.static(PUBLIC_DIR, {
        index: "index.html",
        extensions: ["html"],
        setHeaders(res, filePath) {
            if (filePath.toLowerCase().endsWith(".jsx")) {
                res.setHeader("Content-Type", "text/javascript; charset=utf-8");
            }
        }
    })
);

app.use((req, res) => {
    res.status(404).json({
        error: "Route not found."
    });
});

app.use((error, req, res, next) => {
    console.error(
        "Unhandled server error:",
        error
    );

    if (res.headersSent) {
        return next(error);
    }
    res.status(500).json({
        error: "Internal server error."
    });
});
app.listen(PORT, async () => {
    try {
        await syncMainData();
        console.log("========================================");
        console.log("Experiment 3 - Express.js Backend");
        console.log(
            `Experiment 2 data.json: ${EXP2_DATA_FILE}`
        );
        console.log(
            `Experiment 3 data.json: ${EXP3_DATA_FILE}`
        );
        console.log(
            `ALTER JSON: ${ALTER_FILE}`
        );
        console.log(
            `Server running at http://localhost:${PORT}`
        );
        console.log("========================================");
    } catch (error) {
        console.error(
            "Initial data synchronization failed:",
            error.message
        );
    }
});
