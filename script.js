"use strict";

const predefinedApartments = [
  {
    id: "belathur-builder-floor",
    name: "2 BHK / Bedroom Builder Floor for rent in Belathur KR Puram - 800 Sqft- 2nd floor (out of 4)",
    address: "Belathur, KR Puram, Bangalore",
    collectionUrl: "https://www.99acres.com/2-bhk-bedroom-independent-builder-floor-for-rent-in-belathur-bangalore-east-800-sqft-r1-spid-E94137028",
    ownerName: "Naresh",
    ownerPhone: "",
    latitude: 12.9989822,
    longitude: 77.7408733,
    description: "",
  },
  {
    id: "seegehalli-builder-floor",
    name: "2 BHK / Bedroom Builder Floor for rent in Seegehalli Bangalore - 900 Sqft- 3rd floor (out of 3)",
    address: "Seegehalli, Bangalore",
    collectionUrl: "https://www.99acres.com/2-bhk-bedroom-independent-builder-floor-for-rent-in-seegehalli-bangalore-east-900-sqft-r1-spid-Q94645100",
    ownerName: "Soma Sekhar",
    ownerPhone: "",
    latitude: 13.0164845,
    longitude: 77.71748,
    description: "",
  },
  {
    id: "karnasree-layout-builder-floor",
    name: "2 BHK / Bedroom Builder Floor for rent in Karnasree Layout KR Puram Bangalore - 900 Sqft- 1st floor (out of 3)",
    address: "Karnasree Layout, KR Puram, Bangalore",
    collectionUrl: "https://www.99acres.com/2-bhk-bedroom-independent-builder-floor-for-rent-in-karnasree-layout-kr-puram-bangalore-east-900-sqft-r1-spid-J93072706",
    ownerName: "Yogaraj",
    ownerPhone: "",
    latitude: 13.007516,
    longitude: 77.695935,
    description: "",
  },
  {
    id: "msp-tc-palaya-builder-floor",
    name: "2 BHK / Bedroom Builder Floor for rent in MSP Independent House TC Palaya KR Puram - 900 Sqft- Basement floor (out of 3)",
    address: "TC Palaya, KR Puram, Bangalore",
    collectionUrl: "https://www.99acres.com/2-bhk-bedroom-independent-builder-floor-for-rent-in-msp-independent-house-tc-palaya-bangalore-east-900-sqft-spid-W96191090",
    ownerName: "sethumadhavan",
    ownerPhone: "",
    latitude: 13.0105743,
    longitude: 77.6932572,
    description: "",
  },
  {
    id: "tc-palaya-apartment",
    name: "2 BHK / Bedroom Apartment / Flat for rent in TC Palaya KR Puram - 1500 Sqft- 2nd floor (out of 5)",
    address: "TC Palaya, KR Puram, Bangalore",
    collectionUrl: "https://www.99acres.com/2-bhk-bedroom-apartment-flat-for-rent-in-tc-palaya-bangalore-east-1500-sqft-r3-spid-E46750395",
    ownerName: "",
    ownerPhone: "",
    latitude: 13.0105743,
    longitude: 77.6932572,
    description: "",
  },
  {
    id: "anandapura-builder-floor",
    name: "2 BHK / Bedroom Builder Floor for rent in Anandapura Old Madras Road - 850 Sqft- 2nd floor (out of 3)",
    address: "Anandapura, Old Madras Road, Bangalore",
    collectionUrl: "https://www.99acres.com/2-bhk-bedroom-independent-builder-floor-for-rent-in-anandapura-bangalore-east-850-sqft-r2-spid-I40229443",
    ownerName: "",
    ownerPhone: "",
    latitude: 13.0239276,
    longitude: 77.6923621,
    description: "",
  },
];

