"use strict";

// All listings and contact details below are demonstration data, not verified information.
const apartments = [
  {
    id: "green-valley",
    name: "Green Valley Apartments",
    address: "Whitefield, Bangalore",
    owner: "Kumar",
    phone: "9876543210",
    latitude: 12.9698,
    longitude: 77.7499,
  },
  {
    id: "sunshine-residency",
    name: "Sunshine Residency",
    address: "KR Puram, Bangalore",
    owner: "Ravi",
    phone: "9876543211",
    latitude: 13.0078,
    longitude: 77.6952,
  },
  {
    id: "royal-nest",
    name: "Royal Nest Apartments",
    address: "Seegehalli, Bangalore",
    owner: "Suresh",
    phone: "9876543212",
    latitude: 13.0045,
    longitude: 77.7664,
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
    const searchableText = `${apartment.name} ${apartment.address}`.toLocaleLowerCase();
    return searchableText.includes(normalizedQuery);
  });

  listElement.replaceChildren();
  countElement.textContent = `${filteredApartments.length} ${filteredApartments.length === 1 ? "place" : "places"}`;
  emptySearchElement.hidden = filteredApartments.length !== 0;

  filteredApartments.forEach((apartment) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    const topLine = document.createElement("span");
    const marker = document.createElement("span");
    const name = document.createElement("span");
    const address = document.createElement("span");

    button.className = "apartment-option";
    button.type = "button";
    button.setAttribute("aria-pressed", String(apartment.id === selectedApartmentId));
    button.setAttribute("aria-label", `${apartment.name}, ${apartment.address}`);
    topLine.className = "option-topline";
    marker.className = "option-marker";
    marker.setAttribute("aria-hidden", "true");
    marker.textContent = String(apartments.indexOf(apartment) + 1).padStart(2, "0");
    name.className = "option-name";
    name.textContent = apartment.name;
    address.className = "option-address";
    address.textContent = apartment.address;

    topLine.append(marker, name);
    button.append(topLine, address);
    button.addEventListener("click", () => selectApartment(apartment));
    item.append(button);
    listElement.append(item);
  });
}

function selectApartment(apartment) {
  selectedApartmentId = apartment.id;
  defaultStateElement.hidden = true;
  selectedDetailsElement.hidden = false;
  detailNameElement.textContent = apartment.name;
  detailAddressElement.textContent = apartment.address;
  detailOwnerElement.textContent = apartment.owner;
  detailPhoneElement.textContent = apartment.phone;
  callButton.href = `tel:${apartment.phone}`;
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

  apartmentMarker.bindPopup(
    `<strong>${apartment.name}</strong><br>${apartment.address}<br><small>Demonstration location</small>`,
  );
  map.flyTo(location, 15, { duration: 0.8 });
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
