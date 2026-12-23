// Sebnet: member-facing page showing who is online and how to connect.
// Shares its session tokens with the rest of the web interface.

const REFRESH_INTERVAL_MS = 15000; // The server regenerates the datafeed every 15 seconds
const STALE_AFTER_MS = 60000;

const FACILITIES = ["Observer", "Flight Service", "Delivery", "Ground", "Tower", "Approach", "Center"];

// Indexed by network rating, starting from 0. Inactive (-1) is handled by the fallback.
const RATINGS = ["Suspended", "Observer", "Student 1", "Student 2", "Student 3", "Controller 1", "Controller 2",
    "Controller 3", "Instructor 1", "Instructor 2", "Instructor 3", "Supervisor", "Administrator"];

const $id = (id) => document.getElementById(id);

let refreshTimer = null;

// ---- Session ----

class SessionExpiredError extends Error {}

async function postJSON(url, body, accessToken) {
    const headers = {"Content-Type": "application/json"};
    if (accessToken) {
        headers["Authorization"] = `Bearer ${accessToken}`;
    }
    return fetch(url, {method: "POST", headers: headers, body: JSON.stringify(body)});
}

function decodeClaims(token) {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
}

function clearSession() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
}

// loadUser exchanges the stored refresh token for a new access token, and returns the signed-in user.
// Throws SessionExpiredError if the user needs to sign in again.
async function loadUser() {
    const refreshToken = localStorage.getItem("refresh_token");
    if (!refreshToken) {
        throw new SessionExpiredError();
    }

    const refreshRes = await postJSON("/api/v1/auth/refresh", {refresh_token: refreshToken});
    if (refreshRes.status === 401) {
        throw new SessionExpiredError();
    }
    if (!refreshRes.ok) {
        throw new Error(`Session refresh failed (${refreshRes.status})`);
    }
    const accessToken = (await refreshRes.json()).data.access_token;
    localStorage.setItem("access_token", accessToken);

    return decodeClaims(accessToken);
}

$id("login-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const submit = $id("login-submit");
    const error = $id("login-error");
    error.textContent = "";
    submit.disabled = true;

    try {
        const res = await postJSON("/api/v1/auth/login", {
            cid: parseInt($id("login-cid").value, 10),
            password: $id("login-password").value,
            remember_me: $id("login-remember").checked,
        });
        if (res.status === 401 || res.status === 400) {
            error.textContent = "That CID and password don't match. Check them and try again.";
            return;
        }
        if (!res.ok) {
            throw new Error(`Login failed (${res.status})`);
        }

        const tokens = (await res.json()).data;
        localStorage.setItem("access_token", tokens.access_token);
        localStorage.setItem("refresh_token", tokens.refresh_token);
        $id("login-form").reset();
        showNetwork(decodeClaims(tokens.access_token));
    } catch (err) {
        console.error(err);
        error.textContent = "Couldn't reach Sebnet. Try again in a moment.";
    } finally {
        submit.disabled = false;
    }
});

$id("sign-out").addEventListener("click", () => {
    clearSession();
    showLogin();
});

// ---- Views ----

function showLogin(message) {
    clearInterval(refreshTimer);
    $id("network-view").hidden = true;
    $id("login-view").hidden = false;
    $id("login-error").textContent = message || "";
    $id("login-cid").focus();
}

function showNetwork(user) {
    $id("login-view").hidden = true;
    $id("network-view").hidden = false;

    $id("user-name").textContent = [user.first_name, user.last_name].filter(Boolean).join(" ") || `CID ${user.cid}`;
    $id("user-rating").textContent = RATINGS[user.network_rating] || "Inactive";
    $id("connect-cid").textContent = user.cid;
    $id("connect-status").textContent = `${location.origin}/api/v1/data/status.txt`;
    $id("connect-jwt").textContent = `${location.origin}/api/v1/fsd-jwt`;

    loadServerInfo();
    refreshOnline();
    clearInterval(refreshTimer);
    refreshTimer = setInterval(refreshOnline, REFRESH_INTERVAL_MS);
}

// ---- Data ----

async function getJSON(url) {
    const res = await fetch(url, {cache: "no-store"});
    if (!res.ok) {
        throw new Error(`${url} returned ${res.status}`);
    }
    return res.json();
}

async function loadServerInfo() {
    try {
        const servers = await getJSON("/api/v1/data/openfsd-servers.json");
        $id("connect-host").textContent = servers[0].hostname_or_ip;
    } catch (err) {
        console.error(err);
        $id("connect-host").textContent = "Unavailable, reload to try again";
    }
}

async function refreshOnline() {
    const status = $id("feed-status");
    try {
        const feed = await getJSON("/api/v1/data/openfsd-data.json");
        renderOnline(feed);

        const updated = new Date(feed.general.update_timestamp);
        const stale = Date.now() - updated > STALE_AFTER_MS;
        status.textContent = `${stale ? "Out of date, last updated" : "Updated"} ${updated.toLocaleTimeString()}`;
    } catch (err) {
        console.error(err);
        status.textContent = "Couldn't update the list. Retrying…";
    }
}

function renderOnline(feed) {
    const byCallsign = (a, b) => a.callsign.localeCompare(b.callsign);

    renderGroup("atc", feed.controllers.sort(byCallsign).map((atc) => [
        [atc.callsign],
        [atc.name],
        [atc.facility > 0 && atc.frequency ? atc.frequency : "–"],
        [FACILITIES[atc.facility] || "–", "wide"],
        [formatDuration(atc.logon_time), "num"],
    ]));

    renderGroup("pilot", feed.pilots.sort(byCallsign).map((pilot) => [
        [pilot.callsign],
        [pilot.name],
        [`${pilot.altitude.toLocaleString()} ft`, "num"],
        [`${pilot.groundspeed} kt`, "num wide"],
        [formatDuration(pilot.logon_time), "num"],
    ]));
}

// renderGroup fills a table. Names and callsigns are supplied by connected clients, so they
// must only ever be written with textContent.
function renderGroup(prefix, rows) {
    $id(`${prefix}-count`).textContent = rows.length;
    $id(`${prefix}-table`).hidden = rows.length === 0;
    $id(`${prefix}-empty`).hidden = rows.length !== 0;
    $id(`${prefix}-rows`).replaceChildren(...rows.map((cells) => {
        const tr = document.createElement("tr");
        cells.forEach(([text, className]) => {
            const td = document.createElement("td");
            td.textContent = text;
            td.className = className || "";
            tr.append(td);
        });
        return tr;
    }));
}

function formatDuration(since) {
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(since)) / 60000));
    const hours = Math.floor(minutes / 60);
    return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

// ---- Copy buttons ----

document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
        const target = $id(button.dataset.copy);
        try {
            await navigator.clipboard.writeText(target.textContent);
            button.textContent = "Copied";
            setTimeout(() => { button.textContent = "Copy"; }, 2000);
        } catch (err) {
            // Clipboard access needs HTTPS. Select the text so it can be copied by hand.
            getSelection().selectAllChildren(target);
        }
    });
});

// ---- Start ----

(async () => {
    try {
        showNetwork(await loadUser());
    } catch (err) {
        if (err instanceof SessionExpiredError) {
            clearSession();
            showLogin();
            return;
        }
        console.error(err);
        showLogin("Couldn't reach Sebnet. Reload the page to try again.");
    }
})();