const listElement = document.querySelector("#apartment-list");
const listScrollControls = document.querySelector("#list-scroll-controls");
const scrollListUpButton = document.querySelector("#scroll-list-up");
const scrollListDownButton = document.querySelector("#scroll-list-down");
const searchInput = document.querySelector("#apartment-search");
const countElement = document.querySelector("#listing-count");
const emptySearchElement = document.querySelector("#empty-search");
const collectionStatus = document.querySelector("#collection-status");
const collectionDialog = document.querySelector("#collection-dialog");
const collectionForm = document.querySelector("#collection-form");
const collectionDialogTitle = document.querySelector("#collection-dialog-title");
const saveCollectionButton = document.querySelector("#save-collection-button");
const addCollectionButton = document.querySelector("#add-collection-button");
const extractControls = document.querySelector("#extract-controls");
const extractUrlInput = document.querySelector("#extract-url-input");
const extractButton = document.querySelector("#extract-collection-button");
const extractStatus = document.querySelector("#extract-status");
const authStateElement = document.querySelector("#auth-state");
const signInButton = document.querySelector("#sign-in-button");
const signOutButton = document.querySelector("#sign-out-button");
const authDialog = document.querySelector("#auth-dialog");
const authForm = document.querySelector("#auth-form");
const authFormStatus = document.querySelector("#auth-form-status");
const submitAuthButton = document.querySelector("#submit-auth-button");
const defaultStateElement = document.querySelector("#default-state");
const selectedDetailsElement = document.querySelector("#selected-details");
const detailNameElement = document.querySelector("#detail-name");
const detailAddressElement = document.querySelector("#detail-address");
const detailOwnerElement = document.querySelector("#detail-owner");
const detailPhoneElement = document.querySelector("#detail-phone");
const callButton = document.querySelector("#call-button");
const directionsLink = document.querySelector("#directions-link");

let apartments = predefinedApartments;
let supabaseClient = null;
let currentUser = null;
let canManageCollections = false;
let editorAccessCheckFailed = false;
let selectedApartmentId = null;
let editingApartmentId = null;
let isSaving = false;
let collectionExtractionSequence = 0;
let map;
let apartmentMarker;
let lastGeocodeRequestAt = 0;
let collectionLoadSequence = 0;
let authStateSequence = 0;
const deletingCollectionIds = new Set();

function setCollectionStatus(message, isError = false) {
  collectionStatus.textContent = message;
  collectionStatus.classList.toggle("is-error", isError);
  collectionStatus.classList.toggle("is-visible", Boolean(message));
  collectionStatus.setAttribute("role", isError ? "alert" : "status");
}

function setAuthStatus(message, isError = false) {
  authFormStatus.textContent = message;
  authFormStatus.classList.toggle("is-error", isError);
  authFormStatus.classList.toggle("is-visible", Boolean(message));
}

function setExtractStatus(message, isError = false) {
  extractStatus.textContent = message;
  extractStatus.classList.toggle("is-error", isError);
  extractStatus.classList.toggle("is-visible", Boolean(message));
  extractStatus.setAttribute("role", isError ? "alert" : "status");
}

function isValidCollectionUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function getSupabaseConfigurationError() {
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    return "The Supabase client could not be loaded. Check your internet connection and reload.";
  }

  const config = window.APARTMENT_FINDER_SUPABASE;
  if (!config || !config.url || !config.anonKey || /YOUR_|PLACEHOLDER/i.test(`${config.url} ${config.anonKey}`)) {
    return "Supabase is not configured. Add your project URL and publishable/anon key in supabase-config.js.";
  }

  try {
    const projectUrl = new URL(config.url);
    if (projectUrl.protocol !== "https:") {
      return "The Supabase project URL must use HTTPS.";
    }
  } catch {
    return "The Supabase project URL in supabase-config.js is invalid.";
  }

  return "";
}

function updateAuthControls() {
  if (!supabaseClient) {
    signInButton.hidden = true;
    signOutButton.hidden = true;
    authStateElement.textContent = "Read-only preview";
    return;
  }

  signInButton.hidden = Boolean(currentUser);
  signOutButton.hidden = !currentUser;
  authStateElement.textContent = !currentUser
    ? "Public access"
    : editorAccessCheckFailed
      ? "Access check unavailable"
    : canManageCollections
      ? `Editor: ${currentUser.email || "signed in"}`
      : "Signed in · view only";
}

function fromDatabaseRow(row) {
  return {
    id: row.id,
    collectionName: row.collection_name,
    collectionUrl: row.collection_url,
    name: row.apartment_name,
    address: row.apartment_address,
    ownerName: row.owner_name || "",
    ownerPhone: row.owner_phone || "",
    latitude: row.latitude === null ? null : Number(row.latitude),
    longitude: row.longitude === null ? null : Number(row.longitude),
    description: row.description || "",
  };
}

