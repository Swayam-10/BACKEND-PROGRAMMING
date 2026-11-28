const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 4000;
const folder = __dirname;
const jsonFile = path.join(folder, "data.json");

// Experiment 3 keeps a synchronized copy of the MAIN data.
// ALTER data is stored separately in Experiment 3/alter.json.
const experiment3DataFile = path.resolve(
    __dirname,
    "../../exp_3/data.json"
);

function mirrorToExperiment3(data) {
    fs.writeFileSync(
        experiment3DataFile,
        JSON.stringify(data, null, 2)
    );
}

const server = http.createServer((req, res) => {
    // SAVE DATA
    if (req.method === "POST" && req.url === "/save") {
        let body = "";

        req.on("data", chunk => {
            body += chunk;
        });

        req.on("end", () => {
            try {
                const newEntry = JSON.parse(body);
                let data = [];

                if (fs.existsSync(jsonFile)) {
                    const oldData = fs.readFileSync(jsonFile, "utf8");

                    if (oldData.trim()) {
                        data = JSON.parse(oldData);
                    }
                }

                if (!Array.isArray(data)) {
                    throw new Error("data.json must contain a JSON array.");
                }

                // Generate / preserve Customer ID.
                const requestedCustomerId =
                    typeof newEntry.customerId === "string"
                        ? newEntry.customerId.trim()
                        : "";

                const existingIndex = data.findIndex(
                    entry =>
                        String(entry.customerId || "").toUpperCase() ===
                        requestedCustomerId.toUpperCase()
                );

                if (existingIndex !== -1) {
                    newEntry.customerId =
                        data[existingIndex].customerId;

                    data[existingIndex] = {
                        ...data[existingIndex],
                        ...newEntry,
                        customerId: data[existingIndex].customerId
                    };
                } else {
                    let maxId = 0;

                    data.forEach(entry => {
                        const match =
                            String(entry.customerId || "").match(/^CUS(\d+)$/);

                        if (match) {
                            maxId = Math.max(
                                maxId,
                                Number(match[1])
                            );
                        }
                    });

                    let nextId = maxId + 1;

                    while (
                        data.some(
                            entry =>
                                String(entry.customerId || "").toUpperCase() ===
                                `CUS${String(nextId).padStart(3, "0")}`
                        )
                    ) {
                        nextId++;
                    }

                    newEntry.customerId =
                        `CUS${String(nextId).padStart(3, "0")}`;

                    data.push(newEntry);
                }

                // Experiment 2's own data.json is the source for this operation.
                fs.writeFileSync(
                    jsonFile,
                    JSON.stringify(data, null, 2)
                );

                // Keep Experiment 3/data.json synchronized with Experiment 2.
                mirrorToExperiment3(data);

                res.writeHead(200, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({
                    success: true,
                    customerId: newEntry.customerId,
                    message:
                        "data.json updated and synchronized with Experiment 3/data.json."
                }));
            } catch (error) {
                console.log(error);

                res.writeHead(500, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({
                    success: false,
                    message: error.message || "Error saving data.json"
                }));
            }
        });

        return;
    }

    // SERVE HTML / CSS / JS / JSON
    const requestedFile =
        req.url === "/" ? "index.html" : req.url.substring(1);

    const filePath = path.join(folder, requestedFile);
    const ext = path.extname(filePath);

    const types = {
        ".html": "text/html",
        ".css": "text/css",
        ".js": "text/javascript",
        ".json": "application/json"
    };

    fs.readFile(filePath, (error, content) => {
        if (error) {
            res.writeHead(404);
            res.end("File not found");
            return;
        }

        res.writeHead(200, {
            "Content-Type":
                types[ext] || "text/plain"
        });

        res.end(content);
    });
});

server.listen(PORT, () => {
    console.log("Library Rack running at:");
    console.log("http://localhost:" + PORT);
    console.log(
        "Experiment 3 main data sync:",
        experiment3DataFile
    );
});
