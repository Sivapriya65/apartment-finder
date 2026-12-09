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
  },
];

const STORAGE_KEY = "staylocal-user-collections";
let userApartments = [];
let apartments = predefinedApartments;

const listElement = document.querySelector("#apartment-list");
const searchInput = document.querySelector("#apartment-search");
const countElement = document.querySelector("#listing-count");
const emptySearchElement = document.querySelector("#empty-search");
const collectionStatus = document.querySelector("#collection-status");
const collectionDialog = document.querySelector("#collection-dialog");
const collectionForm = document.querySelector("#collection-form");
const collectionDialogTitle = document.querySelector("#collection-dialog-title");
const saveCollectionButton = document.querySelector("#save-collection-button");
const defaultStateElement = document.querySelector("#default-state");
const selectedDetailsElement = document.querySelector("#selected-details");
const detailNameElement = document.querySelector("#detail-name");
const detailAddressElement = document.querySelector("#detail-address");
const detailOwnerElement = document.querySelector("#detail-owner");
const detailPhoneElement = document.querySelector("#detail-phone");
const callButton = document.querySelector("#call-button");
const directionsLink = document.querySelector("#directions-link");

let selectedApartmentId = null;
let editingApartmentId = null;
let map;
let apartmentMarker;
let lastGeocodeRequestAt = 0;

function setCollectionStatus(message, isError = false) {
  collectionStatus.textContent = message;
  collectionStatus.classList.toggle("is-error", isError);
  collectionStatus.classList.toggle("is-visible", Boolean(message));
  collectionStatus.setAttribute("role", isError ? "alert" : "status");
}

function isValidCollectionUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function loadUserApartments() {
  try {
    const savedCollections = localStorage.getItem(STORAGE_KEY);
    if (!savedCollections) {
      return [];
    }

    const parsedCollections = JSON.parse(savedCollections);
    if (!Array.isArray(parsedCollections)) {
      throw new Error("Saved collections must be a list.");
    }

    return parsedCollections.filter((apartment) => {
      if (
        !apartment ||
        typeof apartment.id !== "string" ||
        typeof apartment.collectionName !== "string" ||
        typeof apartment.name !== "string" ||
        typeof apartment.address !== "string" ||
        typeof apartment.collectionUrl !== "string" ||
        !isValidCollectionUrl(apartment.collectionUrl)
      ) {
        return false;
      }

      const hasLatitude = apartment.latitude !== null && apartment.latitude !== undefined;
      const hasLongitude = apartment.longitude !== null && apartment.longitude !== undefined;
      if (hasLatitude !== hasLongitude) {
        return false;
      }
      if (!hasLatitude) {
        apartment.latitude = null;
        apartment.longitude = null;
        return true;
      }

      apartment.latitude = Number(apartment.latitude);
      apartment.longitude = Number(apartment.longitude);
      return Number.isFinite(apartment.latitude) &&
        apartment.latitude >= -90 &&
        apartment.latitude <= 90 &&
        Number.isFinite(apartment.longitude) &&
        apartment.longitude >= -180 &&
        apartment.longitude <= 180;
    });
  } catch (error) {
    console.error("Could not load saved collections.", error);
    setCollectionStatus("Saved collections could not be loaded. Check this browser's local storage.", true);
    return [];
  }
}

function saveUserApartments(collections) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(collections));
    return true;
  } catch (error) {
    console.error("Could not save collections to local storage.", error);
    setCollectionStatus("Collection changes could not be saved in this browser. Check local storage settings.", true);
    return false;
  }
}

function refreshApartments() {
  apartments = [...predefinedApartments, ...userApartments];
  renderApartments(searchInput.value);
}

function getOptionalCoordinate(value) {
  return value === "" ? null : Number(value);
}

function openCollectionForm(apartment = null) {
  collectionForm.reset();
  editingApartmentId = apartment ? apartment.id : null;
  collectionDialogTitle.textContent = apartment ? "Edit Collection" : "Add Collection";
  saveCollectionButton.textContent = apartment ? "Save Changes" : "Save Collection";

  if (apartment) {
    collectionForm.elements.collectionName.value = apartment.collectionName;
    collectionForm.elements.collectionUrl.value = apartment.collectionUrl;
    collectionForm.elements.name.value = apartment.name;
    collectionForm.elements.address.value = apartment.address;
    collectionForm.elements.ownerName.value = apartment.ownerName || "";
    collectionForm.elements.ownerPhone.value = apartment.ownerPhone || "";
    collectionForm.elements.latitude.value = apartment.latitude ?? "";
    collectionForm.elements.longitude.value = apartment.longitude ?? "";
  }

  setCollectionStatus("");
  collectionDialog.showModal();
  collectionForm.elements.collectionName.focus();
}

