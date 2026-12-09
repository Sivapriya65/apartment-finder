"use strict";

const apartments = [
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

const listElement = document.querySelector("#apartment-list");
const searchInput = document.querySelector("#apartment-search");
const countElement = document.querySelector("#listing-count");
const emptySearchElement = document.querySelector("#empty-search");
const defaultStateElement = document.querySelector("#default-state");
const selectedDetailsElement = document.querySelector("#selected-details");
const detailNameElement = document.querySelector("#detail-name");
const detailAddressElement = document.querySelector("#detail-address");
const detailOwnerElement = document.querySelector("#detail-owner");
const detailPhoneElement = document.querySelector("#detail-phone");
const callButton = document.querySelector("#call-button");
const directionsLink = document.querySelector("#directions-link");

let selectedApartmentId = null;
let map;
let apartmentMarker;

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
    const searchableText = `${apartment.name} ${apartment.address} ${apartment.ownerName}`.toLocaleLowerCase();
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
    name.textContent = apartment.name;
    address.className = "option-address";
    address.textContent = apartment.address;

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
    item.append(titleRow, address, actions);
    listElement.append(item);
  });
}

function selectApartment(apartment) {
  selectedApartmentId = apartment.id;
  defaultStateElement.hidden = true;
  selectedDetailsElement.hidden = false;
  detailNameElement.textContent = apartment.name;
  detailAddressElement.textContent = apartment.address;
  detailOwnerElement.textContent = apartment.ownerName || "Not available from listing";
  detailPhoneElement.textContent = apartment.ownerPhone || "Not provided by listing";
  callButton.hidden = !apartment.ownerPhone;
  if (apartment.ownerPhone) {
    callButton.href = `tel:${apartment.ownerPhone}`;
  } else {
    callButton.removeAttribute("href");
  }
  directionsLink.href = `https://www.google.com/maps/dir/?api=1&destination=${apartment.latitude},${apartment.longitude}`;

  if (!map) {
    renderApartments(searchInput.value);
    return;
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
  renderApartments();
  searchInput.addEventListener("input", () => renderApartments(searchInput.value));

  if (!window.L) {
    document.querySelector("#map").textContent =
      "The map could not be loaded. Check your internet connection and reload the page.";
    document.querySelector("#map").classList.add("map-error");
    return;
  }

  initializeMap();
}

initialize();
