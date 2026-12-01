
// ==========================================
// SHARED STORAGE FUNCTIONS
// ==========================================

function getClaims() {
    try {
        return JSON.parse(localStorage.getItem("claims")) || [];
    } catch (error) {
        return [];
    }
}

function saveClaims(claims) {
    localStorage.setItem("claims", JSON.stringify(claims));
}

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem("currentUser"));
    } catch (error) {
        return null;
    }
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function(character) {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];
    });
}

function formatListingDate(value) {
    const date = new Date(value + "T00:00:00");

    if (isNaN(date.getTime())) {
        return value || "Unknown date";
    }

    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

// Use the reporter's email to identify the listing owner.
// This also supports listings created before ownerEmail was added.
function getOwnerEmail(item) {
    return (item.ownerEmail || item.contactEmail || "").trim().toLowerCase();
}

// ==========================================
// ITEM DETAILS PAGE
// ==========================================
// REPORTER CONTACT POPUP
// ==========================================

function showReporterContact(item) {
    if (document.getElementById("reporterModal")) {
        return;
    }

    const overlay = document.createElement("div");
    overlay.id = "reporterModal";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.style.cssText =
        "position:fixed;inset:0;background:rgba(10,20,45,.55);display:flex;" +
        "align-items:center;justify-content:center;z-index:9999;padding:20px";

    const numberRow = item.contactNumber
        ? '<div class="helper" style="margin-top:10px">Contact number</div>' +
          '<div style="font-weight:700">' + escapeHTML(item.contactNumber) + "</div>"
        : "";

    overlay.innerHTML =
        '<div style="background:#fff;border-radius:16px;max-width:400px;width:100%;' +
        'padding:28px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.25)">' +
        '<div style="font-size:38px;margin-bottom:8px">✉</div>' +
        '<h3 style="margin:0 0 8px;color:#10285a">Contact the reporter</h3>' +
        '<p class="subtitle" style="margin:0 0 18px">Use these details to reach the person who posted this item.</p>' +
        '<div style="background:#f3f6fc;border-radius:12px;padding:14px;margin-bottom:18px;text-align:left">' +
        '<div class="helper">Name</div>' +
        '<div style="font-weight:700;margin-bottom:10px">' +
        escapeHTML(item.postedBy || "Not provided") + "</div>" +
        '<div class="helper">Email</div>' +
        '<div style="font-weight:700;overflow-wrap:anywhere" id="reporterEmail">' +
        escapeHTML(item.contactEmail) + "</div>" +
        numberRow +
        "</div>" +
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
        '<button class="btn btn-outline" type="button" id="reporterCopy">Copy email</button>' +
        '<button class="btn btn-primary" type="button" id="reporterClose">Close</button>' +
        "</div></div>";

    document.body.appendChild(overlay);

    function close() {
        overlay.remove();
        document.removeEventListener("keydown", onKey);
    }

    function onKey(event) {
        if (event.key === "Escape") {
            close();
        }
    }

    overlay.addEventListener("click", function(event) {
        if (event.target === overlay) {
            close();
        }
    });

    document.getElementById("reporterClose").addEventListener("click", close);
    document.addEventListener("keydown", onKey);

    document.getElementById("reporterCopy").addEventListener("click", async function() {
        const button = this;

        try {
            await navigator.clipboard.writeText(item.contactEmail);
            button.textContent = "Copied!";
        } catch (error) {
            // Clipboard blocked: select the text so it can be copied by hand
            const range = document.createRange();
            range.selectNodeContents(document.getElementById("reporterEmail"));
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            button.textContent = "Press Ctrl+C";
        }
    });
}

// ==========================================

const claimForm = document.getElementById("claimForm");

if (claimForm) {
(async function() {
    const params = new URLSearchParams(window.location.search);
    const listingId = params.get("id");

    let item = null;

    try {
        item = await ListingsDB.getById(listingId);
    } catch (error) {
        console.error("Unable to load listing:", error);
    }

    const claimSection = document.getElementById("claimSection");
    const ownerMessage = document.getElementById("ownerMessage");

    if (!item) {
        document.getElementById("detailName").textContent = "Item not found";
        document.getElementById("detailDescription").textContent =
            "This listing does not exist or may have been removed.";

        claimSection.hidden = true;
    } else {
        const currentUser = getCurrentUser();
        const currentEmail = currentUser && currentUser.email
            ? currentUser.email.trim().toLowerCase()
            : "";

        const ownerEmail = getOwnerEmail(item);
        const isOwner = currentEmail !== "" && currentEmail === ownerEmail;
        const isClaimed = item.status === "Claimed" || item.status === "Returned";
        const isAdminViewer = currentEmail === "ardie_mendoza2005@yahoo.com";

        document.title = item.name + " | BatStateU Lost & Found";

        document.getElementById("detailName").textContent = item.name;
        document.getElementById("detailId").textContent = "Listing ID: " + item.id;
        document.getElementById("detailHeading").textContent = item.name;
        document.getElementById("detailCategory").textContent = item.category;
        document.getElementById("detailDescription").textContent = item.description;
        document.getElementById("detailDate").textContent =
            "▦  Reported: " + formatListingDate(item.date);
        document.getElementById("detailCampus").textContent =
            "⌖  " + item.campus;
        document.getElementById("detailLocation").textContent =
            "⌖  " + item.location;
        document.getElementById("detailType").textContent =
            "▣  Type: " + item.type;
        document.getElementById("detailPoster").textContent =
            "Posted by: " + (item.postedBy || "Unknown user");

        const statusElement = document.getElementById("detailStatus");

        if (item.status === "Returned") {
            statusElement.textContent = "RETURNED";
            statusElement.className = "status returned";
        } else if (item.status === "Claimed") {
            statusElement.textContent = "CLAIMED";
            statusElement.className = "status claimed";
        } else if (item.type === "Lost") {
            statusElement.textContent = "LOST ITEM";
            statusElement.className = "status lost";
        } else {
            statusElement.textContent = "FOUND • AVAILABLE";
            statusElement.className = "status available";
        }

        // CLAIMED BY (shown once the owner approved a claim)
        const claimedByElement = document.getElementById("detailClaimedBy");

        if (claimedByElement && isClaimed) {
            // Saved with the listing when the claim was approved;
            // older listings fall back to the claim saved in this browser.
            let claimerName = item.claimedByName;
            let claimerEmail = item.claimedByEmail;

            if (!claimerName) {
                const approvedClaim = getClaims().find(function(claim) {
                    return claim.listingId === item.id &&
                        claim.status === "Approved";
                });

                if (approvedClaim) {
                    claimerName = approvedClaim.claimantName;
                    claimerEmail = approvedClaim.claimantEmail;
                }
            }

            if (claimerName) {
                let claimedByText = "✓  Claimed by: " + claimerName;

                // Only the poster and the administrator see the email
                if ((isOwner || isAdminViewer) && claimerEmail) {
                    claimedByText += " (" + claimerEmail + ")";
                }

                claimedByElement.textContent = claimedByText;
                claimedByElement.hidden = false;
            }
        }

        // RETURNED TO (shown once the poster handed the item back)
        const returnedToElement = document.getElementById("detailReturnedTo");

        if (returnedToElement && item.status === "Returned" && item.returnedToName) {
            let returnedText = "↩  Returned to: " + item.returnedToName;

            if ((isOwner || isAdminViewer) && item.returnedToEmail) {
                returnedText += " (" + item.returnedToEmail + ")";
            }

            returnedToElement.textContent = returnedText;
            returnedToElement.hidden = false;
        }

        // OWNER ACTIONS: Returned / Unclaimed
        const ownerActions = document.getElementById("ownerActions");

        if (ownerActions && isOwner && isClaimed) {
            const returnedButton = document.getElementById("markReturnedBtn");
            const unclaimedButton = document.getElementById("markUnclaimedBtn");
            const returnForm = document.getElementById("returnForm");
            const returnMessage = document.getElementById("returnMessage");
            const hint = document.getElementById("ownerActionsHint");

            ownerActions.hidden = false;

            if (item.status === "Returned") {
                returnedButton.hidden = true;
                hint.textContent =
                    "This item was returned. If it turns out the person was not the real owner, you can make it available again.";
            } else {
                hint.textContent =
                    "Once you hand the item over, mark it as returned. If the claim was not from the real owner, mark it as unclaimed.";
            }

            returnedButton.addEventListener("click", function() {
                returnForm.hidden = false;
                document.getElementById("returnName").focus();
            });

            document.getElementById("cancelReturnBtn").addEventListener("click", function() {
                returnForm.hidden = true;
                returnMessage.hidden = true;
            });

            returnForm.addEventListener("submit", async function(event) {
                event.preventDefault();

                const name = document.getElementById("returnName").value.trim();
                const email = document.getElementById("returnEmail").value.trim();

                returnMessage.hidden = false;

                if (!name || !email.includes("@")) {
                    returnMessage.textContent =
                        "Please enter the person's name and a valid email.";
                    return;
                }

                try {
                    await ListingsDB.markReturned(item.id, name, email);
                    window.location.reload();
                } catch (error) {
                    console.error("Return error:", error);
                    returnMessage.textContent =
                        "Unable to mark the item as returned. Please try again.";
                }
            });

            unclaimedButton.addEventListener("click", async function() {
                const confirmed = confirm(
                    "Make this item available for claiming again? The current claim will be cancelled."
                );

                if (!confirmed) {
                    return;
                }

                try {
                    await ListingsDB.markUnclaimed(item.id);

                    // Cancel the approved claim so the item can be claimed again
                    const claims = getClaims();

                    claims.forEach(function(claim) {
                        if (claim.listingId === item.id && claim.status === "Approved") {
                            claim.status = "Rejected";
                        }
                    });

                    saveClaims(claims);
                    window.location.reload();
                } catch (error) {
                    console.error("Unclaim error:", error);
                    alert("Unable to update the item. Please try again.");
                }
            });
        }

        // CONTACT REPORTER
        const contactLink = document.getElementById("contactReporter");

        if (item.contactEmail) {
            contactLink.addEventListener("click", function() {
                showReporterContact(item);
            });
        } else {
            contactLink.hidden = true;
        }

        // CONTACT NUMBER
        const contactNumberLink = document.getElementById("contactNumber");

        if (contactNumberLink) {
            if (item.contactNumber && item.contactNumber.trim() !== "") {
                const number = item.contactNumber.trim();

                contactNumberLink.textContent = "☎ Contact Number: " + number;
                contactNumberLink.href = "tel:" + number.replace(/[^\d+]/g, "");
                contactNumberLink.hidden = false;
            } else {
                contactNumberLink.hidden = true;
            }
        }

        // DISPLAY PHOTOS
        const mainPhoto = document.getElementById("mainPhoto");
        const thumbnailRow = document.getElementById("thumbnailRow");

        if (item.photos && item.photos.length > 0) {
            mainPhoto.innerHTML = "";

            const mainImage = document.createElement("img");
            mainImage.src = item.photos[0];
            mainImage.alt = item.name;
            mainImage.style.width = "100%";
            mainImage.style.height = "100%";
            mainImage.style.objectFit = "contain";

            mainPhoto.appendChild(mainImage);

            item.photos.forEach(function(photo, index) {
                const thumbnail = document.createElement("img");

                thumbnail.src = photo;
                thumbnail.alt = "Item photo " + (index + 1);
                thumbnail.className = "thumb";
                thumbnail.style.objectFit = "cover";
                thumbnail.style.cursor = "pointer";

                thumbnail.addEventListener("click", function() {
                    mainImage.src = photo;
                });

                thumbnailRow.appendChild(thumbnail);
            });
        }

        // CLAIM FORM VISIBILITY
        if (isAdminViewer) {
            claimSection.hidden = true;
            ownerMessage.hidden = false;
            ownerMessage.textContent =
                "Administrator view: you can view this listing but cannot claim or interact with it.";

            // Administrators only have access to the dashboard
            const nav = document.querySelector(".nav");
            if (nav) {
                nav.innerHTML =
                    '<a href="admin-dashboard.html" title="Dashboard">⌂<span>Dashboard</span></a>';
            }

            document.querySelectorAll(".brand").forEach(function(link) {
                link.setAttribute("href", "admin-dashboard.html");
            });

            document.querySelectorAll(".back-link").forEach(function(link) {
                link.setAttribute("href", "admin-dashboard.html");
                link.textContent = "← Back to dashboard";
            });

            const topSearch = document.querySelector(".topbar .search");
            const topActions = document.querySelector(".topbar .top-actions");
            if (topSearch) topSearch.hidden = true;
            if (topActions) topActions.hidden = true;

            const signOutLink = document.querySelector(".sidebar-bottom a");
            if (signOutLink) {
                signOutLink.addEventListener("click", async function(event) {
                    event.preventDefault();

                    if (window.supabaseClient) {
                        await window.supabaseClient.auth.signOut();
                    }

                    localStorage.removeItem("currentUser");
                    window.location.href = "index.html";
                });
            }
        } else if (item.type !== "Found") {
            claimSection.hidden = true;
            ownerMessage.hidden = false;
            ownerMessage.textContent =
                "Only found items can receive claim requests.";
        } else if (isClaimed) {
            claimSection.hidden = true;
            ownerMessage.hidden = false;
            ownerMessage.textContent =
                "This item has already been claimed or returned.";
        } else if (isOwner) {
            claimSection.hidden = true;
            ownerMessage.hidden = false;
            ownerMessage.textContent =
                "This is your listing. You can review incoming claim requests in My Listings.";
        } else {
            // PREFILL CLAIMANT INFORMATION
            if (currentUser) {
                document.getElementById("claimEmail").value =
                    currentUser.email;
            }

            // CHECK FOR EXISTING CLAIM
            const existingClaim = getClaims().find(function(claim) {
                return claim.listingId === item.id &&
                    claim.claimantEmail.toLowerCase() ===
                    document.getElementById("claimEmail").value.trim().toLowerCase() &&
                    claim.status === "Pending";
            });

            if (existingClaim) {
                document.getElementById("claimMessage").hidden = false;
                document.getElementById("claimMessage").textContent =
                    "You already have a pending claim for this item.";
                claimForm.querySelector("button[type='submit']").disabled = true;
            }
        }

        // SUBMIT CLAIM
        claimForm.addEventListener("submit", async function(event) {
            event.preventDefault();

            const message = document.getElementById("claimMessage");

            const claimantEmail =
                document.getElementById("claimEmail").value.trim().toLowerCase();

            // Use the name the user registered with
            const loggedInUser = getCurrentUser();
            const claimantName = loggedInUser
                ? (loggedInUser.firstName + " " + loggedInUser.lastName).trim()
                : "";

            const reason =
                document.getElementById("claimReason").value.trim();

            message.hidden = false;

            if (!claimantEmail || !reason) {
                message.textContent = "Please complete all required fields.";
                return;
            }

            if (!claimantEmail.includes("@")) {
                message.textContent = "Please enter a valid email address.";
                return;
            }

            let latestItem = null;

            try {
                latestItem = await ListingsDB.getById(item.id);
            } catch (error) {
                console.error("Unable to load listing:", error);
            }

            if (!latestItem || latestItem.type !== "Found" ||
                latestItem.status === "Claimed" ||
                latestItem.status === "Returned") {
                message.textContent = "This item is no longer available for claiming.";
                return;
            }

            if (claimantEmail === getOwnerEmail(latestItem)) {
                message.textContent = "You cannot claim your own listing.";
                return;
            }

            const claims = getClaims();

            const duplicateClaim = claims.find(function(claim) {
                return claim.listingId === item.id &&
                    claim.claimantEmail.toLowerCase() === claimantEmail &&
                    (claim.status === "Pending" || claim.status === "Approved");
            });

            if (duplicateClaim) {
                message.textContent =
                    "You already submitted a claim for this item.";
                return;
            }

            const newClaim = {
                id: "claim-" + Date.now(),
                listingId: item.id,
                itemName: item.name,
                ownerEmail: getOwnerEmail(latestItem),
                claimantName: claimantName,
                claimantEmail: claimantEmail,
                reason: reason,
                status: "Pending",
                createdAt: new Date().toISOString()
            };

            claims.push(newClaim);
            saveClaims(claims);

            // NOTIFY THE OWNER OF THE ITEM
            if (typeof addNotification === "function") {
                addNotification(
                    getOwnerEmail(latestItem),
                    "claim",
                    "Someone submitted a claim request",
                    claimantName + " has submitted a claim for your reported item, " + item.name + "."
                );
            }

            message.textContent =
                "Your claim request has been submitted successfully!";

            claimForm.reset();

            const user = getCurrentUser();

            if (user) {
                document.getElementById("claimEmail").value = user.email;
            }

            claimForm.querySelector("button[type='submit']").disabled = true;
        });
    }
})();
}

// ==========================================
// MY LISTINGS PAGE
// ==========================================

const myListingsBody = document.getElementById("myListingsBody");

if (myListingsBody) {
    const currentUser = getCurrentUser();

    const userEmail = currentUser && currentUser.email
        ? currentUser.email.trim().toLowerCase()
        : "";

    const filterButtons = document.querySelectorAll("[data-filter]");
    const claimRequestsList = document.getElementById("claimRequestsList");

    let selectedFilter = "All";
    let myListingsCache = [];

    function getMyListings() {
        return myListingsCache;
    }

    function renderMyListings() {
        const myListings = getMyListings();

        const filteredListings = myListings.filter(function(item) {
            if (selectedFilter === "All") {
                return true;
            }

            if (selectedFilter === "Claimed") {
                return item.status === "Claimed";
            }

            if (selectedFilter === "Returned") {
                return item.status === "Returned";
            }

            return item.type === selectedFilter;
        });

        myListingsBody.innerHTML = "";

        if (filteredListings.length === 0) {
            myListingsBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:center;padding:25px">
                        No listings found.
                    </td>
                </tr>
            `;
            return;
        }

        filteredListings.forEach(function(item) {
            const row = document.createElement("tr");

            let statusText = "Available";
            let statusClass = "available";

            if (item.status === "Claimed") {
                statusText = "Claimed";
                statusClass = "claimed";
            } else if (item.status === "Returned") {
                statusText = "Returned";
                statusClass = "returned";
            } else if (item.type === "Lost") {
                statusText = "Lost";
                statusClass = "lost";
            }

            row.innerHTML = `
                <td>${escapeHTML(item.name)}</td>
                <td>${escapeHTML(item.type)}</td>
                <td>${escapeHTML(item.campus)}</td>
                <td>${escapeHTML(formatListingDate(item.date))}</td>
                <td>
                    <span class="status ${statusClass}" style="position:static">
                        ${escapeHTML(statusText)}
                    </span>
                </td>
                <td>
                    <a class="back-link"
                       href="item-details.html?id=${encodeURIComponent(item.id)}">
                       View
                    </a>
                    &nbsp;·&nbsp;
                    <a class="back-link delete-listing" href="#"
                       data-id="${escapeHTML(item.id)}">
                       Delete
                    </a>
                </td>
            `;

            myListingsBody.appendChild(row);
        });
    }

    // ==========================================
    // DISPLAY INCOMING CLAIM REQUESTS
    // ==========================================

    function renderClaimRequests() {
        const myListings = getMyListings();
        const myListingIds = myListings.map(function(item) {
            return item.id;
        });

        const claims = getClaims().filter(function(claim) {
            return myListingIds.includes(claim.listingId);
        });

        claimRequestsList.innerHTML = "";

        if (claims.length === 0) {
            claimRequestsList.innerHTML = `
                <div class="panel" style="grid-column:1/-1;text-align:center">
                    <h3>No claim requests yet</h3>
                    <p class="subtitle">Incoming requests for your items will appear here.</p>
                </div>
            `;
            return;
        }

        claims.slice().reverse().forEach(function(claim) {
            const card = document.createElement("div");
            card.className = "panel";

            let statusColor = "var(--amber)";

            if (claim.status === "Approved") {
                statusColor = "var(--green)";
            } else if (claim.status === "Rejected") {
                statusColor = "var(--red)";
            }

            let actionButtons = "";

            if (claim.status === "Pending") {
                actionButtons = `
                    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
                        <button class="btn btn-primary approve-claim"
                                data-id="${escapeHTML(claim.id)}">
                            Approve
                        </button>
                        <button class="btn btn-outline reject-claim"
                                data-id="${escapeHTML(claim.id)}">
                            Reject
                        </button>
                    </div>
                `;
            }

            card.innerHTML = `
                <div class="eyebrow">Claim request</div>
                <h3 style="margin:8px 0">${escapeHTML(claim.itemName)}</h3>

                <p class="subtitle">
                    <strong>Claimant:</strong> ${escapeHTML(claim.claimantName)}
                </p>

                <p class="subtitle">
                    <strong>Email:</strong> ${escapeHTML(claim.claimantEmail)}
                </p>

                <p style="margin-top:12px">
                    <strong>Explanation:</strong><br>
                    ${escapeHTML(claim.reason)}
                </p>

                <p style="margin-top:14px">
                    <strong>Status:</strong>
                    <span style="color:${statusColor};font-weight:700">
                        ${escapeHTML(claim.status)}
                    </span>
                </p>

                ${actionButtons}
            `;

            claimRequestsList.appendChild(card);
        });

        // APPROVE CLAIM
        document.querySelectorAll(".approve-claim").forEach(function(button) {
            button.addEventListener("click", async function() {
                const confirmed = confirm(
                    "Are you sure you want to approve this claim? Other pending claims for this item will be rejected."
                );

                if (!confirmed) {
                    return;
                }

                const claims = getClaims();
                const selectedClaim = claims.find(function(claim) {
                    return claim.id === button.dataset.id;
                });

                if (!selectedClaim || selectedClaim.status !== "Pending") {
                    alert("This claim is no longer pending.");
                    return;
                }

                const selectedItem = myListingsCache.find(function(item) {
                    return item.id === selectedClaim.listingId;
                });

                if (!selectedItem || selectedItem.status === "Claimed" ||
                    selectedItem.status === "Returned") {
                    alert("This item is no longer available.");
                    return;
                }

                if (getOwnerEmail(selectedItem) !== userEmail) {
                    alert("You are not the owner of this listing.");
                    return;
                }

                selectedClaim.status = "Approved";
                selectedClaim.reviewedAt = new Date().toISOString();

                // Reject other pending claims for this item
                claims.forEach(function(claim) {
                    if (claim.listingId === selectedItem.id &&
                        claim.id !== selectedClaim.id &&
                        claim.status === "Pending") {
                        claim.status = "Rejected";
                        claim.reviewedAt = new Date().toISOString();
                    }
                });

                try {
                    await ListingsDB.markClaimed(
                        selectedItem.id,
                        selectedClaim.claimantName,
                        selectedClaim.claimantEmail
                    );
                } catch (error) {
                    console.error("Approve error:", error);
                    alert("Unable to approve the claim. Please try again.");
                    return;
                }

                selectedItem.status = "Claimed";

                saveClaims(claims);

                if (typeof addNotification === "function") {
                    addNotification(
                        userEmail,
                        "claim",
                        "You approved a claim request",
                        "You approved " + (selectedClaim.claimantName || "a user") +
                        "'s claim request for " + selectedItem.name + "."
                    );
                }

                alert("Claim approved successfully!");
                renderMyListings();
                renderClaimRequests();
            });
        });

        // REJECT CLAIM
        document.querySelectorAll(".reject-claim").forEach(function(button) {
            button.addEventListener("click", function() {
                const confirmed = confirm("Are you sure you want to reject this claim?");

                if (!confirmed) {
                    return;
                }

                const claims = getClaims();

                const selectedClaim = claims.find(function(claim) {
                    return claim.id === button.dataset.id;
                });

                if (!selectedClaim || selectedClaim.status !== "Pending") {
                    alert("This claim is no longer pending.");
                    return;
                }

                if (selectedClaim.ownerEmail !== userEmail) {
                    alert("You are not authorized to review this claim.");
                    return;
                }

                selectedClaim.status = "Rejected";
                selectedClaim.reviewedAt = new Date().toISOString();

                saveClaims(claims);

                if (typeof addNotification === "function") {
                    addNotification(
                        userEmail,
                        "claim",
                        "You rejected a claim request",
                        "You rejected " + (selectedClaim.claimantName || "a user") +
                        "'s claim request for " + (selectedClaim.itemName || "your item") + "."
                    );
                }

                alert("Claim rejected.");
                renderClaimRequests();
            });
        });
    }

    // ==========================================
    // FILTER BUTTONS
    // ==========================================

    filterButtons.forEach(function(button) {
        button.addEventListener("click", function() {
            filterButtons.forEach(function(otherButton) {
                otherButton.classList.remove("active");
            });

            button.classList.add("active");
            selectedFilter = button.dataset.filter;

            renderMyListings();
        });
    });

    if (!userEmail) {
        myListingsBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;padding:25px">
                    No logged-in user found. Log in to see your listings.
                </td>
            </tr>
        `;

        claimRequestsList.innerHTML = `
            <div class="panel">
                <p class="subtitle">Log in to review your claim requests.</p>
            </div>
        `;
    } else {
        ListingsDB.getByOwnerEmail(userEmail)
            .then(function(rows) {
                myListingsCache = rows;
                renderMyListings();
                renderClaimRequests();
            })
            .catch(function(error) {
                console.error("Unable to load listings:", error);
                myListingsBody.innerHTML = `
                    <tr>
                        <td colspan="6" style="text-align:center;padding:25px">
                            Unable to load your listings. Please try again later.
                        </td>
                    </tr>
                `;
            });

        // DELETE OWN LISTING (e.g. you found your lost item)
        myListingsBody.addEventListener("click", async function(event) {
            const deleteLink = event.target.closest(".delete-listing");

            if (!deleteLink) {
                return;
            }

            event.preventDefault();

            const confirmed = confirm(
                "Delete this listing? This cannot be undone."
            );

            if (!confirmed) {
                return;
            }

            try {
                await ListingsDB.remove(deleteLink.dataset.id);

                myListingsCache = myListingsCache.filter(function(item) {
                    return item.id !== deleteLink.dataset.id;
                });

                renderMyListings();
                renderClaimRequests();
            } catch (error) {
                console.error("Delete error:", error);
                alert("Unable to delete the listing. Please try again.");
            }
        });
    }
}