function toDatabaseRow(formData) {
  const collectionName = formData.get("collectionName").trim();
  const collectionUrl = formData.get("collectionUrl").trim();
  const apartmentName = formData.get("name").trim();
  const apartmentAddress = formData.get("address").trim();
  const latitudeValue = formData.get("latitude").trim();
  const longitudeValue = formData.get("longitude").trim();
  const latitude = latitudeValue === "" ? null : Number(latitudeValue);
  const longitude = longitudeValue === "" ? null : Number(longitudeValue);

  if (!collectionName || !apartmentName || !apartmentAddress) {
    throw new Error("Complete all required fields before saving.");
  }
  if (!isValidCollectionUrl(collectionUrl)) {
    throw new Error("Enter a valid collection link that starts with http:// or https://.");
  }
  if ((latitudeValue === "") !== (longitudeValue === "")) {
    throw new Error("Enter both latitude and longitude, or leave both blank.");
  }
  if (
    (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
    (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
  ) {
    throw new Error("Enter valid coordinates within the allowed latitude and longitude ranges.");
  }

  return {
    collection_name: collectionName,
    collection_url: collectionUrl,
    apartment_name: apartmentName,
    apartment_address: apartmentAddress,
    owner_name: formData.get("ownerName").trim(),
    owner_phone: formData.get("ownerPhone").trim(),
    latitude,
    longitude,
    description: formData.get("description").trim(),
  };
}

function refreshApartments() {
  renderApartments(searchInput.value);
  refreshSelectedApartment();
}

function clearSelectedApartment() {
  selectedApartmentId = null;
  defaultStateElement.hidden = false;
  selectedDetailsElement.hidden = true;
  if (apartmentMarker) {
    apartmentMarker.remove();
    apartmentMarker = null;
  }
}

function refreshSelectedApartment() {
  if (!selectedApartmentId) {
    return;
  }

  const selectedApartment = apartments.find((apartment) => apartment.id === selectedApartmentId);
  if (!selectedApartment) {
    clearSelectedApartment();
    return;
  }

  void selectApartment(selectedApartment, { flyTo: false });
}

async function loadCollections({ silent = false } = {}) {
  if (!supabaseClient) {
    return false;
  }

  const requestSequence = ++collectionLoadSequence;
  if (!silent) {
    setCollectionStatus("Loading shared collections...");
  }

  try {
    const { data, error } = await supabaseClient
      .from("apartment_collections")
      .select("*")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    if (error) {
      throw error;
    }
    if (!Array.isArray(data)) {
      throw new Error("Supabase returned an invalid collections response.");
    }
    if (requestSequence !== collectionLoadSequence) {
      return false;
    }

    apartments = data.map(fromDatabaseRow);
    refreshApartments();
    if (!silent) {
      setCollectionStatus("");
    }
    return true;
  } catch (error) {
    console.error("Could not load shared apartment collections.", error);
    if (requestSequence === collectionLoadSequence) {
      setCollectionStatus(`Could not load shared collections: ${error.message || "Check Supabase settings and try again."}`, true);
    }
    return false;
  }
}

async function updateAuthState(session) {
  const requestSequence = ++authStateSequence;
  currentUser = session ? session.user : null;
  canManageCollections = false;
  editorAccessCheckFailed = false;
  updateAuthControls();

  if (currentUser && supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from("collection_editors")
        .select("user_id")
        .eq("user_id", currentUser.id)
        .maybeSingle();
      if (requestSequence !== authStateSequence) {
        return;
      }
      if (error) {
        throw error;
      }
      canManageCollections = Boolean(data);
    } catch (error) {
      console.error("Could not verify collection editor access.", error);
      editorAccessCheckFailed = true;
      setCollectionStatus("Could not verify editor permissions. You can still browse; try signing in again later.", true);
    }
  }

  if (requestSequence !== authStateSequence) {
    return;
  }
  updateAuthControls();
  refreshApartments();
}

function openAuthDialog() {
  if (!supabaseClient) {
    setCollectionStatus(getSupabaseConfigurationError(), true);
    return;
  }
  authForm.reset();
  setAuthStatus("");
  authDialog.showModal();
  authForm.elements.email.focus();
}

function openCollectionForm(apartment = null) {
  if (!supabaseClient) {
    setCollectionStatus(getSupabaseConfigurationError(), true);
    return;
  }
  if (!canManageCollections) {
    if (currentUser) {
      setCollectionStatus("This account is not approved to manage collections.", true);
    } else {
      openAuthDialog();
    }
    return;
  }

  collectionForm.reset();
  collectionExtractionSequence += 1;
  extractButton.disabled = false;
  extractButton.textContent = "Extract";
  editingApartmentId = apartment ? apartment.id : null;
  collectionDialogTitle.textContent = apartment ? "Edit Collection" : "Add Collection";
  saveCollectionButton.textContent = apartment ? "Save Changes" : "Save Collection";
  extractControls.hidden = Boolean(apartment);
  extractUrlInput.value = "";
  setExtractStatus("");

  if (apartment) {
    collectionForm.elements.collectionName.value = apartment.collectionName;
    collectionForm.elements.collectionUrl.value = apartment.collectionUrl;
    collectionForm.elements.name.value = apartment.name;
    collectionForm.elements.address.value = apartment.address;
    collectionForm.elements.ownerName.value = apartment.ownerName || "";
    collectionForm.elements.ownerPhone.value = apartment.ownerPhone || "";
    collectionForm.elements.latitude.value = apartment.latitude ?? "";
    collectionForm.elements.longitude.value = apartment.longitude ?? "";
    collectionForm.elements.description.value = apartment.description || "";
  }

  setCollectionStatus("");
  collectionDialog.showModal();
  collectionForm.elements.collectionName.focus();
}

async function extractCollection() {
  if (extractButton.disabled) {
    return;
  }
  const sourceUrl = extractUrlInput.value.trim();
  if (!isValidCollectionUrl(sourceUrl)) {
    setExtractStatus("Enter a valid website URL that starts with http:// or https://.", true);
    extractUrlInput.focus();
    return;
  }

  const requestSequence = ++collectionExtractionSequence;
  extractButton.disabled = true;
  extractButton.textContent = "Extracting...";
  setExtractStatus("Reading the public listing details...");
  try {
    const { data, error } = await supabaseClient.functions.invoke("extract-collection", {
      body: { url: sourceUrl },
    });
    if (error) {
      let responseMessage = "";
      const errorResponse = error.context;
      if (errorResponse && typeof errorResponse.clone === "function") {
        const responseText = await errorResponse.clone().text().catch(() => "");
        if (responseText) {
          try {
            const responseBody = JSON.parse(responseText);
            responseMessage = responseBody.error || responseBody.message || responseBody.error_description || "";
          } catch {
            responseMessage = "";
          }
        }
        if (!responseMessage && errorResponse.status) {
          responseMessage = errorResponse.status === 401
            ? "Supabase rejected your editor session. Sign out and sign in again."
            : errorResponse.status === 403
              ? "The request was denied. Check editor access and the Edge Function's allowed website origins."
              : errorResponse.status === 404
                ? "The extraction function was not found. Deploy the extract-collection Edge Function to Supabase."
                : `The extraction request failed (HTTP ${errorResponse.status}${errorResponse.statusText ? ` ${errorResponse.statusText}` : ""}).`;
        }
      }
      throw new Error(data && data.error ? data.error : responseMessage || error.message);
    }
    if (requestSequence !== collectionExtractionSequence) {
      return;
    }
    if (!data || !data.collection) {
      throw new Error(data && data.error ? data.error : "The website did not provide extractable apartment details.");
    }

    const extracted = data.collection;
    const fields = {
      collectionName: "collectionName",
      collectionUrl: "collectionUrl",
      name: "name",
      address: "address",
      ownerName: "ownerName",
      ownerPhone: "ownerPhone",
      latitude: "latitude",
      longitude: "longitude",
      description: "description",
    };
    for (const [resultKey, fieldName] of Object.entries(fields)) {
      const value = extracted[resultKey];
      collectionForm.elements[fieldName].value = value === null || value === undefined ? "" : String(value);
    }
    setExtractStatus("Details were extracted. Review and correct them before saving.");
    collectionForm.elements.collectionName.focus();
  } catch (error) {
    if (requestSequence !== collectionExtractionSequence) {
      return;
    }
    console.error("Could not extract apartment details from the website.", error);
    setExtractStatus(error.message || "Could not access or extract details from that website.", true);
  } finally {
    if (requestSequence === collectionExtractionSequence) {
      extractButton.disabled = false;
      extractButton.textContent = "Extract";
    }
  }
}

async function submitCollection(event) {
  event.preventDefault();
  if (isSaving || !collectionForm.reportValidity()) {
    return;
  }
  if (!canManageCollections || !currentUser) {
    setCollectionStatus("Sign in with an approved editor account before saving.", true);
    return;
  }

  let payload;
  try {
    payload = toDatabaseRow(new FormData(collectionForm));
  } catch (error) {
    setCollectionStatus(error.message, true);
    return;
  }

  const isEditing = Boolean(editingApartmentId);
  if (isEditing) {
    payload.updated_by = currentUser.id;
  } else {
    payload.created_by = currentUser.id;
    payload.updated_by = currentUser.id;
  }

  isSaving = true;
  saveCollectionButton.disabled = true;
  saveCollectionButton.textContent = isEditing ? "Saving..." : "Adding...";

  try {
    const result = isEditing
      ? await supabaseClient
        .from("apartment_collections")
        .update(payload)
        .eq("id", editingApartmentId)
        .select("*")
        .single()
      : await supabaseClient
        .from("apartment_collections")
        .insert(payload)
        .select("*")
        .single();

    if (result.error) {
      throw result.error;
    }
    if (!result.data) {
      throw new Error("Supabase did not return the saved collection.");
    }

    const savedApartment = fromDatabaseRow(result.data);
    const wasSelected = selectedApartmentId === savedApartment.id;
    apartments = isEditing
      ? apartments.map((apartment) => apartment.id === savedApartment.id ? savedApartment : apartment)
      : [...apartments, savedApartment];

    if (!isEditing) {
      searchInput.value = "";
    }
    collectionDialog.close();
    renderApartments(searchInput.value);
    if (wasSelected) {
      void selectApartment(savedApartment);
    }
    setCollectionStatus(isEditing ? "Collection updated successfully." : "Collection added successfully.");
    void loadCollections({ silent: true });
  } catch (error) {
    console.error("Could not save apartment collection.", error);
    setCollectionStatus(`Could not save the collection: ${error.message || "Check your connection and permissions."}`, true);
  } finally {
    isSaving = false;
    saveCollectionButton.disabled = false;
    saveCollectionButton.textContent = editingApartmentId ? "Save Changes" : "Save Collection";
  }
}

async function deleteCollection(apartment) {
  if (!canManageCollections || !currentUser) {
    setCollectionStatus("Sign in with an approved editor account before deleting collections.", true);
    return;
  }
  if (!window.confirm(`Delete "${apartment.collectionName}"? This cannot be undone.`)) {
    return;
  }
  if (deletingCollectionIds.has(apartment.id)) {
    return;
  }

  deletingCollectionIds.add(apartment.id);
  renderApartments(searchInput.value);
  try {
    const { data, error } = await supabaseClient
      .from("apartment_collections")
      .delete()
      .eq("id", apartment.id)
      .select("id")
      .single();

    if (error) {
      throw error;
    }
    if (!data) {
      throw new Error("The selected collection was not deleted. It may have already been removed.");
    }

    apartments = apartments.filter((item) => item.id !== data.id);
    if (selectedApartmentId === data.id) {
      clearSelectedApartment();
    }
    renderApartments(searchInput.value);
    setCollectionStatus("Collection deleted.");
    void loadCollections({ silent: true });
  } catch (error) {
    console.error("Could not delete apartment collection.", error);
    setCollectionStatus(`Could not delete the collection: ${error.message || "Check your connection and permissions."}`, true);
  } finally {
    deletingCollectionIds.delete(apartment.id);
    renderApartments(searchInput.value);
  }
}

function initializeMap() {
  map = L.map("map", {
    scrollWheelZoom: false,
  }).setView([12.9716, 77.5946], 10);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  }).addTo(map);
}