function createCollectionFromForm() {
  const formData = new FormData(collectionForm);
  const latitudeValue = formData.get("latitude").trim();
  const longitudeValue = formData.get("longitude").trim();
  const latitude = getOptionalCoordinate(latitudeValue);
  const longitude = getOptionalCoordinate(longitudeValue);

  if (!isValidCollectionUrl(formData.get("collectionUrl").trim())) {
    setCollectionStatus("Enter a valid collection link that starts with http:// or https://.", true);
    collectionForm.elements.collectionUrl.focus();
    return null;
  }

  if ((latitudeValue && !longitudeValue) || (!latitudeValue && longitudeValue)) {
    setCollectionStatus("Enter both latitude and longitude, or leave both blank.", true);
    return null;
  }

  if (
    (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
    (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
  ) {
    setCollectionStatus("Enter valid coordinates within the allowed latitude and longitude ranges.", true);
    return null;
  }

  const collectionName = formData.get("collectionName").trim();
  const name = formData.get("name").trim();
  const address = formData.get("address").trim();
  if (!collectionName || !name || !address) {
    setCollectionStatus("Complete all required fields before saving.", true);
    return null;
  }

  return {
    id: editingApartmentId || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    collectionName,
    name,
    address,
    collectionUrl: formData.get("collectionUrl").trim(),
    ownerName: formData.get("ownerName").trim(),
    ownerPhone: formData.get("ownerPhone").trim(),
    latitude,
    longitude,
  };
}

function submitCollection(event) {
  event.preventDefault();
  if (!collectionForm.reportValidity()) {
    return;
  }

  const collection = createCollectionFromForm();
  if (!collection) {
    return;
  }

  const isEditing = Boolean(editingApartmentId);
  const updatedCollections = isEditing
    ? userApartments.map((apartment) => apartment.id === editingApartmentId ? collection : apartment)
    : [...userApartments, collection];

  if (!saveUserApartments(updatedCollections)) {
    return;
  }

  userApartments = updatedCollections;
  if (!isEditing) {
    searchInput.value = "";
  }
  collectionDialog.close();
  refreshApartments();
  setCollectionStatus(isEditing ? "Collection updated successfully." : "Collection added successfully.");
  if (selectedApartmentId === collection.id) {
    selectApartment(collection);
  }
}

function deleteCollection(apartment) {
  if (!window.confirm(`Delete "${apartment.collectionName}"?`)) {
    return;
  }

  const updatedCollections = userApartments.filter((item) => item.id !== apartment.id);
  if (!saveUserApartments(updatedCollections)) {
    return;
  }

  userApartments = updatedCollections;
  if (selectedApartmentId === apartment.id) {
    selectedApartmentId = null;
    defaultStateElement.hidden = false;
    selectedDetailsElement.hidden = true;
    if (apartmentMarker) {
      apartmentMarker.remove();
      apartmentMarker = null;
    }
  }

  refreshApartments();
  setCollectionStatus("Collection deleted.");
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

function renderApartments(query = "") {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredApartments = apartments.filter((apartment) => {
    const searchableText = `${apartment.collectionName || ""} ${apartment.name} ${apartment.address} ${apartment.ownerName}`.toLocaleLowerCase();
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
    const isCustom = userApartments.some((item) => item.id === apartment.id);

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
    mapButton.addEventListener("click", () => selectApartment(apartment));

    titleRow.append(number, name);
    actions.append(collectionLink, mapButton);
    if (isCustom) {
      const editButton = document.createElement("button");
      const deleteButton = document.createElement("button");
      editButton.className = "button button-secondary";
      editButton.type = "button";
      editButton.textContent = "Edit";
      editButton.setAttribute("aria-label", `Edit ${apartment.collectionName}`);
      editButton.addEventListener("click", () => openCollectionForm(apartment));
      deleteButton.className = "button button-secondary button-danger";
      deleteButton.type = "button";
      deleteButton.textContent = "Delete";
      deleteButton.setAttribute("aria-label", `Delete ${apartment.collectionName}`);
      deleteButton.addEventListener("click", () => deleteCollection(apartment));
      actions.append(editButton, deleteButton);
    }
    item.append(titleRow);
    if (isCustom) {
      item.append(apartmentName);
    }
    item.append(address, actions);
    listElement.append(item);
  });
}

async function findCoordinates(apartment) {
  const waitTime = Math.max(0, 1100 - (Date.now() - lastGeocodeRequestAt));
  if (waitTime) {
    await new Promise((resolve) => window.setTimeout(resolve, waitTime));
  }

  const query = `${apartment.address}, Bangalore, India`;
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({ q: query, format: "jsonv2", limit: "1" });
  lastGeocodeRequestAt = Date.now();

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Address lookup failed with status ${response.status}.`);
  }
  const results = await response.json();
  if (!results.length) {
    throw new Error("No map location was found for this address. Add latitude and longitude in Edit Collection.");
  }

  const latitude = Number(results[0].lat);
  const longitude = Number(results[0].lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error("The address lookup returned invalid coordinates.");
  }

  apartment.latitude = latitude;
  apartment.longitude = longitude;
}

async function selectApartment(apartment) {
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

  const location = [apartment.latitude, apartment.longitude];
  if (apartmentMarker) {
    apartmentMarker.setLatLng(location);
  } else {
    apartmentMarker = L.marker(location).addTo(map);
  }

  const popup = document.createElement("div");
  const popupName = document.createElement("strong");
  const popupAddress = document.createElement("div");
  const popupNote = document.createElement("small");
  popupName.textContent = apartment.name;
  popupAddress.textContent = apartment.address;
  popupNote.textContent = "Approximate neighborhood location";
  popup.append(popupName, popupAddress, popupNote);
  apartmentMarker.bindPopup(popup);
  map.flyTo(location, 14, { duration: 0.8 });
  apartmentMarker.openPopup();
  renderApartments(searchInput.value);
}

function initialize() {
  userApartments = loadUserApartments();
  apartments = [...predefinedApartments, ...userApartments];
  renderApartments();
  searchInput.addEventListener("input", () => renderApartments(searchInput.value));
  document.querySelector("#add-collection-button").addEventListener("click", () => openCollectionForm());
  document.querySelector("#close-collection-dialog").addEventListener("click", () => collectionDialog.close());
  document.querySelector("#cancel-collection-button").addEventListener("click", () => collectionDialog.close());
  collectionForm.addEventListener("submit", submitCollection);
  collectionForm.elements.collectionUrl.addEventListener("input", (event) => {
    event.currentTarget.setCustomValidity("");
  });

  if (!window.L) {
    document.querySelector("#map").textContent =
      "The map could not be loaded. Check your internet connection and reload the page.";
    document.querySelector("#map").classList.add("map-error");
    return;
  }

  initializeMap();
}

initialize();
