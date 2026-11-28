const $ = id => document.getElementById(id);


// GET DATA

function getData() {

    return {

        customerId:
            $("customerId").value.trim(),

        customerName:
            $("customerName").value.trim(),

        usn:
            $("usn").value.trim(),

        branch:
            $("branch").value.trim(),

        cupboardLength:
            Number($("cupboardLength").value),

        racks:
            Number($("racks").value),

        shelves:
            Number($("shelves").value),

        width:
            Number($("width").value),

        height:
            Number($("height").value),

        depth:
            Number($("depth").value),

        door:
            $("door").value
    };
}


// VALIDATION

function validate(d) {

    if (!d.customerName)
        return "Please enter Customer Name.";

    if (!d.cupboardLength ||
        d.cupboardLength <= 0)
        return "Enter valid cupboard length.";

    if (!Number.isInteger(d.racks) ||
        d.racks < 1 ||
        d.racks > 5)
        return "Racks must be between 1 and 5.";

    if (!Number.isInteger(d.shelves) ||
        d.shelves < 1 ||
        d.shelves > 8)
        return "Shelves must be between 1 and 8.";

    if (d.width < 30 ||
        d.width > 300)
        return "Width must be 30-300 cm.";

    if (d.height < 50 ||
        d.height > 300)
        return "Height must be 50-300 cm.";

    if (d.depth < 20 ||
        d.depth > 100)
        return "Depth must be 20-100 cm.";

    return "";
}


// SUGGESTION

function suggest(d) {

    let message = "";

    if (d.racks > 3)

        message =
            "Suggestion: Use 2 or 3 racks.";

    else if (d.shelves > 6)

        message =
            "Suggestion: Use 4 to 6 shelves.";

    else if (d.width / d.racks < 50)

        message =
            "Suggestion: Increase width or reduce racks.";

    else if (d.height > 250)

        message =
            "Suggestion: Try height around 200-220 cm.";

    else if (d.depth > 70)

        message =
            "Suggestion: Try depth around 40-60 cm.";


    $("notification").innerText =
        message;

    $("notification").style.display =
        message ? "block" : "none";
}


// LIVE PREVIEW

function preview() {

    let d = getData();

    let errorText =
        validate(d);

    $("error").innerText =
        errorText;


    if (errorText) {

        $("preview").innerHTML =
            "";

        return;
    }


    suggest(d);


    $("dimensions").innerText =
        "Width: " + d.width +
        " cm | Height: " + d.height +
        " cm | Depth: " + d.depth +
        " cm";


    $("preview").innerHTML =
        "";


    // CREATE RACKS

    for (let i = 0;
         i < d.racks;
         i++) {


        let rack =
            document.createElement("div");

        rack.className =
            "rack";


        // CREATE SHELVES

        let shelfBox =
            document.createElement("div");

        shelfBox.className =
            "shelves";


        for (let j = 0;
             j < d.shelves;
             j++) {


            let shelf =
                document.createElement("div");

            shelf.className =
                "shelf";


            shelfBox.appendChild(
                shelf
            );
        }


        rack.appendChild(
            shelfBox
        );


        // CREATE DOOR

        if (d.door !== "open") {

            let door =
                document.createElement("div");


            if (d.door === "sliding")

                door.className =
                    "door sliding";


            else if (d.door === "lift")

                door.className =
                    "door lift";


            else if (d.door === "closed")

                door.className =
                    "door closed";


            door.innerText =
                d.door.toUpperCase();


            // CLICK DOOR

            door.onclick = function () {

                this.classList.toggle(
                    "open"
                );

            };


            rack.appendChild(
                door
            );
        }


        $("preview").appendChild(
            rack
        );
    }
}


// SUBMIT

$("submit").onclick =
    async function () {


        let d = getData();

        let errorText =
            validate(d);


        if (errorText) {

            $("error").innerText =
                errorText;

            return;
        }


        let entry = {

            customerId:
                d.customerId,

            customerName:
                d.customerName,

            usn:
                d.usn,

            branch:
                d.branch,

            previousArrangement:
                null,

            currentArrangement: {

                cupboardLength:
                    d.cupboardLength,

                noOfCupboards:
                    1,

                noOfRacks:
                    d.racks,

                noOfShelvesPerRack:
                    d.shelves,

                doorType:
                    d.door,

                width:
                    d.width,

                height:
                    d.height,

                depth:
                    d.depth
            }
        };


        try {

            let response =
                await fetch(
                    "/save",
                    {

                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        body:
                            JSON.stringify(
                                entry
                            )
                    }
                );


            const responseData =
                await response.json();

            if (!response.ok || !responseData.success) {
                throw new Error(
                    responseData.message || "Unable to save data."
                );
            }

            // Keep the generated ID for redesign/resubmission of this customer.
            $("customerId").value =
                responseData.customerId;

            $("customerId").readOnly = true;

            $("result").innerHTML =
                `<strong>✓ Customer configuration saved successfully.</strong>
                 <br><br>
                 <strong>Customer Details</strong>
                 <br>Customer ID: <strong>${responseData.customerId}</strong>
                 <br>Customer Name: ${d.customerName}
                 <br>Rack configuration has been saved to data.json.`;

            $("result").style.color =
                "green";

        }

        catch (error) {

            $("result").innerText =
                "Unable to save data.";

            $("result").style.color =
                "red";
        }
    };


// REDESIGN

$("redesign").onclick =
function () {


    let id =
        $("customerId").value;

    let name =
        $("customerName").value;


    // DEFAULT VALUES

    $("cupboardLength").value =
        "6";

    $("racks").value =
        "2";

    $("shelves").value =
        "4";

    $("width").value =
        "100";

    $("height").value =
        "200";

    $("depth").value =
        "40";

    $("door").value =
        "sliding";


    // KEEP ID AND NAME

    $("customerId").value =
        id;

    $("customerName").value =
        name;


    $("result").innerText =
        id
            ? "Design reset. Customer ID and Name kept."
            : "Design reset. Customer ID will be generated automatically when you submit.";

    $("result").style.color =
        "#b13b32";


    preview();
};


// YES

$("yes").onclick =
function () {

    $("result").innerText =
        "✓ Design approved.";

    $("result").style.color =
        "green";
};


// NO

$("no").onclick =
function () {

    $("result").innerText =
        "Change the values above. Preview updates instantly.";

    $("result").style.color =
        "#b13b32";
};


// LIVE PREVIEW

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


// INITIAL PREVIEW

preview();