function updateCollectionScrollControls() {
  const hasOverflow = listElement.scrollHeight > listElement.clientHeight + 1;
  listScrollControls.hidden = !hasOverflow;
  scrollListUpButton.disabled = !hasOverflow || listElement.scrollTop <= 1;
  scrollListDownButton.disabled = !hasOverflow ||
    listElement.scrollTop + listElement.clientHeight >= listElement.scrollHeight - 1;
}

function scrollCollectionList(direction) {
  listElement.scrollBy({
    top: direction * Math.max(listElement.clientHeight * 0.8, 120),
    behavior: "smooth",
  });
}

function renderApartments(query = "") {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredApartments = apartments.filter((apartment) => {
    const searchableText = [
      apartment.collectionName,
      apartment.name,
      apartment.address,
      apartment.ownerName,
      apartment.ownerPhone,
      apartment.description,
    ].join(" ").toLocaleLowerCase();
    return searchableText.includes(normalizedQuery);
  });

  listElement.replaceChildren();
  countElement.textContent = `${filteredApartments.length} ${filteredApartments.length === 1 ? "place" : "places"}`;
  emptySearchElement.hidden = filteredApartments.length !== 0;

  filteredApartments.forEach((apartment) => {
    const item = document.createElement("li");
    const titleRow = document.createElement("div");
    const number = document.createElement("span");
    const name = document.createElement("a");
    const apartmentName = document.createElement("span");
    const address = document.createElement("span");
    const actions = document.createElement("div");
    const collectionLink = document.createElement("a");
    const mapButton = document.createElement("button");

    item.className = "apartment-card";
    if (apartment.id === selectedApartmentId) {
      item.classList.add("is-selected");
    }

    titleRow.className = "collection-title-row";
    number.className = "option-marker";
    number.setAttribute("aria-hidden", "true");
    number.textContent = String(apartments.indexOf(apartment) + 1).padStart(2, "0");
    name.className = "collection-name";
    name.href = apartment.collectionUrl;
    name.target = "_blank";
    name.rel = "noopener noreferrer";
    name.textContent = apartment.collectionName || apartment.name;
    address.className = "option-address";
    address.textContent = apartment.address;
    apartmentName.className = "option-apartment-name";
    apartmentName.textContent = apartment.name;

    actions.className = "collection-actions";
    collectionLink.className = "button button-secondary";
    collectionLink.href = apartment.collectionUrl;
    collectionLink.target = "_blank";
    collectionLink.rel = "noopener noreferrer";
    collectionLink.textContent = "Open Collection ↗";
    mapButton.className = "button button-primary";
    mapButton.type = "button";
    mapButton.setAttribute("aria-pressed", String(apartment.id === selectedApartmentId));
    mapButton.setAttribute("aria-label", `View ${apartment.name} on map`);
    mapButton.textContent = "View on Map 📍";
    mapButton.addEventListener("click", () => {
      void selectApartment(apartment);
    });

    titleRow.append(number, name);
    actions.append(collectionLink, mapButton);
    if (apartment.collectionName && apartment.collectionName !== apartment.name) {
      item.append(titleRow, apartmentName);
    } else {
      item.append(titleRow);
    }
    if (canManageCollections) {
      const editButton = document.createElement("button");
      const deleteButton = document.createElement("button");
      editButton.className = "button button-secondary";
      editButton.type = "button";
      editButton.textContent = "Edit";
      editButton.setAttribute("aria-label", `Edit ${apartment.collectionName || apartment.name}`);
      editButton.addEventListener("click", () => openCollectionForm(apartment));
      deleteButton.className = "button button-secondary button-danger";
      deleteButton.type = "button";
      deleteButton.textContent = deletingCollectionIds.has(apartment.id) ? "Deleting..." : "Delete";
      deleteButton.disabled = deletingCollectionIds.has(apartment.id);
      deleteButton.setAttribute("aria-label", `Delete ${apartment.collectionName || apartment.name}`);
      deleteButton.addEventListener("click", () => {
        void deleteCollection(apartment);
      });
      actions.append(editButton, deleteButton);
    }

    item.append(address, actions);
    listElement.append(item);
  });
  updateCollectionScrollControls();
}

