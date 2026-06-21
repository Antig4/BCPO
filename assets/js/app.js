// PNP Connect & BCPO Command Center Shared Logic System
// Leverages localStorage to achieve real-time synchronization between the Citizen Web Flow and the Admin Dashboard.

// ── Data Version Guard ──────────────────────────────────────────────────────
// Bumping DATA_VERSION wipes all previously cached report data so users start fresh.
const DATA_VERSION = "v2-clean";
if (localStorage.getItem("bcpo_data_version") !== DATA_VERSION) {
    localStorage.removeItem("bcpo_emrs_state");
    localStorage.removeItem("bcpo_emrs_historical");
    localStorage.removeItem("latest_report_detail");
    localStorage.removeItem("current_emergency_category");
    localStorage.removeItem("current_citizen_coords");
    localStorage.removeItem("current_selected_station");
    localStorage.setItem("bcpo_data_version", DATA_VERSION);
}
// ────────────────────────────────────────────────────────────────────────────

// Initialize state store
const DB_NAME = "bcpo_emrs_state";
const HISTORICAL_DB = "bcpo_emrs_historical";

const DEFAULT_STATIONS = [
    { id: 1, name: "Precinct 1 (North Station)", lat: 8.9582, lng: 125.5348, contact: "0917-333-0001", code: "P1" },
    { id: 2, name: "Precinct 2 (Central Station)", lat: 8.9472, lng: 125.5428, contact: "0917-333-0002", code: "P2" },
    { id: 3, name: "Precinct 3 (South Station)", lat: 8.9322, lng: 125.5298, contact: "0917-333-0003", code: "P3" }
];

// No pre-seeded data — system starts clean at zero
const DEFAULT_HISTORICAL = [];

// Helper to retrieve active emergencies
function getActiveReports() {
    return JSON.parse(localStorage.getItem(DB_NAME)) || [];
}

// Helper to save active emergencies
function saveActiveReports(reports) {
    localStorage.setItem(DB_NAME, JSON.stringify(reports));
    // Trigger storage event for local updates
    window.dispatchEvent(new Event('storage'));
}

// Helper to retrieve historical reports
function getHistoricalReports() {
    let hist = localStorage.getItem(HISTORICAL_DB);
    if (!hist) {
        localStorage.setItem(HISTORICAL_DB, JSON.stringify(DEFAULT_HISTORICAL));
        return DEFAULT_HISTORICAL;
    }
    return JSON.parse(hist);
}

// Helper to save historical reports
function saveHistoricalReports(reports) {
    localStorage.setItem(HISTORICAL_DB, JSON.stringify(reports));
}

// Citizen flow active state tracking
let citizenFlowState = {
    category: localStorage.getItem("current_emergency_category") || null,
    coords: JSON.parse(localStorage.getItem("current_citizen_coords")) || { lat: 8.9412, lng: 125.5360 }, // Butuan Central Default
    selectedStation: JSON.parse(localStorage.getItem("current_selected_station")) || null,
    evidence: localStorage.getItem("current_evidence") || null
};

// Update Citizen State in localStorage
const CITIZEN_KEY_MAP = {
    category: "current_emergency_category",
    coords: "current_citizen_coords",
    selectedStation: "current_selected_station",
    evidence: "current_evidence"
};

function updateCitizenState(updates) {
    Object.assign(citizenFlowState, updates);
    for (const [key, val] of Object.entries(updates)) {
        const storageKey = CITIZEN_KEY_MAP[key] || `current_${key}`;
        if (val === null) {
            localStorage.removeItem(storageKey);
        } else if (typeof val === 'object') {
            localStorage.setItem(storageKey, JSON.stringify(val));
        } else {
            localStorage.setItem(storageKey, val);
        }
    }
}

// Calculate distance (Haversine formula)
function getDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// Find nearest station
function findNearestStation(lat, lng) {
    let minDistance = Infinity;
    let nearest = null;
    DEFAULT_STATIONS.forEach(station => {
        const d = getDistance(lat, lng, station.lat, station.lng);
        if (d < minDistance) {
            minDistance = d;
            nearest = { ...station, distance: d.toFixed(2) };
        }
    });
    return nearest;
}

// Simulate standard mobile GPS location retrieval
function simulateLocationRetrieval(callback) {
    // Simulate Butuan City coordinates with random drift to feel real
    const butuanLat = 8.9475;
    const butuanLng = 125.5420;
    const driftLat = (Math.random() - 0.5) * 0.04;
    const driftLng = (Math.random() - 0.5) * 0.04;
    
    const simulatedCoords = {
        lat: parseFloat((butuanLat + driftLat).toFixed(6)),
        lng: parseFloat((butuanLng + driftLng).toFixed(6))
    };
    
    updateCitizenState({ coords: simulatedCoords });
    
    setTimeout(() => {
        callback(simulatedCoords);
    }, 1500);
}

// Trigger dialer and transmit report
function triggerReportSubmission() {
    const active = getActiveReports();
    const history = getHistoricalReports();
    
    const refNum = "REP-" + Math.floor(1000 + Math.random() * 9000);
    const station = citizenFlowState.selectedStation || DEFAULT_STATIONS[0];
    const category = citizenFlowState.category || "Crime / Police";
    
    const newReport = {
        id: refNum,
        category: category,
        station: station.name,
        lat: citizenFlowState.coords.lat,
        lng: citizenFlowState.coords.lng,
        status: "Active",
        time: new Date().toISOString(),
        evidence: citizenFlowState.evidence || null
    };
    
    // Save report to active reports store
    active.push(newReport);
    saveActiveReports(active);
    
    // Save ref detail for success screen
    localStorage.setItem("latest_report_detail", JSON.stringify({
        ref: refNum,
        station: station.name,
        category: category,
        time: new Date().toLocaleTimeString(),
        date: new Date().toLocaleDateString()
    }));
    
    // Open Dialer link simulation
    window.location.href = `tel:${station.contact}`;
    
    // Auto redirect to home page after brief delay
    setTimeout(() => {
        resetCitizenFlow();
        window.location.href = "../index.html";
    }, 800);
}

// Reset client emergency flow values
function resetCitizenFlow() {
    localStorage.removeItem("current_emergency_category");
    localStorage.removeItem("current_citizen_coords");
    localStorage.removeItem("current_selected_station");
    localStorage.removeItem("current_evidence");
    citizenFlowState = {
        category: null,
        coords: { lat: 8.9412, lng: 125.5360 },
        selectedStation: null,
        evidence: null
    };
}
