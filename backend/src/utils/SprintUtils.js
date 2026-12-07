
function getEtatDoneSprint(stopSprint) {
    if (stopSprint === '1.1') {
        return ["1", "1.1", "2", "3", "4", "5"];
    }
    else if (stopSprint === '2') {
        return ["2", "3", "4", "5"];
    }
    else if (stopSprint === '3') {
        return ["3", "4", "5"];
    }
    if (stopSprint === '4') {
        return ["4", "5"];
    }
    if (stopSprint === '5') {
        return ["5"];
    }
    return [];
}

function getEtatInSprint(stopSprint) {
    if (stopSprint === '1.1') {
        return ["-3", "-2", "-1", "0", "1", "1.1"];
    }
    else if (stopSprint === '2') {
        return ["-3", "-2", "-1", "0", "1", "1.1"];
    }
    else if (stopSprint === '3') {
        return ["-3", "-2", "-1", "0", "1", "1.1", "2"];
    }
    if (stopSprint === '4') {
        return ["-3", "-2", "-1", "0", "1", "1.1", "2", "3"];
    }
    if (stopSprint === '5') {
        return ["-3", "-2", "-1", "0", "1", "1.1", "2", "3", "4"];
    }
    return [];
}

function getEtatEnCoursSprint(stopSprint) {
    if (stopSprint === '1.1') {
        return ["1"];
    }
    else if (stopSprint === '2') {
        return ["1", "1.1"];
    }
    else if (stopSprint === '3') {
        return ["1", "1.1", "2"];
    }
    if (stopSprint === '4') {
        return ["1", "1.1", "2", "3"];
    }
    if (stopSprint === '5') {
        return ["1", "1.1", "2", "3", "4"];
    }
    return [];
}

export { getEtatDoneSprint, getEtatInSprint, getEtatEnCoursSprint };