let geocodeQueue = Promise.resolve();

function findCoordinates(apartment) {
  geocodeQueue = geocodeQueue.catch(() => {}).then(async () => {
    const waitTime = Math.max(0, 1100 - (Date.now() - lastGeocodeRequestAt));
    if (waitTime) {
      await new Promise((resolve) => window.setTimeout(resolve, waitTime));
    }

    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.search = new URLSearchParams({
      q: `${apartment.address}, Bangalore, India`,
      format: "jsonv2",
      limit: "1",
    });
    lastGeocodeRequestAt = Date.now();

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Address lookup failed with status ${response.status}.`);
    }
    const results = await response.json();
    if (!results.length) {
      throw new Error("No map location was found. Edit the collection to add latitude and longitude.");
    }

    const latitude = Number(results[0].lat);
    const longitude = Number(results[0].lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      throw new Error("The address lookup returned invalid coordinates.");
    }

    apartment.latitude = latitude;
    apartment.longitude = longitude;
  });
  return geocodeQueue;
}

function updateApartmentMarker(apartment, flyTo) {
  const location = [apartment.latitude, apartment.longitude];
  if (apartmentMarker) {
    apartmentMarker.setLatLng(location);
  } else {
    apartmentMarker = L.marker(location).addTo(map);
  }

  const popup = document.createElement("div");
  const popupName = document.createElement("strong");
  const popupAddress = document.createElement("div");
  const popupOwner = document.createElement("div");
  const popupPhone = document.createElement("div");
  const popupDescription = document.createElement("p");
  const popupNote = document.createElement("small");

  popupName.textContent = apartment.name;
  popupAddress.textContent = apartment.address;
  popupOwner.textContent = `Owner: ${apartment.ownerName || "Not provided"}`;
  popupPhone.textContent = `Phone: ${apartment.ownerPhone || "Not provided"}`;
  popupDescription.textContent = apartment.description || "";
  popupDescription.hidden = !apartment.description;
  popupNote.textContent = "Approximate neighborhood location";
  popup.append(popupName, popupAddress, popupOwner, popupPhone, popupDescription, popupNote);
  apartmentMarker.bindPopup(popup);

  if (flyTo) {
    map.flyTo(location, 14, { duration: 0.8 });
    apartmentMarker.openPopup();
  }
}

async function selectApartment(apartment, { flyTo = true } = {}) {
  selectedApartmentId = apartment.id;
  defaultStateElement.hidden = true;
  selectedDetailsElement.hidden = false;
  detailNameElement.textContent = apartment.name;
  detailAddressElement.textContent = apartment.address;
  detailOwnerElement.textContent = apartment.ownerName || "Not provided";
  detailPhoneElement.textContent = apartment.ownerPhone || "Not provided";
  callButton.hidden = !apartment.ownerPhone;
  if (apartment.ownerPhone) {
    callButton.href = `tel:${apartment.ownerPhone}`;
  } else {
    callButton.removeAttribute("href");
  }
  directionsLink.href = apartment.latitude !== null && apartment.latitude !== undefined
    ? `https://www.google.com/maps/dir/?api=1&destination=${apartment.latitude},${apartment.longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(apartment.address)}`;

  if (!map) {
    renderApartments(searchInput.value);
    return;
  }

  if (apartment.latitude === null || apartment.latitude === undefined) {
    setCollectionStatus("Looking up this address on the map...");
    try {
      await findCoordinates(apartment);
    } catch (error) {
      console.error("Could not find map coordinates for this collection.", error);
      if (selectedApartmentId === apartment.id) {
        setCollectionStatus(error.message, true);
      }
      return;
    }
    if (selectedApartmentId !== apartment.id) {
      return;
    }
    setCollectionStatus("");
    directionsLink.href = `https://www.google.com/maps/dir/?api=1&destination=${apartment.latitude},${apartment.longitude}`;
  }

  updateApartmentMarker(apartment, flyTo);
  renderApartments(searchInput.value);
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  if (!authForm.reportValidity() || !supabaseClient) {
    return;
  }

  submitAuthButton.disabled = true;
  submitAuthButton.textContent = "Signing in...";
  setAuthStatus("");
  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: authForm.elements.email.value.trim(),
      password: authForm.elements.password.value,
    });
    if (error) {
      throw error;
    }

    authDialog.close();
    authForm.reset();
    setCollectionStatus("Signed in. Checking editor permissions...");
    await updateAuthState(data.session);
    if (editorAccessCheckFailed) {
      setCollectionStatus("Could not verify editor permissions. Try again later.", true);
    } else if (!canManageCollections) {
      setCollectionStatus("This account is not approved to manage collections. Ask a project administrator for access.", true);
    } else {
      setCollectionStatus("Signed in with editor access.");
    }
  } catch (error) {
    console.error("Could not sign in to Supabase.", error);
    setAuthStatus(`Sign-in failed: ${error.message || "Check your email and password."}`, true);
  } finally {
    submitAuthButton.disabled = false;
    submitAuthButton.textContent = "Sign in";
  }
}

