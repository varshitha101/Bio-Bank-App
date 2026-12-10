const firebaseConfig = {
    // bio-bank-dev-internal
    apiKey: "AIzaSyCcJCAYpAsSnR-gpFvd_lhWFEzy8trecO4",
    authDomain: "cmc-me.firebaseapp.com",
    databaseURL: "https://cmc-me-default-rtdb.firebaseio.com",
    projectId: "cmc-me",
    storageBucket: "cmc-me.firebasestorage.app",
    messagingSenderId: "396271698475",
    appId: "1:396271698475:web:c0dc04eb762be010de606e",
    measurementId: "G-JRMT69JTJR",

    // biobank-development
    // apiKey: "AIzaSyDIFI_4lVb7FJmKgzWMbq6ZfKcBwpj-K4E",
    // authDomain: "biobank-development.firebaseapp.com",
    // databaseURL: "https://biobank-development-default-rtdb.firebaseio.com",
    // projectId: "biobank-development",
    // storageBucket: "biobank-development.firebasestorage.app",
    // messagingSenderId: "31278898937",
    // appId: "1:31278898937:web:01f96df7a640d9c1410c28",
    // measurementId: "G-B98TGR5Q8Q",

    // bio-bank-deployment
    // apiKey: "AIzaSyCbpb_1jb6mDvF_7kuN8J0lwIoW7-mKd8g",
    // authDomain: "bio-bank-deployment.firebaseapp.com",
    // databaseURL: "https://bio-bank-deployment-default-rtdb.firebaseio.com",
    // projectId: "bio-bank-deployment",
    // storageBucket: "bio-bank-deployment.firebasestorage.app",
    // messagingSenderId: "674946404975",
    // appId: "1:674946404975:web:777e4171f5b473e6b3f39a",
    // measurementId: "G-MQP97GW8F9",

    // testing-python
    // apiKey: "AIzaSyBC_ehBcCYIraaD5LjlbB_17O3lg0zthWs",
    // authDomain: "testingpython-696b1.firebaseapp.com",
    // databaseURL: "https://testingpython-696b1-default-rtdb.firebaseio.com",
    // projectId: "testingpython-696b1",
    // storageBucket: "testingpython-696b1.firebasestorage.app",
    // messagingSenderId: "55140796461",
    // appId: "1:55140796461:web:ddff904be4adade360d0a4",
    // measurementId: "G-TQFN0LVYQ9",
};

// For Pending Follow-up
// const THREE_MONTH_IN_MIN = 3 * 30 * 24 * 60; // Approximation of 3 months in minutes
const THREE_MONTH_IN_MIN = 10; // set to 10 min for testing

// For Pending Entries
// const SEVEN_DAYS_IN_MIN = 7 * 24 * 60; // 7 day approximation
const SEVEN_DAYS_IN_MIN = 3; // set to 3 min for testing

let currentBloodBoxIndex = 0;
let boxKeys = [];
const BOX_GRID_ROWS = "ABCDEFGHIJ";
const BOX_GRID_COLS = 10;

function getnewBoxId(newBoxId, existingBoxes) {
    if (existingBoxes) {
        const existingIds = [];
        Object.keys(existingBoxes).forEach((c_type) => {
            const c_typeData = existingBoxes[c_type];
            Object.keys(c_typeData).forEach((box_type) => {
                const boxData = c_typeData[box_type];
                Object.keys(boxData).forEach((boxId) => {
                    existingIds.push(boxId);
                });
            });
        });
        const lastId = existingIds.length > 0 ? existingIds.sort().pop() : "000";
        const nextId = parseInt(lastId) + 1;
        newBoxId = nextId.toString().padStart(3, "0");
    }
    return newBoxId;
}

function getMappedCancerTypeFromHome(activeCancerType) {
    const cancerTypeMap = {
        BR: "brst",
        OV: "ovry",
        CV: "ceix",
        EM: "endm",
        LU: "lung",
        HN: "hene",
        CO: "colo",
        RC: "rect",
        AN: "anal",
        EP: "esph",
        ST: "gast",
    };

    return cancerTypeMap[activeCancerType] || "";
}

async function populateAllBoxData(activeCancerType) {
    if (!activeCancerType || activeCancerType === "0") {
        hideLoadingModal();
        return;
    }

    try {
        showLoadingModal();
        await Promise.all([populateBBData(activeCancerType), populateSBData(activeCancerType), populateRLTData(activeCancerType), populatePCBData(activeCancerType), fetchBnData()]);
    } catch (error) {
        console.error("Error populating box data:", error);
    } finally {
        hideLoadingModal();
    }
}

function setBoxContainerMessage(containerId, shouldShow, message = "Add Box in to the container") {
    const container = document.getElementById(containerId);

    if (!container) {
        return;
    }

    let messageElement = container.querySelector(".box-empty-state");

    if (!messageElement) {
        messageElement = document.createElement("div");
        messageElement.className = "box-empty-state";
        messageElement.style.display = "none";
        messageElement.style.alignItems = "center";
        messageElement.style.justifyContent = "center";
        messageElement.style.minHeight = "180px";
        messageElement.style.fontWeight = "600";
        messageElement.style.fontSize = "18px";
        messageElement.style.textAlign = "center";
        container.appendChild(messageElement);
    }

    messageElement.textContent = message;

    Array.from(container.children).forEach((child) => {
        if (child === messageElement) {
            return;
        }

        child.style.display = shouldShow ? "none" : "";
    });

    messageElement.style.display = shouldShow ? "flex" : "none";
}

function clearAllBoxViews() {
    boxKeys = [];
    sBBoxKeys = [];
    RLTboxKeys = [];
    PCboxKeys = [];
    currentBloodBoxIndex = 0;
    currentSpecimenBoxIndex = 0;
    currentRLTBoxIndex = 0;
    currentPCBoxIndex = 0;

    resetBoxGrid("B", "box_id", "");
    resetBoxGrid("S", "sbox_id", "");
    resetBoxGrid("R", "rltBox_id", "");
    resetBoxGrid("P", "pcBox_id", "");

    setBoxContainerMessage("blood-box-container", false);
    setBoxContainerMessage("specimen-box-container", false);
    setBoxContainerMessage("RLT-box-container", false);
    setBoxContainerMessage("Primary-box-container", false);
}

function resetBoxGrid(labelPrefix, titleElementId, emptyTitle) {
    const titleElement = document.getElementById(titleElementId);

    if (titleElement) {
        titleElement.textContent = emptyTitle;
    }

    for (let row = 0; row < BOX_GRID_ROWS.length; row++) {
        for (let col = 1; col <= BOX_GRID_COLS; col++) {
            const labelElement = document.getElementById(`label_${labelPrefix}${BOX_GRID_ROWS[row]}${col}`);

            if (!labelElement) {
                continue;
            }

            const newLabelElement = labelElement.cloneNode(true);
            newLabelElement.innerHTML = `${"-"}<br>${"-"}`;
            newLabelElement.style.background = "";
            newLabelElement.style.fontWeight = "normal";
            labelElement.parentNode.replaceChild(newLabelElement, labelElement);
        }
    }
}

async function getCancerTypeBoxKeys(activeCancerType, boxType) {
    if (!activeCancerType || activeCancerType === "0") {
        return [];
    }

    const snapshot = await db.ref(`bn/${activeCancerType}/${boxType}`).once("value");

    if (!snapshot.exists()) {
        return [];
    }

    return Object.keys(snapshot.val());
}

async function populateBBData(activeCancerType) {
    try {
        // Update box titles based on active cancer type
        if (activeCancerType === "BR") document.getElementById("box_title_1").textContent = "CA Breast Blood";
        if (activeCancerType === "OV") document.getElementById("box_title_1").textContent = "CA Ovary Blood";
        if (activeCancerType === "EM") document.getElementById("box_title_1").textContent = "CA Endometrium Blood";
        if (activeCancerType === "CV") document.getElementById("box_title_1").textContent = "CA Cervix Blood";
        if (activeCancerType === "HN") document.getElementById("box_title_1").textContent = "CA Head and Neck Blood";
        if (activeCancerType === "LU") document.getElementById("box_title_1").textContent = "CA Lung Blood";
        if (activeCancerType === "CO") document.getElementById("box_title_1").textContent = "CA Colorectal Blood";
        if (activeCancerType === "RC") document.getElementById("box_title_1").textContent = "CA Rectal Blood";
        if (activeCancerType === "AN") document.getElementById("box_title_1").textContent = "CA Anal Blood";
        if (activeCancerType === "EP") document.getElementById("box_title_1").textContent = "CA Esophagus Blood";
        if (activeCancerType === "ST") document.getElementById("box_title_1").textContent = "CA Gastric Blood";

        boxKeys = await getCancerTypeBoxKeys(activeCancerType, "bb");
        if (!boxKeys.length) {
            currentBloodBoxIndex = 0;
            resetBoxGrid("B", "box_id", "");
            setBoxContainerMessage("blood-box-container", true);
            return;
        }

        setBoxContainerMessage("blood-box-container", false);

        const boxesSnapshot = await db.ref("bb/").once("value");
        const boxes = boxesSnapshot.val() || {};
        const activeBoxIndex = boxKeys.findIndex((boxKey) => boxes[boxKey]?.bxsts === "AC");

        currentBloodBoxIndex = activeBoxIndex !== -1 ? activeBoxIndex : Math.min(currentBloodBoxIndex, boxKeys.length - 1);

        const boxVal = boxKeys[currentBloodBoxIndex];
        const boxNameSnapshot = await db.ref(`bn/${activeCancerType}/bb/${boxVal}`).once("value");
        document.getElementById("box_id").textContent = boxNameSnapshot.exists() ? boxNameSnapshot.val() : boxVal;

        const dataSnapshot = await db.ref(`bb/${boxVal}/`).once("value");

        if (dataSnapshot.exists()) {
            populateBBLabels(getMappedCancerTypeFromHome(activeCancerType), dataSnapshot.val(), boxVal);
            return;
        }

        resetBoxGrid("B", "box_id", "");
        setBoxContainerMessage("blood-box-container", true);
    } catch (error) {
        console.error("Error fetching data from Firebase:", error);
    }
}

function populateBBLabels(activeCancerType, data, boxVal) {
    const rows = "ABCDEFGHIJ";
    const cols = 10;

    const bioBankIds = Object.keys(data).map((key) => data[key].bioBankId);
    const sts = Object.keys(data).map((key) => data[key].status);
    const sample = Object.keys(data).map((key) => data[key].sampleType);

    for (let row = 0; row < rows.length; row++) {
        for (let col = 1; col <= cols; col++) {
            const labelName = `label_B${rows[row]}${col}`;
            const labelElement = document.getElementById(labelName);
            const index = getColumnMajorIndex(row, col, rows.length);

            if (labelElement) {
                if (bioBankIds[index] !== "") {
                    labelElement.innerHTML = `${bioBankIds[index] || ""}<br>${sample[index] || ""}`;
                    labelElement.style.fontWeight = "bold";
                } else if (bioBankIds[index] === "") {
                    labelElement.innerHTML = `${"-"}<br>${"-"}`;
                }

                const newLabelElement = labelElement.cloneNode(true);
                labelElement.parentNode.replaceChild(newLabelElement, labelElement);

                if (sts[index] === "o") {
                    newLabelElement.style.background = "rgb(129, 129, 192)";
                    const matchedData = [];
                    newLabelElement.addEventListener("click", async function () {
                        localStorage.removeItem("BioVal");
                        localStorage.removeItem("bioBankId");
                        localStorage.removeItem("bioid");
                        const bioBankId = bioBankIds[index];
                        const sampleType = sample[index];

                        const dbRef = db.ref(`sef/${activeCancerType}/${bioBankId}`);
                        const snapshot = await dbRef.get();

                        if (!snapshot.exists()) {
                            console.log("No data found for bioBankId:", bioBankId);
                            return;
                        }

                        const dbData = snapshot.val();

                        Object.keys(dbData).forEach((seqNum) => {
                            const seqData = dbData[seqNum];

                            const latestTimestamp = Math.max(...Object.keys(seqData));

                            const timestampData = seqData[latestTimestamp];

                            if (sampleType === "Plasma" && timestampData.ie.bpg) {
                                const bpg = timestampData.ie.bpg;
                                if (bpg) {
                                    const boxName = bpg.split("/")[0];
                                    const bpgIndex1 = bpg.split("/")[1];

                                    if (bpgIndex1 && bpgIndex1.includes(getSeatLabel(index))) {
                                        matchedData.push({
                                            mode: "SearchView",
                                            bioBankId,
                                            seq: seqNum,
                                            timestamp: latestTimestamp,
                                        });
                                    }
                                }
                            }

                            if (sampleType === "Serum" && timestampData.ie.bsg) {
                                const bsg = timestampData.ie.bsg;
                                if (bsg) {
                                    const bsgIndex1 = bsg.split("/")[1]; // get index1

                                    if (bsgIndex1 && bsgIndex1.includes(getSeatLabel(index))) {
                                        matchedData.push({
                                            mode: "SearchView",
                                            bioBankId,
                                            seq: seqNum,
                                            timestamp: latestTimestamp,
                                        });
                                    }
                                }
                            }

                            if (sampleType === "Buffy Coat" && timestampData.ie.bbcg) {
                                const bbcg = timestampData.ie.bbcg;
                                if (bbcg) {
                                    const bbcgIndex1 = bbcg.split("/")[1];

                                    if (bbcgIndex1 && bbcgIndex1.includes(getSeatLabel(index))) {
                                        matchedData.push({
                                            mode: "SearchView",
                                            bioBankId,
                                            seq: seqNum,
                                            timestamp: latestTimestamp,
                                        });
                                    }
                                }
                            }

                            if (sampleType === "Other" && timestampData.ie.osg) {
                                const osg = timestampData.ie.osg;
                                if (osg) {
                                    const osgIndex1 = osg.split("/")[1];

                                    if (osgIndex1 && osgIndex1.includes(getSeatLabel(index))) {
                                        matchedData.push({
                                            mode: "SearchView",
                                            bioBankId,
                                            seq: seqNum,
                                            timestamp: latestTimestamp,
                                        });
                                    }
                                }
                            }
                        });

                        if (matchedData.length > 0) {
                            matchedData.forEach((item) => {
                                pages_display(item.mode, activeCancerType, item.bioBankId, item.seq, item.timestamp);
                            });
                        } else {
                            console.log("No match found for:", matchedData);
                        }
                    });
                }

                if (sts[index] === "s") {
                    newLabelElement.style.background = "rgb(180, 180, 180)";

                    const matchedData = [];

                    newLabelElement.addEventListener("click", async function () {
                        localStorage.removeItem("BioVal");
                        localStorage.removeItem("bioBankId");
                        localStorage.removeItem("bioid");
                        const bioBankId = bioBankIds[index];
                        const sampleType = sample[index];

                        localStorage.setItem("sharedbioid", bioBankId);

                        const dbRef = db.ref(`sef/${activeCancerType}/${bioBankId}`);
                        const snapshot = await dbRef.get();

                        if (!snapshot.exists()) {
                            console.log("No data found for bioBankId:", bioBankId);
                            return;
                        }

                        const dbData = snapshot.val();
                        Object.keys(dbData).forEach((seqNum) => {
                            const seqData = dbData[seqNum];
                            Object.keys(seqData).forEach((timestamp) => {
                                const timestampData = seqData[timestamp];
                                if (sampleType === "Plasma" && timestampData.ie) {
                                    const bpg = timestampData.ie.bpg;
                                    if (bpg) {
                                        const boxName = bpg.split("/")[0];
                                        const bpgIndex1 = bpg.split("/")[1];

                                        if (bpgIndex1 && bpgIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                                if (sampleType === "Serum" && timestampData.ie) {
                                    const bsg = timestampData.ie.bsg;
                                    if (bsg) {
                                        const boxName = bsg?.split("/")[0];
                                        const bsgIndex1 = bsg?.split("/")[1]; // get index1

                                        if (bsgIndex1 && bsgIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                                if (sampleType === "Buffy Coat" && timestampData.ie) {
                                    const bbcg = timestampData.ie.bbcg;

                                    if (bbcg) {
                                        const boxName = bbcg.split("/")[0];
                                        const bbcgIndex1 = bbcg.split("/")[1];

                                        if (bbcgIndex1 && bbcgIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                                if (sampleType === "Other" && timestampData.ie) {
                                    const osg = timestampData.ie.osg;
                                    if (osg) {
                                        const boxName = osg.split("/")[0];
                                        const osgIndex1 = osg.split("/")[1];

                                        if (osgIndex1 && osgIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                            });
                        });

                        if (matchedData.length > 0) {
                            matchedData.forEach((item) => {
                                shared_pages_display(item.mode, item.bioBankId, item.seq, item.boxName, item.timestamp);
                            });
                        } else {
                            console.log("No match found for:", labelName);
                        }
                    });
                }

                if (sts[index] === "ps") {
                    newLabelElement.style.background = "rgb(193, 154, 107)";
                    const matchedData = [];

                    newLabelElement.addEventListener("click", async function () {
                        localStorage.removeItem("BioVal");
                        localStorage.removeItem("bioBankId");
                        localStorage.removeItem("bioid");
                        const bioBankId = bioBankIds[index];
                        const sampleType = sample[index];

                        localStorage.setItem("sharedbioid", bioBankId);

                        const dbRef = db.ref(`sef/${activeCancerType}/${bioBankId}`);
                        const snapshot = await dbRef.get();

                        if (!snapshot.exists()) {
                            console.log("No data found for bioBankId:", bioBankId);
                            return;
                        }

                        const dbData = snapshot.val();

                        Object.keys(dbData).forEach((seqNum) => {
                            const seqData = dbData[seqNum];

                            Object.keys(seqData).forEach((timestamp) => {
                                const timestampData = seqData[timestamp];

                                if (sampleType === "Plasma" && timestampData.ie) {
                                    const bpg = timestampData.ie.bpg;

                                    if (bpg) {
                                        const boxName = bpg.split("/")[0];
                                        const bpgIndex1 = bpg.split("/")[1];

                                        if (bpgIndex1 && bpgIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                                if (sampleType === "Serum" && timestampData.ie) {
                                    const bsg = timestampData.ie.bsg;

                                    if (bsg) {
                                        const boxName = bsg.split("/")[0];
                                        const bsgIndex1 = bsg.split("/")[1]; // get index1

                                        if (bsgIndex1 && bsgIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                                if (sampleType === "Buffy Coat" && timestampData.ie) {
                                    const bbcg = timestampData.ie.bbcg;

                                    if (bbcg) {
                                        const boxName = bbcg.split("/")[0];
                                        const bbcgIndex1 = bbcg.split("/")[1];

                                        if (bbcgIndex1 && bbcgIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                                if (sampleType === "Other" && timestampData.ie) {
                                    const osg = timestampData.ie.osg;

                                    if (osg) {
                                        const boxName = osg.split("/")[0];
                                        const osgIndex1 = osg.split("/")[1];

                                        if (osgIndex1 && osgIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                            });
                        });

                        if (matchedData.length > 0) {
                            matchedData.forEach((item) => {
                                shared_pages_display(item.mode, item.bioBankId, item.seq, item.boxName, item.timestamp);
                            });
                        } else {
                            console.log("No match found for:", labelName);
                        }
                    });
                }

                if (sts[index] === "e") {
                    newLabelElement.style.background = "rgb(143, 218, 187)";

                    newLabelElement.addEventListener("click", function () {
                        localStorage.removeItem("MRN");
                        openModal();
                    });
                }
            }
        }
    }
}

function getColumnMajorIndex(rowIndex, colNumber, rowCount) {
    return (colNumber - 1) * rowCount + rowIndex;
}

function getSeatLabel(index) {
    const rows = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];

    const rowIndex = Math.floor(index / rows.length); // Get the column index (zero-based)
    const colIndex = index % rows.length; // Get the row index (zero-based)

    const rowLetter = rows[rowIndex]; // Get the corresponding row letter
    const colNumber = colIndex + 1; // Convert zero-based index to 1-based column number

    return `${rowLetter}${colNumber}`; // Return seat label (e.g., 'C6')
}

function prev1Box(activeCancerType) {
    if (currentBloodBoxIndex > 0) {
        loadBBox(); // Call loadBox to show the loading spinner
        currentBloodBoxIndex--;
        populateBBDataForCurrentBox(activeCancerType);
    }
}

function next1Box(activeCancerType) {
    if (currentBloodBoxIndex < boxKeys.length - 1) {
        loadBBox(); // Call loadBox to show the loading spinner
        currentBloodBoxIndex++;
        populateBBDataForCurrentBox(activeCancerType);
    }
}

function loadBBox() {
    event.preventDefault();

    const container = document.getElementById("blood-box-container");
    var loadprogress = document.getElementById("Bloadprogress");
    loadprogress.innerHTML = `
        <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
        Loading...
      `;
    loadprogress.style.display = "block";

    container.style.display = "none";

    setTimeout(() => {
        loadprogress.innerHTML = "";
        loadprogress.style.display = "none";
        container.style.display = "block";
    }, 1000);
}

async function populateBBDataForCurrentBox(activeCancerType) {
    if (!boxKeys.length) {
        resetBoxGrid("B", "box_id", "");
        setBoxContainerMessage("blood-box-container", true);
        return;
    }

    try {
        setBoxContainerMessage("blood-box-container", false);
        currentBloodBoxIndex = Math.min(currentBloodBoxIndex, boxKeys.length - 1);
        const boxVal = boxKeys[currentBloodBoxIndex];
        const boxNameSnapshot = await db.ref(`bn/${activeCancerType}/bb/${boxVal}`).once("value");

        document.getElementById("box_id").textContent = boxNameSnapshot.exists() ? boxNameSnapshot.val() : boxVal;

        const dataSnapshot = await db.ref(`bb/${boxVal}/`).once("value");
        if (dataSnapshot.exists()) {
            populateBBLabels(getMappedCancerTypeFromHome(activeCancerType), dataSnapshot.val(), boxVal);
            return;
        }

        resetBoxGrid("B", "box_id", "");
        setBoxContainerMessage("blood-box-container", true);
    } catch (error) {
        console.error("Error fetching data from Firebase:", error);
    }
}

window.onload = function () {
    let bnLocalS = [];

    db.ref("bn/")
        .once("value")
        .then((snapshot) => {
            if (snapshot && snapshot.exists()) {
                const bnLocalS = [];
                const bnData = snapshot.val();
                Object.keys(bnData).forEach((bioId) => {
                    // bioId :OV, CV, EM, BR
                    const bioIdData = bnData[bioId];
                    Object.keys(bioIdData).forEach((key1) => {
                        // key1 : bb, sb, rlt, pcb
                        const value1 = bioIdData[key1];
                        Object.keys(value1).forEach((key2) => {
                            const value2 = value1[key2];
                            bnLocalS.push({ id: key2, name: value2 });
                        });
                    });
                });
                localStorage.setItem("bnData", JSON.stringify(bnLocalS));
            }
        })
        .catch((error) => {
            console.error("Error fetching data:", error);
        });

    const selectedCancerType = document.getElementById("cancer_type")?.value || "";

    if (selectedCancerType) {
        populateAllBoxData(selectedCancerType);
    }
};

let currentSpecimenBoxIndex = 0;
let sBBoxKeys = [];

async function populateSBData(activeCancerType) {
    try {
        // Update Box names
        if (activeCancerType === "BR") document.getElementById("box_title_2").textContent = "CA Breast Tissue";
        if (activeCancerType === "OV") document.getElementById("box_title_2").textContent = "CA Ovary Tissue";
        if (activeCancerType === "EM") document.getElementById("box_title_2").textContent = "CA Endometrium Tissue";
        if (activeCancerType === "CV") document.getElementById("box_title_2").textContent = "CA Cervix Tissue";
        if (activeCancerType === "HN") document.getElementById("box_title_2").textContent = "CA Head and Neck Tissue";
        if (activeCancerType === "LU") document.getElementById("box_title_2").textContent = "CA Lung Tissue";
        if (activeCancerType === "CO") document.getElementById("box_title_2").textContent = "CA Colorectal Tissue";
        if (activeCancerType === "RC") document.getElementById("box_title_2").textContent = "CA Rectal Tissue";
        if (activeCancerType === "AN") document.getElementById("box_title_2").textContent = "CA Anal Tissue";
        if (activeCancerType === "EP") document.getElementById("box_title_2").textContent = "CA Esophagus Tissue";
        if (activeCancerType === "ST") document.getElementById("box_title_2").textContent = "CA Gastric Tissue";

        sBBoxKeys = await getCancerTypeBoxKeys(activeCancerType, "sb");

        if (!sBBoxKeys.length) {
            currentSpecimenBoxIndex = 0;
            resetBoxGrid("S", "sbox_id", "");
            setBoxContainerMessage("specimen-box-container", true);
            return;
        }

        setBoxContainerMessage("specimen-box-container", false);

        const boxesSnapshot = await db.ref("sb/").once("value");
        const boxes = boxesSnapshot.val() || {};
        const activeBoxIndex = sBBoxKeys.findIndex((boxKey) => boxes[boxKey]?.bxsts === "AC");

        currentSpecimenBoxIndex = activeBoxIndex !== -1 ? activeBoxIndex : Math.min(currentSpecimenBoxIndex, sBBoxKeys.length - 1);

        const boxVal = sBBoxKeys[currentSpecimenBoxIndex];
        const boxNameSnapshot = await db.ref(`bn/${activeCancerType}/sb/${boxVal}`).once("value");
        document.getElementById("sbox_id").textContent = boxNameSnapshot.exists() ? boxNameSnapshot.val() : boxVal;

        const dataSnapshot = await db.ref(`sb/${boxVal}/`).once("value");
        if (dataSnapshot.exists()) {
            populateSBLabels(getMappedCancerTypeFromHome(activeCancerType), dataSnapshot.val(), boxVal);
            return;
        }

        resetBoxGrid("S", "sbox_id", "");
        setBoxContainerMessage("specimen-box-container", true);
    } catch (error) {
        console.error("Error fetching data from Firebase:", error);
    }
}

function populateSBLabels(activeCancerType, data, boxVal) {
    const rows = "ABCDEFGHIJ";
    const cols = 10;

    const bioBankIds = Object.keys(data).map((key) => data[key].bioBankId);
    const sts = Object.keys(data).map((key) => data[key].status);
    const sample = Object.keys(data).map((key) => data[key].sampleType);

    for (let row = 0; row < rows.length; row++) {
        for (let col = 1; col <= cols; col++) {
            const labelName = `label_S${rows[row]}${col}`;
            const labelElement = document.getElementById(labelName);
            const index = getColumnMajorIndex(row, col, rows.length);

            if (labelElement) {
                if (bioBankIds[index] !== "") {
                    labelElement.innerHTML = `${bioBankIds[index] || ""}<br>${sample[index] || ""}`;
                    labelElement.style.fontWeight = "bold";
                } else if (bioBankIds[index] === "") {
                    labelElement.innerHTML = `${"-"}<br>${"-"}`;
                }

                const newLabelElement = labelElement.cloneNode(true);
                labelElement.parentNode.replaceChild(newLabelElement, labelElement);

                if (sts[index] === "o") {
                    newLabelElement.style.background = "rgb(129, 129, 192)";
                    const matchedData = [];
                    newLabelElement.addEventListener("click", async function () {
                        localStorage.removeItem("BioVal");
                        localStorage.removeItem("bioBankId");
                        localStorage.removeItem("bioid");
                        const bioBankId = bioBankIds[index];
                        const sampleType = sample[index];

                        const dbRef = db.ref(`sef/${activeCancerType}/${bioBankId}`);
                        const snapshot = await dbRef.get();

                        if (!snapshot.exists()) {
                            console.log("No data found for bioBankId:", bioBankId);
                            return;
                        }

                        const dbData = snapshot.val();

                        Object.keys(dbData).forEach((seqNum) => {
                            const seqData = dbData[seqNum];

                            const latestTimestamp = Math.max(...Object.keys(seqData));

                            const timestampData = seqData[latestTimestamp];
                            if (sampleType.includes("FT") && timestampData.ie.ftg) {
                                const ftg = timestampData.ie.ftg;
                                if (ftg) {
                                    const boxName = ftg.split("/")[0];
                                    const ftgIndex1 = ftg.split("/")[1];

                                    if (ftgIndex1 && ftgIndex1.includes(getSeatLabel(index))) {
                                        matchedData.push({
                                            mode: "SearchView",
                                            bioBankId,
                                            seq: seqNum,
                                            timestamp: latestTimestamp,
                                        });
                                    }
                                }
                            }

                            if (sampleType.includes("FN") && timestampData.ie.fng) {
                                const fng = timestampData.ie.fng;
                                if (fng) {
                                    const boxName = fng.split("/")[0];
                                    const fngIndex1 = fng.split("/")[1];

                                    if (fngIndex1 && fngIndex1.includes(getSeatLabel(index))) {
                                        matchedData.push({
                                            mode: "SearchView",
                                            bioBankId,
                                            seq: seqNum,
                                            timestamp: latestTimestamp,
                                        });
                                    }
                                }
                            }
                        });

                        if (matchedData.length > 0) {
                            matchedData.forEach((item) => {
                                pages_display(item.mode, activeCancerType, item.bioBankId, item.seq, item.timestamp);
                            });
                        } else {
                            console.log("No match found for:", labelName);
                        }
                    });
                }

                if (sts[index] === "s") {
                    newLabelElement.style.background = "rgb(180, 180, 180)";
                    const matchedData = [];

                    newLabelElement.addEventListener("click", async function () {
                        localStorage.removeItem("BioVal");
                        localStorage.removeItem("bioBankId");
                        localStorage.removeItem("bioid");
                        const bioBankId = bioBankIds[index];
                        const sampleType = sample[index];

                        localStorage.setItem("sharedbioid", bioBankId);

                        const dbRef = db.ref(`sef/${activeCancerType}/${bioBankId}`);
                        const snapshot = await dbRef.get();

                        if (!snapshot.exists()) {
                            console.log("No data found for bioBankId:", bioBankId);
                            return;
                        }

                        const dbData = snapshot.val();

                        Object.keys(dbData).forEach((seqNum) => {
                            const seqData = dbData[seqNum];

                            Object.keys(seqData).forEach((timestamp) => {
                                const timestampData = seqData[timestamp];

                                if (sampleType.includes("FT") && timestampData.ie.ftg) {
                                    const ftg = timestampData.ie.ftg;
                                    if (ftg) {
                                        const boxName = ftg.split("/")[0];
                                        const ftgIndex1 = ftg.split("/")[1];

                                        if (ftgIndex1 && ftgIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                                if (sampleType.includes("FN") && timestampData.ie.fng) {
                                    const fng = timestampData.ie.fng;
                                    if (fng) {
                                        const boxName = fng.split("/")[0];
                                        const fngIndex1 = fng.split("/")[1]; // get index1

                                        if (fngIndex1 && fngIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                            });
                        });

                        if (matchedData.length > 0) {
                            matchedData.forEach((item) => {
                                shared_pages_display(item.mode, item.bioBankId, item.seq, item.boxName, item.timestamp);
                            });
                        } else {
                            console.log("No match found for:", labelName);
                        }
                    });
                }
                if (sts[index] === "ps") {
                    newLabelElement.style.background = "rgb(193, 154, 107)";
                    const matchedData = [];

                    newLabelElement.addEventListener("click", async function () {
                        localStorage.removeItem("BioVal");
                        localStorage.removeItem("bioBankId");
                        localStorage.removeItem("bioid");
                        const bioBankId = bioBankIds[index];
                        const sampleType = sample[index];

                        localStorage.setItem("sharedbioid", bioBankId);

                        const dbRef = db.ref(`sef/${activeCancerType}/${bioBankId}`);
                        const snapshot = await dbRef.get();

                        if (!snapshot.exists()) {
                            console.log("No data found for bioBankId:", bioBankId);
                            return;
                        }

                        const dbData = snapshot.val();

                        Object.keys(dbData).forEach((seqNum) => {
                            const seqData = dbData[seqNum];

                            Object.keys(seqData).forEach((timestamp) => {
                                const timestampData = seqData[timestamp];

                                if (sampleType.includes("FT") && timestampData.ie) {
                                    const ftg = timestampData.ie.ftg;
                                    if (ftg) {
                                        const boxName = ftg.split("/")[0];
                                        const ftgIndex1 = ftg.split("/")[1];

                                        if (ftgIndex1 && ftgIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                                if (sampleType.includes("FN") && timestampData.ie) {
                                    const fng = timestampData.ie.fng;
                                    if (fng) {
                                        const boxName = fng.split("/")[0];
                                        const fngIndex1 = fng.split("/")[1]; // get index1

                                        if (fngIndex1 && fngIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                            });
                        });

                        if (matchedData.length > 0) {
                            matchedData.forEach((item) => {
                                shared_pages_display(item.mode, item.bioBankId, item.seq, item.boxName, item.timestamp);
                            });
                        } else {
                            console.log("No match found for:", labelName);
                        }
                    });
                }
                if (sts[index] === "e") {
                    newLabelElement.style.background = "rgb(143, 218, 187)";

                    newLabelElement.addEventListener("click", function () {
                        openModal();
                    });
                }
            }
        }
    }
}

function prev2Box(activeCancerType) {
    if (currentSpecimenBoxIndex > 0) {
        loadSBox(activeCancerType);
        currentSpecimenBoxIndex--;
        populateSBDataForCurrentBox(activeCancerType);
    }
}

function next2Box(activeCancerType) {
    if (currentSpecimenBoxIndex < sBBoxKeys.length - 1) {
        loadSBox(activeCancerType);
        currentSpecimenBoxIndex++;
        populateSBDataForCurrentBox(activeCancerType);
    }
}

function loadSBox(activeCancerType) {
    event.preventDefault();

    const container = document.getElementById("specimen-box-container");
    var loadprogress = document.getElementById("Sloadprogress");
    loadprogress.innerHTML = `
        <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
        Loading...
      `;
    loadprogress.style.display = "block";

    container.style.display = "none";

    setTimeout(() => {
        loadprogress.innerHTML = "";
        loadprogress.style.display = "none";

        container.style.display = "block";
        populateSBDataForCurrentBox(activeCancerType);
    }, 1000);
}

async function populateSBDataForCurrentBox(activeCancerType) {
    if (!sBBoxKeys.length) {
        resetBoxGrid("S", "sbox_id", "");
        setBoxContainerMessage("specimen-box-container", true);
        return;
    }

    try {
        setBoxContainerMessage("specimen-box-container", false);
        currentSpecimenBoxIndex = Math.min(currentSpecimenBoxIndex, sBBoxKeys.length - 1);
        const boxVal = sBBoxKeys[currentSpecimenBoxIndex];
        const boxNameSnapshot = await db.ref(`bn/${activeCancerType}/sb/${boxVal}`).once("value");

        document.getElementById("sbox_id").textContent = boxNameSnapshot.exists() ? boxNameSnapshot.val() : boxVal;

        const dataSnapshot = await db.ref(`sb/${boxVal}/`).once("value");
        if (dataSnapshot.exists()) {
            populateSBLabels(getMappedCancerTypeFromHome(activeCancerType), dataSnapshot.val(), boxVal);
            return;
        }

        resetBoxGrid("S", "sbox_id", "");
        setBoxContainerMessage("specimen-box-container", true);
    } catch (error) {
        console.error("Error fetching data from Firebase:", error);
    }
}

let currentRLTBoxIndex = 0;
let RLTboxKeys = [];

async function populateRLTData(activeCancerType) {
    try {
        RLTboxKeys = await getCancerTypeBoxKeys(activeCancerType, "rlt");

        if (!RLTboxKeys.length) {
            currentRLTBoxIndex = 0;
            resetBoxGrid("R", "rltBox_id", "");
            setBoxContainerMessage("RLT-box-container", true);
            return;
        }

        setBoxContainerMessage("RLT-box-container", false);

        const boxesSnapshot = await db.ref("rlt/").once("value");
        const boxes = boxesSnapshot.val() || {};
        const activeBoxIndex = RLTboxKeys.findIndex((boxKey) => boxes[boxKey]?.bxsts === "AC");

        currentRLTBoxIndex = activeBoxIndex !== -1 ? activeBoxIndex : Math.min(currentRLTBoxIndex, RLTboxKeys.length - 1);

        const boxVal = RLTboxKeys[currentRLTBoxIndex];
        const boxNameSnapshot = await db.ref(`bn/${activeCancerType}/rlt/${boxVal}`).once("value");
        document.getElementById("rltBox_id").textContent = boxNameSnapshot.exists() ? boxNameSnapshot.val() : boxVal;

        const dataSnapshot = await db.ref(`rlt/${boxVal}/`).once("value");
        if (dataSnapshot.exists()) {
            populateRLTLabels(getMappedCancerTypeFromHome(activeCancerType), dataSnapshot.val(), boxVal);
            return;
        }

        resetBoxGrid("R", "rltBox_id", "");
        setBoxContainerMessage("RLT-box-container", true);
    } catch (error) {
        console.error("Error fetching data from Firebase:", error);
    }
}

function populateRLTLabels(activeCancerType, data, boxVal) {
    const rows = "ABCDEFGHIJ";
    const cols = 10;

    const bioBankIds = Object.keys(data).map((key) => data[key].bioBankId);
    const sts = Object.keys(data).map((key) => data[key].status);
    const sample = Object.keys(data).map((key) => data[key].sampleType);

    for (let row = 0; row < rows.length; row++) {
        for (let col = 1; col <= cols; col++) {
            const labelName = `label_R${rows[row]}${col}`;
            const labelElement = document.getElementById(labelName);
            const index = getColumnMajorIndex(row, col, rows.length);

            if (labelElement) {
                if (bioBankIds[index] !== "") {
                    labelElement.innerHTML = `${bioBankIds[index] || ""}<br>${sample[index] || ""}`;
                    labelElement.style.fontWeight = "bold";
                } else if (bioBankIds[index] === "") {
                    labelElement.innerHTML = `${"-"}<br>${"-"}`;
                }

                const newLabelElement = labelElement.cloneNode(true);
                labelElement.parentNode.replaceChild(newLabelElement, labelElement);

                if (sts[index] === "o") {
                    newLabelElement.style.background = "rgb(129, 129, 192)";
                    const matchedData = [];
                    newLabelElement.addEventListener("click", async function () {
                        localStorage.removeItem("BioVal");
                        localStorage.removeItem("bioBankId");
                        localStorage.removeItem("bioid");
                        const bioBankId = bioBankIds[index];
                        const sampleType = sample[index];

                        const dbRef = db.ref(`sef/${activeCancerType}/${bioBankId}`);
                        const snapshot = await dbRef.get();

                        if (!snapshot.exists()) {
                            console.log("No data found for bioBankId:", bioBankId);
                            return;
                        }

                        const dbData = snapshot.val();

                        Object.keys(dbData).forEach((seqNum) => {
                            const seqData = dbData[seqNum];

                            const latestTimestamp = Math.max(...Object.keys(seqData));

                            const timestampData = seqData[latestTimestamp];

                            if ((sampleType === "RLT" || sampleType === "RLT") && timestampData.ie.rlt) {
                                const rlt = timestampData.ie.rlt;
                                if (rlt) {
                                    const boxName = rlt.split("/")[0];
                                    const rltIndex1 = rlt.split("/")[1];

                                    if (rltIndex1 && rltIndex1.includes(getSeatLabel(index))) {
                                        matchedData.push({
                                            mode: "SearchView",
                                            bioBankId,
                                            seq: seqNum,
                                            timestamp: latestTimestamp,
                                        });
                                    }
                                }
                            }
                        });

                        if (matchedData.length > 0) {
                            matchedData.forEach((item) => {
                                pages_display(item.mode, activeCancerType, item.bioBankId, item.seq, item.timestamp);
                            });
                        } else {
                            console.log("No match found for:", labelName);
                        }
                    });
                }

                if (sts[index] === "s") {
                    newLabelElement.style.background = "rgb(180, 180, 180)";
                    const matchedData = [];

                    newLabelElement.addEventListener("click", async function () {
                        localStorage.removeItem("BioVal");
                        localStorage.removeItem("bioBankId");
                        localStorage.removeItem("bioid");
                        const bioBankId = bioBankIds[index];
                        const sampleType = sample[index];

                        localStorage.setItem("sharedbioid", bioBankId);

                        const dbRef = db.ref(`sef/${activeCancerType}/${bioBankId}`);
                        const snapshot = await dbRef.get();

                        if (!snapshot.exists()) {
                            console.log("No data found for bioBankId:", bioBankId);
                            return;
                        }

                        const dbData = snapshot.val();

                        Object.keys(dbData).forEach((seqNum) => {
                            const seqData = dbData[seqNum];

                            Object.keys(seqData).forEach((timestamp) => {
                                const timestampData = seqData[timestamp];

                                if ((sampleType === "RLT" || sampleType === "RLT") && timestampData.ie.rlt) {
                                    const rlt = timestampData.ie.rlt;
                                    if (rlt) {
                                        const boxName = rlt.split("/")[0];
                                        const rltIndex1 = rlt.split("/")[1];

                                        if (rltIndex1 && rltIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                            });
                        });

                        if (matchedData.length > 0) {
                            matchedData.forEach((item) => {
                                shared_pages_display(item.mode, item.bioBankId, item.seq, item.boxName, item.timestamp);
                            });
                        } else {
                            console.log("No match found for:", labelName);
                        }
                    });
                }

                if (sts[index] === "ps") {
                    newLabelElement.style.background = "rgb(193, 154, 107)";
                    const matchedData = [];
                    newLabelElement.addEventListener("click", async function () {
                        localStorage.removeItem("BioVal");
                        localStorage.removeItem("bioBankId");
                        localStorage.removeItem("bioid");
                        const bioBankId = bioBankIds[index];
                        const sampleType = sample[index];

                        localStorage.setItem("sharedbioid", bioBankId);
                        const dbRef = db.ref(`sef/${activeCancerType}/${bioBankId}`);
                        const snapshot = await dbRef.get();

                        if (!snapshot.exists()) {
                            console.log("No data found for bioBankId:", bioBankId);
                            return;
                        }

                        const dbData = snapshot.val();

                        Object.keys(dbData).forEach((seqNum) => {
                            const seqData = dbData[seqNum];

                            Object.keys(seqData).forEach((timestamp) => {
                                const timestampData = seqData[timestamp];

                                if ((sampleType === "RLT" || sampleType === "RLT") && timestampData.ie.rlt) {
                                    const rlt = timestampData.ie.rlt;
                                    if (rlt) {
                                        const boxName = rlt.split("/")[0];
                                        const rltIndex1 = rlt.split("/")[1];

                                        if (rltIndex1 && rltIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                            });
                        });

                        if (matchedData.length > 0) {
                            matchedData.forEach((item) => {
                                shared_pages_display(item.mode, item.bioBankId, item.seq, item.boxName, item.timestamp);
                            });
                        } else {
                            console.log("No match found for:", labelName);
                        }
                    });
                }

                if (sts[index] === "e") {
                    newLabelElement.style.background = "rgb(143, 218, 187)";

                    newLabelElement.addEventListener("click", function () {
                        localStorage.removeItem("MRN");
                        openModal();
                    });
                }
            }
        }
    }
}

function prev3Box(activeCancerType) {
    if (currentRLTBoxIndex > 0) {
        loadRLTBox(activeCancerType);
        currentRLTBoxIndex--;
        populateRLTDataForCurrentBox(activeCancerType);
    }
}

function next3Box(activeCancerType) {
    if (currentRLTBoxIndex < RLTboxKeys.length - 1) {
        loadRLTBox(activeCancerType); // Call loadBox to show the loading spinner
        currentRLTBoxIndex++;
        populateRLTDataForCurrentBox(activeCancerType);
    }
}

function loadRLTBox(activeCancerType) {
    event.preventDefault();

    const container = document.getElementById("RLT-box-container");
    var loadprogress = document.getElementById("Rloadprogress");
    loadprogress.innerHTML = `
        <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
        Loading...
      `;
    loadprogress.style.display = "block";

    container.style.display = "none";

    setTimeout(() => {
        loadprogress.innerHTML = "";
        loadprogress.style.display = "none";

        container.style.display = "block";
        populateRLTDataForCurrentBox(activeCancerType);
    }, 1000);
}

async function populateRLTDataForCurrentBox(activeCancerType) {
    if (!RLTboxKeys.length) {
        resetBoxGrid("R", "rltBox_id", "");
        setBoxContainerMessage("RLT-box-container", true);
        return;
    }

    try {
        setBoxContainerMessage("RLT-box-container", false);
        currentRLTBoxIndex = Math.min(currentRLTBoxIndex, RLTboxKeys.length - 1);
        const boxVal = RLTboxKeys[currentRLTBoxIndex];
        const boxNameSnapshot = await db.ref(`bn/${activeCancerType}/rlt/${boxVal}`).once("value");

        document.getElementById("rltBox_id").textContent = boxNameSnapshot.exists() ? boxNameSnapshot.val() : boxVal;

        const dataSnapshot = await db.ref(`rlt/${boxVal}/`).once("value");
        if (dataSnapshot.exists()) {
            populateRLTLabels(getMappedCancerTypeFromHome(activeCancerType), dataSnapshot.val(), boxVal);
            return;
        }

        resetBoxGrid("R", "rltBox_id", "");
        setBoxContainerMessage("RLT-box-container", true);
    } catch (error) {
        console.error("Error fetching data from Firebase:", error);
    }
}

let currentPCBoxIndex = 0;
let PCboxKeys = [];

async function populatePCBData(activeCancerType) {
    try {
        PCboxKeys = await getCancerTypeBoxKeys(activeCancerType, "pcb");

        if (!PCboxKeys.length) {
            currentPCBoxIndex = 0;
            resetBoxGrid("P", "pcBox_id", "");
            setBoxContainerMessage("Primary-box-container", true);
            return;
        }

        setBoxContainerMessage("Primary-box-container", false);

        const boxesSnapshot = await db.ref("pcb/").once("value");
        const boxes = boxesSnapshot.val() || {};
        const activeBoxIndex = PCboxKeys.findIndex((boxKey) => boxes[boxKey]?.bxsts === "AC");

        currentPCBoxIndex = activeBoxIndex !== -1 ? activeBoxIndex : Math.min(currentPCBoxIndex, PCboxKeys.length - 1);

        const boxVal = PCboxKeys[currentPCBoxIndex];
        const boxNameSnapshot = await db.ref(`bn/${activeCancerType}/pcb/${boxVal}`).once("value");
        document.getElementById("pcBox_id").textContent = boxNameSnapshot.exists() ? boxNameSnapshot.val() : boxVal;

        const dataSnapshot = await db.ref(`pcb/${boxVal}/`).once("value");
        if (dataSnapshot.exists()) {
            populatePCBLabels(getMappedCancerTypeFromHome(activeCancerType), dataSnapshot.val(), boxVal);
            return;
        }

        resetBoxGrid("P", "pcBox_id", "");
        setBoxContainerMessage("Primary-box-container", true);
    } catch (error) {
        console.error("Error fetching data from Firebase:", error);
    }
}

function populatePCBLabels(activeCancerType, data, boxVal) {
    const rows = "ABCDEFGHIJ";
    const cols = 10;

    const bioBankIds = Object.keys(data).map((key) => data[key].bioBankId);
    const sts = Object.keys(data).map((key) => data[key].status);
    const sample = Object.keys(data).map((key) => data[key].sampleType);

    for (let row = 0; row < rows.length; row++) {
        for (let col = 1; col <= cols; col++) {
            const labelName = `label_P${rows[row]}${col}`;
            const labelElement = document.getElementById(labelName);
            const index = getColumnMajorIndex(row, col, rows.length);

            if (labelElement) {
                if (bioBankIds[index] !== "") {
                    labelElement.innerHTML = `${bioBankIds[index] || ""}<br>${sample[index] || ""}`;
                    labelElement.style.fontWeight = "bold";
                } else if (bioBankIds[index] === "") {
                    labelElement.innerHTML = `${"-"}<br>${"-"}`;
                }

                const newLabelElement = labelElement.cloneNode(true);
                labelElement.parentNode.replaceChild(newLabelElement, labelElement);

                if (sts[index] === "o") {
                    newLabelElement.style.background = "rgb(129, 129, 192)";
                    const matchedData = [];
                    newLabelElement.addEventListener("click", async function () {
                        localStorage.removeItem("BioVal");
                        localStorage.removeItem("bioBankId");
                        localStorage.removeItem("bioid");
                        const bioBankId = bioBankIds[index];
                        const sampleType = sample[index];

                        const dbRef = db.ref(`sef/${activeCancerType}/${bioBankId}`);
                        const snapshot = await dbRef.get();

                        if (!snapshot.exists()) {
                            console.log("No data found for bioBankId:", bioBankId);
                            return;
                        }

                        const dbData = snapshot.val();

                        Object.keys(dbData).forEach((seqNum) => {
                            const seqData = dbData[seqNum];

                            const latestTimestamp = Math.max(...Object.keys(seqData));

                            const timestampData = seqData[latestTimestamp];

                            if ((sampleType === "PC" || sampleType === "PC") && timestampData.ie.pc) {
                                const pc = timestampData.ie.pc;
                                if (pc) {
                                    const boxName = pc.split("/")[0];
                                    const pcIndex1 = pc.split("/")[1];

                                    if (pcIndex1 && pcIndex1.includes(getSeatLabel(index))) {
                                        matchedData.push({
                                            mode: "SearchView",
                                            bioBankId,
                                            seq: seqNum,
                                            timestamp: latestTimestamp,
                                        });
                                    }
                                }
                            }
                        });

                        if (matchedData.length > 0) {
                            matchedData.forEach((item) => {
                                pages_display(item.mode, activeCancerType, item.bioBankId, item.seq, item.timestamp);
                            });
                        } else {
                            console.log("No match found for:", labelName);
                        }
                    });
                }

                if (sts[index] === "s") {
                    newLabelElement.style.background = "rgb(180, 180, 180)";
                    const matchedData = [];
                    newLabelElement.addEventListener("click", async function () {
                        localStorage.removeItem("BioVal");
                        localStorage.removeItem("bioBankId");
                        localStorage.removeItem("bioid");
                        const bioBankId = bioBankIds[index];
                        const sampleType = sample[index];

                        localStorage.setItem("sharedbioid", bioBankId);

                        const dbRef = db.ref(`sef/${activeCancerType}/${bioBankId}`);
                        const snapshot = await dbRef.get();

                        if (!snapshot.exists()) {
                            console.log("No data found for bioBankId:", bioBankId);
                            return;
                        }

                        const dbData = snapshot.val();

                        Object.keys(dbData).forEach((seqNum) => {
                            const seqData = dbData[seqNum];

                            Object.keys(seqData).forEach((timestamp) => {
                                const timestampData = seqData[timestamp];

                                if ((sampleType === "PC" || sampleType === "PC") && timestampData.ie.pc) {
                                    const pc = timestampData.ie.pc;
                                    if (pc) {
                                        const boxName = pc.split("/")[0];
                                        const pcIndex1 = pc.split("/")[1];

                                        if (pcIndex1 && pcIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                            });
                        });

                        if (matchedData.length > 0) {
                            matchedData.forEach((item) => {
                                shared_pages_display(item.mode, item.bioBankId, item.seq, item.boxName, item.timestamp);
                            });
                        } else {
                            console.log("No match found for:", labelName);
                        }
                    });
                }

                if (sts[index] === "ps") {
                    newLabelElement.style.background = "rgb(193, 154, 107)";
                    const matchedData = [];
                    newLabelElement.addEventListener("click", async function () {
                        localStorage.removeItem("BioVal");
                        localStorage.removeItem("bioBankId");
                        localStorage.removeItem("bioid");
                        const bioBankId = bioBankIds[index];
                        const sampleType = sample[index];

                        localStorage.setItem("sharedbioid", bioBankId);

                        const dbRef = db.ref(`sef/${activeCancerType}/${bioBankId}`);
                        const snapshot = await dbRef.get();

                        if (!snapshot.exists()) {
                            console.log("No data found for bioBankId:", bioBankId);
                            return;
                        }

                        const dbData = snapshot.val();

                        Object.keys(dbData).forEach((seqNum) => {
                            const seqData = dbData[seqNum];

                            Object.keys(seqData).forEach((timestamp) => {
                                const timestampData = seqData[timestamp];

                                if ((sampleType === "PC" || sampleType === "PC") && timestampData.ie.pc) {
                                    const pc = timestampData.ie.pc;
                                    if (pc) {
                                        const boxName = pc.split("/")[0];
                                        const pcIndex1 = pc.split("/")[1];

                                        if (pcIndex1 && pcIndex1.includes(getSeatLabel(index))) {
                                            matchedData.push({
                                                mode: "sharedView",
                                                boxName,
                                                bioBankId,
                                                seq: seqNum,
                                                timestamp,
                                            });
                                        }
                                    }
                                }
                            });
                        });

                        if (matchedData.length > 0) {
                            matchedData.forEach((item) => {
                                shared_pages_display(item.mode, item.bioBankId, item.seq, item.boxName, item.timestamp);
                            });
                        } else {
                            console.log("No match found for:", labelName);
                        }
                    });
                }

                if (sts[index] === "e") {
                    newLabelElement.style.background = "rgb(143, 218, 187)";

                    newLabelElement.addEventListener("click", function () {
                        localStorage.removeItem("MRN");
                        openModal();
                    });
                }
            }
        }
    }
}

function prev4Box(activeCancerType) {
    if (currentPCBoxIndex > 0) {
        loadPCBox(activeCancerType);
        currentPCBoxIndex--;
        populatePCDataForCurrentBox(activeCancerType);
    }
}

function next4Box(activeCancerType) {
    if (currentPCBoxIndex < PCboxKeys.length - 1) {
        loadPCBox(activeCancerType);
        currentPCBoxIndex++;
        populatePCDataForCurrentBox(activeCancerType);
    }
}

function loadPCBox(activeCancerType) {
    event.preventDefault();

    const container = document.getElementById("Primary-box-container");
    var loadprogress = document.getElementById("Ploadprogress");
    loadprogress.innerHTML = `
        <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
        Loading...
      `;
    loadprogress.style.display = "block";

    container.style.display = "none";

    setTimeout(() => {
        loadprogress.innerHTML = "";
        loadprogress.style.display = "none";

        container.style.display = "block";
        populatePCDataForCurrentBox(activeCancerType);
    }, 1000);
}

async function populatePCDataForCurrentBox(activeCancerType) {
    if (!PCboxKeys.length) {
        resetBoxGrid("P", "pcBox_id", "");
        setBoxContainerMessage("Primary-box-container", true);
        return;
    }

    try {
        setBoxContainerMessage("Primary-box-container", false);
        currentPCBoxIndex = Math.min(currentPCBoxIndex, PCboxKeys.length - 1);
        const boxVal = PCboxKeys[currentPCBoxIndex];
        const boxNameSnapshot = await db.ref(`bn/${activeCancerType}/pcb/${boxVal}`).once("value");

        document.getElementById("pcBox_id").textContent = boxNameSnapshot.exists() ? boxNameSnapshot.val() : boxVal;

        const dataSnapshot = await db.ref(`pcb/${boxVal}/`).once("value");
        if (dataSnapshot.exists()) {
            populatePCBLabels(getMappedCancerTypeFromHome(activeCancerType), dataSnapshot.val(), boxVal);
            return;
        }

        resetBoxGrid("P", "pcBox_id", "");
        setBoxContainerMessage("Primary-box-container", true);
    } catch (error) {
        console.error("Error fetching data from Firebase:", error);
    }
}

function openModal() {
    localStorage.setItem("MRN", "");
    localStorage.setItem("BioVal", "");
    const activeCancerType = document.getElementById("active_ct").value;
    if (activeCancerType !== "0") {
        const results = [];
        const path = `bn/${activeCancerType}/`;
        db.ref(path)
            .once("value")
            .then((snapshot) => {
                if (snapshot && snapshot.exists()) {
                    const data = snapshot.val();
                    Object.keys(data).forEach((box_type) => {
                        // box_type -> sb,bb,rlt,pcb
                        const boxes = data[box_type];
                        if (boxes) {
                            const boxKeys = Object.keys(boxes); // Populate boxKeys here

                            if (boxKeys.length === 0) {
                                results.push(false);
                            } else {
                                results.push(true);
                            }
                        }
                    });
                    // Check if all the promises resolved to true
                    const allTrue = results.every((result) => result === true) && results.length === 4;
                    if (allTrue) {
                        $("#exampleModalCenter").modal("show");
                    } else {
                        alert(`Please add boxes before adding samples`);
                    }
                } else {
                    alert(`Please add boxes before adding samples`);
                }
            });
    } else {
        alert("Please select an cancer type before proceeding.");
    }
}

function AppendRLTBox(boxName, newBoxId, cancer_type) {
    const newBoxData = {};
    for (let i = 0; i < 101; i++) {
        if (i < 100) {
            newBoxData[i] = {
                bioBankId: "",
                sampleType: "",
                status: "e",
            };
        } else {
            newBoxData["bxsts"] = "AC";
        }
    }
    const existingBoxesIds = [];
    db.ref("bn/" + cancer_type + "/rlt")
        .once("value")
        .then((snapshot) => {
            const existingBoxes = snapshot.val();
            if (existingBoxes) {
                Object.keys(existingBoxes).forEach((key) => {
                    existingBoxesIds.push(key);
                });
            }
        });
    db.ref("rlt/")
        .once("value")
        .then((snapshot) => {
            const existingBoxes = snapshot.val();
            if (existingBoxes) {
                for (const existingBox in existingBoxes) {
                    if (existingBox !== newBoxId && existingBoxesIds.includes(existingBox)) {
                        const oldBoxData = existingBoxes[existingBox];
                        const updatedOldBoxData = {};

                        for (let i = 0; i < 100; i++) {
                            updatedOldBoxData[i] = oldBoxData[i] || {
                                bioBankId: "",
                                sampleType: "",
                                status: "IAC", // Mark old boxes as Inactive (IAC)
                            };
                        }

                        updatedOldBoxData["bxsts"] = "IAC";
                        db.ref("rlt/" + existingBox + "/")
                            .set(updatedOldBoxData)
                            .catch((error) => {
                                console.error("Error updating old box status: ", error);
                            });
                    }
                }
            }
            db.ref("rlt/" + newBoxId + "/")
                .set(newBoxData)
                .then(() => {
                    window.location.reload();
                    localStorage.setItem("lastActiveCancerType", cancer_type);
                })
                .catch((error) => {
                    console.error("Error saving new box to Firebase: ", error);
                });
        })
        .catch((error) => {
            console.error("Error fetching existing boxes: ", error);
        });
    db.ref("bn/" + cancer_type + "/rlt/" + newBoxId)
        .set(boxName)
        .then(() => {
            fetchBnData();
        })
        .catch((error) => {
            console.error("Error saving box name to 'bn' node: ", error);
        });
}

function AppendPCBox(boxName, newBoxId, cancer_type) {
    const newBoxData = {};
    for (let i = 0; i < 101; i++) {
        if (i < 100) {
            newBoxData[i] = {
                bioBankId: "",
                sampleType: "",
                status: "e",
            };
        } else {
            newBoxData["bxsts"] = "AC"; // New box status is Active (AC)
        }
    }
    const existingBoxesIds = [];
    db.ref("bn/" + cancer_type + "/pcb")
        .once("value")
        .then((snapshot) => {
            const existingBoxes = snapshot.val();
            if (existingBoxes) {
                Object.keys(existingBoxes).forEach((key) => {
                    existingBoxesIds.push(key);
                });
            }
        });
    db.ref("pcb/")
        .once("value")
        .then((snapshot) => {
            const existingBoxes = snapshot.val();
            if (existingBoxes) {
                for (const existingBox in existingBoxes) {
                    if (existingBox !== newBoxId && existingBoxesIds.includes(existingBox)) {
                        const oldBoxData = existingBoxes[existingBox];
                        const updatedOldBoxData = {};

                        for (let i = 0; i < 100; i++) {
                            updatedOldBoxData[i] = oldBoxData[i] || {
                                bioBankId: "",
                                sampleType: "",
                                status: "IAC", // Mark old boxes as Inactive (IAC)
                            };
                        }

                        updatedOldBoxData["bxsts"] = "IAC"; // Mark the old box itself as Inactive (IAC)
                        db.ref("pcb/" + existingBox + "/")
                            .set(updatedOldBoxData)
                            .catch((error) => {
                                console.error("Error updating old box status: ", error);
                            });
                    }
                }
            }
            db.ref("pcb/" + newBoxId + "/")
                .set(newBoxData)
                .then(() => {
                    window.location.reload();
                    localStorage.setItem("lastActiveCancerType", cancer_type);
                })
                .catch((error) => {
                    console.error("Error saving new box to Firebase: ", error);
                });
        })
        .catch((error) => {
            console.error("Error fetching existing boxes: ", error);
        });
    db.ref("bn/" + cancer_type + "/pcb/" + newBoxId)
        .set(boxName)
        .then(() => {
            fetchBnData();
        })
        .catch((error) => {
            console.error("Error saving box name to 'bn' node: ", error);
        });
}

function AppendBloodBox(boxName, newBoxId, cancer_type) {
    const newBoxData = {};
    for (let i = 0; i < 101; i++) {
        if (i < 100) {
            newBoxData[i] = {
                bioBankId: "",
                sampleType: "",
                status: "e",
            };
        } else {
            newBoxData["bxsts"] = "AC"; // New box status is Active (AC)
        }
    }
    const existingBoxesIds = [];
    db.ref("bn/" + cancer_type + "/bb")
        .once("value")
        .then((snapshot) => {
            const existingBoxes = snapshot.val();
            if (existingBoxes) {
                Object.keys(existingBoxes).forEach((key) => {
                    existingBoxesIds.push(key);
                });
            }
        });
    db.ref("bb/")
        .once("value")
        .then((snapshot) => {
            const existingBoxes = snapshot.val();
            if (existingBoxes) {
                for (const existingBox in existingBoxes) {
                    if (existingBox !== newBoxId && existingBoxesIds.includes(existingBox)) {
                        const oldBoxData = existingBoxes[existingBox];
                        const updatedOldBoxData = {};

                        for (let i = 0; i < 100; i++) {
                            updatedOldBoxData[i] = oldBoxData[i] || {
                                bioBankId: "",
                                sampleType: "",
                                status: "IAC", // Mark old boxes as Inactive (IAC)
                            };
                        }

                        updatedOldBoxData["bxsts"] = "IAC"; // Mark the old box itself as Inactive (IAC)
                        db.ref("bb/" + existingBox + "/")
                            .set(updatedOldBoxData)
                            .catch((error) => {
                                console.error("Error updating old box status: ", error);
                            });
                    }
                }
            }
            db.ref("bb/" + newBoxId + "/")
                .set(newBoxData)
                .then(() => {
                    window.location.reload();
                    localStorage.setItem("lastActiveCancerType", cancer_type);
                })
                .catch((error) => {
                    console.error("Error saving new box to Firebase: ", error);
                });
        })
        .catch((error) => {
            console.error("Error fetching existing boxes: ", error);
        });
    db.ref(`bn/${cancer_type}/bb/${newBoxId}`)
        .set(boxName)
        .then(() => {
            fetchBnData();
        })
        .catch((error) => {
            console.error("Error saving box name to 'bn' node: ", error);
        });
}

function AppendSpecimenBox(boxName, newBoxId, cancer_type) {
    const newBoxData = {};

    for (let i = 0; i < 101; i++) {
        if (i < 100) {
            newBoxData[i] = {
                bioBankId: "",
                sampleType: "",
                status: "e",
            };
        } else {
            newBoxData["bxsts"] = "AC";
        }
    }
    const existingBoxesIds = [];
    db.ref("bn/" + cancer_type + "/sb")
        .once("value")
        .then((snapshot) => {
            const existingBoxes = snapshot.val();
            if (existingBoxes) {
                Object.keys(existingBoxes).forEach((key) => {
                    existingBoxesIds.push(key);
                });
            }
        });
    db.ref("sb/")
        .once("value")
        .then((snapshot) => {
            const existingBoxes = snapshot.val();
            if (existingBoxes) {
                for (const existingBox in existingBoxes) {
                    if (existingBox !== newBoxId && existingBoxesIds.includes(existingBox)) {
                        const oldBoxData = existingBoxes[existingBox];
                        const updatedOldBoxData = {};

                        for (let i = 0; i < 100; i++) {
                            updatedOldBoxData[i] = oldBoxData[i] || {
                                bioBankId: "",
                                sampleType: "",
                                status: "IAC", // Mark old boxes as Inactive (IAC)
                            };
                        }

                        updatedOldBoxData["bxsts"] = "IAC"; // Mark the old box itself as Inactive (IAC)
                        db.ref("sb/" + existingBox + "/")
                            .set(updatedOldBoxData)
                            .catch((error) => {
                                console.error("Error updating old box status: ", error);
                            });
                    }
                }
            }
            db.ref("sb/" + newBoxId + "/")
                .set(newBoxData)
                .then(() => {
                    window.location.reload();
                    localStorage.setItem("lastActiveCancerType", cancer_type);
                })
                .catch((error) => {
                    console.error("Error saving new box to Firebase: ", error);
                });
        })
        .catch((error) => {
            console.error("Error fetching existing boxes: ", error);
        });

    db.ref("bn/" + cancer_type + "/sb/" + newBoxId)
        .set(boxName)
        .then(() => {
            fetchBnData();
        })
        .catch((error) => {
            console.error("Error saving box name to 'bn' node: ", error);
        });
}

let user = sessionStorage.getItem("userName");

function validateAndCollectData() {
    Promise.all([
        Promise.resolve(validateForm1()), // Wraps the synchronous result in a resolved promise
        Promise.resolve(validateForm2()),
        Promise.resolve(validateForm3()),
        Promise.resolve(validatePatients()),
    ])
        .then((results) => {
            const [form1Data, form2Data, form3Data, patientInfo] = results;

            if (form1Data && form2Data && form3Data) {
                const data = {
                    ie: form1Data.ie,
                    md: form2Data.md,
                    brf: form3Data.brf,
                };
                patientInfo["mspt"] = data?.ie?.mspt;
                const updateMode = new URLSearchParams(window.location.search).get("update");

                let mode = localStorage.getItem("mode");

                let bS = localStorage.getItem("bloodVStatus");
                let tS = localStorage.getItem("specimenVStatus");
                let oS = localStorage.getItem("otherVStatus");
                let rltS = localStorage.getItem("rltVStatus");
                let pcV = localStorage.getItem("pcVVStatus");

                const promises = [];
                if (mode !== "SearchEdit" && mode !== "PendingEdit") {
                    if (form1Data.ie.bpg) promises.push(updateBB(form1Data.ie.bpg, "Plasma"));
                    if (form1Data.ie.bsg) promises.push(updateBB(form1Data.ie.bsg, "Serum"));
                    if (form1Data.ie.bbcg) promises.push(updateBB(form1Data.ie.bbcg, "Buffy Coat"));
                    if (form1Data.ie.osg) promises.push(updateBB(form1Data.ie.osg, "Other"));
                    if (form1Data.ie.rlt) promises.push(updateRLT(form1Data.ie.rlt, "form entry"));
                    if (form1Data.ie.pc) promises.push(updatePC(form1Data.ie.pc, "PC"));
                    if (form1Data.ie.ftg !== "" && form1Data.ie.ftg !== null) promises.push(updateSB(form1Data.ie.ftg, "FT-1"));
                    if (form1Data.ie.fng !== "" && form1Data.ie.fng !== null) promises.push(updateSB(form1Data.ie.fng, "FN-1"));
                } else if (mode === "SearchEdit" || mode === "PendingEdit") {
                    if (form1Data.ie.bpg && bS === "false" && form1Data.ie.bs === "true") promises.push(updateBB(form1Data.ie.bpg, "Plasma"));
                    if (form1Data.ie.bsg && bS === "false" && form1Data.ie.bs === "true") promises.push(updateBB(form1Data.ie.bsg, "Serum"));
                    if (form1Data.ie.bbcg && bS === "false" && form1Data.ie.bs === "true") promises.push(updateBB(form1Data.ie.bbcg, "Buffy Coat"));
                    if (form1Data.ie.osg && oS === "false" && form1Data.ie.osmp === "true") promises.push(updateBB(form1Data.ie.osg, "Other"));
                    if (form1Data.ie.rlt && rltS === "false" && form1Data.ie.rltS === "true") promises.push(updateRLT(form1Data.ie.rlt, "Search update RLT"));
                    if (form1Data.ie.pc && (pcV === "No" || pcV === "Inprogress") && form1Data.ie.pcS === "true" && form1Data.ie.pssvl === "Yes") promises.push(updatePC(form1Data.ie.pc, "PC"));
                    if (form1Data.ie.ftg !== "" && form1Data.ie.ftg !== null && tS === "false" && form1Data.ie.ss === "true") promises.push(updateSB(form1Data.ie.ftg, "FT-1"));
                    if (form1Data.ie.fng !== "" && form1Data.ie.fng !== null && tS === "false" && form1Data.ie.ss === "true") promises.push(updateSB(form1Data.ie.fng, "FN-1"));
                }
                Promise.all(promises)
                    .then(() => {
                        const bioBankId = document.getElementById("bioBankId").value;
                        const mrnData = document.getElementById("mrnNo").value;
                        if (bioBankId && mrnData && bioBankId !== "" && mrnData !== "") {
                            if (updateMode === "true") {
                                updateToFirebase(data, patientInfo);
                            } else {
                                saveToFirebase(data, patientInfo);
                            }
                        } else if (!bioBankId || bioBankId === "") {
                            alert("Biobank ID is missing");
                        } else if (!mrnData || mrnData === "") {
                            alert("MRN Number is missing");
                        }
                        return data;
                    })
                    .catch((error) => {
                        console.error("Error updating data: ", error);
                        return data;
                    });
            } else {
                console.warn("Form validation failed. Data not collected.");
            }
        })
        .catch((error) => {
            console.error("Error during form validation:", error);
        });
}

function getTimeValidation(id) {
    const time = document.getElementById(id).value;
    return time === "00:00" ? true : false;
}

function dateValidation(cancer_type) {
    // Helper Function
    function getDateAndTimeIds(cancer_type) {
        const suffixMap = {
            brst: "",
            ceix: "_ceix",
            endm: "_endm",
            ovry: "_ovry",
            hene: "_hene",
            lung: "_lung",
            anal: "_anal",
            gast: "_gast",
            colo: "_colo",
            rect: "_rect",
            esph: "_esph",
        };

        const suffix = suffixMap[cancer_type];

        if (suffix === undefined) return null;

        return [
            `sampleReceivedDate${suffix}`,
            `sampleReceivedTime${suffix}`,
            `sampleProcessedDate${suffix}`,
            `sampleProcessedTime${suffix}`,

            `bloodSampleReceivedDate${suffix}`,
            `bloodSampleReceivedTime${suffix}`,
            `bloodSampleProcessedDate${suffix}`,
            `bloodSampleProcessedTime${suffix}`,

            `SpecimenSampleReceivedDate${suffix}`,
            `SpecimenSampleReceivedTime${suffix}`,
            `SpecimenSampleProcessedDate${suffix}`,
            `SpecimenSampleProcessedTime${suffix}`,

            `OtherSampleReceivedDate${suffix}`,
            `OtherSampleReceivedTime${suffix}`,
            `OtherSampleProcessedDate${suffix}`,
            `OtherSampleProcessedTime${suffix}`,

            `RLTSampleReceivedDate${suffix}`,
            `RLTSampleReceivedTime${suffix}`,
            `RLTSampleProcessedDate${suffix}`,
            `RLTSampleProcessedTime${suffix}`,

            `PCSampleReceivedDate${suffix}`,
            `PCSampleReceivedTime${suffix}`,
            `PCSampleProcessedDate${suffix}`,
            `PCSampleProcessedTime${suffix}`,
        ];
    }

    const getDateValue = (dateId) => {
        const dateValue = document.getElementById(dateId).value;

        if (!dateValue) {
            return null;
        }

        const date = new Date(`${dateValue}T00:00`);

        if (!isNaN(date.getTime())) {
            return dateValue;
        }

        return null;
    };

    const getDateAndTime = (dateId, timeId) => {
        const dateValue = document.getElementById(dateId).value;
        const timeValue = document.getElementById(timeId).value;
        if (dateValue && timeValue) {
            const dateTimeString = `${dateValue}T${timeValue}`;
            const dateTime = new Date(dateTimeString);

            if (!isNaN(dateTime.getTime())) {
                return dateTime.getTime() / 1000;
            }
        }
        return null; // If invalid or empty, return null
    };
    const ids = getDateAndTimeIds(cancer_type);

    if (!ids) {
        alert("Invalid cancer type");
        return false;
    }

    const [
        sampleReceivedDate,
        sampleReceivedTime,
        sampleProcessedDate,
        sampleProcessedTime,

        bloodSampleReceivedDate,
        bloodSampleReceivedTime,
        bloodSampleProcessedDate,
        bloodSampleProcessedTime,

        SpecimenSampleReceivedDate,
        SpecimenSampleReceivedTime,
        SpecimenSampleProcessedDate,
        SpecimenSampleProcessedTime,

        OtherSampleReceivedDate,
        OtherSampleReceivedTime,
        OtherSampleProcessedDate,
        OtherSampleProcessedTime,

        RLTSampleReceivedDate,
        RLTSampleReceivedTime,
        RLTSampleProcessedDate,
        RLTSampleProcessedTime,

        PCSampleReceivedDate,
        PCSampleReceivedTime,
        PCSampleProcessedDate,
        PCSampleProcessedTime,
    ] = ids;

    // Time Validation
    const timeChecks = [
        [sampleReceivedTime, "Sample Received Time"],
        [sampleProcessedTime, "Sample Processed Time"],
        [bloodSampleReceivedTime, "Blood Sample Received Time"],
        [bloodSampleProcessedTime, "Blood Sample Processed Time"],
        [SpecimenSampleReceivedTime, "Specimen Sample Received Time"],
        [SpecimenSampleProcessedTime, "Specimen Sample Processed Time"],
        [OtherSampleReceivedTime, "Other Sample Received Time"],
        [OtherSampleProcessedTime, "Other Sample Processed Time"],
        [RLTSampleReceivedTime, "RLT Sample Received Time"],
        [RLTSampleProcessedTime, "RLT Sample Processed Time"],
        [PCSampleReceivedTime, "PC Sample Received Time"],
        [PCSampleProcessedTime, "PC Sample Processed Time"],
    ];

    const dateFieldChecks = [
        [sampleReceivedDate, "Sample Received"],
        [sampleProcessedDate, "Sample Processed"],
        [bloodSampleReceivedDate, "Blood Sample Received"],
        [bloodSampleProcessedDate, "Blood Sample Processed"],
        [SpecimenSampleReceivedDate, "Specimen Sample Received"],
        [SpecimenSampleProcessedDate, "Specimen Sample Processed"],
        [OtherSampleReceivedDate, "Other Sample Received"],
        [OtherSampleProcessedDate, "Other Sample Processed"],
        [RLTSampleReceivedDate, "RLT Sample Received"],
        [RLTSampleProcessedDate, "RLT Sample Processed"],
        [PCSampleReceivedDate, "PC Sample Received"],
        [PCSampleProcessedDate, "PC Sample Processed"],
    ];

    const dateTimeChecks = [
        [sampleReceivedDate, sampleReceivedTime, "Sample Received"],
        [sampleProcessedDate, sampleProcessedTime, "Sample Processed"],
        [bloodSampleReceivedDate, bloodSampleReceivedTime, "Blood Sample Received"],
        [bloodSampleProcessedDate, bloodSampleProcessedTime, "Blood Sample Processed"],
        [SpecimenSampleReceivedDate, SpecimenSampleReceivedTime, "Specimen Sample Received"],
        [SpecimenSampleProcessedDate, SpecimenSampleProcessedTime, "Specimen Sample Processed"],
        [OtherSampleReceivedDate, OtherSampleReceivedTime, "Other Sample Received"],
        [OtherSampleProcessedDate, OtherSampleProcessedTime, "Other Sample Processed"],
        [RLTSampleReceivedDate, RLTSampleReceivedTime, "RLT Sample Received"],
        [RLTSampleProcessedDate, RLTSampleProcessedTime, "RLT Sample Processed"],
        [PCSampleReceivedDate, PCSampleReceivedTime, "PC Sample Received"],
        [PCSampleProcessedDate, PCSampleProcessedTime, "PC Sample Processed"],
    ];

    const now = new Date();
    const todayString = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split("T")[0];
    const nowTimestamp = now.getTime() / 1000;

    for (let [id, label] of timeChecks) {
        if (getTimeValidation(id)) {
            alert(`${label} cannot be 00:00`);
            return false;
        }
    }

    for (let [id, label] of dateFieldChecks) {
        const dateValue = getDateValue(id);

        if (dateValue && dateValue > todayString) {
            alert(`${label} Date cannot be greater than today's date`);
            return false;
        }
    }

    for (let [dateId, timeId, label] of dateTimeChecks) {
        const dateTimeValue = getDateAndTime(dateId, timeId);

        if (dateTimeValue && dateTimeValue > nowTimestamp) {
            alert(`${label} Date and Time cannot be greater than the current date and time`);
            return false;
        }
    }

    // Timestamp Validation
    const dateChecks = [
        [getDateAndTime(sampleReceivedDate, sampleReceivedTime), getDateAndTime(sampleProcessedDate, sampleProcessedTime), "Sample"],
        [getDateAndTime(bloodSampleReceivedDate, bloodSampleReceivedTime), getDateAndTime(bloodSampleProcessedDate, bloodSampleProcessedTime), "Blood Sample"],
        [getDateAndTime(SpecimenSampleReceivedDate, SpecimenSampleReceivedTime), getDateAndTime(SpecimenSampleProcessedDate, SpecimenSampleProcessedTime), "Specimen Sample"],
        [getDateAndTime(OtherSampleReceivedDate, OtherSampleReceivedTime), getDateAndTime(OtherSampleProcessedDate, OtherSampleProcessedTime), "Other Sample"],
        [getDateAndTime(RLTSampleReceivedDate, RLTSampleReceivedTime), getDateAndTime(RLTSampleProcessedDate, RLTSampleProcessedTime), "RLT Sample"],
        [getDateAndTime(PCSampleReceivedDate, PCSampleReceivedTime), getDateAndTime(PCSampleProcessedDate, PCSampleProcessedTime), "PC Sample"],
    ];

    for (let [received, processed, label] of dateChecks) {
        if (received && processed && received > processed) {
            alert(`${label} Received Date and Time should be before ${label} Processed Date and Time`);
            return false;
        }
    }

    return true;
}

function validateForm1() {
    // Helper Function
    const getDateAndTime = (dateId, timeId) => {
        const dateValue = document.getElementById(dateId).value;
        const timeValue = document.getElementById(timeId).value;

        if (dateValue && timeValue) {
            const dateTimeString = `${dateValue}T${timeValue}`;
            const dateTime = new Date(dateTimeString);

            if (!isNaN(dateTime.getTime())) {
                return dateTime.getTime() / 1000;
            }
        }
        return null; // If invalid or empty, return null
    };
    const gridData = (gridValue, path) => {
        return new Promise((resolve) => {
            const gridElement = document.getElementById(gridValue);
            const gridVal = gridElement ? gridElement.value : null;
            if (gridVal) {
                let parts = gridVal.split("/");
                let boxName = parts[0];
                db.ref(path)
                    .once("value")
                    .then((snapshot) => {
                        let boxIDs = snapshot.val();
                        const boxEntry = Object.entries(boxIDs).find(([id, name]) => name === boxName);
                        if (boxEntry) {
                            const [id] = boxEntry;
                            parts[0] = id;
                            const updatedgridNo = parts.join("/");
                            resolve(updatedgridNo);
                        } else {
                            resolve(gridVal); // If no match found, resolve with original value
                        }
                    });
            } else {
                resolve(null); // If invalid or empty, resolve with null
            }
        });
    };

    try {
        const cancer_type = document.getElementById("cancer_type").value;

        // Set required fields based on cancer type
        let requiredFields = null;
        if (cancer_type === "brst") {
            requiredFields = [
                { field: document.getElementById("mrnNo"), name: "MRN Number" },
                { field: document.getElementById("cancer_type"), name: "Cancer Type" },
                { field: document.getElementById("bioBankId"), name: "Bio Bank ID" },
                { field: document.getElementById("patAge"), name: "Age" },
                { field: document.querySelector('input[name="customRadio"]:checked'), name: "Gender" },
                { field: document.querySelector('input[name="customProcedure"]:checked'), name: "Procedure Types" },
                { field: document.querySelector('input[name="MetastasisSample"]:checked'), name: "Metastasis Sample" },
                { field: document.querySelector('input[name="specimenSample"]:checked'), name: "Specimen Sample" },
                { field: document.querySelector('input[name="bloodSample"]:checked'), name: "Blood Sample" },
                { field: document.querySelector('input[name="otherSample"]:checked'), name: "Other Sample" },
                { field: document.querySelector('input[name="rltSample"]:checked'), name: "RLT Sample" },
                { field: document.querySelector('input[name="pcbSample"]:checked'), name: "PC Sample" },
                { field: document.querySelector('input[name="processedRadio"]:checked'), name: "All samples Received Together?" },
            ];
        } else if (cancer_type === "ceix") {
            requiredFields = [
                { field: document.getElementById("mrnNo"), name: "MRN Number" },
                { field: document.getElementById("bioBankId"), name: "Bio Bank ID" },
                { field: document.getElementById("cancer_type"), name: "Cancer Type" },
                { field: document.getElementById("patAge_ceix"), name: "Age" },
                { field: document.querySelector('input[name="customRadio_ceix"]:checked'), name: "Gender" },
                { field: document.querySelector('input[name="customProcedure_ceix"]:checked'), name: "Procedure Types" },
                { field: document.querySelector('input[name="MetastasisSample_ceix"]:checked'), name: "Metastasis Sample" },
                { field: document.querySelector('input[name="bloodsample_ceix"]:checked'), name: "Blood Sample" },
                { field: document.querySelector('input[name="specimenSample_ceix"]:checked'), name: "Specimen Sample" },
                { field: document.querySelector('input[name="otherSample_ceix"]:checked'), name: "Other Sample" },
                { field: document.querySelector('input[name="rltSample_ceix"]:checked'), name: "RLT Sample" },
                { field: document.querySelector('input[name="pcbSample_ceix"]:checked'), name: "PC Sample" },
                { field: document.querySelector('input[name="processedRadio_ceix"]:checked'), name: "All samples Received Together?" },
            ];
        } else if (cancer_type === "endm") {
            requiredFields = [
                { field: document.getElementById("mrnNo"), name: "MRN Number" },
                { field: document.getElementById("bioBankId"), name: "Bio Bank ID" },
                { field: document.getElementById("cancer_type"), name: "Cancer Type" },
                { field: document.getElementById("patAge_endm"), name: "Age" },
                { field: document.querySelector('input[name="customRadio_endm"]:checked'), name: "Gender" },
                { field: document.querySelector('input[name="customProcedure_endm"]:checked'), name: "Procedure Types" },
                { field: document.querySelector('input[name="MetastasisSample_endm"]:checked'), name: "Metastasis Sample" },
                { field: document.querySelector('input[name="bloodSample_endm"]:checked'), name: "Blood Sample" },
                { field: document.querySelector('input[name="specimenSample_endm"]:checked'), name: "Specimen Sample" },
                { field: document.querySelector('input[name="otherSample_endm"]:checked'), name: "Other Sample" },
                { field: document.querySelector('input[name="rltSample_endm"]:checked'), name: "RLT Sample" },
                { field: document.querySelector('input[name="pcbSample_endm"]:checked'), name: "PC Sample" },
                { field: document.querySelector('input[name="processedRadio_endm"]:checked'), name: "All samples Received Together?" },
            ];
        } else if (cancer_type === "ovry") {
            requiredFields = [
                { field: document.getElementById("mrnNo"), name: "MRN Number" },
                { field: document.getElementById("bioBankId"), name: "Bio Bank ID" },
                { field: document.getElementById("cancer_type"), name: "Cancer Type" },
                { field: document.getElementById("patAge_ovry"), name: "Age" },
                { field: document.querySelector('input[name="customRadio_ovry"]:checked'), name: "Gender" },
                { field: document.querySelector('input[name="customProcedure_ovry"]:checked'), name: "Procedure Types" },
                { field: document.querySelector('input[name="MetastasisSample_ovry"]:checked'), name: "Metastasis Sample" },
                { field: document.querySelector('input[name="bloodSample_ovry"]:checked'), name: "Blood Sample" },
                { field: document.querySelector('input[name="specimenSample_ovry"]:checked'), name: "Specimen Sample" },
                { field: document.querySelector('input[name="otherSample_ovry"]:checked'), name: "Other Sample" },
                { field: document.querySelector('input[name="rltSample_ovry"]:checked'), name: "RLT Sample" },
                { field: document.querySelector('input[name="pcbSample_ovry"]:checked'), name: "PC Sample" },
                { field: document.querySelector('input[name="processedRadio_ovry"]:checked'), name: "All samples Received Together?" },
            ];
        } else if (cancer_type === "hene") {
            requiredFields = [
                { field: document.getElementById("mrnNo"), name: "MRN Number" },
                { field: document.getElementById("bioBankId"), name: "Bio Bank ID" },
                { field: document.getElementById("cancer_type"), name: "Cancer Type" },
                { field: document.getElementById("patAge_hene"), name: "Age" },
                { field: document.querySelector('input[name="customRadio_hene"]:checked'), name: "Gender" },
                { field: document.querySelector('input[name="customProcedure_hene"]:checked'), name: "Procedure Types" },
                { field: document.querySelector('input[name="MetastasisSample_hene"]:checked'), name: "Metastasis Sample" },
                { field: document.querySelector('input[name="bloodSample_hene"]:checked'), name: "Blood Sample" },
                { field: document.querySelector('input[name="specimenSample_hene"]:checked'), name: "Specimen Sample" },
                { field: document.querySelector('input[name="otherSample_hene"]:checked'), name: "Other Sample" },
                { field: document.querySelector('input[name="rltSample_hene"]:checked'), name: "RLT Sample" },
                { field: document.querySelector('input[name="pcbSample_hene"]:checked'), name: "PC Sample" },
                { field: document.querySelector('input[name="processedRadio_hene"]:checked'), name: "All samples Received Together?" },
            ];
        } else if (cancer_type === "lung") {
            requiredFields = [
                { field: document.getElementById("mrnNo"), name: "MRN Number" },
                { field: document.getElementById("bioBankId"), name: "Bio Bank ID" },
                { field: document.getElementById("cancer_type"), name: "Cancer Type" },
                { field: document.getElementById("patAge_lung"), name: "Age" },
                { field: document.querySelector('input[name="customRadio_lung"]:checked'), name: "Gender" },
                { field: document.querySelector('input[name="customProcedure_lung"]:checked'), name: "Procedure Types" },
                { field: document.querySelector('input[name="MetastasisSample_lung"]:checked'), name: "Metastasis Sample" },
                { field: document.querySelector('input[name="bloodSample_lung"]:checked'), name: "Blood Sample" },
                { field: document.querySelector('input[name="specimenSample_lung"]:checked'), name: "Specimen Sample" },
                { field: document.querySelector('input[name="otherSample_lung"]:checked'), name: "Other Sample" },
                { field: document.querySelector('input[name="rltSample_lung"]:checked'), name: "RLT Sample" },
                { field: document.querySelector('input[name="pcbSample_lung"]:checked'), name: "PC Sample" },
                { field: document.querySelector('input[name="processedRadio_lung"]:checked'), name: "All samples Received Together?" },
            ];
        } else if (cancer_type === "colo") {
            requiredFields = [
                { field: document.getElementById("mrnNo"), name: "MRN Number" },
                { field: document.getElementById("bioBankId"), name: "Bio Bank ID" },
                { field: document.getElementById("cancer_type"), name: "Cancer Type" },
                { field: document.getElementById("patAge_colo"), name: "Age" },
                { field: document.querySelector('input[name="customRadio_colo"]:checked'), name: "Gender" },
                { field: document.querySelector('input[name="customProcedure_colo"]:checked'), name: "Procedure Types" },
                { field: document.querySelector('input[name="MetastasisSample_colo"]:checked'), name: "Metastasis Sample" },
                { field: document.querySelector('input[name="bloodSample_colo"]:checked'), name: "Blood Sample" },
                { field: document.querySelector('input[name="specimenSample_colo"]:checked'), name: "Specimen Sample" },
                { field: document.querySelector('input[name="otherSample_colo"]:checked'), name: "Other Sample" },
                { field: document.querySelector('input[name="rltSample_colo"]:checked'), name: "RLT Sample" },
                { field: document.querySelector('input[name="pcbSample_colo"]:checked'), name: "PC Sample" },
                { field: document.querySelector('input[name="processedRadio_colo"]:checked'), name: "All samples Received Together?" },
            ];
        } else if (cancer_type === "rect") {
            requiredFields = [
                { field: document.getElementById("mrnNo"), name: "MRN Number" },
                { field: document.getElementById("bioBankId"), name: "Bio Bank ID" },
                { field: document.getElementById("cancer_type"), name: "Cancer Type" },
                { field: document.getElementById("patAge_rect"), name: "Age" },
                { field: document.querySelector('input[name="customRadio_rect"]:checked'), name: "Gender" },
                { field: document.querySelector('input[name="customProcedure_rect"]:checked'), name: "Procedure Types" },
                { field: document.querySelector('input[name="MetastasisSample_rect"]:checked'), name: "Metastasis Sample" },
                { field: document.querySelector('input[name="bloodSample_rect"]:checked'), name: "Blood Sample" },
                { field: document.querySelector('input[name="specimenSample_rect"]:checked'), name: "Specimen Sample" },
                { field: document.querySelector('input[name="otherSample_rect"]:checked'), name: "Other Sample" },
                { field: document.querySelector('input[name="rltSample_rect"]:checked'), name: "RLT Sample" },
                { field: document.querySelector('input[name="pcbSample_rect"]:checked'), name: "PC Sample" },
                { field: document.querySelector('input[name="processedRadio_rect"]:checked'), name: "All samples Received Together?" },
            ];
        } else if (cancer_type === "anal") {
            requiredFields = [
                { field: document.getElementById("mrnNo"), name: "MRN Number" },
                { field: document.getElementById("bioBankId"), name: "Bio Bank ID" },
                { field: document.getElementById("cancer_type"), name: "Cancer Type" },
                { field: document.getElementById("patAge_anal"), name: "Age" },
                { field: document.querySelector('input[name="customRadio_anal"]:checked'), name: "Gender" },
                { field: document.querySelector('input[name="customProcedure_anal"]:checked'), name: "Procedure Types" },
                { field: document.querySelector('input[name="MetastasisSample_anal"]:checked'), name: "Metastasis Sample" },
                { field: document.querySelector('input[name="bloodSample_anal"]:checked'), name: "Blood Sample" },
                { field: document.querySelector('input[name="specimenSample_anal"]:checked'), name: "Specimen Sample" },
                { field: document.querySelector('input[name="otherSample_anal"]:checked'), name: "Other Sample" },
                { field: document.querySelector('input[name="rltSample_anal"]:checked'), name: "RLT Sample" },
                { field: document.querySelector('input[name="pcbSample_anal"]:checked'), name: "PC Sample" },
                { field: document.querySelector('input[name="processedRadio_anal"]:checked'), name: "All samples Received Together?" },
            ];
        } else if (cancer_type === "esph") {
            requiredFields = [
                { field: document.getElementById("mrnNo"), name: "MRN Number" },
                { field: document.getElementById("bioBankId"), name: "Bio Bank ID" },
                { field: document.getElementById("cancer_type"), name: "Cancer Type" },
                { field: document.getElementById("patAge_esph"), name: "Age" },
                { field: document.querySelector('input[name="customRadio_esph"]:checked'), name: "Gender" },
                { field: document.querySelector('input[name="customProcedure_esph"]:checked'), name: "Procedure Types" },
                { field: document.querySelector('input[name="MetastasisSample_esph"]:checked'), name: "Metastasis Sample" },
                { field: document.querySelector('input[name="bloodSample_esph"]:checked'), name: "Blood Sample" },
                { field: document.querySelector('input[name="specimenSample_esph"]:checked'), name: "Specimen Sample" },
                { field: document.querySelector('input[name="otherSample_esph"]:checked'), name: "Other Sample" },
                { field: document.querySelector('input[name="rltSample_esph"]:checked'), name: "RLT Sample" },
                { field: document.querySelector('input[name="pcbSample_esph"]:checked'), name: "PC Sample" },
                { field: document.querySelector('input[name="processedRadio_esph"]:checked'), name: "All samples Received Together?" },
            ];
        } else if (cancer_type === "gast") {
            requiredFields = [
                { field: document.getElementById("mrnNo"), name: "MRN Number" },
                { field: document.getElementById("bioBankId"), name: "Bio Bank ID" },
                { field: document.getElementById("cancer_type"), name: "Cancer Type" },
                { field: document.getElementById("patAge_gast"), name: "Age" },
                { field: document.querySelector('input[name="customRadio_gast"]:checked'), name: "Gender" },
                { field: document.querySelector('input[name="customProcedure_gast"]:checked'), name: "Procedure Types" },
                { field: document.querySelector('input[name="MetastasisSample_gast"]:checked'), name: "Metastasis Sample" },
                { field: document.querySelector('input[name="bloodSample_gast"]:checked'), name: "Blood Sample" },
                { field: document.querySelector('input[name="specimenSample_gast"]:checked'), name: "Specimen Sample" },
                { field: document.querySelector('input[name="otherSample_gast"]:checked'), name: "Other Sample" },
                { field: document.querySelector('input[name="rltSample_gast"]:checked'), name: "RLT Sample" },
                { field: document.querySelector('input[name="pcbSample_gast"]:checked'), name: "PC Sample" },
                { field: document.querySelector('input[name="processedRadio_gast"]:checked'), name: "All samples Received Together?" },
            ];
        }

        let allFilled = true;
        let biochar = true;
        const emptyFields = [];
        // Check if the field are filled
        requiredFields?.forEach((item) => {
            if (!item.field || (item.field.type === "radio" && !item.field.checked) || (item.field.type === "number" && item.field.value === "")) {
                allFilled = false;
                emptyFields.push(item.name);
            }
        });

        // Date Validation
        if (!dateValidation(cancer_type)) return;

        // Validate BioBank
        const bioBankIdField = document.getElementById("bioBankId");
        const invalidCharacter = "/";
        if (bioBankIdField.value.includes(invalidCharacter)) {
            biochar = false;
            emptyFields.push('Bio Bank ID should not contain special character "/"');
        }

        const mode = localStorage.getItem("mode");
        if (mode === "SearchView" || mode === "pendingView") {
            if (!allFilled) {
                console.log("Please fill in the following required fields:", emptyFields.join(", "));
            }
        } else if (!allFilled) {
            alert("Please enter all the required fields");
            return;
        } else if (!biochar) {
            alert(`The Biobank Id should not contain "/"`);
            return;
        }

        if (cancer_type === "brst") {
            let proType = "";
            const procType = document.querySelector('input[name="customProcedure"]:checked').value;
            const metaType = document.querySelector('input[name="MetastasisSample"]:checked').value;

            if (procType === "b" && metaType === "false") {
                proType = "Bx";
            } else if (procType === "b" && metaType === "true") {
                proType = "MBx";
            } else if (procType === "r" && metaType === "false") {
                proType = "Sx";
            } else if (procType === "r" && metaType === "true") {
                proType = "MSx";
            }

            return Promise.all([
                gridData("PlasmagridNo", "bn/BR/bb"),
                gridData("SerumgridNo", "bn/BR/bb"),
                gridData("bufferCoatgridNo", "bn/BR/bb"),
                gridData("OSgridNo", "bn/BR/bb"),
                gridData("ftgrid", "bn/BR/sb"),
                gridData("fngrid", "bn/BR/sb"),
                gridData("rltSgridNo", "bn/BR/rlt"),
                gridData("pcSgridNo", "bn/BR/pcb"),
                getDateAndTime("sampleReceivedDate", "sampleReceivedTime"),
                getDateAndTime("sampleProcessedDate", "sampleProcessedTime"),
                getDateAndTime("bloodSampleReceivedDate", "bloodSampleReceivedTime"),
                getDateAndTime("bloodSampleProcessedDate", "bloodSampleProcessedTime"),
                getDateAndTime("SpecimenSampleReceivedDate", "SpecimenSampleReceivedTime"),
                getDateAndTime("SpecimenSampleProcessedDate", "SpecimenSampleProcessedTime"),
                getDateAndTime("OtherSampleReceivedDate", "OtherSampleReceivedTime"),
                getDateAndTime("OtherSampleProcessedDate", "OtherSampleProcessedTime"),
                getDateAndTime("RLTSampleReceivedDate", "RLTSampleReceivedTime"),
                getDateAndTime("RLTSampleProcessedDate", "RLTSampleProcessedTime"),
                getDateAndTime("PCSampleReceivedDate", "PCSampleReceivedTime"),
                getDateAndTime("PCSampleProcessedDate", "PCSampleProcessedTime"),
            ]).then(([plasmagrid, Serumgrid, buffyCoatgrid, otherSgrid, ftSgrid, fnSgrid, rltSgrid, pcSgrid, aRtimestamp, aPtimestamp, bRtimestamp, bPtimestamp, sRtimestamp, sPtimestamp, oRtimestamp, oPtimestamp, rRtimestamp, rPtimestamp, pRtimestamp, pPtimestamp]) => {
                const form1Data = {
                    ie: {
                        cnst: document.querySelector('input[name="customConsent"]:checked')?.value || "",
                        ct: document.getElementById("cancer_type").value,
                        ag: document.getElementById("patAge").value,
                        sx: document.querySelector('input[name="customRadio"]:checked').value,
                        tpr: document.querySelector('input[name="customProcedure"]:checked').value,
                        dpr: document.getElementById("procedureDetail").value,
                        srn: document.getElementById("surgeonName_brst").value,
                        srnOth: document.getElementById("otherDr_brst").value || "",
                        mts: document.querySelector('input[name="MetastasisSample"]:checked').value,
                        es: document.getElementById("eventSelection").value,
                        mspt: proType,
                        dm: document.querySelector('input[name="denovo"]:checked')?.value || "",
                        ag_ms: document.getElementById("mpt_age").value || "",
                        site: document.getElementById("mpt_site").value || "",
                        rcpt: document.getElementById("mpt_rs").value || "",
                        ss: document.querySelector('input[name="specimenSample"]:checked').value,
                        nft: document.getElementById("ft_tubes").value,
                        nfn: document.getElementById("fn_tubes").value,
                        bs: document.querySelector('input[name="bloodSample"]:checked').value,
                        bpg: plasmagrid,
                        bsg: Serumgrid,
                        bbcg: buffyCoatgrid,
                        ftg: ftSgrid,
                        fng: fnSgrid,
                        osmp: document.querySelector('input[name="otherSample"]:checked').value,
                        osg: otherSgrid,
                        osdsc: document.getElementById("otSampleDesc").value,
                        rltS: document.querySelector('input[name="rltSample"]:checked').value,
                        rlt: rltSgrid,
                        pcS: document.querySelector('input[name="pcbSample"]:checked').value,
                        pssvl: document.querySelector('input[name="pcbV"]:checked')?.value || "",
                        pc: pcSgrid,
                        iss: document.querySelector('input[name="IschemicRadio"]:checked')?.value || "",
                        nact: document.querySelector('input[name="NACT"]:checked')?.value || "",
                        nactEff: document.getElementById("nactEff")?.value || "",
                        nactdc: document.getElementById("NACT_cycle").value || "",
                        nactdlc: document.getElementById("NACT_cycle_D").value || "",
                        prb: document.getElementById("processedBy").value,
                        scpt: document.querySelector('input[name="processedRadio"]:checked')?.value || "",
                        srt: aRtimestamp, // These will now either be valid timestamps or null
                        spt: aPtimestamp,
                        brt: bRtimestamp,
                        bpt: bPtimestamp,
                        sprt: sRtimestamp,
                        sppt: sPtimestamp,
                        osrt: oRtimestamp,
                        ospt: oPtimestamp,
                        rsrt: rRtimestamp,
                        rspt: rPtimestamp,
                        psrt: pRtimestamp,
                        pspt: pPtimestamp,
                        bspb: document.getElementById("BprocessedBy").value,
                        sspb: document.getElementById("SprocessedBy").value,
                        ospb: document.getElementById("OprocessedBy").value,
                        rltpb: document.getElementById("RLTprocessedBy").value,
                        psspb: document.getElementById("PCprocessedBy").value,
                        sef_ub: user,
                    },
                };
                return form1Data;
            });
        } else if (cancer_type === "ovry") {
            let proType = "";
            const procType = document.querySelector('input[name="customProcedure_ovry"]:checked').value;
            const metaType = document.querySelector('input[name="MetastasisSample_ovry"]:checked').value;

            if (procType === "b" && metaType === "false") {
                proType = "Bx";
            } else if (procType === "b" && metaType === "true") {
                proType = "MBx";
            } else if (procType === "r" && metaType === "false") {
                proType = "Sx";
            } else if (procType === "r" && metaType === "true") {
                proType = "MSx";
            }

            return Promise.all([
                gridData("PlasmagridNo_ovry", "bn/OV/bb"),
                gridData("SerumgridNo_ovry", "bn/OV/bb"),
                gridData("bufferCoatgridNo_ovry", "bn/OV/bb"),
                gridData("OSgridNo_ovry", "bn/OV/bb"),
                gridData("ftgrid_ovry", "bn/OV/sb"),
                gridData("fngrid_ovry", "bn/OV/sb"),
                gridData("rltSgridNo_ovry", "bn/OV/rlt"),
                gridData("pcbSgridNo_ovry", "bn/OV/pcb"),
                getDateAndTime("sampleReceivedDate_ovry", "sampleReceivedTime_ovry"),
                getDateAndTime("sampleProcessedDate_ovry", "sampleProcessedTime_ovry"),
                getDateAndTime("bloodSampleReceivedDate_ovry", "bloodSampleReceivedTime_ovry"),
                getDateAndTime("bloodSampleProcessedDate_ovry", "bloodSampleProcessedTime_ovry"),
                getDateAndTime("SpecimenSampleReceivedDate_ovry", "SpecimenSampleReceivedTime_ovry"),
                getDateAndTime("SpecimenSampleProcessedDate_ovry", "SpecimenSampleProcessedTime_ovry"),
                getDateAndTime("OtherSampleReceivedDate_ovry", "OtherSampleReceivedTime_ovry"),
                getDateAndTime("OtherSampleProcessedDate_ovry", "OtherSampleProcessedTime_ovry"),
                getDateAndTime("RLTSampleReceivedDate_ovry", "RLTSampleReceivedTime_ovry"),
                getDateAndTime("RLTSampleProcessedDate_ovry", "RLTSampleProcessedTime_ovry"),
                getDateAndTime("PCSampleReceivedDate_ovry", "PCSampleReceivedTime_ovry"),
                getDateAndTime("PCSampleProcessedDate_ovry", "PCSampleProcessedTime_ovry"),
            ]).then(([plasmagrid, Serumgrid, buffyCoatgrid, otherSgrid, ftSgrid, fnSgrid, rltSgrid, pcSgrid, aRtimestamp, aPtimestamp, bRtimestamp, bPtimestamp, sRtimestamp, sPtimestamp, oRtimestamp, oPtimestamp, rRtimestamp, rPtimestamp, pRtimestamp, pPtimestamp]) => {
                const form1Data = {
                    ie: {
                        cnst: document.querySelector('input[name="customConsent"]:checked')?.value || "",
                        ct: document.getElementById("cancer_type").value,
                        ag: document.getElementById("patAge_ovry").value,
                        sx: document.querySelector('input[name="customRadio_ovry"]:checked').value,
                        tpr: document.querySelector('input[name="customProcedure_ovry"]:checked').value,
                        dpr: document.getElementById("procedureDetail_ovry").value,
                        srn: document.getElementById("surgeonName_ovry").value,
                        srnOth: document.getElementById("otherDr_ovry").value || "",
                        mts: document.querySelector('input[name="MetastasisSample_ovry"]:checked').value,
                        es: document.getElementById("eventSelection_ovry").value,
                        mspt: proType,
                        dm: document.querySelector('input[name="denovo_ovry"]:checked')?.value || "",
                        ag_ms: document.getElementById("mpt_age_ovry").value || "",
                        site: document.getElementById("mpt_site_ovry").value || "",
                        ss: document.querySelector('input[name="specimenSample_ovry"]:checked').value,
                        nft: document.getElementById("ft_tubes_ovry").value,
                        ftg: ftSgrid,
                        nfn: document.getElementById("fn_tubes_ovry").value,
                        fng: fnSgrid,
                        bs: document.querySelector('input[name="bloodSample_ovry"]:checked').value,
                        bsg: Serumgrid,
                        bpg: plasmagrid,
                        bbcg: buffyCoatgrid,
                        osmp: document.querySelector('input[name="otherSample_ovry"]:checked').value,
                        osg: otherSgrid,
                        osdsc: document.getElementById("otSampleDesc_ovry").value,
                        rltS: document.querySelector('input[name="rltSample_ovry"]:checked').value,
                        rlt: rltSgrid,
                        pcS: document.querySelector('input[name="pcbSample_ovry"]:checked').value,
                        pssvl: document.querySelector('input[name="pcbV_ovry"]:checked')?.value || "",
                        pc: pcSgrid,
                        iss: document.querySelector('input[name="IschemicRadio_ovry"]:checked')?.value || "",
                        nact: document.querySelector('input[name="NACT_ovry"]:checked')?.value || "",
                        crs: document.getElementById("nactCRSEff_ovry")?.value || "",
                        nactdc: document.getElementById("NACT_cycle_ovry").value || "",
                        nactdlc: document.getElementById("NACT_cycle_D_ovry").value || "",
                        scpt: document.querySelector('input[name="processedRadio_ovry"]:checked')?.value || "",
                        prb: document.getElementById("processedBy_ovry").value,
                        srt: aRtimestamp, // These will now either be valid timestamps or null
                        spt: aPtimestamp,
                        bspb: document.getElementById("BprocessedBy_ovry").value,
                        brt: bRtimestamp,
                        bpt: bPtimestamp,
                        sspb: document.getElementById("SprocessedBy_ovry").value,
                        sprt: sRtimestamp,
                        sppt: sPtimestamp,
                        ospb: document.getElementById("OprocessedBy_ovry").value,
                        osrt: oRtimestamp,
                        ospt: oPtimestamp,
                        rltpb: document.getElementById("RLTprocessedBy_ovry").value,
                        rsrt: rRtimestamp,
                        rspt: rPtimestamp,
                        psspb: document.getElementById("PCprocessedBy_ovry").value,
                        psrt: pRtimestamp,
                        pspt: pPtimestamp,
                        sef_ub: user,
                    },
                };
                return form1Data;
            });
        } else if (cancer_type === "ceix") {
            let proType = "";
            const procType = document.querySelector('input[name="customProcedure_ceix"]:checked').value;
            const metaType = document.querySelector('input[name="MetastasisSample_ceix"]:checked').value;

            if (procType === "b" && metaType === "false") {
                proType = "Bx";
            } else if (procType === "b" && metaType === "true") {
                proType = "MBx";
            } else if (procType === "r" && metaType === "false") {
                proType = "Sx";
            } else if (procType === "r" && metaType === "true") {
                proType = "MSx";
            }

            return Promise.all([
                gridData("PlasmagridNo_ceix", "bn/CV/bb"),
                gridData("SerumgridNo_ceix", "bn/CV/bb"),
                gridData("bufferCoatgridNo_ceix", "bn/CV/bb"),
                gridData("OSgridNo_ceix", "bn/CV/bb"),
                gridData("ftgrid_ceix", "bn/CV/sb"),
                gridData("fngrid_ceix", "bn/CV/sb"),
                gridData("rltSgridNo_ceix", "bn/CV/rlt"),
                gridData("pcbSgridNo_ceix", "bn/CV/pcb"),
                getDateAndTime("sampleReceivedDate_ceix", "sampleReceivedTime_ceix"),
                getDateAndTime("sampleProcessedDate_ceix", "sampleProcessedTime_ceix"),
                getDateAndTime("bloodSampleReceivedDate_ceix", "bloodSampleReceivedTime_ceix"),
                getDateAndTime("bloodSampleProcessedDate_ceix", "bloodSampleProcessedTime_ceix"),
                getDateAndTime("SpecimenSampleReceivedDate_ceix", "SpecimenSampleReceivedTime_ceix"),
                getDateAndTime("SpecimenSampleProcessedDate_ceix", "SpecimenSampleProcessedTime_ceix"),
                getDateAndTime("OtherSampleReceivedDate_ceix", "OtherSampleReceivedTime_ceix"),
                getDateAndTime("OtherSampleProcessedDate_ceix", "OtherSampleProcessedTime_ceix"),
                getDateAndTime("RLTSampleReceivedDate_ceix", "RLTSampleReceivedTime_ceix"),
                getDateAndTime("RLTSampleProcessedDate_ceix", "RLTSampleProcessedTime_ceix"),
                getDateAndTime("PCSampleReceivedDate_ceix", "PCSampleReceivedTime_ceix"),
                getDateAndTime("PCSampleProcessedDate_ceix", "PCSampleProcessedTime_ceix"),
            ]).then(([plasmagrid, Serumgrid, buffyCoatgrid, otherSgrid, ftSgrid, fnSgrid, rltSgrid, pcSgrid, aRtimestamp, aPtimestamp, bRtimestamp, bPtimestamp, sRtimestamp, sPtimestamp, oRtimestamp, oPtimestamp, rRtimestamp, rPtimestamp, pRtimestamp, pPtimestamp]) => {
                const form1Data = {
                    ie: {
                        cnst: document.querySelector('input[name="customConsent"]:checked')?.value || "",
                        ct: document.getElementById("cancer_type").value,
                        ag: document.getElementById("patAge_ceix").value,
                        sx: document.querySelector('input[name="customRadio_ceix"]:checked').value,
                        tpr: document.querySelector('input[name="customProcedure_ceix"]:checked').value,
                        dpr: document.getElementById("procedureDetail_ceix").value,
                        srn: document.getElementById("surgeonName_ceix").value,
                        srnOth: document.getElementById("otherDr_ceix").value || "",
                        mts: document.querySelector('input[name="MetastasisSample_ceix"]:checked').value,
                        es: document.getElementById("eventSelection_ceix").value,
                        mspt: proType,
                        dm: document.querySelector('input[name="denovo_ceix"]:checked')?.value || "",
                        ag_ms: document.getElementById("mpt_age_ceix").value || "",
                        site: document.getElementById("mpt_site_ceix").value || "",
                        hpvs: document.getElementById("mpt_hpvs_ceix").value || "",
                        ss: document.querySelector('input[name="specimenSample_ceix"]:checked').value,
                        nft: document.getElementById("ft_tubes_ceix").value,
                        ftg: ftSgrid,
                        nfn: document.getElementById("fn_tubes_ceix").value,
                        fng: fnSgrid,
                        bs: document.querySelector('input[name="bloodsample_ceix"]:checked').value,
                        bsg: Serumgrid,
                        bpg: plasmagrid,
                        bbcg: buffyCoatgrid,
                        osmp: document.querySelector('input[name="otherSample_ceix"]:checked').value,
                        osg: otherSgrid,
                        osdsc: document.getElementById("otSampleDesc_ceix").value,
                        rltS: document.querySelector('input[name="rltSample_ceix"]:checked').value,
                        rlt: rltSgrid,
                        pcS: document.querySelector('input[name="pcbSample_ceix"]:checked').value,
                        pssvl: document.querySelector('input[name="pcbV_ceix"]:checked')?.value || "",
                        pc: pcSgrid,
                        iss: document.querySelector('input[name="IschemicRadio_ceix"]:checked')?.value || "",
                        nact: document.querySelector('input[name="NACT_ceix"]:checked')?.value || "",
                        nactdc: document.getElementById("NACT_cycle_ceix").value || "",
                        nactdlc: document.getElementById("NACT_cycle_D_ceix").value || "",
                        nart: document.querySelector('input[name="NART_ceix"]:checked')?.value || "",

                        nartdc: document.getElementById("NART_cycle_D_ceix").value || "",
                        narttc: document.getElementById("NART_cycle_T_ceix").value || "",
                        nartdcc: document.getElementById("NART_cycle_DC_ceix").value || "",
                        scpt: document.querySelector('input[name="processedRadio_ceix"]:checked')?.value || "",
                        prb: document.getElementById("processedBy_ceix").value,
                        srt: aRtimestamp, // These will now either be valid timestamps or null
                        spt: aPtimestamp,
                        bspb: document.getElementById("BprocessedBy_ceix").value,
                        brt: bRtimestamp,
                        bpt: bPtimestamp,
                        sspb: document.getElementById("SprocessedBy_ceix").value,
                        sprt: sRtimestamp,
                        sppt: sPtimestamp,
                        ospb: document.getElementById("OprocessedBy_ceix").value,
                        osrt: oRtimestamp,
                        ospt: oPtimestamp,
                        rltpb: document.getElementById("RLTprocessedBy_ceix").value,
                        rsrt: rRtimestamp,
                        rspt: rPtimestamp,
                        psspb: document.getElementById("PCprocessedBy_ceix").value,
                        psrt: pRtimestamp,
                        pspt: pPtimestamp,
                        sef_ub: user,
                    },
                };
                return form1Data;
            });
        } else if (cancer_type === "endm") {
            let proType = "";
            const procType = document.querySelector('input[name="customProcedure_endm"]:checked').value;
            const metaType = document.querySelector('input[name="MetastasisSample_endm"]:checked').value;

            if (procType === "b" && metaType === "false") {
                proType = "Bx";
            } else if (procType === "b" && metaType === "true") {
                proType = "MBx";
            } else if (procType === "r" && metaType === "false") {
                proType = "Sx";
            } else if (procType === "r" && metaType === "true") {
                proType = "MSx";
            }

            return Promise.all([
                gridData("PlasmagridNo_endm", "bn/EM/bb"),
                gridData("SerumgridNo_endm", "bn/EM/bb"),
                gridData("bufferCoatgridNo_endm", "bn/EM/bb"),
                gridData("OSgridNo_endm", "bn/EM/bb"),
                gridData("ftgrid_endm", "bn/EM/sb"),
                gridData("fngrid_endm", "bn/EM/sb"),
                gridData("rltSgridNo_endm", "bn/EM/rlt"),
                gridData("pcSgridNo_endm", "bn/EM/pcb"),
                getDateAndTime("sampleReceivedDate_endm", "sampleReceivedTime_endm"),
                getDateAndTime("sampleProcessedDate_endm", "sampleProcessedTime_endm"),
                getDateAndTime("bloodSampleReceivedDate_endm", "bloodSampleReceivedTime_endm"),
                getDateAndTime("bloodSampleProcessedDate_endm", "bloodSampleProcessedTime_endm"),
                getDateAndTime("SpecimenSampleReceivedDate_endm", "SpecimenSampleReceivedTime_endm"),
                getDateAndTime("SpecimenSampleProcessedDate_endm", "SpecimenSampleProcessedTime_endm"),
                getDateAndTime("OtherSampleReceivedDate_endm", "OtherSampleReceivedTime_endm"),
                getDateAndTime("OtherSampleProcessedDate_endm", "OtherSampleProcessedTime_endm"),
                getDateAndTime("RLTSampleReceivedDate_endm", "RLTSampleReceivedTime_endm"),
                getDateAndTime("RLTSampleProcessedDate_endm", "RLTSampleProcessedTime_endm"),
                getDateAndTime("PCSampleReceivedDate_endm", "PCSampleReceivedTime_endm"),
                getDateAndTime("PCSampleProcessedDate_endm", "PCSampleProcessedTime_endm"),
            ]).then(([plasmagrid, Serumgrid, buffyCoatgrid, otherSgrid, ftSgrid, fnSgrid, rltSgrid, pcSgrid, aRtimestamp, aPtimestamp, bRtimestamp, bPtimestamp, sRtimestamp, sPtimestamp, oRtimestamp, oPtimestamp, rRtimestamp, rPtimestamp, pRtimestamp, pPtimestamp]) => {
                const form1Data = {
                    ie: {
                        cnst: document.querySelector('input[name="customConsent"]:checked')?.value || "",
                        ct: document.getElementById("cancer_type").value,
                        ag: document.getElementById("patAge_endm").value,
                        sx: document.querySelector('input[name="customRadio_endm"]:checked').value,
                        tpr: document.querySelector('input[name="customProcedure_endm"]:checked').value,
                        dpr: document.getElementById("procedureDetail_endm").value,
                        srn: document.getElementById("surgeonName_endm").value,
                        srnOth: document.getElementById("otherDr_endm").value || "",
                        mts: document.querySelector('input[name="MetastasisSample_endm"]:checked').value,
                        es: document.getElementById("eventSelection_endm").value,
                        mspt: proType,
                        dm: document.querySelector('input[name="denovo_endm"]:checked')?.value || "",
                        ag_ms: document.getElementById("mpt_age_endm").value || "",
                        site: document.getElementById("mpt_site_endm").value || "",
                        rcpt: document.getElementById("mpt_rs_endm").value || "",
                        ss: document.querySelector('input[name="specimenSample_endm"]:checked').value,
                        nft: document.getElementById("ft_tubes_endm").value,
                        ftg: ftSgrid,
                        nfn: document.getElementById("fn_tubes_endm").value,
                        fng: fnSgrid,
                        bs: document.querySelector('input[name="bloodSample_endm"]:checked').value,
                        bsg: Serumgrid,
                        bpg: plasmagrid,
                        bbcg: buffyCoatgrid,
                        osmp: document.querySelector('input[name="otherSample_endm"]:checked').value,
                        osg: otherSgrid,
                        osdsc: document.getElementById("otSampleDesc_endm").value,
                        rltS: document.querySelector('input[name="rltSample_endm"]:checked').value,
                        rlt: rltSgrid,
                        pcS: document.querySelector('input[name="pcbSample_endm"]:checked').value,
                        pssvl: document.querySelector('input[name="pcbV_endm"]:checked')?.value || "",
                        pc: pcSgrid,
                        iss: document.querySelector('input[name="IschemicRadio_endm"]:checked')?.value || "",
                        nact: document.querySelector('input[name="NACT_endm"]:checked')?.value || "",
                        nactdc: document.getElementById("NACT_cycle_endm").value || "",
                        nactdlc: document.getElementById("NACT_cycle_D_endm").value || "",
                        scpt: document.querySelector('input[name="processedRadio_endm"]:checked')?.value || "",
                        prb: document.getElementById("processedBy_endm").value,
                        srt: aRtimestamp, // These will now either be valid timestamps or null
                        spt: aPtimestamp,
                        bspb: document.getElementById("BprocessedBy_endm").value,
                        brt: bRtimestamp,
                        bpt: bPtimestamp,
                        sspb: document.getElementById("SprocessedBy_endm").value,
                        sprt: sRtimestamp,
                        sppt: sPtimestamp,
                        ospb: document.getElementById("OprocessedBy_endm").value,
                        osrt: oRtimestamp,
                        ospt: oPtimestamp,
                        rltpb: document.getElementById("RLTprocessedBy_endm").value,
                        rsrt: rRtimestamp,
                        rspt: rPtimestamp,
                        psspb: document.getElementById("PCprocessedBy_endm").value,
                        psrt: pRtimestamp,
                        pspt: pPtimestamp,
                        sef_ub: user,
                    },
                };
                return form1Data;
            });
        } else if (cancer_type === "hene") {
            let proType = "";
            const procType = document.querySelector('input[name="customProcedure_hene"]:checked').value;
            const metaType = document.querySelector('input[name="MetastasisSample_hene"]:checked').value;

            if (procType === "b" && metaType === "false") {
                proType = "Bx";
            } else if (procType === "b" && metaType === "true") {
                proType = "MBx";
            } else if (procType === "r" && metaType === "false") {
                proType = "Sx";
            } else if (procType === "r" && metaType === "true") {
                proType = "MSx";
            }

            return Promise.all([
                gridData("PlasmagridNo_hene", "bn/HN/bb"),
                gridData("SerumgridNo_hene", "bn/HN/bb"),
                gridData("bufferCoatgridNo_hene", "bn/HN/bb"),
                gridData("OSgridNo_hene", "bn/HN/bb"),
                gridData("ftgrid_hene", "bn/HN/sb"),
                gridData("fngrid_hene", "bn/HN/sb"),
                gridData("rltSgridNo_hene", "bn/HN/rlt"),
                gridData("pcSgridNo_hene", "bn/HN/pcb"),
                getDateAndTime("sampleReceivedDate_hene", "sampleReceivedTime_hene"),
                getDateAndTime("sampleProcessedDate_hene", "sampleProcessedTime_hene"),
                getDateAndTime("bloodSampleReceivedDate_hene", "bloodSampleReceivedTime_hene"),
                getDateAndTime("bloodSampleProcessedDate_hene", "bloodSampleProcessedTime_hene"),
                getDateAndTime("SpecimenSampleReceivedDate_hene", "SpecimenSampleReceivedTime_hene"),
                getDateAndTime("SpecimenSampleProcessedDate_hene", "SpecimenSampleProcessedTime_hene"),
                getDateAndTime("OtherSampleReceivedDate_hene", "OtherSampleReceivedTime_hene"),
                getDateAndTime("OtherSampleProcessedDate_hene", "OtherSampleProcessedTime_hene"),
                getDateAndTime("RLTSampleReceivedDate_hene", "RLTSampleReceivedTime_hene"),
                getDateAndTime("RLTSampleProcessedDate_hene", "RLTSampleProcessedTime_hene"),
                getDateAndTime("PCSampleReceivedDate_hene", "PCSampleReceivedTime_hene"),
                getDateAndTime("PCSampleProcessedDate_hene", "PCSampleProcessedTime_hene"),
            ]).then(([plasmagrid, Serumgrid, buffyCoatgrid, otherSgrid, ftSgrid, fnSgrid, rltSgrid, pcSgrid, aRtimestamp, aPtimestamp, bRtimestamp, bPtimestamp, sRtimestamp, sPtimestamp, oRtimestamp, oPtimestamp, rRtimestamp, rPtimestamp, pRtimestamp, pPtimestamp]) => {
                const form1Data = {
                    ie: {
                        cnst: document.querySelector('input[name="customConsent"]:checked')?.value || "",
                        ct: document.getElementById("cancer_type").value,
                        ag: document.getElementById("patAge_hene").value,
                        sx: document.querySelector('input[name="customRadio_hene"]:checked').value,
                        tpr: document.querySelector('input[name="customProcedure_hene"]:checked').value,
                        dpr: document.getElementById("procedureDetail_hene").value,
                        srn: document.getElementById("surgeonName_hene").value,
                        srnOth: document.getElementById("otherDr_hene").value || "",
                        mts: document.querySelector('input[name="MetastasisSample_hene"]:checked').value,
                        es: document.getElementById("eventSelection_hene").value,
                        mspt: proType,
                        dm: document.querySelector('input[name="denovo_hene"]:checked')?.value || "",
                        ag_ms: document.getElementById("mpt_age_hene").value || "",
                        site: document.getElementById("mpt_site_hene").value || "",
                        rcpt: document.getElementById("mpt_rs_hene").value || "",
                        ss: document.querySelector('input[name="specimenSample_hene"]:checked').value,
                        nft: document.getElementById("ft_tubes_hene").value,
                        nfn: document.getElementById("fn_tubes_hene").value,
                        bs: document.querySelector('input[name="bloodSample_hene"]:checked').value,
                        bpg: plasmagrid,
                        bsg: Serumgrid,
                        bbcg: buffyCoatgrid,
                        ftg: ftSgrid,
                        fng: fnSgrid,
                        osmp: document.querySelector('input[name="otherSample_hene"]:checked').value,
                        osg: otherSgrid,
                        osdsc: document.getElementById("otSampleDesc_hene").value,
                        rltS: document.querySelector('input[name="rltSample_hene"]:checked').value,
                        rlt: rltSgrid,
                        pcS: document.querySelector('input[name="pcbSample_hene"]:checked').value,
                        pssvl: document.querySelector('input[name="pcbV_hene"]:checked')?.value || "",
                        pc: pcSgrid,
                        iss: document.querySelector('input[name="IschemicRadio_hene"]:checked')?.value || "",
                        nact: document.querySelector('input[name="NACT_hene"]:checked')?.value || "",
                        nactdc: document.getElementById("NACT_cycle_hene").value || "",
                        nactdlc: document.getElementById("NACT_cycle_D_hene").value || "",
                        nart: document.querySelector('input[name="NART_hene"]:checked')?.value || "",

                        nartdc: document.getElementById("NART_cycle_D_hene").value || "",
                        narttc: document.getElementById("NART_cycle_T_hene").value || "",
                        nartdcc: document.getElementById("NART_cycle_DC_hene").value || "",
                        prb: document.getElementById("processedBy_hene").value,
                        scpt: document.querySelector('input[name="processedRadio_hene"]:checked')?.value || "",
                        srt: aRtimestamp, // These will now either be valid timestamps or null
                        spt: aPtimestamp,
                        brt: bRtimestamp,
                        bpt: bPtimestamp,
                        sprt: sRtimestamp,
                        sppt: sPtimestamp,
                        osrt: oRtimestamp,
                        ospt: oPtimestamp,
                        rsrt: rRtimestamp,
                        rspt: rPtimestamp,
                        psrt: pRtimestamp,
                        pspt: pPtimestamp,
                        bspb: document.getElementById("BprocessedBy_hene").value,
                        sspb: document.getElementById("SprocessedBy_hene").value,
                        ospb: document.getElementById("OprocessedBy_hene").value,
                        rltpb: document.getElementById("RLTprocessedBy_hene").value,
                        psspb: document.getElementById("PCprocessedBy_hene").value,
                        sef_ub: user,
                    },
                };
                return form1Data;
            });
        } else if (cancer_type === "lung") {
            let proType = "";
            const procType = document.querySelector('input[name="customProcedure_lung"]:checked').value;
            const metaType = document.querySelector('input[name="MetastasisSample_lung"]:checked').value;

            if (procType === "b" && metaType === "false") {
                proType = "Bx";
            } else if (procType === "b" && metaType === "true") {
                proType = "MBx";
            } else if (procType === "r" && metaType === "false") {
                proType = "Sx";
            } else if (procType === "r" && metaType === "true") {
                proType = "MSx";
            }

            return Promise.all([
                gridData("PlasmagridNo_lung", "bn/LU/bb"),
                gridData("SerumgridNo_lung", "bn/LU/bb"),
                gridData("bufferCoatgridNo_lung", "bn/LU/bb"),
                gridData("OSgridNo_lung", "bn/LU/bb"),
                gridData("ftgrid_lung", "bn/LU/sb"),
                gridData("fngrid_lung", "bn/LU/sb"),
                gridData("rltSgridNo_lung", "bn/LU/rlt"),
                gridData("pcSgridNo_lung", "bn/LU/pcb"),
                getDateAndTime("sampleReceivedDate_lung", "sampleReceivedTime_lung"),
                getDateAndTime("sampleProcessedDate_lung", "sampleProcessedTime_lung"),
                getDateAndTime("bloodSampleReceivedDate_lung", "bloodSampleReceivedTime_lung"),
                getDateAndTime("bloodSampleProcessedDate_lung", "bloodSampleProcessedTime_lung"),
                getDateAndTime("SpecimenSampleReceivedDate_lung", "SpecimenSampleReceivedTime_lung"),
                getDateAndTime("SpecimenSampleProcessedDate_lung", "SpecimenSampleProcessedTime_lung"),
                getDateAndTime("OtherSampleReceivedDate_lung", "OtherSampleReceivedTime_lung"),
                getDateAndTime("OtherSampleProcessedDate_lung", "OtherSampleProcessedTime_lung"),
                getDateAndTime("RLTSampleReceivedDate_lung", "RLTSampleReceivedTime_lung"),
                getDateAndTime("RLTSampleProcessedDate_lung", "RLTSampleProcessedTime_lung"),
                getDateAndTime("PCSampleReceivedDate_lung", "PCSampleReceivedTime_lung"),
                getDateAndTime("PCSampleProcessedDate_lung", "PCSampleProcessedTime_lung"),
            ]).then(([plasmagrid, Serumgrid, buffyCoatgrid, otherSgrid, ftSgrid, fnSgrid, rltSgrid, pcSgrid, aRtimestamp, aPtimestamp, bRtimestamp, bPtimestamp, sRtimestamp, sPtimestamp, oRtimestamp, oPtimestamp, rRtimestamp, rPtimestamp, pRtimestamp, pPtimestamp]) => {
                const form1Data = {
                    ie: {
                        cnst: document.querySelector('input[name="customConsent"]:checked')?.value || "",
                        ct: document.getElementById("cancer_type").value,
                        ag: document.getElementById("patAge_lung").value,
                        sx: document.querySelector('input[name="customRadio_lung"]:checked').value,
                        tpr: document.querySelector('input[name="customProcedure_lung"]:checked').value,
                        dpr: document.getElementById("procedureDetail_lung").value,
                        srn: document.getElementById("surgeonName_lung").value,
                        srnOth: document.getElementById("otherDr_lung").value || "",
                        mts: document.querySelector('input[name="MetastasisSample_lung"]:checked').value,
                        es: document.getElementById("eventSelection_lung").value,
                        mspt: proType,
                        dm: document.querySelector('input[name="denovo_lung"]:checked')?.value || "",
                        ag_ms: document.getElementById("mpt_age_lung").value || "",
                        site: document.getElementById("mpt_site_lung").value || "",
                        siteOth: document.getElementById("mpt_site_Oth_lung").value || "",
                        syncT: document.getElementById("syncT_lung").value || "",
                        priT: document.getElementById("priT_lung").value || "",
                        specID: document.getElementById("specID_lung").value || "",
                        ss: document.querySelector('input[name="specimenSample_lung"]:checked').value,
                        nft: document.getElementById("ft_tubes_lung").value,
                        nfn: document.getElementById("fn_tubes_lung").value,
                        bs: document.querySelector('input[name="bloodSample_lung"]:checked').value,
                        bpg: plasmagrid,
                        bsg: Serumgrid,
                        bbcg: buffyCoatgrid,
                        ftg: ftSgrid,
                        fng: fnSgrid,
                        osmp: document.querySelector('input[name="otherSample_lung"]:checked').value,
                        osg: otherSgrid,
                        osdsc: document.getElementById("otSampleDesc_lung").value,
                        rltS: document.querySelector('input[name="rltSample_lung"]:checked').value,
                        rlt: rltSgrid,
                        pcS: document.querySelector('input[name="pcbSample_lung"]:checked').value,
                        pssvl: document.querySelector('input[name="pcbV_lung"]:checked')?.value || "",
                        pc: pcSgrid,
                        iss: document.querySelector('input[name="IschemicRadio_lung"]:checked')?.value || "",
                        nact: document.querySelector('input[name="NACT_lung"]:checked')?.value || "",
                        nactEff: document.getElementById("nactEff_lung")?.value || "",
                        pRVT: document.getElementById("pRVT_lung")?.value || "",
                        pRVTOth: document.getElementById("pRVT_Oth_lung")?.value || "",
                        pN: document.getElementById("pN_lung")?.value || "",
                        pNOth: document.getElementById("pN_Oth_lung")?.value || "",
                        pS: document.getElementById("pS_lung")?.value || "",
                        pSOth: document.getElementById("pS_Oth_lung")?.value || "",
                        inf: document.getElementById("inf_lung")?.value || "",
                        nactdc: document.getElementById("NACT_cycle_lung").value || "",
                        nactdlc: document.getElementById("NACT_cycle_D_lung").value || "",
                        prb: document.getElementById("processedBy_lung").value,
                        scpt: document.querySelector('input[name="processedRadio_lung"]:checked')?.value || "",
                        srt: aRtimestamp, // These will now either be valid timestamps or null
                        spt: aPtimestamp,
                        brt: bRtimestamp,
                        bpt: bPtimestamp,
                        sprt: sRtimestamp,
                        sppt: sPtimestamp,
                        osrt: oRtimestamp,
                        ospt: oPtimestamp,
                        rsrt: rRtimestamp,
                        rspt: rPtimestamp,
                        psrt: pRtimestamp,
                        pspt: pPtimestamp,
                        bspb: document.getElementById("BprocessedBy_lung").value,
                        sspb: document.getElementById("SprocessedBy_lung").value,
                        ospb: document.getElementById("OprocessedBy_lung").value,
                        rltpb: document.getElementById("RLTprocessedBy_lung").value,
                        psspb: document.getElementById("PCprocessedBy_lung").value,
                        sef_ub: user,
                    },
                };
                return form1Data;
            });
        } else if (cancer_type === "anal") {
            let proType = "";
            const procType = document.querySelector('input[name="customProcedure_anal"]:checked').value;
            const metaType = document.querySelector('input[name="MetastasisSample_anal"]:checked').value;

            if (procType === "b" && metaType === "false") {
                proType = "Bx";
            } else if (procType === "b" && metaType === "true") {
                proType = "MBx";
            } else if (procType === "r" && metaType === "false") {
                proType = "Sx";
            } else if (procType === "r" && metaType === "true") {
                proType = "MSx";
            }

            return Promise.all([
                gridData("PlasmagridNo_anal", "bn/AN/bb"),
                gridData("SerumgridNo_anal", "bn/AN/bb"),
                gridData("bufferCoatgridNo_anal", "bn/AN/bb"),
                gridData("OSgridNo_anal", "bn/AN/bb"),
                gridData("ftgrid_anal", "bn/AN/sb"),
                gridData("fngrid_anal", "bn/AN/sb"),
                gridData("rltSgridNo_anal", "bn/AN/rlt"),
                gridData("pcSgridNo_anal", "bn/AN/pcb"),
                getDateAndTime("sampleReceivedDate_anal", "sampleReceivedTime_anal"),
                getDateAndTime("sampleProcessedDate_anal", "sampleProcessedTime_anal"),
                getDateAndTime("bloodSampleReceivedDate_anal", "bloodSampleReceivedTime_anal"),
                getDateAndTime("bloodSampleProcessedDate_anal", "bloodSampleProcessedTime_anal"),
                getDateAndTime("SpecimenSampleReceivedDate_anal", "SpecimenSampleReceivedTime_anal"),
                getDateAndTime("SpecimenSampleProcessedDate_anal", "SpecimenSampleProcessedTime_anal"),
                getDateAndTime("OtherSampleReceivedDate_anal", "OtherSampleReceivedTime_anal"),
                getDateAndTime("OtherSampleProcessedDate_anal", "OtherSampleProcessedTime_anal"),
                getDateAndTime("RLTSampleReceivedDate_anal", "RLTSampleReceivedTime_anal"),
                getDateAndTime("RLTSampleProcessedDate_anal", "RLTSampleProcessedTime_anal"),
                getDateAndTime("PCSampleReceivedDate_anal", "PCSampleReceivedTime_anal"),
                getDateAndTime("PCSampleProcessedDate_anal", "PCSampleProcessedTime_anal"),
            ]).then(([plasmagrid, Serumgrid, buffyCoatgrid, otherSgrid, ftSgrid, fnSgrid, rltSgrid, pcSgrid, aRtimestamp, aPtimestamp, bRtimestamp, bPtimestamp, sRtimestamp, sPtimestamp, oRtimestamp, oPtimestamp, rRtimestamp, rPtimestamp, pRtimestamp, pPtimestamp]) => {
                const form1Data = {
                    ie: {
                        cnst: document.querySelector('input[name="customConsent"]:checked')?.value || "",
                        ct: document.getElementById("cancer_type").value,
                        ag: document.getElementById("patAge_anal").value,
                        sx: document.querySelector('input[name="customRadio_anal"]:checked').value,
                        tpr: document.querySelector('input[name="customProcedure_anal"]:checked').value,
                        dpr: document.getElementById("procedureDetail_anal").value,
                        srn: document.getElementById("surgeonName_anal").value,
                        srnOth: document.getElementById("otherDr_anal").value || "",
                        mts: document.querySelector('input[name="MetastasisSample_anal"]:checked').value,
                        es: document.getElementById("eventSelection_anal").value,
                        mspt: proType,
                        dm: document.querySelector('input[name="denovo_anal"]:checked')?.value || "",
                        ag_ms: document.getElementById("mpt_age_anal").value || "",
                        mps: document.querySelector('input[name="mps_anal"]:checked')?.value || "",
                        mpsOth: document.getElementById("mps_op2_Oth_anal").value || "",
                        // site: document.getElementById("mpt_site_anal").value || "",
                        // siteOth: document.getElementById("mpt_site_Oth_anal").value || "",
                        ss: document.querySelector('input[name="specimenSample_anal"]:checked').value,
                        nft: document.getElementById("ft_tubes_anal").value,
                        ftg: ftSgrid,
                        nfn: document.getElementById("fn_tubes_anal").value,
                        fng: fnSgrid,
                        bs: document.querySelector('input[name="bloodSample_anal"]:checked').value,
                        bpg: plasmagrid,
                        bsg: Serumgrid,
                        bbcg: buffyCoatgrid,
                        osmp: document.querySelector('input[name="otherSample_anal"]:checked').value,
                        osg: otherSgrid,
                        osdsc: document.getElementById("otSampleDesc_anal").value,
                        rltS: document.querySelector('input[name="rltSample_anal"]:checked').value,
                        rlt: rltSgrid,
                        pcS: document.querySelector('input[name="pcbSample_anal"]:checked').value,
                        pssvl: document.querySelector('input[name="pcbV_anal"]:checked')?.value || "",
                        pc: pcSgrid,
                        iss: document.querySelector('input[name="IschemicRadio_anal"]:checked')?.value || "",
                        nact: document.querySelector('input[name="NACT_anal"]:checked')?.value || "",
                        nactEff: document.getElementById("nactEff_anal")?.value || "",
                        nactEffOth: document.getElementById("nactEff_Oth_anal")?.value || "",
                        nactdc: document.getElementById("NACT_cycle_anal").value || "",

                        nactdlc: document.getElementById("NACT_cycle_D_anal").value || "",
                        prb: document.getElementById("processedBy_anal").value,
                        scpt: document.querySelector('input[name="processedRadio_anal"]:checked')?.value || "",
                        srt: aRtimestamp, // These will now either be valid timestamps or null
                        spt: aPtimestamp,
                        brt: bRtimestamp,
                        bpt: bPtimestamp,
                        sprt: sRtimestamp,
                        sppt: sPtimestamp,
                        osrt: oRtimestamp,
                        ospt: oPtimestamp,
                        rsrt: rRtimestamp,
                        rspt: rPtimestamp,
                        psrt: pRtimestamp,
                        pspt: pPtimestamp,
                        bspb: document.getElementById("BprocessedBy_anal").value,
                        sspb: document.getElementById("SprocessedBy_anal").value,
                        ospb: document.getElementById("OprocessedBy_anal").value,
                        rltpb: document.getElementById("RLTprocessedBy_anal").value,
                        psspb: document.getElementById("PCprocessedBy_anal").value,
                        sef_ub: user,
                    },
                };
                return form1Data;
            });
        } else if (cancer_type === "colo") {
            let proType = "";
            const procType = document.querySelector('input[name="customProcedure_colo"]:checked').value;
            const metaType = document.querySelector('input[name="MetastasisSample_colo"]:checked').value;

            if (procType === "b" && metaType === "false") {
                proType = "Bx";
            } else if (procType === "b" && metaType === "true") {
                proType = "MBx";
            } else if (procType === "r" && metaType === "false") {
                proType = "Sx";
            } else if (procType === "r" && metaType === "true") {
                proType = "MSx";
            }

            return Promise.all([
                gridData("PlasmagridNo_colo", "bn/CO/bb"),
                gridData("SerumgridNo_colo", "bn/CO/bb"),
                gridData("bufferCoatgridNo_colo", "bn/CO/bb"),
                gridData("OSgridNo_colo", "bn/CO/bb"),
                gridData("ftgrid_colo", "bn/CO/sb"),
                gridData("fngrid_colo", "bn/CO/sb"),
                gridData("rltSgridNo_colo", "bn/CO/rlt"),
                gridData("pcSgridNo_colo", "bn/CO/pcb"),
                getDateAndTime("sampleReceivedDate_colo", "sampleReceivedTime_colo"),
                getDateAndTime("sampleProcessedDate_colo", "sampleProcessedTime_colo"),
                getDateAndTime("bloodSampleReceivedDate_colo", "bloodSampleReceivedTime_colo"),
                getDateAndTime("bloodSampleProcessedDate_colo", "bloodSampleProcessedTime_colo"),
                getDateAndTime("SpecimenSampleReceivedDate_colo", "SpecimenSampleReceivedTime_colo"),
                getDateAndTime("SpecimenSampleProcessedDate_colo", "SpecimenSampleProcessedTime_colo"),
                getDateAndTime("OtherSampleReceivedDate_colo", "OtherSampleReceivedTime_colo"),
                getDateAndTime("OtherSampleProcessedDate_colo", "OtherSampleProcessedTime_colo"),
                getDateAndTime("RLTSampleReceivedDate_colo", "RLTSampleReceivedTime_colo"),
                getDateAndTime("RLTSampleProcessedDate_colo", "RLTSampleProcessedTime_colo"),
                getDateAndTime("PCSampleReceivedDate_colo", "PCSampleReceivedTime_colo"),
                getDateAndTime("PCSampleProcessedDate_colo", "PCSampleProcessedTime_colo"),
            ]).then(([plasmagrid, Serumgrid, buffyCoatgrid, otherSgrid, ftSgrid, fnSgrid, rltSgrid, pcSgrid, aRtimestamp, aPtimestamp, bRtimestamp, bPtimestamp, sRtimestamp, sPtimestamp, oRtimestamp, oPtimestamp, rRtimestamp, rPtimestamp, pRtimestamp, pPtimestamp]) => {
                const form1Data = {
                    ie: {
                        cnst: document.querySelector('input[name="customConsent"]:checked')?.value || "",
                        ct: document.getElementById("cancer_type").value,
                        ag: document.getElementById("patAge_colo").value,
                        sx: document.querySelector('input[name="customRadio_colo"]:checked').value,
                        tpr: document.querySelector('input[name="customProcedure_colo"]:checked').value,
                        dpr: document.getElementById("procedureDetail_colo").value,
                        srn: document.getElementById("surgeonName_colo").value,
                        srnOth: document.getElementById("otherDr_colo").value || "",
                        mts: document.querySelector('input[name="MetastasisSample_colo"]:checked').value,
                        es: document.getElementById("eventSelection_colo").value,
                        mspt: proType,
                        dm: document.querySelector('input[name="denovo_colo"]:checked')?.value || "",
                        ag_ms: document.getElementById("mpt_age_colo").value || "",
                        mps: document.querySelector('input[name="mps_colo"]:checked')?.value || "",
                        mpsOth: document.getElementById("mps_op2_Oth_colo").value || "",
                        // site: document.getElementById("mpt_site_colo").value || "",
                        // siteOth: document.getElementById("mpt_site_Oth_colo").value || "",
                        ss: document.querySelector('input[name="specimenSample_colo"]:checked').value,
                        nft: document.getElementById("ft_tubes_colo").value,
                        ftg: ftSgrid,
                        nfn: document.getElementById("fn_tubes_colo").value,
                        fng: fnSgrid,
                        bs: document.querySelector('input[name="bloodSample_colo"]:checked').value,
                        bpg: plasmagrid,
                        bsg: Serumgrid,
                        bbcg: buffyCoatgrid,
                        osmp: document.querySelector('input[name="otherSample_colo"]:checked').value,
                        osg: otherSgrid,
                        osdsc: document.getElementById("otSampleDesc_colo").value,
                        rltS: document.querySelector('input[name="rltSample_colo"]:checked').value,
                        rlt: rltSgrid,
                        pcS: document.querySelector('input[name="pcbSample_colo"]:checked').value,
                        pssvl: document.querySelector('input[name="pcbV_colo"]:checked')?.value || "",
                        pc: pcSgrid,
                        iss: document.querySelector('input[name="IschemicRadio_colo"]:checked')?.value || "",
                        nact: document.querySelector('input[name="NACT_colo"]:checked')?.value || "",
                        nactEff: document.getElementById("nactEff_colo")?.value || "",
                        nactEffOth: document.getElementById("nactEff_Oth_colo")?.value || "",
                        nactdc: document.getElementById("NACT_cycle_colo").value || "",

                        nactdlc: document.getElementById("NACT_cycle_D_colo").value || "",
                        prb: document.getElementById("processedBy_colo").value,
                        scpt: document.querySelector('input[name="processedRadio_colo"]:checked')?.value || "",
                        srt: aRtimestamp, // These will now either be valid timestamps or null
                        spt: aPtimestamp,
                        brt: bRtimestamp,
                        bpt: bPtimestamp,
                        sprt: sRtimestamp,
                        sppt: sPtimestamp,
                        osrt: oRtimestamp,
                        ospt: oPtimestamp,
                        rsrt: rRtimestamp,
                        rspt: rPtimestamp,
                        psrt: pRtimestamp,
                        pspt: pPtimestamp,
                        bspb: document.getElementById("BprocessedBy_colo").value,
                        sspb: document.getElementById("SprocessedBy_colo").value,
                        ospb: document.getElementById("OprocessedBy_colo").value,
                        rltpb: document.getElementById("RLTprocessedBy_colo").value,
                        psspb: document.getElementById("PCprocessedBy_colo").value,
                        sef_ub: user,
                    },
                };

                return form1Data;
            });
        } else if (cancer_type === "rect") {
            let proType = "";
            const procType = document.querySelector('input[name="customProcedure_rect"]:checked').value;
            const metaType = document.querySelector('input[name="MetastasisSample_rect"]:checked').value;

            if (procType === "b" && metaType === "false") {
                proType = "Bx";
            } else if (procType === "b" && metaType === "true") {
                proType = "MBx";
            } else if (procType === "r" && metaType === "false") {
                proType = "Sx";
            } else if (procType === "r" && metaType === "true") {
                proType = "MSx";
            }

            return Promise.all([
                gridData("PlasmagridNo_rect", "bn/RC/bb"),
                gridData("SerumgridNo_rect", "bn/RC/bb"),
                gridData("bufferCoatgridNo_rect", "bn/RC/bb"),
                gridData("OSgridNo_rect", "bn/RC/bb"),
                gridData("ftgrid_rect", "bn/RC/sb"),
                gridData("fngrid_rect", "bn/RC/sb"),
                gridData("rltSgridNo_rect", "bn/RC/rlt"),
                gridData("pcSgridNo_rect", "bn/RC/pcb"),
                getDateAndTime("sampleReceivedDate_rect", "sampleReceivedTime_rect"),
                getDateAndTime("sampleProcessedDate_rect", "sampleProcessedTime_rect"),
                getDateAndTime("bloodSampleReceivedDate_rect", "bloodSampleReceivedTime_rect"),
                getDateAndTime("bloodSampleProcessedDate_rect", "bloodSampleProcessedTime_rect"),
                getDateAndTime("SpecimenSampleReceivedDate_rect", "SpecimenSampleReceivedTime_rect"),
                getDateAndTime("SpecimenSampleProcessedDate_rect", "SpecimenSampleProcessedTime_rect"),
                getDateAndTime("OtherSampleReceivedDate_rect", "OtherSampleReceivedTime_rect"),
                getDateAndTime("OtherSampleProcessedDate_rect", "OtherSampleProcessedTime_rect"),
                getDateAndTime("RLTSampleReceivedDate_rect", "RLTSampleReceivedTime_rect"),
                getDateAndTime("RLTSampleProcessedDate_rect", "RLTSampleProcessedTime_rect"),
                getDateAndTime("PCSampleReceivedDate_rect", "PCSampleReceivedTime_rect"),
                getDateAndTime("PCSampleProcessedDate_rect", "PCSampleProcessedTime_rect"),
            ]).then(([plasmagrid, Serumgrid, buffyCoatgrid, otherSgrid, ftSgrid, fnSgrid, rltSgrid, pcSgrid, aRtimestamp, aPtimestamp, bRtimestamp, bPtimestamp, sRtimestamp, sPtimestamp, oRtimestamp, oPtimestamp, rRtimestamp, rPtimestamp, pRtimestamp, pPtimestamp]) => {
                const form1Data = {
                    ie: {
                        cnst: document.querySelector('input[name="customConsent"]:checked')?.value || "",
                        ct: document.getElementById("cancer_type").value,
                        ag: document.getElementById("patAge_rect").value,
                        sx: document.querySelector('input[name="customRadio_rect"]:checked').value,
                        tpr: document.querySelector('input[name="customProcedure_rect"]:checked').value,
                        dpr: document.getElementById("procedureDetail_rect").value,
                        srn: document.getElementById("surgeonName_rect").value,
                        srnOth: document.getElementById("otherDr_rect").value || "",
                        mts: document.querySelector('input[name="MetastasisSample_rect"]:checked').value,
                        es: document.getElementById("eventSelection_rect").value,
                        mspt: proType,
                        dm: document.querySelector('input[name="denovo_rect"]:checked')?.value || "",
                        ag_ms: document.getElementById("mpt_age_rect").value || "",
                        mps: document.querySelector('input[name="mps_rect"]:checked')?.value || "",
                        mpsOth: document.getElementById("mps_op2_Oth_rect").value || "",
                        // site: document.getElementById("mpt_site_rect").value || "",
                        // siteOth: document.getElementById("mpt_site_Oth_rect").value || "",
                        ss: document.querySelector('input[name="specimenSample_rect"]:checked').value,
                        nft: document.getElementById("ft_tubes_rect").value,
                        ftg: ftSgrid,
                        nfn: document.getElementById("fn_tubes_rect").value,
                        fng: fnSgrid,
                        bs: document.querySelector('input[name="bloodSample_rect"]:checked').value,
                        bpg: plasmagrid,
                        bsg: Serumgrid,
                        bbcg: buffyCoatgrid,
                        osmp: document.querySelector('input[name="otherSample_rect"]:checked').value,
                        osg: otherSgrid,
                        osdsc: document.getElementById("otSampleDesc_rect").value,
                        rltS: document.querySelector('input[name="rltSample_rect"]:checked').value,
                        rlt: rltSgrid,
                        pcS: document.querySelector('input[name="pcbSample_rect"]:checked').value,
                        pssvl: document.querySelector('input[name="pcbV_rect"]:checked')?.value || "",
                        pc: pcSgrid,
                        iss: document.querySelector('input[name="IschemicRadio_rect"]:checked')?.value || "",
                        nact: document.querySelector('input[name="NACT_rect"]:checked')?.value || "",
                        nactEff: document.getElementById("nactEff_rect")?.value || "",
                        nactEffOth: document.getElementById("nactEff_Oth_rect")?.value || "",
                        nactdc: document.getElementById("NACT_cycle_rect").value || "",

                        nactdlc: document.getElementById("NACT_cycle_D_rect").value || "",
                        nart: document.querySelector('input[name="NART_rect"]:checked')?.value || "",

                        nartdc: document.getElementById("NART_cycle_D_rect").value || "",
                        narttc: document.getElementById("NART_cycle_T_rect").value || "",
                        nartdcc: document.getElementById("NART_cycle_DC_rect").value || "",
                        prb: document.getElementById("processedBy_rect").value,
                        scpt: document.querySelector('input[name="processedRadio_rect"]:checked')?.value || "",
                        srt: aRtimestamp, // These will now either be valid timestamps or null
                        spt: aPtimestamp,
                        brt: bRtimestamp,
                        bpt: bPtimestamp,
                        sprt: sRtimestamp,
                        sppt: sPtimestamp,
                        osrt: oRtimestamp,
                        ospt: oPtimestamp,
                        rsrt: rRtimestamp,
                        rspt: rPtimestamp,
                        psrt: pRtimestamp,
                        pspt: pPtimestamp,
                        bspb: document.getElementById("BprocessedBy_rect").value,
                        sspb: document.getElementById("SprocessedBy_rect").value,
                        ospb: document.getElementById("OprocessedBy_rect").value,
                        rltpb: document.getElementById("RLTprocessedBy_rect").value,
                        psspb: document.getElementById("PCprocessedBy_rect").value,
                        sef_ub: user,
                    },
                };

                return form1Data;
            });
        } else if (cancer_type === "esph") {
            let proType = "";
            const procType = document.querySelector('input[name="customProcedure_esph"]:checked').value;
            const metaType = document.querySelector('input[name="MetastasisSample_esph"]:checked').value;

            if (procType === "b" && metaType === "false") {
                proType = "Bx";
            } else if (procType === "b" && metaType === "true") {
                proType = "MBx";
            } else if (procType === "r" && metaType === "false") {
                proType = "Sx";
            } else if (procType === "r" && metaType === "true") {
                proType = "MSx";
            }

            return Promise.all([
                gridData("PlasmagridNo_esph", "bn/EP/bb"),
                gridData("SerumgridNo_esph", "bn/EP/bb"),
                gridData("bufferCoatgridNo_esph", "bn/EP/bb"),
                gridData("OSgridNo_esph", "bn/EP/bb"),
                gridData("ftgrid_esph", "bn/EP/sb"),
                gridData("fngrid_esph", "bn/EP/sb"),
                gridData("rltSgridNo_esph", "bn/EP/rlt"),
                gridData("pcSgridNo_esph", "bn/EP/pcb"),
                getDateAndTime("sampleReceivedDate_esph", "sampleReceivedTime_esph"),
                getDateAndTime("sampleProcessedDate_esph", "sampleProcessedTime_esph"),
                getDateAndTime("bloodSampleReceivedDate_esph", "bloodSampleReceivedTime_esph"),
                getDateAndTime("bloodSampleProcessedDate_esph", "bloodSampleProcessedTime_esph"),
                getDateAndTime("SpecimenSampleReceivedDate_esph", "SpecimenSampleReceivedTime_esph"),
                getDateAndTime("SpecimenSampleProcessedDate_esph", "SpecimenSampleProcessedTime_esph"),
                getDateAndTime("OtherSampleReceivedDate_esph", "OtherSampleReceivedTime_esph"),
                getDateAndTime("OtherSampleProcessedDate_esph", "OtherSampleProcessedTime_esph"),
                getDateAndTime("RLTSampleReceivedDate_esph", "RLTSampleReceivedTime_esph"),
                getDateAndTime("RLTSampleProcessedDate_esph", "RLTSampleProcessedTime_esph"),
                getDateAndTime("PCSampleReceivedDate_esph", "PCSampleReceivedTime_esph"),
                getDateAndTime("PCSampleProcessedDate_esph", "PCSampleProcessedTime_esph"),
            ]).then(([plasmagrid, Serumgrid, buffyCoatgrid, otherSgrid, ftSgrid, fnSgrid, rltSgrid, pcSgrid, aRtimestamp, aPtimestamp, bRtimestamp, bPtimestamp, sRtimestamp, sPtimestamp, oRtimestamp, oPtimestamp, rRtimestamp, rPtimestamp, pRtimestamp, pPtimestamp]) => {
                const form1Data = {
                    ie: {
                        cnst: document.querySelector('input[name="customConsent"]:checked')?.value || "",
                        ct: document.getElementById("cancer_type").value,
                        ag: document.getElementById("patAge_esph").value,
                        sx: document.querySelector('input[name="customRadio_esph"]:checked').value,
                        tpr: document.querySelector('input[name="customProcedure_esph"]:checked').value,
                        dpr: document.getElementById("procedureDetail_esph").value,
                        srn: document.getElementById("surgeonName_esph").value,
                        srnOth: document.getElementById("otherDr_esph").value || "",
                        mts: document.querySelector('input[name="MetastasisSample_esph"]:checked').value,
                        es: document.getElementById("eventSelection_esph").value,
                        mspt: proType,
                        dm: document.querySelector('input[name="denovo_esph"]:checked')?.value || "",
                        ag_ms: document.getElementById("mpt_age_esph").value || "",
                        // site: document.getElementById("mpt_site_esph").value || "",
                        // siteOth: document.getElementById("mpt_site_Oth_esph").value || "",
                        relT: document.getElementById("relT_esph").value || "",
                        relTOth: document.getElementById("relT_Oth_esph").value || "",
                        // disT: document.getElementById("disT_esph").value || "",
                        // disTOth: document.getElementById("disT_Oth_esph").value || "",
                        ss: document.querySelector('input[name="specimenSample_esph"]:checked').value,
                        nft: document.getElementById("ft_tubes_esph").value,
                        ftg: ftSgrid,
                        nfn: document.getElementById("fn_tubes_esph").value,
                        fng: fnSgrid,
                        bs: document.querySelector('input[name="bloodSample_esph"]:checked').value,
                        bpg: plasmagrid,
                        bsg: Serumgrid,
                        bbcg: buffyCoatgrid,
                        osmp: document.querySelector('input[name="otherSample_esph"]:checked').value,
                        osg: otherSgrid,
                        osdsc: document.getElementById("otSampleDesc_esph").value,
                        rltS: document.querySelector('input[name="rltSample_esph"]:checked').value,
                        rlt: rltSgrid,
                        pcS: document.querySelector('input[name="pcbSample_esph"]:checked').value,
                        pssvl: document.querySelector('input[name="pcbV_esph"]:checked')?.value || "",
                        pc: pcSgrid,
                        iss: document.querySelector('input[name="IschemicRadio_esph"]:checked')?.value || "",
                        nact: document.querySelector('input[name="NACT_esph"]:checked')?.value || "",
                        nactEff: document.getElementById("nactEff_esph")?.value || "",
                        nactEffOth: document.getElementById("nactEff_Oth_esph")?.value || "",
                        nactdc: document.getElementById("NACT_cycle_esph").value || "",
                        nactdlc: document.getElementById("NACT_cycle_D_esph").value || "",
                        prb: document.getElementById("processedBy_esph").value,
                        scpt: document.querySelector('input[name="processedRadio_esph"]:checked')?.value || "",
                        srt: aRtimestamp, // These will now either be valid timestamps or null
                        spt: aPtimestamp,
                        brt: bRtimestamp,
                        bpt: bPtimestamp,
                        sprt: sRtimestamp,
                        sppt: sPtimestamp,
                        osrt: oRtimestamp,
                        ospt: oPtimestamp,
                        rsrt: rRtimestamp,
                        rspt: rPtimestamp,
                        psrt: pRtimestamp,
                        pspt: pPtimestamp,
                        bspb: document.getElementById("BprocessedBy_esph").value,
                        sspb: document.getElementById("SprocessedBy_esph").value,
                        ospb: document.getElementById("OprocessedBy_esph").value,
                        rltpb: document.getElementById("RLTprocessedBy_esph").value,
                        psspb: document.getElementById("PCprocessedBy_esph").value,
                        sef_ub: user,
                    },
                };
                return form1Data;
            });
        } else if (cancer_type === "gast") {
            let proType = "";
            const procType = document.querySelector('input[name="customProcedure_gast"]:checked').value;
            const metaType = document.querySelector('input[name="MetastasisSample_gast"]:checked').value;

            if (procType === "b" && metaType === "false") {
                proType = "Bx";
            } else if (procType === "b" && metaType === "true") {
                proType = "MBx";
            } else if (procType === "r" && metaType === "false") {
                proType = "Sx";
            } else if (procType === "r" && metaType === "true") {
                proType = "MSx";
            }

            return Promise.all([
                gridData("PlasmagridNo_gast", "bn/ST/bb"),
                gridData("SerumgridNo_gast", "bn/ST/bb"),
                gridData("bufferCoatgridNo_gast", "bn/ST/bb"),
                gridData("OSgridNo_gast", "bn/ST/bb"),
                gridData("ftgrid_gast", "bn/ST/sb"),
                gridData("fngrid_gast", "bn/ST/sb"),
                gridData("rltSgridNo_gast", "bn/ST/rlt"),
                gridData("pcSgridNo_gast", "bn/ST/pcb"),
                getDateAndTime("sampleReceivedDate_gast", "sampleReceivedTime_gast"),
                getDateAndTime("sampleProcessedDate_gast", "sampleProcessedTime_gast"),
                getDateAndTime("bloodSampleReceivedDate_gast", "bloodSampleReceivedTime_gast"),
                getDateAndTime("bloodSampleProcessedDate_gast", "bloodSampleProcessedTime_gast"),
                getDateAndTime("SpecimenSampleReceivedDate_gast", "SpecimenSampleReceivedTime_gast"),
                getDateAndTime("SpecimenSampleProcessedDate_gast", "SpecimenSampleProcessedTime_gast"),
                getDateAndTime("OtherSampleReceivedDate_gast", "OtherSampleReceivedTime_gast"),
                getDateAndTime("OtherSampleProcessedDate_gast", "OtherSampleProcessedTime_gast"),
                getDateAndTime("RLTSampleReceivedDate_gast", "RLTSampleReceivedTime_gast"),
                getDateAndTime("RLTSampleProcessedDate_gast", "RLTSampleProcessedTime_gast"),
                getDateAndTime("PCSampleReceivedDate_gast", "PCSampleReceivedTime_gast"),
                getDateAndTime("PCSampleProcessedDate_gast", "PCSampleProcessedTime_gast"),
            ]).then(([plasmagrid, Serumgrid, buffyCoatgrid, otherSgrid, ftSgrid, fnSgrid, rltSgrid, pcSgrid, aRtimestamp, aPtimestamp, bRtimestamp, bPtimestamp, sRtimestamp, sPtimestamp, oRtimestamp, oPtimestamp, rRtimestamp, rPtimestamp, pRtimestamp, pPtimestamp]) => {
                const form1Data = {
                    ie: {
                        cnst: document.querySelector('input[name="customConsent"]:checked')?.value || "",
                        ct: document.getElementById("cancer_type").value,
                        ag: document.getElementById("patAge_gast").value,
                        sx: document.querySelector('input[name="customRadio_gast"]:checked').value,
                        tpr: document.querySelector('input[name="customProcedure_gast"]:checked').value,
                        dpr: document.getElementById("procedureDetail_gast").value,
                        srn: document.getElementById("surgeonName_gast").value,
                        srnOth: document.getElementById("otherDr_gast").value || "",
                        mts: document.querySelector('input[name="MetastasisSample_gast"]:checked').value,
                        es: document.getElementById("eventSelection_gast").value,
                        mspt: proType,
                        dm: document.querySelector('input[name="denovo_gast"]:checked')?.value || "",
                        ag_ms: document.getElementById("mpt_age_gast").value || "",
                        // site: document.getElementById("mpt_site_gast").value || "",
                        // siteOth: document.getElementById("mpt_site_Oth_gast").value || "",
                        relT: document.getElementById("relT_gast").value || "",
                        relTOth: document.getElementById("relT_Oth_gast").value || "",
                        // disT: document.getElementById("disT_gast").value || "",
                        // disTOth: document.getElementById("disT_Oth_gast").value || "",
                        ss: document.querySelector('input[name="specimenSample_gast"]:checked').value,
                        nft: document.getElementById("ft_tubes_gast").value,
                        ftg: ftSgrid,
                        nfn: document.getElementById("fn_tubes_gast").value,
                        fng: fnSgrid,
                        bs: document.querySelector('input[name="bloodSample_gast"]:checked').value,
                        bpg: plasmagrid,
                        bsg: Serumgrid,
                        bbcg: buffyCoatgrid,
                        osmp: document.querySelector('input[name="otherSample_gast"]:checked').value,
                        osg: otherSgrid,
                        osdsc: document.getElementById("otSampleDesc_gast").value,
                        rltS: document.querySelector('input[name="rltSample_gast"]:checked').value,
                        rlt: rltSgrid,
                        pcS: document.querySelector('input[name="pcbSample_gast"]:checked').value,
                        pssvl: document.querySelector('input[name="pcbV_gast"]:checked')?.value || "",
                        pc: pcSgrid,
                        iss: document.querySelector('input[name="IschemicRadio_gast"]:checked')?.value || "",
                        nact: document.querySelector('input[name="NACT_gast"]:checked')?.value || "",
                        nactEff: document.getElementById("nactEff_gast")?.value || "",
                        nactEffOth: document.getElementById("nactEff_Oth_gast")?.value || "",
                        nactdc: document.getElementById("NACT_cycle_gast").value || "",
                        nactdlc: document.getElementById("NACT_cycle_D_gast").value || "",
                        prb: document.getElementById("processedBy_gast").value,
                        scpt: document.querySelector('input[name="processedRadio_gast"]:checked')?.value || "",
                        srt: aRtimestamp, // These will now either be valid timestamps or null
                        spt: aPtimestamp,
                        brt: bRtimestamp,
                        bpt: bPtimestamp,
                        sprt: sRtimestamp,
                        sppt: sPtimestamp,
                        osrt: oRtimestamp,
                        ospt: oPtimestamp,
                        rsrt: rRtimestamp,
                        rspt: rPtimestamp,
                        psrt: pRtimestamp,
                        pspt: pPtimestamp,
                        bspb: document.getElementById("BprocessedBy_gast").value,
                        sspb: document.getElementById("SprocessedBy_gast").value,
                        ospb: document.getElementById("OprocessedBy_gast").value,
                        rltpb: document.getElementById("RLTprocessedBy_gast").value,
                        psspb: document.getElementById("PCprocessedBy_gast").value,
                        sef_ub: user,
                    },
                };
                return form1Data;
            });
        }
    } catch (error) {
        console.error(error);
    }
}

function validateForm2() {
    function getTumorSize(cancer_type) {
        function getTumorSzeIds(ct) {
            if (ct === "brst") return { p1: "tumorSizeL", p2: "tumorSizeW", p3: "tumorSizeH" };
            if (ct === "endm") return { p1: "tumorSizeL_endm", p2: "tumorSizeW_endm", p3: "tumorSizeH_endm" };
            if (ct === "ceix") return { p1: "tumorSizeL_ceix", p2: "tumorSizeW_ceix", p3: "tumorSizeH_ceix" };
            if (ct === "ovry") return { p1: "tumorSizeL_ovry", p2: "tumorSizeW_ovry", p3: "tumorSizeH_ovry" };
            if (ct === "hene") return { p1: "tumorSizeL_hene", p2: "tumorSizeW_hene", p3: "tumorSizeH_hene" };
            if (ct === "lung") return { p1: "tumorSizeL_lung", p2: "tumorSizeW_lung", p3: "tumorSizeH_lung" };
            if (ct === "anal") return { p1: "tumorSizeL_anal", p2: "tumorSizeW_anal", p3: "tumorSizeH_anal" };
            if (ct === "colo") return { p1: "tumorSizeL_colo", p2: "tumorSizeW_colo", p3: "tumorSizeH_colo" };
            if (ct === "rect") return { p1: "tumorSizeL_rect", p2: "tumorSizeW_rect", p3: "tumorSizeH_rect" };
            if (ct === "gast") return { p1: "tumorSizeL_gast", p2: "tumorSizeW_gast", p3: "tumorSizeH_gast" };
            if (ct === "esph") return { p1: "tumorSizeL_esph", p2: "tumorSizeW_esph", p3: "tumorSizeH_esph" };
        }
        const { p1, p2, p3 } = getTumorSzeIds(cancer_type);

        const tL = document.getElementById(p1).value;
        const tW = document.getElementById(p2).value;
        const tH = document.getElementById(p3).value;

        return `${tL}x${tW}x${tH}`;
    }

    function getAJCC(cancer_type) {
        function getAJCCIds(ct) {
            if (ct === "brst") return { p1: "AJCC1", p2: "AJCC2" };
            if (ct === "endm") return { p1: "FIGO1_endm", p2: "FIGO2_endm" };
            if (ct === "ceix") return { p1: "FIGO1_ceix", p2: "FIGO2_ceix" };
            if (ct === "ovry") return { p1: "FIGO1_ovry_2021", p2: "FIGO2_ovry_2021" };
            if (ct === "ovry1") return { p1: "FIGO1_ovry_2014", p2: "FIGO2_ovry_2014" };
            if (ct === "lung") return { p1: "FIGO1_lung", p2: "FIGO2_lung" };
        }
        const { p1, p2 } = getAJCCIds(cancer_type) || {};

        if (!p1 || !p2) {
            return "";
        }

        const ajcc1 = document.getElementById(p1)?.value || "";
        const ajcc2 = document.getElementById(p2)?.value || "";
        return `${ajcc1}${ajcc2}`;
    }

    function getCVSYM(cancer_type) {
        function getCVSYMIds(ct) {
            if (ct === "brst") return { p1: "cvSym", p2: "cmd" };
            if (ct === "endm") return { p1: "cvSym_endm", p2: "cmd_endm" };
            if (ct === "ceix") return { p1: "cvSym_ceix", p2: "cmd_ceix" };
            if (ct === "ovry") return { p1: "cvSym_ovry", p2: "cmd_ovry" };
            if (ct === "hene") return { p1: "cvSym_hene", p2: "cmd_hene" };
            if (ct === "lung") return { p1: "cvSym_lung", p2: "cmd_lung" };
            if (ct === "colo") return { p1: "cvSym_colo", p2: "cmd_colo" };
            if (ct === "rect") return { p1: "cvSym_rect", p2: "cmd_rect" };
            if (ct === "anal") return { p1: "cvSym_anal", p2: "cmd_anal" };
            if (ct === "gast") return { p1: "cvSym_gast", p2: "cmd_gast" };
            if (ct === "esph") return { p1: "cvSym_esph", p2: "cmd_esph" };
        }
        const { p1, p2 } = getCVSYMIds(cancer_type) || {};

        if (!p1 || !p2) {
            return [];
        }

        const dropdownContainer = document.getElementById(p1);
        if (!dropdownContainer) {
            return [];
        }

        const commandBlocks = dropdownContainer.getElementsByClassName(p2);

        const medResults = [];

        for (let i = 0; i < commandBlocks.length; i += 3) {
            const selectBlock = commandBlocks[i];
            const inputBlock = commandBlocks[i + 1];

            if (!selectBlock || !inputBlock) {
                continue;
            }

            const selectElement = selectBlock.querySelector("select");
            if (!selectElement) {
                continue;
            }

            const selectedOption = selectElement.value;

            if (selectedOption.toLowerCase() === "other") {
                const input1 = inputBlock.querySelector(".OtherInput1");
                const input2 = inputBlock.querySelector(".OtherInput2");
                medResults.push({
                    selectedOption,
                    textValue: {
                        input1: input1?.value || "",
                        input2: input2?.value || "",
                    },
                });
            } else {
                const textInput = inputBlock.querySelector("input");
                medResults.push({
                    selectedOption,
                    textValue: textInput?.value || "",
                });
            }
        }
        return medResults;
    }

    function getOvrypst() {
        const checkbox = document.querySelectorAll('input[name="histologicType_ovry"]:checked');
        const result = [];

        checkbox.forEach((cb) => {
            const targetId = cb.getAttribute("data-toggle-target");

            const subtypeEntry = { op: cb.value };
            if (targetId) {
                const input = document.getElementById(targetId);
                const detailText = input?.value.trim() || "";

                if (detailText) {
                    subtypeEntry.text = detailText;
                }
            }

            result.push(subtypeEntry);
        });

        return result;
    }

    function getOvrytst() {
        const checkbox = document.querySelectorAll(`input[name="tumorSite_ovry"]:checked`);
        const result = [];

        checkbox.forEach((cb) => {
            const label = document.querySelector(`label[for="${cb.id}"]`);
            let text = label ? label.innerText.trim() : "";

            // check if it has extra input (Other / Cannot be determined)
            const targetId = cb.getAttribute("data-toggle-target");

            if (targetId) {
                const input = document.getElementById(targetId);
                if (input && input.value.trim()) {
                    text = input.value.trim(); // override with typed value
                }
                result.push({
                    op: cb.value,
                    text: text,
                });
            } else {
                result.push({
                    op: cb.value,
                });
            }
        });

        return result;
    }

    function getOvryOt() {
        const checkbox = document.querySelectorAll(`input[name="ot_ovry"]:checked`);
        const result = [];

        checkbox.forEach((cb) => {
            const label = document.querySelector(`label[for="${cb.id}"]`);
            // option otOp14_ovry and otOp15_ovry add txt field
            const targetId = cb.getAttribute("data-toggle-target");
            let text = label ? label.innerText.trim() : "";

            if (targetId) {
                const input = document.getElementById(targetId);
                if (input && input.value.trim()) {
                    text = input.value.trim(); // override with typed value
                }
                result.push({
                    op: cb.value,
                    text: text,
                });
            } else {
                result.push({
                    op: cb.value,
                });
            }
        });

        return result;
    }

    function getOvryls() {
        const checkboxes = document.querySelectorAll(`input[name="LC_ovry"]:checked`);
        const result = [];

        checkboxes.forEach((cb) => {
            result.push(cb.value);
        });

        return result;
    }

    function getCeixtst() {
        const result = [];

        const checkboxes = document.querySelectorAll('input[name="tumorSite_ceix"]:checked');

        checkboxes.forEach((cb) => {
            if (cb.value === "O") {
                const val = document.getElementById("tumorOtherSpecify_ceix")?.value.trim();

                if (val) {
                    result.push({
                        op: cb.value,
                        text: val,
                    });
                } else {
                    result.push({
                        op: cb.value,
                    });
                }
            } else {
                result.push({
                    op: cb.value,
                });
            }
        });

        return result;
    }

    function getSubtypeCeix() {
        const result = [];

        const checkboxes = document.querySelectorAll('input[name="pSubtype_ceix"]:checked');

        checkboxes.forEach((cb) => {
            if (cb.value === "op21") {
                const val = document.getElementById("pSubtypeOther_ceix")?.value.trim();

                if (val) {
                    result.push({
                        op: cb.value,
                        text: val,
                    });
                } else {
                    result.push({
                        op: cb.value,
                    });
                }
            } else {
                result.push({
                    op: cb.value,
                });
            }
        });

        return result;
    }

    function getTumorSubType_hene() {
        const result = [];

        document.querySelectorAll('input[name="tumorSubType_hene"]:checked').forEach((cb) => {
            const otherInput = document.getElementById(`tumorSubType_${cb.value}_Oth_hene`);
            const item = {
                op: cb.value,
            };

            if (otherInput) {
                const val = otherInput.value.trim();

                if (val) {
                    item.text = val;
                }
            }

            result.push(item);
        });

        return result;
    }

    function getPSubType_hene() {
        const result = [];

        document.querySelectorAll('input[name="pSubType_hene"]:checked').forEach((cb) => {
            const otherInput = document.getElementById(`pSubType_${cb.value}_Oth_hene`);

            const item = {
                op: cb.value,
            };

            if (otherInput) {
                const val = otherInput.value.trim();
                if (val) {
                    item.text = val;
                }
            }

            result.push(item);
        });

        return result;
    }
    const cancer_type = document.getElementById("cancer_type").value;

    if (cancer_type === "brst") {
        const tumorSize = getTumorSize(cancer_type);
        const ajcc = getAJCC(cancer_type);
        const medResults = getCVSYM(cancer_type);

        const form2Data = {
            md: {
                fhc: document.querySelector('input[name="RadioFHabit"]:checked')?.value || "",
                fhcr: document.getElementById("familyRelation").value || "",
                fhct: document.getElementById("familyCancerType").value || "",
                fh: document.querySelector('input[name="RadioFdHabit"]:checked')?.value || "",
                hac: document.querySelector('input[name="RadioAlcoholHabit"]:checked')?.value || "",
                hs: document.querySelector('input[name="RadioSmokeHabit"]:checked')?.value || "",
                ec: document.querySelector('input[name="ECH"]:checked')?.value || "",
                cm: medResults,
                ffqc: document.getElementById("ffQcComments").value || "",
                ftr: document.getElementById("ffTissueRemarks").value || "",
                tst: document.querySelector('input[name="tumorSite"]:checked')?.value || "",
                tp: document.getElementById("tumorPercentage").value || "",
                ad: document.getElementById("ageAtDiagnosis").value || "",
                cs: document.getElementById("clinicalStage")?.value || "",
                ihcm: document.querySelector('input[name="IHC"]:checked')?.value || "",
                ihcd: document.getElementById("IHC_Description")?.value || "",
                gt: document.querySelector('input[name="GeneticT"]:checked')?.value || "",
                gtr: document.getElementById("gtr")?.value || "",
                gtd: document.getElementById("GT_Description")?.value || "",
                pst: document.getElementById("subtype").value || "",
                pstOt: document.getElementById("pstOt").value || "",
                gd: document.getElementById("sampleGrade")?.value || "",
                fc: document.querySelector('input[name="focal"]:checked')?.value || "",
                dcis: document.querySelector('input[name="dcis"]:checked')?.value || "",
                dcisgd: document.getElementById("dcisGrade")?.value || "",
                lvi: document.querySelector('input[name="LVI"]:checked')?.value || "",
                pni: document.querySelector('input[name="PNI"]:checked')?.value || "",
                ptnm: document.getElementById("pTNM")?.value || "",
                as: ajcc || "",
                nnt: document.getElementById("nodesTested").value || "",
                npn: document.getElementById("positiveNodes").value || "",
                tsz: tumorSize,
                sps: document.getElementById("sps").value || "",
                rcbs: document.getElementById("rcbScores").value || "",
                rcbc: document.getElementById("rcbClass").value || "",
                act: document.querySelector('input[name="ACT"]:checked')?.value || "",
                actdc: document.getElementById("actDrugCycles").value || "",
                actdls: document.getElementById("actDateLastCycle").value || "",
                rd: document.querySelector('input[name="RadioT"]:checked')?.value || "",
                rdd1: document.getElementById("rtDetails1").value || "",
                rdd2: document.getElementById("rtDetails2").value || "",
                rdd3: document.getElementById("rtDetails3").value || "",
                rtdls: document.getElementById("radiotherapyLastCycleDate").value || "",
                hrt: document.querySelector('input[name="horT"]:checked')?.value || "",
                hrtD: document.getElementById("hormone_Cycles").value || "",
                trt: document.querySelector('input[name="tarT"]:checked')?.value || "",
                trtD: document.getElementById("Tar_Cycles").value || "",
                mdu: user,
                ipba: document.querySelector('input[name="pbT"]:checked')?.value || "",
                ipbainfo: document.getElementById("PBInput")?.value || "",
            },
        };
        return form2Data;
    } else if (cancer_type === "endm") {
        const tumorSize = getTumorSize(cancer_type);
        const ajcc = getAJCC(cancer_type);
        const medResults = getCVSYM(cancer_type);
        const form2Data = {
            md: {
                fhc: document.querySelector('input[name="RadioFHabit_endm"]:checked')?.value || "",
                fhcr: document.getElementById("familyRelation_endm")?.value || "",
                fhct: document.getElementById("familyCancerType_endm")?.value || "",
                hoc: document.querySelector('input[name="RadioHisOfC_endm"]:checked')?.value || "",
                typ: document.getElementById("typ_endm")?.value || "",
                treat: document.getElementById("treatment_endm")?.value || "",
                fh: document.querySelector('input[name="RadioFdHabit_endm"]:checked')?.value || "",
                hac: document.querySelector('input[name="RadioAlcoholHabit_endm"]:checked')?.value || "",
                hs: document.querySelector('input[name="RadioSmokeHabit_endm"]:checked')?.value || "",
                ec: document.querySelector('input[name="ECH_endm"]:checked')?.value || "",
                cm: medResults,
                ffqc: document.getElementById("ffQcComments_endm")?.value || "",
                ftr: document.getElementById("ffTissueRemarks_endm")?.value || "",

                ad: document.getElementById("ageAtDiagnosis_endm")?.value || "",
                cs: document.getElementById("clinicalStage_endm")?.value || "",
                ihcm: document.querySelector('input[name="IHC_endm"]:checked')?.value || "",
                ihcd: document.getElementById("IHC_Description_endm")?.value || "",
                gt: document.querySelector('input[name="GeneticT_endm"]:checked')?.value || "",
                gtr: document.getElementById("gtr_endm")?.value || "",
                gtd: document.getElementById("GT_Description_endm")?.value || "",
                sint: document.querySelector('input[name="sint_endm"]:checked')?.value || "",
                sintOther: document.getElementById("sint_other_specify_endm")?.value || "",
                pst: document.getElementById("subtype_endm")?.value || "",
                pstOt: document.getElementById("pstOt_endm")?.value || "",
                gd: document.getElementById("sampleGrade_endm")?.value || "",
                gdOther: document.getElementById("sampleGradeDetails_endm")?.value || "",

                mInv: document.querySelector('input[name="mInv_endm"]:checked')?.value || "",
                dmInv: document.getElementById("depthMyometrialInvasion_endm")?.value || "",
                pmInv: document.getElementById("percentageMyometrialInvasion_endm")?.value || "",

                usi: document.querySelector('input[name="uterineSerosalInvolvement_endm"]:checked')?.value || "",
                usiEx: document.getElementById("uterineSerosalInvolvement_explain_endm")?.value || "",
                lusi: document.querySelector('input[name="lowerUterineSegmentInvolvement_endm"]:checked')?.value || "",
                melf: document.querySelector('input[name="melf_pattern_of_invasion_endm"]:checked')?.value || "",
                bcg: document.getElementById("back_endm")?.value || "",
                subInv: document.getElementById("sub_inv_endm")?.value || "",

                cer: document.getElementById("cer_endm")?.value || "",
                cerDetail: document.getElementById("cerDetails_endm")?.value || "",

                pcwi: document.querySelector('input[name="percentage_endm"]:checked')?.value || "",
                pcwiOther:
                    document.querySelector('input[name="percentage_endm"]:checked')?.value === "explain"
                        ? document.getElementById("percentageExplainDetails_endm")?.value || ""
                        : document.querySelector('input[name="percentage_endm"]:checked')?.value === "percentage"
                          ? document.getElementById("percentageDetails_endm")?.value || ""
                          : "",

                ot: document.getElementById("ot_endm")?.value || "",

                pafi: document.getElementById("pafi_endm")?.value || "",
                pafiD: document.getElementById("pafiDetails_endm")?.value || "",
                lvi: document.querySelector('input[name="LVI_endm"]:checked')?.value || "",
                lviOth: document.getElementById("lviOther_endm")?.value || "",
                numF: document.getElementById("numF_endm")?.value || "",
                msic: document.querySelector('input[name="msic_endm"]:checked')?.value || "",
                msicL: document.getElementById("msic_loc_endm")?.value || "",
                msicD: document.getElementById("msic_dlc_endm")?.value || "",
                msicI: document.getElementById("msic_involved_endm")?.value || "",
                ptnm: document.getElementById("pTNM_endm")?.value || "",
                as: ajcc || "",
                typND: document.getElementById("typND_endm")?.value || "",
                nnt: document.getElementById("nodesTested_endm")?.value || "",
                npn: document.getElementById("positivePelvicNodes_endm")?.value || "",
                pant: document.getElementById("paraAorticNodesTested_endm")?.value || "",
                ppan: document.getElementById("positiveParaAorticNodes_endm")?.value || "",
                tsz: tumorSize,
                sps: document.getElementById("sps_endm")?.value || "",

                act: document.querySelector('input[name="ACT_endm"]:checked')?.value || "",
                actdc: document.getElementById("actDrugCycles_endm")?.value || "",
                actdls: document.getElementById("actDateLastCycle_endm")?.value || "",
                rd: document.querySelector('input[name="RadioT_endm"]:checked')?.value || "",
                rdd1: document.getElementById("rtDetails1_endm")?.value || "",
                rdd2: document.getElementById("rtDetails2_endm")?.value || "",
                rdd3: document.getElementById("rtDetails3_endm")?.value || "",
                rtdls: document.getElementById("radiotherapyLastCycleDate_endm")?.value || "",
                bd: document.querySelector('input[name="brachyT_endm"]:checked')?.value || "",
                bdd1: document.getElementById("btDetails1_endm")?.value || "",
                btdls: document.getElementById("brachytherapyLastCycleDate_endm")?.value || "",
                hrt: document.querySelector('input[name="horT_endm"]:checked')?.value || "",
                hrtD: document.getElementById("hormone_Cycles_endm")?.value || "",
                trt: document.querySelector('input[name="tarT_endm"]:checked')?.value || "",
                trtD: document.getElementById("Tar_Cycles_endm")?.value || "",
                mdu: user,
                ipba: document.querySelector('input[name="pbT_endm"]:checked')?.value || "",
                ipbainfo: document.getElementById("PBInput_endm")?.value || "",
            },
        };

        return form2Data;
    } else if (cancer_type === "ceix") {
        const tumorSize = getTumorSize(cancer_type);
        const tstRes = getCeixtst();
        const pstres = getSubtypeCeix();
        const medResults = getCVSYM(cancer_type);
        const ajcc = getAJCC(cancer_type);

        const form2Data = {
            md: {
                fhc: document.querySelector('input[name="RadioFHabit_ceix"]:checked')?.value || "",
                fhcr: document.getElementById("familyRelation_ceix").value || "",
                fhct: document.getElementById("familyCancerType_ceix").value || "",

                aam: document.getElementById("ageAtMarriage_ceix").value || "",
                afc: document.getElementById("ageAtFirstCoitus_ceix").value || "",
                afb: document.getElementById("ageOfFirstChildbirth_ceix").value || "",

                fh: document.querySelector('input[name="RadioFdHabit_ceix"]:checked')?.value || "",
                hac: document.querySelector('input[name="RadioAlcoholHabit_ceix"]:checked')?.value || "",
                hs: document.querySelector('input[name="RadioSmokeHabit_ceix"]:checked')?.value || "",

                ec: document.querySelector('input[name="ECH_ceix"]:checked')?.value || "",
                cm: medResults,

                ffqc: document.getElementById("ffQcComments_ceix").value || "",
                ftr: document.getElementById("ffTissueRemarks_ceix").value || "",

                tst: tstRes,

                tp: document.getElementById("tumorPercentage_ceix").value || "",

                ad: document.getElementById("ageAtDiagnosis_ceix").value || "",
                cs: document.getElementById("clinicalStage_ceix")?.value || "",
                hrhpv: document.getElementById("HRHPV_ceix")?.value || "",

                ihcm: document.querySelector('input[name="IHC_ceix"]:checked')?.value || "",
                ihcd: document.getElementById("IHC_Description_ceix")?.value || "",

                gt: document.querySelector('input[name="GeneticT_ceix"]:checked')?.value || "",
                gtr: document.getElementById("gtr_ceix")?.value || "",
                gtd: document.getElementById("GT_Description_ceix")?.value || "",

                pst: pstres,

                gd: document.getElementById("sampleGrade_ceix")?.value || "",
                gdOther: document.getElementById("sampleGrade_specify_ceix")?.value || "",
                dsi: document.getElementById("dsi_ceix")?.value || "",
                spoi: document.querySelector('input[name="SPI_ceix"]:checked')?.value || "",
                ot: document.getElementById("ot_ceix")?.value || "",
                otOther: document.getElementById("ot_specify_ceix").value || "",
                lvi: document.querySelector('input[name="LVI_ceix"]:checked')?.value || "",
                msic: document.querySelector('input[name="msic_ceix"]:checked')?.value || "",
                msicL: document.getElementById("msic_loc_ceix")?.value || "",
                msicD: document.getElementById("msic_dlc_ceix")?.value || "",
                msicI: document.getElementById("msic_involved_ceix")?.value || "",
                ms: document.querySelector('input[name="ms_hsil_ais_ceix"]:checked')?.value || "",
                msL: document.getElementById("ms_hsil_ais_loc_ceix")?.value || "",
                msD: document.getElementById("ms_hsil_ais_dlc_ceix")?.value || "",
                msI: document.getElementById("ms_hsil_ais_involved_ceix")?.value || "",
                ptnm: document.getElementById("pTNM_ceix")?.value || "",
                as: ajcc,

                nnt: document.getElementById("nodesTested_ceix")?.value || "",
                npn: document.getElementById("positiveNodes_ceix")?.value || "",
                pant: document.getElementById("nodesTested_pa_ceix")?.value || "",
                ppan: document.getElementById("positiveNodes_pa_ceix")?.value || "",

                tsz: tumorSize,
                sps: document.getElementById("sps_ceix")?.value || "",

                act: document.querySelector('input[name="ACT_ceix"]:checked')?.value || "",
                actdc: document.getElementById("actDrugCycles_ceix").value || "",
                actdls: document.getElementById("actDateLastCycle_ceix").value || "",
                rd: document.querySelector('input[name="RadioT_ceix"]:checked')?.value || "",
                rdd1: document.getElementById("rtDetails1_ceix").value || "",
                rdd2: document.getElementById("rtDetails2_ceix").value || "",
                rdd3: document.getElementById("rtDetails3_ceix").value || "",
                rtdls: document.getElementById("radiotherapyLastCycleDate_ceix").value || "",
                trt: document.querySelector('input[name="tarT_ceix"]:checked')?.value || "",
                trtD: document.getElementById("Tar_Cycles_ceix").value || "",
                ipba: document.querySelector('input[name="pbT_ceix"]:checked')?.value || "",
                ipbainfo: document.getElementById("PBInput_ceix")?.value || "",
                mdu: user,
            },
        };

        return form2Data;
    } else if (cancer_type === "ovry") {
        const tumorSize = getTumorSize(cancer_type);
        const ajcc = getAJCC(cancer_type);
        const ajcc1 = getAJCC("ovry1");
        const medResults = getCVSYM(cancer_type);
        const tstRes = getOvrytst();
        const pstRes = getOvrypst();
        const otherRes = getOvryOt();
        const lsRes = getOvryls();

        const form2Data = {
            md: {
                bmi: document.getElementById("bmi_ovry").value || "",
                wad: document.getElementById("weightAtDiagnosis_ovry").value || "",
                loa: document.getElementById("lossOfAppetite_ovry").value || "",

                fhc: document.querySelector('input[name="RadioFHabit_ovry"]:checked')?.value || "",
                fhcr: document.getElementById("familyRelation_ovry").value || "",
                fhct: document.getElementById("familyCancerType_ovry").value || "",

                fh: document.querySelector('input[name="RadioFdHabit_ovry"]:checked')?.value || "",

                hac: document.querySelector('input[name="RadioAlcoholHabit_ovry"]:checked')?.value || "",
                hs: document.querySelector('input[name="RadioSmokeHabit_ovry"]:checked')?.value || "",

                ec: document.querySelector('input[name="ECH_ovry"]:checked')?.value || "",
                cm: medResults,

                ffqc: document.getElementById("ffQcComments_ovry").value || "",
                ftr: document.getElementById("ffTissueRemarks_ovry").value || "",

                tst: tstRes,

                tp: document.getElementById("tumorPercentage_ovry").value || "",
                ad: document.getElementById("ageAtDiagnosis_ovry").value || "",
                cs: document.getElementById("clinicalStage_ovry")?.value || "",

                ihcm: document.querySelector('input[name="IHC_ovry"]:checked')?.value || "",
                ihcd: document.getElementById("IHC_Description_ovry")?.value || "",

                gt: document.querySelector('input[name="GeneticT_ovry"]:checked')?.value || "",
                gtr: document.getElementById("gtr_ovry")?.value || "",
                gtrP: document.getElementById("gtrPositiveType_ovry")?.value || "",
                hrd: document.getElementById("hrd_ovry")?.value || "",
                brca: document.getElementById("brca_ngs_ovry")?.value || "",
                gtd: document.getElementById("GT_Description_ovry")?.value || "",

                si: document.getElementById("sInte_ovry")?.value || "",

                pst: pstRes,
                gd: document.getElementById("sampleGrade_ovry")?.value || "",
                gdOther: document.getElementById("sampleGradeExplain_ovry")?.value || "",

                osi: document.getElementById("osi_ovry")?.value || "",
                osiOth: document.getElementById("osiExplain_ovry")?.value || "",
                ftsi: document.getElementById("ftsi_ovry")?.value || "",
                ftsiOth: document.getElementById("ftsiExplain_ovry")?.value || "",
                ftstici: document.getElementById("ftstici_ovry")?.value || "",
                imp: document.getElementById("imp_ovry")?.value || "",
                impoth: document.getElementById("impExplain_ovry")?.value || "",

                ot: otherRes,

                lep: document.getElementById("lep_ovry")?.value || "",
                lepOth: document.getElementById("lepExplain_ovry")?.value || "",
                pafi: document.getElementById("pafi_ovry")?.value || "",
                pafiOth: document.getElementById("pafiExplain_ovry")?.value || "",
                pfi: document.getElementById("pfi_ovry")?.value || "",
                pfiOth: document.getElementById("pfiExplain_ovry")?.value || "",

                lvi: document.querySelector('input[name="LVI_ovry"]:checked')?.value || "",
                ptnm: document.getElementById("pTNM_ovry")?.value || "",

                ihcp53: document.getElementById("ihc_p53_ovry")?.value || "",
                biopsy: document.getElementById("biopsy_hpe_number_ovry")?.value || "",
                surHpe: document.getElementById("surgery_hpe_number_ovry")?.value || "",
                bish: document.getElementById("biopsy_date_ovry")?.value || "",
                surD: document.getElementById("surgery_date_ovry")?.value || "",

                // mra: document.querySelector('input[name="mutation_report_available_ovry"]:checked')?.value || "",
                bioS: document.getElementById("biopsy_site_ovry")?.value || "",
                bioD: document.getElementById("biopsy_diagnosis_ovry")?.value || "",
                as: ajcc || "",
                as1: ajcc1 || "",
                nnt: document.getElementById("nodesTested_ovry")?.value || "",
                npn: document.getElementById("positiveNodes_ovry")?.value || "",
                pant: document.getElementById("nodesTested_pa_ovry")?.value || "",
                ppan: document.getElementById("positiveNodes_pa_ovry")?.value || "",
                nrl: document.getElementById("NonRLN_ovry")?.value || "",

                sld: document.getElementById("largestDeposit_ovry")?.value || "",
                tsz: tumorSize,
                sps: document.getElementById("sps_ovry")?.value || "",

                act: document.querySelector('input[name="ACT_ovry"]:checked')?.value || "",
                actdc: document.getElementById("actDrugCycles_ovry")?.value || "",
                actdls: document.getElementById("actDateLastCycle_ovry")?.value || "",

                lc: lsRes,
                hipec: document.getElementById("hipecDrugCycles_ovry")?.value || "",
                hipecD: document.getElementById("hipecDateLastCycle_ovry")?.value || "",
                nipec: document.getElementById("nipecDrugCycles_ovry")?.value || "",
                nipecD: document.getElementById("nipecDateLastCycle_ovry")?.value || "",
                pidac: document.querySelector('input[name="PIDAC_ovry"]:checked')?.value || "",
                pidacD: document.getElementById("pidacDrugCycles_ovry")?.value || "",
                pci: document.getElementById("pciScore_ovry")?.value || "",

                rd: document.querySelector('input[name="RadioT_ovry"]:checked')?.value || "",

                rdd2: document.getElementById("rtDetails2_ovry")?.value || "",
                rdd3: document.getElementById("rtDetails3_ovry")?.value || "",
                rtdls: document.getElementById("radiotherapyLastCycleDate_ovry")?.value || "",
                hrt: document.querySelector('input[name="horT_ovry"]:checked')?.value || "",
                hrtD: document.getElementById("hormone_Cycles_ovry")?.value || "",
                trt: document.querySelector('input[name="tarT_ovry"]:checked')?.value || "",

                parp: document.querySelector('input[name="PARP_ovry"]:checked')?.value || "",
                parpdc: document.getElementById("parpDrugCycles_ovry")?.value || "",
                parpls: document.getElementById("parpDateLastCycle_ovry")?.value || "",

                trtD: document.getElementById("Tar_Cycles_ovry")?.value || "",
                ipba: document.querySelector('input[name="pbT_ovry"]:checked')?.value || "",
                ipbainfo: document.getElementById("PBInput_ovry")?.value || "",
                mdu: user,
            },
        };

        return form2Data;
    } else if (cancer_type === "hene") {
        const tumorSize = getTumorSize(cancer_type);
        const medResults = getCVSYM(cancer_type);

        const smsts = document.getElementById("smsts_hene")?.value || "";
        const smstsOth = smsts === "op4" || smsts === "op3" ? document.getElementById("smsts_text_hene")?.value || "" : "";
        let smsts1 = "";
        let smsts1Oth = "";
        let smsts2 = "";
        let smsts2Oth = "";
        let smsts3 = "";
        let smsts3Oth = "";
        if (smsts === "op1") {
            smsts1 = document.querySelector('input[name="smsts_op1_hene"]:checked')?.value || "";
            smsts1Oth =
                smsts1 === "op1"
                    ? document.getElementById("smsts_op1_op1_text_hene")?.value || ""
                    : smsts1 === "op2"
                      ? document.getElementById("smsts_op1_op2_text_hene")?.value || ""
                      : smsts1 === "op4"
                        ? document.getElementById("smsts_op1_op4_text_hene")?.value || ""
                        : smsts1 === "op5"
                          ? document.getElementById("smsts_op1_op5_text_hene")?.value || ""
                          : "";

            smsts2 = document.querySelector('input[name="smsts_op1_2_hene"]:checked')?.value || "";
            smsts2Oth = smsts2 === "op1" ? document.getElementById("smsts_op1_2_op1_text_hene")?.value || "" : smsts2 === "op2" ? document.getElementById("smsts_op1_2_op2_text_hene")?.value || "" : "";
        } else if (smsts === "op2") {
            smsts3 = document.querySelector('input[name="smsts_op2_1_hene"]:checked')?.value || "";
            smsts3Oth = smsts3 === "op1" ? document.getElementById("smsts_op2_1_op1_text_hene")?.value || "" : smsts3 === "op2" ? document.getElementById("smsts_op2_1_op2_text_hene")?.value || "" : "";
        }

        const msts = document.getElementById("msts_hene")?.value || "";
        const mstsOth = msts === "op4" || msts === "op5" ? document.getElementById("msts_text_hene")?.value || "" : "";
        let msts1 = "";
        let msts1Oth = "";
        let msts2 = "";
        let msts2Oth = "";
        if (msts === "op2") {
            msts1 = document.querySelector('input[name="msts_op2_hene"]:checked')?.value || "";
            msts1Oth =
                msts1 === "op1"
                    ? document.getElementById("msts_op2_op1_text_hene")?.value || ""
                    : msts1 === "op2"
                      ? document.getElementById("msts_op2_op2_text_hene")?.value || ""
                      : msts1 === "op4"
                        ? document.getElementById("msts_op2_op4_text_hene")?.value || ""
                        : msts1 === "op5"
                          ? document.getElementById("msts_op2_op5_text_hene")?.value || ""
                          : "";
        } else if (msts === "op3") {
            msts2 = document.querySelector('input[name="msts_op3_hene"]:checked')?.value || "";
            msts2Oth = msts2 === "op1" ? document.getElementById("msts_op3_1_op1_text_hene")?.value || "" : msts2 === "op2" ? document.getElementById("msts_op3_1_op2_text_hene")?.value || "" : "";
        }

        const tbsts = document.getElementById("tbmsts_hene")?.value || "";
        const tbstsOth = tbsts === "op4" || tbsts === "op3" ? document.getElementById("tbmsts_text_hene")?.value || "" : "";
        let tbsts1 = "";
        let tbsts1Oth = "";
        let tbsts2 = "";
        let tbsts2Oth = "";
        if (tbsts === "op1") {
            tbsts1 = document.querySelector('input[name="tbmsts_op1_hene"]:checked')?.value || "";
            tbsts1Oth =
                tbsts1 === "op1"
                    ? document.getElementById("tbmsts_op1_op1_text_hene")?.value || ""
                    : tbsts1 === "op2"
                      ? document.getElementById("tbmsts_op1_op2_text_hene")?.value || ""
                      : tbsts1 === "op3"
                        ? document.getElementById("tbmsts_op1_op3_text_hene")?.value || ""
                        : tbsts1 === "op5"
                          ? document.getElementById("tbmsts_op1_op5_text_hene")?.value || ""
                          : tbsts1 === "op6"
                            ? document.getElementById("tbmsts_op1_op6_text_hene")?.value || ""
                            : "";
        } else if (tbsts === "op2") {
            tbsts2 = document.querySelector('input[name="tbmsts_op2_1_hene"]:checked')?.value || "";
            tbsts2Oth = tbsts2 === "op1" ? document.getElementById("tbmsts_op2_1_op1_text_hene")?.value || "" : tbsts2 === "op2" ? document.getElementById("tbmsts_op2_1_op2_text_hene")?.value || "" : "";
        }

        const tbstsN = document.getElementById("tbmstsN_hene")?.value || "";
        const tbstsNOth = tbstsN === "op4" || tbstsN === "op5" ? document.getElementById("tbmstsN_text_hene")?.value || "" : "";
        let tbstsN1 = "";
        let tbstsN1Oth = "";
        let tbstsN2 = "";
        let tbstsN2Oth = "";

        if (tbstsN === "op2") {
            tbstsN1 = document.querySelector('input[name="tbmstsN_op2_hene"]:checked')?.value || "";
            tbstsN1Oth =
                tbstsN1 === "op1"
                    ? document.getElementById("tbmstsN_op2_op1_text_hene")?.value || ""
                    : tbstsN1 === "op2"
                      ? document.getElementById("tbmstsN_op2_op2_text_hene")?.value || ""
                      : tbstsN1 === "op3"
                        ? document.getElementById("tbmstsN_op2_op3_text_hene")?.value || ""
                        : tbstsN1 === "op5"
                          ? document.getElementById("tbmstsN_op2_op5_text_hene")?.value || ""
                          : tbstsN1 === "op6"
                            ? document.getElementById("tbmstsN_op2_op6_text_hene")?.value || ""
                            : "";
        } else if (tbstsN === "op3") {
            tbstsN2 = document.querySelector('input[name="tbmstsN_op3_1_hene"]:checked')?.value || "";
            tbstsN2Oth = tbstsN2 === "op1" ? document.getElementById("tbmstsN_op3_1_op1_text_hene")?.value || "" : tbstsN2 === "op2" ? document.getElementById("tbmstsN_op3_1_op2_text_hene")?.value || "" : "";
        }
        const pt = document.getElementById("pType_hene").value || "";
        let atyp = [];
        let mcpt1 = [];
        let psc1 = "";
        let psc1Oth = "";
        let psc2 = "";
        let psc2Oth = "";
        let ppc = "";
        let ppcOth = "";
        let pcc = "";
        let pccOth = "";

        if (pt === "op31") {
            document.querySelectorAll('input[name="atyp_hene"]:checked')?.forEach((cb) => {
                const item = {
                    op: cb.value,
                };

                atyp.push(item);
            });

            document.querySelectorAll('input[name="mcpt1_hene"]:checked')?.forEach((cb) => {
                const item = {
                    op: cb.value,
                };
                if (cb.value === "op6") {
                    item.text = document.getElementById("mcpt1_op6_Oth_hene")?.value || "";
                }
                mcpt1.push(item);
            });
        } else if (pt === "op32" || pt === "op33") {
            psc1 = document.querySelector('input[name="psc1_hene"]:checked')?.value || "";
            psc1Oth = psc1 === "op1" ? document.getElementById("psc1_op1_Oth_hene")?.value || "" : psc1 === "op2" ? document.getElementById("psc1_op2_Oth_hene")?.value || "" : psc1 === "op3" ? document.getElementById("psc1_op3_Oth_hene")?.value || "" : "";
        } else if (pt === "op34") {
            psc2 = document.querySelector('input[name="psc2_hene"]:checked')?.value || "";
            psc2Oth = psc2 === "op1" ? document.getElementById("psc2_op1_Oth_hene")?.value || "" : psc2 === "op2" ? document.getElementById("psc2_op2_Oth_hene")?.value || "" : psc2 === "op3" ? document.getElementById("psc2_op3_Oth_hene")?.value || "" : "";
        } else if (pt === "op35" || pt === "op36" || pt === "op37" || pt === "op38") {
            ppc = document.querySelector('input[name="ppc_hene"]:checked')?.value || "";
            ppcOth = ppc === "op1" ? document.getElementById("ppc_op1_Oth_hene")?.value || "" : ppc === "op2" ? document.getElementById("ppc_op2_Oth_hene")?.value || "" : ppc === "op3" ? document.getElementById("ppc_op3_Oth_hene")?.value || "" : "";
            pcc = document.querySelector('input[name="pcc_hene"]:checked')?.value || "";
            pccOth = pcc === "op1" ? document.getElementById("pcc_op1_Oth_hene")?.value || "" : pcc === "op2" ? document.getElementById("pcc_op2_Oth_hene")?.value || "" : pcc === "op3" ? document.getElementById("pcc_op3_Oth_hene")?.value || "" : "";
        }
        const ttyp = document.getElementById("tumorType_hene")?.value || "";
        const tst = document.getElementById("tumorSite_hene")?.value || "";
        const tsub = tst === "op30" ? document.getElementById("tumorSite_minor_hene")?.value || "" : ["op17", "op18", "op19", "op27", "op28", "op29"].includes(tst) ? document.getElementById("tumorType_Oth_hene")?.value || "" : getTumorSubType_hene();

        const form2Data = {
            md: {
                ttyp,
                tst,
                tsub,
                hpv: document.querySelector('input[name="HPV_sts_hene"]:checked')?.value || "",
                fhc: document.querySelector('input[name="RadioFHabit_hene"]:checked')?.value || "",
                fhcr: document.getElementById("familyRelation_hene").value || "",
                fhct: document.getElementById("familyCancerType_hene").value || "",
                fh: document.querySelector('input[name="RadioFdHabit_hene"]:checked')?.value || "",
                hac: document.querySelector('input[name="RadioAlcoholHabit_hene"]:checked')?.value || "",
                hs: document.querySelector('input[name="RadioSmokeHabit_hene"]:checked')?.value || "",
                htc: document.querySelector('input[name="tobaccoChewing_hene"]:checked')?.value || "",
                ec: document.querySelector('input[name="ECH_hene"]:checked')?.value || "",
                cm: medResults,
                ffqc: document.getElementById("ffQcComments_hene").value || "",
                ftr: document.getElementById("ffTissueRemarks_hene").value || "",
                tlt: document.querySelector('input[name="tumorLat_hene"]:checked')?.value || "",
                tp: document.getElementById("tumorPercentage_hene").value || "",
                ad: document.getElementById("ageAtDiagnosis_hene").value || "",
                cs: document.getElementById("clinicalStage_hene")?.value || "",
                ihcm: document.querySelector('input[name="IHC_Status_hene"]:checked')?.value || "",
                ihcd: document.getElementById("IHC_Description_hene")?.value || "",
                p16: document.querySelector('input[name="p16_hene"]:checked')?.value || "",
                pdl1: document.getElementById("pdl1_hene")?.value || "",
                gt: document.querySelector('input[name="GeneticT_hene"]:checked')?.value || "",
                gtr: document.getElementById("gtr_hene")?.value || "",
                gtd: document.getElementById("GT_Description_hene")?.value || "",
                mps: document.querySelector('input[name="mps_hene"]:checked')?.value || "",

                pt,
                ptOth: document.getElementById("pType_Oth_hene").value || "",
                pst: getPSubType_hene(),
                atyp,
                mcpt1,
                psc1,
                psc1Oth,
                psc2,
                psc2Oth,
                ppc,
                ppcOth,
                pcc,
                pccOth,
                pgd: document.getElementById("histGrade_hene")?.value || "",
                pgdOth: document.getElementById("histGrade_specify_hene")?.value || "",
                gibp: document.getElementById("gradeIBP_hene")?.value || "",
                fc: document.querySelector('input[name="focal_hene"]:checked')?.value || "",
                tdoi: document.querySelector('input[name="tdoi_hene"]:checked')?.value || "",
                tdoiOth:
                    document.querySelector('input[name="tdoi_hene"]:checked')?.value === "app" ? document.getElementById("tdoi_value_hene")?.value || "" : document.querySelector('input[name="tdoi_hene"]:checked')?.value === "cbd" ? document.getElementById("tdoi_cbd_text_hene")?.value || "" : "",
                te: document.getElementById("tE_hene")?.value || "",
                pTNM: document.getElementById("pTNM_hene")?.value || "",
                mte1: document.getElementById("mte1_hene")?.value || "",

                mte2: document.getElementById("mte2_hene")?.value || "",
                mteOth: document.getElementById("mte_hene_other")?.value || "",
                lvi: document.querySelector('input[name="LVI_hene"]:checked')?.value || "",
                lviOth: document.getElementById("lvicd_cbd_hene")?.value || "",
                pni: document.querySelector('input[name="PNI_hene"]:checked')?.value || "",
                pniOth: document.getElementById("PNIcd_cbd_hene")?.value || "",
                etpi: document.querySelector('input[name="extentTypePNI_hene"]:checked')?.value || "",
                trE: document.querySelector('input[name="tExt_hene"]:checked')?.value || "",
                trEOth: document.getElementById("tExt_cbd_text_hene")?.value || "",
                suB: document.querySelector('input[name="subExt_hene"]:checked')?.value || "",
                suBOth: document.getElementById("subExt_cbd_text_hene")?.value || "",
                wpoi: document.querySelector('input[name="WPOI_hene"]:checked')?.value || "",
                smsts,
                smstsOth,
                smsts1,
                smsts1Oth,
                smsts2,
                smsts2Oth,
                smsts3,
                smsts3Oth,
                msts,
                mstsOth,
                msts1,
                msts1Oth,
                msts2,
                msts2Oth,
                tbsts,
                tbstsOth,
                tbsts1,
                tbsts1Oth,
                tbsts2,
                tbsts2Oth,
                tbstsN,
                tbstsNOth,
                tbstsN1,
                tbstsN1Oth,
                tbstsN2,
                tbstsN2Oth,
                bm: document.getElementById("bm_hene")?.value || "",
                addF: document.getElementById("af_hene")?.value || "",
                mC: document.querySelector('input[name="mC_hene"]:checked')?.value || "",
                rlnS: document.querySelector('input[name="rlnsts_hene"]:checked')?.value || "",
                nnt: document.getElementById("nodesTested_hene").value || "",
                npn: document.getElementById("positiveNodes_hene").value || "",
                nsT: document.getElementById("nodalSite_hene").value || "",
                llnT: document.querySelector('input[name="llnT_hene"]:checked')?.value || "",
                slnT: document.getElementById("nodeSize_hene").value || "",
                ene: document.querySelector('input[name="ENE_hene"]:checked')?.value || "",
                disM: document.getElementById("disM_hene").value || "",
                tsz: tumorSize,
                sps: document.getElementById("sps_hene").value || "",
                act: document.querySelector('input[name="ACT_hene"]:checked')?.value || "",
                actdc: document.getElementById("actDrugCycles_hene").value || "",
                actdls: document.getElementById("actDateLastCycle_hene").value || "",
                rd: document.querySelector('input[name="RadioT_hene"]:checked')?.value || "",
                rdd1: document.getElementById("rtDetails1_hene").value || "",
                rdd2: document.getElementById("rtDetails2_hene").value || "",
                rdd3: document.getElementById("rtDetails3_hene").value || "",
                rtdls: document.getElementById("radiotherapyLastCycleDate_hene").value || "",
                trt: document.querySelector('input[name="tarT_hene"]:checked')?.value || "",
                trtD: document.getElementById("Tar_Cycles_hene").value || "",
                ipba: document.querySelector('input[name="pbT_hene"]:checked')?.value || "",
                ipbainfo: document.getElementById("PBInput_hene")?.value || "",
                mdu: user,
            },
        };
        return form2Data;
    } else if (cancer_type === "lung") {
        const tumorSize = getTumorSize(cancer_type);
        const ajcc = getAJCC(cancer_type);
        const medResults = getCVSYM(cancer_type);
        const mmrihc = document.querySelector('input[name="MMRIHC_lung"]:checked')?.value || "";

        const mmrihcL = mmrihc === "los" ? Array.from(document.querySelectorAll('input[name="MMRIHCL_lung"]:checked')).map((el) => el.value) : [];

        const mmrihcLOth = mmrihcL.includes("op1") ? document.getElementById("MMRIHCL_op1_desc_lung")?.value || "" : "";

        const form2Data = {
            md: {
                fhc: document.querySelector('input[name="RadioFHabit_lung"]:checked')?.value || "",
                fhcr: document.getElementById("familyRelation_lung").value || "",
                fhct: document.getElementById("familyCancerType_lung").value || "",
                fh: document.querySelector('input[name="RadioFdHabit_lung"]:checked')?.value || "",
                hac: document.querySelector('input[name="RadioAlcoholHabit_lung"]:checked')?.value || "",
                hs: document.querySelector('input[name="RadioSmokeHabit_lung"]:checked')?.value || "",
                ec: document.querySelector('input[name="ECH_lung"]:checked')?.value || "",
                cm: medResults,
                ffqc: document.getElementById("ffQcComments_lung").value || "",
                ftr: document.getElementById("ffTissueRemarks_lung").value || "",
                tst: document.getElementById("tumorSite_lung")?.value || "",
                tsub: document.getElementById("tumorSubSite_lung")?.value || "",
                tlat: document.querySelector('input[name="tumorLat_lung"]:checked')?.value || "",
                tp: document.getElementById("tumorPercentage_lung").value || "",
                ad: document.getElementById("ageAtDiagnosis_lung").value || "",
                cs: document.getElementById("clinicalStage_lung")?.value || "",
                ihcm: document.querySelector('input[name="IHC_Status_lung"]:checked')?.value || "",
                ihcd: document.getElementById("IHC_Description_lung")?.value || "",
                pdl1: document.getElementById("pdl1_lung")?.value || "",
                mmrihc: mmrihc,
                mmrihcL: mmrihcL,
                mmrihcLOth: mmrihcLOth,
                gt: document.querySelector('input[name="GeneticT_lung"]:checked')?.value || "",
                gtr: document.getElementById("gtr_lung")?.value || "",
                gtd: document.getElementById("GT_Description_lung")?.value || "",
                pt: document.getElementById("pType_lung")?.value || "",
                ptOth: document.getElementById("pType_Oth_lung")?.value || "",
                pleC: document.getElementById("pleC_lung")?.value || "",
                pleCOth: document.getElementById("pleC_specify_lung")?.value || "",
                pFAC: document.getElementById("pFAC_lung")?.value || "",
                pPMSC: document.getElementById("pPMSC_lung")?.value || "",
                pNCCC: document.getElementById("pNCCC_lung")?.value || "",
                pNCCCS: document.getElementById("pNCCC_S_lung")?.value || "",
                pSC: document.getElementById("pSC_lung")?.value || "",
                pSCS: document.getElementById("pSC_S_lung")?.value || "",
                pPat: document.getElementById("pPat_lung")?.value || "",
                pPatOth: document.getElementById("pPat_Oth_lung")?.value || "",
                grade: document.getElementById("grade_lung")?.value || "",
                gradeOth: document.getElementById("grade_Oth_lung")?.value || "",
                stas: document.getElementById("stas_lung")?.value || "",
                foc: document.getElementById("foc_lung")?.value || "",
                vpi: document.getElementById("VPI_lung")?.value || "",
                vpiOth: document.getElementById("VPI_Oth_lung")?.value || "",
                di: document.getElementById("DIOther_lung")?.value || "",
                diOth: document.getElementById("DIOther_Oth_lung")?.value || "",
                lvi: document.getElementById("LVI_lung")?.value || "",
                lviOth: document.getElementById("LVI_Oth_lung")?.value || "",
                lviP: document.getElementById("LVI_P_lung")?.value || "",
                lviPOth: document.getElementById("LVI_P_Oth_lung")?.value || "",
                smsts: document.getElementById("smsts_lung")?.value || "",
                smstsOth: document.getElementById("smsts_text_lung")?.value || "",
                cmin: document.getElementById("cmim_lung")?.value || "",
                dITCM: document.getElementById("dITCM_lung")?.value || "",
                mInvT: document.getElementById("mInvT_lung")?.value || "",
                smstsN: document.getElementById("smstsN_lung")?.value || "",
                smstsNOth: document.getElementById("smstsN_text_lung")?.value || "",
                mC: document.querySelector('input[name="mC_lung"]:checked')?.value || "",
                pTNM: document.getElementById("pTNM_lung").value || "",
                as: ajcc || "",
                addF: document.getElementById("addF_lung").value || "",
                rlnsts: document.querySelector('input[name="rlnsts_lung"]:checked')?.value || "",
                rlnstsOth: document.getElementById("rlnsts_oth_lung").value || "",
                nnt: document.getElementById("nodesTested_lung").value || "",
                npn: document.getElementById("positiveNodes_lung").value || "",
                sizeLNMD: document.getElementById("sizeLNMD_lung").value || "",
                ene: document.querySelector('input[name="ENE_lung"]:checked')?.value || "",
                disM: document.getElementById("disM_lung").value || "",
                invTS: document.getElementById("invTS_lung").value || "",
                tTS: document.getElementById("totalTS_lung").value || "",
                sSc: document.getElementById("sSC_lung").value || "",
                tsz: tumorSize,
                sps: document.getElementById("sps_lung").value || "",
                act: document.querySelector('input[name="ACT_lung"]:checked')?.value || "",
                actdc: document.getElementById("actDrugCycles_lung").value || "",
                actdls: document.getElementById("actDateLastCycle_lung").value || "",
                rd: document.querySelector('input[name="RadioT_lung"]:checked')?.value || "",
                rdd1: document.getElementById("rtDetails1_lung").value || "",
                rdd2: document.getElementById("rtDetails2_lung").value || "",
                rdd3: document.getElementById("rtDetails3_lung").value || "",
                rtdls: document.getElementById("radiotherapyLastCycleDate_lung").value || "",
                hrt: document.querySelector('input[name="horT_lung"]:checked')?.value || "",
                hrtD: document.getElementById("hormone_Cycles_lung").value || "",
                trt: document.querySelector('input[name="tarT_lung"]:checked')?.value || "",
                trtD: document.getElementById("Tar_Cycles_lung").value || "",
                mdu: user,
                ipba: document.querySelector('input[name="pbT_lung"]:checked')?.value || "",
                ipbainfo: document.getElementById("PBInput_lung")?.value || "",
            },
        };
        return form2Data;
    } else if (cancer_type === "gast") {
        const tumorSize = getTumorSize(cancer_type);
        const medResults = getCVSYM(cancer_type);
        const cMIC = document.querySelector('input[name="cMIC_op1_gast"]:checked')?.value || "";
        let cmICOth = "";
        if (cMIC === "op1") cmICOth = document.getElementById("cMIC_op1_op1_text_gast")?.value || "";
        if (cMIC === "op2") cmICOth = document.getElementById("cMIC_op1_op2_text_gast")?.value || "";
        if (cMIC === "op3") cmICOth = document.getElementById("cMIC_op1_op3_text_gast")?.value || "";
        if (cMIC === "op4") cmICOth = document.getElementById("cMIC_op1_op4_text_gast")?.value || "";
        if (cMIC === "op5") cmICOth = document.getElementById("cMIC_op1_op5_text_gast")?.value || "";
        if (cMIC === "op6") cmICOth = document.getElementById("cMIC_op1_op6_text_gast")?.value || "";
        if (cMIC === "op7") cmICOth = document.getElementById("cMIC_op1_op7_text_gast")?.value || "";

        const dITCSM = document.querySelector('input[name="dITCSM_op1_gast"]:checked')?.value || "";
        let dITCSMOth = "";
        if (dITCSM === "op1") dITCSMOth = document.getElementById("dITCSM_op1_op1_text_gast")?.value || "";
        if (dITCSM === "op2") dITCSMOth = document.getElementById("dITCSM_op1_op2_text_gast")?.value || "";
        if (dITCSM === "op4") dITCSMOth = document.getElementById("dITCSM_op1_op4_text_gast")?.value || "";
        if (dITCSM === "op5") dITCSMOth = document.getElementById("dITCSM_op1_op5_text_gast")?.value || "";
        if (dITCSM === "op8") dITCSMOth = document.getElementById("dITCSM_op1_op8_text_gast")?.value || "";
        if (dITCSM === "op9") dITCSMOth = document.getElementById("dITCSM_op1_op9_text_gast")?.value || "";

        const smIIT = document.querySelector('input[name="smIIT_gast"]:checked')?.value || "";
        let sMIITOth = "";
        if (smIIT === "op1") sMIITOth = document.getElementById("smIIT_op1_text_gast")?.value || "";
        if (smIIT === "op2") sMIITOth = document.getElementById("smIIT_op2_text_gast")?.value || "";
        if (smIIT === "op3") sMIITOth = document.getElementById("smIIT_op3_text_gast")?.value || "";
        if (smIIT === "op4") sMIITOth = document.getElementById("smIIT_op4_text_gast")?.value || "";
        if (smIIT === "op5") sMIITOth = document.getElementById("smIIT_op5_text_gast")?.value || "";
        if (smIIT === "op6") sMIITOth = document.getElementById("smIIT_op6_text_gast")?.value || "";
        if (smIIT === "op7") sMIITOth = document.getElementById("smIIT_op7_text_gast")?.value || "";
        const mststDIM = document.getElementById("mststDIM_gast")?.value || "";
        const mststDIMOth = document.getElementById("mststDIM_text_gast")?.value || "";
        const mststDIMAdd = [];

        const dimMap = {
            op2: "mILGSD",
            op3: "mIHGSD",
            op4: "mILGGD",
            op5: "mIHGGD",
            op6: "mIIM",
        };

        const prefix = dimMap[mststDIM];

        if (prefix) {
            document.querySelectorAll(`input[name="${prefix}_gast"]:checked`).forEach((cb) => {
                const item = {
                    op: cb.value,
                };

                const otherInput = document.getElementById(`${prefix}_${cb.value}_text_gast`);
                const val = otherInput?.value.trim();

                if (val) {
                    item.text = val;
                }

                mststDIMAdd.push(item);
            });
        }
        const tst = document.getElementById("tumor_gast")?.value || "";
        let tstOth = "";
        let tsub = "";
        if (["op1", "op5", "op6"].includes(tst)) {
            tstOth = document.getElementById("tumor_Oth_gast").value || "";
        } else if (["op3", "op4"].includes(tst)) {
            tsub = document.getElementById("tumorSubSite_op3_op4_gast").value || "";
        } else if (["op2"].includes(tst)) {
            tsub = document.getElementById("tumorSubSite_op2_gast").value || "";
        }
        const mmrihc = document.querySelector('input[name="MMRIHC_gast"]:checked')?.value || "";

        const mmrihcL = mmrihc === "los" ? Array.from(document.querySelectorAll('input[name="MMRIHCL_gast"]:checked')).map((el) => el.value) : [];

        const mmrihcLOth = mmrihcL.includes("op1") ? document.getElementById("MMRIHCL_op1_desc_gast")?.value || "" : "";
        const form2Data = {
            md: {
                fhc: document.querySelector('input[name="RadioFHabit_gast"]:checked')?.value || "",
                fhcr: document.getElementById("familyRelation_gast").value || "",
                fhct: document.getElementById("familyCancerType_gast").value || "",
                fh: document.querySelector('input[name="RadioFdHabit_gast"]:checked')?.value || "",
                hac: document.querySelector('input[name="RadioAlcoholHabit_gast"]:checked')?.value || "",
                hs: document.querySelector('input[name="RadioSmokeHabit_gast"]:checked')?.value || "",
                ec: document.querySelector('input[name="ECH_gast"]:checked')?.value || "",
                cm: medResults,
                ffqc: document.getElementById("ffQcComments_gast").value || "",
                ftr: document.getElementById("ffTissueRemarks_gast").value || "",
                tst,
                tstOth,
                tsub,
                tp: document.getElementById("tumorPercentage_gast").value || "",
                ad: document.getElementById("ageAtDiagnosis_gast").value || "",
                cs: document.getElementById("clinicalStage_gast")?.value || "",
                ihcm: document.querySelector('input[name="IHC_gast"]:checked')?.value || "",
                ihcd: document.getElementById("IHC_Description_gast")?.value || "",
                pdl1: document.getElementById("pdl1_gast")?.value || "",
                mmrihc: mmrihc,
                mmrihcL: mmrihcL,
                mmrihcLOth: mmrihcLOth,
                gt: document.querySelector('input[name="GeneticT_gast"]:checked')?.value || "",
                gtr: document.getElementById("gtr_gast")?.value || "",
                gtd: document.getElementById("GT_Description_gast")?.value || "",
                disTCEJ: document.getElementById("disTCEJ_gast")?.value || "",
                disTCEJOth: document.getElementById("disTCEJ_Oth_gast")?.value || "",
                pt: document.getElementById("pType_gast").value || "",
                ptOth: document.getElementById("pType_Oth_gast").value || "",
                pst: document.getElementById("subType_gast").value || "",
                gd: document.getElementById("sampleGrade_gast")?.value || "",
                gdOth: document.getElementById("sampleGrade_Oth_gast")?.value || "",
                // tEESPH: document.getElementById("tEESPH_gast")?.value || "",
                // tEESPHOth: document.getElementById("tEESPH_Oth_gast")?.value || "",
                tEEGAS: document.getElementById("tEEGAS_gast")?.value || "",
                tEEGASOth: document.getElementById("tEEGAS_Oth_gast")?.value || "",

                lvi: document.querySelector('input[name="LVI_gast"]:checked')?.value || "",
                lviOth: document.querySelector('input[name="LVI_gast"]:checked')?.value ? (document.querySelector('input[name="LVI_gast"]:checked')?.value === "op3" ? document.getElementById("lviCannot_Oth_gast")?.value || "" : "") : "",
                pni: document.querySelector('input[name="PNI_gast"]:checked')?.value || "",
                pniOth: document.querySelector('input[name="PNI_gast"]:checked')?.value ? (document.querySelector('input[name="PNI_gast"]:checked')?.value === "op3" ? document.getElementById("PNICannot_Oth_gast")?.value || "" : "") : "",
                smsts: document.getElementById("smsts_gast")?.value || "",
                smstsOth: document.getElementById("smsts_text_gast")?.value || "",
                cMIC,
                cmICOth,
                dITCSM,
                dITCSMOth,
                smIIT,
                sMIITOth,
                mststDIM,
                mststDIMOth,
                mststDIMAdd,
                ptnm: document.getElementById("pTNM_gast")?.value || "",
                rlnsts: document.querySelector('input[name="rlnsts_gast"]:checked')?.value || "",
                nnt: document.getElementById("nodesTested_gast").value || "",
                npn: document.getElementById("positiveNodes_gast").value || "",
                af: document.getElementById("af_gast").value || "",
                tsz: tumorSize,
                sps: document.getElementById("sps_gast").value || "",

                act: document.querySelector('input[name="ACT_gast"]:checked')?.value || "",
                actdc: document.getElementById("actDrugCycles_gast").value || "",
                actdls: document.getElementById("actDateLastCycle_gast").value || "",
                rd: document.querySelector('input[name="RadioT_gast"]:checked')?.value || "",
                rdd1: document.getElementById("rtDetails1_gast").value || "",
                rdd2: document.getElementById("rtDetails2_gast").value || "",
                rdd3: document.getElementById("rtDetails3_gast").value || "",
                rtdls: document.getElementById("radiotherapyLastCycleDate_gast").value || "",
                trt: document.querySelector('input[name="tarT_gast"]:checked')?.value || "",
                trtD: document.getElementById("Tar_Cycles_gast").value || "",
                mdu: user,
                ipba: document.querySelector('input[name="pbT_gast"]:checked')?.value || "",
                ipbainfo: document.getElementById("PBInput_gast")?.value || "",
            },
        };
        return form2Data;
    } else if (cancer_type === "colo") {
        const tumorSize = getTumorSize(cancer_type);
        const medResults = getCVSYM(cancer_type);
        const cMIC = document.querySelector('input[name="cMIC_op1_colo"]:checked')?.value || "";
        let cmICOth = "";
        if (cMIC === "op1") cmICOth = document.getElementById("cMIC_op1_op1_text_colo")?.value || "";
        if (cMIC === "op2") cmICOth = document.getElementById("cMIC_op1_op2_text_colo")?.value || "";
        if (cMIC === "op3") cmICOth = document.getElementById("cMIC_op1_op3_text_colo")?.value || "";
        if (cMIC === "op4") cmICOth = document.getElementById("cMIC_op1_op4_text_colo")?.value || "";
        if (cMIC === "op5") cmICOth = document.getElementById("cMIC_op1_op5_text_colo")?.value || "";
        if (cMIC === "op6") cmICOth = document.getElementById("cMIC_op1_op6_text_colo")?.value || "";
        if (cMIC === "op7") cmICOth = document.getElementById("cMIC_op1_op7_text_colo")?.value || "";
        if (cMIC === "op8") cmICOth = document.getElementById("cMIC_op1_op8_text_colo")?.value || "";
        const dITCSM = document.querySelector('input[name="dITCSM_op1_colo"]:checked')?.value || "";
        let dITCSMOth = "";
        if (dITCSM === "op1") dITCSMOth = document.getElementById("dITCSM_op1_op1_text_colo")?.value || "";
        if (dITCSM === "op2") dITCSMOth = document.getElementById("dITCSM_op1_op2_text_colo")?.value || "";
        if (dITCSM === "op4") dITCSMOth = document.getElementById("dITCSM_op1_op4_text_colo")?.value || "";
        if (dITCSM === "op5") dITCSMOth = document.getElementById("dITCSM_op1_op5_text_colo")?.value || "";
        if (dITCSM === "op8") dITCSMOth = document.getElementById("dITCSM_op1_op8_text_colo")?.value || "";
        if (dITCSM === "op9") dITCSMOth = document.getElementById("dITCSM_op1_op9_text_colo")?.value || "";
        const sMSIT = document.querySelector('input[name="sMSIT_colo"]:checked')?.value || "";
        let sMSITOth = "";
        if (sMSIT === "op1") sMSITOth = document.getElementById("sMSIT_op2_op1_text_colo")?.value || "";
        if (sMSIT === "op2") sMSITOth = document.getElementById("sMSIT_op2_op2_text_colo")?.value || "";
        if (sMSIT === "op3") sMSITOth = document.getElementById("sMSIT_op2_op3_text_colo")?.value || "";
        if (sMSIT === "op4") sMSITOth = document.getElementById("sMSIT_op2_op4_text_colo")?.value || "";
        if (sMSIT === "op5") sMSITOth = document.getElementById("sMSIT_op2_op5_text_colo")?.value || "";
        if (sMSIT === "op6") sMSITOth = document.getElementById("sMSIT_op2_op6_text_colo")?.value || "";
        if (sMSIT === "op7") sMSITOth = document.getElementById("sMSIT_op2_op7_text_colo")?.value || "";
        if (sMSIT === "op8") sMSITOth = document.getElementById("sMSIT_op2_op8_text_colo")?.value || "";

        // const cMIC1 = document.querySelector('input[name="cMIC1_op1_colo"]:checked')?.value || "";
        // let cMIC1Oth = "";
        // if (cMIC1 === "op1") cMIC1Oth = document.getElementById("cMIC1_op1_op1_text_colo")?.value || "";
        // if (cMIC1 === "op2") cMIC1Oth = document.getElementById("cMIC1_op1_op2_text_colo")?.value || "";
        // if (cMIC1 === "op3") cMIC1Oth = document.getElementById("cMIC1_op1_op3_text_colo")?.value || "";
        // if (cMIC1 === "op4") cMIC1Oth = document.getElementById("cMIC1_op1_op4_text_colo")?.value || "";
        // if (cMIC1 === "op5") cMIC1Oth = document.getElementById("cMIC1_op1_op5_text_colo")?.value || "";

        // const dITCSM1 = document.querySelector('input[name="dITCSM1_op1_colo"]:checked')?.value || "";
        // let dITCSM1Oth = "";
        // if (dITCSM1 === "op1") dITCSM1Oth = document.getElementById("dITCSM1_op1_op1_text_colo")?.value || "";
        // if (dITCSM1 === "op2") dITCSM1Oth = document.getElementById("dITCSM1_op1_op2_text_colo")?.value || "";
        // if (dITCSM1 === "op4") dITCSM1Oth = document.getElementById("dITCSM1_op1_op4_text_colo")?.value || "";
        // if (dITCSM1 === "op5") dITCSM1Oth = document.getElementById("dITCSM1_op1_op5_text_colo")?.value || "";
        // if (dITCSM1 === "op8") dITCSM1Oth = document.getElementById("dITCSM1_op1_op8_text_colo")?.value || "";
        // if (dITCSM1 === "op9") dITCSM1Oth = document.getElementById("dITCSM1_op1_op9_text_colo")?.value || "";
        // if (dITCSM1 === "op10") dITCSM1Oth = document.getElementById("dITCSM1_op1_op10_text_colo")?.value || "";

        // const sMIIT = document.querySelector('input[name="sMIIT_op1_colo"]:checked')?.value || "";
        // let sMIITOth = "";
        // if (sMIIT === "op1") sMIITOth = document.getElementById("sMIIT_op1_op1_text_colo")?.value || "";
        // if (sMIIT === "op2") sMIITOth = document.getElementById("sMIIT_op1_op2_text_colo")?.value || "";
        // if (sMIIT === "op3") sMIITOth = document.getElementById("sMIIT_op1_op3_text_colo")?.value || "";
        // if (sMIIT === "op4") sMIITOth = document.getElementById("sMIIT_op1_op4_text_colo")?.value || "";
        // if (sMIIT === "op5") sMIITOth = document.getElementById("sMIIT_op1_op5_text_colo")?.value || "";
        // if (sMIIT === "op6") sMIITOth = document.getElementById("sMIIT_op1_op6_text_colo")?.value || "";
        // if (sMIIT === "op7") sMIITOth = document.getElementById("sMIIT_op1_op7_text_colo")?.value || "";
        // if (sMIIT === "op8") sMIITOth = document.getElementById("sMIIT_op1_op8_text_colo")?.value || "";
        const mmrihc = document.querySelector('input[name="MMRIHC_colo"]:checked')?.value || "";

        const mmrihcL = mmrihc === "los" ? Array.from(document.querySelectorAll('input[name="MMRIHCL_colo"]:checked')).map((el) => el.value) : [];

        const mmrihcLOth = mmrihcL.includes("op1") ? document.getElementById("MMRIHCL_op1_desc_colo")?.value || "" : "";
        const form2Data = {
            md: {
                fhc: document.querySelector('input[name="RadioFHabit_colo"]:checked')?.value || "",
                fhcr: document.getElementById("familyRelation_colo").value || "",
                fhct: document.getElementById("familyCancerType_colo").value || "",
                fh: document.querySelector('input[name="RadioFdHabit_colo"]:checked')?.value || "",
                hac: document.querySelector('input[name="RadioAlcoholHabit_colo"]:checked')?.value || "",
                hs: document.querySelector('input[name="RadioSmokeHabit_colo"]:checked')?.value || "",
                ec: document.querySelector('input[name="ECH_colo"]:checked')?.value || "",
                cm: medResults,
                ffqc: document.getElementById("ffQcComments_colo").value || "",
                ftr: document.getElementById("ffTissueRemarks_colo").value || "",
                tst: document.getElementById("tumor_colo")?.value || "",
                tstOth: document.getElementById("tumor_Oth_colo")?.value || "",
                tsub: document.getElementById("tumorSubSite_colo")?.value || "",
                tp: document.getElementById("tumorPercentage_colo").value || "",
                ad: document.getElementById("ageAtDiagnosis_colo").value || "",
                cs: document.getElementById("clinicalStage_colo")?.value || "",
                ihcm: document.querySelector('input[name="IHC_colo"]:checked')?.value || "",
                ihcd: document.getElementById("IHC_Description_colo")?.value || "",
                pdl1: document.getElementById("pdl1_colo")?.value || "",
                mmrihc: mmrihc,
                mmrihcL: mmrihcL,
                mmrihcLOth: mmrihcLOth,
                gt: document.querySelector('input[name="GeneticT_colo"]:checked')?.value || "",
                gtr: document.getElementById("gtr_colo")?.value || "",
                gtd: document.getElementById("GT_Description_colo")?.value || "",
                mem: document.getElementById("mem_colo")?.value || "",
                memOth: document.getElementById("mem_Oth_colo")?.value || "",
                tec: document.getElementById("tec_colo")?.value || "",
                tecOth: document.getElementById("tec_Oth_colo")?.value || "",
                // tea: document.getElementById("tea_colo")?.value || "",
                // teaOth: document.getElementById("tea_Oth_colo")?.value || "",
                submI: document.getElementById("submI_colo")?.value || "",
                dSubI: document.getElementById("dSubI_colo")?.value || "",
                eSubI: document.getElementById("eSubI_colo")?.value || "",
                mTP: document.getElementById("mTP_colo")?.value || "",
                mTPOth: document.getElementById("mTP_Oth_colo")?.value || "",
                pst: document.getElementById("subtype_colo").value || "",
                pstOt: document.getElementById("pstOt_colo").value || "",
                gd: document.getElementById("sampleGrade_colo")?.value || "",
                gdOth: document.getElementById("sampleGrade_Oth_colo")?.value || "",
                // tec1: document.getElementById("tec1_colo")?.value || "",
                // tec1Oth: document.getElementById("tec1_Oth_colo")?.value || "",
                submI1: document.getElementById("submI1_colo")?.value || "",
                dSubMI: document.querySelector('input[name="dSubMI_colo"]:checked')?.value || "",
                dSubMIOth: document.querySelector('input[name="dSubMI_colo"]:checked')?.value
                    ? document.querySelector('input[name="dSubMI_colo"]:checked')?.value === "op4"
                        ? document.getElementById("dSubMI_op4_text_colo")?.value
                        : document.querySelector('input[name="dSubMI_colo"]:checked')?.value === "op5"
                          ? document.getElementById("dSubMI_op5_text_colo")?.value
                          : ""
                    : "",
                eSubMIE: document.getElementById("eSubMIE_colo")?.value || "",
                eSubMIEOth: document.getElementById("eSubMI_op4_text_colo")?.value || "",
                lviColo: document.getElementById("lviColon_colo")?.value || "",
                lviColoOth: document.getElementById("lviColon_Oth_colo")?.value || "",
                // lvi: document.querySelector('input[name="LVI_colo"]:checked')?.value || "",
                // lviOth: document.querySelector('input[name="LVI_colo"]:checked')?.value ? (document.querySelector('input[name="LVI_colo"]:checked')?.value === "op3" ? document.getElementById("lviCannot_Oth_colo")?.value || "" : "") : "",
                pni: document.querySelector('input[name="PNI_colo"]:checked')?.value || "",
                pniOth: document.querySelector('input[name="PNI_colo"]:checked')?.value ? (document.querySelector('input[name="PNI_colo"]:checked')?.value === "op3" ? document.getElementById("PNICannot_Oth_colo")?.value || "" : "") : "",
                tBS: document.getElementById("tBS_colo")?.value || "",
                tBSOth: document.getElementById("tBS_Oth_colo")?.value || "",
                typICA: document.getElementById("typICA_colo")?.value || "",
                typICAOth: document.getElementById("typICA_Oth_colo")?.value || "",
                sMStsIT: document.getElementById("sMStsIT_colo")?.value || "",
                sMStsITOth: document.getElementById("sMSIT_Oth_colo")?.value || "",
                cMIC,
                cmICOth,
                dITCSM,
                dITCSMOth,
                sMSIT,
                sMSITOth,
                mststNIT: document.getElementById("mststNIT_colo")?.value || "",
                mststNITOth: document.getElementById("mststNIT_Oth_colo")?.value || "",
                // smstsN: document.getElementById("smstsN_colo")?.value || "",
                // cMIC1,
                // cMIC1Oth,
                // dITCSM1,
                // dITCSM1Oth,
                // sMIIT,
                // sMIITOth,
                // mstsHGTN: document.getElementById("mstsHGTN_colo")?.value || "",
                // mstsHGTNOth: document.getElementById("mstsHGTN_text_colo")?.value || "",
                // hGINPM: document.getElementById("hGINPM_colo")?.value || "",
                // hGINPMOth: document.getElementById("hGINPM_text_colo")?.value || "",
                ptnm: document.getElementById("pTNM_colo")?.value || "",
                rlnsts: document.querySelector('input[name="rlnsts_colo"]:checked')?.value || "",
                nnt: document.getElementById("nodesTested_colo").value || "",
                npn: document.getElementById("positiveNodes_colo").value || "",
                tsz: tumorSize,
                sps: document.getElementById("sps_colo").value || "",
                tDep: document.getElementById("tDep_colo").value || "",
                tDepOth: document.getElementById("tDep_text_colo").value || "",
                tDepP: document.getElementById("tDepP_colo").value || "",
                tDepPOth: document.getElementById("tDepP_text_colo").value || "",
                af: document.getElementById("af_colo").value || "",
                act: document.querySelector('input[name="ACT_colo"]:checked')?.value || "",
                actdc: document.getElementById("actDrugCycles_colo").value || "",
                actdls: document.getElementById("actDateLastCycle_colo").value || "",
                rd: document.querySelector('input[name="RadioT_colo"]:checked')?.value || "",
                rdd1: document.getElementById("rtDetails1_colo").value || "",
                rdd2: document.getElementById("rtDetails2_colo").value || "",
                rdd3: document.getElementById("rtDetails3_colo").value || "",
                rtdls: document.getElementById("rtDateOfLastCycle_colo").value || "",
                trt: document.querySelector('input[name="tarT_colo"]:checked')?.value || "",
                trtD: document.getElementById("tarTDetails_colo").value || "",
                mdu: user,
                ipba: document.querySelector('input[name="pbT_colo"]:checked')?.value || "",
                ipbainfo: document.getElementById("PBInput_colo")?.value || "",
            },
        };
        return form2Data;
    } else if (cancer_type === "rect") {
        const tumorSize = getTumorSize(cancer_type);
        const medResults = getCVSYM(cancer_type);
        const cMIC = document.querySelector('input[name="cMIC_op1_rect"]:checked')?.value || "";
        let cmICOth = "";
        if (cMIC === "op1") cmICOth = document.getElementById("cMIC_op1_op1_text_rect")?.value || "";
        if (cMIC === "op2") cmICOth = document.getElementById("cMIC_op1_op2_text_rect")?.value || "";
        if (cMIC === "op3") cmICOth = document.getElementById("cMIC_op1_op3_text_rect")?.value || "";
        if (cMIC === "op4") cmICOth = document.getElementById("cMIC_op1_op4_text_rect")?.value || "";
        if (cMIC === "op5") cmICOth = document.getElementById("cMIC_op1_op5_text_rect")?.value || "";
        if (cMIC === "op6") cmICOth = document.getElementById("cMIC_op1_op6_text_rect")?.value || "";
        if (cMIC === "op7") cmICOth = document.getElementById("cMIC_op1_op7_text_rect")?.value || "";
        if (cMIC === "op8") cmICOth = document.getElementById("cMIC_op1_op8_text_rect")?.value || "";
        const dITCSM = document.querySelector('input[name="dITCSM_op1_rect"]:checked')?.value || "";
        let dITCSMOth = "";
        if (dITCSM === "op1") dITCSMOth = document.getElementById("dITCSM_op1_op1_text_rect")?.value || "";
        if (dITCSM === "op2") dITCSMOth = document.getElementById("dITCSM_op1_op2_text_rect")?.value || "";
        if (dITCSM === "op4") dITCSMOth = document.getElementById("dITCSM_op1_op4_text_rect")?.value || "";
        if (dITCSM === "op5") dITCSMOth = document.getElementById("dITCSM_op1_op5_text_rect")?.value || "";
        if (dITCSM === "op8") dITCSMOth = document.getElementById("dITCSM_op1_op8_text_rect")?.value || "";
        if (dITCSM === "op9") dITCSMOth = document.getElementById("dITCSM_op1_op9_text_rect")?.value || "";
        const sMSIT = document.querySelector('input[name="sMSIT_rect"]:checked')?.value || "";
        let sMSITOth = "";
        if (sMSIT === "op1") sMSITOth = document.getElementById("sMSIT_op2_op1_text_rect")?.value || "";
        if (sMSIT === "op2") sMSITOth = document.getElementById("sMSIT_op2_op2_text_rect")?.value || "";
        if (sMSIT === "op3") sMSITOth = document.getElementById("sMSIT_op2_op3_text_rect")?.value || "";
        if (sMSIT === "op4") sMSITOth = document.getElementById("sMSIT_op2_op4_text_rect")?.value || "";
        if (sMSIT === "op5") sMSITOth = document.getElementById("sMSIT_op2_op5_text_rect")?.value || "";
        if (sMSIT === "op6") sMSITOth = document.getElementById("sMSIT_op2_op6_text_rect")?.value || "";
        if (sMSIT === "op7") sMSITOth = document.getElementById("sMSIT_op2_op7_text_rect")?.value || "";
        if (sMSIT === "op8") sMSITOth = document.getElementById("sMSIT_op2_op8_text_rect")?.value || "";

        // const cMIC1 = document.querySelector('input[name="cMIC1_op1_rect"]:checked')?.value || "";
        // let cMIC1Oth = "";
        // if (cMIC1 === "op1") cMIC1Oth = document.getElementById("cMIC1_op1_op1_text_rect")?.value || "";
        // if (cMIC1 === "op2") cMIC1Oth = document.getElementById("cMIC1_op1_op2_text_rect")?.value || "";
        // if (cMIC1 === "op3") cMIC1Oth = document.getElementById("cMIC1_op1_op3_text_rect")?.value || "";
        // if (cMIC1 === "op4") cMIC1Oth = document.getElementById("cMIC1_op1_op4_text_rect")?.value || "";
        // if (cMIC1 === "op5") cMIC1Oth = document.getElementById("cMIC1_op1_op5_text_rect")?.value || "";

        // const dITCSM1 = document.querySelector('input[name="dITCSM1_op1_rect"]:checked')?.value || "";
        // let dITCSM1Oth = "";
        // if (dITCSM1 === "op1") dITCSM1Oth = document.getElementById("dITCSM1_op1_op1_text_rect")?.value || "";
        // if (dITCSM1 === "op2") dITCSM1Oth = document.getElementById("dITCSM1_op1_op2_text_rect")?.value || "";
        // if (dITCSM1 === "op4") dITCSM1Oth = document.getElementById("dITCSM1_op1_op4_text_rect")?.value || "";
        // if (dITCSM1 === "op5") dITCSM1Oth = document.getElementById("dITCSM1_op1_op5_text_rect")?.value || "";
        // if (dITCSM1 === "op8") dITCSM1Oth = document.getElementById("dITCSM1_op1_op8_text_rect")?.value || "";
        // if (dITCSM1 === "op9") dITCSM1Oth = document.getElementById("dITCSM1_op1_op9_text_rect")?.value || "";
        // if (dITCSM1 === "op10") dITCSM1Oth = document.getElementById("dITCSM1_op1_op10_text_rect")?.value || "";

        // const sMIIT = document.querySelector('input[name="sMIIT_op1_rect"]:checked')?.value || "";
        // let sMIITOth = "";
        // if (sMIIT === "op1") sMIITOth = document.getElementById("sMIIT_op1_op1_text_rect")?.value || "";
        // if (sMIIT === "op2") sMIITOth = document.getElementById("sMIIT_op1_op2_text_rect")?.value || "";
        // if (sMIIT === "op3") sMIITOth = document.getElementById("sMIIT_op1_op3_text_rect")?.value || "";
        // if (sMIIT === "op4") sMIITOth = document.getElementById("sMIIT_op1_op4_text_rect")?.value || "";
        // if (sMIIT === "op5") sMIITOth = document.getElementById("sMIIT_op1_op5_text_rect")?.value || "";
        // if (sMIIT === "op6") sMIITOth = document.getElementById("sMIIT_op1_op6_text_rect")?.value || "";
        // if (sMIIT === "op7") sMIITOth = document.getElementById("sMIIT_op1_op7_text_rect")?.value || "";
        // if (sMIIT === "op8") sMIITOth = document.getElementById("sMIIT_op1_op8_text_rect")?.value || "";
        const mmrihc = document.querySelector('input[name="MMRIHC_rect"]:checked')?.value || "";

        const mmrihcL = mmrihc === "los" ? Array.from(document.querySelectorAll('input[name="MMRIHCL_rect"]:checked')).map((el) => el.value) : [];

        const mmrihcLOth = mmrihcL.includes("op1") ? document.getElementById("MMRIHCL_op1_desc_rect")?.value || "" : "";
        const form2Data = {
            md: {
                fhc: document.querySelector('input[name="RadioFHabit_rect"]:checked')?.value || "",
                fhcr: document.getElementById("familyRelation_rect").value || "",
                fhct: document.getElementById("familyCancerType_rect").value || "",
                fh: document.querySelector('input[name="RadioFdHabit_rect"]:checked')?.value || "",
                hac: document.querySelector('input[name="RadioAlcoholHabit_rect"]:checked')?.value || "",
                hs: document.querySelector('input[name="RadioSmokeHabit_rect"]:checked')?.value || "",
                ec: document.querySelector('input[name="ECH_rect"]:checked')?.value || "",
                cm: medResults,
                ffqc: document.getElementById("ffQcComments_rect").value || "",
                ftr: document.getElementById("ffTissueRemarks_rect").value || "",
                tst: document.getElementById("tumor_rect")?.value || "",
                tstOth: document.getElementById("tumor_Oth_rect")?.value || "",
                tsub: document.getElementById("tumorSubSite_rect")?.value || "",
                tp: document.getElementById("tumorPercentage_rect").value || "",
                ad: document.getElementById("ageAtDiagnosis_rect").value || "",
                cs: document.getElementById("clinicalStage_rect")?.value || "",
                ihcm: document.querySelector('input[name="IHC_rect"]:checked')?.value || "",
                ihcd: document.getElementById("IHC_Description_rect")?.value || "",
                pdl1: document.getElementById("pdl1_rect")?.value || "",
                mmrihc: mmrihc,
                mmrihcL: mmrihcL,
                mmrihcLOth: mmrihcLOth,
                gt: document.querySelector('input[name="GeneticT_rect"]:checked')?.value || "",
                gtr: document.getElementById("gtr_rect")?.value || "",
                gtd: document.getElementById("GT_Description_rect")?.value || "",
                mem: document.getElementById("mem_rect")?.value || "",
                memOth: document.getElementById("mem_Oth_rect")?.value || "",
                tec: document.getElementById("tec_rect")?.value || "",
                tecOth: document.getElementById("tec_Oth_rect")?.value || "",
                // tea: document.getElementById("tea_rect")?.value || "",
                // teaOth: document.getElementById("tea_Oth_rect")?.value || "",
                submI: document.getElementById("submI_rect")?.value || "",
                dSubI: document.getElementById("dSubI_rect")?.value || "",
                eSubI: document.getElementById("eSubI_rect")?.value || "",
                mTP: document.getElementById("mTP_rect")?.value || "",
                mTPOth: document.getElementById("mTP_Oth_rect")?.value || "",
                pst: document.getElementById("subtype_rect").value || "",
                pstOt: document.getElementById("pstOt_rect").value || "",
                gd: document.getElementById("sampleGrade_rect")?.value || "",
                gdOth: document.getElementById("sampleGrade_Oth_rect")?.value || "",
                // tec1: document.getElementById("tec1_rect")?.value || "",
                // tec1Oth: document.getElementById("tec1_Oth_rect")?.value || "",
                submI1: document.getElementById("submI1_rect")?.value || "",
                dSubMI: document.querySelector('input[name="dSubMI_rect"]:checked')?.value || "",
                dSubMIOth: document.querySelector('input[name="dSubMI_rect"]:checked')?.value
                    ? document.querySelector('input[name="dSubMI_rect"]:checked')?.value === "op4"
                        ? document.getElementById("dSubMI_op4_text_rect")?.value
                        : document.querySelector('input[name="dSubMI_rect"]:checked')?.value === "op5"
                          ? document.getElementById("dSubMI_op5_text_rect")?.value
                          : ""
                    : "",
                eSubMIE: document.getElementById("eSubMIE_rect")?.value || "",
                eSubMIEOth: document.getElementById("eSubMI_op4_text_rect")?.value || "",
                lviColo: document.getElementById("lviColon_rect")?.value || "",
                lviColoOth: document.getElementById("lviColon_Oth_rect")?.value || "",
                // lvi: document.querySelector('input[name="LVI_rect"]:checked')?.value || "",
                // lviOth: document.querySelector('input[name="LVI_rect"]:checked')?.value ? (document.querySelector('input[name="LVI_rect"]:checked')?.value === "op3" ? document.getElementById("lviCannot_Oth_rect")?.value || "" : "") : "",
                pni: document.querySelector('input[name="PNI_rect"]:checked')?.value || "",
                pniOth: document.querySelector('input[name="PNI_rect"]:checked')?.value ? (document.querySelector('input[name="PNI_rect"]:checked')?.value === "op3" ? document.getElementById("PNICannot_Oth_rect")?.value || "" : "") : "",
                tBS: document.getElementById("tBS_rect")?.value || "",
                tBSOth: document.getElementById("tBS_Oth_rect")?.value || "",
                typICA: document.getElementById("typICA_rect")?.value || "",
                typICAOth: document.getElementById("typICA_Oth_rect")?.value || "",
                sMStsIT: document.getElementById("sMStsIT_rect")?.value || "",
                sMStsITOth: document.getElementById("sMSIT_Oth_rect")?.value || "",
                cMIC,
                cmICOth,
                dITCSM,
                dITCSMOth,
                sMSIT,
                sMSITOth,
                mststNIT: document.getElementById("mststNIT_rect")?.value || "",
                mststNITOth: document.getElementById("mststNIT_Oth_rect")?.value || "",
                // smstsN: document.getElementById("smstsN_rect")?.value || "",
                // cMIC1,
                // cMIC1Oth,
                // dITCSM1,
                // dITCSM1Oth,
                // sMIIT,
                // sMIITOth,
                // mstsHGTN: document.getElementById("mstsHGTN_rect")?.value || "",
                // mstsHGTNOth: document.getElementById("mstsHGTN_text_rect")?.value || "",
                // hGINPM: document.getElementById("hGINPM_rect")?.value || "",
                // hGINPMOth: document.getElementById("hGINPM_text_rect")?.value || "",
                ptnm: document.getElementById("pTNM_rect")?.value || "",
                rlnsts: document.querySelector('input[name="rlnsts_rect"]:checked')?.value || "",
                nnt: document.getElementById("nodesTested_rect").value || "",
                npn: document.getElementById("positiveNodes_rect").value || "",
                tsz: tumorSize,
                sps: document.getElementById("sps_rect").value || "",
                tDep: document.getElementById("tDep_rect").value || "",
                tDepOth: document.getElementById("tDep_text_rect").value || "",
                tDepP: document.getElementById("tDepP_rect").value || "",
                tDepPOth: document.getElementById("tDepP_text_rect").value || "",
                af: document.getElementById("af_rect").value || "",
                act: document.querySelector('input[name="ACT_rect"]:checked')?.value || "",
                actdc: document.getElementById("actDrugCycles_rect").value || "",
                actdls: document.getElementById("actDateLastCycle_rect").value || "",
                rd: document.querySelector('input[name="RadioT_rect"]:checked')?.value || "",
                rdd1: document.getElementById("rtDetails1_rect").value || "",
                rdd2: document.getElementById("rtDetails2_rect").value || "",
                rdd3: document.getElementById("rtDetails3_rect").value || "",
                rtdls: document.getElementById("rtDateOfLastCycle_rect").value || "",
                trt: document.querySelector('input[name="tarT_rect"]:checked')?.value || "",
                trtD: document.getElementById("tarTDetails_rect").value || "",
                mdu: user,
                ipba: document.querySelector('input[name="pbT_rect"]:checked')?.value || "",
                ipbainfo: document.getElementById("PBInput_rect")?.value || "",
            },
        };
        return form2Data;
    } else if (cancer_type === "anal") {
        const tumorSize = getTumorSize(cancer_type);
        const medResults = getCVSYM(cancer_type);
        // const cMIC = document.querySelector('input[name="cMIC_op1_anal"]:checked')?.value || "";
        // let cmICOth = "";
        // if (cMIC === "op1") cmICOth = document.getElementById("cMIC_op1_op1_text_anal")?.value || "";
        // if (cMIC === "op2") cmICOth = document.getElementById("cMIC_op1_op2_text_anal")?.value || "";
        // if (cMIC === "op3") cmICOth = document.getElementById("cMIC_op1_op3_text_anal")?.value || "";
        // if (cMIC === "op4") cmICOth = document.getElementById("cMIC_op1_op4_text_anal")?.value || "";
        // if (cMIC === "op5") cmICOth = document.getElementById("cMIC_op1_op5_text_anal")?.value || "";
        // if (cMIC === "op6") cmICOth = document.getElementById("cMIC_op1_op6_text_anal")?.value || "";
        // if (cMIC === "op7") cmICOth = document.getElementById("cMIC_op1_op7_text_anal")?.value || "";
        // if (cMIC === "op8") cmICOth = document.getElementById("cMIC_op1_op8_text_anal")?.value || "";
        // const dITCSM = document.querySelector('input[name="dITCSM_op1_anal"]:checked')?.value || "";
        // let dITCSMOth = "";
        // if (dITCSM === "op1") dITCSMOth = document.getElementById("dITCSM_op1_op1_text_anal")?.value || "";
        // if (dITCSM === "op2") dITCSMOth = document.getElementById("dITCSM_op1_op2_text_anal")?.value || "";
        // if (dITCSM === "op4") dITCSMOth = document.getElementById("dITCSM_op1_op4_text_anal")?.value || "";
        // if (dITCSM === "op5") dITCSMOth = document.getElementById("dITCSM_op1_op5_text_anal")?.value || "";
        // if (dITCSM === "op8") dITCSMOth = document.getElementById("dITCSM_op1_op8_text_anal")?.value || "";
        // if (dITCSM === "op9") dITCSMOth = document.getElementById("dITCSM_op1_op9_text_anal")?.value || "";
        // const sMSIT = document.querySelector('input[name="sMSIT_anal"]:checked')?.value || "";
        // let sMSITOth = "";
        // if (sMSIT === "op1") sMSITOth = document.getElementById("sMSIT_op2_op1_text_anal")?.value || "";
        // if (sMSIT === "op2") sMSITOth = document.getElementById("sMSIT_op2_op2_text_anal")?.value || "";
        // if (sMSIT === "op3") sMSITOth = document.getElementById("sMSIT_op2_op3_text_anal")?.value || "";
        // if (sMSIT === "op4") sMSITOth = document.getElementById("sMSIT_op2_op4_text_anal")?.value || "";
        // if (sMSIT === "op5") sMSITOth = document.getElementById("sMSIT_op2_op5_text_anal")?.value || "";
        // if (sMSIT === "op6") sMSITOth = document.getElementById("sMSIT_op2_op6_text_anal")?.value || "";
        // if (sMSIT === "op7") sMSITOth = document.getElementById("sMSIT_op2_op7_text_anal")?.value || "";
        // if (sMSIT === "op8") sMSITOth = document.getElementById("sMSIT_op2_op8_text_anal")?.value || "";

        const cMIC1 = document.querySelector('input[name="cMIC1_op1_anal"]:checked')?.value || "";
        let cMIC1Oth = "";
        if (cMIC1 === "op1") cMIC1Oth = document.getElementById("cMIC1_op1_op1_text_anal")?.value || "";
        if (cMIC1 === "op2") cMIC1Oth = document.getElementById("cMIC1_op1_op2_text_anal")?.value || "";
        if (cMIC1 === "op3") cMIC1Oth = document.getElementById("cMIC1_op1_op3_text_anal")?.value || "";
        if (cMIC1 === "op4") cMIC1Oth = document.getElementById("cMIC1_op1_op4_text_anal")?.value || "";
        if (cMIC1 === "op5") cMIC1Oth = document.getElementById("cMIC1_op1_op5_text_anal")?.value || "";

        const dITCSM1 = document.querySelector('input[name="dITCSM1_op1_anal"]:checked')?.value || "";
        let dITCSM1Oth = "";
        if (dITCSM1 === "op1") dITCSM1Oth = document.getElementById("dITCSM1_op1_op1_text_anal")?.value || "";
        if (dITCSM1 === "op2") dITCSM1Oth = document.getElementById("dITCSM1_op1_op2_text_anal")?.value || "";
        if (dITCSM1 === "op4") dITCSM1Oth = document.getElementById("dITCSM1_op1_op4_text_anal")?.value || "";
        if (dITCSM1 === "op5") dITCSM1Oth = document.getElementById("dITCSM1_op1_op5_text_anal")?.value || "";
        if (dITCSM1 === "op8") dITCSM1Oth = document.getElementById("dITCSM1_op1_op8_text_anal")?.value || "";
        if (dITCSM1 === "op9") dITCSM1Oth = document.getElementById("dITCSM1_op1_op9_text_anal")?.value || "";
        if (dITCSM1 === "op10") dITCSM1Oth = document.getElementById("dITCSM1_op1_op10_text_anal")?.value || "";

        const sMIIT = document.querySelector('input[name="sMIIT_op1_anal"]:checked')?.value || "";
        let sMIITOth = "";
        if (sMIIT === "op1") sMIITOth = document.getElementById("sMIIT_op1_op1_text_anal")?.value || "";
        if (sMIIT === "op2") sMIITOth = document.getElementById("sMIIT_op1_op2_text_anal")?.value || "";
        if (sMIIT === "op3") sMIITOth = document.getElementById("sMIIT_op1_op3_text_anal")?.value || "";
        if (sMIIT === "op4") sMIITOth = document.getElementById("sMIIT_op1_op4_text_anal")?.value || "";
        if (sMIIT === "op5") sMIITOth = document.getElementById("sMIIT_op1_op5_text_anal")?.value || "";
        if (sMIIT === "op6") sMIITOth = document.getElementById("sMIIT_op1_op6_text_anal")?.value || "";
        if (sMIIT === "op7") sMIITOth = document.getElementById("sMIIT_op1_op7_text_anal")?.value || "";
        if (sMIIT === "op8") sMIITOth = document.getElementById("sMIIT_op1_op8_text_anal")?.value || "";
        const mmrihc = document.querySelector('input[name="MMRIHC_anal"]:checked')?.value || "";

        const mmrihcL = mmrihc === "los" ? Array.from(document.querySelectorAll('input[name="MMRIHCL_anal"]:checked')).map((el) => el.value) : [];

        const mmrihcLOth = mmrihcL.includes("op1") ? document.getElementById("MMRIHCL_op1_desc_anal")?.value || "" : "";
        const form2Data = {
            md: {
                fhc: document.querySelector('input[name="RadioFHabit_anal"]:checked')?.value || "",
                fhcr: document.getElementById("familyRelation_anal").value || "",
                fhct: document.getElementById("familyCancerType_anal").value || "",
                fh: document.querySelector('input[name="RadioFdHabit_anal"]:checked')?.value || "",
                hac: document.querySelector('input[name="RadioAlcoholHabit_anal"]:checked')?.value || "",
                hs: document.querySelector('input[name="RadioSmokeHabit_anal"]:checked')?.value || "",
                ec: document.querySelector('input[name="ECH_anal"]:checked')?.value || "",
                cm: medResults,
                ffqc: document.getElementById("ffQcComments_anal").value || "",
                ftr: document.getElementById("ffTissueRemarks_anal").value || "",
                tst: document.getElementById("tumor_anal")?.value || "",
                tstOth: document.getElementById("tumor_Oth_anal")?.value || "",
                tp: document.getElementById("tumorPercentage_anal").value || "",
                ad: document.getElementById("ageAtDiagnosis_anal").value || "",
                cs: document.getElementById("clinicalStage_anal")?.value || "",
                ihcm: document.querySelector('input[name="IHC_anal"]:checked')?.value || "",
                ihcd: document.getElementById("IHC_Description_anal")?.value || "",
                pdl1: document.getElementById("pdl1_anal")?.value || "",
                mmrihc: mmrihc,
                mmrihcL: mmrihcL,
                mmrihcLOth: mmrihcLOth,
                gt: document.querySelector('input[name="GeneticT_anal"]:checked')?.value || "",
                gtr: document.getElementById("gtr_anal")?.value || "",
                gtd: document.getElementById("GT_Description_anal")?.value || "",
                mem: document.getElementById("mem_anal")?.value || "",
                memOth: document.getElementById("mem_Oth_anal")?.value || "",
                // tec: document.getElementById("tec_anal")?.value || "",
                // tecOth: document.getElementById("tec_Oth_anal")?.value || "",
                tea: document.getElementById("tea_anal")?.value || "",
                teaOth: document.getElementById("tea_Oth_anal")?.value || "",
                submI: document.getElementById("submI_anal")?.value || "",
                dSubI: document.getElementById("dSubI_anal")?.value || "",
                eSubI: document.getElementById("eSubI_anal")?.value || "",
                mTP: document.getElementById("mTP_anal")?.value || "",
                mTPOth: document.getElementById("mTP_Oth_anal")?.value || "",
                pst: document.getElementById("subtype_anal").value || "",
                pstOt: document.getElementById("pstOt_anal").value || "",
                gd: document.getElementById("sampleGrade_anal")?.value || "",
                gdOth: document.getElementById("sampleGrade_Oth_anal")?.value || "",
                // tec1: document.getElementById("tec1_anal")?.value || "",
                // tec1Oth: document.getElementById("tec1_Oth_anal")?.value || "",
                submI1: document.getElementById("submI1_anal")?.value || "",
                dSubMI: document.querySelector('input[name="dSubMI_anal"]:checked')?.value || "",
                dSubMIOth: document.querySelector('input[name="dSubMI_anal"]:checked')?.value
                    ? document.querySelector('input[name="dSubMI_anal"]:checked')?.value === "op4"
                        ? document.getElementById("dSubMI_op4_text_anal")?.value
                        : document.querySelector('input[name="dSubMI_anal"]:checked')?.value === "op5"
                          ? document.getElementById("dSubMI_op5_text_anal")?.value
                          : ""
                    : "",
                eSubMIE: document.getElementById("eSubMIE_anal")?.value || "",
                eSubMIEOth: document.getElementById("eSubMI_op4_text_anal")?.value || "",
                // lviColo: document.getElementById("lviColon_anal")?.value || "",
                // lviColoOth: document.getElementById("lviColon_Oth_anal")?.value || "",
                lvi: document.querySelector('input[name="LVI_anal"]:checked')?.value || "",
                lviOth: document.querySelector('input[name="LVI_anal"]:checked')?.value ? (document.querySelector('input[name="LVI_anal"]:checked')?.value === "op3" ? document.getElementById("lviCannot_Oth_anal")?.value || "" : "") : "",
                pni: document.querySelector('input[name="PNI_anal"]:checked')?.value || "",
                pniOth: document.querySelector('input[name="PNI_anal"]:checked')?.value ? (document.querySelector('input[name="PNI_anal"]:checked')?.value === "op3" ? document.getElementById("PNICannot_Oth_anal")?.value || "" : "") : "",
                tBS: document.getElementById("tBS_anal")?.value || "",
                tBSOth: document.getElementById("tBS_Oth_anal")?.value || "",
                typICA: document.getElementById("typICA_anal")?.value || "",
                typICAOth: document.getElementById("typICA_Oth_anal")?.value || "",
                sMStsIT: document.getElementById("sMStsIT_anal")?.value || "",
                sMStsITOth: document.getElementById("sMSIT_Oth_anal")?.value || "",
                // cMIC,
                // cmICOth,
                // dITCSM,
                // dITCSMOth,
                // sMSIT,
                // sMSITOth,
                // mststNIT: document.getElementById("mststNIT_anal")?.value || "",
                // mststNITOth: document.getElementById("mststNIT_Oth_anal")?.value || "",
                // smstsN: document.getElementById("smstsN_anal")?.value || "",
                cMIC1,
                cMIC1Oth,
                dITCSM1,
                dITCSM1Oth,
                sMIIT,
                sMIITOth,
                mstsHGTN: document.getElementById("mstsHGTN_anal")?.value || "",
                mstsHGTNOth: document.getElementById("mstsHGTN_text_anal")?.value || "",
                hGINPM: document.getElementById("hGINPM_anal")?.value || "",
                hGINPMOth: document.getElementById("hGINPM_text_anal")?.value || "",
                ptnm: document.getElementById("pTNM_anal")?.value || "",
                rlnsts: document.querySelector('input[name="rlnsts_anal"]:checked')?.value || "",
                nnt: document.getElementById("nodesTested_anal").value || "",
                npn: document.getElementById("positiveNodes_anal").value || "",
                tsz: tumorSize,
                sps: document.getElementById("sps_anal").value || "",

                tDep: document.getElementById("tDep_anal").value || "",
                tDepOth: document.getElementById("tDep_text_anal").value || "",
                tDepP: document.getElementById("tDepP_anal").value || "",
                tDepPOth: document.getElementById("tDepP_text_anal").value || "",
                af: document.getElementById("af_anal").value || "",
                act: document.querySelector('input[name="ACT_anal"]:checked')?.value || "",
                actdc: document.getElementById("actDrugCycles_anal").value || "",
                actdls: document.getElementById("actDateLastCycle_anal").value || "",
                rd: document.querySelector('input[name="RadioT_anal"]:checked')?.value || "",
                rdd1: document.getElementById("rtDetails1_anal").value || "",
                rdd2: document.getElementById("rtDetails2_anal").value || "",
                rdd3: document.getElementById("rtDetails3_anal").value || "",
                rtdls: document.getElementById("rtDateOfLastCycle_anal").value || "",
                trt: document.querySelector('input[name="tarT_anal"]:checked')?.value || "",
                trtD: document.getElementById("tarTDetails_anal").value || "",
                mdu: user,
                ipba: document.querySelector('input[name="pbT_anal"]:checked')?.value || "",
                ipbainfo: document.getElementById("PBInput_anal")?.value || "",
            },
        };
        return form2Data;
    } else if (cancer_type === "esph") {
        const tumorSize = getTumorSize(cancer_type);
        const medResults = getCVSYM(cancer_type);
        const cMIC = document.querySelector('input[name="cMIC_op1_esph"]:checked')?.value || "";
        let cmICOth = "";
        if (cMIC === "op1") cmICOth = document.getElementById("cMIC_op1_op1_text_esph")?.value || "";
        if (cMIC === "op2") cmICOth = document.getElementById("cMIC_op1_op2_text_esph")?.value || "";
        if (cMIC === "op3") cmICOth = document.getElementById("cMIC_op1_op3_text_esph")?.value || "";
        if (cMIC === "op4") cmICOth = document.getElementById("cMIC_op1_op4_text_esph")?.value || "";
        if (cMIC === "op5") cmICOth = document.getElementById("cMIC_op1_op5_text_esph")?.value || "";
        if (cMIC === "op6") cmICOth = document.getElementById("cMIC_op1_op6_text_esph")?.value || "";
        if (cMIC === "op7") cmICOth = document.getElementById("cMIC_op1_op7_text_esph")?.value || "";

        const dITCSM = document.querySelector('input[name="dITCSM_op1_esph"]:checked')?.value || "";
        let dITCSMOth = "";
        if (dITCSM === "op1") dITCSMOth = document.getElementById("dITCSM_op1_op1_text_esph")?.value || "";
        if (dITCSM === "op2") dITCSMOth = document.getElementById("dITCSM_op1_op2_text_esph")?.value || "";
        if (dITCSM === "op4") dITCSMOth = document.getElementById("dITCSM_op1_op4_text_esph")?.value || "";
        if (dITCSM === "op5") dITCSMOth = document.getElementById("dITCSM_op1_op5_text_esph")?.value || "";
        if (dITCSM === "op8") dITCSMOth = document.getElementById("dITCSM_op1_op8_text_esph")?.value || "";
        if (dITCSM === "op9") dITCSMOth = document.getElementById("dITCSM_op1_op9_text_esph")?.value || "";

        const smIIT = document.querySelector('input[name="smIIT_esph"]:checked')?.value || "";
        let sMIITOth = "";
        if (smIIT === "op1") sMIITOth = document.getElementById("smIIT_op1_text_esph")?.value || "";
        if (smIIT === "op2") sMIITOth = document.getElementById("smIIT_op2_text_esph")?.value || "";
        if (smIIT === "op3") sMIITOth = document.getElementById("smIIT_op3_text_esph")?.value || "";
        if (smIIT === "op4") sMIITOth = document.getElementById("smIIT_op4_text_esph")?.value || "";
        if (smIIT === "op5") sMIITOth = document.getElementById("smIIT_op5_text_esph")?.value || "";
        if (smIIT === "op6") sMIITOth = document.getElementById("smIIT_op6_text_esph")?.value || "";
        if (smIIT === "op7") sMIITOth = document.getElementById("smIIT_op7_text_esph")?.value || "";
        const mststDIM = document.getElementById("mststDIM_esph")?.value || "";
        const mststDIMOth = document.getElementById("mststDIM_text_esph")?.value || "";
        const mststDIMAdd = [];

        const dimMap = {
            op2: "mILGSD",
            op3: "mIHGSD",
            op4: "mILGGD",
            op5: "mIHGGD",
            op6: "mIIM",
        };

        const prefix = dimMap[mststDIM];

        if (prefix) {
            document.querySelectorAll(`input[name="${prefix}_esph"]:checked`).forEach((cb) => {
                const item = {
                    op: cb.value,
                };

                const otherInput = document.getElementById(`${prefix}_${cb.value}_text_esph`);
                const val = otherInput?.value.trim();

                if (val) {
                    item.text = val;
                }

                mststDIMAdd.push(item);
            });
        }
        const mmrihc = document.querySelector('input[name="MMRIHC_esph"]:checked')?.value || "";

        const mmrihcL = mmrihc === "los" ? Array.from(document.querySelectorAll('input[name="MMRIHCL_esph"]:checked')).map((el) => el.value) : [];

        const mmrihcLOth = mmrihcL.includes("op1") ? document.getElementById("MMRIHCL_op1_desc_esph")?.value || "" : "";

        const form2Data = {
            md: {
                fhc: document.querySelector('input[name="RadioFHabit_esph"]:checked')?.value || "",
                fhcr: document.getElementById("familyRelation_esph").value || "",
                fhct: document.getElementById("familyCancerType_esph").value || "",
                fh: document.querySelector('input[name="RadioFdHabit_esph"]:checked')?.value || "",
                hac: document.querySelector('input[name="RadioAlcoholHabit_esph"]:checked')?.value || "",
                hs: document.querySelector('input[name="RadioSmokeHabit_esph"]:checked')?.value || "",
                ec: document.querySelector('input[name="ECH_esph"]:checked')?.value || "",
                cm: medResults,
                ffqc: document.getElementById("ffQcComments_esph").value || "",
                ftr: document.getElementById("ffTissueRemarks_esph").value || "",
                tst: document.getElementById("tumor_esph")?.value || "",
                tstOth: document.getElementById("tumor_Oth_esph").value || "",
                tp: document.getElementById("tumorPercentage_esph").value || "",
                ad: document.getElementById("ageAtDiagnosis_esph").value || "",
                cs: document.getElementById("clinicalStage_esph")?.value || "",
                ihcm: document.querySelector('input[name="IHC_esph"]:checked')?.value || "",
                ihcd: document.getElementById("IHC_Description_esph")?.value || "",
                pdl1: document.getElementById("pdl1_esph")?.value || "",
                mmrihc: mmrihc,
                mmrihcL: mmrihcL,
                mmrihcLOth: mmrihcLOth,
                gt: document.querySelector('input[name="GeneticT_esph"]:checked')?.value || "",
                gtr: document.getElementById("gtr_esph")?.value || "",
                gtd: document.getElementById("GT_Description_esph")?.value || "",
                disTCEJ: document.getElementById("disTCEJ_esph")?.value || "",
                disTCEJOth: document.getElementById("disTCEJ_Oth_esph")?.value || "",
                pst: document.getElementById("subtype_esph").value || "",
                pstOt: document.getElementById("pstOt_esph").value || "",
                gd: document.getElementById("sampleGrade_esph")?.value || "",
                gdOth: document.getElementById("sampleGrade_Oth_esph")?.value || "",
                tEESPH: document.getElementById("tEESPH_esph")?.value || "",
                tEESPHOth: document.getElementById("tEESPH_Oth_esph")?.value || "",
                // tEEGAS: document.getElementById("tEEGAS_esph")?.value || "",
                // tEEGASOth: document.getElementById("tEEGAS_Oth_esph")?.value || "",

                lvi: document.querySelector('input[name="LVI_esph"]:checked')?.value || "",
                lviOth: document.querySelector('input[name="LVI_esph"]:checked')?.value ? (document.querySelector('input[name="LVI_esph"]:checked')?.value === "op3" ? document.getElementById("lviCannot_Oth_esph")?.value || "" : "") : "",
                pni: document.querySelector('input[name="PNI_esph"]:checked')?.value || "",
                pniOth: document.querySelector('input[name="PNI_esph"]:checked')?.value ? (document.querySelector('input[name="PNI_esph"]:checked')?.value === "op3" ? document.getElementById("PNICannot_Oth_esph")?.value || "" : "") : "",
                smsts: document.getElementById("smsts_esph")?.value || "",
                smstsOth: document.getElementById("smsts_text_esph")?.value || "",
                cMIC,
                cmICOth,
                dITCSM,
                dITCSMOth,
                smIIT,
                sMIITOth,
                mststDIM,
                mststDIMOth,
                mststDIMAdd,
                ptnm: document.getElementById("pTNM_esph")?.value || "",
                rlnsts: document.querySelector('input[name="rlnsts_esph"]:checked')?.value || "",
                nnt: document.getElementById("nodesTested_esph").value || "",
                npn: document.getElementById("positiveNodes_esph").value || "",
                af: document.getElementById("af_esph").value || "",
                tsz: tumorSize,
                sps: document.getElementById("sps_esph").value || "",

                act: document.querySelector('input[name="ACT_esph"]:checked')?.value || "",
                actdc: document.getElementById("actDrugCycles_esph").value || "",
                actdls: document.getElementById("actDateLastCycle_esph").value || "",
                rd: document.querySelector('input[name="RadioT_esph"]:checked')?.value || "",
                rdd1: document.getElementById("rtDetails1_esph").value || "",
                rdd2: document.getElementById("rtDetails2_esph").value || "",
                rdd3: document.getElementById("rtDetails3_esph").value || "",
                rtdls: document.getElementById("radiotherapyLastCycleDate_esph").value || "",
                trt: document.querySelector('input[name="tarT_esph"]:checked')?.value || "",
                trtD: document.getElementById("Tar_Cycles_esph").value || "",
                mdu: user,
                ipba: document.querySelector('input[name="pbT_esph"]:checked')?.value || "",
                ipbainfo: document.getElementById("PBInput_esph")?.value || "",
            },
        };
        return form2Data;
    }
}

function validateForm3() {
    const cancer_type = document.getElementById("cancer_type").value;

    if (cancer_type === "brst") {
        const form3Data = {
            brf: {
                am: document.getElementById("ageAtMenarche").value || "",
                pty: document.getElementById("parity").value || "",
                noc: document.getElementById("numChild").value || "",
                afc: document.getElementById("ageAtFirstChild").value || "",
                bf: document.querySelector('input[name="breFd"]:checked')?.value || "",
                dbf: document.getElementById("dbf").value || "",
                ms: document.querySelector('input[name="mStatus"]:checked')?.value || "",
                er: document.querySelector('input[name="ERRadio"]:checked')?.value || "",
                pr: document.querySelector('input[name="PRRadio"]:checked')?.value || "",
                h2: document.querySelector('input[name="HER2Radio"]:checked')?.value || "",
                sbt: document.getElementById("sbt").value || "",
                pcsm: document.getElementById("pcsm").value || "",
                pcvm: document.getElementById("pcvm").value || "",
                k67: document.getElementById("k67").value || "",
                ht: document.getElementById("HistologicalS").value || "",
                brfu: user,
            },
        };

        return form3Data;
    } else if (cancer_type === "ceix") {
        const form3Data = {
            brf: {
                am: document.getElementById("ageAtMenarche_ceix").value || "",
                pty: document.getElementById("parity_ceix").value || "",
                noc: document.getElementById("numChild_ceix").value || "",
                ms: document.querySelector('input[name="mStatus_ceix"]:checked')?.value || "",
                p16: document.querySelector('input[name="p16IHC_ceix"]:checked')?.value || "",
                p16Other: document.getElementById("other_ihc_ceix").value || "",
                pcsm: document.getElementById("pcsm_ceix").value || "",
                pcvm: document.getElementById("pcvm_ceix").value || "",

                cvfu: user,
            },
        };

        return form3Data;
    } else if (cancer_type === "ovry") {
        const form3Data = {
            brf: {
                am: document.getElementById("ageAtMenarche_ovry").value || "",
                pty: document.getElementById("parity_ovry").value || "",
                noc: document.getElementById("numChild_ovry").value || "",
                bf: document.querySelector('input[name="breFd_ovry"]:checked')?.value || "",
                dbf: document.getElementById("dbf_ovry").value || "",
                ms: document.querySelector('input[name="mStatus_ovry"]:checked')?.value || "",
                caD: document.getElementById("ca_125_D_ovry").value || "",
                caP: document.getElementById("ca_125_P_ovry").value || "",
                caFU: document.getElementById("ca_125_FU_ovry").value || "",
                caO: document.getElementById("ca_125_O_ovry").value || "",
                // ihc: document.getElementById("ihc_ovry").value || "",
                pcsm: document.getElementById("pcsm_ovry").value || "",
                pcvm: document.getElementById("pcvm_ovry").value || "",
                // k67: document.getElementById("k67_ovry").value || "",
                ovfu: user,
            },
        };

        return form3Data;
    } else if (cancer_type === "endm") {
        const form3Data = {
            brf: {
                am: document.getElementById("ageAtMenarche_endm").value || "",
                pty: document.getElementById("parity_endm").value || "",
                noc: document.getElementById("numChild_endm").value || "",
                ms: document.querySelector('input[name="mStatus_endm"]:checked')?.value || "",
                er: document.querySelector('input[name="ERRadio_endm"]:checked')?.value || "",
                pr: document.querySelector('input[name="PRRadio_endm"]:checked')?.value || "",
                pole: document.getElementById("pole_endm").value || "",
                mmr: document.getElementById("mmr_endm").value || "",
                p53: document.getElementById("p53_endm").value || "",
                betaC: document.getElementById("beta_catenin_endm").value || "",
                oth: document.getElementById("others_endm").value || "",
                pcsm: document.getElementById("pcsm_endm").value || "",
                pcvm: document.getElementById("pcvm_endm").value || "",
                k67: document.getElementById("k67_endm").value || "",
                emfu: user,
            },
        };

        return form3Data;
    } else if (cancer_type === "hene") {
        const form3Data = {
            brf: {
                pcsm: document.getElementById("pcsm_hene").value || "",
                pcvm: document.getElementById("pcvm_hene").value || "",
                henefu: user,
            },
        };

        return form3Data;
    } else if (cancer_type === "lung") {
        const form3Data = {
            brf: {
                h2: document.querySelector('input[name="HER2Radio_lung"]:checked')?.value || "",
                k67: document.getElementById("k67_lung").value || "",
                pcsm: document.getElementById("pcsm_lung").value || "",
                pcvm: document.getElementById("pcvm_lung").value || "",
                lufu: user,
            },
        };

        return form3Data;
    } else if (cancer_type === "gast") {
        const form3Data = {
            brf: {
                her2IHC: document.querySelector('input[name="her2IHC_gast"]:checked')?.value || "",
                herF: document.querySelector('input[name="herF_gast"]:checked')?.value || "",
                pcsm: document.getElementById("pcsm_gast")?.value || "",
                pcvm: document.getElementById("pcvm_gast")?.value || "",
                gtfu: user,
            },
        };
        return form3Data;
    } else if (cancer_type === "colo") {
        const res = [];
        document.querySelectorAll('input[name="msiIHC_colo"]').forEach((cb) => {
            if (cb.checked) {
                res.push(cb.value);
            }
        });
        const msiIHC = res.length > 0 ? res.join("; ") : "";
        const form3Data = {
            brf: {
                msiIHC,
                othM: document.getElementById("othM_colo")?.value || "",
                pcsm: document.getElementById("pcsm_colo")?.value || "",
                pcvm: document.getElementById("pcvm_colo")?.value || "",
                mulP: document.querySelector('input[name="mulPRadio_colo"]:checked')?.value || "",
                mulPD: document.getElementById("mulP_desc_colo")?.value || "",
                cofu: user,
            },
        };
        return form3Data;
    } else if (cancer_type === "rect") {
        const res = [];
        document.querySelectorAll('input[name="msiIHC_rect"]').forEach((cb) => {
            if (cb.checked) {
                res.push(cb.value);
            }
        });
        const msiIHC = res.length > 0 ? res.join("; ") : "";
        const form3Data = {
            brf: {
                msiIHC,
                othM: document.getElementById("othM_rect")?.value || "",
                pcsm: document.getElementById("pcsm_rect")?.value || "",
                pcvm: document.getElementById("pcvm_rect")?.value || "",
                mulP: document.querySelector('input[name="mulPRadio_rect"]:checked')?.value || "",
                mulPD: document.getElementById("mulP_desc_rect")?.value || "",
                rcfu: user,
            },
        };
        return form3Data;
    } else if (cancer_type === "anal") {
        const res = [];
        document.querySelectorAll('input[name="msiIHC_anal"]').forEach((cb) => {
            if (cb.checked) {
                res.push(cb.value);
            }
        });
        const msiIHC = res.length > 0 ? res.join("; ") : "";
        const form3Data = {
            brf: {
                msiIHC,
                othM: document.getElementById("othM_anal")?.value || "",
                pcsm: document.getElementById("pcsm_anal")?.value || "",
                pcvm: document.getElementById("pcvm_anal")?.value || "",
                anfu: user,
            },
        };
        return form3Data;
    } else if (cancer_type === "esph") {
        const form3Data = {
            brf: {
                her2IHC: document.querySelector('input[name="her2IHC_esph"]:checked')?.value || "",
                herF: document.querySelector('input[name="herF_esph"]:checked')?.value || "",
                pcsm: document.getElementById("pcsm_esph")?.value || "",
                pcvm: document.getElementById("pcvm_esph")?.value || "",
                etfu: user,
            },
        };
        return form3Data;
    }
}

function validatePatients() {
    function getIds(ct) {
        if (ct === "brst") {
            return {
                bloodSampleY: "bloodSampleY",
                specimenSampleY: "specimenSampleY",
                otherSampleY: "otherSampleY",
                rltSampleY: "rltSampleY",
                pcbSampleY: "pcbSampleY",
                patAge: "patAge",
                customRadio: "customRadio",
                sampleGrade: "sampleGrade",
                customProcedure: "customProcedure",
            };
        } else if (ct === "endm") {
            return {
                bloodSampleY: "bloodSampleY_endm",
                specimenSampleY: "specimenSampleY_endm",
                otherSampleY: "otherSampleY_endm",
                rltSampleY: "rltSampleY_endm",
                pcbSampleY: "pcbSampleY_endm",
                patAge: "patAge_endm",
                customRadio: "customRadio_endm",
                sampleGrade: "sampleGrade_endm",
                customProcedure: "customProcedure_endm",
            };
        } else if (ct === "ceix") {
            return {
                bloodSampleY: "bloodSampleY_ceix",
                specimenSampleY: "specimenSampleY_ceix",
                otherSampleY: "otherSampleY_ceix",
                rltSampleY: "rltSampleY_ceix",
                pcbSampleY: "pcbSampleY_ceix",
                patAge: "patAge_ceix",
                customRadio: "customRadio_ceix",
                sampleGrade: "sampleGrade_ceix",
                customProcedure: "customProcedure_ceix",
            };
        } else if (ct === "ovry") {
            return {
                bloodSampleY: "bloodSampleY_ovry",
                specimenSampleY: "specimenSampleY_ovry",
                otherSampleY: "otherSampleY_ovry",
                rltSampleY: "rltSampleY_ovry",
                pcbSampleY: "pcbSampleY_ovry",
                patAge: "patAge_ovry",
                customRadio: "customRadio_ovry",
                sampleGrade: "sampleGrade_ovry",
                customProcedure: "customProcedure_ovry",
            };
        } else if (ct === "hene") {
            return {
                bloodSampleY: "bloodSampleY_hene",
                specimenSampleY: "specimenSampleY_hene",
                otherSampleY: "otherSampleY_hene",
                rltSampleY: "rltSampleY_hene",
                pcbSampleY: "pcbSampleY_hene",
                patAge: "patAge_hene",
                customRadio: "customRadio_hene",
                sampleGrade: "histGrade_hene",
                customProcedure: "customProcedure_hene",
            };
        } else if (ct === "lung") {
            return {
                bloodSampleY: "bloodSampleY_lung",
                specimenSampleY: "specimenSampleY_lung",
                otherSampleY: "otherSampleY_lung",
                rltSampleY: "rltSampleY_lung",
                pcbSampleY: "pcbSampleY_lung",
                patAge: "patAge_lung",
                customRadio: "customRadio_lung",
                sampleGrade: "sampleGrade_lung",
                customProcedure: "customProcedure_lung",
            };
        } else if (ct === "colo") {
            return {
                bloodSampleY: "bloodSampleY_colo",
                specimenSampleY: "specimenSampleY_colo",
                otherSampleY: "otherSampleY_colo",
                rltSampleY: "rltSampleY_colo",
                pcbSampleY: "pcbSampleY_colo",
                patAge: "patAge_colo",
                customRadio: "customRadio_colo",
                sampleGrade: "sampleGrade_colo",
                customProcedure: "customProcedure_colo",
            };
        } else if (ct === "rect") {
            return {
                bloodSampleY: "bloodSampleY_rect",
                specimenSampleY: "specimenSampleY_rect",
                otherSampleY: "otherSampleY_rect",
                rltSampleY: "rltSampleY_rect",
                pcbSampleY: "pcbSampleY_rect",
                patAge: "patAge_rect",
                customRadio: "customRadio_rect",
                sampleGrade: "sampleGrade_rect",
                customProcedure: "customProcedure_rect",
            };
        } else if (ct === "anal") {
            return {
                bloodSampleY: "bloodSampleY_anal",
                specimenSampleY: "specimenSampleY_anal",
                otherSampleY: "otherSampleY_anal",
                rltSampleY: "rltSampleY_anal",
                pcbSampleY: "pcbSampleY_anal",
                patAge: "patAge_anal",
                customRadio: "customRadio_anal",
                sampleGrade: "sampleGrade_anal",
                customProcedure: "customProcedure_anal",
            };
        } else if (ct === "gast") {
            return {
                bloodSampleY: "bloodSampleY_gast",
                specimenSampleY: "specimenSampleY_gast",
                otherSampleY: "otherSampleY_gast",
                rltSampleY: "rltSampleY_gast",
                pcbSampleY: "pcbSampleY_gast",
                patAge: "patAge_gast",
                customRadio: "customRadio_gast",
                sampleGrade: "sampleGrade_gast",
                customProcedure: "customProcedure_gast",
            };
        } else if (ct === "esph") {
            return {
                bloodSampleY: "bloodSampleY_esph",
                specimenSampleY: "specimenSampleY_esph",
                otherSampleY: "otherSampleY_esph",
                rltSampleY: "rltSampleY_esph",
                pcbSampleY: "pcbSampleY_esph",
                patAge: "patAge_esph",
                customRadio: "customRadio_esph",
                sampleGrade: "sampleGrade_esph",
                customProcedure: "customProcedure_esph",
            };
        }
    }
    const cancer_type = document.getElementById("cancer_type")?.value || ""; // Type of Cancer

    const { bloodSampleY, specimenSampleY, otherSampleY, rltSampleY, pcbSampleY, patAge, customRadio, sampleGrade, customProcedure } = getIds(cancer_type);

    const smtyArray = [];
    const bloodSampleSelected = document.getElementById(bloodSampleY).checked;
    const specimenSampleSelected = document.getElementById(specimenSampleY).checked;
    const otherSampleSelected = document.getElementById(otherSampleY).checked;
    const rltSampleSelected = document.getElementById(rltSampleY).checked;
    const pcbSampleSelected = document.getElementById(pcbSampleY).checked;
    if (bloodSampleSelected) smtyArray.push("B");
    if (specimenSampleSelected) smtyArray.push("S");
    if (otherSampleSelected) smtyArray.push("O");
    if (rltSampleSelected) smtyArray.push("R");
    if (pcbSampleSelected) smtyArray.push("P");
    const smty = smtyArray.join(",");

    const patientInfo = {
        age: document.getElementById(patAge).value, // Assuming 'patAge' is the age input field
        ct: cancer_type, // Type of Cancer
        gndr: document.querySelector(`input[name="${customRadio}"]:checked`)?.value || "", // Gender
        smty: smty || "",
        typ: document.querySelector(`input[name="${customProcedure}"]:checked`)?.value || "", // Type of Procedure
    };

    return patientInfo;
}

function redirectAfterSampleEntry(mode) {
    switch (mode) {
        case "SearchView":
        case "SearchEdit":
            window.location.href = "search.html";
            break;
        case "PendingView":
        case "PendingEdit":
        case "EditFollowUps":
        case "ViewFollowUp":
            window.location.href = "todo.html";
            break;
        case "undefined":
            window.location.href = "home.html";
            break;
        default:
            window.location.href = "statistics.html";

            console.error("Unknown mode:", mode);
    }
}

function saveToFirebase(data, patientInfo) {
    const bioBankId = document.getElementById("bioBankId").value;
    const cancer_type = data?.ie?.ct;
    const timestamp = Math.floor(Date.now() / 1000);
    patientInfo["ts"] = timestamp;

    const mrnData = document.getElementById("mrnNo").value;
    if (bioBankId && mrnData && bioBankId !== "" && mrnData !== "") {
        db.ref(`sef/${cancer_type}/${bioBankId}`).once("value", (snapshot) => {
            const sections = snapshot.val();
            let nextSectionIndex = 1;

            if (sections) {
                const sectionKeys = Object.keys(sections);
                sectionKeys.forEach((key) => {
                    const sectionNumber = parseInt(key.replace("s", ""), 10);
                    if (sectionNumber >= nextSectionIndex) {
                        nextSectionIndex = sectionNumber + 1;
                    }
                });
            }

            let nextSection = `s${nextSectionIndex}`;
            nextSection = localStorage.getItem("lastSection") && localStorage.getItem("lastSection") !== "undefined" ? localStorage.getItem("lastSection") : nextSection;

            const cancer_type = data?.ie?.ct;
            const formattedData = getFormattedData(data, cancer_type);

            db.ref(`sef/${cancer_type}/${bioBankId}/${nextSection}/${timestamp}`)
                .set(formattedData)
                .then(() => {
                    patients(bioBankId, cancer_type, nextSection, patientInfo);
                    alert("Form submitted successfully");
                })
                .catch((error) => {
                    console.error("Error writing to Firebase", error);
                });

            db.ref(`bbnmrn/${mrnData}`)
                .set(bioBankId)
                .then(() => {
                    console.log("stored in bbnmrn");
                })
                .catch((error) => {
                    console.error("Error storing in bbnmrn:", error);
                });

            const dueDate = new Date();
            dueDate.setMinutes(dueDate.getMinutes() + THREE_MONTH_IN_MIN);

            const bioBankPath = `pfw/${bioBankId}`;

            db.ref(bioBankPath)
                .once("value")
                .then((snapshot) => {
                    let mode = localStorage.getItem("mode");

                    if (snapshot.exists()) {
                        redirectAfterSampleEntry(mode);
                    } else {
                        db.ref(bioBankPath)
                            .set(dueDate.getTime()) // Store as Unix timestamp (milliseconds since 1970)
                            .then(() => {
                                redirectAfterSampleEntry(mode);
                            })
                            .catch((error) => {
                                console.error("Error storing in pfw:", error);
                            });
                    }
                })
                .catch((error) => {
                    console.error("Error checking path existence:", error);
                });
        });
    } else if (!bioBankId || bioBankId === "") {
        alert("Biobank ID is missing");
        console.warn("Biobank ID is missing");
    } else if (!mrnData || mrnData === "") {
        alert("MRN Number is missing");
        console.warn("MRN Number is missing");
    } else {
        alert("Biobank ID or MRN Number is missing");
        console.warn("Biobank ID or MRN Number is missing");
    }
}
function getFormattedData(data, cancer_type) {
    const fieldMap = {
        brst: "brf",
        endm: "emf",
        ceix: "cvf",
        ovry: "ovf",
        hene: "henef",
        lung: "luf",
        colo: "cof",
        rect: "rcf",
        anal: "anf",
        gast: "gtf",
        esph: "etf",
    };

    const field = fieldMap[cancer_type];

    if (!field) return undefined;

    return {
        ie: data.ie,
        md: data.md,
        [field]: data.brf,
    };
}
function updateToFirebase(data, patientInfo) {
    const bioBankId = document.getElementById("bioBankId").value;
    const mrnData = document.getElementById("mrnNo").value;
    let mode = localStorage.getItem("mode");

    const timestamp = Math.floor(Date.now() / 1000);
    patientInfo["ts"] = timestamp;

    if (bioBankId && mrnData && bioBankId !== "" && mrnData !== "") {
        const cancer_type = data?.ie?.ct;
        db.ref(`sef/${cancer_type}/${bioBankId}`).once("value", (snapshot) => {
            const formattedData = getFormattedData(data, cancer_type);

            if (snapshot && snapshot.exists()) {
                const sections = snapshot.val();
                const sectionKeys = Object.keys(sections);
                let lastSection = sectionKeys[sectionKeys.length - 1];
                lastSection = localStorage.getItem("lastSection") && localStorage.getItem("lastSection") !== "undefined" ? localStorage.getItem("lastSection") : lastSection;

                db.ref(`sef/${cancer_type}/${bioBankId}/${lastSection}/${timestamp}`)
                    .set(formattedData)
                    .then(() => {
                        let user = sessionStorage.getItem("userName");

                        let act = {
                            mode: "",
                            user: user,
                        };

                        const finalizeUpdate = () => {
                            alert("Form updated successfully ");
                            redirectAfterSampleEntry(mode);
                        };

                        if (mode === "SearchEdit" || mode === "PendingEdit") {
                            db.ref(`act/${cancer_type}/${bioBankId}/${lastSection}`)
                                .set(act)
                                .then(() => {
                                    patients(bioBankId, cancer_type, lastSection, patientInfo);
                                    finalizeUpdate();
                                })
                                .catch((error) => {
                                    console.error("Error setting new act: ", error);
                                });
                        } else {
                            finalizeUpdate();
                        }
                    })
                    .catch((error) => {
                        console.error("Error writing to Firebase", error);
                    });
            } else {
                const firstSection = `s1`;
                db.ref(`sef/${cancer_type}/${bioBankId}/${firstSection}/${timestamp}`)
                    .set(formattedData)
                    .then(() => {
                        patients(bioBankId, cancer_type, firstSection, patientInfo);
                    })
                    .catch((error) => {
                        console.error("Error writing to Firebase", error);
                    });
            }
        });
    } else if (!bioBankId || bioBankId === "") {
        alert("Biobank ID is missing");
    } else if (!mrnData || mrnData === "") {
        alert("MRN Number is missing");
    } else {
        alert("Biobank ID or MRN Number is missing");
    }
}

function patients(biobankId, cancer_type, section, patientInfo) {
    db.ref(`Patients/${biobankId}/${cancer_type}/${section}`)
        .set(patientInfo)
        .then(() => {
            localStorage.setItem("BioVal", "");
        })
        .catch((error) => {
            console.error("Error writing to Firebase", error);
        });
}

const upUrlParams = new URLSearchParams(window.location.search);
const update = upUrlParams.get("update");

function pages_display(mode, cancer_type, bioBankId, seq, timestampKey) {
    localStorage.setItem("bioBankId", bioBankId);
    localStorage.setItem("lastSection", seq);
    localStorage.setItem("cancer_type", cancer_type);
    if (seq != "") {
        var dataPath = `sef/${cancer_type}/${bioBankId}/${seq}/${timestampKey}`;
    } else {
        var dataPath = `Fw/${bioBankId}/${timestampKey}`;
    }

    localStorage.setItem("bioid", bioBankId);
    localStorage.setItem("mode", mode);

    sessionStorage.removeItem("formData");

    if (mode != "") {
        db.ref(dataPath)
            .once("value")
            .then((snapshot) => {
                if (snapshot.exists()) {
                    const data = snapshot.val();
                    sessionStorage.setItem("formData", JSON.stringify(data));
                    switch (mode) {
                        case "SearchView":
                        case "PendingView":
                            localStorage.setItem("selectedGrid", "");
                            window.location.href = `default.html?hideMnrId=true`;
                            break;
                        case "SearchEdit":
                        case "PendingEdit":
                            localStorage.setItem("selectedGrid", "");
                            window.location.href = `default.html?update=true`;
                            break;
                        case "EditFollowUps":
                            localStorage.setItem("selectedGrid", "");
                            window.location.href = `default.html?mode=view#tab2`;
                            break;
                        case "ViewFollowUp":
                            localStorage.setItem("selectedGrid", "");
                            window.location.href = `default.html?mode=view`;
                            break;

                        default:
                            console.error("Unknown mode:", mode);
                    }
                } else {
                    console.error("No data found at the specified path");
                }
            })
            .catch((error) => {
                console.error("Error fetching data:", error);
            });
    } else if (mode === "") {
        localStorage.setItem("selectedGrid", "");
        window.location.href = "default.html";
    }
}

// Breast Cancer
async function fillIeForm(ieData) {
    // Helper Function
    const gridData = (gridValue, type) => {
        return new Promise((resolve) => {
            const gridVal = gridValue;
            if (gridVal) {
                let parts = gridVal.split("/");
                let boxID = parts[0];
                db.ref(`bn/BR/${type}`)
                    .once("value")
                    .then((snapshot) => {
                        let boxIDs = snapshot.val();
                        const boxEntry = Object.entries(boxIDs).find(([id, name]) => id === boxID);
                        if (boxEntry) {
                            const [id, name] = boxEntry;
                            parts[0] = name;
                            const updatedgridNo = parts.join("/");

                            resolve(updatedgridNo);
                        } else {
                            resolve(gridVal); // If no match found, resolve with original value
                        }
                    });
            } else {
                resolve(null); // If invalid or empty, resolve with null
            }
        });
    };
    // Helper Function
    const formatTimestamp = (timestamp) => {
        if (!timestamp) return { date: "", time: "" };

        const dateObj = new Date(timestamp * 1000);

        const date = dateObj.toISOString().split("T")[0];
        const time = dateObj.toTimeString().split(" ")[0];
        return { date, time };
    };

    const bioid = localStorage.getItem("bioid");
    const bioidParts = bioid.match(/^([A-Za-z]+)(\d+)$/);
    if (bioidParts) {
        const prefix = bioidParts[1];
        let number = bioidParts[2];
        const paddedNumber = number.padStart(4, "0");
        document.getElementById("bioBankId").value = `${prefix}${paddedNumber}`;
    }

    if (ieData.cnst) document.querySelector(`input[name="customConsent"][value="${ieData.cnst}"]`).checked = true || "";

    document.getElementById("cancer_type").value = ieData.ct || "";
    toggleCancerSampleEntry(ieData.ct);

    document.getElementById("patAge").value = ieData.ag || "";

    if (ieData.sx) document.querySelector(`input[name="customRadio"][value="${ieData.sx}"]`).checked = true || "";

    if (ieData.tpr) document.querySelector(`input[name="customProcedure"][value="${ieData.tpr}"]`).checked = true || "";

    document.getElementById("procedureDetail").value = ieData.dpr || "";

    document.getElementById("surgeonName_brst").value = ieData.srn;
    document.getElementById("otherDr_brst").value = ieData.srnOth;

    if (ieData.mts) document.querySelector(`input[name="MetastasisSample"][value="${ieData.mts}"]`).checked = true || "";
    document.getElementById("eventSelection").value = ieData.es;
    if (ieData.dm) document.querySelector(`input[name="denovo"][value="${ieData.dm}"]`).checked = true || "";
    document.getElementById("mpt_age").value = ieData.ag_ms || "";
    document.getElementById("mpt_site").value = ieData.site || "";
    document.getElementById("mpt_rs").value = ieData.rcpt || "";
    if (ieData.ss) document.querySelector(`input[name="specimenSample"][value="${ieData.ss}"]`).checked = true || "";

    const [ftGridNo, fnGridNo, plasmaGridNo, SerumGridNo, BuffyGridNo, otherGridNo, rltSgridNo, pcSgridNo, srt, spt, brt, bpt, sprt, sppt, osrt, ospt, rsrt, rspt, psrt, pspt] = await Promise.all([
        gridData(ieData.ftg, "sb"),
        gridData(ieData.fng, "sb"),
        gridData(ieData.bpg, "bb"),
        gridData(ieData.bsg, "bb"),
        gridData(ieData.bbcg, "bb"),
        gridData(ieData.osg, "bb"),
        gridData(ieData.rlt, "rlt"),
        gridData(ieData.pc, "pcb"),
        formatTimestamp(ieData.srt),
        formatTimestamp(ieData.spt),
        formatTimestamp(ieData.brt),
        formatTimestamp(ieData.bpt),
        formatTimestamp(ieData.sprt),
        formatTimestamp(ieData.sppt),
        formatTimestamp(ieData.osrt),
        formatTimestamp(ieData.ospt),
        formatTimestamp(ieData.rsrt),
        formatTimestamp(ieData.rspt),
        formatTimestamp(ieData.psrt),
        formatTimestamp(ieData.pspt),
    ]);
    specimenSample();
    document.getElementById("ft_tubes").value = ieData.nft || "";
    document.getElementById("ftgrid").value = ftGridNo || "";
    document.getElementById("fn_tubes").value = ieData.nfn || "";
    document.getElementById("fngrid").value = fnGridNo || "";

    if (ieData.bs) document.querySelector(`input[name="bloodSample"][value="${ieData.bs}"]`).checked = true || "";
    bloodSample();
    document.getElementById("PlasmagridNo").value = plasmaGridNo || ""; // Set the resolved value
    document.getElementById("SerumgridNo").value = SerumGridNo || "";
    document.getElementById("bufferCoatgridNo").value = BuffyGridNo || "";

    if (ieData.osmp) document.querySelector(`input[name="otherSample"][value="${ieData.osmp}"]`).checked = true || "";
    otherSample();

    document.getElementById("OSgridNo").value = otherGridNo || "";
    document.getElementById("otSampleDesc").value = ieData.osdsc || "";

    if (ieData.rltS) document.querySelector(`input[name="rltSample"][value="${ieData.rltS}"]`).checked = true || "";
    rltSample();
    document.getElementById("rltSgridNo").value = rltSgridNo || "";

    if (ieData.pcS) document.querySelector(`input[name="pcbSample"][value="${ieData.pcS}"]`).checked = true || "";
    if (ieData.pssvl !== undefined && ieData.pssvl !== "") document.querySelector(`input[name="pcbV"][value="${ieData.pssvl}"]`).checked = true || "";
    pcbSample();
    document.getElementById("pcSgridNo").value = pcSgridNo || "";

    if (ieData.iss) document.querySelector(`input[name="IschemicRadio"][value="${ieData.iss}"]`).checked = true || "";

    if (ieData.nact) document.querySelector(`input[name="NACT"][value="${ieData.nact}"]`).checked = true || "";
    NactYes();
    document.getElementById("nactEff").value = ieData.nactEff || "";
    document.getElementById("NACT_cycle").value = ieData.nactdc || "";
    document.getElementById("NACT_cycle_D").value = ieData.nactdlc || "";
    document.getElementById("processedBy").value = ieData.prb || "";

    if (ieData.scpt) document.querySelector(`input[name="processedRadio"][value="${ieData.scpt}"]`).checked = true || "";

    sampleReceive();
    document.getElementById("BprocessedBy").value = ieData.bspb || "";
    document.getElementById("SprocessedBy").value = ieData.sspb || "";
    document.getElementById("OprocessedBy").value = ieData.ospb || "";
    document.getElementById("RLTprocessedBy").value = ieData.rltpb || "";
    document.getElementById("PCprocessedBy").value = ieData.psspb || "";

    document.getElementById("sefdataEB").value = ieData.sef_ub || "";

    document.getElementById("sampleReceivedDate").value = srt.date;
    document.getElementById("sampleReceivedTime").value = srt.time;

    document.getElementById("sampleProcessedDate").value = spt.date;
    document.getElementById("sampleProcessedTime").value = spt.time;

    document.getElementById("bloodSampleReceivedDate").value = brt.date;
    document.getElementById("bloodSampleReceivedTime").value = brt.time;

    document.getElementById("bloodSampleProcessedDate").value = bpt.date;
    document.getElementById("bloodSampleProcessedTime").value = bpt.time;

    document.getElementById("SpecimenSampleReceivedDate").value = sprt.date;
    document.getElementById("SpecimenSampleReceivedTime").value = sprt.time;

    document.getElementById("SpecimenSampleProcessedDate").value = sppt.date;
    document.getElementById("SpecimenSampleProcessedTime").value = sppt.time;

    document.getElementById("OtherSampleReceivedDate").value = osrt.date;
    document.getElementById("OtherSampleReceivedTime").value = osrt.time;

    document.getElementById("OtherSampleProcessedDate").value = ospt.date;
    document.getElementById("OtherSampleProcessedTime").value = ospt.time;

    document.getElementById("RLTSampleReceivedDate").value = rsrt.date;
    document.getElementById("RLTSampleReceivedTime").value = rsrt.time;

    document.getElementById("RLTSampleProcessedDate").value = rspt.date;
    document.getElementById("RLTSampleProcessedTime").value = rspt.time;

    document.getElementById("PCSampleReceivedDate").value = psrt.date;
    document.getElementById("PCSampleReceivedTime").value = psrt.time;

    document.getElementById("PCSampleProcessedDate").value = pspt.date;
    document.getElementById("PCSampleProcessedTime").value = pspt.time;
}

// Gastric Cancer
async function fillIeForm_gast(ieData) {
    // Helper Function
    const gridData = (gridValue, type) => {
        return new Promise((resolve) => {
            const gridVal = gridValue;
            if (gridVal) {
                let parts = gridVal.split("/");
                let boxID = parts[0];
                db.ref(`bn/ST/${type}`)
                    .once("value")
                    .then((snapshot) => {
                        let boxIDs = snapshot.val();
                        const boxEntry = Object.entries(boxIDs).find(([id, name]) => id === boxID);
                        if (boxEntry) {
                            const [id, name] = boxEntry;
                            parts[0] = name;
                            const updatedgridNo = parts.join("/");

                            resolve(updatedgridNo);
                        } else {
                            resolve(gridVal); // If no match found, resolve with original value
                        }
                    });
            } else {
                resolve(null); // If invalid or empty, resolve with null
            }
        });
    };
    // Helper Function
    const formatTimestamp = (timestamp) => {
        if (!timestamp) return { date: "", time: "" };

        const dateObj = new Date(timestamp * 1000);

        const date = dateObj.toISOString().split("T")[0];
        const time = dateObj.toTimeString().split(" ")[0];
        return { date, time };
    };

    const bioid = localStorage.getItem("bioid");
    const bioidParts = bioid.match(/^([A-Za-z]+)(\d+)$/);
    if (bioidParts) {
        const prefix = bioidParts[1];
        let number = bioidParts[2];
        const paddedNumber = number.padStart(4, "0");
        document.getElementById("bioBankId").value = `${prefix}${paddedNumber}`;
    }

    if (ieData.cnst) document.querySelector(`input[name="customConsent"][value="${ieData.cnst}"]`).checked = true || "";

    document.getElementById("cancer_type").value = ieData.ct || "";
    toggleCancerSampleEntry(ieData.ct);

    document.getElementById("patAge_gast").value = ieData.ag || "";

    if (ieData.sx) document.querySelector(`input[name="customRadio_gast"][value="${ieData.sx}"]`).checked = true || "";

    if (ieData.tpr) document.querySelector(`input[name="customProcedure_gast"][value="${ieData.tpr}"]`).checked = true || "";

    document.getElementById("procedureDetail_gast").value = ieData.dpr || "";

    document.getElementById("surgeonName_gast").value = ieData.srn;
    document.getElementById("otherDr_gast").value = ieData.srnOth;

    if (ieData.mts) document.querySelector(`input[name="MetastasisSample_gast"][value="${ieData.mts}"]`).checked = true || "";
    document.getElementById("eventSelection_gast").value = ieData.es;
    if (ieData.dm) document.querySelector(`input[name="denovo_gast"][value="${ieData.dm}"]`).checked = true || "";
    document.getElementById("mpt_age_gast").value = ieData.ag_ms || "";
    // document.getElementById("mpt_site_gast").value = ieData.site || "";
    // document.getElementById("mpt_site_Oth_gast").value = ieData.siteOth || "";
    document.getElementById("relT_gast").value = ieData.relT || "";
    document.getElementById("relT_Oth_gast").value = ieData.relTOth || "";
    // document.getElementById("disT_gast").value = ieData.disT || "";
    // document.getElementById("disT_Oth_gast").value = ieData.disTOth || "";
    if (ieData.ss) document.querySelector(`input[name="specimenSample_gast"][value="${ieData.ss}"]`).checked = true || "";

    const [ftGridNo, fnGridNo, plasmaGridNo, SerumGridNo, BuffyGridNo, otherGridNo, rltSgridNo, pcSgridNo, srt, spt, brt, bpt, sprt, sppt, osrt, ospt, rsrt, rspt, psrt, pspt] = await Promise.all([
        gridData(ieData.ftg, "sb"),
        gridData(ieData.fng, "sb"),
        gridData(ieData.bpg, "bb"),
        gridData(ieData.bsg, "bb"),
        gridData(ieData.bbcg, "bb"),
        gridData(ieData.osg, "bb"),
        gridData(ieData.rlt, "rlt"),
        gridData(ieData.pc, "pcb"),
        formatTimestamp(ieData.srt),
        formatTimestamp(ieData.spt),
        formatTimestamp(ieData.brt),
        formatTimestamp(ieData.bpt),
        formatTimestamp(ieData.sprt),
        formatTimestamp(ieData.sppt),
        formatTimestamp(ieData.osrt),
        formatTimestamp(ieData.ospt),
        formatTimestamp(ieData.rsrt),
        formatTimestamp(ieData.rspt),
        formatTimestamp(ieData.psrt),
        formatTimestamp(ieData.pspt),
    ]);
    specimenSample_gast();
    document.getElementById("ft_tubes_gast").value = ieData.nft || "";
    document.getElementById("ftgrid_gast").value = ftGridNo || "";
    document.getElementById("fn_tubes_gast").value = ieData.nfn || "";
    document.getElementById("fngrid_gast").value = fnGridNo || "";

    if (ieData.bs) document.querySelector(`input[name="bloodSample_gast"][value="${ieData.bs}"]`).checked = true || "";
    bloodSample_gast();
    document.getElementById("PlasmagridNo_gast").value = plasmaGridNo || ""; // Set the resolved value
    document.getElementById("SerumgridNo_gast").value = SerumGridNo || "";
    document.getElementById("bufferCoatgridNo_gast").value = BuffyGridNo || "";

    if (ieData.osmp) document.querySelector(`input[name="otherSample_gast"][value="${ieData.osmp}"]`).checked = true || "";
    otherSample_gast();

    document.getElementById("OSgridNo_gast").value = otherGridNo || "";
    document.getElementById("otSampleDesc_gast").value = ieData.osdsc || "";

    if (ieData.rltS) document.querySelector(`input[name="rltSample_gast"][value="${ieData.rltS}"]`).checked = true || "";
    rltSample_gast();
    document.getElementById("rltSgridNo_gast").value = rltSgridNo || "";

    if (ieData.pcS) document.querySelector(`input[name="pcbSample_gast"][value="${ieData.pcS}"]`).checked = true || "";
    if (ieData.pssvl !== undefined && ieData.pssvl !== "") document.querySelector(`input[name="pcbV_gast"][value="${ieData.pssvl}"]`).checked = true || "";
    pcbSample_gast();
    document.getElementById("pcSgridNo_gast").value = pcSgridNo || "";

    if (ieData.iss) document.querySelector(`input[name="IschemicRadio_gast"][value="${ieData.iss}"]`).checked = true || "";

    if (ieData.nact) document.querySelector(`input[name="NACT_gast"][value="${ieData.nact}"]`).checked = true || "";
    NactYes_gast();
    document.getElementById("nactEff_gast").value = ieData.nactEff || "";
    document.getElementById("nactEff_Oth_gast").value = ieData.nactEffOth || "";
    document.getElementById("NACT_cycle_gast").value = ieData.nactdc || "";
    document.getElementById("NACT_cycle_D_gast").value = ieData.nactdlc || "";
    document.getElementById("processedBy_gast").value = ieData.prb || "";

    if (ieData.scpt) document.querySelector(`input[name="processedRadio_gast"][value="${ieData.scpt}"]`).checked = true || "";

    sampleReceive_gast();
    document.getElementById("BprocessedBy_gast").value = ieData.bspb || "";
    document.getElementById("SprocessedBy_gast").value = ieData.sspb || "";
    document.getElementById("OprocessedBy_gast").value = ieData.ospb || "";
    document.getElementById("RLTprocessedBy_gast").value = ieData.rltpb || "";
    document.getElementById("PCprocessedBy_gast").value = ieData.psspb || "";

    document.getElementById("sefdataEB_gast").value = ieData.sef_ub || "";

    document.getElementById("sampleReceivedDate_gast").value = srt.date;
    document.getElementById("sampleReceivedTime_gast").value = srt.time;

    document.getElementById("sampleProcessedDate_gast").value = spt.date;
    document.getElementById("sampleProcessedTime_gast").value = spt.time;

    document.getElementById("bloodSampleReceivedDate_gast").value = brt.date;
    document.getElementById("bloodSampleReceivedTime_gast").value = brt.time;

    document.getElementById("bloodSampleProcessedDate_gast").value = bpt.date;
    document.getElementById("bloodSampleProcessedTime_gast").value = bpt.time;

    document.getElementById("SpecimenSampleReceivedDate_gast").value = sprt.date;
    document.getElementById("SpecimenSampleReceivedTime_gast").value = sprt.time;

    document.getElementById("SpecimenSampleProcessedDate_gast").value = sppt.date;
    document.getElementById("SpecimenSampleProcessedTime_gast").value = sppt.time;

    document.getElementById("OtherSampleReceivedDate_gast").value = osrt.date;
    document.getElementById("OtherSampleReceivedTime_gast").value = osrt.time;

    document.getElementById("OtherSampleProcessedDate_gast").value = ospt.date;
    document.getElementById("OtherSampleProcessedTime_gast").value = ospt.time;

    document.getElementById("RLTSampleReceivedDate_gast").value = rsrt.date;
    document.getElementById("RLTSampleReceivedTime_gast").value = rsrt.time;

    document.getElementById("RLTSampleProcessedDate_gast").value = rspt.date;
    document.getElementById("RLTSampleProcessedTime_gast").value = rspt.time;

    document.getElementById("PCSampleReceivedDate_gast").value = psrt.date;
    document.getElementById("PCSampleReceivedTime_gast").value = psrt.time;

    document.getElementById("PCSampleProcessedDate_gast").value = pspt.date;
    document.getElementById("PCSampleProcessedTime_gast").value = pspt.time;
}

// Esophagus Cancer
async function fillIeForm_esph(ieData) {
    // Helper Function
    const gridData = (gridValue, type) => {
        return new Promise((resolve) => {
            const gridVal = gridValue;
            if (gridVal) {
                let parts = gridVal.split("/");
                let boxID = parts[0];
                db.ref(`bn/EP/${type}`)
                    .once("value")
                    .then((snapshot) => {
                        let boxIDs = snapshot.val();
                        const boxEntry = Object.entries(boxIDs).find(([id, name]) => id === boxID);
                        if (boxEntry) {
                            const [id, name] = boxEntry;
                            parts[0] = name;
                            const updatedgridNo = parts.join("/");

                            resolve(updatedgridNo);
                        } else {
                            resolve(gridVal); // If no match found, resolve with original value
                        }
                    });
            } else {
                resolve(null); // If invalid or empty, resolve with null
            }
        });
    };
    // Helper Function
    const formatTimestamp = (timestamp) => {
        if (!timestamp) return { date: "", time: "" };

        const dateObj = new Date(timestamp * 1000);

        const date = dateObj.toISOString().split("T")[0];
        const time = dateObj.toTimeString().split(" ")[0];
        return { date, time };
    };

    const bioid = localStorage.getItem("bioid");
    const bioidParts = bioid.match(/^([A-Za-z]+)(\d+)$/);
    if (bioidParts) {
        const prefix = bioidParts[1];
        let number = bioidParts[2];
        const paddedNumber = number.padStart(4, "0");
        document.getElementById("bioBankId").value = `${prefix}${paddedNumber}`;
    }

    if (ieData.cnst) document.querySelector(`input[name="customConsent"][value="${ieData.cnst}"]`).checked = true || "";

    document.getElementById("cancer_type").value = ieData.ct || "";
    toggleCancerSampleEntry(ieData.ct);

    document.getElementById("patAge_esph").value = ieData.ag || "";

    if (ieData.sx) document.querySelector(`input[name="customRadio_esph"][value="${ieData.sx}"]`).checked = true || "";

    if (ieData.tpr) document.querySelector(`input[name="customProcedure_esph"][value="${ieData.tpr}"]`).checked = true || "";

    document.getElementById("procedureDetail_esph").value = ieData.dpr || "";

    document.getElementById("surgeonName_esph").value = ieData.srn;
    document.getElementById("otherDr_esph").value = ieData.srnOth;

    if (ieData.mts) document.querySelector(`input[name="MetastasisSample_esph"][value="${ieData.mts}"]`).checked = true || "";
    document.getElementById("eventSelection_esph").value = ieData.es;
    if (ieData.dm) document.querySelector(`input[name="denovo_esph"][value="${ieData.dm}"]`).checked = true || "";
    document.getElementById("mpt_age_esph").value = ieData.ag_ms || "";
    // document.getElementById("mpt_site_esph").value = ieData.site || "";
    // document.getElementById("mpt_site_Oth_esph").value = ieData.siteOth || "";
    document.getElementById("relT_esph").value = ieData.relT || "";
    document.getElementById("relT_Oth_esph").value = ieData.relTOth || "";
    // document.getElementById("disT_esph").value = ieData.disT || "";
    // document.getElementById("disT_Oth_esph").value = ieData.disTOth || "";

    if (ieData.ss) document.querySelector(`input[name="specimenSample_esph"][value="${ieData.ss}"]`).checked = true || "";

    const [ftGridNo, fnGridNo, plasmaGridNo, SerumGridNo, BuffyGridNo, otherGridNo, rltSgridNo, pcSgridNo, srt, spt, brt, bpt, sprt, sppt, osrt, ospt, rsrt, rspt, psrt, pspt] = await Promise.all([
        gridData(ieData.ftg, "sb"),
        gridData(ieData.fng, "sb"),
        gridData(ieData.bpg, "bb"),
        gridData(ieData.bsg, "bb"),
        gridData(ieData.bbcg, "bb"),
        gridData(ieData.osg, "bb"),
        gridData(ieData.rlt, "rlt"),
        gridData(ieData.pc, "pcb"),
        formatTimestamp(ieData.srt),
        formatTimestamp(ieData.spt),
        formatTimestamp(ieData.brt),
        formatTimestamp(ieData.bpt),
        formatTimestamp(ieData.sprt),
        formatTimestamp(ieData.sppt),
        formatTimestamp(ieData.osrt),
        formatTimestamp(ieData.ospt),
        formatTimestamp(ieData.rsrt),
        formatTimestamp(ieData.rspt),
        formatTimestamp(ieData.psrt),
        formatTimestamp(ieData.pspt),
    ]);
    specimenSample_esph();
    document.getElementById("ft_tubes_esph").value = ieData.nft || "";
    document.getElementById("ftgrid_esph").value = ftGridNo || "";
    document.getElementById("fn_tubes_esph").value = ieData.nfn || "";
    document.getElementById("fngrid_esph").value = fnGridNo || "";

    if (ieData.bs) document.querySelector(`input[name="bloodSample_esph"][value="${ieData.bs}"]`).checked = true || "";
    bloodSample_esph();
    document.getElementById("PlasmagridNo_esph").value = plasmaGridNo || ""; // Set the resolved value
    document.getElementById("SerumgridNo_esph").value = SerumGridNo || "";
    document.getElementById("bufferCoatgridNo_esph").value = BuffyGridNo || "";

    if (ieData.osmp) document.querySelector(`input[name="otherSample_esph"][value="${ieData.osmp}"]`).checked = true || "";
    otherSample_esph();

    document.getElementById("OSgridNo_esph").value = otherGridNo || "";
    document.getElementById("otSampleDesc_esph").value = ieData.osdsc || "";

    if (ieData.rltS) document.querySelector(`input[name="rltSample_esph"][value="${ieData.rltS}"]`).checked = true || "";
    rltSample_esph();
    document.getElementById("rltSgridNo_esph").value = rltSgridNo || "";

    if (ieData.pcS) document.querySelector(`input[name="pcbSample_esph"][value="${ieData.pcS}"]`).checked = true || "";
    if (ieData.pssvl !== undefined && ieData.pssvl !== "") document.querySelector(`input[name="pcbV_esph"][value="${ieData.pssvl}"]`).checked = true || "";
    pcbSample_esph();
    document.getElementById("pcSgridNo_esph").value = pcSgridNo || "";

    if (ieData.iss) document.querySelector(`input[name="IschemicRadio_esph"][value="${ieData.iss}"]`).checked = true || "";

    if (ieData.nact) document.querySelector(`input[name="NACT_esph"][value="${ieData.nact}"]`).checked = true || "";
    NactYes_esph();
    document.getElementById("nactEff_esph").value = ieData.nactEff || "";
    document.getElementById("nactEff_Oth_esph").value = ieData.nactEffOth || "";
    document.getElementById("NACT_cycle_esph").value = ieData.nactdc || "";
    document.getElementById("NACT_cycle_D_esph").value = ieData.nactdlc || "";
    document.getElementById("processedBy_esph").value = ieData.prb || "";

    if (ieData.scpt) document.querySelector(`input[name="processedRadio_esph"][value="${ieData.scpt}"]`).checked = true || "";

    sampleReceive_esph();
    document.getElementById("BprocessedBy_esph").value = ieData.bspb || "";
    document.getElementById("SprocessedBy_esph").value = ieData.sspb || "";
    document.getElementById("OprocessedBy_esph").value = ieData.ospb || "";
    document.getElementById("RLTprocessedBy_esph").value = ieData.rltpb || "";
    document.getElementById("PCprocessedBy_esph").value = ieData.psspb || "";

    document.getElementById("sefdataEB_esph").value = ieData.sef_ub || "";

    document.getElementById("sampleReceivedDate_esph").value = srt.date;
    document.getElementById("sampleReceivedTime_esph").value = srt.time;

    document.getElementById("sampleProcessedDate_esph").value = spt.date;
    document.getElementById("sampleProcessedTime_esph").value = spt.time;

    document.getElementById("bloodSampleReceivedDate_esph").value = brt.date;
    document.getElementById("bloodSampleReceivedTime_esph").value = brt.time;

    document.getElementById("bloodSampleProcessedDate_esph").value = bpt.date;
    document.getElementById("bloodSampleProcessedTime_esph").value = bpt.time;

    document.getElementById("SpecimenSampleReceivedDate_esph").value = sprt.date;
    document.getElementById("SpecimenSampleReceivedTime_esph").value = sprt.time;

    document.getElementById("SpecimenSampleProcessedDate_esph").value = sppt.date;
    document.getElementById("SpecimenSampleProcessedTime_esph").value = sppt.time;

    document.getElementById("OtherSampleReceivedDate_esph").value = osrt.date;
    document.getElementById("OtherSampleReceivedTime_esph").value = osrt.time;

    document.getElementById("OtherSampleProcessedDate_esph").value = ospt.date;
    document.getElementById("OtherSampleProcessedTime_esph").value = ospt.time;

    document.getElementById("RLTSampleReceivedDate_esph").value = rsrt.date;
    document.getElementById("RLTSampleReceivedTime_esph").value = rsrt.time;

    document.getElementById("RLTSampleProcessedDate_esph").value = rspt.date;
    document.getElementById("RLTSampleProcessedTime_esph").value = rspt.time;

    document.getElementById("PCSampleReceivedDate_esph").value = psrt.date;
    document.getElementById("PCSampleReceivedTime_esph").value = psrt.time;

    document.getElementById("PCSampleProcessedDate_esph").value = pspt.date;
    document.getElementById("PCSampleProcessedTime_esph").value = pspt.time;
}

// Anal Cancer
async function fillIeForm_anal(ieData) {
    // Helper Function
    const gridData = (gridValue, type) => {
        return new Promise((resolve) => {
            const gridVal = gridValue;
            if (gridVal) {
                let parts = gridVal.split("/");
                let boxID = parts[0];
                db.ref(`bn/AN/${type}`)
                    .once("value")
                    .then((snapshot) => {
                        let boxIDs = snapshot.val();
                        const boxEntry = Object.entries(boxIDs).find(([id, name]) => id === boxID);
                        if (boxEntry) {
                            const [id, name] = boxEntry;
                            parts[0] = name;
                            const updatedgridNo = parts.join("/");

                            resolve(updatedgridNo);
                        } else {
                            resolve(gridVal); // If no match found, resolve with original value
                        }
                    });
            } else {
                resolve(null); // If invalid or empty, resolve with null
            }
        });
    };
    // Helper Function
    const formatTimestamp = (timestamp) => {
        if (!timestamp) return { date: "", time: "" };

        const dateObj = new Date(timestamp * 1000);

        const date = dateObj.toISOString().split("T")[0];
        const time = dateObj.toTimeString().split(" ")[0];
        return { date, time };
    };

    const bioid = localStorage.getItem("bioid");
    const bioidParts = bioid.match(/^([A-Za-z]+)(\d+)$/);
    if (bioidParts) {
        const prefix = bioidParts[1];
        let number = bioidParts[2];
        const paddedNumber = number.padStart(4, "0");
        document.getElementById("bioBankId").value = `${prefix}${paddedNumber}`;
    }

    if (ieData.cnst) document.querySelector(`input[name="customConsent"][value="${ieData.cnst}"]`).checked = true || "";

    document.getElementById("cancer_type").value = ieData.ct || "";
    toggleCancerSampleEntry(ieData.ct);

    document.getElementById("patAge_anal").value = ieData.ag || "";

    if (ieData.sx) document.querySelector(`input[name="customRadio_anal"][value="${ieData.sx}"]`).checked = true || "";

    if (ieData.tpr) document.querySelector(`input[name="customProcedure_anal"][value="${ieData.tpr}"]`).checked = true || "";

    document.getElementById("procedureDetail_anal").value = ieData.dpr || "";

    document.getElementById("surgeonName_anal").value = ieData.srn;
    document.getElementById("otherDr_anal").value = ieData.srnOth;

    if (ieData.mts) document.querySelector(`input[name="MetastasisSample_anal"][value="${ieData.mts}"]`).checked = true || "";
    document.getElementById("eventSelection_anal").value = ieData.es;
    if (ieData.dm) document.querySelector(`input[name="denovo_anal"][value="${ieData.dm}"]`).checked = true || "";
    document.getElementById("mpt_age_anal").value = ieData.ag_ms || "";
    // document.getElementById("mpt_site_anal").value = ieData.site || "";
    // document.getElementById("mpt_site_Oth_anal").value = ieData.siteOth || "";

    if (ieData.mps) document.querySelector(`input[name="mps_anal"][value="${ieData.mps}"]`).checked = true || "";
    document.getElementById("mps_op2_Oth_anal").value = ieData.mpsOth || "";

    if (ieData.ss) document.querySelector(`input[name="specimenSample_anal"][value="${ieData.ss}"]`).checked = true || "";

    const [ftGridNo, fnGridNo, plasmaGridNo, SerumGridNo, BuffyGridNo, otherGridNo, rltSgridNo, pcSgridNo, srt, spt, brt, bpt, sprt, sppt, osrt, ospt, rsrt, rspt, psrt, pspt] = await Promise.all([
        gridData(ieData.ftg, "sb"),
        gridData(ieData.fng, "sb"),
        gridData(ieData.bpg, "bb"),
        gridData(ieData.bsg, "bb"),
        gridData(ieData.bbcg, "bb"),
        gridData(ieData.osg, "bb"),
        gridData(ieData.rlt, "rlt"),
        gridData(ieData.pc, "pcb"),
        formatTimestamp(ieData.srt),
        formatTimestamp(ieData.spt),
        formatTimestamp(ieData.brt),
        formatTimestamp(ieData.bpt),
        formatTimestamp(ieData.sprt),
        formatTimestamp(ieData.sppt),
        formatTimestamp(ieData.osrt),
        formatTimestamp(ieData.ospt),
        formatTimestamp(ieData.rsrt),
        formatTimestamp(ieData.rspt),
        formatTimestamp(ieData.psrt),
        formatTimestamp(ieData.pspt),
    ]);
    specimenSample_anal();
    document.getElementById("ft_tubes_anal").value = ieData.nft || "";
    document.getElementById("ftgrid_anal").value = ftGridNo || "";
    document.getElementById("fn_tubes_anal").value = ieData.nfn || "";
    document.getElementById("fngrid_anal").value = fnGridNo || "";

    if (ieData.bs) document.querySelector(`input[name="bloodSample_anal"][value="${ieData.bs}"]`).checked = true || "";
    bloodSample_anal();
    document.getElementById("PlasmagridNo_anal").value = plasmaGridNo || ""; // Set the resolved value
    document.getElementById("SerumgridNo_anal").value = SerumGridNo || "";
    document.getElementById("bufferCoatgridNo_anal").value = BuffyGridNo || "";

    if (ieData.osmp) document.querySelector(`input[name="otherSample_anal"][value="${ieData.osmp}"]`).checked = true || "";
    otherSample_anal();

    document.getElementById("OSgridNo_anal").value = otherGridNo || "";
    document.getElementById("otSampleDesc_anal").value = ieData.osdsc || "";

    if (ieData.rltS) document.querySelector(`input[name="rltSample_anal"][value="${ieData.rltS}"]`).checked = true || "";
    rltSample_anal();
    document.getElementById("rltSgridNo_anal").value = rltSgridNo || "";

    if (ieData.pcS) document.querySelector(`input[name="pcbSample_anal"][value="${ieData.pcS}"]`).checked = true || "";
    if (ieData.pssvl !== undefined && ieData.pssvl !== "") document.querySelector(`input[name="pcbV_anal"][value="${ieData.pssvl}"]`).checked = true || "";
    pcbSample_anal();
    document.getElementById("pcSgridNo_anal").value = pcSgridNo || "";

    if (ieData.iss) document.querySelector(`input[name="IschemicRadio_anal"][value="${ieData.iss}"]`).checked = true || "";

    if (ieData.nact) document.querySelector(`input[name="NACT_anal"][value="${ieData.nact}"]`).checked = true || "";
    NactYes_anal();
    document.getElementById("nactEff_anal").value = ieData.nactEff || "";
    toggleNACTEff_anal();
    document.getElementById("nactEff_Oth_anal").value = ieData.nactEffOth || "";
    document.getElementById("NACT_cycle_anal").value = ieData.nactdc || "";
    document.getElementById("NACT_cycle_D_anal").value = ieData.nactdlc || "";
    document.getElementById("processedBy_anal").value = ieData.prb || "";

    if (ieData.scpt) document.querySelector(`input[name="processedRadio_anal"][value="${ieData.scpt}"]`).checked = true || "";

    sampleReceive_anal();
    document.getElementById("BprocessedBy_anal").value = ieData.bspb || "";
    document.getElementById("SprocessedBy_anal").value = ieData.sspb || "";
    document.getElementById("OprocessedBy_anal").value = ieData.ospb || "";
    document.getElementById("RLTprocessedBy_anal").value = ieData.rltpb || "";
    document.getElementById("PCprocessedBy_anal").value = ieData.psspb || "";

    document.getElementById("sefdataEB_anal").value = ieData.sef_ub || "";

    document.getElementById("sampleReceivedDate_anal").value = srt.date;
    document.getElementById("sampleReceivedTime_anal").value = srt.time;

    document.getElementById("sampleProcessedDate_anal").value = spt.date;
    document.getElementById("sampleProcessedTime_anal").value = spt.time;

    document.getElementById("bloodSampleReceivedDate_anal").value = brt.date;
    document.getElementById("bloodSampleReceivedTime_anal").value = brt.time;

    document.getElementById("bloodSampleProcessedDate_anal").value = bpt.date;
    document.getElementById("bloodSampleProcessedTime_anal").value = bpt.time;

    document.getElementById("SpecimenSampleReceivedDate_anal").value = sprt.date;
    document.getElementById("SpecimenSampleReceivedTime_anal").value = sprt.time;

    document.getElementById("SpecimenSampleProcessedDate_anal").value = sppt.date;
    document.getElementById("SpecimenSampleProcessedTime_anal").value = sppt.time;

    document.getElementById("OtherSampleReceivedDate_anal").value = osrt.date;
    document.getElementById("OtherSampleReceivedTime_anal").value = osrt.time;

    document.getElementById("OtherSampleProcessedDate_anal").value = ospt.date;
    document.getElementById("OtherSampleProcessedTime_anal").value = ospt.time;

    document.getElementById("RLTSampleReceivedDate_anal").value = rsrt.date;
    document.getElementById("RLTSampleReceivedTime_anal").value = rsrt.time;

    document.getElementById("RLTSampleProcessedDate_anal").value = rspt.date;
    document.getElementById("RLTSampleProcessedTime_anal").value = rspt.time;

    document.getElementById("PCSampleReceivedDate_anal").value = psrt.date;
    document.getElementById("PCSampleReceivedTime_anal").value = psrt.time;

    document.getElementById("PCSampleProcessedDate_anal").value = pspt.date;
    document.getElementById("PCSampleProcessedTime_anal").value = pspt.time;
}

// Colorectal Cancer
async function fillIeForm_colo(ieData) {
    // Helper Function
    const gridData = (gridValue, type) => {
        return new Promise((resolve) => {
            const gridVal = gridValue;
            if (gridVal) {
                let parts = gridVal.split("/");
                let boxID = parts[0];
                db.ref(`bn/CO/${type}`)
                    .once("value")
                    .then((snapshot) => {
                        let boxIDs = snapshot.val();
                        const boxEntry = Object.entries(boxIDs).find(([id, name]) => id === boxID);
                        if (boxEntry) {
                            const [id, name] = boxEntry;
                            parts[0] = name;
                            const updatedgridNo = parts.join("/");

                            resolve(updatedgridNo);
                        } else {
                            resolve(gridVal); // If no match found, resolve with original value
                        }
                    });
            } else {
                resolve(null); // If invalid or empty, resolve with null
            }
        });
    };
    // Helper Function
    const formatTimestamp = (timestamp) => {
        if (!timestamp) return { date: "", time: "" };

        const dateObj = new Date(timestamp * 1000);

        const date = dateObj.toISOString().split("T")[0];
        const time = dateObj.toTimeString().split(" ")[0];
        return { date, time };
    };

    const bioid = localStorage.getItem("bioid");
    const bioidParts = bioid.match(/^([A-Za-z]+)(\d+)$/);
    if (bioidParts) {
        const prefix = bioidParts[1];
        let number = bioidParts[2];
        const paddedNumber = number.padStart(4, "0");
        document.getElementById("bioBankId").value = `${prefix}${paddedNumber}`;
    }

    if (ieData.cnst) document.querySelector(`input[name="customConsent"][value="${ieData.cnst}"]`).checked = true || "";

    document.getElementById("cancer_type").value = ieData.ct || "";
    toggleCancerSampleEntry(ieData.ct);

    document.getElementById("patAge_colo").value = ieData.ag || "";

    if (ieData.sx) document.querySelector(`input[name="customRadio_colo"][value="${ieData.sx}"]`).checked = true || "";

    if (ieData.tpr) document.querySelector(`input[name="customProcedure_colo"][value="${ieData.tpr}"]`).checked = true || "";

    document.getElementById("procedureDetail_colo").value = ieData.dpr || "";

    document.getElementById("surgeonName_colo").value = ieData.srn;
    document.getElementById("otherDr_colo").value = ieData.srnOth;

    if (ieData.mts) document.querySelector(`input[name="MetastasisSample_colo"][value="${ieData.mts}"]`).checked = true || "";
    document.getElementById("eventSelection_colo").value = ieData.es;
    if (ieData.dm) document.querySelector(`input[name="denovo_colo"][value="${ieData.dm}"]`).checked = true || "";
    document.getElementById("mpt_age_colo").value = ieData.ag_ms || "";
    // document.getElementById("mpt_site_colo").value = ieData.site || "";
    // document.getElementById("mpt_site_Oth_colo").value = ieData.siteOth || "";
    if (ieData.mps) document.querySelector(`input[name="mps_colo"][value="${ieData.mps}"]`).checked = true || "";
    document.getElementById("mps_op2_Oth_colo").value = ieData.mpsOth || "";

    if (ieData.ss) document.querySelector(`input[name="specimenSample_colo"][value="${ieData.ss}"]`).checked = true || "";

    const [ftGridNo, fnGridNo, plasmaGridNo, SerumGridNo, BuffyGridNo, otherGridNo, rltSgridNo, pcSgridNo, srt, spt, brt, bpt, sprt, sppt, osrt, ospt, rsrt, rspt, psrt, pspt] = await Promise.all([
        gridData(ieData.ftg, "sb"),
        gridData(ieData.fng, "sb"),
        gridData(ieData.bpg, "bb"),
        gridData(ieData.bsg, "bb"),
        gridData(ieData.bbcg, "bb"),
        gridData(ieData.osg, "bb"),
        gridData(ieData.rlt, "rlt"),
        gridData(ieData.pc, "pcb"),
        formatTimestamp(ieData.srt),
        formatTimestamp(ieData.spt),
        formatTimestamp(ieData.brt),
        formatTimestamp(ieData.bpt),
        formatTimestamp(ieData.sprt),
        formatTimestamp(ieData.sppt),
        formatTimestamp(ieData.osrt),
        formatTimestamp(ieData.ospt),
        formatTimestamp(ieData.rsrt),
        formatTimestamp(ieData.rspt),
        formatTimestamp(ieData.psrt),
        formatTimestamp(ieData.pspt),
    ]);
    specimenSample_colo();
    document.getElementById("ft_tubes_colo").value = ieData.nft || "";
    document.getElementById("ftgrid_colo").value = ftGridNo || "";
    document.getElementById("fn_tubes_colo").value = ieData.nfn || "";
    document.getElementById("fngrid_colo").value = fnGridNo || "";

    if (ieData.bs) document.querySelector(`input[name="bloodSample_colo"][value="${ieData.bs}"]`).checked = true || "";
    bloodSample_colo();
    document.getElementById("PlasmagridNo_colo").value = plasmaGridNo || ""; // Set the resolved value
    document.getElementById("SerumgridNo_colo").value = SerumGridNo || "";
    document.getElementById("bufferCoatgridNo_colo").value = BuffyGridNo || "";

    if (ieData.osmp) document.querySelector(`input[name="otherSample_colo"][value="${ieData.osmp}"]`).checked = true || "";
    otherSample_colo();

    document.getElementById("OSgridNo_colo").value = otherGridNo || "";
    document.getElementById("otSampleDesc_colo").value = ieData.osdsc || "";

    if (ieData.rltS) document.querySelector(`input[name="rltSample_colo"][value="${ieData.rltS}"]`).checked = true || "";
    rltSample_colo();
    document.getElementById("rltSgridNo_colo").value = rltSgridNo || "";

    if (ieData.pcS) document.querySelector(`input[name="pcbSample_colo"][value="${ieData.pcS}"]`).checked = true || "";
    if (ieData.pssvl !== undefined && ieData.pssvl !== "") document.querySelector(`input[name="pcbV_colo"][value="${ieData.pssvl}"]`).checked = true || "";
    pcbSample_colo();
    document.getElementById("pcSgridNo_colo").value = pcSgridNo || "";

    if (ieData.iss) document.querySelector(`input[name="IschemicRadio_colo"][value="${ieData.iss}"]`).checked = true || "";

    if (ieData.nact) document.querySelector(`input[name="NACT_colo"][value="${ieData.nact}"]`).checked = true || "";
    NactYes_colo();
    document.getElementById("nactEff_colo").value = ieData.nactEff || "";
    toggleNACTEff_colo();
    document.getElementById("nactEff_Oth_colo").value = ieData.nactEffOth || "";
    document.getElementById("NACT_cycle_colo").value = ieData.nactdc || "";
    document.getElementById("NACT_cycle_D_colo").value = ieData.nactdlc || "";
    document.getElementById("processedBy_colo").value = ieData.prb || "";

    if (ieData.scpt) document.querySelector(`input[name="processedRadio_colo"][value="${ieData.scpt}"]`).checked = true || "";

    sampleReceive_colo();
    document.getElementById("BprocessedBy_colo").value = ieData.bspb || "";
    document.getElementById("SprocessedBy_colo").value = ieData.sspb || "";
    document.getElementById("OprocessedBy_colo").value = ieData.ospb || "";
    document.getElementById("RLTprocessedBy_colo").value = ieData.rltpb || "";
    document.getElementById("PCprocessedBy_colo").value = ieData.psspb || "";

    document.getElementById("sefdataEB_colo").value = ieData.sef_ub || "";

    document.getElementById("sampleReceivedDate_colo").value = srt.date;
    document.getElementById("sampleReceivedTime_colo").value = srt.time;

    document.getElementById("sampleProcessedDate_colo").value = spt.date;
    document.getElementById("sampleProcessedTime_colo").value = spt.time;

    document.getElementById("bloodSampleReceivedDate_colo").value = brt.date;
    document.getElementById("bloodSampleReceivedTime_colo").value = brt.time;

    document.getElementById("bloodSampleProcessedDate_colo").value = bpt.date;
    document.getElementById("bloodSampleProcessedTime_colo").value = bpt.time;

    document.getElementById("SpecimenSampleReceivedDate_colo").value = sprt.date;
    document.getElementById("SpecimenSampleReceivedTime_colo").value = sprt.time;

    document.getElementById("SpecimenSampleProcessedDate_colo").value = sppt.date;
    document.getElementById("SpecimenSampleProcessedTime_colo").value = sppt.time;

    document.getElementById("OtherSampleReceivedDate_colo").value = osrt.date;
    document.getElementById("OtherSampleReceivedTime_colo").value = osrt.time;

    document.getElementById("OtherSampleProcessedDate_colo").value = ospt.date;
    document.getElementById("OtherSampleProcessedTime_colo").value = ospt.time;

    document.getElementById("RLTSampleReceivedDate_colo").value = rsrt.date;
    document.getElementById("RLTSampleReceivedTime_colo").value = rsrt.time;

    document.getElementById("RLTSampleProcessedDate_colo").value = rspt.date;
    document.getElementById("RLTSampleProcessedTime_colo").value = rspt.time;

    document.getElementById("PCSampleReceivedDate_colo").value = psrt.date;
    document.getElementById("PCSampleReceivedTime_colo").value = psrt.time;

    document.getElementById("PCSampleProcessedDate_colo").value = pspt.date;
    document.getElementById("PCSampleProcessedTime_colo").value = pspt.time;
}
async function fillIeForm_rect(ieData) {
    // Helper Function
    const gridData = (gridValue, type) => {
        return new Promise((resolve) => {
            const gridVal = gridValue;
            if (gridVal) {
                let parts = gridVal.split("/");
                let boxID = parts[0];
                db.ref(`bn/RC/${type}`)
                    .once("value")
                    .then((snapshot) => {
                        let boxIDs = snapshot.val();
                        const boxEntry = Object.entries(boxIDs).find(([id, name]) => id === boxID);
                        if (boxEntry) {
                            const [id, name] = boxEntry;
                            parts[0] = name;
                            const updatedgridNo = parts.join("/");

                            resolve(updatedgridNo);
                        } else {
                            resolve(gridVal); // If no match found, resolve with original value
                        }
                    });
            } else {
                resolve(null); // If invalid or empty, resolve with null
            }
        });
    };
    // Helper Function
    const formatTimestamp = (timestamp) => {
        if (!timestamp) return { date: "", time: "" };

        const dateObj = new Date(timestamp * 1000);

        const date = dateObj.toISOString().split("T")[0];
        const time = dateObj.toTimeString().split(" ")[0];
        return { date, time };
    };

    const bioid = localStorage.getItem("bioid");
    const bioidParts = bioid.match(/^([A-Za-z]+)(\d+)$/);
    if (bioidParts) {
        const prefix = bioidParts[1];
        let number = bioidParts[2];
        const paddedNumber = number.padStart(4, "0");
        document.getElementById("bioBankId").value = `${prefix}${paddedNumber}`;
    }

    if (ieData.cnst) document.querySelector(`input[name="customConsent"][value="${ieData.cnst}"]`).checked = true || "";

    document.getElementById("cancer_type").value = ieData.ct || "";
    toggleCancerSampleEntry(ieData.ct);

    document.getElementById("patAge_rect").value = ieData.ag || "";

    if (ieData.sx) document.querySelector(`input[name="customRadio_rect"][value="${ieData.sx}"]`).checked = true || "";

    if (ieData.tpr) document.querySelector(`input[name="customProcedure_rect"][value="${ieData.tpr}"]`).checked = true || "";

    document.getElementById("procedureDetail_rect").value = ieData.dpr || "";

    document.getElementById("surgeonName_rect").value = ieData.srn;
    document.getElementById("otherDr_rect").value = ieData.srnOth;

    if (ieData.mts) document.querySelector(`input[name="MetastasisSample_rect"][value="${ieData.mts}"]`).checked = true || "";
    document.getElementById("eventSelection_rect").value = ieData.es;
    if (ieData.dm) document.querySelector(`input[name="denovo_rect"][value="${ieData.dm}"]`).checked = true || "";
    document.getElementById("mpt_age_rect").value = ieData.ag_ms || "";
    // document.getElementById("mpt_site_rect").value = ieData.site || "";
    // document.getElementById("mpt_site_Oth_rect").value = ieData.siteOth || "";
    if (ieData.mps) document.querySelector(`input[name="mps_rect"][value="${ieData.mps}"]`).checked = true || "";
    document.getElementById("mps_op2_Oth_rect").value = ieData.mpsOth || "";

    if (ieData.ss) document.querySelector(`input[name="specimenSample_rect"][value="${ieData.ss}"]`).checked = true || "";

    const [ftGridNo, fnGridNo, plasmaGridNo, SerumGridNo, BuffyGridNo, otherGridNo, rltSgridNo, pcSgridNo, srt, spt, brt, bpt, sprt, sppt, osrt, ospt, rsrt, rspt, psrt, pspt] = await Promise.all([
        gridData(ieData.ftg, "sb"),
        gridData(ieData.fng, "sb"),
        gridData(ieData.bpg, "bb"),
        gridData(ieData.bsg, "bb"),
        gridData(ieData.bbcg, "bb"),
        gridData(ieData.osg, "bb"),
        gridData(ieData.rlt, "rlt"),
        gridData(ieData.pc, "pcb"),
        formatTimestamp(ieData.srt),
        formatTimestamp(ieData.spt),
        formatTimestamp(ieData.brt),
        formatTimestamp(ieData.bpt),
        formatTimestamp(ieData.sprt),
        formatTimestamp(ieData.sppt),
        formatTimestamp(ieData.osrt),
        formatTimestamp(ieData.ospt),
        formatTimestamp(ieData.rsrt),
        formatTimestamp(ieData.rspt),
        formatTimestamp(ieData.psrt),
        formatTimestamp(ieData.pspt),
    ]);
    specimenSample_rect();
    document.getElementById("ft_tubes_rect").value = ieData.nft || "";
    document.getElementById("ftgrid_rect").value = ftGridNo || "";
    document.getElementById("fn_tubes_rect").value = ieData.nfn || "";
    document.getElementById("fngrid_rect").value = fnGridNo || "";

    if (ieData.bs) document.querySelector(`input[name="bloodSample_rect"][value="${ieData.bs}"]`).checked = true || "";
    bloodSample_rect();
    document.getElementById("PlasmagridNo_rect").value = plasmaGridNo || ""; // Set the resolved value
    document.getElementById("SerumgridNo_rect").value = SerumGridNo || "";
    document.getElementById("bufferCoatgridNo_rect").value = BuffyGridNo || "";

    if (ieData.osmp) document.querySelector(`input[name="otherSample_rect"][value="${ieData.osmp}"]`).checked = true || "";
    otherSample_rect();

    document.getElementById("OSgridNo_rect").value = otherGridNo || "";
    document.getElementById("otSampleDesc_rect").value = ieData.osdsc || "";

    if (ieData.rltS) document.querySelector(`input[name="rltSample_rect"][value="${ieData.rltS}"]`).checked = true || "";
    rltSample_rect();
    document.getElementById("rltSgridNo_rect").value = rltSgridNo || "";

    if (ieData.pcS) document.querySelector(`input[name="pcbSample_rect"][value="${ieData.pcS}"]`).checked = true || "";
    if (ieData.pssvl !== undefined && ieData.pssvl !== "") document.querySelector(`input[name="pcbV_rect"][value="${ieData.pssvl}"]`).checked = true || "";
    pcbSample_rect();
    document.getElementById("pcSgridNo_rect").value = pcSgridNo || "";

    if (ieData.iss) document.querySelector(`input[name="IschemicRadio_rect"][value="${ieData.iss}"]`).checked = true || "";

    if (ieData.nact) document.querySelector(`input[name="NACT_rect"][value="${ieData.nact}"]`).checked = true || "";
    NactYes_rect();
    document.getElementById("nactEff_rect").value = ieData.nactEff || "";
    toggleNACTEff_rect();
    document.getElementById("nactEff_Oth_rect").value = ieData.nactEffOth || "";
    document.getElementById("NACT_cycle_rect").value = ieData.nactdc || "";
    document.getElementById("NACT_cycle_D_rect").value = ieData.nactdlc || "";

    if (ieData.nart) document.querySelector(`input[name="NART_rect"][value="${ieData.nart}"]`).checked = true || "";
    NartYes_rect();

    document.getElementById("NART_cycle_D_rect").value = ieData.nartdc || "";
    document.getElementById("NART_cycle_T_rect").value = ieData.narttc || "";
    document.getElementById("NART_cycle_DC_rect").value = ieData.nartdcc || "";

    document.getElementById("processedBy_rect").value = ieData.prb || "";

    if (ieData.scpt) document.querySelector(`input[name="processedRadio_rect"][value="${ieData.scpt}"]`).checked = true || "";

    sampleReceive_rect();
    document.getElementById("BprocessedBy_rect").value = ieData.bspb || "";
    document.getElementById("SprocessedBy_rect").value = ieData.sspb || "";
    document.getElementById("OprocessedBy_rect").value = ieData.ospb || "";
    document.getElementById("RLTprocessedBy_rect").value = ieData.rltpb || "";
    document.getElementById("PCprocessedBy_rect").value = ieData.psspb || "";

    document.getElementById("sefdataEB_rect").value = ieData.sef_ub || "";

    document.getElementById("sampleReceivedDate_rect").value = srt.date;
    document.getElementById("sampleReceivedTime_rect").value = srt.time;

    document.getElementById("sampleProcessedDate_rect").value = spt.date;
    document.getElementById("sampleProcessedTime_rect").value = spt.time;

    document.getElementById("bloodSampleReceivedDate_rect").value = brt.date;
    document.getElementById("bloodSampleReceivedTime_rect").value = brt.time;

    document.getElementById("bloodSampleProcessedDate_rect").value = bpt.date;
    document.getElementById("bloodSampleProcessedTime_rect").value = bpt.time;

    document.getElementById("SpecimenSampleReceivedDate_rect").value = sprt.date;
    document.getElementById("SpecimenSampleReceivedTime_rect").value = sprt.time;

    document.getElementById("SpecimenSampleProcessedDate_rect").value = sppt.date;
    document.getElementById("SpecimenSampleProcessedTime_rect").value = sppt.time;

    document.getElementById("OtherSampleReceivedDate_rect").value = osrt.date;
    document.getElementById("OtherSampleReceivedTime_rect").value = osrt.time;

    document.getElementById("OtherSampleProcessedDate_rect").value = ospt.date;
    document.getElementById("OtherSampleProcessedTime_rect").value = ospt.time;

    document.getElementById("RLTSampleReceivedDate_rect").value = rsrt.date;
    document.getElementById("RLTSampleReceivedTime_rect").value = rsrt.time;

    document.getElementById("RLTSampleProcessedDate_rect").value = rspt.date;
    document.getElementById("RLTSampleProcessedTime_rect").value = rspt.time;

    document.getElementById("PCSampleReceivedDate_rect").value = psrt.date;
    document.getElementById("PCSampleReceivedTime_rect").value = psrt.time;

    document.getElementById("PCSampleProcessedDate_rect").value = pspt.date;
    document.getElementById("PCSampleProcessedTime_rect").value = pspt.time;
}
// Lung Cancer
async function fillIeForm_lung(ieData) {
    // Helper Function
    const gridData = (gridValue, type) => {
        return new Promise((resolve) => {
            const gridVal = gridValue;
            if (gridVal) {
                let parts = gridVal.split("/");
                let boxID = parts[0];
                db.ref(`bn/LU/${type}`)
                    .once("value")
                    .then((snapshot) => {
                        let boxIDs = snapshot.val();
                        const boxEntry = Object.entries(boxIDs).find(([id, name]) => id === boxID);
                        if (boxEntry) {
                            const [id, name] = boxEntry;
                            parts[0] = name;
                            const updatedgridNo = parts.join("/");

                            resolve(updatedgridNo);
                        } else {
                            resolve(gridVal); // If no match found, resolve with original value
                        }
                    });
            } else {
                resolve(null); // If invalid or empty, resolve with null
            }
        });
    };
    // Helper Function
    const formatTimestamp = (timestamp) => {
        if (!timestamp) return { date: "", time: "" };

        const dateObj = new Date(timestamp * 1000);

        const date = dateObj.toISOString().split("T")[0];
        const time = dateObj.toTimeString().split(" ")[0];
        return { date, time };
    };

    const bioid = localStorage.getItem("bioid");
    const bioidParts = bioid.match(/^([A-Za-z]+)(\d+)$/);
    if (bioidParts) {
        const prefix = bioidParts[1];
        let number = bioidParts[2];
        const paddedNumber = number.padStart(4, "0");
        document.getElementById("bioBankId").value = `${prefix}${paddedNumber}`;
    }

    if (ieData.cnst) document.querySelector(`input[name="customConsent"][value="${ieData.cnst}"]`).checked = true || "";

    document.getElementById("cancer_type").value = ieData.ct || "";
    toggleCancerSampleEntry(ieData.ct);

    document.getElementById("patAge_lung").value = ieData.ag || "";

    if (ieData.sx) document.querySelector(`input[name="customRadio_lung"][value="${ieData.sx}"]`).checked = true || "";

    if (ieData.tpr) document.querySelector(`input[name="customProcedure_lung"][value="${ieData.tpr}"]`).checked = true || "";

    document.getElementById("procedureDetail_lung").value = ieData.dpr || "";

    document.getElementById("surgeonName_lung").value = ieData.srn;
    document.getElementById("otherDr_lung").value = ieData.srnOth;

    if (ieData.mts) document.querySelector(`input[name="MetastasisSample_lung"][value="${ieData.mts}"]`).checked = true || "";
    document.getElementById("eventSelection_lung").value = ieData.es;
    if (ieData.dm) document.querySelector(`input[name="denovo_lung"][value="${ieData.dm}"]`).checked = true || "";
    document.getElementById("mpt_age_lung").value = ieData.ag_ms || "";
    document.getElementById("mpt_site_lung").value = ieData.site || "";
    toggle_mptS();
    document.getElementById("mpt_site_Oth_lung").value = ieData.siteOth || "";

    document.getElementById("syncT_lung").value = ieData.syncT || "";
    document.getElementById("priT_lung").value = ieData.priT || "";
    document.getElementById("specID_lung").value = ieData.specID || "";

    if (ieData.ss) document.querySelector(`input[name="specimenSample_lung"][value="${ieData.ss}"]`).checked = true || "";

    const [ftGridNo, fnGridNo, plasmaGridNo, SerumGridNo, BuffyGridNo, otherGridNo, rltSgridNo, pcSgridNo, srt, spt, brt, bpt, sprt, sppt, osrt, ospt, rsrt, rspt, psrt, pspt] = await Promise.all([
        gridData(ieData.ftg, "sb"),
        gridData(ieData.fng, "sb"),
        gridData(ieData.bpg, "bb"),
        gridData(ieData.bsg, "bb"),
        gridData(ieData.bbcg, "bb"),
        gridData(ieData.osg, "bb"),
        gridData(ieData.rlt, "rlt"),
        gridData(ieData.pc, "pcb"),
        formatTimestamp(ieData.srt),
        formatTimestamp(ieData.spt),
        formatTimestamp(ieData.brt),
        formatTimestamp(ieData.bpt),
        formatTimestamp(ieData.sprt),
        formatTimestamp(ieData.sppt),
        formatTimestamp(ieData.osrt),
        formatTimestamp(ieData.ospt),
        formatTimestamp(ieData.rsrt),
        formatTimestamp(ieData.rspt),
        formatTimestamp(ieData.psrt),
        formatTimestamp(ieData.pspt),
    ]);
    specimenSample_lung();
    document.getElementById("ft_tubes_lung").value = ieData.nft || "";
    document.getElementById("ftgrid_lung").value = ftGridNo || "";
    document.getElementById("fn_tubes_lung").value = ieData.nfn || "";
    document.getElementById("fngrid_lung").value = fnGridNo || "";

    if (ieData.bs) document.querySelector(`input[name="bloodSample_lung"][value="${ieData.bs}"]`).checked = true || "";
    bloodSample_lung();
    document.getElementById("PlasmagridNo_lung").value = plasmaGridNo || ""; // Set the resolved value
    document.getElementById("SerumgridNo_lung").value = SerumGridNo || "";
    document.getElementById("bufferCoatgridNo_lung").value = BuffyGridNo || "";

    if (ieData.osmp) document.querySelector(`input[name="otherSample_lung"][value="${ieData.osmp}"]`).checked = true || "";
    otherSample_lung();

    document.getElementById("OSgridNo_lung").value = otherGridNo || "";
    document.getElementById("otSampleDesc_lung").value = ieData.osdsc || "";

    if (ieData.rltS) document.querySelector(`input[name="rltSample_lung"][value="${ieData.rltS}"]`).checked = true || "";
    rltSample_lung();
    document.getElementById("rltSgridNo_lung").value = rltSgridNo || "";

    if (ieData.pcS) document.querySelector(`input[name="pcbSample_lung"][value="${ieData.pcS}"]`).checked = true || "";
    if (ieData.pssvl) document.querySelector(`input[name="pcbV_lung"][value="${ieData.pssvl}"]`).checked = true || "";
    pcbSample_lung();
    document.getElementById("pcSgridNo_lung").value = pcSgridNo || "";

    if (ieData.iss) document.querySelector(`input[name="IschemicRadio_lung"][value="${ieData.iss}"]`).checked = true || "";

    if (ieData.nact) document.querySelector(`input[name="NACT_lung"][value="${ieData.nact}"]`).checked = true || "";
    NactYes_lung();
    document.getElementById("nactEff_lung").value = ieData.nactEff || "";
    TreatmentEff_lung();
    document.getElementById("pRVT_lung").value = ieData.pRVT || "";
    pRVT_C_lung();
    document.getElementById("pRVT_Oth_lung").value = ieData.pRVTOth || "";
    document.getElementById("pN_lung").value = ieData.pN || "";
    pN_C_lung();
    document.getElementById("pN_Oth_lung").value = ieData.pNOth || "";
    document.getElementById("pS_lung").value = ieData.pS || "";
    pS_C_lung();
    document.getElementById("pS_Oth_lung").value = ieData.pSOth || "";
    document.getElementById("inf_lung").value = ieData.inf || "";
    document.getElementById("NACT_cycle_lung").value = ieData.nactdc || "";
    document.getElementById("NACT_cycle_D_lung").value = ieData.nactdlc || "";
    document.getElementById("processedBy_lung").value = ieData.prb || "";

    if (ieData.scpt) document.querySelector(`input[name="processedRadio_lung"][value="${ieData.scpt}"]`).checked = true || "";

    sampleReceive_lung();
    document.getElementById("BprocessedBy_lung").value = ieData.bspb || "";
    document.getElementById("SprocessedBy_lung").value = ieData.sspb || "";
    document.getElementById("OprocessedBy_lung").value = ieData.ospb || "";
    document.getElementById("RLTprocessedBy_lung").value = ieData.rltpb || "";
    document.getElementById("PCprocessedBy_lung").value = ieData.psspb || "";

    document.getElementById("sefdataEB_lung").value = ieData.sef_ub || "";

    document.getElementById("sampleReceivedDate_lung").value = srt.date;
    document.getElementById("sampleReceivedTime_lung").value = srt.time;

    document.getElementById("sampleProcessedDate_lung").value = spt.date;
    document.getElementById("sampleProcessedTime_lung").value = spt.time;

    document.getElementById("bloodSampleReceivedDate_lung").value = brt.date;
    document.getElementById("bloodSampleReceivedTime_lung").value = brt.time;

    document.getElementById("bloodSampleProcessedDate_lung").value = bpt.date;
    document.getElementById("bloodSampleProcessedTime_lung").value = bpt.time;

    document.getElementById("SpecimenSampleReceivedDate_lung").value = sprt.date;
    document.getElementById("SpecimenSampleReceivedTime_lung").value = sprt.time;

    document.getElementById("SpecimenSampleProcessedDate_lung").value = sppt.date;
    document.getElementById("SpecimenSampleProcessedTime_lung").value = sppt.time;

    document.getElementById("OtherSampleReceivedDate_lung").value = osrt.date;
    document.getElementById("OtherSampleReceivedTime_lung").value = osrt.time;

    document.getElementById("OtherSampleProcessedDate_lung").value = ospt.date;
    document.getElementById("OtherSampleProcessedTime_lung").value = ospt.time;

    document.getElementById("RLTSampleReceivedDate_lung").value = rsrt.date;
    document.getElementById("RLTSampleReceivedTime_lung").value = rsrt.time;

    document.getElementById("RLTSampleProcessedDate_lung").value = rspt.date;
    document.getElementById("RLTSampleProcessedTime_lung").value = rspt.time;

    document.getElementById("PCSampleReceivedDate_lung").value = psrt.date;
    document.getElementById("PCSampleReceivedTime_lung").value = psrt.time;

    document.getElementById("PCSampleProcessedDate_lung").value = pspt.date;
    document.getElementById("PCSampleProcessedTime_lung").value = pspt.time;
}

// Head and Neck Cancer
async function fillIeForm_hene(ieData) {
    // Helper Function
    const gridData = (gridValue, type) => {
        return new Promise((resolve) => {
            const gridVal = gridValue;
            if (gridVal) {
                let parts = gridVal.split("/");
                let boxID = parts[0];
                db.ref(`bn/HN/${type}`)
                    .once("value")
                    .then((snapshot) => {
                        let boxIDs = snapshot.val();
                        const boxEntry = Object.entries(boxIDs).find(([id, name]) => id === boxID);
                        if (boxEntry) {
                            const [id, name] = boxEntry;
                            parts[0] = name;
                            const updatedgridNo = parts.join("/");

                            resolve(updatedgridNo);
                        } else {
                            resolve(gridVal); // If no match found, resolve with original value
                        }
                    });
            } else {
                resolve(null); // If invalid or empty, resolve with null
            }
        });
    };
    // Helper Function
    const formatTimestamp = (timestamp) => {
        if (!timestamp) return { date: "", time: "" };

        const dateObj = new Date(timestamp * 1000);

        const date = dateObj.toISOString().split("T")[0];
        const time = dateObj.toTimeString().split(" ")[0];
        return { date, time };
    };

    try {
        const bioid = localStorage.getItem("bioid");
        const bioidParts = bioid.match(/^([A-Za-z]+)(\d+)$/);
        if (bioidParts) {
            const prefix = bioidParts[1];
            let number = bioidParts[2];
            const paddedNumber = number.padStart(4, "0");
            document.getElementById("bioBankId").value = `${prefix}${paddedNumber}`;
        }

        if (ieData.cnst) document.querySelector(`input[name="customConsent"][value="${ieData.cnst}"]`).checked = true || "";

        document.getElementById("cancer_type").value = ieData.ct || "";
        toggleCancerSampleEntry(ieData.ct);

        document.getElementById("patAge_hene").value = ieData.ag || "";

        if (ieData.sx) document.querySelector(`input[name="customRadio_hene"][value="${ieData.sx}"]`).checked = true || "";

        if (ieData.tpr) document.querySelector(`input[name="customProcedure_hene"][value="${ieData.tpr}"]`).checked = true || "";

        document.getElementById("procedureDetail_hene").value = ieData.dpr || "";

        document.getElementById("surgeonName_hene").value = ieData.srn;
        document.getElementById("otherDr_hene").value = ieData.srnOth;

        if (ieData.mts) document.querySelector(`input[name="MetastasisSample_hene"][value="${ieData.mts}"]`).checked = true || "";
        document.getElementById("eventSelection_hene").value = ieData.es;
        if (ieData.dm) document.querySelector(`input[name="denovo_hene"][value="${ieData.dm}"]`).checked = true || "";
        document.getElementById("mpt_age_hene").value = ieData.ag_ms || "";
        document.getElementById("mpt_site_hene").value = ieData.site || "";
        document.getElementById("mpt_rs_hene").value = ieData.rcpt || "";
        if (ieData.ss) document.querySelector(`input[name="specimenSample_hene"][value="${ieData.ss}"]`).checked = true || "";

        const [ftGridNo, fnGridNo, plasmaGridNo, SerumGridNo, BuffyGridNo, otherGridNo, rltSgridNo, pcSgridNo, srt, spt, brt, bpt, sprt, sppt, osrt, ospt, rsrt, rspt, psrt, pspt] = await Promise.all([
            gridData(ieData.ftg, "sb"),
            gridData(ieData.fng, "sb"),
            gridData(ieData.bpg, "bb"),
            gridData(ieData.bsg, "bb"),
            gridData(ieData.bbcg, "bb"),
            gridData(ieData.osg, "bb"),
            gridData(ieData.rlt, "rlt"),
            gridData(ieData.pc, "pcb"),
            formatTimestamp(ieData.srt),
            formatTimestamp(ieData.spt),
            formatTimestamp(ieData.brt),
            formatTimestamp(ieData.bpt),
            formatTimestamp(ieData.sprt),
            formatTimestamp(ieData.sppt),
            formatTimestamp(ieData.osrt),
            formatTimestamp(ieData.ospt),
            formatTimestamp(ieData.rsrt),
            formatTimestamp(ieData.rspt),
            formatTimestamp(ieData.psrt),
            formatTimestamp(ieData.pspt),
        ]);
        specimenSample_hene();
        document.getElementById("ft_tubes_hene").value = ieData.nft || "";
        document.getElementById("ftgrid_hene").value = ftGridNo || "";
        document.getElementById("fn_tubes_hene").value = ieData.nfn || "";
        document.getElementById("fngrid_hene").value = fnGridNo || "";

        if (ieData.bs) document.querySelector(`input[name="bloodSample_hene"][value="${ieData.bs}"]`).checked = true || "";
        bloodSample_hene();
        document.getElementById("PlasmagridNo_hene").value = plasmaGridNo || ""; // Set the resolved value
        document.getElementById("SerumgridNo_hene").value = SerumGridNo || "";
        document.getElementById("bufferCoatgridNo_hene").value = BuffyGridNo || "";

        if (ieData.osmp) document.querySelector(`input[name="otherSample_hene"][value="${ieData.osmp}"]`).checked = true || "";
        otherSample_hene();

        document.getElementById("OSgridNo_hene").value = otherGridNo || "";
        document.getElementById("otSampleDesc_hene").value = ieData.osdsc || "";

        if (ieData.rltS) document.querySelector(`input[name="rltSample_hene"][value="${ieData.rltS}"]`).checked = true || "";
        rltSample_hene();
        document.getElementById("rltSgridNo_hene").value = rltSgridNo || "";

        if (ieData.pcS) document.querySelector(`input[name="pcbSample_hene"][value="${ieData.pcS}"]`).checked = true || "";
        if (ieData.pssvl !== undefined && ieData.pssvl !== "") document.querySelector(`input[name="pcbV_hene"][value="${ieData.pssvl}"]`).checked = true || "";
        pcbSample_hene();
        document.getElementById("pcSgridNo_hene").value = pcSgridNo || "";

        if (ieData.iss) document.querySelector(`input[name="IschemicRadio_hene"][value="${ieData.iss}"]`).checked = true || "";

        if (ieData.nact) document.querySelector(`input[name="NACT_hene"][value="${ieData.nact}"]`).checked = true || "";
        NactYes_hene();
        document.getElementById("NACT_cycle_hene").value = ieData.nactdc || "";
        document.getElementById("NACT_cycle_D_hene").value = ieData.nactdlc || "";

        // NART
        if (ieData.nart) document.querySelector(`input[name="NART_hene"][value="${ieData.nart}"]`).checked = true || "";
        NartYes_hene();

        document.getElementById("NART_cycle_D_hene").value = ieData.nartdc || "";
        document.getElementById("NART_cycle_T_hene").value = ieData.narttc || "";
        document.getElementById("NART_cycle_DC_hene").value = ieData.nartdcc || "";
        document.getElementById("processedBy_hene").value = ieData.prb || "";

        if (ieData.scpt) document.querySelector(`input[name="processedRadio_hene"][value="${ieData.scpt}"]`).checked = true || "";

        sampleReceive_hene();
        document.getElementById("BprocessedBy_hene").value = ieData.bspb || "";
        document.getElementById("SprocessedBy_hene").value = ieData.sspb || "";
        document.getElementById("OprocessedBy_hene").value = ieData.ospb || "";
        document.getElementById("RLTprocessedBy_hene").value = ieData.rltpb || "";
        document.getElementById("PCprocessedBy_hene").value = ieData.psspb || "";

        document.getElementById("sefdataEB_hene").value = ieData.sef_ub || "";

        document.getElementById("sampleReceivedDate_hene").value = srt.date;
        document.getElementById("sampleReceivedTime_hene").value = srt.time;

        document.getElementById("sampleProcessedDate_hene").value = spt.date;
        document.getElementById("sampleProcessedTime_hene").value = spt.time;

        document.getElementById("bloodSampleReceivedDate_hene").value = brt.date;
        document.getElementById("bloodSampleReceivedTime_hene").value = brt.time;

        document.getElementById("bloodSampleProcessedDate_hene").value = bpt.date;
        document.getElementById("bloodSampleProcessedTime_hene").value = bpt.time;

        document.getElementById("SpecimenSampleReceivedDate_hene").value = sprt.date;
        document.getElementById("SpecimenSampleReceivedTime_hene").value = sprt.time;

        document.getElementById("SpecimenSampleProcessedDate_hene").value = sppt.date;
        document.getElementById("SpecimenSampleProcessedTime_hene").value = sppt.time;

        document.getElementById("OtherSampleReceivedDate_hene").value = osrt.date;
        document.getElementById("OtherSampleReceivedTime_hene").value = osrt.time;

        document.getElementById("OtherSampleProcessedDate_hene").value = ospt.date;
        document.getElementById("OtherSampleProcessedTime_hene").value = ospt.time;

        document.getElementById("RLTSampleReceivedDate_hene").value = rsrt.date;
        document.getElementById("RLTSampleReceivedTime_hene").value = rsrt.time;

        document.getElementById("RLTSampleProcessedDate_hene").value = rspt.date;
        document.getElementById("RLTSampleProcessedTime_hene").value = rspt.time;

        document.getElementById("PCSampleReceivedDate_hene").value = psrt.date;
        document.getElementById("PCSampleReceivedTime_hene").value = psrt.time;

        document.getElementById("PCSampleProcessedDate_hene").value = pspt.date;
        document.getElementById("PCSampleProcessedTime_hene").value = pspt.time;
    } catch (error) {
        console.error("Error filling IE form for HENE:", error);
    }
}

// Endometrium Cancer
async function fillIeForm_endm(ieData) {
    try {
        // Helper Function
        const gridData = (gridValue, type) => {
            return new Promise((resolve) => {
                const gridVal = gridValue;
                if (gridVal) {
                    let parts = gridVal.split("/");
                    let boxID = parts[0];
                    db.ref(`bn/EM/${type}`)
                        .once("value")
                        .then((snapshot) => {
                            let boxIDs = snapshot.val();
                            const boxEntry = Object.entries(boxIDs).find(([id, name]) => id === boxID);
                            if (boxEntry) {
                                const [id, name] = boxEntry;
                                parts[0] = name;
                                const updatedgridNo = parts.join("/");
                                resolve(updatedgridNo);
                            } else {
                                resolve(gridVal); // If no match found, resolve with original value
                            }
                        });
                } else {
                    resolve(null); // If invalid or empty, resolve with null
                }
            });
        };
        // Helper Function
        const formatTimestamp = (timestamp) => {
            if (!timestamp) return { date: "", time: "" };

            const dateObj = new Date(timestamp * 1000);

            const date = dateObj.toISOString().split("T")[0];
            const time = dateObj.toTimeString().split(" ")[0];
            return { date, time };
        };

        const bioid = localStorage.getItem("bioid");
        const bioidParts = bioid.match(/^([A-Za-z]+)(\d+)$/);
        if (bioidParts) {
            const prefix = bioidParts[1];
            let number = bioidParts[2];
            const paddedNumber = number.padStart(4, "0");
            document.getElementById("bioBankId").value = `${prefix}${paddedNumber}`;
        }

        if (ieData.cnst) document.querySelector(`input[name="customConsent"][value="${ieData.cnst}"]`).checked = true || "";

        const cancerTypeField = document.getElementById("cancer_type");
        cancerTypeField.value = ieData.ct || "";
        toggleCancerSampleEntry(ieData.ct);
        cancerTypeField.dispatchEvent(new Event("change"));

        document.getElementById("patAge_endm").value = ieData.ag || "";

        if (ieData.sx) document.querySelector(`input[name="customRadio_endm"][value="${ieData.sx}"]`).checked = true || "";

        if (ieData.tpr) document.querySelector(`input[name="customProcedure_endm"][value="${ieData.tpr}"]`).checked = true || "";

        document.getElementById("procedureDetail_endm").value = ieData.dpr || "";

        document.getElementById("surgeonName_endm").value = ieData.srn;
        document.getElementById("otherDr_endm").value = ieData.srnOth;

        if (ieData.mts) document.querySelector(`input[name="MetastasisSample_endm"][value="${ieData.mts}"]`).checked = true || "";
        document.getElementById("eventSelection_endm").value = ieData.es;
        if (ieData.dm) document.querySelector(`input[name="denovo_endm"][value="${ieData.dm}"]`).checked = true || "";
        document.getElementById("mpt_age_endm").value = ieData.ag_ms || "";
        document.getElementById("mpt_site_endm").value = ieData.site || "";
        document.getElementById("mpt_rs_endm").value = ieData.rcpt || "";
        if (ieData.ss) document.querySelector(`input[name="specimenSample_endm"][value="${ieData.ss}"]`).checked = true || "";

        const [ftGridNo, fnGridNo, plasmaGridNo, SerumGridNo, BuffyGridNo, otherGridNo, rltSgridNo, pcSgridNo, srt, spt, brt, bpt, sprt, sppt, osrt, ospt, rsrt, rspt, psrt, pspt] = await Promise.all([
            gridData(ieData.ftg, "sb"),
            gridData(ieData.fng, "sb"),
            gridData(ieData.bpg, "bb"),
            gridData(ieData.bsg, "bb"),
            gridData(ieData.bbcg, "bb"),
            gridData(ieData.osg, "bb"),
            gridData(ieData.rlt, "rlt"),
            gridData(ieData.pc, "pcb"),
            formatTimestamp(ieData.srt),
            formatTimestamp(ieData.spt),
            formatTimestamp(ieData.brt),
            formatTimestamp(ieData.bpt),
            formatTimestamp(ieData.sprt),
            formatTimestamp(ieData.sppt),
            formatTimestamp(ieData.osrt),
            formatTimestamp(ieData.ospt),
            formatTimestamp(ieData.rsrt),
            formatTimestamp(ieData.rspt),
            formatTimestamp(ieData.psrt),
            formatTimestamp(ieData.pspt),
        ]);
        specimenSample_endm();
        document.getElementById("ft_tubes_endm").value = ieData.nft || "";
        document.getElementById("ftgrid_endm").value = ftGridNo || "";
        document.getElementById("fn_tubes_endm").value = ieData.nfn || "";
        document.getElementById("fngrid_endm").value = fnGridNo || "";

        if (ieData.bs) document.querySelector(`input[name="bloodSample_endm"][value="${ieData.bs}"]`).checked = true || "";
        bloodSample_endm();
        document.getElementById("PlasmagridNo_endm").value = plasmaGridNo || ""; // Set the resolved value
        document.getElementById("SerumgridNo_endm").value = SerumGridNo || "";
        document.getElementById("bufferCoatgridNo_endm").value = BuffyGridNo || "";

        if (ieData.osmp) document.querySelector(`input[name="otherSample_endm"][value="${ieData.osmp}"]`).checked = true || "";
        otherSample_endm();

        document.getElementById("OSgridNo_endm").value = otherGridNo || "";
        document.getElementById("otSampleDesc_endm").value = ieData.osdsc || "";

        if (ieData.rltS) document.querySelector(`input[name="rltSample_endm"][value="${ieData.rltS}"]`).checked = true || "";
        rltSample_endm();
        document.getElementById("rltSgridNo_endm").value = rltSgridNo || "";

        if (ieData.pcS) document.querySelector(`input[name="pcbSample_endm"][value="${ieData.pcS}"]`).checked = true || "";
        if (ieData.pssvl) document.querySelector(`input[name="pcbV_endm"][value="${ieData.pssvl}"]`).checked = true || "";
        pcbSample_endm();
        document.getElementById("pcSgridNo_endm").value = pcSgridNo || "";

        if (ieData.iss) document.querySelector(`input[name="IschemicRadio_endm"][value="${ieData.iss}"]`).checked = true || "";

        if (ieData.nact) document.querySelector(`input[name="NACT_endm"][value="${ieData.nact}"]`).checked = true || "";
        NactYes_endm();
        document.getElementById("NACT_cycle_endm").value = ieData.nactdc || "";
        document.getElementById("NACT_cycle_D_endm").value = ieData.nactdlc || "";
        document.getElementById("processedBy_endm").value = ieData.prb || "";

        if (ieData.scpt) document.querySelector(`input[name="processedRadio_endm"][value="${ieData.scpt}"]`).checked = true || "";

        sampleReceive_endm();
        document.getElementById("BprocessedBy_endm").value = ieData.bspb || "";
        document.getElementById("SprocessedBy_endm").value = ieData.sspb || "";
        document.getElementById("OprocessedBy_endm").value = ieData.ospb || "";
        document.getElementById("RLTprocessedBy_endm").value = ieData.rltpb || "";
        document.getElementById("PCprocessedBy_endm").value = ieData.psspb || "";

        document.getElementById("sefdataEB_endm").value = ieData.sef_ub || "";

        document.getElementById("sampleReceivedDate_endm").value = srt.date;
        document.getElementById("sampleReceivedTime_endm").value = srt.time;

        document.getElementById("sampleProcessedDate_endm").value = spt.date;
        document.getElementById("sampleProcessedTime_endm").value = spt.time;

        document.getElementById("bloodSampleReceivedDate_endm").value = brt.date;
        document.getElementById("bloodSampleReceivedTime_endm").value = brt.time;

        document.getElementById("bloodSampleProcessedDate_endm").value = bpt.date;
        document.getElementById("bloodSampleProcessedTime_endm").value = bpt.time;

        document.getElementById("SpecimenSampleReceivedDate_endm").value = sprt.date;
        document.getElementById("SpecimenSampleReceivedTime_endm").value = sprt.time;

        document.getElementById("SpecimenSampleProcessedDate_endm").value = sppt.date;
        document.getElementById("SpecimenSampleProcessedTime_endm").value = sppt.time;

        document.getElementById("OtherSampleReceivedDate_endm").value = osrt.date;
        document.getElementById("OtherSampleReceivedTime_endm").value = osrt.time;

        document.getElementById("OtherSampleProcessedDate_endm").value = ospt.date;
        document.getElementById("OtherSampleProcessedTime_endm").value = ospt.time;

        document.getElementById("RLTSampleReceivedDate_endm").value = rsrt.date;
        document.getElementById("RLTSampleReceivedTime_endm").value = rsrt.time;

        document.getElementById("RLTSampleProcessedDate_endm").value = rspt.date;
        document.getElementById("RLTSampleProcessedTime_endm").value = rspt.time;

        document.getElementById("PCSampleReceivedDate_endm").value = psrt.date;
        document.getElementById("PCSampleReceivedTime_endm").value = psrt.time;

        document.getElementById("PCSampleProcessedDate_endm").value = pspt.date;
        document.getElementById("PCSampleProcessedTime_endm").value = pspt.time;
    } catch (error) {
        console.error("Error filling form1 in endm:", error);
    }
}

// Ovary Cancer
async function fillIeForm_ovry(ieData) {
    try {
        // Helper Function
        const gridData = (gridValue, type) => {
            return new Promise((resolve) => {
                const gridVal = gridValue;
                if (gridVal) {
                    let parts = gridVal.split("/");
                    let boxID = parts[0];
                    db.ref(`bn/OV/${type}/`)
                        .once("value")
                        .then((snapshot) => {
                            let boxIDs = snapshot.val();
                            const boxEntry = Object.entries(boxIDs).find(([id, name]) => id === boxID);
                            if (boxEntry) {
                                const [id, name] = boxEntry;
                                parts[0] = name;
                                const updatedgridNo = parts.join("/");

                                resolve(updatedgridNo);
                            } else {
                                resolve(gridVal); // If no match found, resolve with original value
                            }
                        });
                } else {
                    resolve(null); // If invalid or empty, resolve with null
                }
            });
        };
        // Helper Function
        const formatTimestamp = (timestamp) => {
            if (!timestamp) return { date: "", time: "" };

            const dateObj = new Date(timestamp * 1000);

            const date = dateObj.toISOString().split("T")[0];
            const time = dateObj.toTimeString().split(" ")[0];
            return { date, time };
        };

        const bioid = localStorage.getItem("bioid");
        const bioidParts = bioid.match(/^([A-Za-z]+)(\d+)$/);
        if (bioidParts) {
            const prefix = bioidParts[1];
            let number = bioidParts[2];
            const paddedNumber = number.padStart(4, "0");
            document.getElementById("bioBankId").value = `${prefix}${paddedNumber}`;
        }

        if (ieData.cnst) document.querySelector(`input[name="customConsent"][value="${ieData.cnst}"]`).checked = true || "";

        document.getElementById("cancer_type").value = ieData.ct || "";
        toggleCancerSampleEntry(ieData.ct);

        document.getElementById("patAge_ovry").value = ieData.ag || "";

        if (ieData.sx) document.querySelector(`input[name="customRadio_ovry"][value="${ieData.sx}"]`).checked = true || "";

        if (ieData.tpr) document.querySelector(`input[name="customProcedure_ovry"][value="${ieData.tpr}"]`).checked = true || "";

        document.getElementById("procedureDetail_ovry").value = ieData.dpr || "";

        document.getElementById("surgeonName_ovry").value = ieData.srn;
        document.getElementById("otherDr_ovry").value = ieData.srnOth;

        if (ieData.mts) document.querySelector(`input[name="MetastasisSample_ovry"][value="${ieData.mts}"]`).checked = true || "";
        document.getElementById("eventSelection_ovry").value = ieData.es;
        if (ieData.dm) document.querySelector(`input[name="denovo_ovry"][value="${ieData.dm}"]`).checked = true || "";
        document.getElementById("mpt_age_ovry").value = ieData.ag_ms || "";
        document.getElementById("mpt_site_ovry").value = ieData.site || "";
        if (ieData.ss) document.querySelector(`input[name="specimenSample_ovry"][value="${ieData.ss}"]`).checked = true || "";

        const [ftGridNo, fnGridNo, plasmaGridNo, SerumGridNo, BuffyGridNo, otherGridNo, rltSgridNo, pcSgridNo, srt, spt, brt, bpt, sprt, sppt, osrt, ospt, rsrt, rspt, psrt, pspt] = await Promise.all([
            gridData(ieData.ftg, "sb"),
            gridData(ieData.fng, "sb"),
            gridData(ieData.bpg, "bb"),
            gridData(ieData.bsg, "bb"),
            gridData(ieData.bbcg, "bb"),
            gridData(ieData.osg, "bb"),
            gridData(ieData.rlt, "rlt"),
            gridData(ieData.pc, "pcb"),
            formatTimestamp(ieData.srt),
            formatTimestamp(ieData.spt),
            formatTimestamp(ieData.brt),
            formatTimestamp(ieData.bpt),
            formatTimestamp(ieData.sprt),
            formatTimestamp(ieData.sppt),
            formatTimestamp(ieData.osrt),
            formatTimestamp(ieData.ospt),
            formatTimestamp(ieData.rsrt),
            formatTimestamp(ieData.rspt),
            formatTimestamp(ieData.psrt),
            formatTimestamp(ieData.pspt),
        ]);
        specimenSample_ovry();
        document.getElementById("ft_tubes_ovry").value = ieData.nft || "";
        document.getElementById("ftgrid_ovry").value = ftGridNo || "";
        document.getElementById("fn_tubes_ovry").value = ieData.nfn || "";
        document.getElementById("fngrid_ovry").value = fnGridNo || "";

        if (ieData.bs) document.querySelector(`input[name="bloodSample_ovry"][value="${ieData.bs}"]`).checked = true || "";
        bloodSample_ovry();
        document.getElementById("PlasmagridNo_ovry").value = plasmaGridNo || ""; // Set the resolved value
        document.getElementById("SerumgridNo_ovry").value = SerumGridNo || "";
        document.getElementById("bufferCoatgridNo_ovry").value = BuffyGridNo || "";

        if (ieData.osmp) document.querySelector(`input[name="otherSample_ovry"][value="${ieData.osmp}"]`).checked = true || "";
        otherSample_ovry();

        document.getElementById("OSgridNo_ovry").value = otherGridNo || "";
        document.getElementById("otSampleDesc_ovry").value = ieData.osdsc || "";

        if (ieData.rltS) document.querySelector(`input[name="rltSample_ovry"][value="${ieData.rltS}"]`).checked = true || "";
        rltSample_ovry();
        document.getElementById("rltSgridNo_ovry").value = rltSgridNo || "";

        if (ieData.pcS) document.querySelector(`input[name="pcbSample_ovry"][value="${ieData.pcS}"]`).checked = true || "";
        if (ieData.pssvl) document.querySelector(`input[name="pcbV_ovry"][value="${ieData.pssvl}"]`).checked = true || "";
        pcbSample_ovry();
        document.getElementById("pcbSgridNo_ovry").value = pcSgridNo || "";

        if (ieData.iss) document.querySelector(`input[name="IschemicRadio_ovry"][value="${ieData.iss}"]`).checked = true || "";

        if (ieData.nact) document.querySelector(`input[name="NACT_ovry"][value="${ieData.nact}"]`).checked = true || "";
        NactYes_ovry();
        document.getElementById("nactCRSEff_ovry").value = ieData.crs || "";
        document.getElementById("NACT_cycle_ovry").value = ieData.nactdc || "";
        document.getElementById("NACT_cycle_D_ovry").value = ieData.nactdlc || "";
        document.getElementById("processedBy_ovry").value = ieData.prb || "";

        if (ieData.scpt) document.querySelector(`input[name="processedRadio_ovry"][value="${ieData.scpt}"]`).checked = true || "";

        sampleReceive_ovry();
        document.getElementById("BprocessedBy_ovry").value = ieData.bspb || "";
        document.getElementById("SprocessedBy_ovry").value = ieData.sspb || "";
        document.getElementById("OprocessedBy_ovry").value = ieData.ospb || "";
        document.getElementById("RLTprocessedBy_ovry").value = ieData.rltpb || "";
        document.getElementById("PCprocessedBy_ovry").value = ieData.psspb || "";

        document.getElementById("sefdataEB_ovry").value = ieData.sef_ub || "";

        document.getElementById("sampleReceivedDate_ovry").value = srt.date;
        document.getElementById("sampleReceivedTime_ovry").value = srt.time;

        document.getElementById("sampleProcessedDate_ovry").value = spt.date;
        document.getElementById("sampleProcessedTime_ovry").value = spt.time;

        document.getElementById("bloodSampleReceivedDate_ovry").value = brt.date;
        document.getElementById("bloodSampleReceivedTime_ovry").value = brt.time;

        document.getElementById("bloodSampleProcessedDate_ovry").value = bpt.date;
        document.getElementById("bloodSampleProcessedTime_ovry").value = bpt.time;

        document.getElementById("SpecimenSampleReceivedDate_ovry").value = sprt.date;
        document.getElementById("SpecimenSampleReceivedTime_ovry").value = sprt.time;

        document.getElementById("SpecimenSampleProcessedDate_ovry").value = sppt.date;
        document.getElementById("SpecimenSampleProcessedTime_ovry").value = sppt.time;

        document.getElementById("OtherSampleReceivedDate_ovry").value = osrt.date;
        document.getElementById("OtherSampleReceivedTime_ovry").value = osrt.time;

        document.getElementById("OtherSampleProcessedDate_ovry").value = ospt.date;
        document.getElementById("OtherSampleProcessedTime_ovry").value = ospt.time;

        document.getElementById("RLTSampleReceivedDate_ovry").value = rsrt.date;
        document.getElementById("RLTSampleReceivedTime_ovry").value = rsrt.time;

        document.getElementById("RLTSampleProcessedDate_ovry").value = rspt.date;
        document.getElementById("RLTSampleProcessedTime_ovry").value = rspt.time;

        document.getElementById("PCSampleReceivedDate_ovry").value = psrt.date;
        document.getElementById("PCSampleReceivedTime_ovry").value = psrt.time;

        document.getElementById("PCSampleProcessedDate_ovry").value = pspt.date;
        document.getElementById("PCSampleProcessedTime_ovry").value = pspt.time;
    } catch (error) {
        console.error("Error filling IE form for ovary:", error);
    }
}

// Cervix Cancer
async function fillIeForm_ceix(ieData) {
    try {
        // Helper Function
        const gridData = (gridValue, type) => {
            return new Promise((resolve) => {
                const gridVal = gridValue;
                if (gridVal) {
                    let parts = gridVal.split("/");
                    let boxID = parts[0];
                    db.ref(`bn/CV/${type}/`)
                        .once("value")
                        .then((snapshot) => {
                            let boxIDs = snapshot.val();
                            const boxEntry = Object.entries(boxIDs).find(([id, name]) => id === boxID);
                            if (boxEntry) {
                                const [id, name] = boxEntry;
                                parts[0] = name;
                                const updatedgridNo = parts.join("/");

                                resolve(updatedgridNo);
                            } else {
                                resolve(gridVal); // If no match found, resolve with original value
                            }
                        });
                } else {
                    resolve(null); // If invalid or empty, resolve with null
                }
            });
        };
        // Helper Function
        const formatTimestamp = (timestamp) => {
            if (!timestamp) return { date: "", time: "" };

            const dateObj = new Date(timestamp * 1000);

            const date = dateObj.toISOString().split("T")[0];
            const time = dateObj.toTimeString().split(" ")[0];
            return { date, time };
        };

        const bioid = localStorage.getItem("bioid");
        const bioidParts = bioid.match(/^([A-Za-z]+)(\d+)$/);
        if (bioidParts) {
            const prefix = bioidParts[1];
            let number = bioidParts[2];
            const paddedNumber = number.padStart(4, "0");
            document.getElementById("bioBankId").value = `${prefix}${paddedNumber}`;
        }

        if (ieData.cnst) document.querySelector(`input[name="customConsent"][value="${ieData.cnst}"]`).checked = true || "";

        document.getElementById("cancer_type").value = ieData.ct || "";
        toggleCancerSampleEntry(ieData.ct);

        document.getElementById("patAge_ceix").value = ieData.ag || "";

        if (ieData.sx) document.querySelector(`input[name="customRadio_ceix"][value="${ieData.sx}"]`).checked = true || "";

        if (ieData.tpr) document.querySelector(`input[name="customProcedure_ceix"][value="${ieData.tpr}"]`).checked = true || "";

        document.getElementById("procedureDetail_ceix").value = ieData.dpr || "";

        document.getElementById("surgeonName_ceix").value = ieData.srn;
        document.getElementById("otherDr_ceix").value = ieData.srnOth;

        if (ieData.mts) document.querySelector(`input[name="MetastasisSample_ceix"][value="${ieData.mts}"]`).checked = true || "";
        document.getElementById("eventSelection_ceix").value = ieData.es;
        if (ieData.dm) document.querySelector(`input[name="denovo_ceix"][value="${ieData.dm}"]`).checked = true || "";
        document.getElementById("mpt_age_ceix").value = ieData.ag_ms || "";
        document.getElementById("mpt_site_ceix").value = ieData.site || "";
        document.getElementById("mpt_hpvs_ceix").value = ieData.hpvs || "";
        if (ieData.ss) document.querySelector(`input[name="specimenSample_ceix"][value="${ieData.ss}"]`).checked = true || "";

        const [ftGridNo, fnGridNo, plasmaGridNo, SerumGridNo, BuffyGridNo, otherGridNo, rltSgridNo, pcSgridNo, srt, spt, brt, bpt, sprt, sppt, osrt, ospt, rsrt, rspt, psrt, pspt] = await Promise.all([
            gridData(ieData.ftg, "sb"),
            gridData(ieData.fng, "sb"),
            gridData(ieData.bpg, "bb"),
            gridData(ieData.bsg, "bb"),
            gridData(ieData.bbcg, "bb"),
            gridData(ieData.osg, "bb"),
            gridData(ieData.rlt, "rlt"),
            gridData(ieData.pc, "pcb"),
            formatTimestamp(ieData.srt),
            formatTimestamp(ieData.spt),
            formatTimestamp(ieData.brt),
            formatTimestamp(ieData.bpt),
            formatTimestamp(ieData.sprt),
            formatTimestamp(ieData.sppt),
            formatTimestamp(ieData.osrt),
            formatTimestamp(ieData.ospt),
            formatTimestamp(ieData.rsrt),
            formatTimestamp(ieData.rspt),
            formatTimestamp(ieData.psrt),
            formatTimestamp(ieData.pspt),
        ]);
        specimenSample_ceix();
        document.getElementById("ft_tubes_ceix").value = ieData.nft || "";
        document.getElementById("ftgrid_ceix").value = ftGridNo || "";
        document.getElementById("fn_tubes_ceix").value = ieData.nfn || "";
        document.getElementById("fngrid_ceix").value = fnGridNo || "";

        if (ieData.bs) document.querySelector(`input[name="bloodsample_ceix"][value="${ieData.bs}"]`).checked = true || "";
        bloodsample_ceix();
        document.getElementById("PlasmagridNo_ceix").value = plasmaGridNo || ""; // Set the resolved value
        document.getElementById("SerumgridNo_ceix").value = SerumGridNo || "";
        document.getElementById("bufferCoatgridNo_ceix").value = BuffyGridNo || "";

        if (ieData.osmp) document.querySelector(`input[name="otherSample_ceix"][value="${ieData.osmp}"]`).checked = true || "";
        otherSample_ceix();

        document.getElementById("OSgridNo_ceix").value = otherGridNo || "";
        document.getElementById("otSampleDesc_ceix").value = ieData.osdsc || "";

        if (ieData.rltS) document.querySelector(`input[name="rltSample_ceix"][value="${ieData.rltS}"]`).checked = true || "";
        rltSample_ceix();
        document.getElementById("rltSgridNo_ceix").value = rltSgridNo || "";

        if (ieData.pcS) document.querySelector(`input[name="pcbSample_ceix"][value="${ieData.pcS}"]`).checked = true || "";
        if (ieData.pssvl) document.querySelector(`input[name="pcbV_ceix"][value="${ieData.pssvl}"]`).checked = true || "";
        pcbSample_ceix();
        document.getElementById("pcbSgridNo_ceix").value = pcSgridNo || "";

        if (ieData.iss) document.querySelector(`input[name="IschemicRadio_ceix"][value="${ieData.iss}"]`).checked = true || "";

        if (ieData.nact) document.querySelector(`input[name="NACT_ceix"][value="${ieData.nact}"]`).checked = true || "";
        NactYes_ceix();
        document.getElementById("NACT_cycle_ceix").value = ieData.nactdc || "";
        document.getElementById("NACT_cycle_D_ceix").value = ieData.nactdlc || "";
        document.getElementById("processedBy_ceix").value = ieData.prb || "";

        // NART
        if (ieData.nart) document.querySelector(`input[name="NART_ceix"][value="${ieData.nart}"]`).checked = true || "";
        NartYes_ceix();

        document.getElementById("NART_cycle_D_ceix").value = ieData.nartdc || "";
        document.getElementById("NART_cycle_T_ceix").value = ieData.narttc || "";
        document.getElementById("NART_cycle_DC_ceix").value = ieData.nartdcc || "";

        if (ieData.scpt) document.querySelector(`input[name="processedRadio_ceix"][value="${ieData.scpt}"]`).checked = true || "";

        sampleReceive_ceix();
        document.getElementById("BprocessedBy_ceix").value = ieData.bspb || "";
        document.getElementById("SprocessedBy_ceix").value = ieData.sspb || "";
        document.getElementById("OprocessedBy_ceix").value = ieData.ospb || "";
        document.getElementById("RLTprocessedBy_ceix").value = ieData.rltpb || "";
        document.getElementById("PCprocessedBy_ceix").value = ieData.psspb || "";

        document.getElementById("sefdataEB_ceix").value = ieData.sef_ub || "";

        document.getElementById("sampleReceivedDate_ceix").value = srt.date;
        document.getElementById("sampleReceivedTime_ceix").value = srt.time;

        document.getElementById("sampleProcessedDate_ceix").value = spt.date;
        document.getElementById("sampleProcessedTime_ceix").value = spt.time;

        document.getElementById("bloodSampleReceivedDate_ceix").value = brt.date;
        document.getElementById("bloodSampleReceivedTime_ceix").value = brt.time;

        document.getElementById("bloodSampleProcessedDate_ceix").value = bpt.date;
        document.getElementById("bloodSampleProcessedTime_ceix").value = bpt.time;

        document.getElementById("SpecimenSampleReceivedDate_ceix").value = sprt.date;
        document.getElementById("SpecimenSampleReceivedTime_ceix").value = sprt.time;

        document.getElementById("SpecimenSampleProcessedDate_ceix").value = sppt.date;
        document.getElementById("SpecimenSampleProcessedTime_ceix").value = sppt.time;

        document.getElementById("OtherSampleReceivedDate_ceix").value = osrt.date;
        document.getElementById("OtherSampleReceivedTime_ceix").value = osrt.time;

        document.getElementById("OtherSampleProcessedDate_ceix").value = ospt.date;
        document.getElementById("OtherSampleProcessedTime_ceix").value = ospt.time;

        document.getElementById("RLTSampleReceivedDate_ceix").value = rsrt.date;
        document.getElementById("RLTSampleReceivedTime_ceix").value = rsrt.time;

        document.getElementById("RLTSampleProcessedDate_ceix").value = rspt.date;
        document.getElementById("RLTSampleProcessedTime_ceix").value = rspt.time;

        document.getElementById("PCSampleReceivedDate_ceix").value = psrt.date;
        document.getElementById("PCSampleReceivedTime_ceix").value = psrt.time;

        document.getElementById("PCSampleProcessedDate_ceix").value = pspt.date;
        document.getElementById("PCSampleProcessedTime_ceix").value = pspt.time;
    } catch (e) {
        console.error("Error in filling CEIX form1 :", e);
    }
}

// Breast Cancer
function fillMdForm(mdData) {
    // const formElements = [...document.querySelectorAll("input, select, textarea")];
    let mode = localStorage.getItem("mode");

    try {
        if (mdData.fhc !== "") document.querySelector(`input[name="RadioFHabit"][value="${mdData.fhc}"]`).checked = true || "";
        if (mdData.fh) document.querySelector(`input[name="RadioFdHabit"][value="${mdData.fh}"]`).checked = true || "";
        if (mdData.hac) document.querySelector(`input[name="RadioAlcoholHabit"][value="${mdData.hac}"]`).checked = true || "";
        if (mdData.hs) document.querySelector(`input[name="RadioSmokeHabit"][value="${mdData.hs}"]`).checked = true || "";
        if (mdData.ec) document.querySelector(`input[name="ECH"][value="${mdData.ec}"]`).checked = true || "";
        if (mdData.tst) document.querySelector(`input[name="tumorSite"][value="${mdData.tst}"]`).checked = true || "";
        if (mdData.ihcm) document.querySelector(`input[name="IHC"][value="${mdData.ihcm}"]`).checked = true || "";
        if (mdData.gt) document.querySelector(`input[name="GeneticT"][value="${mdData.gt}"]`).checked = true || "";
        if (mdData.fc) document.querySelector(`input[name="focal"][value="${mdData.fc}"]`).checked = true || "";
        if (mdData.dcis) document.querySelector(`input[name="dcis"][value="${mdData.dcis}"]`).checked = true || "";
        if (mdData.lvi) document.querySelector(`input[name="LVI"][value="${mdData.lvi}"]`).checked = true || "";
        if (mdData.pni) document.querySelector(`input[name="PNI"][value="${mdData.pni}"]`).checked = true || "";
        if (mdData.act) document.querySelector(`input[name="ACT"][value="${mdData.act}"]`).checked = true || "";
        if (mdData.rd) document.querySelector(`input[name="RadioT"][value="${mdData.rd}"]`).checked = true || "";
        if (mdData.hrt) document.querySelector(`input[name="horT"][value="${mdData.hrt}"]`).checked = true || "";
        if (mdData.trt) document.querySelector(`input[name="tarT"][value="${mdData.trt}"]`).checked = true || "";
        if (mdData.ipba) document.querySelector(`input[name="pbT"][value="${mdData.ipba}"]`).checked = true || "";
    } catch (e) {
        console.error("Error in filling radio buttons:", e);
    }
    familyHabitToggle();
    document.getElementById("familyRelation").value = mdData.fhcr || "";
    document.getElementById("familyCancerType").value = mdData.fhct || "";

    document.getElementById("ffQcComments").value = mdData.ffqc || "";
    document.getElementById("ffTissueRemarks").value = mdData.ftr || "";

    document.getElementById("tumorPercentage").value = mdData.tp || "";
    document.getElementById("ageAtDiagnosis").value = mdData.ad || "";
    document.getElementById("clinicalStage").value = mdData.cs || "";
    IHCMarker();

    document.getElementById("IHC_Description").value = mdData.ihcd || "";
    GeneticT();
    document.getElementById("gtr").value = mdData.gtr || "";
    document.getElementById("GT_Description").value = mdData.gtd || "";
    document.getElementById("subtype").value = mdData.pst || "";
    document.getElementById("pstOt").value = mdData.pstOt || "";
    document.getElementById("sampleGrade").value = mdData.gd || "";
    document.getElementById("dcisGrade").value = mdData.dcisgd || "";
    document.getElementById("pTNM").value = mdData.ptnm || "";
    if (mdData.as) {
        let ajcc = mdData.as;

        let ajcc1 = "",
            ajcc2 = "";
        if (ajcc === "IV") {
            ajcc1 = "IV";
            ajcc2 = "";
        } else {
            ajcc1 = ajcc.slice(0, -1);
            ajcc2 = ajcc.slice(-1);
        }
        document.getElementById("AJCC1").value = ajcc1 || "";
        document.getElementById("AJCC2").value = ajcc2 || "";
    }
    document.getElementById("nodesTested").value = mdData.nnt || "";
    document.getElementById("positiveNodes").value = mdData.npn || "";
    if (mdData.tsz) {
        const [tL, tW, tH] = mdData.tsz.split(/[xX]/);

        document.getElementById("tumorSizeL").value = tL !== undefined ? tL : "";
        document.getElementById("tumorSizeW").value = tW !== undefined ? tW : "";
        document.getElementById("tumorSizeH").value = tH !== undefined ? tH : "";
    }
    document.getElementById("sps").value = mdData?.sps || "";

    document.getElementById("rcbScores").value = mdData.rcbs || "";
    document.getElementById("rcbClass").value = mdData.rcbc || "";

    actYes();
    document.getElementById("actDrugCycles").value = mdData.actdc || "";
    document.getElementById("actDateLastCycle").value = mdData.actdls || "";
    RadioTYes();
    document.getElementById("rtDetails1").value = mdData.rdd1 || "";
    document.getElementById("rtDetails2").value = mdData.rdd2 || "";
    document.getElementById("rtDetails3").value = mdData.rdd3 || "";
    document.getElementById("radiotherapyLastCycleDate").value = mdData.rtdls || "";
    document.getElementById("hormone_Cycles").value = mdData.hrtD || "";
    document.getElementById("Tar_Cycles").value = mdData.trtD || "";
    document.getElementById("PBInput").value = mdData.ipbainfo || "";
    document.getElementById("mddataEB").value = mdData.mdu || "";

    if (mdData.cm) {
        let comMed = mdData.cm;
        const dropdownContainer = document.getElementById("cvSym");

        Object.keys(comMed).forEach((info) => {
            const data = comMed[info];

            const newDiv = document.createElement("div");
            const newDiv1 = document.createElement("div");
            const newDiv2 = document.createElement("div");

            newDiv.classList.add("col-sm-3", "mt-2", "cmd");
            newDiv1.classList.add("col-sm-8", "mt-2", "cmd");
            newDiv2.classList.add("col-sm-1", "mt-2", "pr-4", "cmd");
            const newSelect = document.createElement("select");
            const inputWrapper = document.createElement("div"); // This holds one or two inputs
            inputWrapper.classList.add("form-row");

            newSelect.classList.add("form-control");

            const options = [
                { value: "", text: "" },
                { value: "Diabetic", text: "Type 2 Diabetic Mellitus" },
                { value: "Cardiac", text: "Cardiac" },
                { value: "Hypertension", text: "Hypertension" },
                { value: "Other", text: "Other" },
            ];

            options.forEach((optionData) => {
                const option = document.createElement("option");
                option.value = optionData.value;
                option.textContent = optionData.text;
                if (optionData.value === data.selectedOption) {
                    option.selected = true;
                }
                newSelect.appendChild(option);
            });
            if (data.selectedOption === "Other") {
                const otherInput1 = document.createElement("input");
                const otherInput2 = document.createElement("input");

                otherInput1.classList.add("form-control", "col-sm-6");
                otherInput2.classList.add("form-control", "col-sm-6");

                otherInput1.type = "text";
                otherInput2.type = "text";

                otherInput1.placeholder = "Comorbidity";
                otherInput2.placeholder = "Medicines";

                otherInput1.value = data.textValue.input1 || "";
                otherInput2.value = data.textValue.input2 || "";

                inputWrapper.appendChild(otherInput1);
                inputWrapper.appendChild(otherInput2);
            } else {
                const defaultInput = document.createElement("input");
                defaultInput.classList.add("form-control");
                defaultInput.type = "text";
                defaultInput.placeholder = "Medicines";
                defaultInput.value = data.textValue || "";
                inputWrapper.appendChild(defaultInput);
            }

            newDiv2.style.display = "flex";
            newDiv2.style.flexDirection = "row-reverse";
            const imgGroup = document.createElement("div");
            imgGroup.classList.add("input-group-append");

            const img1 = document.createElement("img");
            img1.src = "assets/images/delete-2.svg";
            img1.id = "cvSymRemBtn";
            img1.style.height = "36px";
            img1.style.width = "36px";
            img1.style.marginTop = "-2px";
            img1.style.cursor = "pointer";
            img1.addEventListener("click", function () {
                dropdownContainer.removeChild(newDiv);
                dropdownContainer.removeChild(newDiv1);
                dropdownContainer.removeChild(newDiv2);
            });

            imgGroup.appendChild(img1);

            newDiv.appendChild(newSelect);
            newDiv1.appendChild(inputWrapper);
            newDiv2.appendChild(imgGroup);

            dropdownContainer.appendChild(newDiv);
            dropdownContainer.appendChild(newDiv1);

            if (mode === "SearchView" || mode === "PendingView" || mode === "EditFollowUps") {
                const inputs = dropdownContainer.querySelectorAll("input, select");
                inputs.forEach((input) => (input.disabled = true));
            }

            if (mode !== "SearchView" && mode !== "PendingView") {
                dropdownContainer.appendChild(newDiv2);
            }
            newSelect.addEventListener("change", function () {
                inputWrapper.innerHTML = "";

                if (this.value === "Other") {
                    const otherInput1 = document.createElement("input");
                    const otherInput2 = document.createElement("input");

                    otherInput1.classList.add("form-control", "col-sm-6");
                    otherInput2.classList.add("form-control", "col-sm-6");

                    otherInput1.value = data.input1 || "";
                    otherInput2.value = data.input2 || "";

                    inputWrapper.appendChild(otherInput1);
                    inputWrapper.appendChild(otherInput2);
                } else {
                    const defaultInput = document.createElement("input");
                    defaultInput.classList.add("form-control");
                    defaultInput.type = "text";
                    defaultInput.placeholder = "Medicines";
                    inputWrapper.appendChild(defaultInput);
                }
            });
        });
    }
    ExistComorbidity();
}
// Espohagus Cancer
function fillMdForm_esph(mdData) {
    const formElements = [...document.querySelectorAll("input, select, textarea")];
    let mode = localStorage.getItem("mode");

    try {
        if (mdData?.fhc) document.querySelector(`input[name="RadioFHabit_esph"][value="${mdData.fhc}"]`).checked = true || "";
        familyHabitToggle();
        document.getElementById("familyRelation_esph").value = mdData?.fhcr || "";
        document.getElementById("familyCancerType_esph").value = mdData?.fhct || "";

        if (mdData?.fh) document.querySelector(`input[name="RadioFdHabit_esph"][value="${mdData.fh}"]`).checked = true || "";
        if (mdData?.hac) document.querySelector(`input[name="RadioAlcoholHabit_esph"][value="${mdData.hac}"]`).checked = true || "";
        if (mdData?.hs) document.querySelector(`input[name="RadioSmokeHabit_esph"][value="${mdData.hs}"]`).checked = true || "";
        if (mdData?.ec) document.querySelector(`input[name="ECH_esph"][value="${mdData.ec}"]`).checked = true || "";

        document.getElementById("ffQcComments_esph").value = mdData?.ffqc || "";
        document.getElementById("ffTissueRemarks_esph").value = mdData?.ftr || "";
        document.getElementById("tumor_esph").value = mdData?.tst || "";
        document.getElementById("tumor_Oth_esph").value = mdData?.tstOth || "";

        document.getElementById("tumorPercentage_esph").value = mdData?.tp || "";
        document.getElementById("ageAtDiagnosis_esph").value = mdData?.ad || "";
        document.getElementById("clinicalStage_esph").value = mdData?.cs || "";

        if (mdData?.ihcm) document.querySelector(`input[name="IHC_esph"][value="${mdData.ihcm}"]`).checked = true || "";
        IHCMarker_esph();
        document.getElementById("IHC_Description_esph").value = mdData?.ihcd || "";
        document.getElementById("pdl1_esph").value = mdData?.pdl1 || "";
        // Set MMR IHC radio button
        if (mdData?.mmrihc) {
            $(`input[name="MMRIHC_esph"][value="${mdData.mmrihc}"]`).prop("checked", true);
        }

        // Display/hide MMR IHC Loss container
        ToggleMMRIHC_esph();

        // Set MMR IHC Loss checkboxes
        if (mdData?.mmrihc === "los" && Array.isArray(mdData.mmrihcL)) {
            mdData.mmrihcL.forEach((value) => {
                $(`input[name="MMRIHCL_esph"][value="${value}"]`).prop("checked", true);
            });
        }

        // Set MLH1 PMS2 loss description
        $("#MMRIHCL_op1_desc_esph").val(mdData?.mmrihcLOth || "");

        // Update description field enabled/disabled state
        ToggleMMRIHCL_esph();
        if (mdData?.gt) document.querySelector(`input[name="GeneticT_esph"][value="${mdData.gt}"]`).checked = true || "";
        GeneticT_esph();
        document.getElementById("gtr_esph").value = mdData?.gtr || "";
        document.getElementById("GT_Description_esph").value = mdData?.gtd || "";

        document.getElementById("disTCEJ_esph").value = mdData?.disTCEJ || "";
        document.getElementById("disTCEJ_Oth_esph").value = mdData?.disTCEJOth || "";

        document.getElementById("subtype_esph").value = mdData?.pst || "";
        document.getElementById("subtype_esph").dispatchEvent(new Event("change"));
        document.getElementById("pstOt_esph").value = mdData?.pstOt || "";
        document.getElementById("sampleGrade_esph").value = mdData?.gd || "";
        document.getElementById("sampleGrade_Oth_esph").value = mdData?.gdOth || "";
        document.getElementById("tEESPH_esph").value = mdData?.tEESPH || "";
        document.getElementById("tEESPH_Oth_esph").value = mdData?.tEESPHOth || "";
        // document.getElementById("tEEGAS_esph").value = mdData?.tEEGAS || "";
        // document.getElementById("tEEGAS_Oth_esph").value = mdData?.tEEGASOth || "";

        if (mdData?.lvi) document.querySelector(`input[name="LVI_esph"][value="${mdData.lvi}"]`).checked = true || "";
        if (mdData?.lvi === "op3") document.getElementById("lviCannot_Oth_esph").value = mdData?.lviOth || "";

        if (mdData?.pni) document.querySelector(`input[name="PNI_esph"][value="${mdData.pni}"]`).checked = true || "";
        if (mdData?.pni === "op3") document.getElementById("PNICannot_Oth_esph").value = mdData?.pniOth || "";

        document.getElementById("smsts_esph").value = mdData?.smsts || "";
        document.getElementById("smsts_text_esph").value = mdData?.smstsOth || "";

        if (mdData?.cMIC) document.querySelector(`input[name="cMIC_op1_esph"][value="${mdData.cMIC}"]`).checked = true || "";
        if (mdData?.cMIC === "op1") document.getElementById("cMIC_op1_op1_text_esph").value = mdData?.cmICOth || "";
        if (mdData?.cMIC === "op2") document.getElementById("cMIC_op1_op2_text_esph").value = mdData?.cmICOth || "";
        if (mdData?.cMIC === "op3") document.getElementById("cMIC_op1_op3_text_esph").value = mdData?.cmICOth || "";
        if (mdData?.cMIC === "op4") document.getElementById("cMIC_op1_op4_text_esph").value = mdData?.cmICOth || "";
        if (mdData?.cMIC === "op5") document.getElementById("cMIC_op1_op5_text_esph").value = mdData?.cmICOth || "";
        if (mdData?.cMIC === "op6") document.getElementById("cMIC_op1_op6_text_esph").value = mdData?.cmICOth || "";
        if (mdData?.cMIC === "op7") document.getElementById("cMIC_op1_op7_text_esph").value = mdData?.cmICOth || "";

        if (mdData?.dITCSM) document.querySelector(`input[name="dITCSM_op1_esph"][value="${mdData.dITCSM}"]`).checked = true || "";
        if (mdData?.dITCSM === "op1") document.getElementById("dITCSM_op1_op1_text_esph").value = mdData?.dITCSMOth || "";
        if (mdData?.dITCSM === "op2") document.getElementById("dITCSM_op1_op2_text_esph").value = mdData?.dITCSMOth || "";
        if (mdData?.dITCSM === "op4") document.getElementById("dITCSM_op1_op4_text_esph").value = mdData?.dITCSMOth || "";
        if (mdData?.dITCSM === "op5") document.getElementById("dITCSM_op1_op5_text_esph").value = mdData?.dITCSMOth || "";
        if (mdData?.dITCSM === "op8") document.getElementById("dITCSM_op1_op8_text_esph").value = mdData?.dITCSMOth || "";
        if (mdData?.dITCSM === "op9") document.getElementById("dITCSM_op1_op9_text_esph").value = mdData?.dITCSMOth || "";

        if (mdData?.smIIT) document.querySelector(`input[name="smIIT_esph"][value="${mdData.smIIT}"]`).checked = true || "";
        if (mdData?.smIIT === "op1") document.getElementById("smIIT_op1_text_esph").value = mdData?.sMIITOth || "";
        if (mdData?.smIIT === "op2") document.getElementById("smIIT_op2_text_esph").value = mdData?.sMIITOth || "";
        if (mdData?.smIIT === "op3") document.getElementById("smIIT_op3_text_esph").value = mdData?.sMIITOth || "";
        if (mdData?.smIIT === "op4") document.getElementById("smIIT_op4_text_esph").value = mdData?.sMIITOth || "";
        if (mdData?.smIIT === "op5") document.getElementById("smIIT_op5_text_esph").value = mdData?.sMIITOth || "";
        if (mdData?.smIIT === "op6") document.getElementById("smIIT_op6_text_esph").value = mdData?.sMIITOth || "";
        if (mdData?.smIIT === "op7") document.getElementById("smIIT_op7_text_esph").value = mdData?.sMIITOth || "";
        document.getElementById("mststDIM_esph").value = mdData?.mststDIM || "";
        document.getElementById("mststDIM_text_esph").value = mdData?.mststDIMOth || "";

        const dimMap = {
            op2: "mILGSD",
            op3: "mIHGSD",
            op4: "mILGGD",
            op5: "mIHGGD",
            op6: "mIIM",
        };
        const disMapkeys = Object.keys(dimMap);
        if (mdData?.mststDIMAdd && disMapkeys.includes(mdData.mststDIM) && Array.isArray(mdData.mststDIMAdd)) {
            const prefix = dimMap[mdData.mststDIM];

            if (prefix && Array.isArray(mdData.mststDIMAdd)) {
                mdData.mststDIMAdd.forEach((item) => {
                    // Check the checkbox
                    const checkbox = document.querySelector(`input[name="${prefix}_esph"][value="${item.op}"]`);

                    if (checkbox) {
                        checkbox.checked = true;
                        checkbox.dispatchEvent(new Event("change"));
                    }

                    // Fill the corresponding textbox (if any)
                    const textInput = document.getElementById(`${prefix}_${item.op}_text_esph`);

                    if (textInput && item.text) {
                        textInput.value = item.text;
                    }
                });
            }
        }

        document.getElementById("pTNM_esph").value = mdData?.ptnm || "";
        if (mdData?.rlnsts) document.querySelector(`input[name="rlnsts_esph"][value="${mdData.rlnsts}"]`).checked = true || "";

        document.getElementById("nodesTested_esph").value = mdData?.nnt || "";
        document.getElementById("positiveNodes_esph").value = mdData?.npn || "";
        document.getElementById("af_esph").value = mdData?.af || "";

        if (mdData?.tsz) {
            const [tL, tW, tH] = mdData.tsz.split(/[xX]/);

            document.getElementById("tumorSizeL_esph").value = tL !== undefined ? tL : "";
            document.getElementById("tumorSizeW_esph").value = tW !== undefined ? tW : "";
            document.getElementById("tumorSizeH_esph").value = tH !== undefined ? tH : "";
        }
        document.getElementById("sps_esph").value = mdData?.sps || "";

        if (mdData?.act) document.querySelector(`input[name="ACT_esph"][value="${mdData.act}"]`).checked = true || "";
        actYes_esph();
        document.getElementById("actDrugCycles_esph").value = mdData?.actdc || "";
        document.getElementById("actDateLastCycle_esph").value = mdData?.actdls || "";
        if (mdData?.rd) document.querySelector(`input[name="RadioT_esph"][value="${mdData.rd}"]`).checked = true || "";
        RadioTYes_esph();
        document.getElementById("rtDetails1_esph").value = mdData?.rdd1 || "";
        document.getElementById("rtDetails2_esph").value = mdData?.rdd2 || "";
        document.getElementById("rtDetails3_esph").value = mdData?.rdd3 || "";
        document.getElementById("radiotherapyLastCycleDate_esph").value = mdData?.rtdls || "";

        if (mdData?.trt) document.querySelector(`input[name="tarT_esph"][value="${mdData.trt}"]`).checked = true || "";
        document.getElementById("Tar_Cycles_esph").value = mdData?.trtD || "";

        if (mdData?.ipba) document.querySelector(`input[name="pbT_esph"][value="${mdData.ipba}"]`).checked = true || "";
        document.getElementById("PBInput_esph").value = mdData?.ipbainfo || "";
        document.getElementById("mddataEB_esph").value = mdData?.mdu || "";

        if (mdData?.cm) {
            let comMed = mdData?.cm;
            const dropdownContainer = document.getElementById("cvSym_esph");

            Object.keys(comMed).forEach((info) => {
                const data = comMed[info];

                const newDiv = document.createElement("div");
                const newDiv1 = document.createElement("div");
                const newDiv2 = document.createElement("div");

                newDiv.classList.add("col-sm-3", "mt-2", "cmd_esph");
                newDiv1.classList.add("col-sm-8", "mt-2", "cmd_esph");
                newDiv2.classList.add("col-sm-1", "mt-2", "pr-4", "cmd_esph");
                const newSelect = document.createElement("select");
                const inputWrapper = document.createElement("div"); // This holds one or two inputs
                inputWrapper.classList.add("form-row");

                newSelect.classList.add("form-control");

                const options = [
                    { value: "", text: "" },
                    { value: "Diabetic", text: "Type 2 Diabetic Mellitus" },
                    { value: "Cardiac", text: "Cardiac" },
                    { value: "Hypertension", text: "Hypertension" },
                    { value: "Other", text: "Other" },
                ];

                options.forEach((optionData) => {
                    const option = document.createElement("option");
                    option.value = optionData.value;
                    option.textContent = optionData.text;
                    if (optionData.value === data.selectedOption) {
                        option.selected = true;
                    }
                    newSelect.appendChild(option);
                });
                if (data.selectedOption === "Other") {
                    const otherInput1 = document.createElement("input");
                    const otherInput2 = document.createElement("input");

                    otherInput1.classList.add("form-control", "col-sm-6");
                    otherInput2.classList.add("form-control", "col-sm-6");

                    otherInput1.type = "text";
                    otherInput2.type = "text";

                    otherInput1.placeholder = "Comorbidity";
                    otherInput2.placeholder = "Medicines";

                    otherInput1.value = data.textValue.input1 || "";
                    otherInput2.value = data.textValue.input2 || "";

                    inputWrapper.appendChild(otherInput1);
                    inputWrapper.appendChild(otherInput2);
                } else {
                    const defaultInput = document.createElement("input");
                    defaultInput.classList.add("form-control");
                    defaultInput.type = "text";
                    defaultInput.placeholder = "Medicines";
                    defaultInput.value = data.textValue || "";
                    inputWrapper.appendChild(defaultInput);
                }

                newDiv2.style.display = "flex";
                newDiv2.style.flexDirection = "row-reverse";
                const imgGroup = document.createElement("div");
                imgGroup.classList.add("input-group-append");

                const img1 = document.createElement("img");
                img1.src = "assets/images/delete-2.svg";
                img1.id = "cvSymRemBtn";
                img1.style.height = "36px";
                img1.style.width = "36px";
                img1.style.marginTop = "-2px";
                img1.style.cursor = "pointer";
                img1.addEventListener("click", function () {
                    dropdownContainer.removeChild(newDiv);
                    dropdownContainer.removeChild(newDiv1);
                    dropdownContainer.removeChild(newDiv2);
                });

                imgGroup.appendChild(img1);

                newDiv.appendChild(newSelect);
                newDiv1.appendChild(inputWrapper);
                newDiv2.appendChild(imgGroup);

                dropdownContainer.appendChild(newDiv);
                dropdownContainer.appendChild(newDiv1);

                if (mode === "SearchView" || mode === "PendingView" || mode === "EditFollowUps") {
                    const inputs = dropdownContainer.querySelectorAll("input, select");
                    inputs.forEach((input) => (input.disabled = true));
                }

                if (mode !== "SearchView" && mode !== "PendingView") {
                    dropdownContainer.appendChild(newDiv2);
                }
                newSelect.addEventListener("change", function () {
                    inputWrapper.innerHTML = "";

                    if (this.value === "Other") {
                        const otherInput1 = document.createElement("input");
                        const otherInput2 = document.createElement("input");

                        otherInput1.classList.add("form-control", "col-sm-6");
                        otherInput2.classList.add("form-control", "col-sm-6");

                        otherInput1.value = data.input1 || "";
                        otherInput2.value = data.input2 || "";

                        inputWrapper.appendChild(otherInput1);
                        inputWrapper.appendChild(otherInput2);
                    } else {
                        const defaultInput = document.createElement("input");
                        defaultInput.classList.add("form-control");
                        defaultInput.type = "text";
                        defaultInput.placeholder = "Medicines";
                        inputWrapper.appendChild(defaultInput);
                    }
                });
            });
        }
        ExistComorbidity();
    } catch (e) {
        console.error("Error in filling radio buttons:", e);
    }
}
// Gastric Cancer
function fillMdForm_gast(mdData) {
    const formElements = [...document.querySelectorAll("input, select, textarea")];
    let mode = localStorage.getItem("mode");

    try {
        if (mdData?.fhc) document.querySelector(`input[name="RadioFHabit_gast"][value="${mdData.fhc}"]`).checked = true || "";
        familyHabitToggle();
        document.getElementById("familyRelation_gast").value = mdData?.fhcr || "";
        document.getElementById("familyCancerType_gast").value = mdData?.fhct || "";

        if (mdData?.fh) document.querySelector(`input[name="RadioFdHabit_gast"][value="${mdData.fh}"]`).checked = true || "";
        if (mdData?.hac) document.querySelector(`input[name="RadioAlcoholHabit_gast"][value="${mdData.hac}"]`).checked = true || "";
        if (mdData?.hs) document.querySelector(`input[name="RadioSmokeHabit_gast"][value="${mdData.hs}"]`).checked = true || "";
        if (mdData?.ec) document.querySelector(`input[name="ECH_gast"][value="${mdData.ec}"]`).checked = true || "";

        document.getElementById("ffQcComments_gast").value = mdData?.ffqc || "";
        document.getElementById("ffTissueRemarks_gast").value = mdData?.ftr || "";
        document.getElementById("tumor_gast").value = mdData?.tst || "";
        document.getElementById("tumor_gast").dispatchEvent(new Event("change"));
        document.getElementById("tumor_Oth_gast").value = mdData?.tstOth || "";
        if (mdData?.tst === "op2") document.getElementById("tumorSubSite_op2_gast").value = mdData?.tsub || "";
        if (mdData?.tst === "op3" || mdData?.tst === "op4") document.getElementById("tumorSubSite_op3_op4_gast").value = mdData?.tsub || "";
        document.getElementById("tumorPercentage_gast").value = mdData?.tp || "";
        document.getElementById("ageAtDiagnosis_gast").value = mdData?.ad || "";
        document.getElementById("clinicalStage_gast").value = mdData?.cs || "";

        if (mdData?.ihcm) document.querySelector(`input[name="IHC_gast"][value="${mdData.ihcm}"]`).checked = true || "";
        IHCMarker_gast();
        document.getElementById("IHC_Description_gast").value = mdData?.ihcd || "";
        document.getElementById("pdl1_gast").value = mdData?.pdl1 || "";
        // Set MMR IHC radio button
        if (mdData?.mmrihc) {
            $(`input[name="MMRIHC_gast"][value="${mdData.mmrihc}"]`).prop("checked", true);
        }

        // Display/hide MMR IHC Loss container
        ToggleMMRIHC_gast();

        // Set MMR IHC Loss checkboxes
        if (mdData?.mmrihc === "los" && Array.isArray(mdData.mmrihcL)) {
            mdData.mmrihcL.forEach((value) => {
                $(`input[name="MMRIHCL_gast"][value="${value}"]`).prop("checked", true);
            });
        }

        // Set MLH1 PMS2 loss description
        $("#MMRIHCL_op1_desc_gast").val(mdData?.mmrihcLOth || "");

        // Update description field enabled/disabled state
        ToggleMMRIHCL_gast();
        if (mdData?.gt) document.querySelector(`input[name="GeneticT_gast"][value="${mdData.gt}"]`).checked = true || "";
        GeneticT_gast();
        document.getElementById("gtr_gast").value = mdData?.gtr || "";
        document.getElementById("GT_Description_gast").value = mdData?.gtd || "";

        document.getElementById("disTCEJ_gast").value = mdData?.disTCEJ || "";
        document.getElementById("disTCEJ_Oth_gast").value = mdData?.disTCEJOth || "";

        document.getElementById("pType_gast").value = mdData?.pt || "";
        document.getElementById("pType_gast").dispatchEvent(new Event("change"));
        document.getElementById("pType_Oth_gast").value = mdData?.ptOth || "";
        document.getElementById("subType_gast").value = mdData?.pst || "";
        document.getElementById("sampleGrade_gast").value = mdData?.gd || "";
        document.getElementById("sampleGrade_Oth_gast").value = mdData?.gdOth || "";
        // document.getElementById("tEESPH_gast").value = mdData?.tEESPH || "";
        // document.getElementById("tEESPH_Oth_gast").value = mdData?.tEESPHOth || "";
        document.getElementById("tEEGAS_gast").value = mdData?.tEEGAS || "";
        document.getElementById("tEEGAS_Oth_gast").value = mdData?.tEEGASOth || "";

        if (mdData?.lvi) document.querySelector(`input[name="LVI_gast"][value="${mdData.lvi}"]`).checked = true || "";
        if (mdData?.lvi === "op3") document.getElementById("lviCannot_Oth_gast").value = mdData?.lviOth || "";

        if (mdData?.pni) document.querySelector(`input[name="PNI_gast"][value="${mdData.pni}"]`).checked = true || "";
        if (mdData?.pni === "op3") document.getElementById("PNICannot_Oth_gast").value = mdData?.pniOth || "";

        document.getElementById("smsts_gast").value = mdData?.smsts || "";
        document.getElementById("smsts_text_gast").value = mdData?.smstsOth || "";

        if (mdData?.cMIC) document.querySelector(`input[name="cMIC_op1_gast"][value="${mdData.cMIC}"]`).checked = true || "";
        if (mdData?.cMIC === "op1") document.getElementById("cMIC_op1_op1_text_gast").value = mdData?.cmICOth || "";
        if (mdData?.cMIC === "op2") document.getElementById("cMIC_op1_op2_text_gast").value = mdData?.cmICOth || "";
        if (mdData?.cMIC === "op3") document.getElementById("cMIC_op1_op3_text_gast").value = mdData?.cmICOth || "";
        if (mdData?.cMIC === "op4") document.getElementById("cMIC_op1_op4_text_gast").value = mdData?.cmICOth || "";
        if (mdData?.cMIC === "op5") document.getElementById("cMIC_op1_op5_text_gast").value = mdData?.cmICOth || "";
        if (mdData?.cMIC === "op6") document.getElementById("cMIC_op1_op6_text_gast").value = mdData?.cmICOth || "";
        if (mdData?.cMIC === "op7") document.getElementById("cMIC_op1_op7_text_gast").value = mdData?.cmICOth || "";

        if (mdData?.dITCSM) document.querySelector(`input[name="dITCSM_op1_gast"][value="${mdData.dITCSM}"]`).checked = true || "";
        if (mdData?.dITCSM === "op1") document.getElementById("dITCSM_op1_op1_text_gast").value = mdData?.dITCSMOth || "";
        if (mdData?.dITCSM === "op2") document.getElementById("dITCSM_op1_op2_text_gast").value = mdData?.dITCSMOth || "";
        if (mdData?.dITCSM === "op4") document.getElementById("dITCSM_op1_op4_text_gast").value = mdData?.dITCSMOth || "";
        if (mdData?.dITCSM === "op5") document.getElementById("dITCSM_op1_op5_text_gast").value = mdData?.dITCSMOth || "";
        if (mdData?.dITCSM === "op8") document.getElementById("dITCSM_op1_op8_text_gast").value = mdData?.dITCSMOth || "";
        if (mdData?.dITCSM === "op9") document.getElementById("dITCSM_op1_op9_text_gast").value = mdData?.dITCSMOth || "";

        if (mdData?.smIIT) document.querySelector(`input[name="smIIT_gast"][value="${mdData.smIIT}"]`).checked = true || "";
        if (mdData?.smIIT === "op1") document.getElementById("smIIT_op1_text_gast").value = mdData?.sMIITOth || "";
        if (mdData?.smIIT === "op2") document.getElementById("smIIT_op2_text_gast").value = mdData?.sMIITOth || "";
        if (mdData?.smIIT === "op3") document.getElementById("smIIT_op3_text_gast").value = mdData?.sMIITOth || "";
        if (mdData?.smIIT === "op4") document.getElementById("smIIT_op4_text_gast").value = mdData?.sMIITOth || "";
        if (mdData?.smIIT === "op5") document.getElementById("smIIT_op5_text_gast").value = mdData?.sMIITOth || "";
        if (mdData?.smIIT === "op6") document.getElementById("smIIT_op6_text_gast").value = mdData?.sMIITOth || "";
        if (mdData?.smIIT === "op7") document.getElementById("smIIT_op7_text_gast").value = mdData?.sMIITOth || "";
        document.getElementById("mststDIM_gast").value = mdData?.mststDIM || "";
        document.getElementById("mststDIM_text_gast").value = mdData?.mststDIMOth || "";

        const dimMap = {
            op2: "mILGSD",
            op3: "mIHGSD",
            op4: "mILGGD",
            op5: "mIHGGD",
            op6: "mIIM",
        };
        const disMapkeys = Object.keys(dimMap);
        if (mdData?.mststDIMAdd && disMapkeys.includes(mdData.mststDIM) && Array.isArray(mdData.mststDIMAdd)) {
            const prefix = dimMap[mdData.mststDIM];

            if (prefix && Array.isArray(mdData.mststDIMAdd)) {
                mdData.mststDIMAdd.forEach((item) => {
                    // Check the checkbox
                    const checkbox = document.querySelector(`input[name="${prefix}_gast"][value="${item.op}"]`);

                    if (checkbox) {
                        checkbox.checked = true;
                        checkbox.dispatchEvent(new Event("change"));
                    }

                    // Fill the corresponding textbox (if any)
                    const textInput = document.getElementById(`${prefix}_${item.op}_text_gast`);

                    if (textInput && item.text) {
                        textInput.value = item.text;
                    }
                });
            }
        }

        document.getElementById("pTNM_gast").value = mdData?.ptnm || "";
        if (mdData.rlnsts) document.querySelector(`input[name="rlnsts_gast"][value="${mdData.rlnsts}"]`).checked = true || "";

        document.getElementById("nodesTested_gast").value = mdData.nnt || "";
        document.getElementById("positiveNodes_gast").value = mdData.npn || "";
        document.getElementById("af_gast").value = mdData.af || "";

        if (mdData.tsz) {
            const [tL, tW, tH] = mdData.tsz.split(/[xX]/);

            document.getElementById("tumorSizeL_gast").value = tL !== undefined ? tL : "";
            document.getElementById("tumorSizeW_gast").value = tW !== undefined ? tW : "";
            document.getElementById("tumorSizeH_gast").value = tH !== undefined ? tH : "";
        }
        document.getElementById("sps_gast").value = mdData?.sps || "";

        if (mdData.act) document.querySelector(`input[name="ACT_gast"][value="${mdData.act}"]`).checked = true || "";
        actYes_gast();
        document.getElementById("actDrugCycles_gast").value = mdData.actdc || "";
        document.getElementById("actDateLastCycle_gast").value = mdData.actdls || "";
        if (mdData.rd) document.querySelector(`input[name="RadioT_gast"][value="${mdData.rd}"]`).checked = true || "";
        RadioTYes_gast();
        document.getElementById("rtDetails1_gast").value = mdData.rdd1 || "";
        document.getElementById("rtDetails2_gast").value = mdData.rdd2 || "";
        document.getElementById("rtDetails3_gast").value = mdData.rdd3 || "";
        document.getElementById("radiotherapyLastCycleDate_gast").value = mdData.rtdls || "";

        if (mdData.trt) document.querySelector(`input[name="tarT_gast"][value="${mdData.trt}"]`).checked = true || "";
        document.getElementById("Tar_Cycles_gast").value = mdData.trtD || "";

        if (mdData.ipba) document.querySelector(`input[name="pbT_gast"][value="${mdData.ipba}"]`).checked = true || "";
        document.getElementById("PBInput_gast").value = mdData.ipbainfo || "";
        document.getElementById("mddataEB_gast").value = mdData.mdu || "";

        if (mdData.cm) {
            let comMed = mdData.cm;
            const dropdownContainer = document.getElementById("cvSym_gast");

            Object.keys(comMed).forEach((info) => {
                const data = comMed[info];

                const newDiv = document.createElement("div");
                const newDiv1 = document.createElement("div");
                const newDiv2 = document.createElement("div");

                newDiv.classList.add("col-sm-3", "mt-2", "cmd_gast");
                newDiv1.classList.add("col-sm-8", "mt-2", "cmd_gast");
                newDiv2.classList.add("col-sm-1", "mt-2", "pr-4", "cmd_gast");
                const newSelect = document.createElement("select");
                const inputWrapper = document.createElement("div"); // This holds one or two inputs
                inputWrapper.classList.add("form-row");

                newSelect.classList.add("form-control");

                const options = [
                    { value: "", text: "" },
                    { value: "Diabetic", text: "Type 2 Diabetic Mellitus" },
                    { value: "Cardiac", text: "Cardiac" },
                    { value: "Hypertension", text: "Hypertension" },
                    { value: "Other", text: "Other" },
                ];

                options.forEach((optionData) => {
                    const option = document.createElement("option");
                    option.value = optionData.value;
                    option.textContent = optionData.text;
                    if (optionData.value === data.selectedOption) {
                        option.selected = true;
                    }
                    newSelect.appendChild(option);
                });
                if (data.selectedOption === "Other") {
                    const otherInput1 = document.createElement("input");
                    const otherInput2 = document.createElement("input");

                    otherInput1.classList.add("form-control", "col-sm-6");
                    otherInput2.classList.add("form-control", "col-sm-6");

                    otherInput1.type = "text";
                    otherInput2.type = "text";

                    otherInput1.placeholder = "Comorbidity";
                    otherInput2.placeholder = "Medicines";

                    otherInput1.value = data.textValue.input1 || "";
                    otherInput2.value = data.textValue.input2 || "";

                    inputWrapper.appendChild(otherInput1);
                    inputWrapper.appendChild(otherInput2);
                } else {
                    const defaultInput = document.createElement("input");
                    defaultInput.classList.add("form-control");
                    defaultInput.type = "text";
                    defaultInput.placeholder = "Medicines";
                    defaultInput.value = data.textValue || "";
                    inputWrapper.appendChild(defaultInput);
                }

                newDiv2.style.display = "flex";
                newDiv2.style.flexDirection = "row-reverse";
                const imgGroup = document.createElement("div");
                imgGroup.classList.add("input-group-append");

                const img1 = document.createElement("img");
                img1.src = "assets/images/delete-2.svg";
                img1.id = "cvSymRemBtn";
                img1.style.height = "36px";
                img1.style.width = "36px";
                img1.style.marginTop = "-2px";
                img1.style.cursor = "pointer";
                img1.addEventListener("click", function () {
                    dropdownContainer.removeChild(newDiv);
                    dropdownContainer.removeChild(newDiv1);
                    dropdownContainer.removeChild(newDiv2);
                });

                imgGroup.appendChild(img1);

                newDiv.appendChild(newSelect);
                newDiv1.appendChild(inputWrapper);
                newDiv2.appendChild(imgGroup);

                dropdownContainer.appendChild(newDiv);
                dropdownContainer.appendChild(newDiv1);

                if (mode === "SearchView" || mode === "PendingView" || mode === "EditFollowUps") {
                    const inputs = dropdownContainer.querySelectorAll("input, select");
                    inputs.forEach((input) => (input.disabled = true));
                }

                if (mode !== "SearchView" && mode !== "PendingView") {
                    dropdownContainer.appendChild(newDiv2);
                }
                newSelect.addEventListener("change", function () {
                    inputWrapper.innerHTML = "";

                    if (this.value === "Other") {
                        const otherInput1 = document.createElement("input");
                        const otherInput2 = document.createElement("input");

                        otherInput1.classList.add("form-control", "col-sm-6");
                        otherInput2.classList.add("form-control", "col-sm-6");

                        otherInput1.value = data.input1 || "";
                        otherInput2.value = data.input2 || "";

                        inputWrapper.appendChild(otherInput1);
                        inputWrapper.appendChild(otherInput2);
                    } else {
                        const defaultInput = document.createElement("input");
                        defaultInput.classList.add("form-control");
                        defaultInput.type = "text";
                        defaultInput.placeholder = "Medicines";
                        inputWrapper.appendChild(defaultInput);
                    }
                });
            });
        }
        ExistComorbidity();
    } catch (e) {
        console.error("Error in filling radio buttons:", e);
    }
}
// Anal Cancer
function fillMdForm_anal(mdData) {
    const formElements = [...document.querySelectorAll("input, select, textarea")];
    let mode = localStorage.getItem("mode");

    try {
        if (mdData.fhc) document.querySelector(`input[name="RadioFHabit_anal"][value="${mdData.fhc}"]`).checked = true || "";
        familyHabitToggle_anal();
        document.getElementById("familyRelation_anal").value = mdData.fhcr || "";
        document.getElementById("familyCancerType_anal").value = mdData.fhct || "";

        if (mdData.fh) document.querySelector(`input[name="RadioFdHabit_anal"][value="${mdData.fh}"]`).checked = true || "";
        if (mdData.hac) document.querySelector(`input[name="RadioAlcoholHabit_anal"][value="${mdData.hac}"]`).checked = true || "";
        if (mdData.hs) document.querySelector(`input[name="RadioSmokeHabit_anal"][value="${mdData.hs}"]`).checked = true || "";
        if (mdData.ec) document.querySelector(`input[name="ECH_anal"][value="${mdData.ec}"]`).checked = true || "";

        document.getElementById("ffQcComments_anal").value = mdData.ffqc || "";
        document.getElementById("ffTissueRemarks_anal").value = mdData.ftr || "";
        document.getElementById(`tumor_anal`).value = mdData.tst || "";
        document.getElementById(`tumor_Oth_anal`).value = mdData.tstOth || "";
        document.getElementById("tumorPercentage_anal").value = mdData.tp || "";
        document.getElementById("ageAtDiagnosis_anal").value = mdData.ad || "";
        document.getElementById("clinicalStage_anal").value = mdData.cs || "";

        if (mdData.ihcm) document.querySelector(`input[name="IHC_anal"][value="${mdData.ihcm}"]`).checked = true || "";
        IHCMarker_anal();
        document.getElementById("IHC_Description_anal").value = mdData.ihcd || "";
        document.getElementById("pdl1_anal").value = mdData.pdl1 || "";
        // Set MMR IHC radio button
        if (mdData?.mmrihc) {
            $(`input[name="MMRIHC_anal"][value="${mdData.mmrihc}"]`).prop("checked", true);
        }

        // Display/hide MMR IHC Loss container
        ToggleMMRIHC_anal();

        // Set MMR IHC Loss checkboxes
        if (mdData?.mmrihc === "los" && Array.isArray(mdData.mmrihcL)) {
            mdData.mmrihcL.forEach((value) => {
                $(`input[name="MMRIHCL_anal"][value="${value}"]`).prop("checked", true);
            });
        }

        // Set MLH1 PMS2 loss description
        $("#MMRIHCL_op1_desc_anal").val(mdData?.mmrihcLOth || "");

        // Update description field enabled/disabled state
        ToggleMMRIHCL_anal();
        if (mdData.gt) document.querySelector(`input[name="GeneticT_anal"][value="${mdData.gt}"]`).checked = true || "";
        GeneticT_anal();
        document.getElementById("gtr_anal").value = mdData.gtr || "";
        document.getElementById("GT_Description_anal").value = mdData.gtd || "";
        document.getElementById("mem_anal").value = mdData?.mem || "";
        document.getElementById("mem_Oth_anal").value = mdData?.memOth || "";
        // document.getElementById("tec_anal").value = mdData?.tec || "";
        // document.getElementById("tec_Oth_anal").value = mdData?.tecOth || "";
        document.getElementById("tea_anal").value = mdData?.tea || "";
        document.getElementById("tea_Oth_anal").value = mdData?.teaOth || "";
        document.getElementById("submI_anal").value = mdData?.submI || "";
        document.getElementById("dSubI_anal").value = mdData?.dSubI || "";
        document.getElementById("eSubI_anal").value = mdData?.eSubI || "";
        document.getElementById("mTP_anal").value = mdData?.mTP || "";
        document.getElementById("mTP_Oth_anal").value = mdData?.mTPOth || "";

        document.getElementById("subtype_anal").value = mdData.pst || "";
        document.getElementById("subtype_anal").dispatchEvent(new Event("change"));
        document.getElementById("pstOt_anal").value = mdData.pstOt || "";
        document.getElementById("sampleGrade_anal").value = mdData.gd || "";
        document.getElementById("sampleGrade_Oth_anal").value = mdData.gdOth || "";
        // document.getElementById("tec1_anal").value = mdData?.tec1 || "";
        // document.getElementById("tec1_Oth_anal").value = mdData?.tec1Oth || "";
        document.getElementById("submI1_anal").value = mdData?.submI1 || "";
        if (mdData.dSubMI) {
            document.querySelector(`input[name="dSubMI_anal"][value="${mdData.dSubMI}"]`).checked = true || "";
            document.getElementById("dSubMI_op4_text_anal").value = mdData.dSubMI === "op4" ? mdData.dSubMIOth || "" : "";
            document.getElementById("dSubMI_op5_text_anal").value = mdData.dSubMI === "op5" ? mdData.dSubMIOth || "" : "";
        }
        document.getElementById("eSubMIE_anal").value = mdData?.eSubMIE || "";
        document.getElementById("eSubMI_op4_text_anal").value = mdData?.eSubMIEOth || "";
        // document.getElementById("lviColon_anal").value = mdData?.lviColo || "";
        // document.getElementById("lviColon_Oth_anal").value = mdData?.lviColoOth || "";
        if (mdData.lvi) document.querySelector(`input[name="LVI_anal"][value="${mdData.lvi}"]`).checked = true || "";
        if (mdData.lvi === "op3") document.getElementById("lviCannot_Oth_anal").value = mdData.lviOth || "";
        if (mdData.pni) document.querySelector(`input[name="PNI_anal"][value="${mdData.pni}"]`).checked = true || "";
        if (mdData.pni === "op3") document.getElementById("PNICannot_Oth_anal").value = mdData.pniOth || "";
        document.getElementById("tBS_anal").value = mdData?.tBS || "";
        document.getElementById("tBS_Oth_anal").value = mdData?.tBSOth || "";
        document.getElementById("typICA_anal").value = mdData?.typICA || "";
        document.getElementById("typICA_Oth_anal").value = mdData?.typICAOth || "";
        document.getElementById("sMStsIT_anal").value = mdData?.sMStsIT || "";
        document.getElementById("sMSIT_Oth_anal").value = mdData?.sMStsITOth || "";
        // document.getElementById("mststNIT_anal").value = mdData?.mststNIT || "";
        // document.getElementById("mststNIT_Oth_anal").value = mdData?.mststNITOth || "";
        // document.getElementById("smstsN_anal").value = mdData?.smstsN || "";

        document.getElementById("mstsHGTN_anal").value = mdData?.mstsHGTN || "";
        document.getElementById("mstsHGTN_text_anal").value = mdData?.mstsHGTNOth || "";
        document.getElementById("hGINPM_anal").value = mdData?.hGINPM || "";
        document.getElementById("hGINPM_text_anal").value = mdData?.hGINPMOth || "";

        // if (mdData?.cMIC) {
        //   document.querySelector(`input[name="cMIC_op1_anal"][value="${mdData?.cMIC}"]`).checked = true || "";
        //   if (mdData?.cMIC === "op1") document.getElementById("cMIC_op1_op1_text_anal").value = mdData?.cmICOth || "";
        //   if (mdData?.cMIC === "op2") document.getElementById("cMIC_op1_op2_text_anal").value = mdData?.cmICOth || "";
        //   if (mdData?.cMIC === "op3") document.getElementById("cMIC_op1_op3_text_anal").value = mdData?.cmICOth || "";
        //   if (mdData?.cMIC === "op4") document.getElementById("cMIC_op1_op4_text_anal").value = mdData?.cmICOth || "";
        //   if (mdData?.cMIC === "op5") document.getElementById("cMIC_op1_op5_text_anal").value = mdData?.cmICOth || "";
        //   if (mdData?.cMIC === "op6") document.getElementById("cMIC_op1_op6_text_anal").value = mdData?.cmICOth || "";
        //   if (mdData?.cMIC === "op7") document.getElementById("cMIC_op1_op7_text_anal").value = mdData?.cmICOth || "";
        //   if (mdData?.cMIC === "op8") document.getElementById("cMIC_op1_op8_text_anal").value = mdData?.cmICOth || "";
        // }
        // if (mdData?.dITCSM) {
        //   document.querySelector(`input[name="dITCSM_op1_anal"][value="${mdData?.dITCSM}"]`).checked = true || "";
        //   if (mdData?.dITCSM === "op1") document.getElementById("dITCSM_op1_op1_text_anal").value = mdData?.dITCSMOth || "";
        //   if (mdData?.dITCSM === "op2") document.getElementById("dITCSM_op1_op2_text_anal").value = mdData?.dITCSMOth || "";
        //   if (mdData?.dITCSM === "op4") document.getElementById("dITCSM_op1_op4_text_anal").value = mdData?.dITCSMOth || "";
        //   if (mdData?.dITCSM === "op5") document.getElementById("dITCSM_op1_op5_text_anal").value = mdData?.dITCSMOth || "";
        //   if (mdData?.dITCSM === "op8") document.getElementById("dITCSM_op1_op8_text_anal").value = mdData?.dITCSMOth || "";
        //   if (mdData?.dITCSM === "op9") document.getElementById("dITCSM_op1_op9_text_anal").value = mdData?.dITCSMOth || "";
        // }
        // if (mdData?.sMSIT) {
        //   document.querySelector(`input[name="sMSIT_anal"][value="${mdData?.sMSIT}"]`).checked = true || "";
        //   if (mdData?.sMSIT === "op1") document.getElementById("sMSIT_op2_op1_text_anal").value = mdData?.sMSITOth || "";
        //   if (mdData?.sMSIT === "op2") document.getElementById("sMSIT_op2_op2_text_anal").value = mdData?.sMSITOth || "";
        //   if (mdData?.sMSIT === "op3") document.getElementById("sMSIT_op2_op3_text_anal").value = mdData?.sMSITOth || "";
        //   if (mdData?.sMSIT === "op4") document.getElementById("sMSIT_op2_op4_text_anal").value = mdData?.sMSITOth || "";
        //   if (mdData?.sMSIT === "op5") document.getElementById("sMSIT_op2_op5_text_anal").value = mdData?.sMSITOth || "";
        //   if (mdData?.sMSIT === "op6") document.getElementById("sMSIT_op2_op6_text_anal").value = mdData?.sMSITOth || "";
        //   if (mdData?.sMSIT === "op7") document.getElementById("sMSIT_op2_op7_text_anal").value = mdData?.sMSITOth || "";
        //   if (mdData?.sMSIT === "op8") document.getElementById("sMSIT_op2_op8_text_anal").value = mdData?.sMSITOth || "";
        // }
        if (mdData?.cMIC1) {
            document.querySelector(`input[name="cMIC1_op1_anal"][value="${mdData?.cMIC1}"]`).checked = true || "";
            if (mdData?.cMIC1 === "op1") document.getElementById("cMIC1_op1_op1_text_anal").value = mdData?.cMIC1Oth || "";
            if (mdData?.cMIC1 === "op2") document.getElementById("cMIC1_op1_op2_text_anal").value = mdData?.cMIC1Oth || "";
            if (mdData?.cMIC1 === "op3") document.getElementById("cMIC1_op1_op3_text_anal").value = mdData?.cMIC1Oth || "";
            if (mdData?.cMIC1 === "op4") document.getElementById("cMIC1_op1_op4_text_anal").value = mdData?.cMIC1Oth || "";
            if (mdData?.cMIC1 === "op5") document.getElementById("cMIC1_op1_op5_text_anal").value = mdData?.cMIC1Oth || "";
        }

        if (mdData?.dITCSM1) {
            document.querySelector(`input[name="dITCSM1_op1_anal"][value="${mdData?.dITCSM1}"]`).checked = true || "";
            if (mdData?.dITCSM1 === "op1") document.getElementById("dITCSM1_op1_op1_text_anal").value = mdData?.dITCSM1Oth || "";
            if (mdData?.dITCSM1 === "op2") document.getElementById("dITCSM1_op1_op2_text_anal").value = mdData?.dITCSM1Oth || "";
            if (mdData?.dITCSM1 === "op4") document.getElementById("dITCSM1_op1_op4_text_anal").value = mdData?.dITCSM1Oth || "";
            if (mdData?.dITCSM1 === "op5") document.getElementById("dITCSM1_op1_op5_text_anal").value = mdData?.dITCSM1Oth || "";
            if (mdData?.dITCSM1 === "op8") document.getElementById("dITCSM1_op1_op8_text_anal").value = mdData?.dITCSM1Oth || "";
            if (mdData?.dITCSM1 === "op9") document.getElementById("dITCSM1_op1_op9_text_anal").value = mdData?.dITCSM1Oth || "";
            if (mdData?.dITCSM1 === "op10") document.getElementById("dITCSM1_op1_op10_text_anal").value = mdData?.dITCSM1Oth || "";
        }
        if (mdData.sMIIT) {
            document.querySelector(`input[name="sMIIT_op1_anal"][value="${mdData.sMIIT}"]`).checked = true || "";
            if (mdData.sMIIT === "op1") document.getElementById("sMIIT_op1_op1_text_anal").value = mdData.sMIITOth || "";
            if (mdData.sMIIT === "op2") document.getElementById("sMIIT_op1_op2_text_anal").value = mdData.sMIITOth || "";
            if (mdData.sMIIT === "op3") document.getElementById("sMIIT_op1_op3_text_anal").value = mdData.sMIITOth || "";
            if (mdData.sMIIT === "op4") document.getElementById("sMIIT_op1_op4_text_anal").value = mdData.sMIITOth || "";
            if (mdData.sMIIT === "op5") document.getElementById("sMIIT_op1_op5_text_anal").value = mdData.sMIITOth || "";
            if (mdData.sMIIT === "op6") document.getElementById("sMIIT_op1_op6_text_anal").value = mdData.sMIITOth || "";
            if (mdData.sMIIT === "op7") document.getElementById("sMIIT_op1_op7_text_anal").value = mdData.sMIITOth || "";
            if (mdData.sMIIT === "op8") document.getElementById("sMIIT_op1_op8_text_anal").value = mdData.sMIITOth || "";
        }

        document.getElementById("pTNM_anal").value = mdData.ptnm || "";
        if (mdData.rlnsts) document.querySelector(`input[name="rlnsts_anal"][value="${mdData.rlnsts}"]`).checked = true || "";

        document.getElementById("nodesTested_anal").value = mdData.nnt || "";
        document.getElementById("positiveNodes_anal").value = mdData.npn || "";
        if (mdData.tsz) {
            const [tL, tW, tH] = mdData.tsz.split(/[xX]/);

            document.getElementById("tumorSizeL_anal").value = tL !== undefined ? tL : "";
            document.getElementById("tumorSizeW_anal").value = tW !== undefined ? tW : "";
            document.getElementById("tumorSizeH_anal").value = tH !== undefined ? tH : "";
        }
        document.getElementById("sps_anal").value = mdData?.sps || "";

        document.getElementById("tDep_anal").value = mdData?.tDep || "";
        document.getElementById("tDep_text_anal").value = mdData?.tDepOth || "";
        document.getElementById("tDepP_anal").value = mdData?.tDepP || "";
        document.getElementById("tDepP_text_anal").value = mdData?.tDepPOth || "";
        document.getElementById("af_anal").value = mdData?.af || "";
        if (mdData.act) document.querySelector(`input[name="ACT_anal"][value="${mdData.act}"]`).checked = true || "";
        actYes_anal();
        document.getElementById("actDrugCycles_anal").value = mdData.actdc || "";
        document.getElementById("actDateLastCycle_anal").value = mdData.actdls || "";
        if (mdData.rd) document.querySelector(`input[name="RadioT_anal"][value="${mdData.rd}"]`).checked = true || "";
        RadioTYes_anal();
        document.getElementById("rtDetails1_anal").value = mdData.rdd1 || "";
        document.getElementById("rtDetails2_anal").value = mdData.rdd2 || "";
        document.getElementById("rtDetails3_anal").value = mdData.rdd3 || "";
        document.getElementById("rtDateOfLastCycle_anal").value = mdData.rtdls || "";
        if (mdData.trt) document.querySelector(`input[name="tarT_anal"][value="${mdData.trt}"]`).checked = true || "";
        document.getElementById("tarTDetails_anal").value = mdData.trtD || "";
        if (mdData.ipba) document.querySelector(`input[name="pbT_anal"][value="${mdData.ipba}"]`).checked = true || "";
        document.getElementById("PBInput_anal").value = mdData.ipbainfo || "";
        document.getElementById("mddataEB_anal").value = mdData.mdu || "";

        if (mdData.cm) {
            let comMed = mdData.cm;
            const dropdownContainer = document.getElementById("cvSym_anal");

            Object.keys(comMed).forEach((info) => {
                const data = comMed[info];

                const newDiv = document.createElement("div");
                const newDiv1 = document.createElement("div");
                const newDiv2 = document.createElement("div");

                newDiv.classList.add("col-sm-3", "mt-2", "cmd_anal");
                newDiv1.classList.add("col-sm-8", "mt-2", "cmd_anal");
                newDiv2.classList.add("col-sm-1", "mt-2", "pr-4", "cmd_anal");
                const newSelect = document.createElement("select");
                const inputWrapper = document.createElement("div"); // This holds one or two inputs
                inputWrapper.classList.add("form-row");

                newSelect.classList.add("form-control");

                const options = [
                    { value: "", text: "" },
                    { value: "Diabetic", text: "Type 2 Diabetic Mellitus" },
                    { value: "Cardiac", text: "Cardiac" },
                    { value: "Hypertension", text: "Hypertension" },
                    { value: "Other", text: "Other" },
                ];

                options.forEach((optionData) => {
                    const option = document.createElement("option");
                    option.value = optionData.value;
                    option.textContent = optionData.text;
                    if (optionData.value === data.selectedOption) {
                        option.selected = true;
                    }
                    newSelect.appendChild(option);
                });
                if (data.selectedOption === "Other") {
                    const otherInput1 = document.createElement("input");
                    const otherInput2 = document.createElement("input");

                    otherInput1.classList.add("form-control", "col-sm-6");
                    otherInput2.classList.add("form-control", "col-sm-6");

                    otherInput1.type = "text";
                    otherInput2.type = "text";

                    otherInput1.placeholder = "Comorbidity";
                    otherInput2.placeholder = "Medicines";

                    otherInput1.value = data.textValue.input1 || "";
                    otherInput2.value = data.textValue.input2 || "";

                    inputWrapper.appendChild(otherInput1);
                    inputWrapper.appendChild(otherInput2);
                } else {
                    const defaultInput = document.createElement("input");
                    defaultInput.classList.add("form-control");
                    defaultInput.type = "text";
                    defaultInput.placeholder = "Medicines";
                    defaultInput.value = data.textValue || "";
                    inputWrapper.appendChild(defaultInput);
                }

                newDiv2.style.display = "flex";
                newDiv2.style.flexDirection = "row-reverse";
                const imgGroup = document.createElement("div");
                imgGroup.classList.add("input-group-append");

                const img1 = document.createElement("img");
                img1.src = "assets/images/delete-2.svg";
                img1.id = "cvSymRemBtn";
                img1.style.height = "36px";
                img1.style.width = "36px";
                img1.style.marginTop = "-2px";
                img1.style.cursor = "pointer";
                img1.addEventListener("click", function () {
                    dropdownContainer.removeChild(newDiv);
                    dropdownContainer.removeChild(newDiv1);
                    dropdownContainer.removeChild(newDiv2);
                });

                imgGroup.appendChild(img1);

                newDiv.appendChild(newSelect);
                newDiv1.appendChild(inputWrapper);
                newDiv2.appendChild(imgGroup);

                dropdownContainer.appendChild(newDiv);
                dropdownContainer.appendChild(newDiv1);

                if (mode === "SearchView" || mode === "PendingView" || mode === "EditFollowUps") {
                    const inputs = dropdownContainer.querySelectorAll("input, select");
                    inputs.forEach((input) => (input.disabled = true));
                }

                if (mode !== "SearchView" && mode !== "PendingView") {
                    dropdownContainer.appendChild(newDiv2);
                }
                newSelect.addEventListener("change", function () {
                    inputWrapper.innerHTML = "";

                    if (this.value === "Other") {
                        const otherInput1 = document.createElement("input");
                        const otherInput2 = document.createElement("input");

                        otherInput1.classList.add("form-control", "col-sm-6");
                        otherInput2.classList.add("form-control", "col-sm-6");

                        otherInput1.value = data.input1 || "";
                        otherInput2.value = data.input2 || "";

                        inputWrapper.appendChild(otherInput1);
                        inputWrapper.appendChild(otherInput2);
                    } else {
                        const defaultInput = document.createElement("input");
                        defaultInput.classList.add("form-control");
                        defaultInput.type = "text";
                        defaultInput.placeholder = "Medicines";
                        inputWrapper.appendChild(defaultInput);
                    }
                });
            });
        }
        ExistComorbidity_anal();
    } catch (e) {
        console.error("Error in filling radio buttons:", e);
    }
}
// Colorectal Cancer
function fillMdForm_colo(mdData) {
    const formElements = [...document.querySelectorAll("input, select, textarea")];
    let mode = localStorage.getItem("mode");

    try {
        if (mdData.fhc) document.querySelector(`input[name="RadioFHabit_colo"][value="${mdData.fhc}"]`).checked = true || "";
        familyHabitToggle_colo();
        document.getElementById("familyRelation_colo").value = mdData.fhcr || "";
        document.getElementById("familyCancerType_colo").value = mdData.fhct || "";

        if (mdData.fh) document.querySelector(`input[name="RadioFdHabit_colo"][value="${mdData.fh}"]`).checked = true || "";
        if (mdData.hac) document.querySelector(`input[name="RadioAlcoholHabit_colo"][value="${mdData.hac}"]`).checked = true || "";
        if (mdData.hs) document.querySelector(`input[name="RadioSmokeHabit_colo"][value="${mdData.hs}"]`).checked = true || "";
        if (mdData.ec) document.querySelector(`input[name="ECH_colo"][value="${mdData.ec}"]`).checked = true || "";

        document.getElementById("ffQcComments_colo").value = mdData.ffqc || "";
        document.getElementById("ffTissueRemarks_colo").value = mdData.ftr || "";
        document.getElementById(`tumor_colo`).value = mdData.tst || "";
        document.getElementById(`tumor_Oth_colo`).value = mdData.tstOth || "";
        document.getElementById(`tumorSubSite_colo`).value = mdData.tsub || "";
        document.getElementById("tumorPercentage_colo").value = mdData.tp || "";
        document.getElementById("ageAtDiagnosis_colo").value = mdData.ad || "";
        document.getElementById("clinicalStage_colo").value = mdData.cs || "";

        if (mdData.ihcm) document.querySelector(`input[name="IHC_colo"][value="${mdData.ihcm}"]`).checked = true || "";
        IHCMarker_colo();
        document.getElementById("IHC_Description_colo").value = mdData.ihcd || "";
        document.getElementById("pdl1_colo").value = mdData.pdl1 || "";
        // Set MMR IHC radio button
        if (mdData?.mmrihc) {
            $(`input[name="MMRIHC_colo"][value="${mdData.mmrihc}"]`).prop("checked", true);
        }

        // Display/hide MMR IHC Loss container
        ToggleMMRIHC_colo();

        // Set MMR IHC Loss checkboxes
        if (mdData?.mmrihc === "los" && Array.isArray(mdData.mmrihcL)) {
            mdData.mmrihcL.forEach((value) => {
                $(`input[name="MMRIHCL_colo"][value="${value}"]`).prop("checked", true);
            });
        }

        // Set MLH1 PMS2 loss description
        $("#MMRIHCL_op1_desc_colo").val(mdData?.mmrihcLOth || "");

        // Update description field enabled/disabled state
        ToggleMMRIHCL_colo();
        if (mdData.gt) document.querySelector(`input[name="GeneticT_colo"][value="${mdData.gt}"]`).checked = true || "";
        GeneticT_colo();
        document.getElementById("gtr_colo").value = mdData.gtr || "";
        document.getElementById("GT_Description_colo").value = mdData.gtd || "";
        document.getElementById("mem_colo").value = mdData?.mem || "";
        document.getElementById("mem_Oth_colo").value = mdData?.memOth || "";
        document.getElementById("tec_colo").value = mdData?.tec || "";
        document.getElementById("tec_Oth_colo").value = mdData?.tecOth || "";
        // document.getElementById("tea_colo").value = mdData?.tea || "";
        // document.getElementById("tea_Oth_colo").value = mdData?.teaOth || "";
        document.getElementById("submI_colo").value = mdData?.submI || "";
        document.getElementById("dSubI_colo").value = mdData?.dSubI || "";
        document.getElementById("eSubI_colo").value = mdData?.eSubI || "";
        document.getElementById("mTP_colo").value = mdData?.mTP || "";
        document.getElementById("mTP_Oth_colo").value = mdData?.mTPOth || "";

        document.getElementById("subtype_colo").value = mdData.pst || "";
        document.getElementById("subtype_colo").dispatchEvent(new Event("change")); // Trigger change event to update dependent fields
        document.getElementById("pstOt_colo").value = mdData.pstOt || "";
        document.getElementById("sampleGrade_colo").value = mdData.gd || "";
        document.getElementById("sampleGrade_Oth_colo").value = mdData.gdOth || "";
        // document.getElementById("tec1_colo").value = mdData?.tec1 || "";
        // document.getElementById("tec1_Oth_colo").value = mdData?.tec1Oth || "";
        document.getElementById("submI1_colo").value = mdData?.submI1 || "";
        if (mdData.dSubMI) {
            document.querySelector(`input[name="dSubMI_colo"][value="${mdData.dSubMI}"]`).checked = true || "";
            document.getElementById("dSubMI_op4_text_colo").value = mdData.dSubMI === "op4" ? mdData.dSubMIOth || "" : "";
            document.getElementById("dSubMI_op5_text_colo").value = mdData.dSubMI === "op5" ? mdData.dSubMIOth || "" : "";
        }
        document.getElementById("eSubMIE_colo").value = mdData?.eSubMIE || "";
        document.getElementById("eSubMI_op4_text_colo").value = mdData?.eSubMIEOth || "";
        document.getElementById("lviColon_colo").value = mdData?.lviColo || "";
        document.getElementById("lviColon_Oth_colo").value = mdData?.lviColoOth || "";
        // if (mdData.lvi) document.querySelector(`input[name="LVI_colo"][value="${mdData.lvi}"]`).checked = true || "";
        // if (mdData.lvi === "op3") document.getElementById("lviCannot_Oth_colo").value = mdData.lviOth || "";
        if (mdData.pni) document.querySelector(`input[name="PNI_colo"][value="${mdData.pni}"]`).checked = true || "";
        if (mdData.pni === "op3") document.getElementById("PNICannot_Oth_colo").value = mdData.pniOth || "";
        document.getElementById("tBS_colo").value = mdData?.tBS || "";
        document.getElementById("tBS_Oth_colo").value = mdData?.tBSOth || "";
        document.getElementById("typICA_colo").value = mdData?.typICA || "";
        document.getElementById("typICA_Oth_colo").value = mdData?.typICAOth || "";
        document.getElementById("sMStsIT_colo").value = mdData?.sMStsIT || "";
        document.getElementById("sMSIT_Oth_colo").value = mdData?.sMStsITOth || "";
        document.getElementById("mststNIT_colo").value = mdData?.mststNIT || "";
        document.getElementById("mststNIT_Oth_colo").value = mdData?.mststNITOth || "";
        // document.getElementById("smstsN_colo").value = mdData?.smstsN || "";

        // document.getElementById("mstsHGTN_colo").value = mdData?.mstsHGTN || "";
        // document.getElementById("mstsHGTN_text_colo").value = mdData?.mstsHGTNOth || "";
        // document.getElementById("hGINPM_colo").value = mdData?.hGINPM || "";
        // document.getElementById("hGINPM_text_colo").value = mdData?.hGINPMOth || "";

        if (mdData?.cMIC) {
            document.querySelector(`input[name="cMIC_op1_colo"][value="${mdData?.cMIC}"]`).checked = true || "";
            if (mdData?.cMIC === "op1") document.getElementById("cMIC_op1_op1_text_colo").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op2") document.getElementById("cMIC_op1_op2_text_colo").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op3") document.getElementById("cMIC_op1_op3_text_colo").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op4") document.getElementById("cMIC_op1_op4_text_colo").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op5") document.getElementById("cMIC_op1_op5_text_colo").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op6") document.getElementById("cMIC_op1_op6_text_colo").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op7") document.getElementById("cMIC_op1_op7_text_colo").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op8") document.getElementById("cMIC_op1_op8_text_colo").value = mdData?.cmICOth || "";
        }
        if (mdData?.dITCSM) {
            document.querySelector(`input[name="dITCSM_op1_colo"][value="${mdData?.dITCSM}"]`).checked = true || "";
            if (mdData?.dITCSM === "op1") document.getElementById("dITCSM_op1_op1_text_colo").value = mdData?.dITCSMOth || "";
            if (mdData?.dITCSM === "op2") document.getElementById("dITCSM_op1_op2_text_colo").value = mdData?.dITCSMOth || "";
            if (mdData?.dITCSM === "op4") document.getElementById("dITCSM_op1_op4_text_colo").value = mdData?.dITCSMOth || "";
            if (mdData?.dITCSM === "op5") document.getElementById("dITCSM_op1_op5_text_colo").value = mdData?.dITCSMOth || "";
            if (mdData?.dITCSM === "op8") document.getElementById("dITCSM_op1_op8_text_colo").value = mdData?.dITCSMOth || "";
            if (mdData?.dITCSM === "op9") document.getElementById("dITCSM_op1_op9_text_colo").value = mdData?.dITCSMOth || "";
        }
        if (mdData?.sMSIT) {
            document.querySelector(`input[name="sMSIT_colo"][value="${mdData?.sMSIT}"]`).checked = true || "";
            if (mdData?.sMSIT === "op1") document.getElementById("sMSIT_op2_op1_text_colo").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op2") document.getElementById("sMSIT_op2_op2_text_colo").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op3") document.getElementById("sMSIT_op2_op3_text_colo").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op4") document.getElementById("sMSIT_op2_op4_text_colo").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op5") document.getElementById("sMSIT_op2_op5_text_colo").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op6") document.getElementById("sMSIT_op2_op6_text_colo").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op7") document.getElementById("sMSIT_op2_op7_text_colo").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op8") document.getElementById("sMSIT_op2_op8_text_colo").value = mdData?.sMSITOth || "";
        }
        // if (mdData?.cMIC1) {
        //   document.querySelector(`input[name="cMIC1_op1_colo"][value="${mdData?.cMIC1}"]`).checked = true || "";
        //   if (mdData?.cMIC1 === "op1") document.getElementById("cMIC1_op1_op1_text_colo").value = mdData?.cMIC1Oth || "";
        //   if (mdData?.cMIC1 === "op2") document.getElementById("cMIC1_op1_op2_text_colo").value = mdData?.cMIC1Oth || "";
        //   if (mdData?.cMIC1 === "op3") document.getElementById("cMIC1_op1_op3_text_colo").value = mdData?.cMIC1Oth || "";
        //   if (mdData?.cMIC1 === "op4") document.getElementById("cMIC1_op1_op4_text_colo").value = mdData?.cMIC1Oth || "";
        //   if (mdData?.cMIC1 === "op5") document.getElementById("cMIC1_op1_op5_text_colo").value = mdData?.cMIC1Oth || "";
        // }

        // if (mdData?.dITCSM1) {
        //   document.querySelector(`input[name="dITCSM1_op1_colo"][value="${mdData?.dITCSM1}"]`).checked = true || "";
        //   if (mdData?.dITCSM1 === "op1") document.getElementById("dITCSM1_op1_op1_text_colo").value = mdData?.dITCSM1Oth || "";
        //   if (mdData?.dITCSM1 === "op2") document.getElementById("dITCSM1_op1_op2_text_colo").value = mdData?.dITCSM1Oth || "";
        //   if (mdData?.dITCSM1 === "op4") document.getElementById("dITCSM1_op1_op4_text_colo").value = mdData?.dITCSM1Oth || "";
        //   if (mdData?.dITCSM1 === "op5") document.getElementById("dITCSM1_op1_op5_text_colo").value = mdData?.dITCSM1Oth || "";
        //   if (mdData?.dITCSM1 === "op8") document.getElementById("dITCSM1_op1_op8_text_colo").value = mdData?.dITCSM1Oth || "";
        //   if (mdData?.dITCSM1 === "op9") document.getElementById("dITCSM1_op1_op9_text_colo").value = mdData?.dITCSM1Oth || "";
        //   if (mdData?.dITCSM1 === "op10") document.getElementById("dITCSM1_op1_op10_text_colo").value = mdData?.dITCSM1Oth || "";
        // }
        // if (mdData.sMIIT) {
        //   document.querySelector(`input[name="sMIIT_op1_colo"][value="${mdData.sMIIT}"]`).checked = true || "";
        //   if (mdData.sMIIT === "op1") document.getElementById("sMIIT_op1_op1_text_colo").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op2") document.getElementById("sMIIT_op1_op2_text_colo").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op3") document.getElementById("sMIIT_op1_op3_text_colo").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op4") document.getElementById("sMIIT_op1_op4_text_colo").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op5") document.getElementById("sMIIT_op1_op5_text_colo").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op6") document.getElementById("sMIIT_op1_op6_text_colo").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op7") document.getElementById("sMIIT_op1_op7_text_colo").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op8") document.getElementById("sMIIT_op1_op8_text_colo").value = mdData?.sMIITOth || "";
        // }

        document.getElementById("pTNM_colo").value = mdData.ptnm || "";
        if (mdData.rlnsts) document.querySelector(`input[name="rlnsts_colo"][value="${mdData.rlnsts}"]`).checked = true || "";

        document.getElementById("nodesTested_colo").value = mdData.nnt || "";
        document.getElementById("positiveNodes_colo").value = mdData.npn || "";
        if (mdData.tsz) {
            const [tL, tW, tH] = mdData.tsz.split(/[xX]/);

            document.getElementById("tumorSizeL_colo").value = tL !== undefined ? tL : "";
            document.getElementById("tumorSizeW_colo").value = tW !== undefined ? tW : "";
            document.getElementById("tumorSizeH_colo").value = tH !== undefined ? tH : "";
        }
        document.getElementById("sps_colo").value = mdData?.sps || "";

        document.getElementById("tDep_colo").value = mdData?.tDep || "";
        document.getElementById("tDep_text_colo").value = mdData?.tDepOth || "";
        document.getElementById("tDepP_colo").value = mdData?.tDepP || "";
        document.getElementById("tDepP_text_colo").value = mdData?.tDepPOth || "";
        document.getElementById("af_colo").value = mdData?.af || "";
        if (mdData.act) document.querySelector(`input[name="ACT_colo"][value="${mdData.act}"]`).checked = true || "";
        actYes_colo();
        document.getElementById("actDrugCycles_colo").value = mdData.actdc || "";
        document.getElementById("actDateLastCycle_colo").value = mdData.actdls || "";
        if (mdData.rd) document.querySelector(`input[name="RadioT_colo"][value="${mdData.rd}"]`).checked = true || "";
        RadioTYes_colo();
        document.getElementById("rtDetails1_colo").value = mdData.rdd1 || "";
        document.getElementById("rtDetails2_colo").value = mdData.rdd2 || "";
        document.getElementById("rtDetails3_colo").value = mdData.rdd3 || "";
        document.getElementById("rtDateOfLastCycle_colo").value = mdData.rtdls || "";
        if (mdData.trt) document.querySelector(`input[name="tarT_colo"][value="${mdData.trt}"]`).checked = true || "";
        document.getElementById("tarTDetails_colo").value = mdData.trtD || "";
        if (mdData.ipba) document.querySelector(`input[name="pbT_colo"][value="${mdData.ipba}"]`).checked = true || "";
        document.getElementById("PBInput_colo").value = mdData.ipbainfo || "";
        document.getElementById("mddataEB_colo").value = mdData.mdu || "";

        if (mdData.cm) {
            let comMed = mdData.cm;
            const dropdownContainer = document.getElementById("cvSym_colo");

            Object.keys(comMed).forEach((info) => {
                const data = comMed[info];

                const newDiv = document.createElement("div");
                const newDiv1 = document.createElement("div");
                const newDiv2 = document.createElement("div");

                newDiv.classList.add("col-sm-3", "mt-2", "cmd_colo");
                newDiv1.classList.add("col-sm-8", "mt-2", "cmd_colo");
                newDiv2.classList.add("col-sm-1", "mt-2", "pr-4", "cmd_colo");
                const newSelect = document.createElement("select");
                const inputWrapper = document.createElement("div"); // This holds one or two inputs
                inputWrapper.classList.add("form-row");

                newSelect.classList.add("form-control");

                const options = [
                    { value: "", text: "" },
                    { value: "Diabetic", text: "Type 2 Diabetic Mellitus" },
                    { value: "Cardiac", text: "Cardiac" },
                    { value: "Hypertension", text: "Hypertension" },
                    { value: "Other", text: "Other" },
                ];

                options.forEach((optionData) => {
                    const option = document.createElement("option");
                    option.value = optionData.value;
                    option.textContent = optionData.text;
                    if (optionData.value === data.selectedOption) {
                        option.selected = true;
                    }
                    newSelect.appendChild(option);
                });
                if (data.selectedOption === "Other") {
                    const otherInput1 = document.createElement("input");
                    const otherInput2 = document.createElement("input");

                    otherInput1.classList.add("form-control", "col-sm-6");
                    otherInput2.classList.add("form-control", "col-sm-6");

                    otherInput1.type = "text";
                    otherInput2.type = "text";

                    otherInput1.placeholder = "Comorbidity";
                    otherInput2.placeholder = "Medicines";

                    otherInput1.value = data.textValue.input1 || "";
                    otherInput2.value = data.textValue.input2 || "";

                    inputWrapper.appendChild(otherInput1);
                    inputWrapper.appendChild(otherInput2);
                } else {
                    const defaultInput = document.createElement("input");
                    defaultInput.classList.add("form-control");
                    defaultInput.type = "text";
                    defaultInput.placeholder = "Medicines";
                    defaultInput.value = data.textValue || "";
                    inputWrapper.appendChild(defaultInput);
                }

                newDiv2.style.display = "flex";
                newDiv2.style.flexDirection = "row-reverse";
                const imgGroup = document.createElement("div");
                imgGroup.classList.add("input-group-append");

                const img1 = document.createElement("img");
                img1.src = "assets/images/delete-2.svg";
                img1.id = "cvSymRemBtn";
                img1.style.height = "36px";
                img1.style.width = "36px";
                img1.style.marginTop = "-2px";
                img1.style.cursor = "pointer";
                img1.addEventListener("click", function () {
                    dropdownContainer.removeChild(newDiv);
                    dropdownContainer.removeChild(newDiv1);
                    dropdownContainer.removeChild(newDiv2);
                });

                imgGroup.appendChild(img1);

                newDiv.appendChild(newSelect);
                newDiv1.appendChild(inputWrapper);
                newDiv2.appendChild(imgGroup);

                dropdownContainer.appendChild(newDiv);
                dropdownContainer.appendChild(newDiv1);

                if (mode === "SearchView" || mode === "PendingView" || mode === "EditFollowUps") {
                    const inputs = dropdownContainer.querySelectorAll("input, select");
                    inputs.forEach((input) => (input.disabled = true));
                }

                if (mode !== "SearchView" && mode !== "PendingView") {
                    dropdownContainer.appendChild(newDiv2);
                }
                newSelect.addEventListener("change", function () {
                    inputWrapper.innerHTML = "";

                    if (this.value === "Other") {
                        const otherInput1 = document.createElement("input");
                        const otherInput2 = document.createElement("input");

                        otherInput1.classList.add("form-control", "col-sm-6");
                        otherInput2.classList.add("form-control", "col-sm-6");

                        otherInput1.value = data.input1 || "";
                        otherInput2.value = data.input2 || "";

                        inputWrapper.appendChild(otherInput1);
                        inputWrapper.appendChild(otherInput2);
                    } else {
                        const defaultInput = document.createElement("input");
                        defaultInput.classList.add("form-control");
                        defaultInput.type = "text";
                        defaultInput.placeholder = "Medicines";
                        inputWrapper.appendChild(defaultInput);
                    }
                });
            });
        }
        ExistComorbidity_colo();
    } catch (e) {
        console.error("Error in filling radio buttons:", e);
    }
}
function fillMdForm_rect(mdData) {
    const formElements = [...document.querySelectorAll("input, select, textarea")];
    let mode = localStorage.getItem("mode");

    try {
        if (mdData.fhc) document.querySelector(`input[name="RadioFHabit_rect"][value="${mdData.fhc}"]`).checked = true || "";
        familyHabitToggle_rect();
        document.getElementById("familyRelation_rect").value = mdData.fhcr || "";
        document.getElementById("familyCancerType_rect").value = mdData.fhct || "";

        if (mdData.fh) document.querySelector(`input[name="RadioFdHabit_rect"][value="${mdData.fh}"]`).checked = true || "";
        if (mdData.hac) document.querySelector(`input[name="RadioAlcoholHabit_rect"][value="${mdData.hac}"]`).checked = true || "";
        if (mdData.hs) document.querySelector(`input[name="RadioSmokeHabit_rect"][value="${mdData.hs}"]`).checked = true || "";
        if (mdData.ec) document.querySelector(`input[name="ECH_rect"][value="${mdData.ec}"]`).checked = true || "";

        document.getElementById("ffQcComments_rect").value = mdData.ffqc || "";
        document.getElementById("ffTissueRemarks_rect").value = mdData.ftr || "";
        document.getElementById(`tumor_rect`).value = mdData.tst || "";
        document.getElementById(`tumor_Oth_rect`).value = mdData.tstOth || "";
        document.getElementById(`tumorSubSite_rect`).value = mdData.tsub || "";
        document.getElementById("tumorPercentage_rect").value = mdData.tp || "";
        document.getElementById("ageAtDiagnosis_rect").value = mdData.ad || "";
        document.getElementById("clinicalStage_rect").value = mdData.cs || "";

        if (mdData.ihcm) document.querySelector(`input[name="IHC_rect"][value="${mdData.ihcm}"]`).checked = true || "";
        IHCMarker_rect();
        document.getElementById("IHC_Description_rect").value = mdData.ihcd || "";
        document.getElementById("pdl1_rect").value = mdData.pdl1 || "";
        // Set MMR IHC radio button
        if (mdData?.mmrihc) {
            $(`input[name="MMRIHC_rect"][value="${mdData.mmrihc}"]`).prop("checked", true);
        }

        // Display/hide MMR IHC Loss container
        ToggleMMRIHC_rect();

        // Set MMR IHC Loss checkboxes
        if (mdData?.mmrihc === "los" && Array.isArray(mdData.mmrihcL)) {
            mdData.mmrihcL.forEach((value) => {
                $(`input[name="MMRIHCL_rect"][value="${value}"]`).prop("checked", true);
            });
        }

        // Set MLH1 PMS2 loss description
        $("#MMRIHCL_op1_desc_rect").val(mdData?.mmrihcLOth || "");

        // Update description field enabled/disabled state
        ToggleMMRIHCL_rect();
        if (mdData.gt) document.querySelector(`input[name="GeneticT_rect"][value="${mdData.gt}"]`).checked = true || "";
        GeneticT_rect();
        document.getElementById("gtr_rect").value = mdData.gtr || "";
        document.getElementById("GT_Description_rect").value = mdData.gtd || "";
        document.getElementById("mem_rect").value = mdData?.mem || "";
        document.getElementById("mem_Oth_rect").value = mdData?.memOth || "";
        document.getElementById("tec_rect").value = mdData?.tec || "";
        document.getElementById("tec_Oth_rect").value = mdData?.tecOth || "";
        // document.getElementById("tea_rect").value = mdData?.tea || "";
        // document.getElementById("tea_Oth_rect").value = mdData?.teaOth || "";
        document.getElementById("submI_rect").value = mdData?.submI || "";
        document.getElementById("dSubI_rect").value = mdData?.dSubI || "";
        document.getElementById("eSubI_rect").value = mdData?.eSubI || "";
        document.getElementById("mTP_rect").value = mdData?.mTP || "";
        document.getElementById("mTP_Oth_rect").value = mdData?.mTPOth || "";

        document.getElementById("subtype_rect").value = mdData.pst || "";
        document.getElementById("subtype_rect").dispatchEvent(new Event("change")); // Trigger change event to update dependent fields
        document.getElementById("pstOt_rect").value = mdData.pstOt || "";
        document.getElementById("sampleGrade_rect").value = mdData.gd || "";
        document.getElementById("sampleGrade_Oth_rect").value = mdData.gdOth || "";
        // document.getElementById("tec1_rect").value = mdData?.tec1 || "";
        // document.getElementById("tec1_Oth_rect").value = mdData?.tec1Oth || "";
        document.getElementById("submI1_rect").value = mdData?.submI1 || "";
        if (mdData.dSubMI) {
            document.querySelector(`input[name="dSubMI_rect"][value="${mdData.dSubMI}"]`).checked = true || "";
            document.getElementById("dSubMI_op4_text_rect").value = mdData.dSubMI === "op4" ? mdData.dSubMIOth || "" : "";
            document.getElementById("dSubMI_op5_text_rect").value = mdData.dSubMI === "op5" ? mdData.dSubMIOth || "" : "";
        }
        document.getElementById("eSubMIE_rect").value = mdData?.eSubMIE || "";
        document.getElementById("eSubMI_op4_text_rect").value = mdData?.eSubMIEOth || "";
        document.getElementById("lviColon_rect").value = mdData?.lviColo || "";
        document.getElementById("lviColon_Oth_rect").value = mdData?.lviColoOth || "";
        // if (mdData.lvi) document.querySelector(`input[name="LVI_rect"][value="${mdData.lvi}"]`).checked = true || "";
        // if (mdData.lvi === "op3") document.getElementById("lviCannot_Oth_rect").value = mdData.lviOth || "";
        if (mdData.pni) document.querySelector(`input[name="PNI_rect"][value="${mdData.pni}"]`).checked = true || "";
        if (mdData.pni === "op3") document.getElementById("PNICannot_Oth_rect").value = mdData.pniOth || "";
        document.getElementById("tBS_rect").value = mdData?.tBS || "";
        document.getElementById("tBS_Oth_rect").value = mdData?.tBSOth || "";
        document.getElementById("typICA_rect").value = mdData?.typICA || "";
        document.getElementById("typICA_Oth_rect").value = mdData?.typICAOth || "";
        document.getElementById("sMStsIT_rect").value = mdData?.sMStsIT || "";
        document.getElementById("sMSIT_Oth_rect").value = mdData?.sMStsITOth || "";
        document.getElementById("mststNIT_rect").value = mdData?.mststNIT || "";
        document.getElementById("mststNIT_Oth_rect").value = mdData?.mststNITOth || "";
        // document.getElementById("smstsN_rect").value = mdData?.smstsN || "";

        // document.getElementById("mstsHGTN_rect").value = mdData?.mstsHGTN || "";
        // document.getElementById("mstsHGTN_text_rect").value = mdData?.mstsHGTNOth || "";
        // document.getElementById("hGINPM_rect").value = mdData?.hGINPM || "";
        // document.getElementById("hGINPM_text_rect").value = mdData?.hGINPMOth || "";

        if (mdData?.cMIC) {
            document.querySelector(`input[name="cMIC_op1_rect"][value="${mdData?.cMIC}"]`).checked = true || "";
            if (mdData?.cMIC === "op1") document.getElementById("cMIC_op1_op1_text_rect").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op2") document.getElementById("cMIC_op1_op2_text_rect").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op3") document.getElementById("cMIC_op1_op3_text_rect").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op4") document.getElementById("cMIC_op1_op4_text_rect").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op5") document.getElementById("cMIC_op1_op5_text_rect").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op6") document.getElementById("cMIC_op1_op6_text_rect").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op7") document.getElementById("cMIC_op1_op7_text_rect").value = mdData?.cmICOth || "";
            if (mdData?.cMIC === "op8") document.getElementById("cMIC_op1_op8_text_rect").value = mdData?.cmICOth || "";
        }
        if (mdData?.dITCSM) {
            document.querySelector(`input[name="dITCSM_op1_rect"][value="${mdData?.dITCSM}"]`).checked = true || "";
            if (mdData?.dITCSM === "op1") document.getElementById("dITCSM_op1_op1_text_rect").value = mdData?.dITCSMOth || "";
            if (mdData?.dITCSM === "op2") document.getElementById("dITCSM_op1_op2_text_rect").value = mdData?.dITCSMOth || "";
            if (mdData?.dITCSM === "op4") document.getElementById("dITCSM_op1_op4_text_rect").value = mdData?.dITCSMOth || "";
            if (mdData?.dITCSM === "op5") document.getElementById("dITCSM_op1_op5_text_rect").value = mdData?.dITCSMOth || "";
            if (mdData?.dITCSM === "op8") document.getElementById("dITCSM_op1_op8_text_rect").value = mdData?.dITCSMOth || "";
            if (mdData?.dITCSM === "op9") document.getElementById("dITCSM_op1_op9_text_rect").value = mdData?.dITCSMOth || "";
        }
        if (mdData?.sMSIT) {
            document.querySelector(`input[name="sMSIT_rect"][value="${mdData?.sMSIT}"]`).checked = true || "";
            if (mdData?.sMSIT === "op1") document.getElementById("sMSIT_op2_op1_text_rect").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op2") document.getElementById("sMSIT_op2_op2_text_rect").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op3") document.getElementById("sMSIT_op2_op3_text_rect").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op4") document.getElementById("sMSIT_op2_op4_text_rect").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op5") document.getElementById("sMSIT_op2_op5_text_rect").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op6") document.getElementById("sMSIT_op2_op6_text_rect").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op7") document.getElementById("sMSIT_op2_op7_text_rect").value = mdData?.sMSITOth || "";
            if (mdData?.sMSIT === "op8") document.getElementById("sMSIT_op2_op8_text_rect").value = mdData?.sMSITOth || "";
        }
        // if (mdData?.cMIC1) {
        //   document.querySelector(`input[name="cMIC1_op1_rect"][value="${mdData?.cMIC1}"]`).checked = true || "";
        //   if (mdData?.cMIC1 === "op1") document.getElementById("cMIC1_op1_op1_text_rect").value = mdData?.cMIC1Oth || "";
        //   if (mdData?.cMIC1 === "op2") document.getElementById("cMIC1_op1_op2_text_rect").value = mdData?.cMIC1Oth || "";
        //   if (mdData?.cMIC1 === "op3") document.getElementById("cMIC1_op1_op3_text_rect").value = mdData?.cMIC1Oth || "";
        //   if (mdData?.cMIC1 === "op4") document.getElementById("cMIC1_op1_op4_text_rect").value = mdData?.cMIC1Oth || "";
        //   if (mdData?.cMIC1 === "op5") document.getElementById("cMIC1_op1_op5_text_rect").value = mdData?.cMIC1Oth || "";
        // }

        // if (mdData?.dITCSM1) {
        //   document.querySelector(`input[name="dITCSM1_op1_rect"][value="${mdData?.dITCSM1}"]`).checked = true || "";
        //   if (mdData?.dITCSM1 === "op1") document.getElementById("dITCSM1_op1_op1_text_rect").value = mdData?.dITCSM1Oth || "";
        //   if (mdData?.dITCSM1 === "op2") document.getElementById("dITCSM1_op1_op2_text_rect").value = mdData?.dITCSM1Oth || "";
        //   if (mdData?.dITCSM1 === "op4") document.getElementById("dITCSM1_op1_op4_text_rect").value = mdData?.dITCSM1Oth || "";
        //   if (mdData?.dITCSM1 === "op5") document.getElementById("dITCSM1_op1_op5_text_rect").value = mdData?.dITCSM1Oth || "";
        //   if (mdData?.dITCSM1 === "op8") document.getElementById("dITCSM1_op1_op8_text_rect").value = mdData?.dITCSM1Oth || "";
        //   if (mdData?.dITCSM1 === "op9") document.getElementById("dITCSM1_op1_op9_text_rect").value = mdData?.dITCSM1Oth || "";
        //   if (mdData?.dITCSM1 === "op10") document.getElementById("dITCSM1_op1_op10_text_rect").value = mdData?.dITCSM1Oth || "";
        // }
        // if (mdData.sMIIT) {
        //   document.querySelector(`input[name="sMIIT_op1_rect"][value="${mdData.sMIIT}"]`).checked = true || "";
        //   if (mdData.sMIIT === "op1") document.getElementById("sMIIT_op1_op1_text_rect").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op2") document.getElementById("sMIIT_op1_op2_text_rect").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op3") document.getElementById("sMIIT_op1_op3_text_rect").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op4") document.getElementById("sMIIT_op1_op4_text_rect").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op5") document.getElementById("sMIIT_op1_op5_text_rect").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op6") document.getElementById("sMIIT_op1_op6_text_rect").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op7") document.getElementById("sMIIT_op1_op7_text_rect").value = mdData?.sMIITOth || "";
        //   if (mdData.sMIIT === "op8") document.getElementById("sMIIT_op1_op8_text_rect").value = mdData?.sMIITOth || "";
        // }

        document.getElementById("pTNM_rect").value = mdData.ptnm || "";
        if (mdData.rlnsts) document.querySelector(`input[name="rlnsts_rect"][value="${mdData.rlnsts}"]`).checked = true || "";

        document.getElementById("nodesTested_rect").value = mdData.nnt || "";
        document.getElementById("positiveNodes_rect").value = mdData.npn || "";
        if (mdData.tsz) {
            const [tL, tW, tH] = mdData.tsz.split(/[xX]/);

            document.getElementById("tumorSizeL_rect").value = tL !== undefined ? tL : "";
            document.getElementById("tumorSizeW_rect").value = tW !== undefined ? tW : "";
            document.getElementById("tumorSizeH_rect").value = tH !== undefined ? tH : "";
        }
        document.getElementById("sps_rect").value = mdData?.sps || "";

        document.getElementById("tDep_rect").value = mdData?.tDep || "";
        document.getElementById("tDep_text_rect").value = mdData?.tDepOth || "";
        document.getElementById("tDepP_rect").value = mdData?.tDepP || "";
        document.getElementById("tDepP_text_rect").value = mdData?.tDepPOth || "";
        document.getElementById("af_rect").value = mdData?.af || "";
        if (mdData.act) document.querySelector(`input[name="ACT_rect"][value="${mdData.act}"]`).checked = true || "";
        actYes_rect();
        document.getElementById("actDrugCycles_rect").value = mdData.actdc || "";
        document.getElementById("actDateLastCycle_rect").value = mdData.actdls || "";
        if (mdData.rd) document.querySelector(`input[name="RadioT_rect"][value="${mdData.rd}"]`).checked = true || "";
        RadioTYes_rect();
        document.getElementById("rtDetails1_rect").value = mdData.rdd1 || "";
        document.getElementById("rtDetails2_rect").value = mdData.rdd2 || "";
        document.getElementById("rtDetails3_rect").value = mdData.rdd3 || "";
        document.getElementById("rtDateOfLastCycle_rect").value = mdData.rtdls || "";
        if (mdData.trt) document.querySelector(`input[name="tarT_rect"][value="${mdData.trt}"]`).checked = true || "";
        document.getElementById("tarTDetails_rect").value = mdData.trtD || "";
        if (mdData.ipba) document.querySelector(`input[name="pbT_rect"][value="${mdData.ipba}"]`).checked = true || "";
        document.getElementById("PBInput_rect").value = mdData.ipbainfo || "";
        document.getElementById("mddataEB_rect").value = mdData.mdu || "";

        if (mdData.cm) {
            let comMed = mdData.cm;
            const dropdownContainer = document.getElementById("cvSym_rect");

            Object.keys(comMed).forEach((info) => {
                const data = comMed[info];

                const newDiv = document.createElement("div");
                const newDiv1 = document.createElement("div");
                const newDiv2 = document.createElement("div");

                newDiv.classList.add("col-sm-3", "mt-2", "cmd_rect");
                newDiv1.classList.add("col-sm-8", "mt-2", "cmd_rect");
                newDiv2.classList.add("col-sm-1", "mt-2", "pr-4", "cmd_rect");
                const newSelect = document.createElement("select");
                const inputWrapper = document.createElement("div"); // This holds one or two inputs
                inputWrapper.classList.add("form-row");

                newSelect.classList.add("form-control");

                const options = [
                    { value: "", text: "" },
                    { value: "Diabetic", text: "Type 2 Diabetic Mellitus" },
                    { value: "Cardiac", text: "Cardiac" },
                    { value: "Hypertension", text: "Hypertension" },
                    { value: "Other", text: "Other" },
                ];

                options.forEach((optionData) => {
                    const option = document.createElement("option");
                    option.value = optionData.value;
                    option.textContent = optionData.text;
                    if (optionData.value === data.selectedOption) {
                        option.selected = true;
                    }
                    newSelect.appendChild(option);
                });
                if (data.selectedOption === "Other") {
                    const otherInput1 = document.createElement("input");
                    const otherInput2 = document.createElement("input");

                    otherInput1.classList.add("form-control", "col-sm-6");
                    otherInput2.classList.add("form-control", "col-sm-6");

                    otherInput1.type = "text";
                    otherInput2.type = "text";

                    otherInput1.placeholder = "Comorbidity";
                    otherInput2.placeholder = "Medicines";

                    otherInput1.value = data.textValue.input1 || "";
                    otherInput2.value = data.textValue.input2 || "";

                    inputWrapper.appendChild(otherInput1);
                    inputWrapper.appendChild(otherInput2);
                } else {
                    const defaultInput = document.createElement("input");
                    defaultInput.classList.add("form-control");
                    defaultInput.type = "text";
                    defaultInput.placeholder = "Medicines";
                    defaultInput.value = data.textValue || "";
                    inputWrapper.appendChild(defaultInput);
                }

                newDiv2.style.display = "flex";
                newDiv2.style.flexDirection = "row-reverse";
                const imgGroup = document.createElement("div");
                imgGroup.classList.add("input-group-append");

                const img1 = document.createElement("img");
                img1.src = "assets/images/delete-2.svg";
                img1.id = "cvSymRemBtn";
                img1.style.height = "36px";
                img1.style.width = "36px";
                img1.style.marginTop = "-2px";
                img1.style.cursor = "pointer";
                img1.addEventListener("click", function () {
                    dropdownContainer.removeChild(newDiv);
                    dropdownContainer.removeChild(newDiv1);
                    dropdownContainer.removeChild(newDiv2);
                });

                imgGroup.appendChild(img1);

                newDiv.appendChild(newSelect);
                newDiv1.appendChild(inputWrapper);
                newDiv2.appendChild(imgGroup);

                dropdownContainer.appendChild(newDiv);
                dropdownContainer.appendChild(newDiv1);

                if (mode === "SearchView" || mode === "PendingView" || mode === "EditFollowUps") {
                    const inputs = dropdownContainer.querySelectorAll("input, select");
                    inputs.forEach((input) => (input.disabled = true));
                }

                if (mode !== "SearchView" && mode !== "PendingView") {
                    dropdownContainer.appendChild(newDiv2);
                }
                newSelect.addEventListener("change", function () {
                    inputWrapper.innerHTML = "";

                    if (this.value === "Other") {
                        const otherInput1 = document.createElement("input");
                        const otherInput2 = document.createElement("input");

                        otherInput1.classList.add("form-control", "col-sm-6");
                        otherInput2.classList.add("form-control", "col-sm-6");

                        otherInput1.value = data.input1 || "";
                        otherInput2.value = data.input2 || "";

                        inputWrapper.appendChild(otherInput1);
                        inputWrapper.appendChild(otherInput2);
                    } else {
                        const defaultInput = document.createElement("input");
                        defaultInput.classList.add("form-control");
                        defaultInput.type = "text";
                        defaultInput.placeholder = "Medicines";
                        inputWrapper.appendChild(defaultInput);
                    }
                });
            });
        }
        ExistComorbidity_rect();
    } catch (e) {
        console.error("Error in filling radio buttons:", e);
    }
}
// Lung Cancer
function fillMdForm_lung(mdData) {
    const formElements = [...document.querySelectorAll("input, select, textarea")];
    let mode = localStorage.getItem("mode");
    function splitFigo(ajcc) {
        if (!ajcc) return { ajcc1: "", ajcc2: "" };

        ajcc = ajcc.trim();

        const figoOptionsByStage_lung = {
            I: ["A", "B"],
            II: ["A", "B", "C"],
            III: ["A", "B", "C"],
            IV: [],
        };

        // detect stage (longest first to avoid mismatch)
        const stages = ["III", "II", "IV", "I"];

        for (let stage of stages) {
            if (ajcc.startsWith(stage)) {
                const suffix = ajcc.slice(stage.length);

                // validate suffix
                if (figoOptionsByStage_lung[stage].includes(suffix)) {
                    return {
                        ajcc1: stage,
                        ajcc2: suffix,
                    };
                }
            }
        }

        // fallback (invalid case)
        return { ajcc1: ajcc, ajcc2: "" };
    }
    try {
        if (mdData.fhc) document.querySelector(`input[name="RadioFHabit_lung"][value="${mdData.fhc}"]`).checked = true || "";
        familyHabitToggle_lung();
        document.getElementById("familyRelation_lung").value = mdData.fhcr || "";
        document.getElementById("familyCancerType_lung").value = mdData.fhct || "";

        if (mdData.fh) document.querySelector(`input[name="RadioFdHabit_lung"][value="${mdData.fh}"]`).checked = true || "";
        if (mdData.hac) document.querySelector(`input[name="RadioAlcoholHabit_lung"][value="${mdData.hac}"]`).checked = true || "";
        if (mdData.hs) document.querySelector(`input[name="RadioSmokeHabit_lung"][value="${mdData.hs}"]`).checked = true || "";
        if (mdData.ec) document.querySelector(`input[name="ECH_lung"][value="${mdData.ec}"]`).checked = true || "";

        document.getElementById("ffQcComments_lung").value = mdData.ffqc || "";
        document.getElementById("ffTissueRemarks_lung").value = mdData.ftr || "";
        document.getElementById("tumorSite_lung").value = mdData.tst || "";
        document.getElementById("tumorSubSite_lung").value = mdData.tsub || "";
        if (mdData.tlat) document.querySelector(`input[name="tumorLat_lung"][value="${mdData.tlat}"]`).checked = true || "";

        document.getElementById("tumorPercentage_lung").value = mdData.tp || "";
        document.getElementById("ageAtDiagnosis_lung").value = mdData.ad || "";
        document.getElementById("clinicalStage_lung").value = mdData.cs || "";

        if (mdData.ihcm) document.querySelector(`input[name="IHC_Status_lung"][value="${mdData.ihcm}"]`).checked = true || "";
        IHCMarker_lung();

        document.getElementById("IHC_Description_lung").value = mdData.ihcd || "";
        document.getElementById("pdl1_lung").value = mdData.pdl1 || "";
        // Set MMR IHC radio button
        if (mdData?.mmrihc) {
            $(`input[name="MMRIHC_lung"][value="${mdData.mmrihc}"]`).prop("checked", true);
        }

        // Display/hide MMR IHC Loss container
        ToggleMMRIHC_lung();

        // Set MMR IHC Loss checkboxes
        if (mdData?.mmrihc === "los" && Array.isArray(mdData.mmrihcL)) {
            mdData.mmrihcL.forEach((value) => {
                $(`input[name="MMRIHCL_lung"][value="${value}"]`).prop("checked", true);
            });
        }

        // Set MLH1 PMS2 loss description
        $("#MMRIHCL_op1_desc_lung").val(mdData?.mmrihcLOth || "");

        // Update description field enabled/disabled state
        ToggleMMRIHCL_lung();
        if (mdData.gt) document.querySelector(`input[name="GeneticT_lung"][value="${mdData.gt}"]`).checked = true || "";
        GeneticT_lung();
        document.getElementById("gtr_lung").value = mdData.gtr || "";
        document.getElementById("GT_Description_lung").value = mdData.gtd || "";

        document.getElementById("pType_lung").value = mdData.pt || "";
        document.getElementById("pType_Oth_lung").value = mdData.ptOth || "";

        document.getElementById("pleC_lung").value = mdData.pleC || "";
        document.getElementById("pleC_specify_lung").value = mdData.pleCOth || "";
        document.getElementById("pFAC_lung").value = mdData.pFAC || "";
        document.getElementById("pPMSC_lung").value = mdData.pPMSC || "";
        document.getElementById("pNCCC_lung").value = mdData.pNCCC || "";
        document.getElementById("pNCCC_S_lung").value = mdData.pNCCCS || "";
        document.getElementById("pSC_lung").value = mdData.pSC || "";
        document.getElementById("pSC_S_lung").value = mdData.pSCS || "";
        document.getElementById("pPat_lung").value = mdData.pPat || "";
        document.getElementById("pPat_Oth_lung").value = mdData.pPatOth || "";
        document.getElementById("grade_lung").value = mdData.grade || "";
        document.getElementById("grade_Oth_lung").value = mdData.gradeOth || "";
        document.getElementById("stas_lung").value = mdData.stas || "";
        document.getElementById("foc_lung").value = mdData.foc || "";
        document.getElementById("VPI_lung").value = mdData.vpi || "";
        document.getElementById("VPI_Oth_lung").value = mdData.vpiOth || "";
        document.getElementById("DIOther_lung").value = mdData.di || "";
        document.getElementById("DIOther_Oth_lung").value = mdData.diOth || "";
        document.getElementById("LVI_lung").value = mdData.lvi || "";
        document.getElementById("LVI_Oth_lung").value = mdData.lviOth || "";
        document.getElementById("LVI_P_lung").value = mdData.lviP || "";
        document.getElementById("LVI_P_Oth_lung").value = mdData.lviPOth || "";
        document.getElementById("smsts_lung").value = mdData.smsts || "";
        document.getElementById("smsts_text_lung").value = mdData.smstsOth || "";
        document.getElementById("cmim_lung").value = mdData.cmin || "";
        document.getElementById("dITCM_lung").value = mdData.dITCM || "";
        document.getElementById("mInvT_lung").value = mdData.mInvT || "";
        document.getElementById("smstsN_lung").value = mdData.smstsN || "";
        document.getElementById("smstsN_text_lung").value = mdData.smstsNOth || "";
        if (mdData.mC) document.querySelector(`input[name="mC_lung"][value="${mdData.mC}"]`).checked = true || "";
        document.getElementById("pTNM_lung").value = mdData.pTNM || "";
        if (mdData.as) {
            const { ajcc1, ajcc2 } = splitFigo(mdData.as);
            document.getElementById("FIGO1_lung").value = ajcc1 || "";
            document.getElementById("FIGO1_lung").dispatchEvent(new Event("change"));
            document.getElementById("FIGO2_lung").value = ajcc2 || "";
        }
        document.getElementById("addF_lung").value = mdData.addF || "";
        if (mdData.rlnsts) document.querySelector(`input[name="rlnsts_lung"][value="${mdData.rlnsts}"]`).checked = true || "";
        document.getElementById("rlnsts_oth_lung").value = mdData.rlnstsOth || "";

        document.getElementById("nodesTested_lung").value = mdData.nnt || "";
        document.getElementById("positiveNodes_lung").value = mdData.npn || "";

        document.getElementById("sizeLNMD_lung").value = mdData.sizeLNMD || "";
        if (mdData.ene) document.querySelector(`input[name="ENE_lung"][value="${mdData.ene}"]`).checked = true || "";
        document.getElementById("disM_lung").value = mdData.disM || "";
        document.getElementById("invTS_lung").value = mdData.invTS || "";
        document.getElementById("totalTS_lung").value = mdData.tTS || "";
        document.getElementById("sSC_lung").value = mdData.sSc || "";

        if (mdData.tsz) {
            const [tL, tW, tH] = mdData.tsz.split(/[xX]/);

            document.getElementById("tumorSizeL_lung").value = tL !== undefined ? tL : "";
            document.getElementById("tumorSizeW_lung").value = tW !== undefined ? tW : "";
            document.getElementById("tumorSizeH_lung").value = tH !== undefined ? tH : "";
        }

        document.getElementById("sps_lung").value = mdData?.sps || "";

        if (mdData.act) document.querySelector(`input[name="ACT_lung"][value="${mdData.act}"]`).checked = true || "";
        actYes();
        document.getElementById("actDrugCycles_lung").value = mdData.actdc || "";
        document.getElementById("actDateLastCycle_lung").value = mdData.actdls || "";

        if (mdData.rd) document.querySelector(`input[name="RadioT_lung"][value="${mdData.rd}"]`).checked = true || "";
        RadioTYes();
        document.getElementById("rtDetails1_lung").value = mdData.rdd1 || "";
        document.getElementById("rtDetails2_lung").value = mdData.rdd2 || "";
        document.getElementById("rtDetails3_lung").value = mdData.rdd3 || "";
        document.getElementById("radiotherapyLastCycleDate_lung").value = mdData.rtdls || "";

        if (mdData.hrt) document.querySelector(`input[name="horT_lung"][value="${mdData.hrt}"]`).checked = true || "";
        document.getElementById("hormone_Cycles_lung").value = mdData.hrtD || "";

        if (mdData.trt) document.querySelector(`input[name="tarT_lung"][value="${mdData.trt}"]`).checked = true || "";
        document.getElementById("Tar_Cycles_lung").value = mdData.trtD || "";

        if (mdData.ipba) document.querySelector(`input[name="pbT_lung"][value="${mdData.ipba}"]`).checked = true || "";
        document.getElementById("PBInput_lung").value = mdData.ipbainfo || "";

        document.getElementById("mddataEB_lung").value = mdData.mdu || "";

        if (mdData.cm) {
            let comMed = mdData.cm;
            const dropdownContainer = document.getElementById("cvSym_lung");

            Object.keys(comMed).forEach((info) => {
                const data = comMed[info];

                const newDiv = document.createElement("div");
                const newDiv1 = document.createElement("div");
                const newDiv2 = document.createElement("div");

                newDiv.classList.add("col-sm-3", "mt-2", "cmd_lung");
                newDiv1.classList.add("col-sm-8", "mt-2", "cmd_lung");
                newDiv2.classList.add("col-sm-1", "mt-2", "pr-4", "cmd_lung");
                const newSelect = document.createElement("select");
                const inputWrapper = document.createElement("div"); // This holds one or two inputs
                inputWrapper.classList.add("form-row");

                newSelect.classList.add("form-control");

                const options = [
                    { value: "", text: "" },
                    { value: "Diabetic", text: "Type 2 Diabetic Mellitus" },
                    { value: "Cardiac", text: "Cardiac" },
                    { value: "Hypertension", text: "Hypertension" },
                    { value: "Other", text: "Other" },
                ];

                options.forEach((optionData) => {
                    const option = document.createElement("option");
                    option.value = optionData.value;
                    option.textContent = optionData.text;
                    if (optionData.value === data.selectedOption) {
                        option.selected = true;
                    }
                    newSelect.appendChild(option);
                });
                if (data.selectedOption === "Other") {
                    const otherInput1 = document.createElement("input");
                    const otherInput2 = document.createElement("input");

                    otherInput1.classList.add("form-control", "col-sm-6");
                    otherInput2.classList.add("form-control", "col-sm-6");

                    otherInput1.type = "text";
                    otherInput2.type = "text";

                    otherInput1.placeholder = "Comorbidity";
                    otherInput2.placeholder = "Medicines";

                    otherInput1.value = data.textValue.input1 || "";
                    otherInput2.value = data.textValue.input2 || "";

                    inputWrapper.appendChild(otherInput1);
                    inputWrapper.appendChild(otherInput2);
                } else {
                    const defaultInput = document.createElement("input");
                    defaultInput.classList.add("form-control");
                    defaultInput.type = "text";
                    defaultInput.placeholder = "Medicines";
                    defaultInput.value = data.textValue || "";
                    inputWrapper.appendChild(defaultInput);
                }

                newDiv2.style.display = "flex";
                newDiv2.style.flexDirection = "row-reverse";
                const imgGroup = document.createElement("div");
                imgGroup.classList.add("input-group-append");

                const img1 = document.createElement("img");
                img1.src = "assets/images/delete-2.svg";
                img1.id = "cvSymRemBtn_lung";
                img1.style.height = "36px";
                img1.style.width = "36px";
                img1.style.marginTop = "-2px";
                img1.style.cursor = "pointer";
                img1.addEventListener("click", function () {
                    dropdownContainer.removeChild(newDiv);
                    dropdownContainer.removeChild(newDiv1);
                    dropdownContainer.removeChild(newDiv2);
                });

                imgGroup.appendChild(img1);

                newDiv.appendChild(newSelect);
                newDiv1.appendChild(inputWrapper);
                newDiv2.appendChild(imgGroup);

                dropdownContainer.appendChild(newDiv);
                dropdownContainer.appendChild(newDiv1);

                if (mode === "SearchView" || mode === "PendingView" || mode === "EditFollowUps") {
                    const inputs = dropdownContainer.querySelectorAll("input, select");
                    inputs.forEach((input) => (input.disabled = true));
                }

                if (mode !== "SearchView" && mode !== "PendingView") {
                    dropdownContainer.appendChild(newDiv2);
                }
                newSelect.addEventListener("change", function () {
                    inputWrapper.innerHTML = "";

                    if (this.value === "Other") {
                        const otherInput1 = document.createElement("input");
                        const otherInput2 = document.createElement("input");

                        otherInput1.classList.add("form-control", "col-sm-6");
                        otherInput2.classList.add("form-control", "col-sm-6");

                        otherInput1.value = data.input1 || "";
                        otherInput2.value = data.input2 || "";

                        inputWrapper.appendChild(otherInput1);
                        inputWrapper.appendChild(otherInput2);
                    } else {
                        const defaultInput = document.createElement("input");
                        defaultInput.classList.add("form-control");
                        defaultInput.type = "text";
                        defaultInput.placeholder = "Medicines";
                        inputWrapper.appendChild(defaultInput);
                    }
                });
            });
        }
        ExistComorbidity_lung();
    } catch (e) {
        console.error("Error in filling radio buttons:", e);
    }
}

// Head and Neck Cancer
function fillMdForm_hene(mdData) {
    function isReadOnlyViewMode(mode) {
        return ["SearchView", "PendingView", "pendingView", "EditFollowUps", "ViewFollowUp", "SharedView", "sharedView", "share", "view"].includes(mode);
    }
    try {
        const formElements = [...document.querySelectorAll("input, select, textarea")];
        let mode = localStorage.getItem("mode");

        if (mdData.hpv) document.querySelector(`input[name="HPV_sts_hene"][value="${mdData.hpv}"]`).checked = true || "";

        if (mdData.fhc) document.querySelector(`input[name="RadioFHabit_hene"][value="${mdData.fhc}"]`).checked = true || "";
        familyHabitToggle_hene();
        document.getElementById("familyRelation_hene").value = mdData?.fhcr || "";
        document.getElementById("familyCancerType_hene").value = mdData?.fhct || "";
        if (mdData.fh) document.querySelector(`input[name="RadioFdHabit_hene"][value="${mdData.fh}"]`).checked = true || "";
        if (mdData.hac) document.querySelector(`input[name="RadioAlcoholHabit_hene"][value="${mdData.hac}"]`).checked = true || "";
        if (mdData.hs) document.querySelector(`input[name="RadioSmokeHabit_hene"][value="${mdData.hs}"]`).checked = true || "";
        if (mdData.htc) document.querySelector(`input[name="tobaccoChewing_hene"][value="${mdData.htc}"]`).checked = true || "";

        if (mdData.ec) document.querySelector(`input[name="ECH_hene"][value="${mdData.ec}"]`).checked = true || "";
        document.getElementById("ffQcComments_hene").value = mdData?.ffqc || "";
        document.getElementById("ffTissueRemarks_hene").value = mdData?.ftr || "";

        document.getElementById("tumorType_hene").value = mdData?.ttyp || "";
        document.getElementById("tumorType_hene").dispatchEvent(new Event("change"));
        document.getElementById("tumorSite_hene").value = mdData?.tst || "";
        document.getElementById("tumorSite_hene").dispatchEvent(new Event("change"));
        if (mdData.tsub) {
            if (mdData?.tst === "op30") {
                document.getElementById("tumorSite_minor_hene").value = mdData?.tsub || "";
            } else if (["op17", "op18", "op19", "op27", "op28", "op29"].includes(mdData?.tst)) {
                document.getElementById("tumorType_Oth_hene").value = mdData?.tsub || "";
            } else {
                const data = Array.isArray(mdData.tsub) ? mdData.tsub : [mdData.tsub];

                data.forEach((item) => {
                    const subtypeValue = item?.op;
                    const checkbox = document.querySelector(`input[name="tumorSubType_hene"][value="${subtypeValue}"]`);

                    if (!checkbox) {
                        return;
                    }

                    checkbox.checked = true;

                    if (item?.text) {
                        const otherInput = document.getElementById(`tumorSubType_${subtypeValue}_Oth_hene`);

                        if (otherInput) {
                            otherInput.value = item.text || "";
                            otherInput.disabled = isReadOnlyViewMode(mode);
                        }
                    }
                });
            }
        }

        if (mdData.tlt) document.querySelector(`input[name="tumorLat_hene"][value="${mdData.tlt}"]`).checked = true || "";
        document.getElementById("tumorPercentage_hene").value = mdData?.tp || "";
        document.getElementById("ageAtDiagnosis_hene").value = mdData?.ad || "";
        document.getElementById("clinicalStage_hene").value = mdData?.cs || "";

        if (mdData.ihcm) document.querySelector(`input[name="IHC_Status_hene"][value="${mdData.ihcm}"]`).checked = true || "";
        IHCMarker_hene();
        document.getElementById("IHC_Description_hene").value = mdData?.ihcd || "";

        if (mdData.p16) document.querySelector(`input[name="p16_hene"][value="${mdData.p16}"]`).checked = true || "";
        document.getElementById("pdl1_hene").value = mdData?.pdl1 || "";

        if (mdData.gt) document.querySelector(`input[name="GeneticT_hene"][value="${mdData.gt}"]`).checked = true || "";
        GeneticT_hene();
        document.getElementById("gtr_hene").value = mdData?.gtr || "";
        document.getElementById("GT_Description_hene").value = mdData?.gtd || "";
        if (mdData.mps) document.querySelector(`input[name="mps_hene"][value="${mdData.mps}"]`).checked = true || "";

        document.getElementById("pType_hene").value = mdData?.pt || "";
        document.getElementById("pType_hene").disabled = isReadOnlyViewMode(mode);
        document.getElementById("pType_hene").dispatchEvent(new Event("change"));
        document.getElementById("pType_Oth_hene").value = mdData?.ptOth || "";
        document.getElementById("pType_Oth_hene").disabled = isReadOnlyViewMode(mode);
        if (mdData.pst) {
            const data = Array.isArray(mdData.pst) ? mdData.pst : [mdData.pst];

            data.forEach((item) => {
                const subtypeValue = item?.op;
                const checkbox = document.querySelector(`input[name="pSubType_hene"][value="${subtypeValue}"]`);
                if (!checkbox) {
                    console.warn("Subtype checkbox not found for value:", subtypeValue);
                    return;
                }

                checkbox.checked = true;

                if (item?.text) {
                    const otherInput = document.getElementById(`pSubType_${subtypeValue}_Oth_hene`);
                    if (otherInput) {
                        otherInput.value = item.text || "";
                        otherInput.disabled = isReadOnlyViewMode(mode);
                    }
                }
            });
        }
        if (mdData.atyp) {
            const data = Array.isArray(mdData.atyp) ? mdData.atyp : [mdData.atyp];

            data.forEach((item) => {
                const subtypeValue = item?.op;
                const checkbox = document.querySelector(`input[name="atyp_hene"][value="${subtypeValue}"]`);

                if (!checkbox) {
                    return;
                }

                checkbox.checked = true;
            });
        }
        if (mdData.mcpt1) {
            const data = Array.isArray(mdData.mcpt1) ? mdData.mcpt1 : [mdData.mcpt1];
            data.forEach((item) => {
                const subtypeValue = item?.op;
                const checkbox = document.querySelector(`input[name="mcpt1_hene"][value="${subtypeValue}"]`);
                if (!checkbox) {
                    return;
                }
                checkbox.checked = true;
                if (subtypeValue === "op6") {
                    const otherInput = document.getElementById("mcpt1_op6_Oth_hene");
                    if (otherInput) {
                        otherInput.value = item?.text || "";
                        otherInput.disabled = isReadOnlyViewMode(mode);
                    }
                }
            });
        }

        if (mdData.psc1) {
            document.querySelector(`input[name="psc1_hene"][value="${mdData.psc1}"]`).checked = true || "";
            if (mdData.psc1 === "op1") {
                const otherInput = document.getElementById("psc1_op1_Oth_hene");
                if (otherInput) {
                    otherInput.value = mdData?.psc1Oth || "";
                    otherInput.disabled = isReadOnlyViewMode(mode);
                }
            }
            if (mdData.psc1 === "op2") {
                const otherInput = document.getElementById("psc1_op2_Oth_hene");
                if (otherInput) {
                    otherInput.value = mdData?.psc1Oth || "";
                    otherInput.disabled = isReadOnlyViewMode(mode);
                }
            }
            if (mdData.psc1 === "op3") {
                const otherInput = document.getElementById("psc1_op3_Oth_hene");
                if (otherInput) {
                    otherInput.value = mdData?.psc1Oth || "";
                    otherInput.disabled = isReadOnlyViewMode(mode);
                }
            }
        }
        if (mdData.psc2) {
            document.querySelector(`input[name="psc2_hene"][value="${mdData.psc2}"]`).checked = true || "";
            if (mdData.psc2 === "op1") {
                const otherInput = document.getElementById("psc2_op1_Oth_hene");
                if (otherInput) {
                    otherInput.value = mdData?.psc2Oth || "";
                    otherInput.disabled = isReadOnlyViewMode(mode);
                }
            }
            if (mdData.psc2 === "op2") {
                const otherInput = document.getElementById("psc2_op2_Oth_hene");
                if (otherInput) {
                    otherInput.value = mdData?.psc2Oth || "";
                    otherInput.disabled = isReadOnlyViewMode(mode);
                }
            }
            if (mdData.psc2 === "op3") {
                const otherInput = document.getElementById("psc2_op3_Oth_hene");
                if (otherInput) {
                    otherInput.value = mdData?.psc2Oth || "";
                    otherInput.disabled = isReadOnlyViewMode(mode);
                }
            }
        }

        if (mdData.ppc) {
            document.querySelector(`input[name="ppc_hene"][value="${mdData.ppc}"]`).checked = true || "";
            if (mdData.ppc === "op1") {
                const otherInput = document.getElementById("ppc_op1_Oth_hene");
                if (otherInput) {
                    otherInput.value = mdData?.ppcOth || "";
                    otherInput.disabled = isReadOnlyViewMode(mode);
                }
            }
            if (mdData.ppc === "op2") {
                const otherInput = document.getElementById("ppc_op2_Oth_hene");
                if (otherInput) {
                    otherInput.value = mdData?.ppcOth || "";
                    otherInput.disabled = isReadOnlyViewMode(mode);
                }
            }
            if (mdData.ppc === "op3") {
                const otherInput = document.getElementById("ppc_op3_Oth_hene");
                if (otherInput) {
                    otherInput.value = mdData?.ppcOth || "";
                    otherInput.disabled = isReadOnlyViewMode(mode);
                }
            }
        }
        if (mdData.pcc) {
            document.querySelector(`input[name="pcc_hene"][value="${mdData.pcc}"]`).checked = true || "";
            if (mdData.pcc === "op1") {
                const otherInput = document.getElementById("pcc_op1_Oth_hene");
                if (otherInput) {
                    otherInput.value = mdData?.pccOth || "";
                    otherInput.disabled = isReadOnlyViewMode(mode);
                }
            }
            if (mdData.pcc === "op2") {
                const otherInput = document.getElementById("pcc_op2_Oth_hene");
                if (otherInput) {
                    otherInput.value = mdData?.pccOth || "";
                    otherInput.disabled = isReadOnlyViewMode(mode);
                }
            }
            if (mdData.pcc === "op3") {
                const otherInput = document.getElementById("pcc_op3_Oth_hene");
                if (otherInput) {
                    otherInput.value = mdData?.pccOth || "";
                    otherInput.disabled = isReadOnlyViewMode(mode);
                }
            }
        }

        document.getElementById("histGrade_hene").value = mdData?.pgd || "";
        document.getElementById("histGrade_specify_hene").value = mdData?.pgdOth || "";
        document.getElementById("gradeIBP_hene").value = mdData?.gibp || "";

        if (mdData.fc) document.querySelector(`input[name="focal_hene"][value="${mdData.fc}"]`).checked = true || "";
        if (mdData.tdoi) document.querySelector(`input[name="tdoi_hene"][value="${mdData.tdoi}"]`).checked = true || "";
        if (mdData.tdoi) {
            if (mdData.tdoi === "app") document.getElementById("tdoi_value_hene").value = mdData?.tdoiOth || "";
            if (mdData.tdoi === "cbd") document.getElementById("tdoi_cbd_text_hene").value = mdData?.tdoiOth || "";
        }
        document.getElementById("tE_hene").value = mdData?.te || "";
        document.getElementById("pTNM_hene").value = mdData?.pTNM || "";
        document.getElementById("mte1_hene").value = mdData?.mte1 || "";
        document.getElementById("mte1_hene").dispatchEvent(new Event("change"));
        document.getElementById("mte2_hene").value = mdData?.mte2 || "";
        document.getElementById("mte2_hene").dispatchEvent(new Event("change"));
        document.getElementById("mte_hene_other").value = mdData?.mteOth || "";

        if (mdData?.lvi) document.querySelector(`input[name="LVI_hene"][value="${mdData.lvi}"]`).checked = true || "";
        document.getElementById("lvicd_cbd_hene").value = mdData?.lviOth || "";

        if (mdData?.pni) document.querySelector(`input[name="PNI_hene"][value="${mdData.pni}"]`).checked = true || "";
        document.getElementById("PNIcd_cbd_hene").value = mdData?.pniOth || "";

        if (mdData?.etpi) document.querySelector(`input[name="extentTypePNI_hene"][value="${mdData.etpi}"]`).checked = true || "";
        if (mdData?.trE) document.querySelector(`input[name="tExt_hene"][value="${mdData.trE}"]`).checked = true || "";
        document.getElementById("tExt_cbd_text_hene").value = mdData?.trEOth || "";
        if (mdData?.suB) document.querySelector(`input[name="subExt_hene"][value="${mdData.suB}"]`).checked = true || "";
        document.getElementById("subExt_cbd_text_hene").value = mdData?.suBOth || "";

        if (mdData?.wpoi) document.querySelector(`input[name="WPOI_hene"][value="${mdData.wpoi}"]`).checked = true || "";
        document.getElementById("smsts_hene").value = mdData?.smsts || "";
        document.getElementById("smsts_text_hene").value = mdData?.smstsOth || "";

        if (mdData?.smsts1) document.querySelector(`input[name="smsts_op1_hene"][value="${mdData.smsts1}"]`).checked = true || "";
        if (mdData?.smsts1) {
            if (mdData.smsts1 === "op1") document.getElementById("smsts_op1_op1_text_hene").value = mdData?.smsts1Oth || "";
            if (mdData.smsts1 === "op2") document.getElementById("smsts_op1_op2_text_hene").value = mdData?.smsts1Oth || "";
            if (mdData.smsts1 === "op4") document.getElementById("smsts_op1_op4_text_hene").value = mdData?.smsts1Oth || "";
            if (mdData.smsts1 === "op5") document.getElementById("smsts_op1_op5_text_hene").value = mdData?.smsts1Oth || "";
        }

        if (mdData?.smsts2) document.querySelector(`input[name="smsts_op1_2_hene"][value="${mdData.smsts2}"]`).checked = true || "";
        if (mdData?.smsts2) {
            if (mdData.smsts2 === "op1") document.getElementById("smsts_op1_2_op1_text_hene").value = mdData?.smsts2Oth || "";
            if (mdData.smsts2 === "op2") document.getElementById("smsts_op1_2_op2_text_hene").value = mdData?.smsts2Oth || "";
        }
        if (mdData?.smsts3) document.querySelector(`input[name="smsts_op2_1_hene"][value="${mdData.smsts3}"]`).checked = true || "";
        if (mdData?.smsts3) {
            if (mdData.smsts3 === "op1") document.getElementById("smsts_op2_1_op1_text_hene").value = mdData?.smsts3Oth || "";
            if (mdData.smsts3 === "op2") document.getElementById("smsts_op2_1_op2_text_hene").value = mdData?.smsts3Oth || "";
        }

        document.getElementById("msts_hene").value = mdData?.msts || "";
        document.getElementById("msts_text_hene").value = mdData?.mstsOth || "";

        if (mdData?.msts1) document.querySelector(`input[name="msts_op2_hene"][value="${mdData.msts1}"]`).checked = true || "";
        if (mdData?.msts1) {
            if (mdData.msts1 === "op1") document.getElementById("msts_op2_op1_text_hene").value = mdData?.msts1Oth || "";
            if (mdData.msts1 === "op2") document.getElementById("msts_op2_op2_text_hene").value = mdData?.msts1Oth || "";
            if (mdData.msts1 === "op4") document.getElementById("msts_op2_op4_text_hene").value = mdData?.msts1Oth || "";
            if (mdData.msts1 === "op5") document.getElementById("msts_op2_op5_text_hene").value = mdData?.msts1Oth || "";
        }
        if (mdData?.msts2) document.querySelector(`input[name="msts_op3_hene"][value="${mdData.msts2}"]`).checked = true || "";
        if (mdData?.msts2) {
            if (mdData.msts2 === "op1") document.getElementById("msts_op3_1_op1_text_hene").value = mdData?.msts2Oth || "";
            if (mdData.msts2 === "op2") document.getElementById("msts_op3_1_op2_text_hene").value = mdData?.msts2Oth || "";
        }
        document.getElementById("tbmsts_hene").value = mdData?.tbsts || "";
        document.getElementById("tbmsts_text_hene").value = mdData?.tbstsOth || "";
        if (mdData?.tbsts1) document.querySelector(`input[name="tbmsts_op1_hene"][value="${mdData.tbsts1}"]`).checked = true || "";
        if (mdData?.tbsts1) {
            if (mdData.tbsts1 === "op1") document.getElementById("tbmsts_op1_op1_text_hene").value = mdData?.tbsts1Oth || "";
            if (mdData.tbsts1 === "op2") document.getElementById("tbmsts_op1_op2_text_hene").value = mdData?.tbsts1Oth || "";
            if (mdData.tbsts1 === "op4") document.getElementById("tbmsts_op1_op3_text_hene").value = mdData?.tbsts1Oth || "";
            if (mdData.tbsts1 === "op5") document.getElementById("tbmsts_op1_op5_text_hene").value = mdData?.tbsts1Oth || "";
            if (mdData.tbsts1 === "op6") document.getElementById("tbmsts_op1_op6_text_hene").value = mdData?.tbsts1Oth || "";
        }
        if (mdData?.tbsts2) document.querySelector(`input[name="tbmsts_op2_1_hene"][value="${mdData.tbsts2}"]`).checked = true || "";
        if (mdData?.tbsts2) {
            if (mdData.tbsts2 === "op1") document.getElementById("tbmsts_op2_1_op1_text_hene").value = mdData?.tbsts2Oth || "";
            if (mdData.tbsts2 === "op2") document.getElementById("tbmsts_op2_1_op2_text_hene").value = mdData?.tbsts2Oth || "";
        }

        document.getElementById("tbmstsN_hene").value = mdData?.tbstsN || "";
        document.getElementById("tbmstsN_text_hene").value = mdData?.tbstsNOth || "";
        if (mdData?.tbstsN1) document.querySelector(`input[name="tbmstsN_op2_hene"][value="${mdData.tbstsN1}"]`).checked = true || "";
        if (mdData?.tbstsN1) {
            if (mdData.tbstsN1 === "op1") document.getElementById("tbmstsN_op2_op1_text_hene").value = mdData?.tbstsN1Oth || "";
            if (mdData.tbstsN1 === "op2") document.getElementById("tbmstsN_op2_op2_text_hene").value = mdData?.tbstsN1Oth || "";
            if (mdData.tbstsN1 === "op3") document.getElementById("tbmstsN_op2_op3_text_hene").value = mdData?.tbstsN1Oth || "";
            if (mdData.tbstsN1 === "op5") document.getElementById("tbmstsN_op2_op5_text_hene").value = mdData?.tbstsN1Oth || "";
            if (mdData.tbstsN1 === "op6") document.getElementById("tbmstsN_op2_op6_text_hene").value = mdData?.tbstsN1Oth || "";
        }
        if (mdData?.tbstsN2) document.querySelector(`input[name="tbmstsN_op3_1_hene"][value="${mdData.tbstsN2}"]`).checked = true || "";
        if (mdData?.tbstsN2) {
            if (mdData.tbstsN2 === "op1") document.getElementById("tbmstsN_op3_1_op1_text_hene").value = mdData?.tbstsN2Oth || "";
            if (mdData.tbstsN2 === "op2") document.getElementById("tbmstsN_op3_1_op2_text_hene").value = mdData?.tbstsN2Oth || "";
        }

        document.getElementById("bm_hene").value = mdData?.bm || "";
        document.getElementById("af_hene").value = mdData?.addF || "";
        if (mdData?.mC) document.querySelector(`input[name="mC_hene"][value="${mdData.mC}"]`).checked = true || "";
        if (mdData?.rlnS) {
            const rlnsts = document.querySelector(`input[name="rlnsts_hene"][value="${mdData.rlnS}"]`);

            if (rlnsts) {
                rlnsts.checked = true;
                rlnsts.dispatchEvent(new Event("change"));
            }
        }

        document.getElementById("nodesTested_hene").value = mdData?.nnt || "";
        document.getElementById("positiveNodes_hene").value = mdData?.npn || "";
        document.getElementById("nodalSite_hene").value = mdData?.nsT || "";
        if (mdData?.llnT) document.querySelector(`input[name="llnT_hene"][value="${mdData.llnT}"]`).checked = true || "";
        document.getElementById("nodeSize_hene").value = mdData?.slnT || "";
        if (mdData?.ene) document.querySelector(`input[name="ENE_hene"][value="${mdData.ene}"]`).checked = true || "";
        document.getElementById("disM_hene").value = mdData?.disM || "";

        if (mdData?.tsz) {
            const [tL, tW, tH] = mdData.tsz.split(/[xX]/);

            document.getElementById("tumorSizeL_hene").value = tL !== undefined ? tL : "";
            document.getElementById("tumorSizeW_hene").value = tW !== undefined ? tW : "";
            document.getElementById("tumorSizeH_hene").value = tH !== undefined ? tH : "";
        }
        document.getElementById("sps_hene").value = mdData?.sps || "";

        if (mdData?.act) document.querySelector(`input[name="ACT_hene"][value="${mdData.act}"]`).checked = true || "";
        actYes_hene();
        document.getElementById("actDrugCycles_hene").value = mdData?.actdc || "";
        document.getElementById("actDateLastCycle_hene").value = mdData?.actdls || "";
        if (mdData?.rd) document.querySelector(`input[name="RadioT_hene"][value="${mdData.rd}"]`).checked = true || "";
        RadioTYes_hene();
        document.getElementById("rtDetails1_hene").value = mdData?.rdd1 || "";
        document.getElementById("rtDetails2_hene").value = mdData?.rdd2 || "";
        document.getElementById("rtDetails3_hene").value = mdData?.rdd3 || "";
        document.getElementById("radiotherapyLastCycleDate_hene").value = mdData?.rtdls || "";
        if (mdData?.trt) document.querySelector(`input[name="tarT_hene"][value="${mdData.trt}"]`).checked = true || "";
        tarTYes_hene();
        document.getElementById("Tar_Cycles_hene").value = mdData?.trtD || "";
        if (mdData?.ipba) document.querySelector(`input[name="pbT_hene"][value="${mdData.ipba}"]`).checked = true || "";
        pbYes_hene();
        document.getElementById("PBInput_hene").value = mdData?.ipbainfo || "";
        document.getElementById("mddataEB_hene").value = mdData?.mdu || "";

        if (mdData.cm) {
            let comMed = mdData.cm;
            const dropdownContainer = document.getElementById("cvSym_hene");

            Object.keys(comMed).forEach((info) => {
                const data = comMed[info];

                const newDiv = document.createElement("div");
                const newDiv1 = document.createElement("div");
                const newDiv2 = document.createElement("div");

                newDiv.classList.add("col-sm-3", "mt-2", "cmd_hene");
                newDiv1.classList.add("col-sm-8", "mt-2", "cmd_hene");
                newDiv2.classList.add("col-sm-1", "mt-2", "pr-4", "cmd_hene");
                const newSelect = document.createElement("select");
                const inputWrapper = document.createElement("div"); // This holds one or two inputs
                inputWrapper.classList.add("form-row");

                newSelect.classList.add("form-control");

                const options = [
                    { value: "", text: "" },
                    { value: "Diabetic", text: "Type 2 Diabetic Mellitus" },
                    { value: "Cardiac", text: "Cardiac" },
                    { value: "Hypertension", text: "Hypertension" },
                    { value: "Other", text: "Other" },
                ];

                options.forEach((optionData) => {
                    const option = document.createElement("option");
                    option.value = optionData.value;
                    option.textContent = optionData.text;
                    if (optionData.value === data.selectedOption) {
                        option.selected = true;
                    }
                    newSelect.appendChild(option);
                });
                if (data.selectedOption === "Other") {
                    const otherInput1 = document.createElement("input");
                    const otherInput2 = document.createElement("input");

                    otherInput1.classList.add("form-control", "col-sm-6");
                    otherInput2.classList.add("form-control", "col-sm-6");

                    otherInput1.type = "text";
                    otherInput2.type = "text";

                    otherInput1.placeholder = "Comorbidity";
                    otherInput2.placeholder = "Medicines";

                    otherInput1.value = data.textValue.input1 || "";
                    otherInput2.value = data.textValue.input2 || "";

                    inputWrapper.appendChild(otherInput1);
                    inputWrapper.appendChild(otherInput2);
                } else {
                    const defaultInput = document.createElement("input");
                    defaultInput.classList.add("form-control");
                    defaultInput.type = "text";
                    defaultInput.placeholder = "Medicines";
                    defaultInput.value = data.textValue || "";
                    inputWrapper.appendChild(defaultInput);
                }

                newDiv2.style.display = "flex";
                newDiv2.style.flexDirection = "row-reverse";
                const imgGroup = document.createElement("div");
                imgGroup.classList.add("input-group-append");

                const img1 = document.createElement("img");
                img1.src = "assets/images/delete-2.svg";
                img1.id = "cvSymRemBtn";
                img1.style.height = "36px";
                img1.style.width = "36px";
                img1.style.marginTop = "-2px";
                img1.style.cursor = "pointer";
                img1.addEventListener("click", function () {
                    dropdownContainer.removeChild(newDiv);
                    dropdownContainer.removeChild(newDiv1);
                    dropdownContainer.removeChild(newDiv2);
                });

                imgGroup.appendChild(img1);

                newDiv.appendChild(newSelect);
                newDiv1.appendChild(inputWrapper);
                newDiv2.appendChild(imgGroup);

                dropdownContainer.appendChild(newDiv);
                dropdownContainer.appendChild(newDiv1);

                if (mode === "SearchView" || mode === "PendingView" || mode === "EditFollowUps") {
                    const inputs = dropdownContainer.querySelectorAll("input, select");
                    inputs.forEach((input) => (input.disabled = true));
                }

                if (mode !== "SearchView" && mode !== "PendingView") {
                    dropdownContainer.appendChild(newDiv2);
                }
                newSelect.addEventListener("change", function () {
                    inputWrapper.innerHTML = "";

                    if (this.value === "Other") {
                        const otherInput1 = document.createElement("input");
                        const otherInput2 = document.createElement("input");

                        otherInput1.classList.add("form-control", "col-sm-6");
                        otherInput2.classList.add("form-control", "col-sm-6");

                        otherInput1.value = data.input1 || "";
                        otherInput2.value = data.input2 || "";

                        inputWrapper.appendChild(otherInput1);
                        inputWrapper.appendChild(otherInput2);
                    } else {
                        const defaultInput = document.createElement("input");
                        defaultInput.classList.add("form-control");
                        defaultInput.type = "text";
                        defaultInput.placeholder = "Medicines";
                        inputWrapper.appendChild(defaultInput);
                    }
                });
            });
        }
        ExistComorbidity_hene();
    } catch (e) {
        console.error("Error in filling radio buttons:", e);
    }
}

function isReadOnlyViewMode(mode) {
    return ["SearchView", "PendingView", "pendingView", "EditFollowUps", "ViewFollowUp", "SharedView", "sharedView", "share", "view"].includes(mode);
}
// Endometrium Cancer
function fillMdForm_endm(mdData) {
    function isReadOnlyViewMode(mode) {
        return ["SearchView", "PendingView", "pendingView", "EditFollowUps", "ViewFollowUp", "SharedView", "sharedView", "share", "view"].includes(mode);
    }

    function splitFigo(ajcc) {
        if (!ajcc) return { ajcc1: "", ajcc2: "" };

        ajcc = ajcc.trim();

        const figoOptionsByStage_endm = {
            I: ["", "A", "A1", "A2", "A3", "B", "C"],
            II: ["", "A", "B", "C"],
            III: ["", "A", "A1", "A2", "B", "B1", "B2", "C", "C1", "C1i", "C1ii", "C2", "C2i", "C2ii"],
            IV: ["", "A", "B", "C"],
        };

        // detect stage (longest first to avoid mismatch)
        const stages = ["III", "II", "IV", "I"];

        for (let stage of stages) {
            if (ajcc.startsWith(stage)) {
                const suffix = ajcc.slice(stage.length);

                // validate suffix
                if (figoOptionsByStage_endm[stage].includes(suffix)) {
                    return {
                        ajcc1: stage,
                        ajcc2: suffix,
                    };
                }
            }
        }

        // fallback (invalid case)
        return { ajcc1: ajcc, ajcc2: "" };
    }
    try {
        const formElements = [...document.querySelectorAll("input, select, textarea")];
        let mode = localStorage.getItem("mode");

        if (mdData.fhc) document.querySelector(`input[name="RadioFHabit_endm"][value="${mdData.fhc}"]`).checked = true || "";
        familyHabitToggle_endm();
        document.getElementById("familyRelation_endm").value = mdData.fhcr || "";
        document.getElementById("familyCancerType_endm").value = mdData.fhct || "";

        if (mdData.hoc) document.querySelector(`input[name="RadioHisOfC_endm"][value="${mdData.hoc}"]`).checked = true || "";
        RadioHisOfCToggle_endm();
        document.getElementById("typ_endm").value = mdData.typ || "";
        document.getElementById("treatment_endm").value = mdData.treat || "";

        if (mdData.fh) document.querySelector(`input[name="RadioFdHabit_endm"][value="${mdData.fh}"]`).checked = true || "";
        if (mdData.hac) document.querySelector(`input[name="RadioAlcoholHabit_endm"][value="${mdData.hac}"]`).checked = true || "";
        if (mdData.hs) document.querySelector(`input[name="RadioSmokeHabit_endm"][value="${mdData.hs}"]`).checked = true || "";
        if (mdData.ec) document.querySelector(`input[name="ECH_endm"][value="${mdData.ec}"]`).checked = true || "";

        document.getElementById("ffQcComments_endm").value = mdData.ffqc || "";
        document.getElementById("ffTissueRemarks_endm").value = mdData.ftr || "";
        document.getElementById("ageAtDiagnosis_endm").value = mdData.ad || "";
        document.getElementById("clinicalStage_endm").value = mdData.cs || "";

        if (mdData.ihcm) document.querySelector(`input[name="IHC_endm"][value="${mdData.ihcm}"]`).checked = true || "";
        IHCMarker_endm();
        document.getElementById("IHC_Description_endm").value = mdData.ihcd || "";

        if (mdData.gt) document.querySelector(`input[name="GeneticT_endm"][value="${mdData.gt}"]`).checked = true || "";
        GeneticT_endm();
        document.getElementById("gtr_endm").value = mdData.gtr || "";
        document.getElementById("GT_Description_endm").value = mdData.gtd || "";

        if (mdData.sint) {
            const selectedSint = document.querySelector(`input[name="sint_endm"][value="${mdData.sint}"]`);
            if (selectedSint) {
                selectedSint.checked = true;
                selectedSint.dispatchEvent(new Event("change"));
            }
        }
        if (mdData.sint === "other") {
            const container1 = document.getElementById("sint_other_specify_endm");
            if (container1) {
                container1.style.display = "block";
                container1.disabled = isReadOnlyViewMode(mode);
                container1.value = mdData.sintOther || "";
            }
        }

        document.getElementById("subtype_endm").value = mdData.pst || "";
        document.getElementById("pstOt_endm").value = mdData.pstOt || "";
        document.getElementById("sampleGrade_endm").value = mdData.gd || "";
        document.getElementById("sampleGradeDetails_endm").value = mdData.gdOther || "";
        if (mdData.mInv) document.querySelector(`input[name="mInv_endm"][value="${mdData.mInv}"]`).checked = true || "";
        mInv_endm();
        document.getElementById("depthMyometrialInvasion_endm").value = mdData.dmInv || "";
        document.getElementById("percentageMyometrialInvasion_endm").value = mdData.pmInv || "";
        if (mdData.usi) document.querySelector(`input[name="uterineSerosalInvolvement_endm"][value="${mdData.usi}"]`).checked = true || "";
        document.getElementById("uterineSerosalInvolvement_explain_endm").value = mdData.usiEx || "";
        if (mdData.lusi) document.querySelector(`input[name="lowerUterineSegmentInvolvement_endm"][value="${mdData.lusi}"]`).checked = true || "";
        if (mdData.melf) document.querySelector(`input[name="melf_pattern_of_invasion_endm"][value="${mdData.melf}"]`).checked = true || "";

        document.getElementById("back_endm").value = mdData.bcg || "";
        document.getElementById("sub_inv_endm").value = mdData.subInv || "";

        document.getElementById("cer_endm").value = mdData.cer || "";
        document.getElementById("cerDetails_endm").value = mdData.cerDetail || "";

        if (mdData.pcwi) document.querySelector(`input[name="percentage_endm"][value="${mdData.pcwi}"]`).checked = true || "";
        if (mdData.pcwi === "explain") {
            document.getElementById("percentageExplainDetails_endm").value = mdData.pcwiOther || "";
        } else if (mdData.pcwi === "percentage") {
            document.getElementById("percentageDetails_endm").value = mdData.pcwiOther || "";
        }

        document.getElementById("ot_endm").value = mdData?.ot || "";
        document.getElementById("pafi_endm").value = mdData?.pafi || "";
        document.getElementById("pafiDetails_endm").value = mdData?.pafiD || "";

        if (mdData.lvi) document.querySelector(`input[name="LVI_endm"][value="${mdData.lvi}"]`).checked = true || "";
        if (mdData.lvi === "op3" || mdData.lvi === "op2") document.getElementById("numF_endm").value = mdData.numF || "";
        if (mdData.lvi === "op4") document.getElementById("lviOther_endm").value = mdData.lviOther || "";

        if (mdData.msic) document.querySelector(`input[name="msic_endm"][value="${mdData.msic}"]`).checked = true || "";
        msicYes_endm();
        document.getElementById("msic_loc_endm").value = mdData?.msicL || "";
        document.getElementById("msic_dlc_endm").value = mdData?.msicD || "";
        document.getElementById("msic_involved_endm").value = mdData?.msicI || "";

        document.getElementById("pTNM_endm").value = mdData.ptnm || "";
        if (mdData.as) {
            const { ajcc1, ajcc2 } = splitFigo(mdData.as);
            const figoStageEndm = document.getElementById("FIGO1_endm");
            const figoSubStageEndm = document.getElementById("FIGO2_endm");

            if (figoStageEndm && figoSubStageEndm) {
                figoStageEndm.value = ajcc1 || "";
                figoStageEndm.dispatchEvent(new Event("change"));
                figoSubStageEndm.value = ajcc2 || "";
            }
        }
        document.getElementById("typND_endm").value = mdData.typND || "";

        document.getElementById("nodesTested_endm").value = mdData.nnt || "";
        document.getElementById("positivePelvicNodes_endm").value = mdData.npn || "";
        document.getElementById("paraAorticNodesTested_endm").value = mdData.pant || "";
        document.getElementById("positiveParaAorticNodes_endm").value = mdData.ppan || "";

        if (mdData.tsz) {
            const [tL, tW, tH] = mdData.tsz.split(/[xX]/);

            document.getElementById("tumorSizeL_endm").value = tL !== undefined ? tL : "";
            document.getElementById("tumorSizeW_endm").value = tW !== undefined ? tW : "";
            document.getElementById("tumorSizeH_endm").value = tH !== undefined ? tH : "";
        }
        document.getElementById("sps_endm").value = mdData?.sps || "";

        if (mdData.act) document.querySelector(`input[name="ACT_endm"][value="${mdData.act}"]`).checked = true || "";
        actYes_endm();
        document.getElementById("actDrugCycles_endm").value = mdData.actdc || "";
        document.getElementById("actDateLastCycle_endm").value = mdData.actdls || "";

        if (mdData.rd) document.querySelector(`input[name="RadioT_endm"][value="${mdData.rd}"]`).checked = true || "";
        RadioTYes_endm();
        document.getElementById("rtDetails1_endm").value = mdData.rdd1 || "";
        document.getElementById("rtDetails2_endm").value = mdData.rdd2 || "";
        document.getElementById("rtDetails3_endm").value = mdData.rdd3 || "";
        document.getElementById("radiotherapyLastCycleDate_endm").value = mdData.rtdls || "";

        if (mdData.bd) document.querySelector(`input[name="brachyT_endm"][value="${mdData.bd}"]`).checked = true || "";
        BrachyTYes_endm();
        document.getElementById("btDetails1_endm").value = mdData.bdd1 || "";
        document.getElementById("brachytherapyLastCycleDate_endm").value = mdData.btdls || "";

        if (mdData.hrt) document.querySelector(`input[name="horT_endm"][value="${mdData.hrt}"]`).checked = true || "";
        document.getElementById("hormone_Cycles_endm").value = mdData.hrtD || "";

        if (mdData.trt) document.querySelector(`input[name="tarT_endm"][value="${mdData.trt}"]`).checked = true || "";
        document.getElementById("Tar_Cycles_endm").value = mdData.trtD || "";

        if (mdData.ipba) document.querySelector(`input[name="pbT_endm"][value="${mdData.ipba}"]`).checked = true || "";
        document.getElementById("PBInput_endm").value = mdData.ipbainfo || "";

        document.getElementById("mddataEB_endm").value = mdData.mdu || "";
        const comorbidityEntries = mdData.cm && typeof mdData.cm === "object" ? Object.values(mdData.cm).filter(Boolean) : [];
        if (comorbidityEntries.length > 0) {
            let comMed = mdData.cm;
            const dropdownContainer = document.getElementById("cvSym_endm");

            if (dropdownContainer) {
                dropdownContainer.style.display = "";
            }

            const commandClass = "cmd_endm";

            Object.keys(comMed).forEach((info) => {
                const data = comMed[info];

                const newDiv = document.createElement("div");
                const newDiv1 = document.createElement("div");
                const newDiv2 = document.createElement("div");

                newDiv.classList.add("col-sm-3", "mt-2", commandClass);
                newDiv1.classList.add("col-sm-8", "mt-2", commandClass);
                newDiv2.classList.add("col-sm-1", "mt-2", "pr-4", commandClass);
                const newSelect = document.createElement("select");
                const inputWrapper = document.createElement("div"); // This holds one or two inputs
                inputWrapper.classList.add("form-row");

                newSelect.classList.add("form-control");

                const options = [
                    { value: "", text: "Select" },
                    { value: "Diabetic", text: "Type 2 Diabetic Mellitus" },
                    { value: "Cardiac", text: "Cardiac History" },
                    { value: "Hypertension", text: "Hypertension" },
                    { value: "endm", text: "Endometriosis" },
                    { value: "Other", text: "Other" },
                ];

                options.forEach((optionData) => {
                    const option = document.createElement("option");
                    option.value = optionData.value;
                    option.textContent = optionData.text;
                    if (optionData.value === data.selectedOption) {
                        option.selected = true;
                    }
                    newSelect.appendChild(option);
                });
                if (data.selectedOption === "Other") {
                    const otherInput1 = document.createElement("input");
                    const otherInput2 = document.createElement("input");

                    otherInput1.classList.add("form-control", "col-sm-6", "OtherInput1");
                    otherInput2.classList.add("form-control", "col-sm-6", "OtherInput2");

                    otherInput1.type = "text";
                    otherInput2.type = "text";

                    otherInput1.placeholder = "Comorbidity";
                    otherInput2.placeholder = "Medicines";

                    otherInput1.value = data.textValue.input1 || "";
                    otherInput2.value = data.textValue.input2 || "";

                    inputWrapper.appendChild(otherInput1);
                    inputWrapper.appendChild(otherInput2);
                } else {
                    const defaultInput = document.createElement("input");
                    defaultInput.classList.add("form-control");
                    defaultInput.type = "text";
                    defaultInput.placeholder = "Medicines";
                    defaultInput.value = data.textValue || "";
                    inputWrapper.appendChild(defaultInput);
                }

                newDiv2.style.display = "flex";
                newDiv2.style.flexDirection = "row-reverse";
                const imgGroup = document.createElement("div");
                imgGroup.classList.add("input-group-append");

                const img1 = document.createElement("img");
                img1.src = "assets/images/delete-2.svg";
                img1.id = "cvSymRemBtn";
                img1.style.height = "36px";
                img1.style.width = "36px";
                img1.style.marginTop = "-2px";
                img1.style.cursor = "pointer";
                img1.addEventListener("click", function () {
                    dropdownContainer.removeChild(newDiv);
                    dropdownContainer.removeChild(newDiv1);
                    dropdownContainer.removeChild(newDiv2);
                });

                imgGroup.appendChild(img1);

                newDiv.appendChild(newSelect);
                newDiv1.appendChild(inputWrapper);
                newDiv2.appendChild(imgGroup);

                dropdownContainer.appendChild(newDiv);
                dropdownContainer.appendChild(newDiv1);

                if (mode === "SearchView" || mode === "PendingView" || mode === "EditFollowUps") {
                    const inputs = dropdownContainer.querySelectorAll("input, select");
                    inputs.forEach((input) => (input.disabled = true));
                }

                if (mode !== "SearchView" && mode !== "PendingView") {
                    dropdownContainer.appendChild(newDiv2);
                }
                newSelect.addEventListener("change", function () {
                    inputWrapper.innerHTML = "";

                    if (this.value === "Other") {
                        const otherInput1 = document.createElement("input");
                        const otherInput2 = document.createElement("input");

                        otherInput1.classList.add("form-control", "col-sm-6", "OtherInput1");
                        otherInput2.classList.add("form-control", "col-sm-6", "OtherInput2");

                        otherInput1.value = data.input1 || "";
                        otherInput2.value = data.input2 || "";

                        inputWrapper.appendChild(otherInput1);
                        inputWrapper.appendChild(otherInput2);
                    } else {
                        const defaultInput = document.createElement("input");
                        defaultInput.classList.add("form-control");
                        defaultInput.type = "text";
                        defaultInput.placeholder = "Medicines";
                        inputWrapper.appendChild(defaultInput);
                    }
                });
            });
        }
        ExistComorbidity_endm();
    } catch (e) {
        console.error("Error in filling radio buttons:", e);
    }
}

// Ovry Cancer
function fillMdForm_ovry(mdData) {
    function splitFigo(ajcc, year) {
        if (!ajcc) return { ajcc1: "", ajcc2: "" };

        ajcc = ajcc.trim();

        const figoOptionsByStage2021 = {
            I: ["", "A", "B", "C", "C1", "C2", "C3"],
            II: ["", "A", "B"],
            III: ["", "A1(i)", "A1(ii)", "A2", "B", "C"],
            IV: ["", "A", "B"],
        };
        const figoOptionsByStage2014 = {
            I: ["", "A", "B", "C", "C1", "C2", "C3"],
            II: ["", "A", "B"],
            III: ["", "A1(i)", "A1(ii)", "A2"],
            IV: ["", "A", "B"],
        };

        // detect stage (longest first to avoid mismatch)
        const stages = ["III", "II", "IV", "I"];

        for (let stage of stages) {
            if (ajcc.startsWith(stage)) {
                const suffix = ajcc.slice(stage.length);

                // validate suffix
                const figoOptionsByStage = year === "FIGO1_ovry_2021" ? figoOptionsByStage2021 : figoOptionsByStage2014;
                if (figoOptionsByStage[stage].includes(suffix)) {
                    return {
                        ajcc1: stage,
                        ajcc2: suffix,
                    };
                }
            }
        }

        // fallback (invalid case)
        return { ajcc1: ajcc, ajcc2: "" };
    }
    try {
        const formElements = [...document.querySelectorAll("input, select, textarea")];
        let mode = localStorage.getItem("mode");

        document.getElementById("bmi_ovry").value = mdData.bmi || "";
        document.getElementById("weightAtDiagnosis_ovry").value = mdData.wad || "";
        document.getElementById("lossOfAppetite_ovry").value = mdData.loa || "";

        if (mdData.fhc) document.querySelector(`input[name="RadioFHabit_ovry"][value="${mdData.fhc}"]`).checked = true || "";
        familyHabitToggle_ovry();
        document.getElementById("familyRelation_ovry").value = mdData.fhcr || "";
        document.getElementById("familyCancerType_ovry").value = mdData.fhct || "";

        if (mdData.fh) document.querySelector(`input[name="RadioFdHabit_ovry"][value="${mdData.fh}"]`).checked = true || "";
        if (mdData.hac) document.querySelector(`input[name="RadioAlcoholHabit_ovry"][value="${mdData.hac}"]`).checked = true || "";
        if (mdData.hs) document.querySelector(`input[name="RadioSmokeHabit_ovry"][value="${mdData.hs}"]`).checked = true || "";

        if (mdData.ec) document.querySelector(`input[name="ECH_ovry"][value="${mdData.ec}"]`).checked = true || "";

        document.getElementById("ffQcComments_ovry").value = mdData.ffqc || "";
        document.getElementById("ffTissueRemarks_ovry").value = mdData.ftr || "";
        if (Array.isArray(mdData.tst)) {
            mdData.tst.forEach((item) => {
                const optionValue = item?.op || item;
                const checkbox = document.querySelector(`input[name="tumorSite_ovry"][value="${optionValue}"]`);
                if (checkbox) {
                    checkbox.checked = true || "";
                    checkbox.dispatchEvent(new Event("change"));

                    const targetId = checkbox.getAttribute("data-toggle-target");
                    if (targetId && item?.text) {
                        const targetInput = document.getElementById(targetId);
                        if (targetInput) {
                            targetInput.value = item.text;
                        }
                    }
                }
            });
        } else if (mdData.tst) {
            const checkbox = document.querySelector(`input[name="tumorSite_ovry"][value="${mdData.tst}"]`);
            if (checkbox) {
                checkbox.checked = true || "";
                checkbox.dispatchEvent(new Event("change"));
            }
        }

        document.getElementById("tumorPercentage_ovry").value = mdData.tp || "";
        document.getElementById("ageAtDiagnosis_ovry").value = mdData.ad || "";
        document.getElementById("clinicalStage_ovry").value = mdData.cs || "";

        if (mdData.ihcm) document.querySelector(`input[name="IHC_ovry"][value="${mdData.ihcm}"]`).checked = true || "";
        IHCMarker_ovry();
        document.getElementById("IHC_Description_ovry").value = mdData.ihcd || "";

        if (mdData.gt) document.querySelector(`input[name="GeneticT_ovry"][value="${mdData.gt}"]`).checked = true || "";
        GeneticT_ovry();
        document.getElementById("gtr_ovry").value = mdData.gtr || "";
        document.getElementById("gtrPositiveType_ovry").value = mdData.gtrP || "";
        document.getElementById("hrd_ovry").value = mdData.hrd || "";
        document.getElementById("brca_ngs_ovry").value = mdData.brca || "";
        document.getElementById("GT_Description_ovry").value = mdData.gtd || "";

        document.getElementById("sInte_ovry").value = mdData.si || "";
        document.querySelectorAll('input[name="histologicType_ovry"]').forEach((checkbox) => {
            checkbox.checked = false;

            const targetId = checkbox.getAttribute("data-toggle-target");
            if (targetId) {
                const targetInput = document.getElementById(targetId);
                if (targetInput) {
                    targetInput.value = "";
                    targetInput.disabled = true;
                }
            }
        });

        if (Array.isArray(mdData.pst)) {
            mdData.pst.forEach((item) => {
                const optionValue = item?.op || item;
                const checkbox = document.querySelector(`input[name="histologicType_ovry"][value="${optionValue}"]`);

                if (checkbox) {
                    checkbox.checked = true || "";
                    checkbox.dispatchEvent(new Event("change"));

                    const targetId = checkbox.getAttribute("data-toggle-target");
                    if (targetId && item?.text) {
                        const targetInput = document.getElementById(targetId);
                        if (targetInput) {
                            targetInput.value = item.text;
                        }
                    }
                }
            });
        } else if (mdData.pst) {
            const checkbox = document.querySelector(`input[name="histologicType_ovry"][value="${mdData.pst}"]`);
            if (checkbox) {
                checkbox.checked = true || "";
                checkbox.dispatchEvent(new Event("change"));
            }
        }

        document.getElementById("sampleGrade_ovry").value = mdData.gd || "";
        document.getElementById("sampleGradeExplain_ovry").value = mdData.gdOther || "";

        document.getElementById("osi_ovry").value = mdData?.osi || "";
        document.getElementById("osiExplain_ovry").value = mdData?.osiOth || "";
        document.getElementById("ftsi_ovry").value = mdData?.ftsi || "";
        document.getElementById("ftsiExplain_ovry").value = mdData?.ftsiOth || "";
        document.getElementById("ftstici_ovry").value = mdData?.ftstici || "";
        document.getElementById("imp_ovry").value = mdData?.imp || "";
        document.getElementById("impExplain_ovry").value = mdData?.impoth || "";

        document.querySelectorAll('input[name="ot_ovry"]').forEach((checkbox) => {
            checkbox.checked = false;

            const targetId = checkbox.getAttribute("data-toggle-target");
            if (targetId) {
                const targetInput = document.getElementById(targetId);
                if (targetInput) {
                    targetInput.value = "";
                    targetInput.disabled = true;
                }
            }
        });

        if (Array.isArray(mdData.ot)) {
            mdData.ot.forEach((item) => {
                const optionValue = item?.op || item;
                const checkbox = document.querySelector(`input[name="ot_ovry"][value="${optionValue}"]`);

                if (checkbox) {
                    checkbox.checked = true || "";
                    checkbox.dispatchEvent(new Event("change"));

                    const targetId = checkbox.getAttribute("data-toggle-target");
                    if (targetId && item?.text) {
                        const targetInput = document.getElementById(targetId);
                        if (targetInput) {
                            targetInput.value = item.text;
                        }
                    }
                }
            });
        } else if (mdData.ot) {
            const checkbox = document.querySelector(`input[name="ot_ovry"][value="${mdData.ot}"]`);
            if (checkbox) {
                checkbox.checked = true || "";
                checkbox.dispatchEvent(new Event("change"));
            }
        }
        document.getElementById("lep_ovry").value = mdData?.lep || "";
        document.getElementById("lepExplain_ovry").value = mdData?.lepOth || "";
        document.getElementById("pafi_ovry").value = mdData?.pafi || "";
        document.getElementById("pafiExplain_ovry").value = mdData?.pafiOth || "";
        document.getElementById("pfi_ovry").value = mdData?.pfi || "";
        document.getElementById("pfiExplain_ovry").value = mdData?.pfiOth || "";

        if (mdData.lvi) document.querySelector(`input[name="LVI_ovry"][value="${mdData.lvi}"]`).checked = true || "";
        document.getElementById("pTNM_ovry").value = mdData.ptnm || "";

        document.getElementById("ihc_p53_ovry").value = mdData?.ihcp53 || "";
        document.getElementById("biopsy_hpe_number_ovry").value = mdData?.biopsy || "";
        document.getElementById("surgery_hpe_number_ovry").value = mdData?.surHpe || "";
        document.getElementById("biopsy_date_ovry").value = mdData?.bish || "";
        document.getElementById("surgery_date_ovry").value = mdData?.surD || "";

        // if (mdData?.mra) document.querySelector(`input[name="mutation_report_available_ovry"][value="${mdData?.mra}"]`).checked = true || "";
        document.getElementById("biopsy_site_ovry").value = mdData?.bioS || "";
        document.getElementById("biopsy_diagnosis_ovry").value = mdData?.bioD || "";

        if (mdData.as) {
            const { ajcc1, ajcc2 } = splitFigo(mdData.as, "FIGO1_ovry_2021");
            const figoStageEndm = document.getElementById("FIGO1_ovry_2021");
            const figoSubStageEndm = document.getElementById("FIGO2_ovry_2021");

            if (figoStageEndm && figoSubStageEndm) {
                figoStageEndm.value = ajcc1 || "";
                figoStageEndm.dispatchEvent(new Event("change"));
                figoSubStageEndm.value = ajcc2 || "";
            }
        }
        if (mdData.as1) {
            const { ajcc1, ajcc2 } = splitFigo(mdData.as1, "FIGO1_ovry_2014");
            const figoStageEndm = document.getElementById("FIGO1_ovry_2014");
            const figoSubStageEndm = document.getElementById("FIGO2_ovry_2014");

            if (figoStageEndm && figoSubStageEndm) {
                figoStageEndm.value = ajcc1 || "";
                figoStageEndm.dispatchEvent(new Event("change"));
                figoSubStageEndm.value = ajcc2 || "";
            }
        }
        document.getElementById("nodesTested_ovry").value = mdData?.nnt || "";
        document.getElementById("positiveNodes_ovry").value = mdData?.npn || "";
        document.getElementById("nodesTested_pa_ovry").value = mdData?.pant || "";
        document.getElementById("positiveNodes_pa_ovry").value = mdData?.ppan || "";
        document.getElementById("NonRLN_ovry").value = mdData?.nrl || "";
        document.getElementById("largestDeposit_ovry").value = mdData?.sld || "";

        if (mdData.tsz) {
            const [tL, tW, tH] = mdData.tsz.split(/[xX]/);
            document.getElementById("tumorSizeL_ovry").value = tL !== undefined ? tL : "";
            document.getElementById("tumorSizeW_ovry").value = tW !== undefined ? tW : "";
            document.getElementById("tumorSizeH_ovry").value = tH !== undefined ? tH : "";
        }
        document.getElementById("sps_ovry").value = mdData?.sps || "";

        if (mdData.act) document.querySelector(`input[name="ACT_ovry"][value="${mdData.act}"]`).checked = true || "";
        actYes_ovry();
        document.getElementById("actDrugCycles_ovry").value = mdData.actdc || "";
        document.getElementById("actDateLastCycle_ovry").value = mdData.actdls || "";

        if (mdData.lc) {
            for (let i = 0; i < mdData.lc.length; i++) {
                const checkbox = document.querySelector(`input[name="LC_ovry"][value="${mdData.lc[i]}"]`);

                if (checkbox) {
                    checkbox.checked = true;
                    checkbox.dispatchEvent(new Event("change", { bubbles: true }));
                }
            }
        }
        document.getElementById("hipecDrugCycles_ovry").value = mdData?.hipec || "";
        document.getElementById("hipecDateLastCycle_ovry").value = mdData?.hipecD || "";
        document.getElementById("nipecDrugCycles_ovry").value = mdData?.nipec || "";
        document.getElementById("nipecDateLastCycle_ovry").value = mdData?.nipecD || "";
        if (mdData.pidac) {
            const pidacRadio = document.querySelector(`input[name="PIDAC_ovry"][value="${mdData.pidac}"]`);

            if (pidacRadio) {
                pidacRadio.checked = true;
                pidacRadio.dispatchEvent(new Event("change", { bubbles: true }));
            }
        }
        document.getElementById("pidacDrugCycles_ovry").value = mdData?.pidacD || "";
        document.getElementById("pciScore_ovry").value = mdData?.pci || "";

        if (mdData.rd) document.querySelector(`input[name="RadioT_ovry"][value="${mdData.rd}"]`).checked = true || "";
        RadioTYes_ovry();

        document.getElementById("rtDetails2_ovry").value = mdData.rdd2 || "";
        document.getElementById("rtDetails3_ovry").value = mdData.rdd3 || "";
        document.getElementById("radiotherapyLastCycleDate_ovry").value = mdData.rtdls || "";

        if (mdData.hrt) document.querySelector(`input[name="horT_ovry"][value="${mdData.hrt}"]`).checked = true || "";
        document.getElementById("hormone_Cycles_ovry").value = mdData.hrtD || "";

        if (mdData.trt) document.querySelector(`input[name="tarT_ovry"][value="${mdData.trt}"]`).checked = true || "";
        document.getElementById("Tar_Cycles_ovry").value = mdData.trtD || "";

        if (mdData.parp) document.querySelector(`input[name="PARP_ovry"][value="${mdData.parp}"]`).checked = true || "";
        parpYes_ovry();
        document.getElementById("parpDrugCycles_ovry").value = mdData.parpdc || "";
        document.getElementById("parpDateLastCycle_ovry").value = mdData.parpls || "";

        if (mdData.ipba) document.querySelector(`input[name="pbT_ovry"][value="${mdData.ipba}"]`).checked = true || "";
        document.getElementById("PBInput_ovry").value = mdData.ipbainfo || "";

        document.getElementById("mddataEB_ovry").value = mdData.mdu || "";

        const comorbidityEntries = mdData.cm && typeof mdData.cm === "object" ? Object.values(mdData.cm).filter(Boolean) : [];
        if (comorbidityEntries.length > 0) {
            let comMed = mdData.cm;
            const dropdownContainer = document.getElementById("cvSym_ovry");

            if (dropdownContainer) {
                dropdownContainer.style.display = "";
            }

            const commandClass = "cmd_ovry";

            Object.keys(comMed).forEach((info) => {
                const data = comMed[info];

                const newDiv = document.createElement("div");
                const newDiv1 = document.createElement("div");
                const newDiv2 = document.createElement("div");

                newDiv.classList.add("col-sm-3", "mt-2", commandClass);
                newDiv1.classList.add("col-sm-8", "mt-2", commandClass);
                newDiv2.classList.add("col-sm-1", "mt-2", "pr-4", commandClass);
                const newSelect = document.createElement("select");
                const inputWrapper = document.createElement("div"); // This holds one or two inputs
                inputWrapper.classList.add("form-row");

                newSelect.classList.add("form-control");

                const options = [
                    { value: "", text: "Select" },
                    { value: "Diabetic", text: "Type 2 Diabetic Mellitus" },
                    { value: "Cardiac", text: "Cardiac History" },
                    { value: "Hypertension", text: "Hypertension" },
                    { value: "IVFR", text: "IVF/Assisted Reprduction" },
                    { value: "PCOS", text: "PCOS" },
                    { value: "endm", text: "Endometriosis" },
                    { value: "Hypothyroid", text: "Hypothyroid" },
                    { value: "Other", text: "Other" },
                ];

                options.forEach((optionData) => {
                    const option = document.createElement("option");
                    option.value = optionData.value;
                    option.textContent = optionData.text;
                    if (optionData.value === data.selectedOption) {
                        option.selected = true;
                    }
                    newSelect.appendChild(option);
                });
                if (data.selectedOption === "Other") {
                    const otherInput1 = document.createElement("input");
                    const otherInput2 = document.createElement("input");

                    otherInput1.classList.add("form-control", "col-sm-6", "OtherInput1");
                    otherInput2.classList.add("form-control", "col-sm-6", "OtherInput2");

                    otherInput1.type = "text";
                    otherInput2.type = "text";

                    otherInput1.placeholder = "Comorbidity";
                    otherInput2.placeholder = "Medicines";

                    otherInput1.value = data.textValue.input1 || "";
                    otherInput2.value = data.textValue.input2 || "";

                    inputWrapper.appendChild(otherInput1);
                    inputWrapper.appendChild(otherInput2);
                } else {
                    const defaultInput = document.createElement("input");
                    defaultInput.classList.add("form-control");
                    defaultInput.type = "text";
                    defaultInput.placeholder = "Medicines";
                    defaultInput.value = data.textValue || "";
                    inputWrapper.appendChild(defaultInput);
                }

                newDiv2.style.display = "flex";
                newDiv2.style.flexDirection = "row-reverse";
                const imgGroup = document.createElement("div");
                imgGroup.classList.add("input-group-append");

                const img1 = document.createElement("img");
                img1.src = "assets/images/delete-2.svg";
                img1.id = "cvSymRemBtn";
                img1.style.height = "36px";
                img1.style.width = "36px";
                img1.style.marginTop = "-2px";
                img1.style.cursor = "pointer";
                img1.addEventListener("click", function () {
                    dropdownContainer.removeChild(newDiv);
                    dropdownContainer.removeChild(newDiv1);
                    dropdownContainer.removeChild(newDiv2);
                });

                imgGroup.appendChild(img1);

                newDiv.appendChild(newSelect);
                newDiv1.appendChild(inputWrapper);
                newDiv2.appendChild(imgGroup);

                dropdownContainer.appendChild(newDiv);
                dropdownContainer.appendChild(newDiv1);

                if (mode === "SearchView" || mode === "PendingView" || mode === "EditFollowUps") {
                    const inputs = dropdownContainer.querySelectorAll("input, select");
                    inputs.forEach((input) => (input.disabled = true));
                }

                if (mode !== "SearchView" && mode !== "PendingView") {
                    dropdownContainer.appendChild(newDiv2);
                }
                newSelect.addEventListener("change", function () {
                    inputWrapper.innerHTML = "";

                    if (this.value === "Other") {
                        const otherInput1 = document.createElement("input");
                        const otherInput2 = document.createElement("input");

                        otherInput1.classList.add("form-control", "col-sm-6", "OtherInput1");
                        otherInput2.classList.add("form-control", "col-sm-6", "OtherInput2");

                        otherInput1.value = data.input1 || "";
                        otherInput2.value = data.input2 || "";

                        inputWrapper.appendChild(otherInput1);
                        inputWrapper.appendChild(otherInput2);
                    } else {
                        const defaultInput = document.createElement("input");
                        defaultInput.classList.add("form-control");
                        defaultInput.type = "text";
                        defaultInput.placeholder = "Medicines";
                        inputWrapper.appendChild(defaultInput);
                    }
                });
            });
        }
        ExistComorbidity_ovry();
    } catch (e) {
        console.error("Error in filling radio buttons:", e);
    }
}

// Cervix Cancer
function fillMdForm_ceix(mdData) {
    function isReadOnlyViewMode(mode) {
        return ["SearchView", "PendingView", "pendingView", "EditFollowUps", "SearchEdit", "PendingEdit", "ViewFollowUp", "SharedView", "sharedView", "share", "view", "edit"].includes(mode);
    }

    function setSubtypeCeix(data) {
        // 1. Reset everything
        document.querySelectorAll('input[name="pSubtype_ceix"]').forEach((cb) => (cb.checked = false));
        const mode = localStorage.getItem("mode");
        const otherInput = document.getElementById("pSubtypeOther_ceix");
        if (otherInput) {
            otherInput.value = "";
            otherInput.disabled = true;
        }

        // 2. Apply values
        data.forEach((item) => {
            const cb = document.querySelector(`input[name="pSubtype_ceix"][value="${item.op}"]`);

            if (!cb) return;

            cb.checked = true || "";

            // Handle "Other"
            if (item.op === "op21") {
                if (otherInput) {
                    otherInput.disabled = isReadOnlyViewMode(mode);

                    if (item.text) {
                        otherInput.value = item.text;
                    }
                }
            }
        });
    }
    function setTumorSiteCeix(data) {
        // 1. Reset all checkboxes
        document.querySelectorAll('input[name="tumorSite_ceix"]').forEach((cb) => (cb.checked = false));
        const mode = localStorage.getItem("mode");

        // Reset "Other" input
        const otherInput = document.getElementById("tumorOtherSpecify_ceix");
        if (otherInput) {
            otherInput.value = "";
            otherInput.disabled = true;
        }

        // 2. Apply values
        data.forEach((item) => {
            const cb = document.querySelector(`input[name="tumorSite_ceix"][value="${item.op}"]`);

            if (!cb) return;

            cb.checked = true || "";

            // Handle "Other"
            if (item.op === "O") {
                if (otherInput) {
                    otherInput.disabled = isReadOnlyViewMode(mode);

                    if (item.text) {
                        otherInput.value = item.text;
                    }
                }
            }
        });
    }
    function splitFigo(ajcc) {
        if (!ajcc) return { ajcc1: "", ajcc2: "" };

        ajcc = ajcc.trim();

        const figoOptionByStage_ceix = {
            I: ["", "A", "A1", "A2", "B", "B1", "B2", "B3"],
            II: ["", "A", "A1", "A2", "B"],
            III: ["", "A", "B", "C", "C1", "C2"],
            IV: ["", "A", "B"],
        };

        // detect stage (longest first to avoid mismatch)
        const stages = ["III", "II", "IV", "I"];

        for (let stage of stages) {
            if (ajcc.startsWith(stage)) {
                const suffix = ajcc.slice(stage.length);

                // validate suffix
                if (figoOptionByStage_ceix[stage].includes(suffix)) {
                    return {
                        ajcc1: stage,
                        ajcc2: suffix,
                    };
                }
            }
        }

        // fallback (invalid case)
        return { ajcc1: ajcc, ajcc2: "" };
    }
    try {
        const formElements = [...document.querySelectorAll("input, select, textarea")];
        let mode = localStorage.getItem("mode");

        if (mdData.fhc) document.querySelector(`input[name="RadioFHabit_ceix"][value="${mdData.fhc}"]`).checked = true || "";
        familyHabitToggle_ceix();
        document.getElementById("familyRelation_ceix").value = mdData.fhcr || "";
        document.getElementById("familyCancerType_ceix").value = mdData.fhct || "";

        document.getElementById("ageAtMarriage_ceix").value = mdData.aam || "";
        document.getElementById("ageAtFirstCoitus_ceix").value = mdData.afc || "";
        document.getElementById("ageOfFirstChildbirth_ceix").value = mdData.afb || "";

        if (mdData.fh) document.querySelector(`input[name="RadioFdHabit_ceix"][value="${mdData.fh}"]`).checked = true || "";
        if (mdData.hac) document.querySelector(`input[name="RadioAlcoholHabit_ceix"][value="${mdData.hac}"]`).checked = true || "";
        if (mdData.hs) document.querySelector(`input[name="RadioSmokeHabit_ceix"][value="${mdData.hs}"]`).checked = true || "";
        if (mdData.ec) document.querySelector(`input[name="ECH_ceix"][value="${mdData.ec}"]`).checked = true || "";

        document.getElementById("ffQcComments_ceix").value = mdData.ffqc || "";
        document.getElementById("ffTissueRemarks_ceix").value = mdData.ftr || "";

        if (mdData.tst) setTumorSiteCeix(mdData.tst);
        document.getElementById("tumorPercentage_ceix").value = mdData.tp || "";
        document.getElementById("ageAtDiagnosis_ceix").value = mdData.ad || "";
        document.getElementById("clinicalStage_ceix").value = mdData.cs || "";
        document.getElementById("HRHPV_ceix").value = mdData.hrhpv || "";

        if (mdData.ihcm) document.querySelector(`input[name="IHC_ceix"][value="${mdData.ihcm}"]`).checked = true || "";
        IHCMarker_ceix();
        document.getElementById("IHC_Description_ceix").value = mdData.ihcd || "";

        if (mdData.gt) document.querySelector(`input[name="GeneticT_ceix"][value="${mdData.gt}"]`).checked = true || "";
        GeneticT_ceix();
        document.getElementById("gtr_ceix").value = mdData.gtr || "";
        document.getElementById("GT_Description_ceix").value = mdData.gtd || "";

        if (mdData.pst) setSubtypeCeix(mdData.pst);

        document.getElementById("sampleGrade_ceix").value = mdData.gd || "";
        document.getElementById("sampleGrade_specify_ceix").value = mdData?.gdOther || "";

        document.getElementById("dsi_ceix").value = mdData?.dsi || "";

        if (mdData.spoi) document.querySelector(`input[name="SPI_ceix"][value="${mdData?.spoi}"]`).checked = true || "";

        document.getElementById("ot_ceix").value = mdData?.ot || "";
        document.getElementById("ot_specify_ceix").value = mdData?.otOther || "";

        if (mdData.lvi) document.querySelector(`input[name="LVI_ceix"][value="${mdData.lvi}"]`).checked = true || "";

        if (mdData.msic) document.querySelector(`input[name="msic_ceix"][value="${mdData.msic}"]`).checked = true || "";
        msicYes_ceix();
        document.getElementById("msic_loc_ceix").value = mdData?.msicL || "";
        document.getElementById("msic_dlc_ceix").value = mdData?.msicD || "";
        document.getElementById("msic_involved_ceix").value = mdData?.msicI || "";

        if (mdData.ms) document.querySelector(`input[name="ms_hsil_ais_ceix"][value="${mdData.ms}"]`).checked = true || "";
        document.getElementById("ms_hsil_ais_loc_ceix").value = mdData?.msL || "";
        document.getElementById("ms_hsil_ais_dlc_ceix").value = mdData?.msD || "";
        document.getElementById("ms_hsil_ais_involved_ceix").value = mdData?.msI || "";

        document.getElementById("pTNM_ceix").value = mdData.ptnm || "";
        if (mdData.as) {
            const { ajcc1, ajcc2 } = splitFigo(mdData.as);
            const figoStageEndm = document.getElementById("FIGO1_ceix");
            const figoSubStageEndm = document.getElementById("FIGO2_ceix");

            if (figoStageEndm && figoSubStageEndm) {
                figoStageEndm.value = ajcc1 || "";
                figoStageEndm.dispatchEvent(new Event("change"));
                figoSubStageEndm.value = ajcc2 || "";
            }
        }

        document.getElementById("nodesTested_ceix").value = mdData?.nnt || "";
        document.getElementById("positiveNodes_ceix").value = mdData?.npn || "";
        document.getElementById("nodesTested_pa_ceix").value = mdData?.pant || "";
        document.getElementById("positiveNodes_pa_ceix").value = mdData?.ppan || "";

        if (mdData.tsz) {
            const [tL, tW, tH] = mdData.tsz.split(/[xX]/);

            document.getElementById("tumorSizeL_ceix").value = tL !== undefined ? tL : "";
            document.getElementById("tumorSizeW_ceix").value = tW !== undefined ? tW : "";
            document.getElementById("tumorSizeH_ceix").value = tH !== undefined ? tH : "";
        }
        document.getElementById("sps_ceix").value = mdData?.sps || "";

        if (mdData.act) document.querySelector(`input[name="ACT_ceix"][value="${mdData.act}"]`).checked = true || "";
        actYes_ceix();
        document.getElementById("actDrugCycles_ceix").value = mdData.actdc || "";
        document.getElementById("actDateLastCycle_ceix").value = mdData.actdls || "";

        if (mdData.rd) document.querySelector(`input[name="RadioT_ceix"][value="${mdData.rd}"]`).checked = true || "";
        RadioTYes_ceix();
        document.getElementById("rtDetails1_ceix").value = mdData.rdd1 || "";
        document.getElementById("rtDetails2_ceix").value = mdData.rdd2 || "";
        document.getElementById("rtDetails3_ceix").value = mdData.rdd3 || "";
        document.getElementById("radiotherapyLastCycleDate_ceix").value = mdData.rtdls || "";

        if (mdData.trt) document.querySelector(`input[name="tarT_ceix"][value="${mdData.trt}"]`).checked = true || "";
        tarTYes_ceix();
        document.getElementById("Tar_Cycles_ceix").value = mdData.trtD || "";

        if (mdData.ipba) document.querySelector(`input[name="pbT_ceix"][value="${mdData.ipba}"]`).checked = true || "";
        pbYes_ceix();
        document.getElementById("PBInput_ceix").value = mdData.ipbainfo || "";
        document.getElementById("mddataEB_ceix").value = mdData.mdu || "";

        const comorbidityEntries = mdData.cm && typeof mdData.cm === "object" ? Object.values(mdData.cm).filter(Boolean) : [];
        if (comorbidityEntries.length > 0) {
            let comMed = mdData.cm;
            const dropdownContainer = document.getElementById("cvSym_ceix");

            const commandClass = "cmd_ceix";

            Object.keys(comMed).forEach((info) => {
                const data = comMed[info];

                const newDiv = document.createElement("div");
                const newDiv1 = document.createElement("div");
                const newDiv2 = document.createElement("div");

                newDiv.classList.add("col-sm-3", "mt-2", commandClass);
                newDiv1.classList.add("col-sm-8", "mt-2", commandClass);
                newDiv2.classList.add("col-sm-1", "mt-2", "pr-4", commandClass);
                const newSelect = document.createElement("select");
                const inputWrapper = document.createElement("div"); // This holds one or two inputs
                inputWrapper.classList.add("form-row");

                newSelect.classList.add("form-control");

                const options = [
                    { value: "", text: "Select" },
                    { value: "Diabetic", text: "Type 2 Diabetic Mellitus" },
                    { value: "Cardiac", text: "Cardiac History" },
                    { value: "Hypertension", text: "Hypertension" },
                    { value: "Other", text: "Other" },
                ];

                options.forEach((optionData) => {
                    const option = document.createElement("option");
                    option.value = optionData.value;
                    option.textContent = optionData.text;
                    if (optionData.value === data.selectedOption) {
                        option.selected = true;
                    }
                    newSelect.appendChild(option);
                });
                if (data.selectedOption === "Other") {
                    const otherInput1 = document.createElement("input");
                    const otherInput2 = document.createElement("input");

                    otherInput1.classList.add("form-control", "col-sm-6", "OtherInput1");
                    otherInput2.classList.add("form-control", "col-sm-6", "OtherInput2");

                    otherInput1.type = "text";
                    otherInput2.type = "text";

                    otherInput1.placeholder = "Comorbidity";
                    otherInput2.placeholder = "Medicines";

                    otherInput1.value = data.textValue.input1 || "";
                    otherInput2.value = data.textValue.input2 || "";

                    inputWrapper.appendChild(otherInput1);
                    inputWrapper.appendChild(otherInput2);
                } else {
                    const defaultInput = document.createElement("input");
                    defaultInput.classList.add("form-control");
                    defaultInput.type = "text";
                    defaultInput.placeholder = "Medicines";
                    defaultInput.value = data.textValue || "";
                    inputWrapper.appendChild(defaultInput);
                }

                newDiv2.style.display = "flex";
                newDiv2.style.flexDirection = "row-reverse";
                const imgGroup = document.createElement("div");
                imgGroup.classList.add("input-group-append");

                const img1 = document.createElement("img");
                img1.src = "assets/images/delete-2.svg";
                img1.id = "cvSymRemBtn";
                img1.style.height = "36px";
                img1.style.width = "36px";
                img1.style.marginTop = "-2px";
                img1.style.cursor = "pointer";
                img1.addEventListener("click", function () {
                    dropdownContainer.removeChild(newDiv);
                    dropdownContainer.removeChild(newDiv1);
                    dropdownContainer.removeChild(newDiv2);
                });

                imgGroup.appendChild(img1);

                newDiv.appendChild(newSelect);
                newDiv1.appendChild(inputWrapper);
                newDiv2.appendChild(imgGroup);

                dropdownContainer.appendChild(newDiv);
                dropdownContainer.appendChild(newDiv1);

                if (mode === "SearchView" || mode === "PendingView" || mode === "EditFollowUps") {
                    const inputs = dropdownContainer.querySelectorAll("input, select");
                    inputs.forEach((input) => (input.disabled = true));
                }

                if (mode !== "SearchView" && mode !== "PendingView") {
                    dropdownContainer.appendChild(newDiv2);
                }
                newSelect.addEventListener("change", function () {
                    inputWrapper.innerHTML = "";

                    if (this.value === "Other") {
                        const otherInput1 = document.createElement("input");
                        const otherInput2 = document.createElement("input");

                        otherInput1.classList.add("form-control", "col-sm-6", "OtherInput1");
                        otherInput2.classList.add("form-control", "col-sm-6", "OtherInput2");

                        otherInput1.value = data.input1 || "";
                        otherInput2.value = data.input2 || "";

                        inputWrapper.appendChild(otherInput1);
                        inputWrapper.appendChild(otherInput2);
                    } else {
                        const defaultInput = document.createElement("input");
                        defaultInput.classList.add("form-control");
                        defaultInput.type = "text";
                        defaultInput.placeholder = "Medicines";
                        inputWrapper.appendChild(defaultInput);
                    }
                });
            });
        }
        ExistComorbidity_ceix();
    } catch (e) {
        console.error("Error in filling radio buttons:", e);
    }
}

// Breast Cancer
function fillBrfForm(brfData) {
    try {
        document.getElementById("ageAtMenarche").value = brfData.am || "";
        document.getElementById("parity").value = brfData.pty || "";
        parity();
        document.getElementById("numChild").value = brfData.noc || "";
        document.getElementById("ageAtFirstChild").value = brfData.afc || "";
        if (brfData.bf) document.querySelector(`input[name="breFd"][value="${brfData.bf}"]`).checked = true || "";

        if (brfData.ms) document.querySelector(`input[name="mStatus"][value="${brfData.ms}"]`).checked = true || "";

        if (brfData.er) document.querySelector(`input[name="ERRadio"][value="${brfData.er}"]`).checked = true || "";

        if (brfData.pr) document.querySelector(`input[name="PRRadio"][value="${brfData.pr}"]`).checked = true || "";

        if (brfData.h2) document.querySelector(`input[name="HER2Radio"][value="${brfData.h2}"]`).checked = true || "";

        document.getElementById("dbf").value = brfData.dbf || "";
        document.getElementById("sbt").value = brfData.sbt || "";
        document.getElementById("pcsm").value = brfData.pcsm || "";
        document.getElementById("pcvm").value = brfData.pcvm || "";
        document.getElementById("k67").value = brfData.k67 || "";
        document.getElementById("HistologicalS").value = brfData.ht || "";
        document.getElementById("brfdataEB").value = brfData.brfu || "";
    } catch (e) {
        console.error("Error in filling brf radio buttons:", e);
    }
}
function fillBrfForm_gast(brfData) {
    try {
        if (brfData?.her2IHC) {
            document.querySelector(`input[name="her2IHC_gast"][value="${brfData.her2IHC}"]`).checked = true || "";
        }
        if (brfData?.herF) {
            document.querySelector(`input[name="herF_gast"][value="${brfData.herF}"]`).checked = true || "";
        }
        document.getElementById("pcsm_gast").value = brfData.pcsm || "";
        document.getElementById("pcvm_gast").value = brfData.pcvm || "";
        document.getElementById("brfdataEB_gast").value = brfData.gtfu || "";
    } catch (e) {
        console.error("Error in filling brf radio buttons:", e);
    }
}
function fillBrfForm_esph(brfData) {
    try {
        if (brfData?.her2IHC) {
            document.querySelector(`input[name="her2IHC_esph"][value="${brfData.her2IHC}"]`).checked = true || "";
        }
        if (brfData?.herF) {
            document.querySelector(`input[name="herF_esph"][value="${brfData.herF}"]`).checked = true || "";
        }
        document.getElementById("pcsm_esph").value = brfData.pcsm || "";
        document.getElementById("pcvm_esph").value = brfData.pcvm || "";
        document.getElementById("brfdataEB_esph").value = brfData.etfu || "";
    } catch (e) {
        console.error("Error in filling brf radio buttons:", e);
    }
}
function fillBrfForm_anal(brfData) {
    try {
        if (brfData?.msiIHC) {
            const data = brfData.msiIHC.split(";");
            data.forEach((value) => {
                value = value.trim();
                document.querySelector(`input[name="msiIHC_anal"][value="${value}"]`).checked = true || "";
            });
        }
        document.getElementById("othM_anal").value = brfData.othM || "";

        document.getElementById("pcsm_anal").value = brfData.pcsm || "";
        document.getElementById("pcvm_anal").value = brfData.pcvm || "";
        document.getElementById("brfdataEB_anal").value = brfData.anfu || "";
    } catch (e) {
        console.error("Error in filling brf radio buttons:", e);
    }
}
function fillBrfForm_colo(brfData) {
    try {
        if (brfData?.msiIHC) {
            const data = brfData.msiIHC.split(";");
            data.forEach((value) => {
                value = value.trim();
                document.querySelector(`input[name="msiIHC_colo"][value="${value}"]`).checked = true || "";
            });
        }
        document.getElementById("othM_colo").value = brfData.othM || "";

        document.getElementById("pcsm_colo").value = brfData.pcsm || "";
        document.getElementById("pcvm_colo").value = brfData.pcvm || "";
        document.querySelector(`input[name='mulPRadio_colo'][value='${brfData?.mulP}']`).checked = true || "";
        if (brfData.mulP) document.getElementById("mulP_desc_colo").value = brfData.mulPD || "";
        document.getElementById("brfdataEB_colo").value = brfData.cofu || "";
    } catch (e) {
        console.error("Error in filling brf radio buttons:", e);
    }
}
function fillBrfForm_rect(brfData) {
    try {
        if (brfData?.msiIHC) {
            const data = brfData.msiIHC.split(";");
            data.forEach((value) => {
                value = value.trim();
                document.querySelector(`input[name="msiIHC_rect"][value="${value}"]`).checked = true || "";
            });
        }
        document.getElementById("othM_rect").value = brfData.othM || "";

        document.getElementById("pcsm_rect").value = brfData.pcsm || "";
        document.getElementById("pcvm_rect").value = brfData.pcvm || "";
        document.querySelector(`input[name='mulPRadio_rect'][value='${brfData?.mulP}']`).checked = true || "";
        if (brfData.mulP) document.getElementById("mulP_desc_rect").value = brfData.mulPD || "";
        document.getElementById("brfdataEB_rect").value = brfData.rcfu || "";
    } catch (e) {
        console.error("Error in filling brf radio buttons:", e);
    }
}
// Lung Cancer
function fillBrfForm_lung(brfData) {
    try {
        if (brfData.h2) document.querySelector(`input[name="HER2Radio_lung"][value="${brfData.h2}"]`).checked = true || "";
        document.getElementById("pcsm_lung").value = brfData.pcsm || "";
        document.getElementById("pcvm_lung").value = brfData.pcvm || "";
        document.getElementById("k67_lung").value = brfData.k67 || "";
        document.getElementById("brfdataEB_lung").value = brfData.lufu || "";
    } catch (e) {
        console.error("Error in filling brf radio buttons:", e);
    }
}

// Head and Neck Cancer
function fillBrfForm_hene(brfData) {
    try {
        document.getElementById("pcsm_hene").value = brfData.pcsm || "";
        document.getElementById("pcvm_hene").value = brfData.pcvm || "";
        document.getElementById("brfdataEB_hene").value = brfData.henefu || "";
    } catch (e) {
        console.error("Error in filling hene radio buttons:", e);
    }
}

// Endometrium Cancer
function fillBrfForm_endm(emfData) {
    try {
        document.getElementById("ageAtMenarche_endm").value = emfData.am || "";
        document.getElementById("parity_endm").value = emfData.pty || "";
        parity_endm();
        document.getElementById("numChild_endm").value = emfData.noc || "";

        if (emfData.ms) document.querySelector(`input[name="mStatus_endm"][value="${emfData.ms}"]`).checked = true || "";

        if (emfData.er) document.querySelector(`input[name="ERRadio_endm"][value="${emfData.er}"]`).checked = true || "";

        if (emfData.pr) document.querySelector(`input[name="PRRadio_endm"][value="${emfData.pr}"]`).checked = true || "";

        document.getElementById("pole_endm").value = emfData.pole || "";
        document.getElementById("mmr_endm").value = emfData.mmr || "";
        document.getElementById("p53_endm").value = emfData.p53 || "";
        document.getElementById("beta_catenin_endm").value = emfData.betaC || "";
        document.getElementById("others_endm").value = emfData.oth || "";

        document.getElementById("pcsm_endm").value = emfData.pcsm || "";
        document.getElementById("pcvm_endm").value = emfData.pcvm || "";
        document.getElementById("k67_endm").value = emfData.k67 || "";

        document.getElementById("brfdataEB_endm").value = emfData.emfu || "";
    } catch (e) {
        console.error("Error in filling brf radio buttons:", e);
    }
}

// Ovary Cancer
function fillBrfForm_ovry(ovfData) {
    try {
        document.getElementById("ageAtMenarche_ovry").value = ovfData.am || "";
        document.getElementById("parity_ovry").value = ovfData.pty || "";
        parity_ovry();
        document.getElementById("numChild_ovry").value = ovfData.noc || "";

        if (ovfData.bf) document.querySelector(`input[name="breFd_ovry"][value="${ovfData.bf}"]`).checked = true || "";
        breFd_ovry();
        document.getElementById("dbf_ovry").value = ovfData.dbf || "";

        if (ovfData.ms) document.querySelector(`input[name="mStatus_ovry"][value="${ovfData.ms}"]`).checked = true || "";

        document.getElementById("ca_125_D_ovry").value = ovfData.caD || "";
        document.getElementById("ca_125_P_ovry").value = ovfData.caP || "";
        document.getElementById("ca_125_FU_ovry").value = ovfData.caFU || "";
        document.getElementById("ca_125_O_ovry").value = ovfData.caO || "";
        // document.getElementById("ihc_ovry").value = ovfData.ihc || "";
        document.getElementById("pcsm_ovry").value = ovfData.pcsm || "";
        document.getElementById("pcvm_ovry").value = ovfData.pcvm || "";
        // document.getElementById("k67_ovry").value = ovfData.k67 || "";
        document.getElementById("brfdataEB_ovry").value = ovfData.ovfu || "";
    } catch (e) {
        console.error("Error in filling brf radio buttons:", e);
    }
}

// Cervix Cancer
function fillBrfForm_ceix(cmfData) {
    try {
        document.getElementById("ageAtMenarche_ceix").value = cmfData.am || "";
        document.getElementById("parity_ceix").value = cmfData.pty || "";
        parity_ceix();
        document.getElementById("numChild_ceix").value = cmfData.noc || "";

        if (cmfData.ms) document.querySelector(`input[name="mStatus_ceix"][value="${cmfData.ms}"]`).checked = true || "";

        if (cmfData.p16) document.querySelector(`input[name="p16IHC_ceix"][value="${cmfData.p16}"]`).checked = true || "";

        document.getElementById("other_ihc_ceix").value = cmfData.p16Other || "";
        document.getElementById("pcsm_ceix").value = cmfData.pcsm || "";
        document.getElementById("pcvm_ceix").value = cmfData.pcvm || "";

        document.getElementById("brfdataEB_ceix").value = cmfData.cvfu || "";
    } catch (e) {
        console.error("Error in filling brf radio buttons:", e);
    }
}

function submitFollowup() {
    try {
        event.preventDefault();

        const requiredFields = [{ field: document.querySelector('input[name="flexRadioDefault"]:checked'), name: "livestatus" }, { field: document.querySelector('input[name="livestatus"]:checked') }];

        let allFilled = true;

        requiredFields.forEach((item) => {
            if (!item.field || (item.field.type === "radio" && !item.field.checked) || item.field.value === "") {
                allFilled = false;
            }
        });
        if (allFilled) {
            const lastFollowupStatus = document.querySelector('input[name="flexRadioDefault"]:checked').value;
            const lastFollowUpDate = document.getElementById("startInputFollow").value;
            const othrs = document.getElementById("otherR").value;
            const lostToFollowUpReason = document.getElementById("lostFollowUpinfo") ? document.getElementById("lostFollowUpinfo").value : "";
            const mFollowUpReason = document.getElementById("mFollowUp") ? document.getElementById("mFollowUp").value : "";

            const recurrenceDate = document.getElementById("recurrenceDate") ? document.getElementById("recurrenceDate").value : "";
            const reportedDateForProgressiveDisease = document.getElementById("reportedDate") ? document.getElementById("reportedDate").value : "";
            const vitalStatus = document.querySelector('input[name="livestatus"]:checked').value;
            const treatStatusElement = document.querySelector('input[name="treatStatus"]:checked');
            const treCom = treatStatusElement ? treatStatusElement.value : "";
            const deathDate = document.getElementById("deathDate") ? document.getElementById("deathDate").value : "";
            const petremarks = document.getElementById("PET").value;
            const remarks = document.getElementById("remark").value;
            const bioBankId = localStorage.getItem("bioid");
            const timestamp = new Date().getTime();

            const followupData = {
                lfs: lastFollowupStatus,
                othrs: othrs,
                lfd: lastFollowUpDate,
                rlfw: lostToFollowUpReason || "", // If not provided, set it to an empty string
                mfu: mFollowUpReason || "",
                rd: recurrenceDate || "", // If not provided, set it to an empty string
                rdpd: reportedDateForProgressiveDisease || "", // If not provided, set it to an empty string
                pet: petremarks,
                vs: vitalStatus,
                dd: deathDate || "", // If not provided, set it to an empty string
                tc: treCom,
                rmks: remarks || "", // If not provided, set it to an empty string
                fw_ub: user, // You can dynamically set the field worker's name here
            };
            const dataPath = `Fw/${bioBankId}/${timestamp}`;
            let mode = localStorage.getItem("mode");
            let dus = sessionStorage.getItem("userName");

            let act = {
                mode: "",
                user: dus,
            };
            let lastSection = localStorage.getItem("lastSection");
            let cancer_type = localStorage.getItem("cancer_type");

            db.ref(`act/${cancer_type}/${bioBankId}/${lastSection}`)
                .set(act)
                .then(() => {
                    console.log("New act set, proceeding with pages_display.");
                })
                .catch((error) => {
                    console.error("Error setting new act: ", error);
                });
            db.ref(dataPath)
                .set(followupData)
                .then(() => {
                    const timePFW = new Date();

                    timePFW.setMinutes(timePFW.getMinutes() + THREE_MONTH_IN_MIN);

                    const selectedStatus = document.querySelector('input[name="livestatus"]:checked').value;
                    const lastfollow = document.querySelector('input[name="flexRadioDefault"]:checked').value;

                    if (selectedStatus === "Dead" || lastfollow === "Lost_Follow" || lastfollow === "death_Dise" || lastfollow === "death_n_Dise") {
                        db.ref(`pfw/${bioBankId}`)
                            .remove()
                            .then(() => {
                                redirectAfterSampleEntry(mode);
                            })
                            .catch((error) => {
                                console.error("Error removing data from pfw:", error);
                            });
                    } else {
                        db.ref(`pfw/${bioBankId}`)
                            .set(timePFW.getTime())
                            .then(() => {
                                redirectAfterSampleEntry(mode);
                            })
                            .catch((error) => {
                                console.error("Error storing in pfw:", error);
                            });
                    }
                })
                .catch((error) => {
                    console.error("Error saving followup data:", error);
                });
        } else if (!allFilled) {
            alert("Please enter all the required fields");
            return;
        }
    } catch (error) {
        console.error("Error in followup data processing:", error);
    }
}

function updateBB(info, field) {
    const parts = info.split("/");

    const bioBankId = document.getElementById("bioBankId").value;

    const boxName = parts[0].trim();
    const seatList = parts[1].split(",").map((seat) => seat.trim());
    const sampleType = parts[2].trim();

    if (!bioBankId) {
        console.error("No bioBankId found in localStorage");
        return;
    }

    db.ref(`bb/${boxName}`)
        .once("value")
        .then((snapshot) => {
            let box = snapshot.val();
            if (!box) {
                console.error(`No box found with the name: ${boxName}`);
                return;
            }

            seatList.forEach((seatID) => {
                let seatIndex = getSeatIndexReverse(seatID);
                const seatUpdate = {
                    bioBankId: bioBankId,
                    sampleType: sampleType,
                    status: "o", // Mark as occupied
                };

                db.ref(`bb/${boxName}/${seatIndex}`)
                    .update(seatUpdate)
                    .then(() => {
                        console.log(`Seat ${seatID} updated successfully to "occupied".`);
                    })
                    .catch((error) => {
                        console.error(`Error updating seat ${seatID}:`, error);
                    });
            });
        })
        .catch((error) => {
            console.error("Error fetching seat data from Firebase:", error);
        });
}

function updateRLT(info, field) {
    const parts = info.split("/");

    const bioBankId = document.getElementById("bioBankId").value;

    const boxName = parts[0].trim();
    const seatList = parts[1].split(",").map((seat) => seat.trim());
    const sampleType = parts[2].trim();

    if (!bioBankId) {
        console.error("No bioBankId found in localStorage");
        return;
    }

    db.ref(`rlt/${boxName}`)
        .once("value")
        .then((snapshot) => {
            let box = snapshot.val();
            if (!box) {
                console.error(`No box found with the name: ${boxName}`);
                return;
            }

            seatList.forEach((seatID) => {
                let seatIndex = getSeatIndexReverse(seatID);
                const seatUpdate = {
                    bioBankId: bioBankId,
                    sampleType: sampleType,
                    status: "o", // Mark as occupied
                };

                db.ref(`rlt/${boxName}/${seatIndex}`)
                    .update(seatUpdate)
                    .then(() => {
                        console.log(`Seat ${seatID} updated successfully to "occupied".`);
                    })
                    .catch((error) => {
                        console.error(`Error updating seat ${seatID}:`, error);
                    });
            });
        })
        .catch((error) => {
            console.error("Error fetching seat data from Firebase:", error);
        });
}

function updatePC(info, field) {
    const parts = info.split("/");
    const bioBankId = document.getElementById("bioBankId").value;
    const boxName = parts[0].trim();
    const seatList = parts[1].split(",").map((seat) => seat.trim());
    const sampleType = parts[2].trim();

    if (!bioBankId) {
        console.error("No bioBankId found in localStorage");
        return;
    }

    db.ref(`pcb/${boxName}`)
        .once("value")
        .then((snapshot) => {
            let box = snapshot.val();
            if (!box) {
                console.error(`No box found with the name: ${boxName}`);
                return;
            }

            seatList.forEach((seatID) => {
                let seatIndex = getSeatIndexReverse(seatID);
                const seatUpdate = {
                    bioBankId: bioBankId,
                    sampleType: sampleType,
                    status: "o", // Mark as occupied
                };

                db.ref(`pcb/${boxName}/${seatIndex}`)
                    .update(seatUpdate)
                    .then(() => {
                        console.log(`Seat ${seatID} updated successfully to "occupied".`);
                    })
                    .catch((error) => {
                        console.error(`Error updating seat ${seatID}:`, error);
                    });
            });
        })
        .catch((error) => {
            console.error("Error fetching seat data from Firebase:", error);
        });
}

function getSeatIndexReverse(seatID) {
    const rowLetter = seatID[0];
    const colNumber = seatID.slice(1);

    const rows = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];

    const rowIndex = rows.indexOf(rowLetter);
    const colIndex = parseInt(colNumber) - 1;

    return rowIndex * 10 + colIndex;
}

function getSeatIndex(seatID) {
    const rowLetter = seatID[0];
    const colNumber = parseInt(seatID.slice(1));

    const rows = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];

    const rowIndex = rows.indexOf(rowLetter); // A=0, B=1...
    const colIndex = colNumber - 1; // 1=0, 2=1...

    return rowIndex + colIndex * rows.length;
}

function updateSB(info) {
    const parts = info.split("/");
    if (parts.length !== 3) {
        console.error("Invalid data format. Expected 'box_name/seat_ids/sampleType'.");
        return;
    }

    const bioBankId = document.getElementById("bioBankId").value;

    const boxName = parts[0].trim();
    const seatList = parts[1].split(",");
    const sampleTypes = parts[2].split(",");

    if (!bioBankId) {
        console.error("No bioBankId found in localStorage");
        return;
    }

    db.ref(`sb/${boxName}`)
        .once("value")
        .then((snapshot) => {
            let box = snapshot.val();

            if (!box) {
                console.error(`No box found with the name: ${boxName}`);
                return;
            }

            if (seatList.length !== sampleTypes.length) {
                console.error("The number of seats does not match the number of sample types.");
                return;
            }

            seatList.forEach((seatID, index) => {
                seatID = seatID.trim();
                const sampleType = sampleTypes[index].trim();

                let seatIndex = getSeatIndexReverse(seatID);

                if (box[seatIndex]) {
                    const seatUpdate = {
                        bioBankId: bioBankId,
                        sampleType: sampleType,
                        status: "o",
                    };

                    db.ref(`sb/${boxName}/${seatIndex}`)
                        .update(seatUpdate)
                        .then(() => {
                            console.log(`Seat ${seatID} updated with sample type ${sampleType} successfully in Firebase.`);
                        })
                        .catch((error) => {
                            console.error(`Error updating seat ${seatID}:`, error);
                        });
                }
            });
        })
        .catch((error) => {
            console.error("Error fetching seat data from Firebase:", error);
        });
}

let followupDataStore = {};

function retrieveFollowup(bioBankId) {
    const dataPath = `Fw/${bioBankId}`;

    document.getElementById("followUpCard").style.display = "block";
    document.getElementById("followForm").style.display = "none";
    db.ref(dataPath)
        .once("value")
        .then((snapshot) => {
            if (snapshot.exists()) {
                const followupData = snapshot.val();
                const container = document.querySelector(".card-followUp-container");
                container.innerHTML = "";

                const timestamps = Object.keys(followupData);
                followupDataStore = followupData;

                timestamps.forEach((timestamp) => {
                    const date = new Date(Number(timestamp));

                    const istTimestamp = date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

                    const cardTemplate = `
            <div class="card-body row" style="justify-content: space-around;">
              <h5 class="card-title">${bioBankId}</h5>
              <p class="card-text">${istTimestamp}</p>
              <a href="#" class="btn btn-primary" onclick="displayFollowupData('${timestamp}')">View</a>
            </div>
          `;

                    container.insertAdjacentHTML("beforeend", cardTemplate);
                });
            } else {
                console.log("No follow-up data found for this BioBank ID.");
                const container = document.querySelector(".card-followUp-container");
                container.innerHTML = "<p>No follow up data available.</p>";
            }
        })
        .catch((error) => {
            console.error("Error retrieving follow-up data:", error);
            alert("There was an error retrieving the follow-up information. Please try again.");
        });
}

function displayFollowupData(timestamp) {
    const data = followupDataStore[timestamp];

    document.getElementById("followUpCard").style.display = "none";
    document.getElementById("followForm").style.display = "block";

    document.querySelector(`input[name="flexRadioDefault"][value="${data.lfs}"]`).checked = true || "";
    document.getElementById("otherR").value = data.othrs || "";

    document.getElementById("startInputFollow").value = data.lfd || "";
    document.getElementById("lostFollowUpinfo").value = data.rlfw || "";
    document.getElementById("mFollowUp").value = data.mfu || "";

    document.getElementById("recurrenceDate").value = data.rd || "";
    document.getElementById("reportedDate").value = data.rdpd || "";
    document.getElementById("PET").value = data.pet || "";
    document.querySelector(`input[name="livestatus"][value="${data.vs}"]`).checked = true || "";
    document.querySelector(`input[name="treatStatus"][value="${data.tc}"]`).checked = true || "";
    toggleDeathDate();

    document.getElementById("deathDate").value = data.dd || "";
    document.getElementById("remark").value = data.rmks || "";

    toggleFollowup();
}

function shareData(mode, selectedPatients) {
    localStorage.setItem("selectedPatients", JSON.stringify(selectedPatients));
    localStorage.setItem("mode", mode);

    switch (mode) {
        case "share":
            localStorage.setItem("selectedGrid", "");
            window.location.href = `default.html?shared=true#tab3`;
            break;
        default:
            console.error("Unknown mode:", mode);
    }
}

let sharedModalRequestToken = 0;

function isCurrentSharedModalRequest(requestToken) {
    return requestToken === sharedModalRequestToken;
}

function popSharedmodal(bioboxName, samples, bioBankId) {
    const requestToken = ++sharedModalRequestToken;

    function fetchBoxIdFromBN(boxName, bioId) {
        return new Promise((resolve, reject) => {
            let dbRef = db.ref(`bn/${bioId}`);
            dbRef
                .once("value")
                .then((snapshot) => {
                    let boxIDs = snapshot.val();
                    const boxes = [];
                    Object.keys(boxIDs).forEach((box_type) => {
                        const box_typeData = boxIDs[box_type];
                        Object.keys(box_typeData).forEach((box_id) => {
                            boxes.push([box_id, box_typeData[box_id]]);
                        });
                    });
                    const boxEntry = boxes.find(([id, name]) => id === boxName);

                    if (boxEntry) {
                        const [boxId] = boxEntry;
                        resolve(boxId);
                    } else {
                        resolve(null); // Resolve with null if box not found
                    }
                })
                .catch((error) => {
                    console.error("Error fetching 'bn' data:", error);
                    reject(error);
                });
        });
    }
    function fetchSeatDataFromDB(nodeName, boxId) {
        return new Promise((resolve, reject) => {
            let dbRef = db.ref(`${nodeName}/${boxId}`);
            dbRef
                .once("value")
                .then((snapshot) => {
                    let seatData = snapshot.val();
                    resolve(seatData);
                })
                .catch((error) => {
                    console.error(`Error fetching seat data from '${nodeName}':`, error);
                    reject(error);
                });
        });
    }
    const bioId = bioBankId.slice(0, 2);
    fetchBoxIdFromBN(bioboxName, bioId)
        .then((boxId) => {
            if (!isCurrentSharedModalRequest(requestToken)) {
                return;
            }

            if (!boxId) {
                console.log(`No box ID found for ${bioboxName}.`);
                return; // Exit if no box ID is found
            }
            fetchSeatDataFromDB("bb", boxId)
                .then((bbData) => {
                    if (!isCurrentSharedModalRequest(requestToken)) {
                        return;
                    }

                    if (bbData) {
                        popSharedBloodmodal(bioboxName, samples, bioId, requestToken);
                    } else {
                        console.log(`Box ID ${boxId} not found in 'bb'.`);
                    }
                })
                .catch((error) => {
                    console.error("Error fetching 'bb' data:", error);
                });
            fetchSeatDataFromDB("sb", boxId)
                .then((sbData) => {
                    if (!isCurrentSharedModalRequest(requestToken)) {
                        return;
                    }

                    if (sbData) {
                        popSharedSpecimenmodal(bioboxName, samples, bioId, requestToken);
                    } else {
                        console.log(`Box ID ${boxId} not found in 'sb'.`);
                    }
                })
                .catch((error) => {
                    console.error("Error fetching 'sb' data:", error);
                });

            fetchSeatDataFromDB("rlt", boxId)
                .then((rltData) => {
                    if (!isCurrentSharedModalRequest(requestToken)) {
                        return;
                    }

                    if (rltData) {
                        popSharedRLTmodal(bioboxName, samples, bioId, requestToken);
                    } else {
                        console.log(`Box ID ${boxId} not found in 'rlt'.`);
                    }
                })
                .catch((error) => {
                    console.error("Error fetching 'rlt' data:", error);
                });

            fetchSeatDataFromDB("pcb", boxId)
                .then((pcbData) => {
                    if (!isCurrentSharedModalRequest(requestToken)) {
                        return;
                    }

                    if (pcbData) {
                        popSharedPCmodal(bioboxName, samples, bioId, requestToken);
                    } else {
                        console.log(`Box ID ${boxId} not found in 'pcb'.`);
                    }
                })
                .catch((error) => {
                    console.error("Error fetching 'pcb' data:", error);
                });
        })
        .catch((error) => {
            console.error("Error fetching box ID from 'bn':", error);
        });
}

function popSharedBloodmodal(bioboxName, samples, bioId, requestToken) {
    if (!isCurrentSharedModalRequest(requestToken)) {
        return;
    }

    showGridModalLoading("sharedBloodModal", "shared-box", "cursharedBloodBox", "Blood box");

    fetchSeatDataFromDB("bb").then((seatData) => {
        if (!isCurrentSharedModalRequest(requestToken)) {
            return;
        }

        populateBSeats("shared-box", seatData, bioId);
    });

    function fetchSeatDataFromDB(nodeName) {
        return new Promise((resolve, reject) => {
            let dbRef = db.ref(nodeName);
            dbRef
                .once("value")
                .then((snapshot) => {
                    let seatData = snapshot.val();
                    resolve(seatData);
                })
                .catch((error) => {
                    console.error("Error fetching seat data:", error);
                    reject(error);
                });
        });
    }
    function showGridModalLoading(modalId, containerClass, titleId, loadingLabel) {
        const title = document.getElementById(titleId);
        const container = document.querySelector(`#${modalId} .${containerClass}`);

        if (title) {
            title.textContent = `${loadingLabel} loading...`;
        }

        if (container) {
            container.innerHTML = `
            <div class="grid-loading-state" aria-live="polite">
              <div class="spinner-border text-primary" role="status" aria-hidden="true"></div>
              <span>Loading ${loadingLabel.toLowerCase()} layout...</span>
            </div>
          `;
        }

        $(`#${modalId}`).modal("show");
    }
    function populateBSeats(containerClass, seatData, bioId) {
        let container = document.querySelector(`.${containerClass}`);
        if (!container) {
            return;
        }

        container.innerHTML = "";

        const rows = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
        const cols = 10;

        let gridSamples = [];
        gridSamples = samples.split(",");
        let activeBoxEntry = [];
        let box_id = [];
        db.ref(`bn/${bioId}`)
            .once("value")
            .then((snapshot) => {
                if (!isCurrentSharedModalRequest(requestToken)) {
                    return;
                }

                if (snapshot.exists()) {
                    const boxIDs = snapshot.val();
                    const boxes = [];
                    Object.keys(boxIDs).forEach((box_type) => {
                        const box_typeData = boxIDs[box_type];
                        Object.keys(box_typeData).forEach((box_id) => {
                            boxes.push([box_id, box_typeData[box_id]]);
                        });
                    });
                    bioInfo = boxes.find(([bio_id, boxData]) => bio_id === bioboxName);
                    const [id, boxData] = bioInfo;

                    box_id = id;

                    activeBoxEntry = Object.entries(seatData).find(([boxid, data]) => boxid === box_id);

                    if (!activeBoxEntry) {
                        console.log("No active box found.");
                        return;
                    }
                    const [boxid, filteredSeats] = activeBoxEntry;
                    let boxName = [];

                    const indexedSeats = filteredSeats;

                    db.ref(`bn/${bioId}/bb/${boxid}`)
                        .once("value")
                        .then((snapshot) => {
                            if (!isCurrentSharedModalRequest(requestToken)) {
                                return;
                            }

                            if (snapshot.exists()) {
                                boxName = snapshot.val();
                                document.getElementById("cursharedBloodBox").textContent = boxName;
                            } else {
                                console.log("No box found with ID " + boxid);
                            }
                            if (!indexedSeats) {
                                console.log("No indexed seats available in the active box.");
                                return;
                            }

                            container.innerHTML = "";

                            for (let row = 0; row < rows.length; row++) {
                                for (let col = 1; col <= cols; col++) {
                                    const labelName = `label_B${rows[row]}${col}`;
                                    const index = getColumnMajorIndex(row, col, rows.length);
                                    const seatID = getSeatLabel(index);

                                    const seat = indexedSeats[index];

                                    if (seat) {
                                        container.insertAdjacentHTML("beforeend", `<input type="checkbox" name="seats" id="${seatID}" />` + `<label for="${seatID}" class="viewSeat" id="${labelName}">${labelName}</label>`);

                                        let labelElement = document.getElementById(labelName);
                                        if (labelElement) {
                                            if (seat.bioBankId !== "") {
                                                labelElement.innerHTML = `${seat.bioBankId || ""}<br>${seat.sampleType || ""}`;
                                                labelElement.style.fontWeight = "bolder";
                                                labelElement.style.fontSize = "9px";
                                                labelElement.style.textAlign = "center";
                                                labelElement.style.color = "white";
                                            } else if (seat.bioBankId === "") {
                                                labelElement.innerHTML = `${"-"}<br>`;
                                                labelElement.style.color = "rgb(143, 218, 187)";
                                                labelElement.style.textAlign = "center";
                                            }

                                            if (seat.status === "o") {
                                                labelElement.style.background = "rgb(129, 129, 192)";
                                            } else if (seat.status === "s") {
                                                labelElement.style.background = "rgb(180, 180, 180)";
                                            } else if (seat.status === "ps") {
                                                labelElement.style.background = "rgb(193, 154, 107)";
                                            } else if (seat.status === "e") {
                                                labelElement.style.background = "rgb(143, 218, 187)";
                                                labelElement.style.paddingTop = "6px";
                                            }

                                            if (gridSamples.includes(seatID)) {
                                                labelElement.style.background = "#4d6335";
                                            }
                                        }
                                    }
                                }
                                container.insertAdjacentHTML("beforeend", "<br/>");
                            }
                        })

                        .catch((error) => {
                            console.error("Error fetching box name for ID " + boxid + ": ", error);
                        });
                } else {
                    console.log("No boxes found in the database.");
                }
            })
            .catch((error) => {
                console.error("Error fetching box names:", error);
            });
    }
}

function popSharedSpecimenmodal(bioboxName, samples, bioId, requestToken) {
    if (!isCurrentSharedModalRequest(requestToken)) {
        return;
    }

    showGridModalLoading("sharedSpecimenModal", "shared-s-box", "cursharedSpecimenBox", "Specimen box");
    fetchSeatDataFromDB("sb").then((seatData) => {
        if (!isCurrentSharedModalRequest(requestToken)) {
            return;
        }

        populateSSeats("shared-s-box", seatData, bioId);
    });

    function fetchSeatDataFromDB(nodeName) {
        return new Promise((resolve, reject) => {
            let dbRef = db.ref(nodeName);
            dbRef
                .once("value")
                .then((snapshot) => {
                    let seatData = snapshot.val();
                    resolve(seatData);
                })
                .catch((error) => {
                    console.error("Error fetching seat data:", error);
                    reject(error);
                });
        });
    }

    function populateSSeats(containerClass, seatData, bioId) {
        let container = document.querySelector(`.${containerClass}`);
        if (!container) {
            return;
        }

        container.innerHTML = "";

        const rows = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
        const cols = 10;

        const gridSamples = samples;

        let activeBoxEntry = [];
        let box_id = [];
        db.ref(`bn/${bioId}`)
            .once("value")
            .then((snapshot) => {
                if (!isCurrentSharedModalRequest(requestToken)) {
                    return;
                }

                if (snapshot.exists()) {
                    const boxIDs = snapshot.val();
                    const boxes = [];
                    Object.keys(boxIDs).forEach((box_type) => {
                        const box_typeData = boxIDs[box_type];
                        Object.keys(box_typeData).forEach((box_id) => {
                            boxes.push([box_id, box_typeData[box_id]]);
                        });
                    });
                    bioInfo = boxes.find(([bio_id, boxData]) => bio_id === bioboxName);
                    const [id, boxData] = bioInfo;
                    box_id = id;

                    activeBoxEntry = Object.entries(seatData).find(([boxid, data]) => boxid === box_id);

                    if (!activeBoxEntry) {
                        console.log("No active box found.");
                        return;
                    }
                    const [boxid, filteredSeats] = activeBoxEntry;
                    let boxName = [];

                    const indexedSeats = filteredSeats;

                    db.ref(`bn/${bioId}/sb/${boxid}`)
                        .once("value")
                        .then((snapshot) => {
                            if (!isCurrentSharedModalRequest(requestToken)) {
                                return;
                            }

                            if (snapshot.exists()) {
                                boxName = snapshot.val();
                                document.getElementById("cursharedSpecimenBox").textContent = boxName;
                            } else {
                                console.log("No box found with ID " + boxid);
                            }
                            if (!indexedSeats) {
                                console.log("No indexed seats available in the active box.");
                                return;
                            }

                            container.innerHTML = "";

                            for (let row = 0; row < rows.length; row++) {
                                for (let col = 1; col <= cols; col++) {
                                    const labelName = `label_S${rows[row]}${col}`;
                                    const index = getColumnMajorIndex(row, col, rows.length);
                                    const seatID = getSeatLabel(index);

                                    const seat = indexedSeats[index];

                                    if (seat) {
                                        container.insertAdjacentHTML("beforeend", `<input type="checkbox" name="seats" id="${seatID}" />` + `<label for="${seatID}" class="viewSeat" id="${labelName}">${labelName}</label>`);

                                        let labelElement = document.getElementById(labelName);
                                        if (labelElement) {
                                            if (seat.bioBankId !== "") {
                                                labelElement.innerHTML = `${seat.bioBankId || ""}<br>${seat.sampleType || ""}`;
                                                labelElement.style.fontWeight = "bolder";
                                                labelElement.style.fontSize = "9px";
                                                labelElement.style.textAlign = "center";
                                                labelElement.style.color = "white";
                                            } else if (seat.bioBankId === "") {
                                                labelElement.innerHTML = `${"-"}<br>`;
                                                labelElement.style.color = "rgb(143, 218, 187)";
                                                labelElement.style.textAlign = "center";
                                            }

                                            if (seat.status === "o") {
                                                labelElement.style.background = "rgb(129, 129, 192)";
                                            } else if (seat.status === "s") {
                                                labelElement.style.background = "rgb(180, 180, 180)";
                                            } else if (seat.status === "ps") {
                                                labelElement.style.background = "rgb(193, 154, 107)";
                                            } else if (seat.status === "e") {
                                                labelElement.style.background = "rgb(143, 218, 187)";
                                                labelElement.style.paddingTop = "6px";
                                            }

                                            if (gridSamples.includes(seatID)) {
                                                labelElement.style.background = "#4d6335";
                                            }
                                        }
                                    }
                                }
                                container.insertAdjacentHTML("beforeend", "<br/>");
                            }
                        })

                        .catch((error) => {
                            console.error("Error fetching box name for ID " + boxid + ": ", error);
                        });
                } else {
                    console.log("No boxes found in the database.");
                }
            })
            .catch((error) => {
                console.error("Error fetching box names:", error);
            });
    }
}

function popSharedRLTmodal(bioboxName, samples, bioId, requestToken) {
    if (!isCurrentSharedModalRequest(requestToken)) {
        return;
    }

    showGridModalLoading("sharedRLTModal", "shared-r-box", "cursharedRLTBox", "RLT box");

    fetchSeatDataFromDB("rlt").then((seatData) => {
        if (!isCurrentSharedModalRequest(requestToken)) {
            return;
        }

        populateBSeats("shared-r-box", seatData, bioId);
    });

    function fetchSeatDataFromDB(nodeName) {
        return new Promise((resolve, reject) => {
            let dbRef = db.ref(nodeName);
            dbRef
                .once("value")
                .then((snapshot) => {
                    let seatData = snapshot.val();
                    resolve(seatData);
                })
                .catch((error) => {
                    console.error("Error fetching seat data:", error);
                    reject(error);
                });
        });
    }

    function populateBSeats(containerClass, seatData, bioId) {
        let container = document.querySelector(`.${containerClass}`);
        if (!container) {
            return;
        }

        container.innerHTML = "";

        const rows = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
        const cols = 10;

        let gridSamples = [];
        gridSamples = samples.split(",");
        let activeBoxEntry = [];
        let box_id = [];
        db.ref(`bn/${bioId}`)
            .once("value")
            .then((snapshot) => {
                if (!isCurrentSharedModalRequest(requestToken)) {
                    return;
                }

                if (snapshot.exists()) {
                    const boxIDs = snapshot.val();
                    const boxes = [];
                    Object.keys(boxIDs).forEach((box_type) => {
                        const box_typeData = boxIDs[box_type];
                        Object.keys(box_typeData).forEach((box_id) => {
                            boxes.push([box_id, box_typeData[box_id]]);
                        });
                    });
                    bioInfo = boxes.find(([bio_id, boxData]) => bio_id === bioboxName);
                    const [id, boxData] = bioInfo;

                    box_id = id;

                    activeBoxEntry = Object.entries(seatData).find(([boxid, data]) => boxid === box_id);

                    if (!activeBoxEntry) {
                        console.log("No active box found.");
                        return;
                    }
                    const [boxid, filteredSeats] = activeBoxEntry;
                    let boxName = [];

                    const indexedSeats = filteredSeats;

                    db.ref(`bn/${bioId}/rlt/${boxid}`)
                        .once("value")
                        .then((snapshot) => {
                            if (!isCurrentSharedModalRequest(requestToken)) {
                                return;
                            }

                            if (snapshot.exists()) {
                                boxName = snapshot.val();
                                document.getElementById("cursharedRLTBox").textContent = boxName;
                            } else {
                                console.log("No box found with ID " + boxid);
                            }
                            if (!indexedSeats) {
                                console.log("No indexed seats available in the active box.");
                                return;
                            }

                            container.innerHTML = "";

                            for (let row = 0; row < rows.length; row++) {
                                for (let col = 1; col <= cols; col++) {
                                    const labelName = `label_R${rows[row]}${col}`;
                                    const index = getColumnMajorIndex(row, col, rows.length);
                                    const seatID = getSeatLabel(index);

                                    const seat = indexedSeats[index];

                                    if (seat) {
                                        container.insertAdjacentHTML("beforeend", `<input type="checkbox" name="seats" id="${seatID}" />` + `<label for="${seatID}" class="viewSeat" id="${labelName}">${labelName}</label>`);

                                        let labelElement = document.getElementById(labelName);
                                        if (labelElement) {
                                            if (seat.bioBankId !== "") {
                                                labelElement.innerHTML = `${seat.bioBankId || ""}<br>${seat.sampleType || ""}`;
                                                labelElement.style.fontWeight = "bolder";
                                                labelElement.style.fontSize = "9px";
                                                labelElement.style.textAlign = "center";
                                                labelElement.style.color = "white";
                                            } else if (seat.bioBankId === "") {
                                                labelElement.innerHTML = `${"-"}<br>`;
                                                labelElement.style.color = "rgb(143, 218, 187)";
                                                labelElement.style.textAlign = "center";
                                            }

                                            if (seat.status === "o") {
                                                labelElement.style.background = "rgb(129, 129, 192)";
                                            } else if (seat.status === "s") {
                                                labelElement.style.background = "rgb(180, 180, 180)";
                                            } else if (seat.status === "ps") {
                                                labelElement.style.background = "rgb(193, 154, 107)";
                                            } else if (seat.status === "e") {
                                                labelElement.style.background = "rgb(143, 218, 187)";
                                                labelElement.style.paddingTop = "6px";
                                            }

                                            if (gridSamples.includes(seatID)) {
                                                labelElement.style.background = "#4d6335";
                                            }
                                        }
                                    }
                                }
                                container.insertAdjacentHTML("beforeend", "<br/>");
                            }
                        })

                        .catch((error) => {
                            console.error("Error fetching box name for ID " + boxid + ": ", error);
                        });
                } else {
                    console.log("No boxes found in the database.");
                }
            })
            .catch((error) => {
                console.error("Error fetching box names:", error);
            });
    }
}

function popSharedPCmodal(bioboxName, samples, bioId, requestToken) {
    if (!isCurrentSharedModalRequest(requestToken)) {
        return;
    }

    showGridModalLoading("sharedPCModal", "shared-p-box", "cursharedPCBox", "PC box");

    fetchSeatDataFromDB("pcb").then((seatData) => {
        if (!isCurrentSharedModalRequest(requestToken)) {
            return;
        }

        populateBSeats("shared-p-box", seatData, bioId);
    });

    function fetchSeatDataFromDB(nodeName) {
        return new Promise((resolve, reject) => {
            let dbRef = db.ref(nodeName);
            dbRef
                .once("value")
                .then((snapshot) => {
                    let seatData = snapshot.val();
                    resolve(seatData);
                })
                .catch((error) => {
                    console.error("Error fetching seat data:", error);
                    reject(error);
                });
        });
    }

    function populateBSeats(containerClass, seatData, bioId) {
        let container = document.querySelector(`.${containerClass}`);
        if (!container) {
            return;
        }

        container.innerHTML = "";

        const rows = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
        const cols = 10;

        let gridSamples = [];
        gridSamples = samples.split(",");
        let activeBoxEntry = [];
        let box_id = [];
        db.ref(`bn/${bioId}`)
            .once("value")
            .then((snapshot) => {
                if (!isCurrentSharedModalRequest(requestToken)) {
                    return;
                }

                if (snapshot.exists()) {
                    const boxIDs = snapshot.val();
                    const boxes = [];
                    Object.keys(boxIDs).forEach((box_type) => {
                        const box_typeData = boxIDs[box_type];
                        Object.keys(box_typeData).forEach((box_id) => {
                            boxes.push([box_id, box_typeData[box_id]]);
                        });
                    });
                    bioInfo = boxes.find(([bio_id, boxData]) => bio_id === bioboxName);
                    const [id, boxData] = bioInfo;

                    box_id = id;

                    activeBoxEntry = Object.entries(seatData).find(([boxid, data]) => boxid === box_id);

                    if (!activeBoxEntry) {
                        console.log("No active box found.");
                        return;
                    }
                    const [boxid, filteredSeats] = activeBoxEntry;
                    let boxName = [];

                    const indexedSeats = filteredSeats;

                    db.ref(`bn/${bioId}/pcb/${boxid}`)
                        .once("value")
                        .then((snapshot) => {
                            if (!isCurrentSharedModalRequest(requestToken)) {
                                return;
                            }

                            if (snapshot.exists()) {
                                boxName = snapshot.val();
                                document.getElementById("cursharedPCBox").textContent = boxName;
                            } else {
                                console.log("No box found with ID " + boxid);
                            }
                            if (!indexedSeats) {
                                console.log("No indexed seats available in the active box.");
                                return;
                            }

                            container.innerHTML = "";

                            for (let row = 0; row < rows.length; row++) {
                                for (let col = 1; col <= cols; col++) {
                                    const labelName = `label_P${rows[row]}${col}`;
                                    const index = getColumnMajorIndex(row, col, rows.length);
                                    const seatID = getSeatLabel(index);

                                    const seat = indexedSeats[index];

                                    if (seat) {
                                        container.insertAdjacentHTML("beforeend", `<input type="checkbox" name="seats" id="${seatID}" />` + `<label for="${seatID}" class="viewSeat" id="${labelName}">${labelName}</label>`);

                                        let labelElement = document.getElementById(labelName);
                                        if (labelElement) {
                                            if (seat.bioBankId !== "") {
                                                labelElement.innerHTML = `${seat.bioBankId || ""}<br>${seat.sampleType || ""}`;
                                                labelElement.style.fontWeight = "bolder";
                                                labelElement.style.fontSize = "9px";
                                                labelElement.style.textAlign = "center";
                                                labelElement.style.color = "white";
                                            } else if (seat.bioBankId === "") {
                                                labelElement.innerHTML = `${"-"}<br>`;
                                                labelElement.style.color = "rgb(143, 218, 187)";
                                                labelElement.style.textAlign = "center";
                                            }

                                            if (seat.status === "o") {
                                                labelElement.style.background = "rgb(129, 129, 192)";
                                            } else if (seat.status === "s") {
                                                labelElement.style.background = "rgb(180, 180, 180)";
                                            } else if (seat.status === "ps") {
                                                labelElement.style.background = "rgb(193, 154, 107)";
                                            } else if (seat.status === "e") {
                                                labelElement.style.background = "rgb(143, 218, 187)";
                                                labelElement.style.paddingTop = "6px";
                                            }

                                            if (gridSamples.includes(seatID)) {
                                                labelElement.style.background = "#4d6335";
                                            }
                                        }
                                    }
                                }
                                container.insertAdjacentHTML("beforeend", "<br/>");
                            }
                        })

                        .catch((error) => {
                            console.error("Error fetching box name for ID " + boxid + ": ", error);
                        });
                } else {
                    console.log("No boxes found in the database.");
                }
            })
            .catch((error) => {
                console.error("Error fetching box names:", error);
            });
    }
}

function retrieveOs(bioBankId) {
    db.ref(`Os/${bioBankId}`)
        .once("value")
        .then((snapshot) => {
            if (snapshot.exists()) {
                const outSourceData = snapshot.val();

                const container = document.querySelector(".card-shared-container");
                container.innerHTML = "";
                Object.keys(outSourceData).forEach((seqNum) => {
                    const seqData = outSourceData[seqNum];

                    const timestamps = Object.keys(seqData);

                    timestamps.forEach((timestamp) => {
                        const date = new Date(timestamp * 1000); // Multiply by 1000 if timestamp is in seconds
                        const istTimestamp = date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

                        const cardTemplate = `
              <div class="card-body row" style="justify-content: space-around;">
                <h5 class="card-title">${bioBankId}</h5>
                <p class="card-text">${istTimestamp}</p>
                <a href="#" class="btn btn-primary" onclick="viewShared('${bioBankId}', ${timestamp})">View</a>
              </div>
            `;
                        container.insertAdjacentHTML("beforeend", cardTemplate);
                    });
                });
            } else {
                console.log("No OutSource data found for this BioBank ID.");
                const container = document.querySelector(".card-shared-container");
                container.innerHTML = "<p>No OutSource data available.</p>";
            }
        })
        .catch((error) => {
            console.error("Error retrieving OutSource data:", error);
            alert("There was an error retrieving the OutSource information. Please try again.");
        });
}

function viewShared(bioBankId, timestamp) {
    document.getElementById("sharedCard").style.display = "none";
    document.getElementById("shareForm").style.display = "block";

    db.ref(`Os/${bioBankId}`)
        .once("value")
        .then((snapshot) => {
            if (snapshot.exists()) {
                const outSourceData = snapshot.val();

                Object.keys(outSourceData).forEach((seqNum) => {
                    const seqData = outSourceData[seqNum];

                    const latestData = seqData[timestamp];

                    displayOutsourceData(bioBankId, latestData); // Call your custom function to display data
                });
            } else {
                console.log("No OutSource data found for this BioBank ID.");
            }
        })
        .catch((error) => {
            console.error("Error retrieving OutSource data:", error);
            alert("There was an error retrieving the OutSource information. Please try again.");
        });
}

function shared_pages_display(mode, bioBankId, seq, boxName, timestampKey) {
    localStorage.setItem("sharedBox", boxName);

    var dataPath = `Os/${bioBankId}/${seq}/`;

    localStorage.setItem("bioid", bioBankId);
    localStorage.setItem("mode", mode);

    if (mode != "") {
        db.ref(dataPath)
            .once("value")
            .then((snapshot) => {
                if (snapshot.exists()) {
                    const data = snapshot.val();
                    sessionStorage.setItem("sharedData", JSON.stringify(data));
                    switch (mode) {
                        case "sharedView":
                            localStorage.setItem("selectedGrid", "");
                            window.location.href = `default.html?shared=true`;
                            break;

                        default:
                            console.error("Unknown mode:", mode);
                    }
                } else {
                    console.error("No data found at the specified path");
                }
            })
            .catch((error) => {
                console.error("Error fetching data:", error);
            });
    } else if (mode === "") {
        localStorage.setItem("selectedGrid", "");
        window.location.href = "default.html";
    } else if (mode === undefined) {
        const formElements = [...document.querySelectorAll("input, select, textarea")];
    }
}

function displayOutsourceData(bioBankId, data) {
    document.querySelector(`input[name="sharestatus"][value="${data.ossts}"]`).checked = true || "";
    document.getElementById("startInputOutsource").value = data.doe || "";
    document.getElementById("institute").value = data.dpt || "";
    document.getElementById("projectName").value = data.prj || "";
    document.getElementById("nopi").value = data.pip || ""; // Assuming 'pip' is project leader info
    document.getElementById("parSharedRemark").value = data.psr || "";
    const sharedSampleBox = document.getElementById("sharedSampleBox");
    sharedSampleBox.style.display = "block"; // Make sure it's visible
    sharedSampleBox.innerHTML = ""; // Clear previous content

    if (data.lbi) {
        Object.keys(data.lbi).forEach((childNode) => {
            const childData = data.lbi[childNode];

            if (childData) {
                const formattedSamples = childData;
                const childContent = `${childNode}: ${formattedSamples}`;
                const storedBnData = JSON.parse(localStorage.getItem("bnData"));
                const boxEntry = storedBnData.find((entry) => entry.id === childNode);
                const Boxname = boxEntry.name;
                const sampleButton = `
          <div class="row ml-1 mb-3">
            <label for="sharedSampleBox" class="col-sm-2 mb-1 col-form-label">${Boxname} Grid No.</label>
            <div class="col-sm-10 mt-2">
              <input type="button" class="form-control" value="${formattedSamples}" onclick="popSharedmodal('${childNode}', '${formattedSamples}', '${bioBankId}')">
            </div>
          </div>
        `;
                sharedSampleBox.insertAdjacentHTML("beforeend", sampleButton);
            } else {
                sharedSampleBox.insertAdjacentHTML("beforeend", `<p>${childNode}: ${childData}</p>`);
            }
        });
    } else {
        sharedSampleBox.innerHTML = "No samples available.";
    }

    if (document.querySelector("#radioPartial").checked) {
        document.querySelector("#partialSamples").style.display = "block";
    }
}

function goToTimestampCard() {
    document.getElementById("shareForm").style.display = "none";
    document.getElementById("sharedCard").style.display = "block";
}

function goToFollowCard() {
    try {
        document.getElementById("followForm").style.display = "none";
        document.getElementById("followUpCard").style.display = "block";
        retrieveFollowup(bioBankId);
    } catch (error) {
        console.error("Error displaying follow-up card:", error);
    }
}
let bnLocalS = [];

function fetchBnData() {
    let bnLocalS = [];

    return db
        .ref(`bn/`)
        .once("value")
        .then((snapshot) => {
            if (snapshot && snapshot.exists()) {
                const bnLocalS = [];
                const bnData = snapshot.val();
                Object.keys(bnData).forEach((bioId) => {
                    // bioId :OV, CV, EM, BR
                    const bioIdData = bnData[bioId];
                    Object.keys(bioIdData).forEach((key1) => {
                        // key1 : bb, sb, rlt, pcb
                        const value1 = bioIdData[key1];
                        Object.keys(value1).forEach((key2) => {
                            const value2 = value1[key2];
                            bnLocalS.push({ id: key2, name: value2 });
                        });
                    });
                });
                localStorage.setItem("bnData", JSON.stringify(bnLocalS));
            }
        })
        .catch((error) => {
            console.error("Error fetching data:", error);
        });
}

function showLoadingModal() {
    const loadingElement = document.getElementById("loading");

    if (loadingElement) {
        loadingElement.style.display = "flex";
    }
}

function hideLoadingModal() {
    const loadingElement = document.getElementById("loading");

    if (loadingElement) {
        loadingElement.style.display = "none";
    }
}

function searchLoadingModal() {
    document.getElementById("loading").style.display = "flex";
}

function updateTodoBadge(elementId) {
    const badge = document.getElementById(elementId);
    if (!badge) {
        console.log("Badge element not found for id:", elementId);
        return;
    }
    let total = 0,
        pendingEntriesCount = 0,
        pendingFollowUpsCount = 0;
    if (elementId === "todoBadge") {
        pendingEntriesCount = localStorage.getItem("pendingEntriesCount") && localStorage.getItem("pendingEntriesCount") !== "null" && localStorage.getItem("pendingEntriesCount") !== "undefined" ? parseInt(localStorage.getItem("pendingEntriesCount")) : 0;
        pendingFollowUpsCount = localStorage.getItem("pendingFollowUpsCount") && localStorage.getItem("pendingFollowUpsCount") !== "null" && localStorage.getItem("pendingFollowUpsCount") !== "undefined" ? parseInt(localStorage.getItem("pendingFollowUpsCount")) : 0;
        total = pendingEntriesCount + pendingFollowUpsCount;
    } else if (elementId === "pendingEntriesBadge") {
        pendingEntriesCount = localStorage.getItem("pendingEntriesCount") && localStorage.getItem("pendingEntriesCount") !== "null" && localStorage.getItem("pendingEntriesCount") !== "undefined" ? parseInt(localStorage.getItem("pendingEntriesCount")) : 0;
        total = pendingEntriesCount;
    } else if (elementId === "pendingFollowUpsBadge") {
        pendingFollowUpsCount = localStorage.getItem("pendingFollowUpsCount") && localStorage.getItem("pendingFollowUpsCount") !== "null" && localStorage.getItem("pendingFollowUpsCount") !== "undefined" ? parseInt(localStorage.getItem("pendingFollowUpsCount")) : 0;
        total = pendingFollowUpsCount;
    }
    badge.textContent = total;
    badge.style.display = total > 0 ? "inline-block" : "none";
}

function getGender(g) {
    g = g.toLowerCase();
    switch (g) {
        case "f":
            return "Female";
        case "m":
            return "Male";
        case "o":
            return "Other";
        case "t":
            return "Transgender";
        default:
            return "-";
    }
}

function getCancerType(ct) {
    switch (ct) {
        case "ovry":
            return "Ovarian Cancer";
        case "ceix":
            return "Cervical Cancer";
        case "endm":
            return "Endometrial Cancer";
        case "brst":
            return "Breast Cancer";
        case "hene":
            return "Head and Neck Cancer";
        case "lung":
            return "Lung Cancer";
        case "colo":
            return "Colorectal Cancer";
        case "rect":
            return "Rectal Cancer";
        case "esph":
            return "Esophageal Cancer";
        case "anal":
            return "Anal Cancer";
        case "gast":
            return "Gastric Cancer";
        default:
            return "-";
    }
}

function fetchPendingEntries() {
    let rowsPerPage = 5; // Default number of rows to display per page
    let currentPage = 1; // Track the current page
    let totalPages = 1; // Total number of pages
    let tableData = []; // Holds the data to be paginated
    const pendingEntriesTableBody = document.getElementById("pendingEntriesTableBody");

    const renderEmptyPendingEntries = () => {
        const paginationElement = document.getElementById("pEpage");

        if (pendingEntriesTableBody) {
            pendingEntriesTableBody.innerHTML = '<tr><td colspan="6" class="text-center">No pending entries</td></tr>';
        }

        if (paginationElement) {
            paginationElement.innerHTML = "";
        }
    };

    const pEntrySelect = document.getElementById("pEntry");
    if (!pEntrySelect) {
        console.warn('fetchPendingEntries: element with id="pEntry" not found; skipping listener and pagination setup.');
    }

    const currentTime = Date.now();

    db.ref("sef").once("value", (snapshot) => {
        if (snapshot && snapshot.exists()) {
            const allData = snapshot.val();
            window.patientData = allData;

            Object.keys(allData).forEach((cancer_type) => {
                const bioIdData = allData[cancer_type];
                Object.keys(bioIdData).forEach((bioBankId) => {
                    const sections = bioIdData[bioBankId];
                    Object.keys(sections).forEach((sectionKey) => {
                        const section = sections[sectionKey];
                        const timestamps = Object.keys(section);
                        let timestamp = Number(timestamps[0]) * 1000;
                        let newtimestamp = timestamps[timestamps.length - 1];

                        const dataEntry = section[newtimestamp];

                        const patient = dataEntry.ie || {};
                        const ct = patient.ct;
                        const differenceInMinutes = (currentTime - timestamp) / (60 * 1000);
                        const histResult =
                            ct === "brst" || ct === "endm" || ct === "colo" || ct === "rect" || ct === "anal" || ct === "esph"
                                ? dataEntry?.md?.pst === ""
                                : ct === "ceix" || ct === "ovry"
                                  ? !dataEntry?.md?.hasOwnProperty("pst")
                                  : ct === "hene"
                                    ? !dataEntry?.md?.hasOwnProperty("pst") && dataEntry?.md?.pt === ""
                                    : ct === "lung"
                                      ? dataEntry?.md?.pt === ""
                                      : ct === "gast"
                                        ? dataEntry?.md?.pt === "" && dataEntry?.md?.pst === ""
                                        : false;
                        const res = dataEntry && histResult && differenceInMinutes > SEVEN_DAYS_IN_MIN;
                        if (res) {
                            tableData.push({
                                bioBankId: bioBankId,
                                seq: sectionKey,
                                age: patient.ag || "-",
                                gender: getGender(patient.sx),
                                cancerType: getCancerType(ct),
                                ct: ct,
                                newtimestamp: newtimestamp,
                            });
                        }
                    });
                });
            });
        }
        totalPages = Math.ceil(tableData.length / rowsPerPage);
        localStorage.setItem("pendingEntriesCount", tableData.length);
        updateTodoBadge("pendingEntriesBadge");
        updateTodoBadge("todoBadge");

        if (!tableData.length) {
            renderEmptyPendingEntries();
            return;
        }

        displayPage(currentPage); // Display the first page when data is fetched
        setupPagination(); // Set up pagination controls
    });

    function displayPage(page) {
        const start = (page - 1) * rowsPerPage;
        const end = start + rowsPerPage;
        const paginatedData = tableData.slice(start, end);
        populateTable(paginatedData);
    }

    function setupPagination() {
        const paginationElement = document.getElementById("pEpage");
        if (paginationElement) paginationElement.innerHTML = "";
        if (!tableData.length) {
            return;
        }

        const prevLi = document.createElement("li");
        prevLi.className = `page-item${currentPage === 1 ? " disabled" : ""}`;
        prevLi.innerHTML = `<a class="page-link" href="#">Previous</a>`;
        prevLi.addEventListener("click", () => {
            if (currentPage > 1) {
                currentPage--;
                displayPage(currentPage);
                setupPagination();
            }
        });
        if (paginationElement) paginationElement.appendChild(prevLi);
        const firstPageLi = document.createElement("li");
        firstPageLi.className = `page-item${currentPage === 1 ? " active" : ""}`;
        firstPageLi.innerHTML = `<a class="page-link" href="#">1</a>`;
        firstPageLi.addEventListener("click", () => {
            currentPage = 1;
            displayPage(currentPage);
            setupPagination();
        });
        if (paginationElement) paginationElement.appendChild(firstPageLi);
        if (currentPage > 2) {
            const ellipsisLi = document.createElement("li");
            ellipsisLi.className = "page-item disabled";
            ellipsisLi.innerHTML = `<span class="page-link">...</span>`;
            if (paginationElement) paginationElement.appendChild(ellipsisLi);
        }
        const pageRange = 1;
        const startPage = Math.max(2, currentPage - pageRange);
        const endPage = Math.min(totalPages - 1, currentPage + pageRange); // End at totalPages - 1 because last page is handled separately
        for (let i = startPage; i <= endPage; i++) {
            const pageLi = document.createElement("li");
            pageLi.className = `page-item${i === currentPage ? " active" : ""}`;
            pageLi.innerHTML = `<a class="page-link" href="#">${i}</a>`;
            pageLi.addEventListener("click", () => {
                currentPage = i;
                displayPage(currentPage);
                setupPagination();
            });
            if (paginationElement) paginationElement.appendChild(pageLi);
        }
        if (currentPage + pageRange < totalPages - 1) {
            const ellipsisLi = document.createElement("li");
            ellipsisLi.className = "page-item disabled";
            ellipsisLi.innerHTML = `<span class="page-link">...</span>`;
            if (paginationElement) paginationElement.appendChild(ellipsisLi);
        }
        if (totalPages > 1) {
            const lastPageLi = document.createElement("li");
            lastPageLi.className = `page-item${currentPage === totalPages ? " active" : ""}`;
            lastPageLi.innerHTML = `<a class="page-link" href="#">${totalPages}</a>`;
            lastPageLi.addEventListener("click", () => {
                currentPage = totalPages;
                displayPage(currentPage);
                setupPagination();
            });
            if (paginationElement) paginationElement.appendChild(lastPageLi);
        }
        const nextLi = document.createElement("li");
        nextLi.className = `page-item${currentPage === totalPages ? " disabled" : ""}`;
        nextLi.innerHTML = `<a class="page-link" href="#">Next</a>`;
        nextLi.addEventListener("click", () => {
            if (currentPage < totalPages) {
                currentPage++;
                displayPage(currentPage);
                setupPagination();
            }
        });
        if (paginationElement) paginationElement.appendChild(nextLi);
    }

    function populateTable(data) {
        if (pendingEntriesTableBody) pendingEntriesTableBody.innerHTML = "";

        data.forEach((entry, index) => {
            const row = document.createElement("tr");
            row.classList.add("patientRow");

            const snoCell = document.createElement("th");
            snoCell.scope = "row";
            snoCell.className = "sno";
            snoCell.textContent = index + 1 + (currentPage - 1) * rowsPerPage;
            row.appendChild(snoCell);

            const bioBankIdCell = document.createElement("td");
            bioBankIdCell.className = "patientName";
            bioBankIdCell.textContent = entry.bioBankId;
            row.appendChild(bioBankIdCell);

            const ageCell = document.createElement("td");
            ageCell.className = "age";
            ageCell.textContent = entry.age;
            row.appendChild(ageCell);

            const genderCell = document.createElement("td");
            genderCell.className = "gender";
            genderCell.textContent = entry.gender;
            row.appendChild(genderCell);

            const cancerTypeCell = document.createElement("td");
            cancerTypeCell.className = "cancerType";
            cancerTypeCell.textContent = entry.cancerType;
            row.appendChild(cancerTypeCell);

            const actionCell = document.createElement("td");
            actionCell.className = "action";

            const editBtn = document.createElement("button");
            editBtn.classList.add("btn", "btn-primary", "btn-sm", "mr-2");
            editBtn.textContent = "Edit";
            editBtn.addEventListener("click", () => {
                const seq = entry.seq;
                const timestampKey = entry.newtimestamp;
                editPatient(entry.ct, entry.bioBankId, seq, timestampKey);
            });

            const viewPendingFormBtn = document.createElement("button");
            viewPendingFormBtn.classList.add("btn", "btn-info", "btn-sm", "mr-2");
            viewPendingFormBtn.textContent = "View";
            viewPendingFormBtn.addEventListener("click", () => {
                const seq = entry.seq;
                const timestampKey = entry.newtimestamp;
                viewPendingForm(entry.ct, entry.bioBankId, seq, timestampKey);
            });

            actionCell.appendChild(editBtn);
            actionCell.appendChild(viewPendingFormBtn);
            row.appendChild(actionCell);
            if (pendingEntriesTableBody) pendingEntriesTableBody.appendChild(row);
        });
    }
    if (pEntrySelect) {
        pEntrySelect.addEventListener("change", function () {
            rowsPerPage = parseInt(this.value, 10);
            totalPages = Math.ceil(tableData.length / rowsPerPage);
            currentPage = 1; // Reset to the first page after changing the rows per page
            displayPage(currentPage);
            setupPagination();
        });
    } else {
        console.warn('fetchPendingEntries: element with id="pEntry" not found; skipping rows per page change listener.');
    }
}

function viewPendingForm(cancer_type, bioBankId, seq, timestampKey) {
    if (window.patientData[cancer_type]?.[bioBankId]) {
        handlePendingForm(cancer_type, bioBankId, seq, timestampKey);
    } else {
        console.error(`Patient data not found for bioBankId ${bioBankId}`);
    }
}

function handlePendingForm(cancer_type, bioBankId, seq, timestampKey) {
    const bioId = bioBankId?.slice(0, 2);
    const patientSeq = window.patientData[cancer_type]?.[bioBankId];
    if (patientSeq && patientSeq[seq] && patientSeq[seq][timestampKey]) {
        const timestampData = patientSeq[seq][timestampKey];
        let viewT = "PendingView";

        pages_display(viewT, cancer_type, bioBankId, seq, timestampKey);
    } else {
        console.error(`Sequence ${seq} or timestampKey ${timestampKey} not found for patient ${bioBankId}`);
    }
}

function editPatient(cancer_type, bioBankId, seq, timestampKey) {
    const bioId = bioBankId?.slice(0, 2);
    if (!window.patientData[cancer_type]?.[bioBankId]) {
        fetchPatientData(bioBankId)
            .then(() => {
                handleEditPatientData(cancer_type, bioBankId, seq, timestampKey);
            })
            .catch((error) => {
                console.error("Error fetching patient data:", error);
            });
    } else {
        handleEditPatientData(cancer_type, bioBankId, seq, timestampKey);
    }
}

function handleEditPatientData(cancer_type, bioBankId, seq, timestampKey) {
    const bioId = bioBankId?.slice(0, 2);
    const patientSeq = window.patientData[cancer_type]?.[bioBankId];
    if (patientSeq && patientSeq[seq] && patientSeq[seq][timestampKey]) {
        const timestampData = patientSeq[seq][timestampKey];
        let editT = "PendingEdit";

        let user = sessionStorage.getItem("userName");

        let act = {
            mode: "e",
            user: user,
        };

        let refPath = `act/${cancer_type}/${bioBankId}/${seq}`;

        db.ref(refPath)
            .once("value")
            .then((snapshot) => {
                if (snapshot.exists()) {
                    let data = snapshot.val();

                    if (data.mode === "e" && data.user !== user) {
                        alert(`This form is being edited by ${data.user} .Please try after sometime...`);
                    } else {
                        db.ref(refPath)
                            .set(act)
                            .then(() => {
                                pages_display(editT, cancer_type, bioBankId, seq, timestampKey);
                            })
                            .catch((error) => {
                                console.error("Error setting new act: ", error);
                            });
                    }
                } else {
                    db.ref(refPath)
                        .set(act)
                        .then(() => {
                            pages_display(editT, cancer_type, bioBankId, seq, timestampKey);
                        })
                        .catch((error) => {
                            console.error("Error setting new act: ", error);
                        });
                }
            })
            .catch((error) => {
                console.error("Error checking path in Firebase: ", error);
            });
    } else {
        console.error(`Sequence ${seq} or timestampKey ${timestampKey} not found for patient ${bioBankId}`);
    }
}

function fetchPendingFollowUps() {
    const todayTimestamp = new Date().getTime();

    let rowsPerFPage = 5;
    let currentFPage = 1;
    let totalFPages = 1;

    const allPatientData = [];
    const promises = [];
    const selectEntries = document.getElementById("pfollow");
    if (selectEntries) {
        selectEntries.addEventListener("change", (event) => {
            rowsPerFPage = parseInt(event.target.value);
            totalFPages = Math.ceil(allPatientData.length / rowsPerFPage);
            currentFPage = 1;
            displayPage();
        });
    }

    const updatePagination = () => {
        const paginationList = document.getElementById("pFpage");
        if (paginationList) paginationList.innerHTML = "";

        if (!allPatientData.length) {
            return;
        }

        const prevLi = document.createElement("li");
        prevLi.className = "page-item" + (currentFPage === 1 ? " disabled" : "");
        prevLi.innerHTML = `<a class="page-link" href="#">Previous</a>`;
        prevLi.addEventListener("click", () => {
            if (currentFPage > 1) {
                currentFPage--;
                displayPage();
            }
        });
        if (paginationList) paginationList.appendChild(prevLi);
        const pageRange = 2;
        const startPage = Math.max(1, currentFPage - pageRange);
        const endPage = Math.min(totalFPages, currentFPage + pageRange);
        if (startPage > 1) {
            const firstPageLi = document.createElement("li");
            firstPageLi.className = "page-item" + (1 === currentFPage ? " active" : "");
            firstPageLi.innerHTML = `<a class="page-link" href="#">1</a>`;
            firstPageLi.addEventListener("click", () => {
                currentFPage = 1;
                displayPage();
            });
            if (paginationList) paginationList.appendChild(firstPageLi);

            if (startPage > 2) {
                const ellipsisLi = document.createElement("li");
                ellipsisLi.className = "page-item disabled";
                ellipsisLi.innerHTML = `<span class="page-link">...</span>`;
                if (paginationList) paginationList.appendChild(ellipsisLi);
            }
        }
        for (let i = startPage; i <= endPage; i++) {
            const pageLi = document.createElement("li");
            pageLi.className = "page-item" + (i === currentFPage ? " active" : "");
            pageLi.innerHTML = `<a class="page-link" href="#">${i}</a>`;
            pageLi.addEventListener("click", () => {
                currentFPage = i;
                displayPage();
            });
            if (paginationList) paginationList.appendChild(pageLi);
        }
        if (endPage < totalFPages) {
            if (endPage < totalFPages - 1) {
                const ellipsisLi = document.createElement("li");
                ellipsisLi.className = "page-item disabled";
                ellipsisLi.innerHTML = `<span class="page-link">...</span>`;
                if (paginationList) paginationList.appendChild(ellipsisLi);
            }

            const lastPageLi = document.createElement("li");
            lastPageLi.className = "page-item" + (totalFPages === currentFPage ? " active" : "");
            lastPageLi.innerHTML = `<a class="page-link" href="#">${totalFPages}</a>`;
            lastPageLi.addEventListener("click", () => {
                currentFPage = totalFPages;
                displayPage();
            });
            if (paginationList) paginationList.appendChild(lastPageLi);
        }

        const nextLi = document.createElement("li");
        nextLi.className = "page-item" + (currentFPage === totalFPages ? " disabled" : "");
        nextLi.innerHTML = `<a class="page-link" href="#">Next</a>`;
        nextLi.addEventListener("click", () => {
            if (currentFPage < totalFPages) {
                currentFPage++;
                displayPage();
            }
        });
        if (paginationList) paginationList.appendChild(nextLi);
    };

    const displayPage = () => {
        const patientList2 = document.getElementById("patientList2");
        if (patientList2) patientList2.innerHTML = "";

        if (!allPatientData.length) {
            if (patientList2) {
                patientList2.innerHTML = `
          <table class="table table-striped table-bordered">
            <thead>
              <tr>
                <th scope="col">S.No</th>
                <th scope="col">Bio Bank ID</th>
                <th scope="col">Age</th>
                <th scope="col">Gender</th>
                <th scope="col">Type of Cancer</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colspan="6" class="text-center py-4">No pending follow-ups</td>
              </tr>
            </tbody>
          </table>
        `;
            }

            updatePagination();
            return;
        }

        const start = (currentFPage - 1) * rowsPerFPage;
        const end = start + rowsPerFPage;
        const currentFPageData = allPatientData.slice(start, end);

        const table = document.createElement("table");
        table.classList.add("table", "table-striped", "table-bordered");

        const thead = document.createElement("thead");
        thead.innerHTML = `
      <tr>
        <th scope="col">S.No</th>
        <th scope="col">Bio Bank ID</th>
        <th scope="col">Age</th>
        <th scope="col">Gender</th>
        <th scope="col">Type of Cancer</th>
        <!-- <th scope="col">Grade of Cancer</th> -->
        <th scope="col">Action</th>
      </tr>
    `;

        const tbody = document.createElement("tbody");

        if (currentFPageData.length > 0) {
            currentFPageData.forEach((patient, index) => {
                const row = document.createElement("tr");
                row.innerHTML = `
          <th scope="row">${start + index + 1}</th> 
          <td>${patient.biobankID || "-"}</td>
          <td>${patient.age}</td>
          <td>${patient.gender}</td>
          <td>${patient.type_of_cancer}</td>
          <!-- <td>${patient.grade_of_cancer}</td> -->
        `;

                const modCell = document.createElement("td");
                const entryBtn = document.createElement("button");
                entryBtn.classList.add("btn", "btn-primary", "btn-sm", "mr-2");
                entryBtn.textContent = "Follow-Up";
                entryBtn.addEventListener("click", () => {
                    const entry = "EditFollowUps";
                    pages_display(entry, patient.ct, patient.biobankID, patient.latestSeqNum, patient.latestTimestamp);
                });

                const viewBtn = document.createElement("button");
                viewBtn.classList.add("btn", "btn-info", "btn-sm");
                viewBtn.textContent = "View";
                viewBtn.addEventListener("click", () => {
                    const entry = "ViewFollowUp";
                    pages_display(entry, patient.ct, patient.biobankID, patient.latestSeqNum, patient.latestTimestamp);
                });

                modCell.appendChild(entryBtn);
                modCell.appendChild(viewBtn);
                row.appendChild(modCell);
                tbody.appendChild(row);
            });
        }

        table.appendChild(thead);
        table.appendChild(tbody);
        if (patientList2) patientList2.appendChild(table);

        updatePagination();
    };

    const seennBiobanks = [];
    db.ref("pfw")
        .once("value")
        .then((snapshot) => {
            const pfwData = snapshot.val() || {};
            const brKeys = Object.keys(pfwData) || [];
            let hasDueFollowUps = false;

            if (brKeys.length > 0) {
                const promises = brKeys.map((biobankID) => {
                    if (seennBiobanks.includes(biobankID)) {
                        return Promise.resolve(); // Skip if already processed
                    }
                    seennBiobanks.push(biobankID);
                    const bioId = biobankID?.slice(0, 2);
                    const timestamp = pfwData[biobankID];

                    if (timestamp < todayTimestamp) {
                        hasDueFollowUps = true;
                        return getLatestData(biobankID).then((latestSeq) => {
                            if (latestSeq) {
                                const latestSeqNum = latestSeq?.latestSeqNum;
                                const latestSeqNumData = latestSeq?.latestSeqNumData;
                                const cancer_type = latestSeqNumData.ct;
                                return db
                                    .ref(`sef/${cancer_type}/${biobankID}/${latestSeqNum}`)
                                    .orderByKey()
                                    .limitToLast(1)
                                    .once("value")
                                    .then((snapshot) => {
                                        const sefData = snapshot.val();

                                        if (sefData && typeof sefData === "object") {
                                            const timestamps = Object.keys(sefData);

                                            const latestTimestamp = Math.max(...timestamps.map((t) => parseInt(t)));
                                            const latestData = sefData[latestTimestamp];

                                            if (latestData) {
                                                const { ie, md } = latestData;

                                                const patientData = {
                                                    biobankID,
                                                    age: ie.ag || "-",
                                                    gender: getGender(ie.sx),
                                                    ct: ie.ct,
                                                    type_of_cancer: getCancerType(ie.ct),
                                                    stage_of_cancer: ie.stc || "-",
                                                    latestSeqNum,
                                                    latestTimestamp,
                                                };

                                                allPatientData.push(patientData);
                                            }
                                        }
                                    });
                            }
                            totalFPages = Math.ceil(allPatientData.length / rowsPerFPage);
                            displayPage();
                        });
                    }
                });
                Promise.all(promises).then(() => {
                    totalFPages = Math.ceil(allPatientData.length / rowsPerFPage);

                    localStorage.setItem("pendingFollowUpsCount", allPatientData.length);

                    updateTodoBadge("pendingFollowUpsBadge");
                    updateTodoBadge("todoBadge");

                    displayPage();
                });
            }

            if (!hasDueFollowUps) {
                totalFPages = 0;
                localStorage.setItem("pendingFollowUpsCount", 0);
                updateTodoBadge("pendingFollowUpsBadge");
                updateTodoBadge("todoBadge");
                displayPage();
            }
        });
}

function getLatestData(biobankID) {
    return db
        .ref(`Patients/${biobankID}`)
        .once("value")
        .then((snapshot) => {
            if (snapshot && snapshot.exists()) {
                let maxSeqNum = null;
                let maxCancerType = null;
                let maxTimestamp = null;
                const biobankIdData = snapshot.val();
                Object.keys(biobankIdData).forEach((cancer_type) => {
                    const bioBankCancerData = biobankIdData[cancer_type];
                    Object.keys(bioBankCancerData).forEach((seqNum) => {
                        const patientData = bioBankCancerData[seqNum];
                        if (patientData && patientData.ts && patientData.ts > maxTimestamp) {
                            maxTimestamp = patientData.ts;
                            maxSeqNum = seqNum;
                            maxCancerType = cancer_type;
                        }
                    });
                });
                if (maxSeqNum && maxCancerType) {
                    const latestSeqNumData = biobankIdData[maxCancerType][maxSeqNum];
                    const latestSeqNum = maxSeqNum;
                    return { latestSeqNum, latestSeqNumData };
                } else {
                    return null;
                }
            } else {
                return null;
            }
        });
}

function toggleFollowup() {
    if ($("#radioOther").is(":checked")) {
        $("#otherText").show();
    } else {
        $("#otherText").hide();
    }
    if ($("#radioRecurrence").is(":checked")) {
        $("#recurID").show();
    } else {
        $("#recurID").hide();
    }
    if ($("#radioLost").is(":checked")) {
        $("#lostFollowUpID").show();
    } else {
        $("#lostFollowUpID").hide();
    }
    if ($("#radioMetastasis").is(":checked")) {
        $("#mFollowUpID").show();
    } else {
        $("#mFollowUpID").hide();
    }
    if ($("#radioDiseasePro").is(":checked")) {
        $("#proDisID").show();
        $("#pmr").show();
    } else {
        $("#proDisID").hide();
        $("#pmr").hide();
    }
}

function toggleDeathDate() {
    if ($("#radioDead").is(":checked")) {
        $("#deathDateContainer").show();
    } else {
        $("#deathDateContainer").hide();
    }
}

// Head and Neck Cancer
function doctor_hene() {
    if ($("#surgeonName_hene").val() === "Other") {
        $("#otherDr_hene").show().prop("disabled", false);
    } else {
        $("#otherDr_hene").hide().prop("disabled", true).val("");
    }
}
function doctor_lung() {
    if ($("#surgeonName_lung").val() === "Other") {
        $("#otherDr_lung").show().prop("disabled", false);
    } else {
        $("#otherDr_lung").hide().prop("disabled", true).val("");
    }
}
// Breast Cancer
function familyHabitToggle() {
    if ($("#familyHistoryCancer1").is(":checked")) {
        $("#relation_Cancer").show();
    } else {
        $("#relation_Cancer").hide();
        $("#familyRelation").val("");
        $("#familyCancerType").val("");
    }
}
// Head and Neck Cancer
function familyHabitToggle_hene() {
    if ($("#familyHistoryCancer1_hene").is(":checked")) {
        $("#relation_Cancer_hene").show();
    } else {
        $("#relation_Cancer_hene").hide();
        $("#familyRelation_hene").val("");
        $("#familyCancerType_hene").val("");
    }
}

// Ovary Cancer
function familyHabitToggle_ovry() {
    if ($("#familyHistoryCancer1_ovry").is(":checked")) {
        $("#relation_Cancer_ovry").show();
    } else {
        $("#relation_Cancer_ovry").hide();
        $("#familyRelation_ovry").val("");
        $("#familyCancerType_ovry").val("");
    }
}

// Endometrium Cancer
function RadioHisOfCToggle_endm() {
    if ($("#HisOfC1_endm").is(":checked")) {
        $("#ttt_endm").show();
    } else {
        $("#ttt_endm").hide();
        $("#typ_endm").val("");
        $("#treatment_endm").val("");
    }
}

// Endometrium Cancer
function familyHabitToggle_endm() {
    if ($("#familyHistoryCancer1_endm").is(":checked")) {
        $("#relation_Cancer_endm").show();
    } else {
        $("#relation_Cancer_endm").hide();
        $("#familyRelation_endm").val("");
        $("#familyCancerType_endm").val("");
    }
}

// Cervix Cancer
function familyHabitToggle_ceix() {
    if ($("#familyHistoryCancer1_ceix").is(":checked")) {
        $("#relation_Cancer_ceix").show();
    } else {
        $("#relation_Cancer_ceix").hide();
        $("#familyRelation_ceix").val("");
        $("#familyCancerType_ceix").val("");
    }
}

// Breast Cancer
function ExistComorbidity() {
    if ($("#ECH1").is(":checked")) {
        $("#cvSym").show();
    } else {
        $("#cvSym").hide();
        const dropdownContainer = document.getElementsByClassName("cmd");
        Array.from(dropdownContainer).forEach((container) => {
            container.innerHTML = "";
        });
    }
}

// Head and Neck Cancer
function ExistComorbidity_hene() {
    if ($("#ECH1_hene").is(":checked")) {
        $("#cvSym_hene").show();
    } else {
        $("#cvSym_hene").hide();
        const dropdownContainer = document.getElementsByClassName("cmd_hene");
        Array.from(dropdownContainer).forEach((container) => {
            container.innerHTML = "";
        });
    }
}

// Cervix Cancer
function ExistComorbidity_ceix() {
    if ($("#ECH1_ceix").is(":checked")) {
        $("#cvSym_ceix").show();
    } else {
        $("#cvSym_ceix").hide();
        const dropdownContainer = document.getElementsByClassName("cmd_ceix");
        Array.from(dropdownContainer).forEach((container) => {
            container.innerHTML = "";
        });
    }
}

// Endometrium Cancer
function ExistComorbidity_endm() {
    if ($("#ECH1_endm").is(":checked")) {
        $("#cvSym_endm").show();
    } else {
        $("#cvSym_endm").hide();
        const dropdownContainer = document.getElementsByClassName("cmd_endm");
        Array.from(dropdownContainer).forEach((container) => {
            container.remove();
        });
    }
}

// Ovary Cancer
function ExistComorbidity_ovry() {
    if ($("#ECH1_ovry").is(":checked")) {
        $("#cvSym_ovry").show();
    } else {
        $("#cvSym_ovry").hide();
        const dropdownContainer = document.getElementsByClassName("cmd_ovry");
        Array.from(dropdownContainer).forEach((container) => {
            container.innerHTML = "";
        });
    }
}

// Breast Cancer
function IHCMarker() {
    if ($("#IHC_yes").is(":checked")) {
        $("#ihcDescr").show();
    } else {
        $("#ihcDescr").hide();
        $("#IHC_Description").val("");
    }
}

// Head and Neck Cancer
function IHCMarker_hene() {
    if ($("#IHC_yes_hene").is(":checked")) {
        $("#ihcDescr_hene").show();
    } else {
        $("#ihcDescr_hene").hide();
        $("#IHC_Description_hene").val("");
    }
}

// Ovary Cancer
function IHCMarker_ovry() {
    if ($("#IHC_yes_ovry").is(":checked")) {
        $("#ihcDescr_ovry").show();
    } else {
        $("#ihcDescr_ovry").hide();
        $("#IHC_Description_ovry").val("");
    }
}

// Endometrium Cancer
function IHCMarker_endm() {
    if ($("#IHC_yes_endm").is(":checked")) {
        $("#ihcDescr_endm").show();
    } else {
        $("#ihcDescr_endm").hide();
        $("#IHC_Description_endm").val("");
    }
}

// Cervix Cancer
function IHCMarker_ceix() {
    if ($("#IHC_yes_ceix").is(":checked")) {
        $("#ihcDescr_ceix").show();
    } else {
        $("#ihcDescr_ceix").hide();
        $("#IHC_Description_ceix").val("");
    }
}

// Breast Cancer
function GeneticT() {
    if ($("#gt_yes").is(":checked")) {
        $("#dt_Desc").show();
        $("#gtrs").show();
    } else {
        $("#dt_Desc").hide();
        $("#gtrs").hide();
        $("#gtr").val("");
        $("#GT_Description").val("");
    }
}

// Head and Neck Cancer
function GeneticT_hene() {
    if ($("#gt_yes_hene").is(":checked")) {
        $("#dt_Desc_hene").show();
        $("#gtrs_hene").show();
    } else {
        $("#dt_Desc_hene").hide();
        $("#gtrs_hene").hide();
        $("#gtr_hene").val("");
        $("#GT_Description_hene").val("");
    }
}

// Endometrium Cancer
function GeneticT_endm() {
    if ($("#gt_yes_endm").is(":checked")) {
        $("#dt_Desc_endm").show();
        $("#gtrs_endm").show();
    } else {
        $("#dt_Desc_endm").hide();
        $("#gtrs_endm").hide();
        $("#gtr_endm").val("");
        $("#GT_Description_endm").val("");
    }
}

// Ovary Cancer
function GeneticT_ovry() {
    if ($("#gt_yes_ovry").is(":checked")) {
        $("#dt_Desc_ovry").show();
        $("#gtrs_ovry").show();
        $("#HRD_ovry").show();
        $("#BRCA_NGS_ovry").show();
    } else {
        $("#dt_Desc_ovry").hide();
        $("#gtrs_ovry").hide();
        $("#HRD_ovry").hide();
        $("#BRCA_NGS_ovry").hide();
        $("#gtr_ovry").val("");
        $("#gtrPositiveType_ovry").val("");
        $("#gtrPositiveTypeContainer_ovry").hide();
        $("#hrd_ovry").val("");
        $("#brca_ngs_ovry").val("");
        $("#GT_Description_ovry").val("");
    }
}

function toggleGeneticTestingResultType_ovry() {
    if ($("#gtr_ovry").val() === "pos") {
        $("#gtrPositiveTypeContainer_ovry").show();
    } else {
        $("#gtrPositiveTypeContainer_ovry").hide();
        $("#gtrPositiveType_ovry").val("");
    }
}

// Cervix Cancer
function GeneticT_ceix() {
    if ($("#gt_yes_ceix").is(":checked")) {
        $("#dt_Desc_ceix").show();
        $("#gtrs_ceix").show();
    } else {
        $("#dt_Desc_ceix").hide();
        $("#gtrs_ceix").hide();
        $("#gtr_ceix").val("");
        $("#GT_Description_ceix").val("");
    }
}

function mInv_endm() {
    if ($("#mInv_outer_endm").is(":checked") || $("#mInv_inner_endm").is(":checked")) {
        $("#depthMyometrialInv_endm").show();
        $("#percentageMyometrialInv_endm").show();
    } else {
        $("#depthMyometrialInv_endm").hide();
        $("#percentageMyometrialInv_endm").hide();
        $("#depthMyometrialInv_endm").val("");
        $("#percentageMyometrialInv_endm").val("");
    }
}

// Breast Cancer
function NactYes() {
    if ($("#NACTYes").is(":checked")) {
        $("#nactDC").show();
        $("#nactDLC").show();
        $("#nactTE").show();
    } else {
        $("#nactDC").hide();
        $("#nactDLC").hide();
        $("#nactTE").hide();
        $("#NACT_cycle").val("");
        $("#NACT_cycle_D").val("");
    }
}

// Cervix Cancer
function NactYes_ceix() {
    if ($("#NACTYes_ceix").is(":checked")) {
        $("#nactDC_ceix").show();
        $("#nactDLC_ceix").show();
    } else {
        $("#nactDC_ceix").hide();
        $("#nactDLC_ceix").hide();
        $("#NACT_cycle_ceix").val("");
        $("#NACT_cycle_D_ceix").val("");
    }
}

// Ovary Cancer
function NactYes_ovry() {
    if ($("#NACTYes_ovry").is(":checked")) {
        $("#nactDC_ovry").show();
        $("#nactDLC_ovry").show();
        $("#nactCRS_ovry").show();
    } else {
        $("#nactDC_ovry").hide();
        $("#nactDLC_ovry").hide();
        $("#nactCRS_ovry").hide();
        $("#NACT_cycle_ovry").val("");
        $("#NACT_cycle_D_ovry").val("");
    }
}

// Endometrium Cancer
function NactYes_endm() {
    if ($("#NACTYes_endm").is(":checked")) {
        $("#nactDC_endm").show();
        $("#nactDLC_endm").show();
    } else {
        $("#nactDC_endm").hide();
        $("#nactDLC_endm").hide();
        $("#NACT_cycle_endm").val("");
        $("#NACT_cycle_D_endm").val("");
    }
}
function NartYes_hene() {
    if ($("#NARTYes_hene").is(":checked")) {
        $("#nartDC_hene").show();
        $("#nartDF_hene").show();
        $("#nartDT_hene").show();
        $("#nartDLC_hene").show();
    } else {
        $("#nartDC_hene").hide();
        $("#nartDF_hene").hide();
        $("#nartDT_hene").hide();
        $("#nartDLC_hene").hide();

        $("#NART_cycle_D_hene").val("");
        $("#NART_cycle_T_hene").val("");
        // $("#NART_cycle_hene").val("");
        $("#NART_cycle_DC_hene").val("");
    }
}
NartYes_hene();
$('input[name="NART_hene"]').change(function () {
    NartYes_hene();
});
// Ceix Cancer - NART
function NartYes_ceix() {
    if ($("#NARTYes_ceix").is(":checked")) {
        $("#nartDC_ceix").show();
        $("#nartDF_ceix").show();
        $("#nartDT_ceix").show();
        $("#nartDLC_ceix").show();
    } else {
        $("#nartDC_ceix").hide();
        $("#nartDF_ceix").hide();
        $("#nartDT_ceix").hide();
        $("#nartDLC_ceix").hide();

        $("#NART_cycle_D_ceix").val("");
        $("#NART_cycle_T_ceix").val("");

        $("#NART_cycle_DC_ceix").val("");
    }
}

// Head and Neck Cancer
function NactYes_hene() {
    if ($("#NACTYes_hene").is(":checked")) {
        $("#nactDC_hene").show();
        $("#nactDLC_hene").show();
    } else {
        $("#nactDC_hene").hide();
        $("#nactDLC_hene").hide();

        $("#NACT_cycle_hene").val("");
        $("#NACT_cycle_D_hene").val("");
    }
}

// Lung Cancer
function NactYes_lung() {
    if ($("#NACTYes_lung").is(":checked")) {
        $("#nactDC_lung").show();
        $("#nactDLC_lung").show();
        $("#nactTE_lung").show();
    } else {
        $("#nactDC_lung").hide();
        $("#nactDLC_lung").hide();
        $("#nactTE_lung").hide();
        $("#NACT_cycle_lung").val("");
        $("#NACT_cycle_D_lung").val("");
    }
}

// Breast Cancer
function actYes() {
    if ($("#ACTYes").is(":checked")) {
        $("#actDC").show();
        $("#actDLC").show();
    } else {
        $("#actDC").hide();
        $("#actDLC").hide();
        $("#actDrugCycles").val("");
        $("#actDateLastCycle").val("");
    }
}

// Head and Neck Cancer
function actYes_hene() {
    if ($("#ACTYes_hene").is(":checked")) {
        $("#actDC_hene").show();
        $("#actDLC_hene").show();
    } else {
        $("#actDC_hene").hide();
        $("#actDLC_hene").hide();
        $("#actDrugCycles_hene").val("");
        $("#actDateLastCycle_hene").val("");
    }
}

// Ovary Cancer
function actYes_ovry() {
    if ($("#ACTYes_ovry").is(":checked")) {
        $("#actDC_ovry").show();
        $("#actDLC_ovry").show();
    } else {
        $("#actDC_ovry").hide();
        $("#actDLC_ovry").hide();
        $("#actDrugCycles_ovry").val("");
        $("#actDateLastCycle_ovry").val("");
    }
}

// Ovary Cancer PARP
function parpYes_ovry() {
    if ($("#PARPYes_ovry").is(":checked")) {
        $("#parpDLC_ovry").show();
        $("#parpDC_ovry").show();
    } else {
        $("#parpDC_ovry").hide();
        $("#parpDLC_ovry").hide();
        $("#parpDrugCycles_ovry").val("");
        $("#parpDateLastCycle_ovry").val("");
    }
}

// Endometrium Cancer
function actYes_endm() {
    if ($("#ACTYes_endm").is(":checked")) {
        $("#actDC_endm").show();
        $("#actDLC_endm").show();
    } else {
        $("#actDC_endm").hide();
        $("#actDLC_endm").hide();
        $("#actDrugCycles_endm").val("");
        $("#actDateLastCycle_endm").val("");
    }
}

// Cervix Cancer
function actYes_ceix() {
    if ($("#ACTYes_ceix").is(":checked")) {
        $("#actDC_ceix").show();
        $("#actDLC_ceix").show();
    } else {
        $("#actDC_ceix").hide();
        $("#actDLC_ceix").hide();
        $("#actDrugCycles_ceix").val("");
        $("#actDateLastCycle_ceix").val("");
    }
}

// Margin(s) Involved by Carcinoma
function msicYes_ceix() {
    if ($("#msic_positive_ceix").is(":checked")) {
        $("#msic_loc_container_ceix").show();
        $("#msic_dlc_container_ceix").show();
        $("#msic_involved_container_ceix").show();
    } else {
        $("#msic_loc_container_ceix").hide();
        $("#msic_dlc_container_ceix").hide();
        $("#msic_involved_container_ceix").hide();
        $("#msic_loc_ceix").val("");
        $("#msic_dlc_ceix").val("");
        $("#msic_involved_ceix").val("");
    }
}

// Margin(s) Involved by Carcinoma
function msicYes_endm() {
    if ($("#msic_positive_endm").is(":checked")) {
        $("#msic_loc_container_endm").show();
        $("#msic_dlc_container_endm").show();
        $("#msic_involved_container_endm").show();
    } else {
        $("#msic_loc_container_endm").hide();
        $("#msic_dlc_container_endm").hide();
        $("#msic_involved_container_endm").hide();
        $("#msic_loc_endm").val("");
        $("#msic_dlc_endm").val("");
        $("#msic_involved_endm").val("");
    }
}

// Margin Status for HSIL or AIS
function ms_hsil_aisYes_ceix() {
    if ($("#ms_hsil_ais_positive_ceix").is(":checked")) {
        $("#ms_hsil_ais_loc").show();
        $("#ms_hsil_ais_dlc").show();
        $("#ms_hsil_ais_involved").show();
    } else {
        $("#ms_hsil_ais_loc").hide();
        $("#ms_hsil_ais_dlc").hide();
        $("#ms_hsil_ais_involved").hide();
        $("#ms_hsil_ais_loc").val("");
        $("#ms_hsil_ais_dlc_ceix").val("");
        $("#ms_hsil_ais_involved_ceix").val("");
    }
}

function dcisY() {
    if ($("#dcisY").is(":checked")) {
        $("#dcisGradeSec").show();
    } else {
        $("#dcisGradeSec").hide();
        $("#dcisGrade").val("");
    }
}

// Breast Cancer
function toggleMetastasisFields() {
    const isMetastasisSampleYes = $("#MetastasisSampleY").is(":checked");
    const isDenovoYes = $("#denovoYes").is(":checked");
    if (isMetastasisSampleYes) {
        $("#eventinfo").show();
    } else {
        $("#eventinfo").hide();
        $("#eventinfo").val();
    }

    if (isMetastasisSampleYes || isDenovoYes) {
        $("#mptA").show();
        $("#mptS").show();
        $("#mptRS").show();
    } else {
        $("#mptA").hide();
        $("#mptS").hide();
        $("#mptRS").hide();
        $("#mpt_age").val("");
        $("#mpt_site").val("");
        $("#mpt_rs").val("");
    }
}

// Ovary
function toggleMetastasisFields_ovry() {
    const isMetastasisSampleYes = $("#MetastasisSampleY_ovry").is(":checked");
    const isDenovoYes = $("#denovoYes_ovry").is(":checked");
    if (isMetastasisSampleYes) {
        $("#eventinfo_ovry").show();
    } else {
        $("#eventinfo_ovry").hide();
        $("#eventinfo_ovry").val();
    }

    if (isMetastasisSampleYes || isDenovoYes) {
        $("#mptA_ovry").show();
        $("#mptS_ovry").show();
    } else {
        $("#mptA_ovry").hide();
        $("#mptS_ovry").hide();
        $("#mpt_age_ovry").val("");
        $("#mpt_site_ovry").val("");
    }
}

// Cervix
function toggleMetastasisFields_ceix() {
    const isMetastasisSampleYes = $("#MetastasisSampleY_ceix").is(":checked");
    const isDenovoYes = $("#denovoYes_ceix").is(":checked");
    if (isMetastasisSampleYes) {
        $("#eventinfo_ceix").show();
    } else {
        $("#eventinfo_ceix").hide();
        $("#eventinfo_ceix").val();
    }

    if (isMetastasisSampleYes || isDenovoYes) {
        $("#mptA_ceix").show();
        $("#mptS_ceix").show();
        $("#mptHPVS_ceix").show();
    } else {
        $("#mptA_ceix").hide();
        $("#mptS_ceix").hide();
        $("#mptHPVS_ceix").hide();
        $("#mpt_age_ceix").val("");
        $("#mpt_site_ceix").val("");
        $("#mptHPVS_ceix").val("");
    }
}

// Endometrium
function toggleMetastasisFields_endm() {
    const isMetastasisSampleYes = $("#MetastasisSampleY_endm").is(":checked");
    const isDenovoYes = $("#denovoYes_endm").is(":checked");
    if (isMetastasisSampleYes) {
        $("#eventinfo_endm").show();
    } else {
        $("#eventinfo_endm").hide();
        $("#eventinfo_endm").val();
    }

    if (isMetastasisSampleYes || isDenovoYes) {
        $("#mptA_endm").show();
        $("#mptS_endm").show();
        $("#mptRS_endm").show();
    } else {
        $("#mptA_endm").hide();
        $("#mptS_endm").hide();
        $("#mptRS_endm").hide();
        $("#mpt_age_endm").val("");
        $("#mpt_site_endm").val("");
        $("#mptRS_endm").val("");
    }
}

// Head and Neck Cancer
function toggleMetastasisFields_hene() {
    const isMetastasisSampleYes = $("#MetastasisSampleY_hene").is(":checked");
    const isDenovoYes = $("#denovoYes_hene").is(":checked");
    if (isMetastasisSampleYes) {
        $("#eventinfo_hene").show();
    } else {
        $("#eventinfo_hene").hide();
        $("#eventinfo_hene").val("");
    }

    if (isMetastasisSampleYes || isDenovoYes) {
        $("#mptA_hene").show();
        $("#mptS_hene").show();
        $("#mptRS_hene").show();
    } else {
        $("#mptA_hene").hide();
        $("#mptS_hene").hide();
        $("#mptRS_hene").hide();
        $("#mpt_age_hene").val("");
        $("#mpt_site_hene").val("");
        $("#mpt_rs_hene").val("");
    }
}

// Lung Cancer
function toggleMetastasisFields_lung() {
    const isMetastasisSampleYes = $("#MetastasisSampleY_lung").is(":checked");
    const isDenovoYes = $("#denovoYes_lung").is(":checked");
    if (isMetastasisSampleYes) {
        $("#eventinfo_lung").show();
    } else {
        $("#eventinfo_lung").hide();
        $("#eventinfo_lung").val("");
    }

    if (isMetastasisSampleYes || isDenovoYes) {
        $("#mptA_lung").show();
        $("#mptS_lung").show();
    } else {
        $("#mptA_lung").hide();
        $("#mptS_lung").hide();

        $("#mpt_age_lung").val("");
        $("#mpt_site_lung").val("");
    }
}

// Breast
function bloodSample() {
    if ($("#bloodSampleY").is(":checked")) {
        $("#plasmatubes").show();
        $("#serumtubes").show();
        $("#bufferCoatTubes").show();
    } else if ($("#bloodSampleN").is(":checked")) {
        $("#plasmatubes").hide();
        $("#serumtubes").hide();
        $("#bufferCoatTubes").hide();
        $("#PlasmagridNo").val("");
        $("#SerumgridNo").val("");
        $("#bufferCoatgridNo").val("");
        let pGrids = localStorage.getItem("LocalPlasma");
        let sGrids = localStorage.getItem("LocalSerum");
        let bcGrids = localStorage.getItem("LocalBuffy");

        if (pGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let pGridsArray = pGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !pGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalPlasma");
        }
        if (sGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let sGridsArray = sGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !sGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalSerum");
        }
        if (bcGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let bcGridsArray = bcGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !bcGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalBuffy");
        }
    }
}

// Cervix
function bloodsample_ceix() {
    if ($("#bloodSampleY_ceix").is(":checked")) {
        $("#plasmatubes_ceix").show();
        $("#serumtubes_ceix").show();
        $("#bufferCoatTubes_ceix").show();
    } else if ($("#bloodSampleN_ceix").is(":checked")) {
        $("#plasmatubes_ceix").hide();
        $("#serumtubes_ceix").hide();
        $("#bufferCoatTubes_ceix").hide();
        $("#PlasmagridNo_ceix").val("");
        $("#SerumgridNo_ceix").val("");
        $("#bufferCoatgridNo_ceix").val("");
        let pGrids = localStorage.getItem("LocalPlasma");
        let sGrids = localStorage.getItem("LocalSerum");
        let bcGrids = localStorage.getItem("LocalBuffy");

        if (pGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let pGridsArray = pGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !pGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalPlasma");
        }
        if (sGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let sGridsArray = sGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !sGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalSerum");
        }
        if (bcGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let bcGridsArray = bcGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !bcGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalBuffy");
        }
    }
}

// Ovary
function bloodSample_ovry() {
    if ($("#bloodSampleY_ovry").is(":checked")) {
        $("#plasmatubes_ovry").show();
        $("#serumtubes_ovry").show();
        $("#bufferCoatTubes_ovry").show();
    } else if ($("#bloodSampleN_ovry").is(":checked")) {
        $("#plasmatubes_ovry").hide();
        $("#serumtubes_ovry").hide();
        $("#bufferCoatTubes_ovry").hide();
        $("#PlasmagridNo_ovry").val("");
        $("#SerumgridNo_ovry").val("");
        $("#bufferCoatgridNo_ovry").val("");
        let pGrids = localStorage.getItem("LocalPlasma");
        let sGrids = localStorage.getItem("LocalSerum");
        let bcGrids = localStorage.getItem("LocalBuffy");

        if (pGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let pGridsArray = pGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !pGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalPlasma");
        }
        if (sGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let sGridsArray = sGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !sGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalSerum");
        }
        if (bcGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let bcGridsArray = bcGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !bcGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalBuffy");
        }
    }
}

// Endometrium
function bloodSample_endm() {
    if ($("#bloodSampleY_endm").is(":checked")) {
        $("#plasmatubes_endm").show();
        $("#serumtubes_endm").show();
        $("#bufferCoatTubes_endm").show();
    } else if ($("#bloodSampleN_endm").is(":checked")) {
        $("#plasmatubes_endm").hide();
        $("#serumtubes_endm").hide();
        $("#bufferCoatTubes_endm").hide();
        $("#PlasmagridNo_endm").val("");
        $("#SerumgridNo_endm").val("");
        $("#bufferCoatgridNo_endm").val("");
        let pGrids = localStorage.getItem("LocalPlasma");
        let sGrids = localStorage.getItem("LocalSerum");
        let bcGrids = localStorage.getItem("LocalBuffy");

        if (pGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let pGridsArray = pGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !pGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalPlasma");
        }
        if (sGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let sGridsArray = sGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !sGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalSerum");
        }
        if (bcGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let bcGridsArray = bcGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !bcGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalBuffy");
        }
    }
}
// Head and Neck Cancer
function bloodSample_hene() {
    if ($("#bloodSampleY_hene").is(":checked")) {
        $("#plasmatubes_hene").show();
        $("#serumtubes_hene").show();
        $("#bufferCoatTubes_hene").show();
    } else if ($("#bloodSampleN_hene").is(":checked")) {
        $("#plasmatubes_hene").hide();
        $("#serumtubes_hene").hide();
        $("#bufferCoatTubes_hene").hide();
        $("#PlasmagridNo_hene").val("");
        $("#SerumgridNo_hene").val("");
        $("#bufferCoatgridNo_hene").val("");
        let pGrids = localStorage.getItem("LocalPlasma");
        let sGrids = localStorage.getItem("LocalSerum");
        let bcGrids = localStorage.getItem("LocalBuffy");

        if (pGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let pGridsArray = pGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !pGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalPlasma");
        }
        if (sGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let sGridsArray = sGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !sGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalSerum");
        }
        if (bcGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let bcGridsArray = bcGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !bcGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalBuffy");
        }
    }
}
// Breast
function otherSample() {
    if ($("#otherSampleY").is(":checked")) {
        $("#oSampleTubes").show();
        $("#oSampleDesc").show();
    } else if ($("#otherSampleN").is(":checked")) {
        $("#oSampleTubes").hide();
        $("#oSampleDesc").hide();
        $("#OSgridNo").val("");
        $("#otSampleDesc").val("");

        let osGrids = localStorage.getItem("LocalOther");

        if (osGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");
            let mainGridsArray = mainGrids.split(",");
            let osGridsArray = osGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !osGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalOther");
        }
    }
}

// Lung Cancer
function otherSample_lung() {
    if ($("#otherSampleY_lung").is(":checked")) {
        $("#oSampleTubes_lung").show();
        $("#oSampleDesc_lung").show();
    } else if ($("#otherSampleN_lung").is(":checked")) {
        $("#oSampleTubes_lung").hide();
        $("#oSampleDesc_lung").hide();
        $("#OSgridNo_lung").val("");
        $("#otSampleDesc_lung").val("");

        let osGrids = localStorage.getItem("LocalOther");

        if (osGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");
            let mainGridsArray = mainGrids.split(",");
            let osGridsArray = osGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !osGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalOther");
        }
    }
}

// Head and Neck Cancer
function otherSample_hene() {
    if ($("#otherSampleY_hene").is(":checked")) {
        $("#oSampleTubes_hene").show();
        $("#oSampleDesc_hene").show();
    } else if ($("#otherSampleN_hene").is(":checked")) {
        $("#oSampleTubes_hene").hide();
        $("#oSampleDesc_hene").hide();
        $("#OSgridNo_hene").val("");
        $("#otSampleDesc_hene").val("");

        let osGrids = localStorage.getItem("LocalOther");

        if (osGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");
            let mainGridsArray = mainGrids.split(",");
            let osGridsArray = osGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !osGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalOther");
        }
    }
}

// Cervix
function otherSample_ceix() {
    if ($("#otherSampleY_ceix").is(":checked")) {
        $("#oSampleTubes_ceix").show();
        $("#oSampleDesc_ceix").show();
    } else if ($("#otherSampleN_ceix").is(":checked")) {
        $("#oSampleTubes_ceix").hide();
        $("#oSampleDesc_ceix").hide();
        $("#OSgridNo_ceix").val("");
        $("#otSampleDesc_ceix").val("");

        let osGrids = localStorage.getItem("LocalOther");

        if (osGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");
            let mainGridsArray = mainGrids.split(",");
            let osGridsArray = osGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !osGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalOther");
        }
    }
}

// Ovary
function otherSample_ovry() {
    if ($("#otherSampleY_ovry").is(":checked")) {
        $("#oSampleTubes_ovry").show();
        $("#oSampleDesc_ovry").show();
    } else if ($("#otherSampleN_ovry").is(":checked")) {
        $("#oSampleTubes_ovry").hide();
        $("#oSampleDesc_ovry").hide();
        $("#OSgridNo_ovry").val("");
        $("#otSampleDesc_ovry").val("");

        let osGrids = localStorage.getItem("LocalOther");

        if (osGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");
            let mainGridsArray = mainGrids.split(",");
            let osGridsArray = osGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !osGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalOther");
        }
    }
}
// Endometrium
function otherSample_endm() {
    if ($("#otherSampleY_endm").is(":checked")) {
        $("#oSampleTubes_endm").show();
        $("#oSampleDesc_endm").show();
    } else if ($("#otherSampleN_endm").is(":checked")) {
        $("#oSampleTubes_endm").hide();
        $("#oSampleDesc_endm").hide();
        $("#OSgridNo_endm").val("");
        $("#otSampleDesc_endm").val("");

        let osGrids = localStorage.getItem("LocalOther");

        if (osGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");
            let mainGridsArray = mainGrids.split(",");
            let osGridsArray = osGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !osGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalOther");
        }
    }
}

// Breast
function specimenSample() {
    if ($("#specimenSampleY").is(":checked")) {
        $("#countFttubes").show();
        $("#fttubes").show();
        $("#countFntubes").show();
        $("#fntubes").show();
    } else if ($("#specimenSampleN").is(":checked")) {
        $("#countFttubes").hide();
        $("#fttubes").hide();
        $("#countFntubes").hide();
        const spgrid = [];
        localStorage.removeItem("selectedSGrid");
        localStorage.removeItem("LocalFN");
        localStorage.removeItem("LocalFT");
        $("#fntubes").hide();
        $("#ftgrid").val("");
        $("#fngrid").val("");
        $("#ft_tubes").val("0");
        $("#fn_tubes").val("0");
    }
}

// Cervix
function specimenSample_ceix() {
    if ($("#specimenSampleY_ceix").is(":checked")) {
        $("#countFttubes_ceix").show();
        $("#fttubes_ceix").show();
        $("#countFntubes_ceix").show();
        $("#fntubes_ceix").show();
    } else if ($("#specimenSampleN_ceix").is(":checked")) {
        $("#countFttubes_ceix").hide();
        $("#fttubes_ceix").hide();
        $("#countFntubes_ceix").hide();
        $("#fntubes_ceix").hide();
        const spgrid = [];
        localStorage.removeItem("selectedSGrid");
        localStorage.removeItem("LocalFN");
        localStorage.removeItem("LocalFT");
        $("#ftgrid_ceix").val("");
        $("#fngrid_ceix").val("");
        $("#ft_tubes_ceix").val("0");
        $("#fn_tubes_ceix").val("0");
    }
}

// Ovary
function specimenSample_ovry() {
    if ($("#specimenSampleY_ovry").is(":checked")) {
        $("#countFttubes_ovry").show();
        $("#fttubes_ovry").show();
        $("#countFntubes_ovry").show();
        $("#fntubes_ovry").show();
    } else if ($("#specimenSampleN_ovry").is(":checked")) {
        $("#countFttubes_ovry").hide();
        $("#fttubes_ovry").hide();
        $("#countFntubes_ovry").hide();
        $("#fntubes_ovry").hide();
        const spgrid = [];
        localStorage.removeItem("selectedSGrid");
        localStorage.removeItem("LocalFN");
        localStorage.removeItem("LocalFT");
        $("#ftgrid_ovry").val("");
        $("#fngrid_ovry").val("");
        $("#ft_tubes_ovry").val("0");
        $("#fn_tubes_ovry").val("0");
    }
}

// Endometrium
function specimenSample_endm() {
    if ($("#specimenSampleY_endm").is(":checked")) {
        $("#countFttubes_endm").show();
        $("#fttubes_endm").show();
        $("#countFntubes_endm").show();
        $("#fntubes_endm").show();
    } else if ($("#specimenSampleN_endm").is(":checked")) {
        $("#countFttubes_endm").hide();
        $("#fttubes_endm").hide();
        $("#countFntubes_endm").hide();
        const spgrid = [];
        localStorage.removeItem("selectedSGrid");
        localStorage.removeItem("LocalFN");
        localStorage.removeItem("LocalFT");
        $("#fntubes_endm").hide();
        $("#ftgrid_endm").val("");
        $("#fngrid_endm").val("");
        $("#ft_tubes_endm").val("0");
        $("#fn_tubes_endm").val("0");
    }
}

// Head and Neck Cancer
function specimenSample_hene() {
    if ($("#specimenSampleY_hene").is(":checked")) {
        $("#countFttubes_hene").show();
        $("#fttubes_hene").show();
        $("#countFntubes_hene").show();
        $("#fntubes_hene").show();
    } else if ($("#specimenSampleN_hene").is(":checked")) {
        $("#countFttubes_hene").hide();
        $("#fttubes_hene").hide();
        $("#countFntubes_hene").hide();
        const spgrid = [];
        localStorage.removeItem("selectedSGrid");
        localStorage.removeItem("LocalFN");
        localStorage.removeItem("LocalFT");
        $("#fntubes_hene").hide();
        $("#ftgrid_hene").val("");
        $("#fngrid_hene").val("");
        $("#ft_tubes_hene").val("0");
        $("#fn_tubes_hene").val("0");
    }
}

// Breast
function rltSample() {
    if ($("#rltSampleY").is(":checked")) {
        $("#rltSampleTubes").show();
    } else if ($("#rltSampleN").is(":checked")) {
        localStorage.removeItem("LocalRltGrid");
        localStorage.removeItem("rltSelectedGrid");
        $("#rltSampleTubes").hide();
        $("#rltSgridNo").val("");
    }
}

// Cervix
function rltSample_ceix() {
    if ($("#rltSampleY_ceix").is(":checked")) {
        $("#rltSampleTubes_ceix").show();
    } else if ($("#rltSampleN_ceix").is(":checked")) {
        localStorage.removeItem("LocalRltGrid");
        localStorage.removeItem("rltSelectedGrid");
        $("#rltSampleTubes_ceix").hide();
        $("#rltSgridNo_ceix").val("");
    }
}

// Ovary
function rltSample_ovry() {
    if ($("#rltSampleY_ovry").is(":checked")) {
        $("#rltSampleTubes_ovry").show();
    } else if ($("#rltSampleN_ovry").is(":checked")) {
        localStorage.removeItem("LocalRltGrid");
        localStorage.removeItem("rltSelectedGrid");
        $("#rltSampleTubes_ovry").hide();
        $("#rltSgridNo_ovry").val("");
    }
}

// Endometrium
function rltSample_endm() {
    if ($("#rltSampleY_endm").is(":checked")) {
        $("#rltSampleTubes_endm").show();
    } else if ($("#rltSampleN_endm").is(":checked")) {
        localStorage.removeItem("LocalRltGrid");
        localStorage.removeItem("rltSelectedGrid");
        $("#rltSampleTubes_endm").hide();
        $("#rltSgridNo_endm").val("");
    }
}

// Head and Neck Cancer
function rltSample_hene() {
    if ($("#rltSampleY_hene").is(":checked")) {
        $("#rltSampleTubes_hene").show();
    } else if ($("#rltSampleN_hene").is(":checked")) {
        localStorage.removeItem("LocalRltGrid");
        localStorage.removeItem("rltSelectedGrid");
        $("#rltSampleTubes_hene").hide();
        $("#rltSgridNo_hene").val("");
    }
}

// Lung Cancer
function rltSample_lung() {
    if ($("#rltSampleY_lung").is(":checked")) {
        $("#rltSampleTubes_lung").show();
    } else if ($("#rltSampleN_lung").is(":checked")) {
        localStorage.removeItem("LocalRltGrid");
        localStorage.removeItem("rltSelectedGrid");
        $("#rltSampleTubes_lung").hide();
        $("#rltSgridNo_lung").val("");
    }
}

// Breast
function pcbSample() {
    if ($("#pcbSampleY").is(":checked")) {
        $("#pcbViable").show();
        if ($("#pcbVY").is(":checked")) {
            $("#pcbSampleTubes").show();
        }
    } else if ($("#pcbSampleN").is(":checked")) {
        $("#pcbSampleTubes").hide();
        $('input[name="pcbV"]').prop("checked", false);
        $("#pcbViable").hide();
        $("#pcSgridNo").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}

function pcbV() {
    if ($("#pcbVY").is(":checked")) {
        $("#pcbSampleTubes").show();
    } else {
        $("#pcbSampleTubes").hide();
        $("#pcSgridNo").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}

// Cervix
function pcbSample_ceix() {
    if ($("#pcbSampleY_ceix").is(":checked")) {
        $("#pcbViable_ceix").show();
        if ($("#pcbVY_ceix").is(":checked")) {
            $("#pcbSampleTubes_ceix").show();
        }
    } else if ($("#pcbSampleN_ceix").is(":checked")) {
        $("#pcbSampleTubes_ceix").hide();
        $('input[name="pcbV_ceix"]').prop("checked", false);
        $("#pcbViable_ceix").hide();
        $("#pcbSgridNo_ceix").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}

function pcbV_ceix() {
    if ($("#pcbVY_ceix").is(":checked")) {
        $("#pcbSampleTubes_ceix").show();
    } else {
        $("#pcbSampleTubes_ceix").hide();
        $("#pcbSgridNo_ceix").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}

// Ovary
function pcbSample_ovry() {
    if ($("#pcbSampleY_ovry").is(":checked")) {
        $("#pcbViable_ovry").show();
        if ($("#pcbVY_ovry").is(":checked")) {
            $("#pcbSampleTubes_ovry").show();
        }
    } else if ($("#pcbSampleN_ovry").is(":checked")) {
        $("#pcbSampleTubes_ovry").hide();
        $('input[name="pcbV_ovry"]').prop("checked", false);
        $("#pcbViable_ovry").hide();
        $("#pcbSgridNo_ovry").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}

function pcbV_ovry() {
    if ($("#pcbVY_ovry").is(":checked")) {
        $("#pcbSampleTubes_ovry").show();
    } else {
        $("#pcbSampleTubes_ovry").hide();
        $("#pcbSgridNo_ovry").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}

// Endometrium
function pcbSample_endm() {
    if ($("#pcbSampleY_endm").is(":checked")) {
        $("#pcbViable_endm").show();
        if ($("#pcbVY_endm").is(":checked")) {
            $("#pcbSampleTubes_endm").show();
        }
    } else if ($("#pcbSampleN_endm").is(":checked")) {
        $("#pcbSampleTubes_endm").hide();
        $('input[name="pcbV_endm"]').prop("checked", false);
        $("#pcbViable_endm").hide();
        $("#pcSgridNo_endm").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}

function pcbV_endm() {
    if ($("#pcbVY_endm").is(":checked")) {
        $("#pcbSampleTubes_endm").show();
    } else {
        $("#pcbSampleTubes_endm").hide();
        $("#pcSgridNo_endm").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}

// Head and Neck Cancer
function pcbSample_hene() {
    if ($("#pcbSampleY_hene").is(":checked")) {
        $("#pcbViable_hene").show();
        if ($("#pcbVY_hene").is(":checked")) {
            $("#pcbSampleTubes_hene").show();
        }
    } else if ($("#pcbSampleN_hene").is(":checked")) {
        $("#pcbSampleTubes_hene").hide();
        $('input[name="pcbV_hene"]').prop("checked", false);
        $("#pcbViable_hene").hide();
        $("#pcSgridNo_hene").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}

function pcbV_hene() {
    if ($("#pcbVY_hene").is(":checked")) {
        $("#pcbSampleTubes_hene").show();
    } else {
        $("#pcbSampleTubes_hene").hide();
        $("#pcSgridNo_hene").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}

// Lung Cancer
function pcbSample_lung() {
    if ($("#pcbSampleY_lung").is(":checked")) {
        $("#pcbViable_lung").show();
        if ($("#pcbVY_lung").is(":checked")) {
            $("#pcbSampleTubes_lung").show();
        }
    } else if ($("#pcbSampleN_lung").is(":checked")) {
        $("#pcbSampleTubes_lung").hide();
        $('input[name="pcbV_lung"]').prop("checked", false);
        $("#pcbViable_lung").hide();
        $("#pcSgridNo_lung").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}

function pcbV_lung() {
    if ($("#pcbVY_lung").is(":checked")) {
        $("#pcbSampleTubes_lung").show();
    } else {
        $("#pcbSampleTubes_lung").hide();
        $("#pcSgridNo_lung").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}

// Breast
function sampleReceive() {
    if ($("#radioprocessed1").is(":checked")) {
        $("#receiveAllSample").show();
        $("#processAllSample").show();
        $("#AllSamplesProcess").show();
        $("#BprocessedBy").val("");
        $("#bloodSampleReceivedDate").val("");
        $("#bloodSampleReceivedTime").val("");
        $("#bloodSampleProcessedDate").val("");
        $("#bloodSampleProcessedTime").val("");
        $("#SprocessedBy").val("");
        $("#SpecimenSampleReceivedDate").val("");
        $("#SpecimenSampleReceivedTime").val("");
        $("#SpecimenSampleProcessedDate").val("");
        $("#SpecimenSampleProcessedTime").val("");
        $("#OprocessedBy").val("");
        $("#OtherSampleReceivedDate").val("");
        $("#OtherSampleReceivedTime").val("");
        $("#OtherSampleProcessedDate").val("");
        $("#OtherSampleProcessedTime").val("");
        $("#RLTprocessedBy").val("");
        $("#RLTSampleReceivedDate").val("");
        $("#RLTSampleReceivedTime").val("");
        $("#RLTSampleProcessedDate").val("");
        $("#RLTSampleProcessedTime").val("");
        $("#PCprocessedBy").val("");
        $("#PCSampleReceivedDate").val("");
        $("#PCSampleReceivedTime").val("");
        $("#PCSampleProcessedDate").val("");
        $("#PCSampleProcessedTime").val("");
    } else if ($("#radioprocessed2").is(":checked")) {
        $("#receiveAllSample").hide();
        $("#processAllSample").hide();
        $("#AllSamplesProcess").hide();
        $("#processedBy").val("");
        $("#sampleReceivedDate").val("");
        $("#sampleReceivedTime").val("");
        $("#sampleProcessedDate").val("");
        $("#sampleProcessedTime").val("");
    } else if (!$("#radioprocessed1").is(":checked") && !$("#radioprocessed2").is(":checked")) {
        $("#receiveAllSample").hide();
        $("#processAllSample").hide();
        $("#AllSamplesProcess").hide();
        $("#processedBy").val("");
        $("#sampleReceivedDate").val("");
        $("#sampleReceivedTime").val("");
        $("#sampleProcessedDate").val("");
        $("#sampleProcessedTime").val("");
        $("#BprocessedBy").val("");
        $("#bloodSampleReceivedDate").val("");
        $("#bloodSampleReceivedTime").val("");
        $("#bloodSampleProcessedDate").val("");
        $("#bloodSampleProcessedTime").val("");
        $("#SprocessedBy").val("");
        $("#SpecimenSampleReceivedDate").val("");
        $("#SpecimenSampleReceivedTime").val("");
        $("#SpecimenSampleProcessedDate").val("");
        $("#SpecimenSampleProcessedTime").val("");
        $("#OprocessedBy").val("");
        $("#OtherSampleReceivedDate").val("");
        $("#OtherSampleReceivedTime").val("");
        $("#OtherSampleProcessedDate").val("");
        $("#OtherSampleProcessedTime").val("");
    }
    if ($("#radioprocessed2").is(":checked") && $("#bloodSampleY").is(":checked")) {
        $("#receiveBloodSample").show();
        $("#processBloodSample").show();
        $("#BloodSamplesProcess").show();
    } else {
        $("#receiveBloodSample").hide();
        $("#processBloodSample").hide();
        $("#BloodSamplesProcess").hide();
    }
    if ($("#radioprocessed2").is(":checked") && $("#specimenSampleY").is(":checked")) {
        $("#receiveSpecimenSample").show();
        $("#processSpecimenSample").show();
        $("#SpecimenSamplesProcess").show();
    } else {
        $("#receiveSpecimenSample").hide();
        $("#processSpecimenSample").hide();
        $("#SpecimenSamplesProcess").hide();
    }
    if ($("#radioprocessed2").is(":checked") && $("#otherSampleY").is(":checked")) {
        $("#receiveOtherSample").show();
        $("#processOtherSample").show();
        $("#OtherSamplesProcess").show();
    } else {
        $("#receiveOtherSample").hide();
        $("#processOtherSample").hide();
        $("#OtherSamplesProcess").hide();
    }
    if ($("#radioprocessed2").is(":checked") && $("#rltSampleY").is(":checked")) {
        $("#receiveRLTSample").show();
        $("#processRLTSample").show();
        $("#RLTSamplesProcess").show();
    } else {
        $("#receiveRLTSample").hide();
        $("#processRLTSample").hide();
        $("#RLTSamplesProcess").hide();
    }
    if ($("#radioprocessed2").is(":checked") && $("#pcbSampleY").is(":checked")) {
        $("#receivePCSample").show();
        $("#processPCSample").show();
        $("#PCSamplesProcess").show();
    } else {
        $("#receivePCSample").hide();
        $("#processPCSample").hide();
        $("#PCSamplesProcess").hide();
    }
}

// Ovary
function sampleReceive_ovry() {
    if ($("#radioprocessed1_ovry").is(":checked")) {
        $("#receiveAllSample_ovry").show();
        $("#processAllSample_ovry").show();
        $("#AllSamplesProcess_ovry").show();
        $("#BprocessedBy_ovry").val("");
        $("#bloodSampleReceivedDate_ovry").val("");
        $("#bloodSampleReceivedTime_ovry").val("");
        $("#bloodSampleProcessedDate_ovry").val("");
        $("#bloodSampleProcessedTime_ovry").val("");
        $("#SprocessedBy_ovry").val("");
        $("#SpecimenSampleReceivedDate_ovry").val("");
        $("#SpecimenSampleReceivedTime_ovry").val("");
        $("#SpecimenSampleProcessedDate_ovry").val("");
        $("#SpecimenSampleProcessedTime_ovry").val("");
        $("#OprocessedBy_ovry").val("");
        $("#OtherSampleReceivedDate_ovry").val("");
        $("#OtherSampleReceivedTime_ovry").val("");
        $("#OtherSampleProcessedDate_ovry").val("");
        $("#OtherSampleProcessedTime_ovry").val("");
        $("#RLTprocessedBy_ovry").val("");
        $("#RLTSampleReceivedDate_ovry").val("");
        $("#RLTSampleReceivedTime_ovry").val("");
        $("#RLTSampleProcessedDate_ovry").val("");
        $("#RLTSampleProcessedTime_ovry").val("");
        $("#PCprocessedBy_ovry").val("");
        $("#PCSampleReceivedDate_ovry").val("");
        $("#PCSampleReceivedTime_ovry").val("");
        $("#PCSampleProcessedDate_ovry").val("");
        $("#PCSampleProcessedTime_ovry").val("");
    } else if ($("#radioprocessed2_ovry").is(":checked")) {
        $("#receiveAllSample_ovry").hide();
        $("#processAllSample_ovry").hide();
        $("#AllSamplesProcess_ovry").hide();
        $("#processedBy_ovry").val("");
        $("#sampleReceivedDate_ovry").val("");
        $("#sampleReceivedTime_ovry").val("");
        $("#sampleProcessedDate_ovry").val("");
        $("#sampleProcessedTime_ovry").val("");
    } else if (!$("#radioprocessed1_ovry").is(":checked") && !$("#radioprocessed2_ovry").is(":checked")) {
        $("#receiveAllSample_ovry").hide();
        $("#processAllSample_ovry").hide();
        $("#AllSamplesProcess_ovry").hide();
        $("#processedBy_ovry").val("");
        $("#sampleReceivedDate_ovry").val("");
        $("#sampleReceivedTime_ovry").val("");
        $("#sampleProcessedDate_ovry").val("");
        $("#sampleProcessedTime_ovry").val("");
        $("#BprocessedBy_ovry").val("");
        $("#bloodSampleReceivedDate_ovry").val("");
        $("#bloodSampleReceivedTime_ovry").val("");
        $("#bloodSampleProcessedDate_ovry").val("");
        $("#bloodSampleProcessedTime_ovry").val("");
        $("#SprocessedBy_ovry").val("");
        $("#SpecimenSampleReceivedDate_ovry").val("");
        $("#SpecimenSampleReceivedTime_ovry").val("");
        $("#SpecimenSampleProcessedDate_ovry").val("");
        $("#SpecimenSampleProcessedTime_ovry").val("");
        $("#OprocessedBy_ovry").val("");
        $("#OtherSampleReceivedDate_ovry").val("");
        $("#OtherSampleReceivedTime_ovry").val("");
        $("#OtherSampleProcessedDate_ovry").val("");
        $("#OtherSampleProcessedTime_ovry").val("");
    }
    if ($("#radioprocessed2_ovry").is(":checked") && $("#bloodSampleY_ovry").is(":checked")) {
        $("#receiveBloodSample_ovry").show();
        $("#processBloodSample_ovry").show();
        $("#BloodSamplesProcess_ovry").show();
    } else {
        $("#receiveBloodSample_ovry").hide();
        $("#processBloodSample_ovry").hide();
        $("#BloodSamplesProcess_ovry").hide();
    }
    if ($("#radioprocessed2_ovry").is(":checked") && $("#specimenSampleY_ovry").is(":checked")) {
        $("#receiveSpecimenSample_ovry").show();
        $("#processSpecimenSample_ovry").show();
        $("#SpecimenSamplesProcess_ovry").show();
    } else {
        $("#receiveSpecimenSample_ovry").hide();
        $("#processSpecimenSample_ovry").hide();
        $("#SpecimenSamplesProcess_ovry").hide();
    }
    if ($("#radioprocessed2_ovry").is(":checked") && $("#otherSampleY_ovry").is(":checked")) {
        $("#receiveOtherSample_ovry").show();
        $("#processOtherSample_ovry").show();
        $("#OtherSamplesProcess_ovry").show();
    } else {
        $("#receiveOtherSample_ovry").hide();
        $("#processOtherSample_ovry").hide();
        $("#OtherSamplesProcess_ovry").hide();
    }
    if ($("#radioprocessed2_ovry").is(":checked") && $("#rltSampleY_ovry").is(":checked")) {
        $("#receiveRLTSample_ovry").show();
        $("#processRLTSample_ovry").show();
        $("#RLTSamplesProcess_ovry").show();
    } else {
        $("#receiveRLTSample_ovry").hide();
        $("#processRLTSample_ovry").hide();
        $("#RLTSamplesProcess_ovry").hide();
    }
    if ($("#radioprocessed2_ovry").is(":checked") && $("#pcbSampleY_ovry").is(":checked")) {
        $("#receivePCSample_ovry").show();
        $("#processPCSample_ovry").show();
        $("#PCSamplesProcess_ovry").show();
    } else {
        $("#receivePCSample_ovry").hide();
        $("#processPCSample_ovry").hide();
        $("#PCSamplesProcess_ovry").hide();
    }
}

// Endometrium
function sampleReceive_endm() {
    if ($("#radioprocessed1_endm").is(":checked")) {
        $("#receiveAllSample_endm").show();
        $("#processAllSample_endm").show();
        $("#AllSamplesProcess_endm").show();
        $("#BprocessedBy_endm").val("");
        $("#bloodSampleReceivedDate_endm").val("");
        $("#bloodSampleReceivedTime_endm").val("");
        $("#bloodSampleProcessedDate_endm").val("");
        $("#bloodSampleProcessedTime_endm").val("");
        $("#SprocessedBy_endm").val("");
        $("#SpecimenSampleReceivedDate_endm").val("");
        $("#SpecimenSampleReceivedTime_endm").val("");
        $("#SpecimenSampleProcessedDate_endm").val("");
        $("#SpecimenSampleProcessedTime_endm").val("");
        $("#OprocessedBy_endm").val("");
        $("#OtherSampleReceivedDate_endm").val("");
        $("#OtherSampleReceivedTime_endm").val("");
        $("#OtherSampleProcessedDate_endm").val("");
        $("#OtherSampleProcessedTime_endm").val("");
        $("#RLTprocessedBy_endm").val("");
        $("#RLTSampleReceivedDate_endm").val("");
        $("#RLTSampleReceivedTime_endm").val("");
        $("#RLTSampleProcessedDate_endm").val("");
        $("#RLTSampleProcessedTime_endm").val("");
        $("#PCprocessedBy_endm").val("");
        $("#PCSampleReceivedDate_endm").val("");
        $("#PCSampleReceivedTime_endm").val("");
        $("#PCSampleProcessedDate_endm").val("");
        $("#PCSampleProcessedTime_endm").val("");
    } else if ($("#radioprocessed2_endm").is(":checked")) {
        $("#receiveAllSample_endm").hide();
        $("#processAllSample_endm").hide();
        $("#AllSamplesProcess_endm").hide();
        $("#processedBy_endm").val("");
        $("#sampleReceivedDate_endm").val("");
        $("#sampleReceivedTime_endm").val("");
        $("#sampleProcessedDate_endm").val("");
        $("#sampleProcessedTime_endm").val("");
    } else if (!$("#radioprocessed1_endm").is(":checked") && !$("#radioprocessed2_endm").is(":checked")) {
        $("#receiveAllSample_endm").hide();
        $("#processAllSample_endm").hide();
        $("#AllSamplesProcess_endm").hide();
        $("#processedBy_endm").val("");
        $("#sampleReceivedDate_endm").val("");
        $("#sampleReceivedTime_endm").val("");
        $("#sampleProcessedDate_endm").val("");
        $("#sampleProcessedTime_endm").val("");
        $("#BprocessedBy_endm").val("");
        $("#bloodSampleReceivedDate_endm").val("");
        $("#bloodSampleReceivedTime_endm").val("");
        $("#bloodSampleProcessedDate_endm").val("");
        $("#bloodSampleProcessedTime_endm").val("");
        $("#SprocessedBy_endm").val("");
        $("#SpecimenSampleReceivedDate_endm").val("");
        $("#SpecimenSampleReceivedTime_endm").val("");
        $("#SpecimenSampleProcessedDate_endm").val("");
        $("#SpecimenSampleProcessedTime_endm").val("");
        $("#OprocessedBy_endm").val("");
        $("#OtherSampleReceivedDate_endm").val("");
        $("#OtherSampleReceivedTime_endm").val("");
        $("#OtherSampleProcessedDate_endm").val("");
        $("#OtherSampleProcessedTime_endm").val("");
    }
    if ($("#radioprocessed2_endm").is(":checked") && $("#bloodSampleY_endm").is(":checked")) {
        $("#receiveBloodSample_endm").show();
        $("#processBloodSample_endm").show();
        $("#BloodSamplesProcess_endm").show();
    } else {
        $("#receiveBloodSample_endm").hide();
        $("#processBloodSample_endm").hide();
        $("#BloodSamplesProcess_endm").hide();
    }
    if ($("#radioprocessed2_endm").is(":checked") && $("#specimenSampleY_endm").is(":checked")) {
        $("#receiveSpecimenSample_endm").show();
        $("#processSpecimenSample_endm").show();
        $("#SpecimenSamplesProcess_endm").show();
    } else {
        $("#receiveSpecimenSample_endm").hide();
        $("#processSpecimenSample_endm").hide();
        $("#SpecimenSamplesProcess_endm").hide();
    }
    if ($("#radioprocessed2_endm").is(":checked") && $("#otherSampleY_endm").is(":checked")) {
        $("#receiveOtherSample_endm").show();
        $("#processOtherSample_endm").show();
        $("#OtherSamplesProcess_endm").show();
    } else {
        $("#receiveOtherSample_endm").hide();
        $("#processOtherSample_endm").hide();
        $("#OtherSamplesProcess_endm").hide();
    }
    if ($("#radioprocessed2_endm").is(":checked") && $("#rltSampleY_endm").is(":checked")) {
        $("#receiveRLTSample_endm").show();
        $("#processRLTSample_endm").show();
        $("#RLTSamplesProcess_endm").show();
    } else {
        $("#receiveRLTSample_endm").hide();
        $("#processRLTSample_endm").hide();
        $("#RLTSamplesProcess_endm").hide();
    }
    if ($("#radioprocessed2_endm").is(":checked") && $("#pcbSampleY_endm").is(":checked")) {
        $("#receivePCSample_endm").show();
        $("#processPCSample_endm").show();
        $("#PCSamplesProcess_endm").show();
    } else {
        $("#receivePCSample_endm").hide();
        $("#processPCSample_endm").hide();
        $("#PCSamplesProcess_endm").hide();
    }
}

// Cervix
function sampleReceive_ceix() {
    if ($("#radioprocessed1_ceix").is(":checked")) {
        $("#receiveAllSample_ceix").show();
        $("#processAllSample_ceix").show();
        $("#AllSamplesProcess_ceix").show();
        $("#BprocessedBy_ceix").val("");
        $("#bloodSampleReceivedDate_ceix").val("");
        $("#bloodSampleReceivedTime_ceix").val("");
        $("#bloodSampleProcessedDate_ceix").val("");
        $("#bloodSampleProcessedTime_ceix").val("");
        $("#SprocessedBy_ceix").val("");
        $("#SpecimenSampleReceivedDate_ceix").val("");
        $("#SpecimenSampleReceivedTime_ceix").val("");
        $("#SpecimenSampleProcessedDate_ceix").val("");
        $("#SpecimenSampleProcessedTime_ceix").val("");
        $("#OprocessedBy_ceix").val("");
        $("#OtherSampleReceivedDate_ceix").val("");
        $("#OtherSampleReceivedTime_ceix").val("");
        $("#OtherSampleProcessedDate_ceix").val("");
        $("#OtherSampleProcessedTime_ceix").val("");
        $("#RLTprocessedBy_ceix").val("");
        $("#RLTSampleReceivedDate_ceix").val("");
        $("#RLTSampleReceivedTime_ceix").val("");
        $("#RLTSampleProcessedDate_ceix").val("");
        $("#RLTSampleProcessedTime_ceix").val("");
        $("#PCprocessedBy_ceix").val("");
        $("#PCSampleReceivedDate_ceix").val("");
        $("#PCSampleReceivedTime_ceix").val("");
        $("#PCSampleProcessedDate_ceix").val("");
        $("#PCSampleProcessedTime_ceix").val("");
    } else if ($("#radioprocessed2_ceix").is(":checked")) {
        $("#receiveAllSample_ceix").hide();
        $("#processAllSample_ceix").hide();
        $("#AllSamplesProcess_ceix").hide();
        $("#processedBy_ceix").val("");
        $("#sampleReceivedDate_ceix").val("");
        $("#sampleReceivedTime_ceix").val("");
        $("#sampleProcessedDate_ceix").val("");
        $("#sampleProcessedTime_ceix").val("");
    } else if (!$("#radioprocessed1_ceix").is(":checked") && !$("#radioprocessed2_ceix").is(":checked")) {
        $("#receiveAllSample_ceix").hide();
        $("#processAllSample_ceix").hide();
        $("#AllSamplesProcess_ceix").hide();
        $("#processedBy_ceix").val("");
        $("#sampleReceivedDate_ceix").val("");
        $("#sampleReceivedTime_ceix").val("");
        $("#sampleProcessedDate_ceix").val("");
        $("#sampleProcessedTime_ceix").val("");
        $("#BprocessedBy_ceix").val("");
        $("#bloodSampleReceivedDate_ceix").val("");
        $("#bloodSampleReceivedTime_ceix").val("");
        $("#bloodSampleProcessedDate_ceix").val("");
        $("#bloodSampleProcessedTime_ceix").val("");
        $("#SprocessedBy_ceix").val("");
        $("#SpecimenSampleReceivedDate_ceix").val("");
        $("#SpecimenSampleReceivedTime_ceix").val("");
        $("#SpecimenSampleProcessedDate_ceix").val("");
        $("#SpecimenSampleProcessedTime_ceix").val("");
        $("#OprocessedBy_ceix").val("");
        $("#OtherSampleReceivedDate_ceix").val("");
        $("#OtherSampleReceivedTime_ceix").val("");
        $("#OtherSampleProcessedDate_ceix").val("");
        $("#OtherSampleProcessedTime_ceix").val("");
    }
    if ($("#radioprocessed2_ceix").is(":checked") && $("#bloodSampleY_ceix").is(":checked")) {
        $("#receiveBloodSample_ceix").show();
        $("#processBloodSample_ceix").show();
        $("#BloodSamplesProcess_ceix").show();
    } else {
        $("#receiveBloodSample_ceix").hide();
        $("#processBloodSample_ceix").hide();
        $("#BloodSamplesProcess_ceix").hide();
    }
    if ($("#radioprocessed2_ceix").is(":checked") && $("#specimenSampleY_ceix").is(":checked")) {
        $("#receiveSpecimenSample_ceix").show();
        $("#processSpecimenSample_ceix").show();
        $("#SpecimenSamplesProcess_ceix").show();
    } else {
        $("#receiveSpecimenSample_ceix").hide();
        $("#processSpecimenSample_ceix").hide();
        $("#SpecimenSamplesProcess_ceix").hide();
    }
    if ($("#radioprocessed2_ceix").is(":checked") && $("#otherSampleY_ceix").is(":checked")) {
        $("#receiveOtherSample_ceix").show();
        $("#processOtherSample_ceix").show();
        $("#OtherSamplesProcess_ceix").show();
    } else {
        $("#receiveOtherSample_ceix").hide();
        $("#processOtherSample_ceix").hide();
        $("#OtherSamplesProcess_ceix").hide();
    }
    if ($("#radioprocessed2_ceix").is(":checked") && $("#rltSampleY_ceix").is(":checked")) {
        $("#receiveRLTSample_ceix").show();
        $("#processRLTSample_ceix").show();
        $("#RLTSamplesProcess_ceix").show();
    } else {
        $("#receiveRLTSample_ceix").hide();
        $("#processRLTSample_ceix").hide();
        $("#RLTSamplesProcess_ceix").hide();
    }
    if ($("#radioprocessed2_ceix").is(":checked") && $("#pcbSampleY_ceix").is(":checked")) {
        $("#receivePCSample_ceix").show();
        $("#processPCSample_ceix").show();
        $("#PCSamplesProcess_ceix").show();
    } else {
        $("#receivePCSample_ceix").hide();
        $("#processPCSample_ceix").hide();
        $("#PCSamplesProcess_ceix").hide();
    }
}

// Head and Neck Cancer
function sampleReceive_hene() {
    if ($("#radioprocessed1_hene").is(":checked")) {
        $("#receiveAllSample_hene").show();
        $("#processAllSample_hene").show();
        $("#AllSamplesProcess_hene").show();
        $("#BprocessedBy_hene").val("");
        $("#bloodSampleReceivedDate_hene").val("");
        $("#bloodSampleReceivedTime_hene").val("");
        $("#bloodSampleProcessedDate_hene").val("");
        $("#bloodSampleProcessedTime_hene").val("");
        $("#SprocessedBy_hene").val("");
        $("#SpecimenSampleReceivedDate_hene").val("");
        $("#SpecimenSampleReceivedTime_hene").val("");
        $("#SpecimenSampleProcessedDate_hene").val("");
        $("#SpecimenSampleProcessedTime_hene").val("");
        $("#OprocessedBy_hene").val("");
        $("#OtherSampleReceivedDate_hene").val("");
        $("#OtherSampleReceivedTime_hene").val("");
        $("#OtherSampleProcessedDate_hene").val("");
        $("#OtherSampleProcessedTime_hene").val("");
        $("#RLTprocessedBy_hene").val("");
        $("#RLTSampleReceivedDate_hene").val("");
        $("#RLTSampleReceivedTime_hene").val("");
        $("#RLTSampleProcessedDate_hene").val("");
        $("#RLTSampleProcessedTime_hene").val("");
        $("#PCprocessedBy_hene").val("");
        $("#PCSampleReceivedDate_hene").val("");
        $("#PCSampleReceivedTime_hene").val("");
        $("#PCSampleProcessedDate_hene").val("");
        $("#PCSampleProcessedTime_hene").val("");
    } else if ($("#radioprocessed2_hene").is(":checked")) {
        $("#receiveAllSample_hene").hide();
        $("#processAllSample_hene").hide();
        $("#AllSamplesProcess_hene").hide();
        $("#processedBy_hene").val("");
        $("#sampleReceivedDate_hene").val("");
        $("#sampleReceivedTime_hene").val("");
        $("#sampleProcessedDate_hene").val("");
        $("#sampleProcessedTime_hene").val("");
    } else if (!$("#radioprocessed1_hene").is(":checked") && !$("#radioprocessed2_hene").is(":checked")) {
        $("#receiveAllSample_hene").hide();
        $("#processAllSample_hene").hide();
        $("#AllSamplesProcess_hene").hide();
        $("#processedBy_hene").val("");
        $("#sampleReceivedDate_hene").val("");
        $("#sampleReceivedTime_hene").val("");
        $("#sampleProcessedDate_hene").val("");
        $("#sampleProcessedTime_hene").val("");
        $("#BprocessedBy_hene").val("");
        $("#bloodSampleReceivedDate_hene").val("");
        $("#bloodSampleReceivedTime_hene").val("");
        $("#bloodSampleProcessedDate_hene").val("");
        $("#bloodSampleProcessedTime_hene").val("");
        $("#SprocessedBy_hene").val("");
        $("#SpecimenSampleReceivedDate_hene").val("");
        $("#SpecimenSampleReceivedTime_hene").val("");
        $("#SpecimenSampleProcessedDate_hene").val("");
        $("#SpecimenSampleProcessedTime_hene").val("");
        $("#OprocessedBy_hene").val("");
        $("#OtherSampleReceivedDate_hene").val("");
        $("#OtherSampleReceivedTime_hene").val("");
        $("#OtherSampleProcessedDate_hene").val("");
        $("#OtherSampleProcessedTime_hene").val("");
    }
    if ($("#radioprocessed2_hene").is(":checked") && $("#bloodSampleY_hene").is(":checked")) {
        $("#receiveBloodSample_hene").show();
        $("#processBloodSample_hene").show();
        $("#BloodSamplesProcess_hene").show();
    } else {
        $("#receiveBloodSample_hene").hide();
        $("#processBloodSample_hene").hide();
        $("#BloodSamplesProcess_hene").hide();
    }
    if ($("#radioprocessed2_hene").is(":checked") && $("#specimenSampleY_hene").is(":checked")) {
        $("#receiveSpecimenSample_hene").show();
        $("#processSpecimenSample_hene").show();
        $("#SpecimenSamplesProcess_hene").show();
    } else {
        $("#receiveSpecimenSample_hene").hide();
        $("#processSpecimenSample_hene").hide();
        $("#SpecimenSamplesProcess_hene").hide();
    }
    if ($("#radioprocessed2_hene").is(":checked") && $("#otherSampleY_hene").is(":checked")) {
        $("#receiveOtherSample_hene").show();
        $("#processOtherSample_hene").show();
        $("#OtherSamplesProcess_hene").show();
    } else {
        $("#receiveOtherSample_hene").hide();
        $("#processOtherSample_hene").hide();
        $("#OtherSamplesProcess_hene").hide();
    }
    if ($("#radioprocessed2_hene").is(":checked") && $("#rltSampleY_hene").is(":checked")) {
        $("#receiveRLTSample_hene").show();
        $("#processRLTSample_hene").show();
        $("#RLTSamplesProcess_hene").show();
    } else {
        $("#receiveRLTSample_hene").hide();
        $("#processRLTSample_hene").hide();
        $("#RLTSamplesProcess_hene").hide();
    }
    if ($("#radioprocessed2_hene").is(":checked") && $("#pcbSampleY_hene").is(":checked")) {
        $("#receivePCSample_hene").show();
        $("#processPCSample_hene").show();
        $("#PCSamplesProcess_hene").show();
    } else {
        $("#receivePCSample_hene").hide();
        $("#processPCSample_hene").hide();
        $("#PCSamplesProcess_hene").hide();
    }
}

// Lung Cancer
function sampleReceive_lung() {
    if ($("#radioprocessed1_lung").is(":checked")) {
        $("#receiveAllSample_lung").show();
        $("#processAllSample_lung").show();
        $("#AllSamplesProcess_lung").show();
        $("#BprocessedBy_lung").val("");
        $("#bloodSampleReceivedDate_lung").val("");
        $("#bloodSampleReceivedTime_lung").val("");
        $("#bloodSampleProcessedDate_lung").val("");
        $("#bloodSampleProcessedTime_lung").val("");
        $("#SprocessedBy_lung").val("");
        $("#SpecimenSampleReceivedDate_lung").val("");
        $("#SpecimenSampleReceivedTime_lung").val("");
        $("#SpecimenSampleProcessedDate_lung").val("");
        $("#SpecimenSampleProcessedTime_lung").val("");
        $("#OprocessedBy_lung").val("");
        $("#OtherSampleReceivedDate_lung").val("");
        $("#OtherSampleReceivedTime_lung").val("");
        $("#OtherSampleProcessedDate_lung").val("");
        $("#OtherSampleProcessedTime_lung").val("");
        $("#RLTprocessedBy_lung").val("");
        $("#RLTSampleReceivedDate_lung").val("");
        $("#RLTSampleReceivedTime_lung").val("");
        $("#RLTSampleProcessedDate_lung").val("");
        $("#RLTSampleProcessedTime_lung").val("");
        $("#PCprocessedBy_lung").val("");
        $("#PCSampleReceivedDate_lung").val("");
        $("#PCSampleReceivedTime_lung").val("");
        $("#PCSampleProcessedDate_lung").val("");
        $("#PCSampleProcessedTime_lung").val("");
    } else if ($("#radioprocessed2_lung").is(":checked")) {
        $("#receiveAllSample_lung").hide();
        $("#processAllSample_lung").hide();
        $("#AllSamplesProcess_lung").hide();
        $("#processedBy_lung").val("");
        $("#sampleReceivedDate_lung").val("");
        $("#sampleReceivedTime_lung").val("");
        $("#sampleProcessedDate_lung").val("");
        $("#sampleProcessedTime_lung").val("");
    } else if (!$("#radioprocessed1_lung").is(":checked") && !$("#radioprocessed2_lung").is(":checked")) {
        $("#receiveAllSample_lung").hide();
        $("#processAllSample_lung").hide();
        $("#AllSamplesProcess_lung").hide();
        $("#processedBy_lung").val("");
        $("#sampleReceivedDate_lung").val("");
        $("#sampleReceivedTime_lung").val("");
        $("#sampleProcessedDate_lung").val("");
        $("#sampleProcessedTime_lung").val("");
        $("#BprocessedBy_lung").val("");
        $("#bloodSampleReceivedDate_lung").val("");
        $("#bloodSampleReceivedTime_lung").val("");
        $("#bloodSampleProcessedDate_lung").val("");
        $("#bloodSampleProcessedTime_lung").val("");
        $("#SprocessedBy_lung").val("");
        $("#SpecimenSampleReceivedDate_lung").val("");
        $("#SpecimenSampleReceivedTime_lung").val("");
        $("#SpecimenSampleProcessedDate_lung").val("");
        $("#SpecimenSampleProcessedTime_lung").val("");
        $("#OprocessedBy_lung").val("");
        $("#OtherSampleReceivedDate_lung").val("");
        $("#OtherSampleReceivedTime_lung").val("");
        $("#OtherSampleProcessedDate_lung").val("");
        $("#OtherSampleProcessedTime_lung").val("");
    }
    if ($("#radioprocessed2_lung").is(":checked") && $("#bloodSampleY_lung").is(":checked")) {
        $("#receiveBloodSample_lung").show();
        $("#processBloodSample_lung").show();
        $("#BloodSamplesProcess_lung").show();
    } else {
        $("#receiveBloodSample_lung").hide();
        $("#processBloodSample_lung").hide();
        $("#BloodSamplesProcess_lung").hide();
    }
    if ($("#radioprocessed2_lung").is(":checked") && $("#specimenSampleY_lung").is(":checked")) {
        $("#receiveSpecimenSample_lung").show();
        $("#processSpecimenSample_lung").show();
        $("#SpecimenSamplesProcess_lung").show();
    } else {
        $("#receiveSpecimenSample_lung").hide();
        $("#processSpecimenSample_lung").hide();
        $("#SpecimenSamplesProcess_lung").hide();
    }
    if ($("#radioprocessed2_lung").is(":checked") && $("#otherSampleY_lung").is(":checked")) {
        $("#receiveOtherSample_lung").show();
        $("#processOtherSample_lung").show();
        $("#OtherSamplesProcess_lung").show();
    } else {
        $("#receiveOtherSample_lung").hide();
        $("#processOtherSample_lung").hide();
        $("#OtherSamplesProcess_lung").hide();
    }
    if ($("#radioprocessed2_lung").is(":checked") && $("#rltSampleY_lung").is(":checked")) {
        $("#receiveRLTSample_lung").show();
        $("#processRLTSample_lung").show();
        $("#RLTSamplesProcess_lung").show();
    } else {
        $("#receiveRLTSample_lung").hide();
        $("#processRLTSample_lung").hide();
        $("#RLTSamplesProcess_lung").hide();
    }
    if ($("#radioprocessed2_lung").is(":checked") && $("#pcbSampleY_lung").is(":checked")) {
        $("#receivePCSample_lung").show();
        $("#processPCSample_lung").show();
        $("#PCSamplesProcess_lung").show();
    } else {
        $("#receivePCSample_lung").hide();
        $("#processPCSample_lung").hide();
        $("#PCSamplesProcess_lung").hide();
    }
}

// Breast
function RadioTYes() {
    if ($("#RTYes").is(":checked")) {
        $("#rtDC1").show();
        $("#rtDC2").show();
        $("#rtDC3").show();
        $("#rtDLC").show();
    } else {
        $("#rtDC1").hide();
        $("#rtDC2").hide();
        $("#rtDC3").hide();
        $("#rtDLC").hide();
        $("#rtDetails1").val("");
        $("#rtDetails2").val("");
        $("#rtDetails3").val("");
        $("#radiotherapyLastCycleDate").val("");
    }
}

// Head and Neck Cancer
function RadioTYes_hene() {
    if ($("#RTYes_hene").is(":checked")) {
        $("#rtDC1_hene").show();
        $("#rtDC2_hene").show();
        $("#rtDC3_hene").show();
        $("#rtDLC_hene").show();
    } else {
        $("#rtDC1_hene").hide();
        $("#rtDC2_hene").hide();
        $("#rtDC3_hene").hide();
        $("#rtDLC_hene").hide();
        $("#rtDetails1_hene").val("");
        $("#rtDetails2_hene").val("");
        $("#rtDetails3_hene").val("");
        $("#radiotherapyLastCycleDate_hene").val("");
    }
}

// Cervix
function RadioTYes_ceix() {
    if ($("#RTYes_ceix").is(":checked")) {
        $("#rtDC1_ceix").show();
        $("#rtDC2_ceix").show();
        $("#rtDC3_ceix").show();
        $("#rtDLC_ceix").show();
    } else {
        $("#rtDC1_ceix").hide();
        $("#rtDC2_ceix").hide();
        $("#rtDC3_ceix").hide();
        $("#rtDLC_ceix").hide();
        $("#rtDetails1_ceix").val("");
        $("#rtDetails2_ceix").val("");
        $("#rtDetails3_ceix").val("");
        $("#radiotherapyLastCycleDate_ceix").val("");
    }
}

// Endometrium
function RadioTYes_endm() {
    if ($("#RTYes_endm").is(":checked")) {
        $("#rtDC1_endm").show();
        $("#rtDC2_endm").show();
        $("#rtDC3_endm").show();
        $("#rtDLC_endm").show();
    } else {
        $("#rtDC1_endm").hide();
        $("#rtDC2_endm").hide();
        $("#rtDC3_endm").hide();
        $("#rtDLC_endm").hide();
        $("#rtDetails1_endm").val("");
        $("#rtDetails2_endm").val("");
        $("#rtDetails3_endm").val("");
        $("#radiotherapyLastCycleDate_endm").val("");
    }
}

// Ovary
function RadioTYes_ovry() {
    if ($("#RTYes_ovry").is(":checked")) {
        $("#rtDC2_ovry").show();
        $("#rtDC3_ovry").show();
        $("#rtDLC_ovry").show();
    } else {
        $("#rtDC2_ovry").hide();
        $("#rtDC3_ovry").hide();
        $("#rtDLC_ovry").hide();
        $("#rtDetails2_ovry").val("");
        $("#rtDetails3_ovry").val("");
        $("#radiotherapyLastCycleDate_ovry").val("");
    }
}

// Breast
function horTYes() {
    if ($("#horTYes").is(":checked")) {
        $("#horTD").show();
    } else {
        $("#horTD").hide();
        $("#hormone_Cycles").val("");
    }
}

// Cervix
function horTYes_ceix() {
    if ($("#horTYes_ceix").is(":checked")) {
        $("#horTD_ceix").show();
    } else {
        $("#horTD_ceix").hide();
        $("#hormone_Cycles_ceix").val("");
    }
}

// Endometrium
function horTYes_endm() {
    if ($("#horTYes_endm").is(":checked")) {
        $("#horTD_endm").show();
    } else {
        $("#horTD_endm").hide();
        $("#hormone_Cycles_endm").val("");
    }
}

// Ovary
function horTYes_ovry() {
    if ($("#horTYes_ovry").is(":checked")) {
        $("#horTD_ovry").show();
    } else {
        $("#horTD_ovry").hide();
        $("#hormone_Cycles_ovry").val("");
    }
}

// Breast
function tarTYes() {
    if ($("#tarTYes").is(":checked")) {
        $("#tarTD").show();
    } else {
        $("#tarTD").hide();
        $("#Tar_Cycles").val("");
    }
}

// Head and Neck
function tarTYes_hene() {
    if ($("#tarTYes_hene").is(":checked")) {
        $("#tarTD_hene").show();
    } else {
        $("#tarTD_hene").hide();
        $("#Tar_Cycles_hene").val("");
    }
}

// Ovary
function tarTYes_ovry() {
    if ($("#tarTYes_ovry").is(":checked")) {
        $("#tarTD_ovry").show();
    } else {
        $("#tarTD_ovry").hide();
        $("#Tar_Cycles_ovry").val("");
    }
}

// Endometrium
function tarTYes_endm() {
    if ($("#tarTYes_endm").is(":checked")) {
        $("#tarTD_endm").show();
    } else {
        $("#tarTD_endm").hide();
        $("#Tar_Cycles_endm").val("");
    }
}

// Cervix
function tarTYes_ceix() {
    if ($("#tarTYes_ceix").is(":checked")) {
        $("#tarTD_ceix").show();
    } else {
        $("#tarTD_ceix").hide();
        $("#Tar_Cycles_ceix").val("");
    }
}

// Breast
function pbYes() {
    if ($("#pbYes").is(":checked")) {
        $("#PBN").show();
    } else {
        $("#PBN").hide();
        $("#PBInput").val("");
    }
}

// Head andNeck
function pbYes_hene() {
    if ($("#pbYes_hene").is(":checked")) {
        $("#PBN_hene").show();
    } else {
        $("#PBN_hene").hide();
        $("#PBInput_hene").val("");
    }
}

// Cervix
function pbYes_ceix() {
    if ($("#pbYes_ceix").is(":checked")) {
        $("#PBN_ceix").show();
    } else {
        $("#PBN_ceix").hide();
        $("#PBInput_ceix").val("");
    }
}

// Endometrium
function pbYes_endm() {
    if ($("#pbYes_endm").is(":checked")) {
        $("#PBN_endm").show();
    } else {
        $("#PBN_endm").hide();
        $("#PBInput_endm").val("");
    }
}

// Ovary
function pbYes_ovry() {
    if ($("#pbYes_ovry").is(":checked")) {
        $("#PBN_ovry").show();
    } else {
        $("#PBN_ovry").hide();
        $("#PBInput_ovry").val("");
    }
}

function sharestatusYes() {
    if ($("#radioPartial").is(":checked")) {
        $("#partialSamples").show();
    } else {
        $("#partialSamples").hide();
    }
}

function parity() {
    let parityValue = parseInt($("#parity").val(), 10);
    if (parityValue > 15) {
        parityValue = 0;
        $("#parity").val(parityValue);
    } else if (parityValue < 0) {
        parityValue = 0;
        $("#parity").val(parityValue);
    }

    if (parityValue > 0) {
        $("#noChild").show();
    } else {
        $("#noChild").hide();
        $("#ageFC").hide();
        $("#breFd").hide();
        $("#durFeed").hide();
        $("#numChild").val("");
        $("#ageAtFirstChild").val("");
        $("#dbf").val("");
        $('input[name="breFd"]').prop("checked", false);
    }
}

function parity_ceix() {
    let parityValue = parseInt($("#parity_ceix").val(), 10);
    if (parityValue > 15) {
        parityValue = 0;
        $("#parity_ceix").val(parityValue);
    } else if (parityValue < 0) {
        parityValue = 0;
        $("#parity_ceix").val(parityValue);
    }

    if (parityValue > 0) {
        $("#noChild_ceix").show();
    } else {
        $("#noChild_ceix").hide();
        $("#numChild_ceix").val("");
    }
}

function parity_endm() {
    let parityValue = parseInt($("#parity_endm").val(), 10);
    if (parityValue > 15) {
        parityValue = 0;
        $("#parity_endm").val(parityValue);
    } else if (parityValue < 0) {
        parityValue = 0;
        $("#parity_endm").val(parityValue);
    }

    if (parityValue > 0) {
        $("#noChild_endm").show();
    } else {
        $("#noChild_endm").hide();
        $("#numChild_endm").val("");
    }
}

function parity_ovry() {
    let parityValue = parseInt($("#parity_ovry").val(), 10);
    if (parityValue > 15) {
        parityValue = 0;
        $("#parity_ovry").val(parityValue);
    } else if (parityValue < 0) {
        parityValue = 0;
        $("#parity_ovry").val(parityValue);
    }

    if (parityValue > 0) {
        $("#noChild_ovry").show();
    } else {
        $("#noChild_ovry").hide();
        $("#numChild_ovry").val("");
    }
}

// Ovary
function breFd_ovry() {
    if ($("#breFdYes_ovry").is(":checked")) {
        $("#durFeed_ovry").show();
    } else {
        $("#durFeed_ovry").hide();
        $("#dbf_ovry").val("");
    }
}

function familyHabitToggle_lung() {
    if ($("#familyHistoryCancer1_lung").is(":checked")) {
        $("#relation_Cancer_lung").show();
    } else {
        $("#relation_Cancer_lung").hide();
        $("#familyRelation_lung").val("");
        $("#familyCancerType_lung").val("");
    }
}

function ExistComorbidity_lung() {
    if ($("#ECH1_lung").is(":checked")) {
        $("#cvSym_lung").show();
    } else {
        $("#cvSym_lung").hide();
        const dropdownContainer = document.getElementsByClassName("cmd_lung");
        Array.from(dropdownContainer).forEach((container) => {
            container.innerHTML = "";
        });
    }
}

function IHCMarker_lung() {
    if ($("#IHC_yes_lung").is(":checked")) {
        $("#ihcDescr_lung").show();
        $("#pdl1_container_lung").show();
    } else {
        $("#ihcDescr_lung").hide();
        $("#pdl1_container_lung").hide();
        $("#IHC_Description_lung").val("");
        $("#pdl1_lung").val("");
    }
}

function GeneticT_lung() {
    if ($("#gt_yes_lung").is(":checked")) {
        $("#dt_Desc_lung").show();
        $("#gtrs_lung").show();
    } else {
        $("#dt_Desc_lung").hide();
        $("#gtrs_lung").hide();
        $("#gtr_lung").val("");
        $("#GT_Description_lung").val("");
    }
}

function pType_lung() {
    const showType = ["op38", "op36", "op39", "op40", "op41", "op42", "op43"];
    const option = $("#pType_lung").val();
    if (showType.includes(option)) {
        $("#pType_Oth_lung").prop("disabled", false);
    } else {
        $("#pType_Oth_lung").prop("disabled", true).val("");
    }
    if (option === "op22") {
        $("#pleC_C_lung").show();
    } else {
        $("#pleC_C_lung").hide();
        $("#pleC_lung").val("");
    }
    if (option === "op23") {
        $("#pFAC_C_lung").show();
        $("#pPMSC_C_lung").show();
    } else {
        $("#pFAC_C_lung").hide();
        $("#pFAC_lung").val("");
        $("#pPMSC_C_lung").hide();
        $("#pPMSC_lung").val("");
    }
    if (option === "op24") {
        $("#pNCCC_C_lung").show();
        $("#pNCCC_S_C_lung").show();
        $("#pSC_C_lung").show();
        $("#pSC_S_C_lung").show();
    } else {
        $("#pNCCC_C_lung").hide();
        $("#pNCCC_lung").val("");
        $("#pNCCC_S_C_lung").hide();
        $("#pNCCC_S_lung").val("");
        $("#pSC_C_lung").hide();
        $("#pSC_lung").val("");
        $("#pSC_S_C_lung").hide();
        $("#pSC_S_lung").val("");
    }
}

function pleC_lung() {
    const option = $("#pleC_lung").val();
    if (["op1", "op2", "op3", "op4", "op5", "op6"].includes(option)) {
        $("#pleC_specify_lung").prop("disabled", false);
    } else {
        $("#pleC_specify_lung").prop("disabled", true).val("");
    }
}

function pGrade_lung() {
    const option = $("#grade_lung").val();
    if (["grade6", "grade7", "grade8"].includes(option)) {
        $("#grade_Oth_lung").prop("disabled", false);
    } else {
        $("#grade_Oth_lung").prop("disabled", true).val("");
    }
}

function VPI_lung() {
    const option = $("#VPI_lung").val();
    if (["op4"].includes(option)) {
        $("#VPI_Oth_lung").prop("disabled", false);
    } else {
        $("#VPI_Oth_lung").prop("disabled", true).val("");
    }
}

function DIOther_lung() {
    const option = $("#DIOther_lung").val();
    if (["op3"].includes(option)) {
        $("#DIOther_Oth_lung").prop("disabled", false);
    } else {
        $("#DIOther_Oth_lung").prop("disabled", true).val("");
    }
}

function LVI_lung() {
    const option = $("#LVI_lung").val();
    if (["op3"].includes(option)) {
        $("#LVI_Oth_lung").prop("disabled", false);
    } else {
        $("#LVI_Oth_lung").prop("disabled", true).val("");
    }
    if (["op2"].includes(option)) {
        $("#LVI_P_C_lung").show();
    } else {
        $("#LVI_P_C_lung").hide();
    }
}

function LVI_P_lung() {
    const option = $("#LVI_P_lung").val();
    if (["op4"].includes(option)) {
        $("#LVI_P_Oth_lung").prop("disabled", false);
    } else {
        $("#LVI_P_Oth_lung").prop("disabled", true).val("");
    }
}

function smsts_lung() {
    const option = $("#smsts_lung").val();
    if (["op3", "op4", "op5"].includes(option)) {
        $("#smsts_text_lung").prop("disabled", false);
    } else {
        $("#smsts_text_lung").prop("disabled", true).val("");
    }
    if (["op1"].includes(option)) {
        $("#cmim_C_lung").show();
        $("#dITCM_C_lung").show();
    } else {
        $("#cmim_C_lung").hide();
        $("#dITCM_C_lung").hide();
        $("#dITCM_lung").val("");
        $("#dITCM_lung").val("");
    }
    if (["op2"].includes(option)) {
        $("#mInvT_C_lung").show();
    } else {
        $("#mInvT_C_lung").hide();
        $("#mInvT_lung").val("");
    }
}

function smstsN_lung() {
    const option = $("#smstsN_lung").val();
    if (["op2", "op3", "op4", "op5", "op6", "op7"].includes(option)) {
        $("#smstsN_text_lung").prop("disabled", false);
    } else {
        $("#smstsN_text_lung").prop("disabled", true).val("");
    }
}

function rlnsts_lung() {
    if ($("#rlnsts_rlnsts_lung").is(":checked")) {
        $("#rlnsts_oth_lung").prop("disabled", false);
    } else {
        $("#rlnsts_oth_lung").prop("disabled", true).val("");
    }
}

function pPatterns_lung() {
    const option = $("#pPat_lung").val();
    if (["op2", "op3", "op4", "op5", "op6", "op7", "op8"].includes(option)) {
        $("#pPat_Oth_lung").prop("disabled", false);
    } else {
        $("#pPat_Oth_lung").prop("disabled", true).val("");
    }
}

function NactYes_lung() {
    if ($("#NACTYes_lung").is(":checked")) {
        $("#nactDC_lung").show();
        $("#nactDLC_lung").show();
        $("#nactTE_lung").show();
    } else {
        $("#nactDC_lung").hide();
        $("#nactDLC_lung").hide();
        $("#nactTE_lung").hide();
        $("#nactEff_lung").val("");
        $("#NACT_cycle_lung").val("");
        $("#NACT_cycle_D_lung").val("");
    }
}

function TreatmentEff_lung() {
    if ($("#nactEff_lung").val() === "op3") {
        $("#pRVT_C_lung").show();
        $("#pN_C_lung").show();
        $("#pS_C_lung").show();
        $("#inf_C_lung").show();
    } else {
        $("#pRVT_C_lung").hide();
        $("#pN_C_lung").hide();
        $("#pS_C_lung").hide();
        $("#inf_C_lung").hide();
        $("#pRVT_lung").val("");
        $("#pN_lung").val("");
        $("#pS_lung").val("");
        $("#inf_lung").val("");
    }
}

function pRVT_C_lung() {
    const option = $("#pRVT_lung").val();
    const $input = $("#pRVT_Oth_lung");
    const isReadOnly = isReadOnlyViewMode(localStorage.getItem("mode"));

    if (!["op1", "op2", "op3"].includes(option)) {
        $input.prop("disabled", true);
        $input.val("");
        $input.attr({
            placeholder: "",
            type: "text",
        });
        return;
    }

    $input.prop("disabled", isReadOnly);

    switch (option) {
        case "op1":
            $input.attr({
                placeholder: "Percentage %",
                type: "number",
            });
            break;

        case "op2":
            $input.attr({
                placeholder: "Specify",
                type: "text",
            });
            break;

        case "op3":
            $input.attr({
                placeholder: "",
                type: "text",
            });
            break;
    }
}

function pN_C_lung() {
    const option = $("#pN_lung").val();
    const $input = $("#pN_Oth_lung");
    const isReadOnly = isReadOnlyViewMode(localStorage.getItem("mode"));

    if (["op1", "op2", "op3"].includes(option)) {
        $input.prop("disabled", isReadOnly);

        if (option === "op1") {
            $input.attr("placeholder", "Percentage %");
            $input.attr("type", "number");
        } else if (option === "op2") {
            $input.attr("placeholder", "Specify");
            $input.attr("type", "text");
        } else if (option === "op3") {
            $input.attr("placeholder", "");
            $input.attr("type", "text");
        } else {
            $input.prop("disabled", true);
            $input.val("");
            $input.attr("placeholder", "");
            $input.attr("type", "text");
        }
    } else {
        $input.prop("disabled", true);
        $input.val("");
        $input.attr("placeholder", "");
        $input.attr("type", "text");
    }
}

function pS_C_lung() {
    const option = $("#pS_lung").val();
    const $input = $("#pS_Oth_lung");
    const isReadOnly = isReadOnlyViewMode(localStorage.getItem("mode"));

    if (["op1", "op2", "op3"].includes(option)) {
        $input.prop("disabled", isReadOnly);

        if (option === "op1") {
            $input.attr("placeholder", "Percentage %");
            $input.attr("type", "number");
        } else if (option === "op2") {
            $input.attr("placeholder", "Specify");
            $input.attr("type", "text");
        } else if (option === "op3") {
            $input.attr("placeholder", "");
            $input.attr("type", "text");
        } else {
            $input.prop("disabled", true);
            $input.val("");
            $input.attr("placeholder", "");
            $input.attr("type", "text");
        }
    } else {
        $input.prop("disabled", true);
        $input.val("");
        $input.attr("placeholder", "");
        $input.attr("type", "text");
    }
}

function actYes_lung() {
    if ($("#ACTYes_lung").is(":checked")) {
        $("#actDC_lung").show();
        $("#actDLC_lung").show();
    } else {
        $("#actDC_lung").hide();
        $("#actDLC_lung").hide();
        $("#actDrugCycles_lung").val("");
        $("#actDateLastCycle_lung").val("");
    }
}
function toggleMetastasisFields_lung() {
    const isMetastasisSampleYes = $("#MetastasisSampleY_lung").is(":checked");
    const isDenovoYes = $("#denovoYes_lung").is(":checked");
    if (isMetastasisSampleYes) {
        $("#eventinfo_lung").show();
    } else {
        $("#eventinfo_lung").hide();
        $("#eventinfo_lung").val("");
    }

    if (isMetastasisSampleYes || isDenovoYes) {
        $("#mptA_lung").show();
        $("#mptS_lung").show();
        $("#syncT_C_lung").show();
    } else {
        $("#mptA_lung").hide();
        $("#mptS_lung").hide();
        $("#syncT_C_lung").hide();
        $("#mpt_age_lung").val("");
        $("#mpt_site_lung").val("");
        $("#syncT_C_lung").val("");
    }
}
function toggle_mptS() {
    const isSyncPresent = $("#mpt_site_lung").val();
    if (["op1", "op2", "op3", "op4", "op5", "op6", "op7"].includes(isSyncPresent)) {
        $("#mpt_site_Oth_lung").prop("disabled", false);
    } else {
        $("#mpt_site_Oth_lung").prop("disabled", true || isReadOnlyViewMode(mode));
        $("#mpt_site_Oth_lung").val("");
    }
}
function toggleSyncT() {
    const isSyncPresent = $("#syncT_lung").val();
    if (isSyncPresent === "op2") {
        $("#priT_C_lung").show();
        $("#specID_C_lung").show();
    } else {
        $("#priT_C_lung").hide();
        $("#priT_lung").val("");
        $("#specID_C_lung").hide();
        $("#specID_lung").val("");
    }
}
function bloodSample_lung() {
    if ($("#bloodSampleY_lung").is(":checked")) {
        $("#plasmatubes_lung").show();
        $("#serumtubes_lung").show();
        $("#bufferCoatTubes_lung").show();
    } else if ($("#bloodSampleN_lung").is(":checked")) {
        $("#plasmatubes_lung").hide();
        $("#serumtubes_lung").hide();
        $("#bufferCoatTubes_lung").hide();
        $("#PlasmagridNo_lung").val("");
        $("#SerumgridNo_lung").val("");
        $("#bufferCoatgridNo_lung").val("");
        let pGrids = localStorage.getItem("LocalPlasma");
        let sGrids = localStorage.getItem("LocalSerum");
        let bcGrids = localStorage.getItem("LocalBuffy");

        if (pGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let pGridsArray = pGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !pGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalPlasma");
        }
        if (sGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let sGridsArray = sGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !sGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalSerum");
        }
        if (bcGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let bcGridsArray = bcGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !bcGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalBuffy");
        }
    }
}
function otherSample_lung() {
    if ($("#otherSampleY_lung").is(":checked")) {
        $("#oSampleTubes_lung").show();
        $("#oSampleDesc_lung").show();
    } else if ($("#otherSampleN_lung").is(":checked")) {
        $("#oSampleTubes_lung").hide();
        $("#oSampleDesc_lung").hide();
        $("#OSgridNo_lung").val("");
        $("#otSampleDesc_lung").val("");

        let osGrids = localStorage.getItem("LocalOther");

        if (osGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");
            let mainGridsArray = mainGrids.split(",");
            let osGridsArray = osGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !osGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalOther");
        }
    }
}
function specimenSample_lung() {
    if ($("#specimenSampleY_lung").is(":checked")) {
        $("#countFttubes_lung").show();
        $("#fttubes_lung").show();
        $("#countFntubes_lung").show();
        $("#fntubes_lung").show();
    } else if ($("#specimenSampleN_lung").is(":checked")) {
        $("#countFttubes_lung").hide();
        $("#fttubes_lung").hide();
        $("#countFntubes_lung").hide();
        const spgrid = [];
        localStorage.removeItem("selectedSGrid");
        localStorage.removeItem("LocalFN");
        localStorage.removeItem("LocalFT");
        $("#fntubes_lung").hide();
        $("#ftgrid_lung").val("");
        $("#fngrid_lung").val("");
        $("#ft_tubes_lung").val("0");
        $("#fn_tubes_lung").val("0");
    }
}
function rltSample_lung() {
    if ($("#rltSampleY_lung").is(":checked")) {
        $("#rltSampleTubes_lung").show();
    } else if ($("#rltSampleN_lung").is(":checked")) {
        localStorage.removeItem("LocalRltGrid");
        localStorage.removeItem("rltSelectedGrid");
        $("#rltSampleTubes_lung").hide();
        $("#rltSgridNo_lung").val("");
    }
}

function pcbSample_lung() {
    if ($("#pcbSampleY_lung").is(":checked")) {
        $("#pcbViable_lung").show();
        if ($("#pcbVY_lung").is(":checked")) {
            $("#pcbSampleTubes_lung").show();
        }
    } else if ($("#pcbSampleN_lung").is(":checked")) {
        $("#pcbSampleTubes_lung").hide();
        $('input[name="pcbV_lung"]').prop("checked", false);
        $("#pcbViable_lung").hide();
        $("#pcSgridNo_lung").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}
function sampleReceive_lung() {
    if ($("#radioprocessed1_lung").is(":checked")) {
        $("#receiveAllSample_lung").show();
        $("#processAllSample_lung").show();
        $("#AllSamplesProcess_lung").show();
        $("#BprocessedBy_lung").val("");
        $("#bloodSampleReceivedDate_lung").val("");
        $("#bloodSampleReceivedTime_lung").val("");
        $("#bloodSampleProcessedDate_lung").val("");
        $("#bloodSampleProcessedTime_lung").val("");
        $("#SprocessedBy_lung").val("");
        $("#SpecimenSampleReceivedDate_lung").val("");
        $("#SpecimenSampleReceivedTime_lung").val("");
        $("#SpecimenSampleProcessedDate_lung").val("");
        $("#SpecimenSampleProcessedTime_lung").val("");
        $("#OprocessedBy_lung").val("");
        $("#OtherSampleReceivedDate_lung").val("");
        $("#OtherSampleReceivedTime_lung").val("");
        $("#OtherSampleProcessedDate_lung").val("");
        $("#OtherSampleProcessedTime_lung").val("");
        $("#RLTprocessedBy_lung").val("");
        $("#RLTSampleReceivedDate_lung").val("");
        $("#RLTSampleReceivedTime_lung").val("");
        $("#RLTSampleProcessedDate_lung").val("");
        $("#RLTSampleProcessedTime_lung").val("");
        $("#PCprocessedBy_lung").val("");
        $("#PCSampleReceivedDate_lung").val("");
        $("#PCSampleReceivedTime_lung").val("");
        $("#PCSampleProcessedDate_lung").val("");
        $("#PCSampleProcessedTime_lung").val("");
    } else if ($("#radioprocessed2_lung").is(":checked")) {
        $("#receiveAllSample_lung").hide();
        $("#processAllSample_lung").hide();
        $("#AllSamplesProcess_lung").hide();
        $("#processedBy_lung").val("");
        $("#sampleReceivedDate_lung").val("");
        $("#sampleReceivedTime_lung").val("");
        $("#sampleProcessedDate_lung").val("");
        $("#sampleProcessedTime_lung").val("");
    } else if (!$("#radioprocessed1_lung").is(":checked") && !$("#radioprocessed2_lung").is(":checked")) {
        $("#receiveAllSample_lung").hide();
        $("#processAllSample_lung").hide();
        $("#AllSamplesProcess_lung").hide();
        $("#processedBy_lung").val("");
        $("#sampleReceivedDate_lung").val("");
        $("#sampleReceivedTime_lung").val("");
        $("#sampleProcessedDate_lung").val("");
        $("#sampleProcessedTime_lung").val("");
        $("#BprocessedBy_lung").val("");
        $("#bloodSampleReceivedDate_lung").val("");
        $("#bloodSampleReceivedTime_lung").val("");
        $("#bloodSampleProcessedDate_lung").val("");
        $("#bloodSampleProcessedTime_lung").val("");
        $("#SprocessedBy_lung").val("");
        $("#SpecimenSampleReceivedDate_lung").val("");
        $("#SpecimenSampleReceivedTime_lung").val("");
        $("#SpecimenSampleProcessedDate_lung").val("");
        $("#SpecimenSampleProcessedTime_lung").val("");
        $("#OprocessedBy_lung").val("");
        $("#OtherSampleReceivedDate_lung").val("");
        $("#OtherSampleReceivedTime_lung").val("");
        $("#OtherSampleProcessedDate_lung").val("");
        $("#OtherSampleProcessedTime_lung").val("");
    }
    if ($("#radioprocessed2_lung").is(":checked") && $("#bloodSampleY_lung").is(":checked")) {
        $("#receiveBloodSample_lung").show();
        $("#processBloodSample_lung").show();
        $("#BloodSamplesProcess_lung").show();
    } else {
        $("#receiveBloodSample_lung").hide();
        $("#processBloodSample_lung").hide();
        $("#BloodSamplesProcess_lung").hide();
    }
    if ($("#radioprocessed2_lung").is(":checked") && $("#specimenSampleY_lung").is(":checked")) {
        $("#receiveSpecimenSample_lung").show();
        $("#processSpecimenSample_lung").show();
        $("#SpecimenSamplesProcess_lung").show();
    } else {
        $("#receiveSpecimenSample_lung").hide();
        $("#processSpecimenSample_lung").hide();
        $("#SpecimenSamplesProcess_lung").hide();
    }
    if ($("#radioprocessed2_lung").is(":checked") && $("#otherSampleY_lung").is(":checked")) {
        $("#receiveOtherSample_lung").show();
        $("#processOtherSample_lung").show();
        $("#OtherSamplesProcess_lung").show();
    } else {
        $("#receiveOtherSample_lung").hide();
        $("#processOtherSample_lung").hide();
        $("#OtherSamplesProcess_lung").hide();
    }
    if ($("#radioprocessed2_lung").is(":checked") && $("#rltSampleY_lung").is(":checked")) {
        $("#receiveRLTSample_lung").show();
        $("#processRLTSample_lung").show();
        $("#RLTSamplesProcess_lung").show();
    } else {
        $("#receiveRLTSample_lung").hide();
        $("#processRLTSample_lung").hide();
        $("#RLTSamplesProcess_lung").hide();
    }
    if ($("#radioprocessed2_lung").is(":checked") && $("#pcbSampleY_lung").is(":checked")) {
        $("#receivePCSample_lung").show();
        $("#processPCSample_lung").show();
        $("#PCSamplesProcess_lung").show();
    } else {
        $("#receivePCSample_lung").hide();
        $("#processPCSample_lung").hide();
        $("#PCSamplesProcess_lung").hide();
    }
}
function RadioTYes_lung() {
    if ($("#RTYes_lung").is(":checked")) {
        $("#rtDC1_lung").show();
        $("#rtDC2_lung").show();
        $("#rtDC3_lung").show();
        $("#rtDLC_lung").show();
    } else {
        $("#rtDC1_lung").hide();
        $("#rtDC2_lung").hide();
        $("#rtDC3_lung").hide();
        $("#rtDLC_lung").hide();
        $("#rtDetails1_lung").val("");
        $("#rtDetails2_lung").val("");
        $("#rtDetails3_lung").val("");
        $("#radiotherapyLastCycleDate_lung").val("");
    }
}
function pbYes_lung() {
    if ($("#pbYes_lung").is(":checked")) {
        $("#PBN_lung").show();
    } else {
        $("#PBN_lung").hide();
        $("#PBInput_lung").val("");
    }
}
function specimenSample_colo() {
    if ($("#specimenSampleY_colo").is(":checked")) {
        $("#countFttubes_colo").show();
        $("#fttubes_colo").show();
        $("#countFntubes_colo").show();
        $("#fntubes_colo").show();
    } else if ($("#specimenSampleN_colo").is(":checked")) {
        $("#countFttubes_colo").hide();
        $("#fttubes_colo").hide();
        $("#countFntubes_colo").hide();
        $("#fntubes_colo").hide();
        const spgrid = [];
        localStorage.removeItem("selectedSGrid");
        localStorage.removeItem("LocalFN");
        localStorage.removeItem("LocalFT");
        $("#ftgrid_colo").val("");
        $("#fngrid_colo").val("");
        $("#ft_tubes_colo").val("0");
        $("#fn_tubes_colo").val("0");
    }
}
function bloodSample_colo() {
    if ($("#bloodSampleY_colo").is(":checked")) {
        $("#plasmatubes_colo").show();
        $("#serumtubes_colo").show();
        $("#bufferCoatTubes_colo").show();
    } else if ($("#bloodSampleN_colo").is(":checked")) {
        $("#plasmatubes_colo").hide();
        $("#serumtubes_colo").hide();
        $("#bufferCoatTubes_colo").hide();
        $("#PlasmagridNo_colo").val("");
        $("#SerumgridNo_colo").val("");
        $("#bufferCoatgridNo_colo").val("");
        let pGrids = localStorage.getItem("LocalPlasma");
        let sGrids = localStorage.getItem("LocalSerum");
        let bcGrids = localStorage.getItem("LocalBuffy");

        if (pGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let pGridsArray = pGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !pGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalPlasma");
        }
        if (sGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let sGridsArray = sGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !sGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalSerum");
        }
        if (bcGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let bcGridsArray = bcGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !bcGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalBuffy");
        }
    }
}
function otherSample_colo() {
    if ($("#otherSampleY_colo").is(":checked")) {
        $("#oSampleTubes_colo").show();
        $("#oSampleDesc_colo").show();
    } else if ($("#otherSampleN_colo").is(":checked")) {
        $("#oSampleTubes_colo").hide();
        $("#oSampleDesc_colo").hide();
        $("#OSgridNo_colo").val("");
        $("#otSampleDesc_colo").val("");

        let osGrids = localStorage.getItem("LocalOther");

        if (osGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");
            let mainGridsArray = mainGrids.split(",");
            let osGridsArray = osGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !osGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalOther");
        }
    }
}
function rltSample_colo() {
    if ($("#rltSampleY_colo").is(":checked")) {
        $("#rltSampleTubes_colo").show();
    } else if ($("#rltSampleN_colo").is(":checked")) {
        localStorage.removeItem("LocalRltGrid");
        localStorage.removeItem("rltSelectedGrid");
        $("#rltSampleTubes_colo").hide();
        $("#rltSgridNo_colo").val("");
    }
}
function pcbSample_colo() {
    if ($("#pcbSampleY_colo").is(":checked")) {
        $("#pcbViable_colo").show();
        if ($("#pcbVY_colo").is(":checked")) {
            $("#pcbSampleTubes_colo").show();
        }
    } else if ($("#pcbSampleN_colo").is(":checked")) {
        $("#pcbSampleTubes_colo").hide();
        $('input[name="pcbV_colo"]').prop("checked", false);
        $("#pcbViable_colo").hide();
        $("#pcbSgridNo_colo").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}
function NactYes_colo() {
    if ($("#NACTYes_colo").is(":checked")) {
        $("#nactDC_colo").show();
        $("#nactDLC_colo").show();
        $("#nactTE_colo").show();
    } else {
        $("#nactDC_colo").hide();
        $("#nactDLC_colo").hide();
        $("#nactTE_colo").hide();
        $("#NACT_cycle_colo").val("");
        $("#NACT_cycle_D_colo").val("");
        $("#nactEff_colo").val("").trigger("change");
    }
}
function sampleReceive_colo() {
    if ($("#radioprocessed1_colo").is(":checked")) {
        $("#receiveAllSample_colo").show();
        $("#processAllSample_colo").show();
        $("#AllSamplesProcess_colo").show();
        $("#BprocessedBy_colo").val("");
        $("#bloodSampleReceivedDate_colo").val("");
        $("#bloodSampleReceivedTime_colo").val("");
        $("#bloodSampleProcessedDate_colo").val("");
        $("#bloodSampleProcessedTime_colo").val("");
        $("#SprocessedBy_colo").val("");
        $("#SpecimenSampleReceivedDate_colo").val("");
        $("#SpecimenSampleReceivedTime_colo").val("");
        $("#SpecimenSampleProcessedDate_colo").val("");
        $("#SpecimenSampleProcessedTime_colo").val("");
        $("#OprocessedBy_colo").val("");
        $("#OtherSampleReceivedDate_colo").val("");
        $("#OtherSampleReceivedTime_colo").val("");
        $("#OtherSampleProcessedDate_colo").val("");
        $("#OtherSampleProcessedTime_colo").val("");
        $("#RLTprocessedBy_colo").val("");
        $("#RLTSampleReceivedDate_colo").val("");
        $("#RLTSampleReceivedTime_colo").val("");
        $("#RLTSampleProcessedDate_colo").val("");
        $("#RLTSampleProcessedTime_colo").val("");
        $("#PCprocessedBy_colo").val("");
        $("#PCSampleReceivedDate_colo").val("");
        $("#PCSampleReceivedTime_colo").val("");
        $("#PCSampleProcessedDate_colo").val("");
        $("#PCSampleProcessedTime_colo").val("");
    } else if ($("#radioprocessed2_colo").is(":checked")) {
        $("#receiveAllSample_colo").hide();
        $("#processAllSample_colo").hide();
        $("#AllSamplesProcess_colo").hide();
        $("#processedBy_colo").val("");
        $("#sampleReceivedDate_colo").val("");
        $("#sampleReceivedTime_colo").val("");
        $("#sampleProcessedDate_colo").val("");
        $("#sampleProcessedTime_colo").val("");
    } else if (!$("#radioprocessed1_colo").is(":checked") && !$("#radioprocessed2_colo").is(":checked")) {
        $("#receiveAllSample_colo").hide();
        $("#processAllSample_colo").hide();
        $("#AllSamplesProcess_colo").hide();
        $("#processedBy_colo").val("");
        $("#sampleReceivedDate_colo").val("");
        $("#sampleReceivedTime_colo").val("");
        $("#sampleProcessedDate_colo").val("");
        $("#sampleProcessedTime_colo").val("");
        $("#BprocessedBy_colo").val("");
        $("#bloodSampleReceivedDate_colo").val("");
        $("#bloodSampleReceivedTime_colo").val("");
        $("#bloodSampleProcessedDate_colo").val("");
        $("#bloodSampleProcessedTime_colo").val("");
        $("#SprocessedBy_colo").val("");
        $("#SpecimenSampleReceivedDate_colo").val("");
        $("#SpecimenSampleReceivedTime_colo").val("");
        $("#SpecimenSampleProcessedDate_colo").val("");
        $("#SpecimenSampleProcessedTime_colo").val("");
        $("#OprocessedBy_colo").val("");
        $("#OtherSampleReceivedDate_colo").val("");
        $("#OtherSampleReceivedTime_colo").val("");
        $("#OtherSampleProcessedDate_colo").val("");
        $("#OtherSampleProcessedTime_colo").val("");
    }
    if ($("#radioprocessed2_colo").is(":checked") && $("#bloodSampleY_colo").is(":checked")) {
        $("#receiveBloodSample_colo").show();
        $("#processBloodSample_colo").show();
        $("#BloodSamplesProcess_colo").show();
    } else {
        $("#receiveBloodSample_colo").hide();
        $("#processBloodSample_colo").hide();
        $("#BloodSamplesProcess_colo").hide();
    }
    if ($("#radioprocessed2_colo").is(":checked") && $("#specimenSampleY_colo").is(":checked")) {
        $("#receiveSpecimenSample_colo").show();
        $("#processSpecimenSample_colo").show();
        $("#SpecimenSamplesProcess_colo").show();
    } else {
        $("#receiveSpecimenSample_colo").hide();
        $("#processSpecimenSample_colo").hide();
        $("#SpecimenSamplesProcess_colo").hide();
    }
    if ($("#radioprocessed2_colo").is(":checked") && $("#otherSampleY_colo").is(":checked")) {
        $("#receiveOtherSample_colo").show();
        $("#processOtherSample_colo").show();
        $("#OtherSamplesProcess_colo").show();
    } else {
        $("#receiveOtherSample_colo").hide();
        $("#processOtherSample_colo").hide();
        $("#OtherSamplesProcess_colo").hide();
    }
    if ($("#radioprocessed2_colo").is(":checked") && $("#rltSampleY_colo").is(":checked")) {
        $("#receiveRLTSample_colo").show();
        $("#processRLTSample_colo").show();
        $("#RLTSamplesProcess_colo").show();
    } else {
        $("#receiveRLTSample_colo").hide();
        $("#processRLTSample_colo").hide();
        $("#RLTSamplesProcess_colo").hide();
    }
    if ($("#radioprocessed2_colo").is(":checked") && $("#pcbSampleY_colo").is(":checked")) {
        $("#receivePCSample_colo").show();
        $("#processPCSample_colo").show();
        $("#PCSamplesProcess_colo").show();
    } else {
        $("#receivePCSample_colo").hide();
        $("#processPCSample_colo").hide();
        $("#PCSamplesProcess_colo").hide();
    }
}
function specimenSample_rect() {
    if ($("#specimenSampleY_rect").is(":checked")) {
        $("#countFttubes_rect").show();
        $("#fttubes_rect").show();
        $("#countFntubes_rect").show();
        $("#fntubes_rect").show();
    } else if ($("#specimenSampleN_rect").is(":checked")) {
        $("#countFttubes_rect").hide();
        $("#fttubes_rect").hide();
        $("#countFntubes_rect").hide();
        $("#fntubes_rect").hide();
        const spgrid = [];
        localStorage.removeItem("selectedSGrid");
        localStorage.removeItem("LocalFN");
        localStorage.removeItem("LocalFT");
        $("#ftgrid_rect").val("");
        $("#fngrid_rect").val("");
        $("#ft_tubes_rect").val("0");
        $("#fn_tubes_rect").val("0");
    }
}
function bloodSample_rect() {
    if ($("#bloodSampleY_rect").is(":checked")) {
        $("#plasmatubes_rect").show();
        $("#serumtubes_rect").show();
        $("#bufferCoatTubes_rect").show();
    } else if ($("#bloodSampleN_rect").is(":checked")) {
        $("#plasmatubes_rect").hide();
        $("#serumtubes_rect").hide();
        $("#bufferCoatTubes_rect").hide();
        $("#PlasmagridNo_rect").val("");
        $("#SerumgridNo_rect").val("");
        $("#bufferCoatgridNo_rect").val("");
        let pGrids = localStorage.getItem("LocalPlasma");
        let sGrids = localStorage.getItem("LocalSerum");
        let bcGrids = localStorage.getItem("LocalBuffy");

        if (pGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let pGridsArray = pGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !pGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalPlasma");
        }
        if (sGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let sGridsArray = sGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !sGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalSerum");
        }
        if (bcGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let bcGridsArray = bcGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !bcGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalBuffy");
        }
    }
}
function otherSample_rect() {
    if ($("#otherSampleY_rect").is(":checked")) {
        $("#oSampleTubes_rect").show();
        $("#oSampleDesc_rect").show();
    } else if ($("#otherSampleN_rect").is(":checked")) {
        $("#oSampleTubes_rect").hide();
        $("#oSampleDesc_rect").hide();
        $("#OSgridNo_rect").val("");
        $("#otSampleDesc_rect").val("");

        let osGrids = localStorage.getItem("LocalOther");

        if (osGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");
            let mainGridsArray = mainGrids.split(",");
            let osGridsArray = osGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !osGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalOther");
        }
    }
}
function rltSample_rect() {
    if ($("#rltSampleY_rect").is(":checked")) {
        $("#rltSampleTubes_rect").show();
    } else if ($("#rltSampleN_rect").is(":checked")) {
        localStorage.removeItem("LocalRltGrid");
        localStorage.removeItem("rltSelectedGrid");
        $("#rltSampleTubes_rect").hide();
        $("#rltSgridNo_rect").val("");
    }
}
function pcbSample_rect() {
    if ($("#pcbSampleY_rect").is(":checked")) {
        $("#pcbViable_rect").show();
        if ($("#pcbVY_rect").is(":checked")) {
            $("#pcbSampleTubes_rect").show();
        }
    } else if ($("#pcbSampleN_rect").is(":checked")) {
        $("#pcbSampleTubes_rect").hide();
        $('input[name="pcbV_rect"]').prop("checked", false);
        $("#pcbViable_rect").hide();
        $("#pcbSgridNo_rect").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}
function NactYes_rect() {
    if ($("#NACTYes_rect").is(":checked")) {
        $("#nactDC_rect").show();
        $("#nactDLC_rect").show();
        $("#nactTE_rect").show();
    } else {
        $("#nactDC_rect").hide();
        $("#nactDLC_rect").hide();
        $("#nactTE_rect").hide();
        $("#NACT_cycle_rect").val("");
        $("#NACT_cycle_D_rect").val("");
        $("#nactEff_rect").val("").trigger("change");
    }
}
function sampleReceive_rect() {
    if ($("#radioprocessed1_rect").is(":checked")) {
        $("#receiveAllSample_rect").show();
        $("#processAllSample_rect").show();
        $("#AllSamplesProcess_rect").show();
        $("#BprocessedBy_rect").val("");
        $("#bloodSampleReceivedDate_rect").val("");
        $("#bloodSampleReceivedTime_rect").val("");
        $("#bloodSampleProcessedDate_rect").val("");
        $("#bloodSampleProcessedTime_rect").val("");
        $("#SprocessedBy_rect").val("");
        $("#SpecimenSampleReceivedDate_rect").val("");
        $("#SpecimenSampleReceivedTime_rect").val("");
        $("#SpecimenSampleProcessedDate_rect").val("");
        $("#SpecimenSampleProcessedTime_rect").val("");
        $("#OprocessedBy_rect").val("");
        $("#OtherSampleReceivedDate_rect").val("");
        $("#OtherSampleReceivedTime_rect").val("");
        $("#OtherSampleProcessedDate_rect").val("");
        $("#OtherSampleProcessedTime_rect").val("");
        $("#RLTprocessedBy_rect").val("");
        $("#RLTSampleReceivedDate_rect").val("");
        $("#RLTSampleReceivedTime_rect").val("");
        $("#RLTSampleProcessedDate_rect").val("");
        $("#RLTSampleProcessedTime_rect").val("");
        $("#PCprocessedBy_rect").val("");
        $("#PCSampleReceivedDate_rect").val("");
        $("#PCSampleReceivedTime_rect").val("");
        $("#PCSampleProcessedDate_rect").val("");
        $("#PCSampleProcessedTime_rect").val("");
    } else if ($("#radioprocessed2_rect").is(":checked")) {
        $("#receiveAllSample_rect").hide();
        $("#processAllSample_rect").hide();
        $("#AllSamplesProcess_rect").hide();
        $("#processedBy_rect").val("");
        $("#sampleReceivedDate_rect").val("");
        $("#sampleReceivedTime_rect").val("");
        $("#sampleProcessedDate_rect").val("");
        $("#sampleProcessedTime_rect").val("");
    } else if (!$("#radioprocessed1_rect").is(":checked") && !$("#radioprocessed2_rect").is(":checked")) {
        $("#receiveAllSample_rect").hide();
        $("#processAllSample_rect").hide();
        $("#AllSamplesProcess_rect").hide();
        $("#processedBy_rect").val("");
        $("#sampleReceivedDate_rect").val("");
        $("#sampleReceivedTime_rect").val("");
        $("#sampleProcessedDate_rect").val("");
        $("#sampleProcessedTime_rect").val("");
        $("#BprocessedBy_rect").val("");
        $("#bloodSampleReceivedDate_rect").val("");
        $("#bloodSampleReceivedTime_rect").val("");
        $("#bloodSampleProcessedDate_rect").val("");
        $("#bloodSampleProcessedTime_rect").val("");
        $("#SprocessedBy_rect").val("");
        $("#SpecimenSampleReceivedDate_rect").val("");
        $("#SpecimenSampleReceivedTime_rect").val("");
        $("#SpecimenSampleProcessedDate_rect").val("");
        $("#SpecimenSampleProcessedTime_rect").val("");
        $("#OprocessedBy_rect").val("");
        $("#OtherSampleReceivedDate_rect").val("");
        $("#OtherSampleReceivedTime_rect").val("");
        $("#OtherSampleProcessedDate_rect").val("");
        $("#OtherSampleProcessedTime_rect").val("");
    }
    if ($("#radioprocessed2_rect").is(":checked") && $("#bloodSampleY_rect").is(":checked")) {
        $("#receiveBloodSample_rect").show();
        $("#processBloodSample_rect").show();
        $("#BloodSamplesProcess_rect").show();
    } else {
        $("#receiveBloodSample_rect").hide();
        $("#processBloodSample_rect").hide();
        $("#BloodSamplesProcess_rect").hide();
    }
    if ($("#radioprocessed2_rect").is(":checked") && $("#specimenSampleY_rect").is(":checked")) {
        $("#receiveSpecimenSample_rect").show();
        $("#processSpecimenSample_rect").show();
        $("#SpecimenSamplesProcess_rect").show();
    } else {
        $("#receiveSpecimenSample_rect").hide();
        $("#processSpecimenSample_rect").hide();
        $("#SpecimenSamplesProcess_rect").hide();
    }
    if ($("#radioprocessed2_rect").is(":checked") && $("#otherSampleY_rect").is(":checked")) {
        $("#receiveOtherSample_rect").show();
        $("#processOtherSample_rect").show();
        $("#OtherSamplesProcess_rect").show();
    } else {
        $("#receiveOtherSample_rect").hide();
        $("#processOtherSample_rect").hide();
        $("#OtherSamplesProcess_rect").hide();
    }
    if ($("#radioprocessed2_rect").is(":checked") && $("#rltSampleY_rect").is(":checked")) {
        $("#receiveRLTSample_rect").show();
        $("#processRLTSample_rect").show();
        $("#RLTSamplesProcess_rect").show();
    } else {
        $("#receiveRLTSample_rect").hide();
        $("#processRLTSample_rect").hide();
        $("#RLTSamplesProcess_rect").hide();
    }
    if ($("#radioprocessed2_rect").is(":checked") && $("#pcbSampleY_rect").is(":checked")) {
        $("#receivePCSample_rect").show();
        $("#processPCSample_rect").show();
        $("#PCSamplesProcess_rect").show();
    } else {
        $("#receivePCSample_rect").hide();
        $("#processPCSample_rect").hide();
        $("#PCSamplesProcess_rect").hide();
    }
}
function specimenSample_anal() {
    if ($("#specimenSampleY_anal").is(":checked")) {
        $("#countFttubes_anal").show();
        $("#fttubes_anal").show();
        $("#countFntubes_anal").show();
        $("#fntubes_anal").show();
    } else if ($("#specimenSampleN_anal").is(":checked")) {
        $("#countFttubes_anal").hide();
        $("#fttubes_anal").hide();
        $("#countFntubes_anal").hide();
        $("#fntubes_anal").hide();
        const spgrid = [];
        localStorage.removeItem("selectedSGrid");
        localStorage.removeItem("LocalFN");
        localStorage.removeItem("LocalFT");
        $("#ftgrid_anal").val("");
        $("#fngrid_anal").val("");
        $("#ft_tubes_anal").val("0");
        $("#fn_tubes_anal").val("0");
    }
}
function bloodSample_anal() {
    if ($("#bloodSampleY_anal").is(":checked")) {
        $("#plasmatubes_anal").show();
        $("#serumtubes_anal").show();
        $("#bufferCoatTubes_anal").show();
    } else if ($("#bloodSampleN_anal").is(":checked")) {
        $("#plasmatubes_anal").hide();
        $("#serumtubes_anal").hide();
        $("#bufferCoatTubes_anal").hide();
        $("#PlasmagridNo_anal").val("");
        $("#SerumgridNo_anal").val("");
        $("#bufferCoatgridNo_anal").val("");
        let pGrids = localStorage.getItem("LocalPlasma");
        let sGrids = localStorage.getItem("LocalSerum");
        let bcGrids = localStorage.getItem("LocalBuffy");

        if (pGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let pGridsArray = pGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !pGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalPlasma");
        }
        if (sGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let sGridsArray = sGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !sGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalSerum");
        }
        if (bcGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let bcGridsArray = bcGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !bcGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalBuffy");
        }
    }
}
function otherSample_anal() {
    if ($("#otherSampleY_anal").is(":checked")) {
        $("#oSampleTubes_anal").show();
        $("#oSampleDesc_anal").show();
    } else if ($("#otherSampleN_anal").is(":checked")) {
        $("#oSampleTubes_anal").hide();
        $("#oSampleDesc_anal").hide();
        $("#OSgridNo_anal").val("");
        $("#otSampleDesc_anal").val("");

        let osGrids = localStorage.getItem("LocalOther");

        if (osGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");
            let mainGridsArray = mainGrids.split(",");
            let osGridsArray = osGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !osGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalOther");
        }
    }
}
function rltSample_anal() {
    if ($("#rltSampleY_anal").is(":checked")) {
        $("#rltSampleTubes_anal").show();
    } else if ($("#rltSampleN_anal").is(":checked")) {
        localStorage.removeItem("LocalRltGrid");
        localStorage.removeItem("rltSelectedGrid");
        $("#rltSampleTubes_anal").hide();
        $("#rltSgridNo_anal").val("");
    }
}
function pcbSample_anal() {
    if ($("#pcbSampleY_anal").is(":checked")) {
        $("#pcbViable_anal").show();
        if ($("#pcbVY_anal").is(":checked")) {
            $("#pcbSampleTubes_anal").show();
        }
    } else if ($("#pcbSampleN_anal").is(":checked")) {
        $("#pcbSampleTubes_anal").hide();
        $('input[name="pcbV_anal"]').prop("checked", false);
        $("#pcbViable_anal").hide();
        $("#pcbSgridNo_anal").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}
function NactYes_anal() {
    if ($("#NACTYes_anal").is(":checked")) {
        $("#nactDC_anal").show();
        $("#nactDLC_anal").show();
        $("#nactTE_anal").show();
    } else {
        $("#nactDC_anal").hide();
        $("#nactDLC_anal").hide();
        $("#nactTE_anal").hide();
        $("#NACT_cycle_anal").val("");
        $("#NACT_cycle_D_anal").val("");
        $("#nactEff_anal").val("").trigger("change");
    }
}
function sampleReceive_anal() {
    if ($("#radioprocessed1_anal").is(":checked")) {
        $("#receiveAllSample_anal").show();
        $("#processAllSample_anal").show();
        $("#AllSamplesProcess_anal").show();
        $("#BprocessedBy_anal").val("");
        $("#bloodSampleReceivedDate_anal").val("");
        $("#bloodSampleReceivedTime_anal").val("");
        $("#bloodSampleProcessedDate_anal").val("");
        $("#bloodSampleProcessedTime_anal").val("");
        $("#SprocessedBy_anal").val("");
        $("#SpecimenSampleReceivedDate_anal").val("");
        $("#SpecimenSampleReceivedTime_anal").val("");
        $("#SpecimenSampleProcessedDate_anal").val("");
        $("#SpecimenSampleProcessedTime_anal").val("");
        $("#OprocessedBy_anal").val("");
        $("#OtherSampleReceivedDate_anal").val("");
        $("#OtherSampleReceivedTime_anal").val("");
        $("#OtherSampleProcessedDate_anal").val("");
        $("#OtherSampleProcessedTime_anal").val("");
        $("#RLTprocessedBy_anal").val("");
        $("#RLTSampleReceivedDate_anal").val("");
        $("#RLTSampleReceivedTime_anal").val("");
        $("#RLTSampleProcessedDate_anal").val("");
        $("#RLTSampleProcessedTime_anal").val("");
        $("#PCprocessedBy_anal").val("");
        $("#PCSampleReceivedDate_anal").val("");
        $("#PCSampleReceivedTime_anal").val("");
        $("#PCSampleProcessedDate_anal").val("");
        $("#PCSampleProcessedTime_anal").val("");
    } else if ($("#radioprocessed2_anal").is(":checked")) {
        $("#receiveAllSample_anal").hide();
        $("#processAllSample_anal").hide();
        $("#AllSamplesProcess_anal").hide();
        $("#processedBy_anal").val("");
        $("#sampleReceivedDate_anal").val("");
        $("#sampleReceivedTime_anal").val("");
        $("#sampleProcessedDate_anal").val("");
        $("#sampleProcessedTime_anal").val("");
    } else if (!$("#radioprocessed1_anal").is(":checked") && !$("#radioprocessed2_anal").is(":checked")) {
        $("#receiveAllSample_anal").hide();
        $("#processAllSample_anal").hide();
        $("#AllSamplesProcess_anal").hide();
        $("#processedBy_anal").val("");
        $("#sampleReceivedDate_anal").val("");
        $("#sampleReceivedTime_anal").val("");
        $("#sampleProcessedDate_anal").val("");
        $("#sampleProcessedTime_anal").val("");
        $("#BprocessedBy_anal").val("");
        $("#bloodSampleReceivedDate_anal").val("");
        $("#bloodSampleReceivedTime_anal").val("");
        $("#bloodSampleProcessedDate_anal").val("");
        $("#bloodSampleProcessedTime_anal").val("");
        $("#SprocessedBy_anal").val("");
        $("#SpecimenSampleReceivedDate_anal").val("");
        $("#SpecimenSampleReceivedTime_anal").val("");
        $("#SpecimenSampleProcessedDate_anal").val("");
        $("#SpecimenSampleProcessedTime_anal").val("");
        $("#OprocessedBy_anal").val("");
        $("#OtherSampleReceivedDate_anal").val("");
        $("#OtherSampleReceivedTime_anal").val("");
        $("#OtherSampleProcessedDate_anal").val("");
        $("#OtherSampleProcessedTime_anal").val("");
    }
    if ($("#radioprocessed2_anal").is(":checked") && $("#bloodSampleY_anal").is(":checked")) {
        $("#receiveBloodSample_anal").show();
        $("#processBloodSample_anal").show();
        $("#BloodSamplesProcess_anal").show();
    } else {
        $("#receiveBloodSample_anal").hide();
        $("#processBloodSample_anal").hide();
        $("#BloodSamplesProcess_anal").hide();
    }
    if ($("#radioprocessed2_anal").is(":checked") && $("#specimenSampleY_anal").is(":checked")) {
        $("#receiveSpecimenSample_anal").show();
        $("#processSpecimenSample_anal").show();
        $("#SpecimenSamplesProcess_anal").show();
    } else {
        $("#receiveSpecimenSample_anal").hide();
        $("#processSpecimenSample_anal").hide();
        $("#SpecimenSamplesProcess_anal").hide();
    }
    if ($("#radioprocessed2_anal").is(":checked") && $("#otherSampleY_anal").is(":checked")) {
        $("#receiveOtherSample_anal").show();
        $("#processOtherSample_anal").show();
        $("#OtherSamplesProcess_anal").show();
    } else {
        $("#receiveOtherSample_anal").hide();
        $("#processOtherSample_anal").hide();
        $("#OtherSamplesProcess_anal").hide();
    }
    if ($("#radioprocessed2_anal").is(":checked") && $("#rltSampleY_anal").is(":checked")) {
        $("#receiveRLTSample_anal").show();
        $("#processRLTSample_anal").show();
        $("#RLTSamplesProcess_anal").show();
    } else {
        $("#receiveRLTSample_anal").hide();
        $("#processRLTSample_anal").hide();
        $("#RLTSamplesProcess_anal").hide();
    }
    if ($("#radioprocessed2_anal").is(":checked") && $("#pcbSampleY_anal").is(":checked")) {
        $("#receivePCSample_anal").show();
        $("#processPCSample_anal").show();
        $("#PCSamplesProcess_anal").show();
    } else {
        $("#receivePCSample_anal").hide();
        $("#processPCSample_anal").hide();
        $("#PCSamplesProcess_anal").hide();
    }
}
function specimenSample_esph() {
    if ($("#specimenSampleY_esph").is(":checked")) {
        $("#countFttubes_esph").show();
        $("#fttubes_esph").show();
        $("#countFntubes_esph").show();
        $("#fntubes_esph").show();
    } else if ($("#specimenSampleN_esph").is(":checked")) {
        $("#countFttubes_esph").hide();
        $("#fttubes_esph").hide();
        $("#countFntubes_esph").hide();
        $("#fntubes_esph").hide();
        const spgrid = [];
        localStorage.removeItem("selectedSGrid");
        localStorage.removeItem("LocalFN");
        localStorage.removeItem("LocalFT");
        $("#ftgrid_esph").val("");
        $("#fngrid_esph").val("");
        $("#ft_tubes_esph").val("0");
        $("#fn_tubes_esph").val("0");
    }
}
function bloodSample_esph() {
    if ($("#bloodSampleY_esph").is(":checked")) {
        $("#plasmatubes_esph").show();
        $("#serumtubes_esph").show();
        $("#bufferCoatTubes_esph").show();
    } else if ($("#bloodSampleN_esph").is(":checked")) {
        $("#plasmatubes_esph").hide();
        $("#serumtubes_esph").hide();
        $("#bufferCoatTubes_esph").hide();
        $("#PlasmagridNo_esph").val("");
        $("#SerumgridNo_esph").val("");
        $("#bufferCoatgridNo_esph").val("");
        let pGrids = localStorage.getItem("LocalPlasma");
        let sGrids = localStorage.getItem("LocalSerum");
        let bcGrids = localStorage.getItem("LocalBuffy");

        if (pGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let pGridsArray = pGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !pGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalPlasma");
        }
        if (sGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let sGridsArray = sGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !sGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalSerum");
        }
        if (bcGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let bcGridsArray = bcGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !bcGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalBuffy");
        }
    }
}
function otherSample_esph() {
    if ($("#otherSampleY_esph").is(":checked")) {
        $("#oSampleTubes_esph").show();
        $("#oSampleDesc_esph").show();
    } else if ($("#otherSampleN_esph").is(":checked")) {
        $("#oSampleTubes_esph").hide();
        $("#oSampleDesc_esph").hide();
        $("#OSgridNo_esph").val("");
        $("#otSampleDesc_esph").val("");

        let osGrids = localStorage.getItem("LocalOther");

        if (osGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");
            let mainGridsArray = mainGrids.split(",");
            let osGridsArray = osGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !osGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalOther");
        }
    }
}
function rltSample_esph() {
    if ($("#rltSampleY_esph").is(":checked")) {
        $("#rltSampleTubes_esph").show();
    } else if ($("#rltSampleN_esph").is(":checked")) {
        localStorage.removeItem("LocalRltGrid");
        localStorage.removeItem("rltSelectedGrid");
        $("#rltSampleTubes_esph").hide();
        $("#rltSgridNo_esph").val("");
    }
}
function pcbSample_esph() {
    if ($("#pcbSampleY_esph").is(":checked")) {
        $("#pcbViable_esph").show();
        if ($("#pcbVY_esph").is(":checked")) {
            $("#pcbSampleTubes_esph").show();
        }
    } else if ($("#pcbSampleN_esph").is(":checked")) {
        $("#pcbSampleTubes_esph").hide();
        $('input[name="pcbV_esph"]').prop("checked", false);
        $("#pcbViable_esph").hide();
        $("#pcbSgridNo_esph").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}
function NactYes_esph() {
    if ($("#NACTYes_esph").is(":checked")) {
        $("#nactDC_esph").show();
        $("#nactDLC_esph").show();
        $("#nactTE_esph").show();
    } else {
        $("#nactDC_esph").hide();
        $("#nactDLC_esph").hide();
        $("#nactTE_esph").hide();
        $("#NACT_cycle_esph").val("");
        $("#NACT_cycle_D_esph").val("");
        $("#nactEff_esph").val("").trigger("change");
    }
}
function sampleReceive_esph() {
    if ($("#radioprocessed1_esph").is(":checked")) {
        $("#receiveAllSample_esph").show();
        $("#processAllSample_esph").show();
        $("#AllSamplesProcess_esph").show();
        $("#BprocessedBy_esph").val("");
        $("#bloodSampleReceivedDate_esph").val("");
        $("#bloodSampleReceivedTime_esph").val("");
        $("#bloodSampleProcessedDate_esph").val("");
        $("#bloodSampleProcessedTime_esph").val("");
        $("#SprocessedBy_esph").val("");
        $("#SpecimenSampleReceivedDate_esph").val("");
        $("#SpecimenSampleReceivedTime_esph").val("");
        $("#SpecimenSampleProcessedDate_esph").val("");
        $("#SpecimenSampleProcessedTime_esph").val("");
        $("#OprocessedBy_esph").val("");
        $("#OtherSampleReceivedDate_esph").val("");
        $("#OtherSampleReceivedTime_esph").val("");
        $("#OtherSampleProcessedDate_esph").val("");
        $("#OtherSampleProcessedTime_esph").val("");
        $("#RLTprocessedBy_esph").val("");
        $("#RLTSampleReceivedDate_esph").val("");
        $("#RLTSampleReceivedTime_esph").val("");
        $("#RLTSampleProcessedDate_esph").val("");
        $("#RLTSampleProcessedTime_esph").val("");
        $("#PCprocessedBy_esph").val("");
        $("#PCSampleReceivedDate_esph").val("");
        $("#PCSampleReceivedTime_esph").val("");
        $("#PCSampleProcessedDate_esph").val("");
        $("#PCSampleProcessedTime_esph").val("");
    } else if ($("#radioprocessed2_esph").is(":checked")) {
        $("#receiveAllSample_esph").hide();
        $("#processAllSample_esph").hide();
        $("#AllSamplesProcess_esph").hide();
        $("#processedBy_esph").val("");
        $("#sampleReceivedDate_esph").val("");
        $("#sampleReceivedTime_esph").val("");
        $("#sampleProcessedDate_esph").val("");
        $("#sampleProcessedTime_esph").val("");
    } else if (!$("#radioprocessed1_esph").is(":checked") && !$("#radioprocessed2_esph").is(":checked")) {
        $("#receiveAllSample_esph").hide();
        $("#processAllSample_esph").hide();
        $("#AllSamplesProcess_esph").hide();
        $("#processedBy_esph").val("");
        $("#sampleReceivedDate_esph").val("");
        $("#sampleReceivedTime_esph").val("");
        $("#sampleProcessedDate_esph").val("");
        $("#sampleProcessedTime_esph").val("");
        $("#BprocessedBy_esph").val("");
        $("#bloodSampleReceivedDate_esph").val("");
        $("#bloodSampleReceivedTime_esph").val("");
        $("#bloodSampleProcessedDate_esph").val("");
        $("#bloodSampleProcessedTime_esph").val("");
        $("#SprocessedBy_esph").val("");
        $("#SpecimenSampleReceivedDate_esph").val("");
        $("#SpecimenSampleReceivedTime_esph").val("");
        $("#SpecimenSampleProcessedDate_esph").val("");
        $("#SpecimenSampleProcessedTime_esph").val("");
        $("#OprocessedBy_esph").val("");
        $("#OtherSampleReceivedDate_esph").val("");
        $("#OtherSampleReceivedTime_esph").val("");
        $("#OtherSampleProcessedDate_esph").val("");
        $("#OtherSampleProcessedTime_esph").val("");
    }
    if ($("#radioprocessed2_esph").is(":checked") && $("#bloodSampleY_esph").is(":checked")) {
        $("#receiveBloodSample_esph").show();
        $("#processBloodSample_esph").show();
        $("#BloodSamplesProcess_esph").show();
    } else {
        $("#receiveBloodSample_esph").hide();
        $("#processBloodSample_esph").hide();
        $("#BloodSamplesProcess_esph").hide();
    }
    if ($("#radioprocessed2_esph").is(":checked") && $("#specimenSampleY_esph").is(":checked")) {
        $("#receiveSpecimenSample_esph").show();
        $("#processSpecimenSample_esph").show();
        $("#SpecimenSamplesProcess_esph").show();
    } else {
        $("#receiveSpecimenSample_esph").hide();
        $("#processSpecimenSample_esph").hide();
        $("#SpecimenSamplesProcess_esph").hide();
    }
    if ($("#radioprocessed2_esph").is(":checked") && $("#otherSampleY_esph").is(":checked")) {
        $("#receiveOtherSample_esph").show();
        $("#processOtherSample_esph").show();
        $("#OtherSamplesProcess_esph").show();
    } else {
        $("#receiveOtherSample_esph").hide();
        $("#processOtherSample_esph").hide();
        $("#OtherSamplesProcess_esph").hide();
    }
    if ($("#radioprocessed2_esph").is(":checked") && $("#rltSampleY_esph").is(":checked")) {
        $("#receiveRLTSample_esph").show();
        $("#processRLTSample_esph").show();
        $("#RLTSamplesProcess_esph").show();
    } else {
        $("#receiveRLTSample_esph").hide();
        $("#processRLTSample_esph").hide();
        $("#RLTSamplesProcess_esph").hide();
    }
    if ($("#radioprocessed2_esph").is(":checked") && $("#pcbSampleY_esph").is(":checked")) {
        $("#receivePCSample_esph").show();
        $("#processPCSample_esph").show();
        $("#PCSamplesProcess_esph").show();
    } else {
        $("#receivePCSample_esph").hide();
        $("#processPCSample_esph").hide();
        $("#PCSamplesProcess_esph").hide();
    }
}
function specimenSample_gast() {
    if ($("#specimenSampleY_gast").is(":checked")) {
        $("#countFttubes_gast").show();
        $("#fttubes_gast").show();
        $("#countFntubes_gast").show();
        $("#fntubes_gast").show();
    } else if ($("#specimenSampleN_gast").is(":checked")) {
        $("#countFttubes_gast").hide();
        $("#fttubes_gast").hide();
        $("#countFntubes_gast").hide();
        $("#fntubes_gast").hide();
        const spgrid = [];
        localStorage.removeItem("selectedSGrid");
        localStorage.removeItem("LocalFN");
        localStorage.removeItem("LocalFT");
        $("#ftgrid_gast").val("");
        $("#fngrid_gast").val("");
        $("#ft_tubes_gast").val("0");
        $("#fn_tubes_gast").val("0");
    }
}
function bloodSample_gast() {
    if ($("#bloodSampleY_gast").is(":checked")) {
        $("#plasmatubes_gast").show();
        $("#serumtubes_gast").show();
        $("#bufferCoatTubes_gast").show();
    } else if ($("#bloodSampleN_gast").is(":checked")) {
        $("#plasmatubes_gast").hide();
        $("#serumtubes_gast").hide();
        $("#bufferCoatTubes_gast").hide();
        $("#PlasmagridNo_gast").val("");
        $("#SerumgridNo_gast").val("");
        $("#bufferCoatgridNo_gast").val("");
        let pGrids = localStorage.getItem("LocalPlasma");
        let sGrids = localStorage.getItem("LocalSerum");
        let bcGrids = localStorage.getItem("LocalBuffy");

        if (pGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let pGridsArray = pGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !pGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalPlasma");
        }
        if (sGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let sGridsArray = sGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !sGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalSerum");
        }
        if (bcGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");

            let mainGridsArray = mainGrids.split(",");
            let bcGridsArray = bcGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !bcGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalBuffy");
        }
    }
}
function otherSample_gast() {
    if ($("#otherSampleY_gast").is(":checked")) {
        $("#oSampleTubes_gast").show();
        $("#oSampleDesc_gast").show();
    } else if ($("#otherSampleN_gast").is(":checked")) {
        $("#oSampleTubes_gast").hide();
        $("#oSampleDesc_gast").hide();
        $("#OSgridNo_gast").val("");
        $("#otSampleDesc_gast").val("");

        let osGrids = localStorage.getItem("LocalOther");

        if (osGrids !== null) {
            let mainGrids = localStorage.getItem("selectedGrid");
            let mainGridsArray = mainGrids.split(",");
            let osGridsArray = osGrids.split(",");

            mainGridsArray = mainGridsArray.filter((grid) => !osGridsArray.includes(grid));

            localStorage.setItem("selectedGrid", mainGridsArray.join(","));
            localStorage.removeItem("LocalOther");
        }
    }
}
function rltSample_gast() {
    if ($("#rltSampleY_gast").is(":checked")) {
        $("#rltSampleTubes_gast").show();
    } else if ($("#rltSampleN_gast").is(":checked")) {
        localStorage.removeItem("LocalRltGrid");
        localStorage.removeItem("rltSelectedGrid");
        $("#rltSampleTubes_gast").hide();
        $("#rltSgridNo_gast").val("");
    }
}
function pcbSample_gast() {
    if ($("#pcbSampleY_gast").is(":checked")) {
        $("#pcbViable_gast").show();
        if ($("#pcbVY_gast").is(":checked")) {
            $("#pcbSampleTubes_gast").show();
        }
    } else if ($("#pcbSampleN_gast").is(":checked")) {
        $("#pcbSampleTubes_gast").hide();
        $('input[name="pcbV_gast"]').prop("checked", false);
        $("#pcbViable_gast").hide();
        $("#pcbSgridNo_gast").val("");
        localStorage.removeItem("LocalPC");
        localStorage.removeItem("pcSelectedGrid");
    }
}
function NactYes_gast() {
    if ($("#NACTYes_gast").is(":checked")) {
        $("#nactDC_gast").show();
        $("#nactDLC_gast").show();
        $("#nactTE_gast").show();
    } else {
        $("#nactDC_gast").hide();
        $("#nactDLC_gast").hide();
        $("#nactTE_gast").hide();
        $("#NACT_cycle_gast").val("");
        $("#NACT_cycle_D_gast").val("");
        $("#nactEff_gast").val("").trigger("change");
    }
}
function sampleReceive_gast() {
    if ($("#radioprocessed1_gast").is(":checked")) {
        $("#receiveAllSample_gast").show();
        $("#processAllSample_gast").show();
        $("#AllSamplesProcess_gast").show();
        $("#BprocessedBy_gast").val("");
        $("#bloodSampleReceivedDate_gast").val("");
        $("#bloodSampleReceivedTime_gast").val("");
        $("#bloodSampleProcessedDate_gast").val("");
        $("#bloodSampleProcessedTime_gast").val("");
        $("#SprocessedBy_gast").val("");
        $("#SpecimenSampleReceivedDate_gast").val("");
        $("#SpecimenSampleReceivedTime_gast").val("");
        $("#SpecimenSampleProcessedDate_gast").val("");
        $("#SpecimenSampleProcessedTime_gast").val("");
        $("#OprocessedBy_gast").val("");
        $("#OtherSampleReceivedDate_gast").val("");
        $("#OtherSampleReceivedTime_gast").val("");
        $("#OtherSampleProcessedDate_gast").val("");
        $("#OtherSampleProcessedTime_gast").val("");
        $("#RLTprocessedBy_gast").val("");
        $("#RLTSampleReceivedDate_gast").val("");
        $("#RLTSampleReceivedTime_gast").val("");
        $("#RLTSampleProcessedDate_gast").val("");
        $("#RLTSampleProcessedTime_gast").val("");
        $("#PCprocessedBy_gast").val("");
        $("#PCSampleReceivedDate_gast").val("");
        $("#PCSampleReceivedTime_gast").val("");
        $("#PCSampleProcessedDate_gast").val("");
        $("#PCSampleProcessedTime_gast").val("");
    } else if ($("#radioprocessed2_gast").is(":checked")) {
        $("#receiveAllSample_gast").hide();
        $("#processAllSample_gast").hide();
        $("#AllSamplesProcess_gast").hide();
        $("#processedBy_gast").val("");
        $("#sampleReceivedDate_gast").val("");
        $("#sampleReceivedTime_gast").val("");
        $("#sampleProcessedDate_gast").val("");
        $("#sampleProcessedTime_gast").val("");
    } else if (!$("#radioprocessed1_gast").is(":checked") && !$("#radioprocessed2_gast").is(":checked")) {
        $("#receiveAllSample_gast").hide();
        $("#processAllSample_gast").hide();
        $("#AllSamplesProcess_gast").hide();
        $("#processedBy_gast").val("");
        $("#sampleReceivedDate_gast").val("");
        $("#sampleReceivedTime_gast").val("");
        $("#sampleProcessedDate_gast").val("");
        $("#sampleProcessedTime_gast").val("");
        $("#BprocessedBy_gast").val("");
        $("#bloodSampleReceivedDate_gast").val("");
        $("#bloodSampleReceivedTime_gast").val("");
        $("#bloodSampleProcessedDate_gast").val("");
        $("#bloodSampleProcessedTime_gast").val("");
        $("#SprocessedBy_gast").val("");
        $("#SpecimenSampleReceivedDate_gast").val("");
        $("#SpecimenSampleReceivedTime_gast").val("");
        $("#SpecimenSampleProcessedDate_gast").val("");
        $("#SpecimenSampleProcessedTime_gast").val("");
        $("#OprocessedBy_gast").val("");
        $("#OtherSampleReceivedDate_gast").val("");
        $("#OtherSampleReceivedTime_gast").val("");
        $("#OtherSampleProcessedDate_gast").val("");
        $("#OtherSampleProcessedTime_gast").val("");
    }
    if ($("#radioprocessed2_gast").is(":checked") && $("#bloodSampleY_gast").is(":checked")) {
        $("#receiveBloodSample_gast").show();
        $("#processBloodSample_gast").show();
        $("#BloodSamplesProcess_gast").show();
    } else {
        $("#receiveBloodSample_gast").hide();
        $("#processBloodSample_gast").hide();
        $("#BloodSamplesProcess_gast").hide();
    }
    if ($("#radioprocessed2_gast").is(":checked") && $("#specimenSampleY_gast").is(":checked")) {
        $("#receiveSpecimenSample_gast").show();
        $("#processSpecimenSample_gast").show();
        $("#SpecimenSamplesProcess_gast").show();
    } else {
        $("#receiveSpecimenSample_gast").hide();
        $("#processSpecimenSample_gast").hide();
        $("#SpecimenSamplesProcess_gast").hide();
    }
    if ($("#radioprocessed2_gast").is(":checked") && $("#otherSampleY_gast").is(":checked")) {
        $("#receiveOtherSample_gast").show();
        $("#processOtherSample_gast").show();
        $("#OtherSamplesProcess_gast").show();
    } else {
        $("#receiveOtherSample_gast").hide();
        $("#processOtherSample_gast").hide();
        $("#OtherSamplesProcess_gast").hide();
    }
    if ($("#radioprocessed2_gast").is(":checked") && $("#rltSampleY_gast").is(":checked")) {
        $("#receiveRLTSample_gast").show();
        $("#processRLTSample_gast").show();
        $("#RLTSamplesProcess_gast").show();
    } else {
        $("#receiveRLTSample_gast").hide();
        $("#processRLTSample_gast").hide();
        $("#RLTSamplesProcess_gast").hide();
    }
    if ($("#radioprocessed2_gast").is(":checked") && $("#pcbSampleY_gast").is(":checked")) {
        $("#receivePCSample_gast").show();
        $("#processPCSample_gast").show();
        $("#PCSamplesProcess_gast").show();
    } else {
        $("#receivePCSample_gast").hide();
        $("#processPCSample_gast").hide();
        $("#PCSamplesProcess_gast").hide();
    }
}
function familyHabitToggle_anal() {
    if ($("#familyHistoryCancer1_anal").is(":checked")) {
        $("#relation_Cancer_anal").show();
    } else {
        $("#relation_Cancer_anal").hide();
        $("#familyRelation_anal").val("");
        $("#familyCancerType_anal").val("");
    }
}

function IHCMarker_anal() {
    if ($("#IHC_yes_anal").is(":checked")) {
        $("#ihcDescr_anal").show();
        $("#pdl1_container_anal").show();
    } else {
        $("#ihcDescr_anal").hide();
        $("#IHC_Description_anal").val("");
        $("#pdl1_container_anal").hide();
        $("#pdl1_anal").val("");
    }
}
function GeneticT_anal() {
    if ($("#gt_yes_anal").is(":checked")) {
        $("#dt_Desc_anal").show();
        $("#gtrs_anal").show();
    } else {
        $("#dt_Desc_anal").hide();
        $("#gtrs_anal").hide();
        $("#gtr_anal").val("");
        $("#GT_Description_anal").val("");
    }
}
function actYes_anal() {
    if ($("#ACTYes_anal").is(":checked")) {
        $("#actDC_anal").show();
        $("#actDLC_anal").show();
    } else {
        $("#actDC_anal").hide();
        $("#actDLC_anal").hide();
        $("#actDrugCycles_anal").val("");
        $("#actDateLastCycle_anal").val("");
    }
}
function RadioTYes_anal() {
    if ($("#RTYes_anal").is(":checked")) {
        $("#rtDC1_anal").show();
        $("#rtDC2_anal").show();
        $("#rtDC3_anal").show();
        $("#rtDLC_anal").show();
    } else {
        $("#rtDC1_anal").hide();
        $("#rtDC2_anal").hide();
        $("#rtDC3_anal").hide();
        $("#rtDLC_anal").hide();
        $("#rtDetails1_anal").val("");
        $("#rtDetails2_anal").val("");
        $("#rtDetails3_anal").val("");
        $("#rtDateOfLastCycle_anal").val("");
    }
}
function ExistComorbidity_anal() {
    if ($("#ECH1_anal").is(":checked")) {
        $("#cvSym_anal").show();
    } else {
        $("#cvSym_anal").hide();
        const dropdownContainer = document.getElementsByClassName("cmd_anal");
        Array.from(dropdownContainer).forEach((container) => {
            container.innerHTML = "";
        });
    }
}
function familyHabitToggle_colo() {
    if ($("#familyHistoryCancer1_colo").is(":checked")) {
        $("#relation_Cancer_colo").show();
    } else {
        $("#relation_Cancer_colo").hide();
        $("#familyRelation_colo").val("");
        $("#familyCancerType_colo").val("");
    }
}

function IHCMarker_colo() {
    if ($("#IHC_yes_colo").is(":checked")) {
        $("#ihcDescr_colo").show();
        $("#pdl1_container_colo").show();
    } else {
        $("#ihcDescr_colo").hide();
        $("#IHC_Description_colo").val("");
        $("#pdl1_container_colo").hide();
        $("#pdl1_colo").val("");
    }
}
function GeneticT_colo() {
    if ($("#gt_yes_colo").is(":checked")) {
        $("#dt_Desc_colo").show();
        $("#gtrs_colo").show();
    } else {
        $("#dt_Desc_colo").hide();
        $("#gtrs_colo").hide();
        $("#gtr_colo").val("");
        $("#GT_Description_colo").val("");
    }
}
function actYes_colo() {
    if ($("#ACTYes_colo").is(":checked")) {
        $("#actDC_colo").show();
        $("#actDLC_colo").show();
    } else {
        $("#actDC_colo").hide();
        $("#actDLC_colo").hide();
        $("#actDrugCycles_colo").val("");
        $("#actDateLastCycle_colo").val("");
    }
}
function RadioTYes_colo() {
    if ($("#RTYes_colo").is(":checked")) {
        $("#rtDC1_colo").show();
        $("#rtDC2_colo").show();
        $("#rtDC3_colo").show();
        $("#rtDLC_colo").show();
    } else {
        $("#rtDC1_colo").hide();
        $("#rtDC2_colo").hide();
        $("#rtDC3_colo").hide();
        $("#rtDLC_colo").hide();
        $("#rtDetails1_colo").val("");
        $("#rtDetails2_colo").val("");
        $("#rtDetails3_colo").val("");
        $("#rtDateOfLastCycle_colo").val("");
    }
}
function ExistComorbidity_colo() {
    if ($("#ECH1_colo").is(":checked")) {
        $("#cvSym_colo").show();
    } else {
        $("#cvSym_colo").hide();
        const dropdownContainer = document.getElementsByClassName("cmd_colo");
        Array.from(dropdownContainer).forEach((container) => {
            container.innerHTML = "";
        });
    }
}
function familyHabitToggle_rect() {
    if ($("#familyHistoryCancer1_rect").is(":checked")) {
        $("#relation_Cancer_rect").show();
    } else {
        $("#relation_Cancer_rect").hide();
        $("#familyRelation_rect").val("");
        $("#familyCancerType_rect").val("");
    }
}

function IHCMarker_rect() {
    if ($("#IHC_yes_rect").is(":checked")) {
        $("#ihcDescr_rect").show();
        $("#pdl1_container_rect").show();
    } else {
        $("#ihcDescr_rect").hide();
        $("#IHC_Description_rect").val("");
        $("#pdl1_container_rect").hide();
        $("#pdl1_rect").val("");
    }
}
function GeneticT_rect() {
    if ($("#gt_yes_rect").is(":checked")) {
        $("#dt_Desc_rect").show();
        $("#gtrs_rect").show();
    } else {
        $("#dt_Desc_rect").hide();
        $("#gtrs_rect").hide();
        $("#gtr_rect").val("");
        $("#GT_Description_rect").val("");
    }
}
function actYes_rect() {
    if ($("#ACTYes_rect").is(":checked")) {
        $("#actDC_rect").show();
        $("#actDLC_rect").show();
    } else {
        $("#actDC_rect").hide();
        $("#actDLC_rect").hide();
        $("#actDrugCycles_rect").val("");
        $("#actDateLastCycle_rect").val("");
    }
}
function RadioTYes_rect() {
    if ($("#RTYes_rect").is(":checked")) {
        $("#rtDC1_rect").show();
        $("#rtDC2_rect").show();
        $("#rtDC3_rect").show();
        $("#rtDLC_rect").show();
    } else {
        $("#rtDC1_rect").hide();
        $("#rtDC2_rect").hide();
        $("#rtDC3_rect").hide();
        $("#rtDLC_rect").hide();
        $("#rtDetails1_rect").val("");
        $("#rtDetails2_rect").val("");
        $("#rtDetails3_rect").val("");
        $("#rtDateOfLastCycle_rect").val("");
    }
}
function ExistComorbidity_rect() {
    if ($("#ECH1_rect").is(":checked")) {
        $("#cvSym_rect").show();
    } else {
        $("#cvSym_rect").hide();
        const dropdownContainer = document.getElementsByClassName("cmd_rect");
        Array.from(dropdownContainer).forEach((container) => {
            container.innerHTML = "";
        });
    }
}
function IHCMarker_esph() {
    if ($("#IHC_yes_esph").is(":checked")) {
        $("#ihcDescr_esph").show();
        $("#pdl1_container_esph").show();
    } else {
        $("#ihcDescr_esph").hide();
        $("#IHC_Description_esph").val("");
        $("#pdl1_container_esph").hide();
        $("#pdl1_esph").val("");
    }
}
function GeneticT_esph() {
    if ($("#gt_yes_esph").is(":checked")) {
        $("#dt_Desc_esph").show();
        $("#gtrs_esph").show();
    } else {
        $("#dt_Desc_esph").hide();
        $("#gtrs_esph").hide();
        $("#gtr_esph").val("");
        $("#GT_Description_esph").val("");
    }
}
function actYes_esph() {
    if ($("#ACTYes_esph").is(":checked")) {
        $("#actDC_esph").show();
        $("#actDLC_esph").show();
    } else {
        $("#actDC_esph").hide();
        $("#actDLC_esph").hide();
        $("#actDrugCycles_esph").val("");
        $("#actDateLastCycle_esph").val("");
    }
}
function RadioTYes_esph() {
    if ($("#RTYes_esph").is(":checked")) {
        $("#rtDC1_esph").show();
        $("#rtDC2_esph").show();
        $("#rtDC3_esph").show();
        $("#rtDLC_esph").show();
    } else {
        $("#rtDC1_esph").hide();
        $("#rtDC2_esph").hide();
        $("#rtDC3_esph").hide();
        $("#rtDLC_esph").hide();
        $("#rtDetails1_esph").val("");
        $("#rtDetails2_esph").val("");
        $("#rtDetails3_esph").val("");
        $("#rtDateOfLastCycle_esph").val("");
    }
}
function IHCMarker_gast() {
    if ($("#IHC_yes_gast").is(":checked")) {
        $("#ihcDescr_gast").show();
        $("#pdl1_container_gast").show();
    } else {
        $("#ihcDescr_gast").hide();
        $("#pdl1_container_gast").hide();
        $("#IHC_Description_gast").val("");
        $("#pdl1_gast").val("");
    }
}
function GeneticT_gast() {
    if ($("#gt_yes_gast").is(":checked")) {
        $("#dt_Desc_gast").show();
        $("#gtrs_gast").show();
    } else {
        $("#dt_Desc_gast").hide();
        $("#gtrs_gast").hide();
        $("#gtr_gast").val("");
        $("#GT_Description_gast").val("");
    }
}
function actYes_gast() {
    if ($("#ACTYes_gast").is(":checked")) {
        $("#actDC_gast").show();
        $("#actDLC_gast").show();
    } else {
        $("#actDC_gast").hide();
        $("#actDLC_gast").hide();
        $("#actDrugCycles_gast").val("");
        $("#actDateLastCycle_gast").val("");
    }
}
function RadioTYes_gast() {
    if ($("#RTYes_gast").is(":checked")) {
        $("#rtDC1_gast").show();
        $("#rtDC2_gast").show();
        $("#rtDC3_gast").show();
        $("#rtDLC_gast").show();
    } else {
        $("#rtDC1_gast").hide();
        $("#rtDC2_gast").hide();
        $("#rtDC3_gast").hide();
        $("#rtDLC_gast").hide();
        $("#rtDetails1_gast").val("");
        $("#rtDetails2_gast").val("");
        $("#rtDetails3_gast").val("");
        $("#rtDateOfLastCycle_gast").val("");
    }
}
function toggleNACTEff_colo() {
    const option = $("#nactEff_colo").val();
    if (option === "op7") {
        $("#nactEff_Oth_colo").prop("disabled", isReadOnlyViewMode(localStorage.getItem("mode")));
    } else {
        $("#nactEff_Oth_colo").prop("disabled", true).val("");
    }
}
function toggleNACTEff_rect() {
    const option = $("#nactEff_rect").val();
    if (option === "op7") {
        $("#nactEff_Oth_rect").prop("disabled", isReadOnlyViewMode(localStorage.getItem("mode")));
    } else {
        $("#nactEff_Oth_rect").prop("disabled", true).val("");
    }
}
function toggleNACTEff_anal() {
    const option = $("#nactEff_anal").val();
    if (option === "op7") {
        $("#nactEff_Oth_anal").prop("disabled", isReadOnlyViewMode(localStorage.getItem("mode")));
    } else {
        $("#nactEff_Oth_anal").prop("disabled", true).val("");
    }
}

function BrachyTYes_endm() {
    if ($("#BTYes_endm").is(":checked")) {
        $("#btDC1_endm").show();
        $("#btDLC_endm").show();
    } else {
        $("#btDC1_endm").hide();
        $("#btDLC_endm").hide();
        $("#btDetails1_endm").val("");
        $("#brachytherapyLastCycleDate_endm").val("");
    }
}
function ToggleMMRIHC_anal() {
    if ($("#MMRIHC_los_anal").is(":checked")) {
        $("#MMRIHCL_container_anal").show();
        ToggleMMRIHCL_anal();
    } else {
        $("#MMRIHCL_container_anal").hide();
        $('input[name="MMRIHCL_anal"]').prop("checked", false);
        $("#MMRIHCL_op1_desc_anal").val("");
        $("#MMRIHCL_op1_desc_anal").prop("disabled", true);
    }
}
function ToggleMMRIHCL_anal() {
    const mlh1Pms2Selected = $("#MMRIHCL_op1_anal").is(":checked");
    $("#MMRIHCL_op1_desc_anal").prop("disabled", !mlh1Pms2Selected || isReadOnlyViewMode(mode));
    if (!mlh1Pms2Selected) {
        $("#MMRIHCL_op1_desc_anal").val("");
    }
}
function ToggleMMRIHC_colo() {
    if ($("#MMRIHC_los_colo").is(":checked")) {
        $("#MMRIHCL_container_colo").show();
        ToggleMMRIHCL_colo();
    } else {
        $("#MMRIHCL_container_colo").hide();
        $('input[name="MMRIHCL_colo"]').prop("checked", false);
        $("#MMRIHCL_op1_desc_colo").val("");
        $("#MMRIHCL_op1_desc_colo").prop("disabled", true);
    }
}
function ToggleMMRIHCL_colo() {
    const mlh1Pms2Selected = $("#MMRIHCL_op1_colo").is(":checked");
    $("#MMRIHCL_op1_desc_colo").prop("disabled", !mlh1Pms2Selected || isReadOnlyViewMode(mode));
    if (!mlh1Pms2Selected) {
        $("#MMRIHCL_op1_desc_colo").val("");
    }
}
function ToggleMMRIHC_rect() {
    if ($("#MMRIHC_los_rect").is(":checked")) {
        $("#MMRIHCL_container_rect").show();
        ToggleMMRIHCL_rect();
    } else {
        $("#MMRIHCL_container_rect").hide();
        $('input[name="MMRIHCL_rect"]').prop("checked", false);
        $("#MMRIHCL_op1_desc_rect").val("");
        $("#MMRIHCL_op1_desc_rect").prop("disabled", true);
    }
}
function ToggleMMRIHCL_rect() {
    const mlh1Pms2Selected = $("#MMRIHCL_op1_rect").is(":checked");
    $("#MMRIHCL_op1_desc_rect").prop("disabled", !mlh1Pms2Selected || isReadOnlyViewMode(mode));
    if (!mlh1Pms2Selected) {
        $("#MMRIHCL_op1_desc_rect").val("");
    }
}
function ToggleMMRIHC_esph() {
    if ($("#MMRIHC_los_esph").is(":checked")) {
        $("#MMRIHCL_container_esph").show();
        ToggleMMRIHCL_esph();
    } else {
        $("#MMRIHCL_container_esph").hide();
        $('input[name="MMRIHCL_esph"]').prop("checked", false);
        $("#MMRIHCL_op1_desc_esph").val("");
        $("#MMRIHCL_op1_desc_esph").prop("disabled", true);
    }
}
function ToggleMMRIHCL_esph() {
    const mlh1Pms2Selected = $("#MMRIHCL_op1_esph").is(":checked");
    $("#MMRIHCL_op1_desc_esph").prop("disabled", !mlh1Pms2Selected || isReadOnlyViewMode(mode));
    if (!mlh1Pms2Selected) {
        $("#MMRIHCL_op1_desc_esph").val("");
    }
}
function ToggleMMRIHC_gast() {
    if ($("#MMRIHC_los_gast").is(":checked")) {
        $("#MMRIHCL_container_gast").show();
        ToggleMMRIHCL_gast();
    } else {
        $("#MMRIHCL_container_gast").hide();
        $('input[name="MMRIHCL_gast"]').prop("checked", false);
        $("#MMRIHCL_op1_desc_gast").val("");
        $("#MMRIHCL_op1_desc_gast").prop("disabled", true);
    }
}
function ToggleMMRIHCL_gast() {
    const mlh1Pms2Selected = $("#MMRIHCL_op1_gast").is(":checked");
    $("#MMRIHCL_op1_desc_gast").prop("disabled", !mlh1Pms2Selected || isReadOnlyViewMode(mode));
    if (!mlh1Pms2Selected) {
        $("#MMRIHCL_op1_desc_gast").val("");
    }
}
function ToggleMMRIHC_lung() {
    if ($("#MMRIHC_los_lung").is(":checked")) {
        $("#MMRIHCL_container_lung").show();
        ToggleMMRIHCL_lung();
    } else {
        $("#MMRIHCL_container_lung").hide();
        $('input[name="MMRIHCL_lung"]').prop("checked", false);
        $("#MMRIHCL_op1_desc_lung").val("");
        $("#MMRIHCL_op1_desc_lung").prop("disabled", true);
    }
}
function ToggleMMRIHCL_lung() {
    const mlh1Pms2Selected = $("#MMRIHCL_op1_lung").is(":checked");
    $("#MMRIHCL_op1_desc_lung").prop("disabled", !mlh1Pms2Selected || isReadOnlyViewMode(mode));
    if (!mlh1Pms2Selected) {
        $("#MMRIHCL_op1_desc_lung").val("");
    }
}
function NartYes_rect() {
    if ($("#NARTYes_rect").is(":checked")) {
        $("#nartDC_rect").show();
        $("#nartDF_rect").show();
        $("#nartDT_rect").show();
        $("#nartDLC_rect").show();
    } else {
        $("#nartDC_rect").hide();
        $("#nartDF_rect").hide();
        $("#nartDT_rect").hide();
        $("#nartDLC_rect").hide();

        $("#NART_cycle_D_rect").val("");
        $("#NART_cycle_T_rect").val("");
        // $("#NART_cycle_rect").val("");
        $("#NART_cycle_DC_rect").val("");
    }
}
