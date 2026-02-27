let map;
let currentMarker = null;   // marker posizione GPS
let customMarker  = null;   // marker destinazione manuale
const history     = [];     // cronologia destinazioni

/* ── Inizializza la mappa ── */
async function initMap() {
  const { Map } = await google.maps.importLibrary("maps");

  map = new Map(document.getElementById("map"), {
    center: { lat: 41.9, lng: 12.5 },   // Italia come default
    zoom: 6,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControlOptions: {
      position: google.maps.ControlPosition.TOP_LEFT,
    },
  });

  // Ottieni subito la posizione
  getMyLocation();
}

/* ── Geolocalizzazione ── */
function getMyLocation() {
  if (!navigator.geolocation) {
    showStatus("Geolocalizzazione non supportata", "error");
    return;
  }

  showStatus("Rilevamento posizione in corso...", "loading");

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const pos = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };

      map.setCenter(pos);
      map.setZoom(15);

      // Rimuovi marker precedente e aggiungine uno nuovo
      if (currentMarker) currentMarker.setMap(null);
      currentMarker = new google.maps.Marker({
        position: pos,
        map: map,
        title: "La tua posizione",
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 9,
          fillColor: "#4f8ef7",
          fillOpacity: 1,
          strokeColor: "white",
          strokeWeight: 3,
        },
        zIndex: 10,
      });

      updateCoordsDisplay(pos.lat, pos.lng);
      showStatus("Posizione rilevata con successo", "success");
    },
    (err) => {
      const msgs = {
        1: "Permesso negato dal browser",
        2: "Posizione non disponibile",
        3: "Timeout nella richiesta",
      };
      showStatus(msgs[err.code] || "Errore sconosciuto", "error");
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

/* ── Naviga a coordinate manuali ── */
function goToCoords() {
  const lat = parseFloat(document.getElementById("input-lat").value);
  const lng = parseFloat(document.getElementById("input-lng").value);

  if (isNaN(lat) || isNaN(lng)) {
    showStatus("Inserisci latitudine e longitudine", "error");
    return;
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    showStatus("Coordinate fuori range", "error");
    return;
  }

  const pos = { lat, lng };
  map.panTo(pos);
  map.setZoom(13);

  if (customMarker) customMarker.setMap(null);
  customMarker = new google.maps.Marker({
    position: pos,
    map: map,
    title: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    animation: google.maps.Animation.DROP,
  });

  updateCoordsDisplay(lat, lng);
  addToHistory(lat, lng);

  // Svuota i campi
  document.getElementById("input-lat").value = "";
  document.getElementById("input-lng").value = "";

  showStatus("Navigazione completata", "success");
}

/* ── Aggiorna display coordinate ── */
function updateCoordsDisplay(lat, lng) {
  document.getElementById("cur-lat").textContent = lat.toFixed(6);
  document.getElementById("cur-lng").textContent = lng.toFixed(6);
  document.getElementById("header-coords").textContent =
    `${lat.toFixed(4)}°  ${lng.toFixed(4)}°`;
}

/* ── Cronologia ── */
function addToHistory(lat, lng) {
  // Evita duplicati consecutivi
  if (history.length > 0) {
    const last = history[history.length - 1];
    if (Math.abs(last.lat - lat) < 0.0001 && Math.abs(last.lng - lng) < 0.0001) return;
  }

  history.push({ lat, lng });
  renderHistory();
}

function renderHistory() {
  const list = document.getElementById("history-list");
  list.innerHTML = "";

  if (history.length === 0) {
    list.innerHTML = '<p class="history-empty">Nessuna destinazione salvata</p>';
    return;
  }

  // Mostra le ultime 6 in ordine inverso
  [...history].reverse().slice(0, 6).forEach(({ lat, lng }) => {
    const item = document.createElement("div");
    item.className = "history-item";
    item.innerHTML = `
      <div class="history-item-icon">
        <svg viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
      </div>
      <span class="history-item-coords">${lat.toFixed(5)}, ${lng.toFixed(5)}</span>
    `;
    item.addEventListener("click", () => {
      map.panTo({ lat, lng });
      map.setZoom(13);
      updateCoordsDisplay(lat, lng);
    });
    list.appendChild(item);
  });
}

/* ── Status badge ── */
function showStatus(text, type) {
  const el = document.getElementById("status");
  el.className = `status ${type}`;
  document.getElementById("status-text").textContent = text;

  if (type === "success") {
    setTimeout(() => { el.className = "status hidden"; }, 3000);
  }
}

/* ── Supporto tasto Invio nei campi coordinate ── */
document.addEventListener("DOMContentLoaded", () => {
  ["input-lat", "input-lng"].forEach(id => {
    document.getElementById(id).addEventListener("keydown", (e) => {
      if (e.key === "Enter") goToCoords();
    });
  });
});

initMap();