async function signOut() {
  if (!supabaseClient) {
    return;
  }
  signOutButton.disabled = true;
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
      throw error;
    }
    await updateAuthState(null);
    setCollectionStatus("Signed out.");
  } catch (error) {
    console.error("Could not sign out.", error);
    setCollectionStatus(`Could not sign out: ${error.message || "Try again."}`, true);
  } finally {
    signOutButton.disabled = false;
  }
}

function subscribeToCollectionChanges() {
  supabaseClient
    .channel("apartment-collections-live")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "apartment_collections" },
      () => {
        void loadCollections({ silent: true });
      },
    )
    .subscribe((status, error) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.error("Supabase Realtime subscription failed.", error);
        setCollectionStatus("Live updates are unavailable. Reload the page to see the latest collections.", true);
      }
    });
}

async function initialize() {
  renderApartments();
  searchInput.addEventListener("input", () => {
    listElement.scrollTop = 0;
    renderApartments(searchInput.value);
  });
  listElement.addEventListener("scroll", updateCollectionScrollControls, { passive: true });
  scrollListUpButton.addEventListener("click", () => scrollCollectionList(-1));
  scrollListDownButton.addEventListener("click", () => scrollCollectionList(1));
  window.addEventListener("resize", updateCollectionScrollControls);
  addCollectionButton.addEventListener("click", () => openCollectionForm());
  extractButton.addEventListener("click", () => {
    void extractCollection();
  });
  extractUrlInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void extractCollection();
    }
  });
  document.querySelector("#close-collection-dialog").addEventListener("click", () => collectionDialog.close());
  document.querySelector("#cancel-collection-button").addEventListener("click", () => collectionDialog.close());
  collectionDialog.addEventListener("close", () => {
    collectionExtractionSequence += 1;
  });
  collectionForm.addEventListener("submit", (event) => {
    void submitCollection(event);
  });
  signInButton.addEventListener("click", openAuthDialog);
  signOutButton.addEventListener("click", () => {
    void signOut();
  });
  document.querySelector("#close-auth-dialog").addEventListener("click", () => authDialog.close());
  document.querySelector("#cancel-auth-button").addEventListener("click", () => authDialog.close());
  authForm.addEventListener("submit", (event) => {
    void handleAuthSubmit(event);
  });

  if (!window.L) {
    document.querySelector("#map").textContent =
      "The map could not be loaded. Check your internet connection and reload the page.";
    document.querySelector("#map").classList.add("map-error");
  } else {
    initializeMap();
  }

  const configurationError = getSupabaseConfigurationError();
  if (configurationError) {
    updateAuthControls();
    setCollectionStatus(`${configurationError} Showing the original collections in read-only mode.`, true);
    renderApartments();
    return;
  }

  try {
    const config = window.APARTMENT_FINDER_SUPABASE;
    supabaseClient = window.supabase.createClient(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    renderApartments();
    updateAuthControls();

    supabaseClient.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => {
        void updateAuthState(session);
      }, 0);
    });

    const { data, error } = await supabaseClient.auth.getSession();
    if (error) {
      throw error;
    }
    await updateAuthState(data.session);
    await loadCollections();
    subscribeToCollectionChanges();
  } catch (error) {
    console.error("Could not initialize Supabase.", error);
    setCollectionStatus(`Could not connect to Supabase: ${error.message || "Check your project URL and publishable key."}`, true);
  }
}

void initialize();
