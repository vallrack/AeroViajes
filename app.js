/**
 * Lógica principal: búsqueda de vuelos, ofertas, carrito de compras y envío a WhatsApp.
 */
(function () {
  const CART_STORAGE_KEY = "aeroviajes_cart_v1";

  const state = {
    tripType: "roundtrip",
    activeCategory: "en-oferta",
    dealsOrigin: "BOG",
    showMiles: false,
    stopFilter: "all",
    sortBy: "price-asc",
    lastSearchFlights: [],
    lastPassengerInfo: { total: 1, label: "1 Adulto" },
    pendingFlightSelection: null,
    selectedSeats: [],
    cart: loadCart(),
  };

  // Referencias DOM
  const originSelect = document.getElementById("originSelect");
  const destinationSelect = document.getElementById("destinationSelect");
  const departDateInput = document.getElementById("departDate");
  const returnDateInput = document.getElementById("returnDate");
  const returnDateGroup = document.getElementById("returnDateGroup");
  const passengersSelect = document.getElementById("passengersSelect");
  const cabinSelect = document.getElementById("cabinSelect");
  const flightSearchForm = document.getElementById("flightSearchForm");
  const searchDetailsRow = document.getElementById("searchDetailsRow");
  const toggleAdvancedBtn = document.getElementById("toggleAdvancedBtn");
  const swapRoutesBtn = document.getElementById("swapRoutesBtn");

  const resultsSection = document.getElementById("resultados");
  const resultsHeading = document.getElementById("resultsHeading");
  const resultsSubheading = document.getElementById("resultsSubheading");
  const resultsFilters = document.getElementById("resultsFilters");
  const sortFlightsSelect = document.getElementById("sortFlightsSelect");
  const flightResultsList = document.getElementById("flightResultsList");
  const closeResultsBtn = document.getElementById("closeResultsBtn");

  const seatModal = document.getElementById("seatModal");
  const closeSeatModal = document.getElementById("closeSeatModal");
  const seatModalSubtitle = document.getElementById("seatModalSubtitle");
  const seatMap = document.getElementById("seatMap");
  const selectedSeatsLabel = document.getElementById("selectedSeatsLabel");
  const confirmSeatsBtn = document.getElementById("confirmSeatsBtn");

  const dealsOriginSelect = document.getElementById("dealsOriginSelect");
  const milesToggle = document.getElementById("milesToggle");
  const categoryPills = document.getElementById("categoryPills");
  const destinationsGrid = document.getElementById("destinationsGrid");
  const lodgingGrid = document.getElementById("lodgingGrid");

  const cartDrawer = document.getElementById("cartDrawer");
  const cartBackdrop = document.getElementById("cartBackdrop");
  const openCartBtn = document.getElementById("openCartBtn");
  const floatingCartBtn = document.getElementById("floatingCartBtn");
  const footerOpenCartBtn = document.getElementById("footerOpenCartBtn");
  const supportOpenCartBtn = document.getElementById("supportOpenCartBtn");
  const btnQuickWhatsapp = document.getElementById("btnQuickWhatsapp");
  const closeCartBtn = document.getElementById("closeCartBtn");
  const cartItemsContainer = document.getElementById("cartItemsContainer");
  const cartBadge = document.getElementById("cartBadge");
  const floatingCartCount = document.getElementById("floatingCartCount");
  const cartItemCountLabel = document.getElementById("cartItemCountLabel");
  const cartTotalAmount = document.getElementById("cartTotalAmount");
  const clearCartBtn = document.getElementById("clearCartBtn");
  const payOnlineBtn = document.getElementById("payOnlineBtn");
  const checkoutWhatsappBtn = document.getElementById("checkoutWhatsappBtn");

  const clientNameInput = document.getElementById("clientName");
  const clientPhoneInput = document.getElementById("clientPhone");
  const clientEmailInput = document.getElementById("clientEmail");
  const clientNotesInput = document.getElementById("clientNotes");

  const toastEl = document.getElementById("toast");
  const paymentModal = document.getElementById("paymentModal");
  const closePaymentModal = document.getElementById("closePaymentModal");
  const paymentModalDesc = document.getElementById("paymentModalDesc");
  const paymentRefBox = document.getElementById("paymentRefBox");
  const paymentDirectLink = document.getElementById("paymentDirectLink");
  const notifyPaymentWaBtn = document.getElementById("notifyPaymentWaBtn");
  const waModal = document.getElementById("waModal");
  const closeWaModal = document.getElementById("closeWaModal");
  const waMessagePreview = document.getElementById("waMessagePreview");
  const waDirectLink = document.getElementById("waDirectLink");
  const copyWaMsgBtn = document.getElementById("copyWaMsgBtn");

  function initBrand() {
    document.getElementById("brandNameNav").textContent = APP_CONFIG.brandName;
    document.getElementById("brandSubNav").textContent = APP_CONFIG.brandSubtitle;
    document.getElementById("brandNameFooter").textContent = APP_CONFIG.brandName;
    document.getElementById("brandSubFooter").textContent = APP_CONFIG.brandSubtitle;
    document.getElementById("footerBrandHeading").textContent = APP_CONFIG.brandName;
    document.getElementById("currencyCode").textContent = APP_CONFIG.currency;
    document.getElementById("promoBrandMini").textContent = `CYBER ${APP_CONFIG.brandName.toUpperCase()}`;
    document.getElementById("merchantNameLabel").textContent =
      APP_CONFIG.merchantName || `${APP_CONFIG.brandName} ${APP_CONFIG.brandSubtitle}`;
    document.getElementById("footerCopyright").textContent =
      `© ${new Date().getFullYear()} ${APP_CONFIG.brandName} ${APP_CONFIG.brandSubtitle} · Todos los derechos reservados.`;
    document.title = `${APP_CONFIG.brandName} ${APP_CONFIG.brandSubtitle} | Vuelos, Paquetes y Reservas`;
  }

  function populateAirports() {
    const optionsHtml = AIRPORTS.map(
      (a) => `<option value="${a.code}">${a.city} (${a.code}) - ${a.name}</option>`
    ).join("");
    originSelect.innerHTML = optionsHtml;
    destinationSelect.innerHTML = optionsHtml;

    originSelect.value = "BOG";
    destinationSelect.value = "CTG";
  }

  function initDates() {
    const today = new Date();
    const depart = new Date(today);
    depart.setDate(today.getDate() + 14);
    const ret = new Date(depart);
    ret.setDate(depart.getDate() + 5);

    const toISO = (d) => d.toISOString().split("T")[0];
    departDateInput.min = toISO(today);
    departDateInput.value = toISO(depart);
    returnDateInput.min = toISO(depart);
    returnDateInput.value = toISO(ret);
  }

  function formatCOP(amount) {
    return `${APP_CONFIG.currency} $${Number(amount).toLocaleString("es-CO")}`;
  }

  function getAirportByCode(code) {
    return AIRPORTS.find((a) => a.code === code) || { code, city: code };
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignorar errores de almacenamiento privado
    }
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 2800);
  }

  function renderDestinations() {
    const filtered = DESTINATIONS.filter((d) =>
      d.categories.includes(state.activeCategory)
    );

    const originAirport = getAirportByCode(state.dealsOrigin);

    destinationsGrid.innerHTML = filtered
      .map((dest) => {
        const priceDisplay = state.showMiles
          ? `${dest.miles.toLocaleString("es-CO")} millas`
          : formatCOP(dest.price);

        return `
          <article class="dest-card">
            <div class="dest-img" style="background-image: url('${dest.image}'), ${dest.gradientFallback};"></div>
            <div class="dest-body">
              <span class="dest-direct">Vuelo directo desde ${originAirport.city}</span>
              <span class="dest-tag">${dest.tag}</span>
              <h3 class="dest-city">${dest.city}</h3>
              <p class="dest-meta">${dest.tripLabel}</p>
              <div class="dest-price-block">
                <div class="dest-price-label">Precio desde</div>
                <div class="dest-price">${priceDisplay}</div>
                <div class="dest-discount">${dest.discount} dto. · Tasas incluidas</div>
              </div>
              <button
                type="button"
                class="btn-add-cart"
                data-add-dest="${dest.id}"
              >
                + Agregar al carrito
              </button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderLodging() {
    const cards = ACCOMMODATIONS.map(
      (item) => `
        <article class="lodging-card" style="background-image: url('${item.image}');">
          <h3>${item.city}</h3>
          <p>${item.details}</p>
          <button type="button" class="lodging-add-btn" data-add-hotel="${item.id}">
            + Agregar alojamiento
          </button>
        </article>
      `
    ).join("");

    const moreCard = `
      <article class="lodging-card lodging-card-dark">
        <p style="font-size:0.9rem;opacity:0.9;">¿Más opciones?</p>
        <h3 style="margin:6px 0;">El alojamiento ideal para tu viaje espera por ti.</h3>
        <button type="button" class="lodging-add-btn" id="openCartFromLodging">
          Cotizar en carrito →
        </button>
      </article>
    `;

    lodgingGrid.innerHTML = cards + moreCard;
  }

  function parsePassengerCount(val) {
    if (val === "2-1") return { total: 3, label: "2 Adultos, 1 Niño" };
    const n = parseInt(val, 10) || 1;
    return { total: n, label: `${n} ${n === 1 ? "Adulto" : "Adultos"}` };
  }

  function generateFlightsForSearch(origin, destination, departDate, returnDate, cabin) {
    const basePrices = {
      BOG: 93500,
      MDE: 98000,
      CTG: 112000,
      CLO: 96000,
      BAQ: 105000,
      ADZ: 149000,
      SMR: 108000,
      MIA: 689000,
      MAD: 1850000,
      CUN: 790000,
    };

    const base = Math.max(basePrices[origin] || 110000, basePrices[destination] || 110000);
    const cabinMultiplier = cabin === "Business" ? 2.4 : cabin === "Premium Economy" ? 1.55 : 1;
    const roundTripMultiplier = state.tripType === "roundtrip" ? 1.85 : 1;

    const schedules = [
      { id: "AV-104", dep: "06:15", arr: "07:45", duration: "1h 30m", stops: "Directo", isDirect: true, factor: 1.0 },
      { id: "AV-218", dep: "11:20", arr: "12:55", duration: "1h 35m", stops: "Directo", isDirect: true, factor: 1.12 },
      { id: "AV-315", dep: "14:05", arr: "16:30", duration: "2h 25m", stops: "1 escala", isDirect: false, factor: 0.89 },
      { id: "AV-402", dep: "17:40", arr: "20:10", duration: "2h 30m", stops: "1 escala", isDirect: false, factor: 0.94 },
    ];

    return schedules.map((s) => ({
      code: s.id,
      origin,
      destination,
      departDate,
      returnDate: state.tripType === "roundtrip" ? returnDate : null,
      cabin,
      depTime: s.dep,
      arrTime: s.arr,
      duration: s.duration,
      stops: s.stops,
      isDirect: s.isDirect,
      basePrice: Math.round((base * cabinMultiplier * roundTripMultiplier * s.factor) / 100) * 100,
    }));
  }

  function getFilteredSortedFlights() {
    let list = [...state.lastSearchFlights];

    if (state.stopFilter === "direct") {
      list = list.filter((f) => f.isDirect);
    } else if (state.stopFilter === "stops") {
      list = list.filter((f) => !f.isDirect);
    }

    if (state.sortBy === "price-asc") {
      list.sort((a, b) => a.basePrice - b.basePrice);
    } else if (state.sortBy === "price-desc") {
      list.sort((a, b) => b.basePrice - a.basePrice);
    } else if (state.sortBy === "time-asc") {
      list.sort((a, b) => a.depTime.localeCompare(b.depTime));
    }

    return list;
  }

  function renderSearchResults(allFlights, passengerInfo) {
    state.lastSearchFlights = allFlights;
    state.lastPassengerInfo = passengerInfo;

    const flights = getFilteredSortedFlights();
    const orig = getAirportByCode(allFlights[0].origin);
    const dest = getAirportByCode(allFlights[0].destination);

    resultsHeading.textContent = `Vuelos de ${orig.city} (${orig.code}) a ${dest.city} (${dest.code})`;
    resultsSubheading.textContent = `${
      state.tripType === "roundtrip" ? "Ida y vuelta" : "Solo ida"
    } · ${allFlights[0].departDate}${allFlights[0].returnDate ? ` / ${allFlights[0].returnDate}` : ""} · ${
      passengerInfo.label
    } · ${allFlights[0].cabin}`;

    if (flights.length === 0) {
      flightResultsList.innerHTML = `
        <div class="cart-empty" style="background:#fff;border:1px solid var(--border);border-radius:14px;">
          <strong>No hay vuelos con ese filtro de escalas</strong>
          <p style="font-size:0.86rem;margin-top:6px;">Prueba seleccionando "Todos" para ver todas las opciones disponibles.</p>
        </div>
      `;
      resultsSection.classList.remove("hidden");
      return;
    }

    flightResultsList.innerHTML = flights
      .map((f, idx) => {
        const defaultTier = FARE_TIERS[0];
        const initialPrice = Math.round(f.basePrice * defaultTier.multiplier) * passengerInfo.total;

        const fareButtons = FARE_TIERS.map(
          (tier, tIdx) => `
            <button
              type="button"
              class="fare-chip ${tIdx === 0 ? "active" : ""}"
              data-flight-idx="${idx}"
              data-tier="${tier.id}"
            >
              ${tier.name}
            </button>
          `
        ).join("");

        return `
          <article class="flight-result-card" data-flight-card="${idx}">
            <div>
              <div style="font-size:0.78rem;color:#5c5f78;font-weight:700;margin-bottom:6px;">
                Vuelo ${f.code} · ${f.cabin} · ${f.stops}
              </div>
              <div class="flight-times">
                <div class="flight-time-col">
                  <strong>${f.depTime}</strong>
                  <span>${f.origin}</span>
                </div>
                <div class="flight-line">${f.duration}</div>
                <div class="flight-time-col">
                  <strong>${f.arrTime}</strong>
                  <span>${f.destination}</span>
                </div>
              </div>
            </div>

            <div>
              <div style="font-size:0.76rem;color:#5c5f78;margin-bottom:6px;font-weight:700;">Tarifa:</div>
              <div class="fare-selector">${fareButtons}</div>
              <div class="fare-perks" id="perks-${idx}" style="font-size:0.75rem;color:#5c5f78;margin-top:6px;">
                ${defaultTier.perks.join(" · ")}
              </div>
            </div>

            <div class="flight-price-action">
              <div>
                <div style="font-size:0.74rem;color:#5c5f78;">Total (${passengerInfo.label})</div>
                <div class="flight-price" id="price-${idx}">${formatCOP(initialPrice)}</div>
              </div>
              <button type="button" class="btn-add-cart" data-add-result="${idx}">
                Elegir asientos y agregar
              </button>
            </div>
          </article>
        `;
      })
      .join("");

    flightResultsList._flights = flights;
    flightResultsList._passengerInfo = passengerInfo;
    flightResultsList._selectedTiers = flights.map(() => FARE_TIERS[0].id);

    resultsSection.classList.remove("hidden");
    resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openSeatSelector(flight, tier, passengerInfo, unitPrice) {
    state.pendingFlightSelection = { flight, tier, passengerInfo, unitPrice };
    state.selectedSeats = [];

    const maxSeats = passengerInfo.total;
    seatModalSubtitle.textContent = `Vuelo ${flight.code} (${flight.origin} → ${flight.destination}) · Elige ${maxSeats} ${
      maxSeats === 1 ? "asiento" : "asientos"
    }`;

    const occupiedSeats = new Set(["1A", "2C", "3D", "4B", "5F", "6A", "7E", "8C"]);
    const colsLeft = ["A", "B", "C"];
    const colsRight = ["D", "E", "F"];
    let rowsHtml = "";

    for (let row = 1; row <= 10; row++) {
      const renderBtn = (col) => {
        const seatId = `${row}${col}`;
        const isOccupied = occupiedSeats.has(seatId);
        return `<button type="button" class="seat-btn" data-seat="${seatId}" ${
          isOccupied ? "disabled" : ""
        }>${seatId}</button>`;
      };

      rowsHtml += `
        <div class="seat-row">
          ${colsLeft.map(renderBtn).join("")}
          <span class="seat-row-num">${row}</span>
          ${colsRight.map(renderBtn).join("")}
        </div>
      `;
    }

    seatMap.innerHTML = rowsHtml;
    selectedSeatsLabel.textContent = "Ninguno";
    seatModal.classList.remove("hidden");
  }

  function addToCart(item) {
    const existing = state.cart.find((c) => c.key === item.key);
    if (existing) {
      existing.quantity += 1;
    } else {
      state.cart.push({ ...item, quantity: 1 });
    }
    saveCart();
    renderCart();
    showToast(`Agregado al carrito: ${item.title}`);
  }

  function updateCartQuantity(index, delta) {
    if (!state.cart[index]) return;
    state.cart[index].quantity += delta;
    if (state.cart[index].quantity <= 0) {
      state.cart.splice(index, 1);
    }
    saveCart();
    renderCart();
  }

  function removeCartItem(index) {
    state.cart.splice(index, 1);
    saveCart();
    renderCart();
  }

  function renderCart() {
    const totalCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = state.cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

    cartBadge.textContent = totalCount;
    floatingCartCount.textContent = totalCount;
    cartItemCountLabel.textContent = `${totalCount} ${totalCount === 1 ? "artículo" : "artículos"} seleccionados`;
    cartTotalAmount.textContent = formatCOP(totalAmount);

    if (state.cart.length === 0) {
      cartItemsContainer.innerHTML = `
        <div class="cart-empty">
          <p style="font-size:2rem;margin-bottom:8px;">✈️</p>
          <strong>Tu carrito está vacío</strong>
          <p style="font-size:0.85rem;margin-top:6px;">
            Busca un vuelo o elige una oferta para agregarla aquí y enviarla por WhatsApp.
          </p>
        </div>
      `;
      return;
    }

    cartItemsContainer.innerHTML = state.cart
      .map(
        (item, idx) => `
          <div class="cart-item">
            <div class="cart-item-top">
              <div>
                <div class="cart-item-title">${item.title}</div>
                <div class="cart-item-meta">${item.meta}</div>
              </div>
              <button type="button" class="remove-item-btn" data-remove-idx="${idx}">Quitar</button>
            </div>
            <div class="cart-item-bottom">
              <div class="qty-controls">
                <button type="button" data-qty-idx="${idx}" data-delta="-1">−</button>
                <span>${item.quantity}</span>
                <button type="button" data-qty-idx="${idx}" data-delta="1">+</button>
              </div>
              <strong>${formatCOP(item.unitPrice * item.quantity)}</strong>
            </div>
          </div>
        `
      )
      .join("");
  }

  function openCart() {
    cartDrawer.classList.add("open");
    cartBackdrop.classList.remove("hidden");
  }

  function closeCart() {
    cartDrawer.classList.remove("open");
    cartBackdrop.classList.add("hidden");
  }

  function buildWhatsAppMessage() {
    const name = clientNameInput.value.trim();
    const phone = clientPhoneInput.value.trim();
    const email = clientEmailInput.value.trim();
    const notes = clientNotesInput.value.trim();

    const reservationCode = `${APP_CONFIG.reservationPrefix}-${Math.floor(100000 + Math.random() * 900000)}`;
    const total = state.cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

    const lines = [
      `Hola *${APP_CONFIG.brandName}*, quiero solicitar la siguiente reserva:`,
      ``,
      `*Referencia:* ${reservationCode}`,
      `*Cliente:* ${name}`,
    ];

    if (phone) lines.push(`*Teléfono:* ${phone}`);
    if (email) lines.push(`*Correo:* ${email}`);

    lines.push(``, `*Detalle del carrito:*`);
    state.cart.forEach((item, i) => {
      lines.push(
        `${i + 1}. *${item.title}* (x${item.quantity})`,
        `   ${item.meta}`,
        `   Subtotal: ${formatCOP(item.unitPrice * item.quantity)}`
      );
    });

    lines.push(``, `*Total estimado:* ${formatCOP(total)}`);
    if (notes) {
      lines.push(`*Notas:* ${notes}`);
    }
    lines.push(``, `Quedo atento(a) para confirmar disponibilidad y continuar con la reserva.`);

    return lines.join("\n");
  }

  function handleWhatsappCheckout() {
    if (state.cart.length === 0) {
      showToast("Agrega al menos un vuelo o servicio al carrito.");
      return;
    }

    if (!clientNameInput.value.trim()) {
      clientNameInput.focus();
      showToast("Por favor ingresa tu nombre completo para la reserva.");
      return;
    }

    const cleanNumber = String(APP_CONFIG.whatsappNumber || "").replace(/\D/g, "");
    const message = buildWhatsAppMessage();
    const waUrl = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;

    waMessagePreview.textContent = message;
    waDirectLink.href = waUrl;

    if (APP_CONFIG.warnIfDefaultWhatsapp && cleanNumber === "573000000000") {
      document.getElementById("waModalDesc").textContent =
        "Aviso: Estás usando el número de ejemplo (573000000000) en config.js. Cámbialo por tu WhatsApp real cuando estés listo.";
    } else {
      document.getElementById("waModalDesc").textContent =
        "Se ha generado tu solicitud para WhatsApp. Si no se abrió automáticamente, usa el botón o copia el mensaje:";
    }

    waModal.classList.remove("hidden");
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }

  // EVENT LISTENERS
  document.querySelectorAll(".service-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".service-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
    });
  });

  document.querySelectorAll(".trip-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".trip-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      state.tripType = pill.dataset.trip;

      if (state.tripType === "oneway") {
        returnDateGroup.classList.add("hidden");
      } else {
        returnDateGroup.classList.remove("hidden");
      }
    });
  });

  toggleAdvancedBtn.addEventListener("click", () => {
    searchDetailsRow.classList.toggle("hidden");
  });

  swapRoutesBtn.addEventListener("click", () => {
    const prevOrigin = originSelect.value;
    originSelect.value = destinationSelect.value;
    destinationSelect.value = prevOrigin;
  });

  flightSearchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const origin = originSelect.value;
    const destination = destinationSelect.value;

    if (origin === destination) {
      showToast("El origen y el destino deben ser diferentes.");
      return;
    }

    const departDate = departDateInput.value;
    const returnDate = returnDateInput.value;
    const passengerInfo = parsePassengerCount(passengersSelect.value);
    const cabin = cabinSelect.value;

    const flights = generateFlightsForSearch(origin, destination, departDate, returnDate, cabin);
    renderSearchResults(flights, passengerInfo);
  });

  closeResultsBtn.addEventListener("click", () => {
    resultsSection.classList.add("hidden");
  });

  flightResultsList.addEventListener("click", (e) => {
    const tierBtn = e.target.closest("[data-tier]");
    if (tierBtn) {
      const idx = parseInt(tierBtn.dataset.flightIdx, 10);
      const tierId = tierBtn.dataset.tier;
      const tier = FARE_TIERS.find((t) => t.id === tierId);
      const flight = flightResultsList._flights[idx];
      const pInfo = flightResultsList._passengerInfo;

      flightResultsList._selectedTiers[idx] = tierId;

      const card = tierBtn.closest("[data-flight-card]");
      card.querySelectorAll(".fare-chip").forEach((b) => b.classList.remove("active"));
      tierBtn.classList.add("active");

      const newPrice = Math.round(flight.basePrice * tier.multiplier) * pInfo.total;
      document.getElementById(`price-${idx}`).textContent = formatCOP(newPrice);
      document.getElementById(`perks-${idx}`).textContent = tier.perks.join(" · ");
      return;
    }

    const addBtn = e.target.closest("[data-add-result]");
    if (addBtn) {
      const idx = parseInt(addBtn.dataset.addResult, 10);
      const flight = flightResultsList._flights[idx];
      const pInfo = flightResultsList._passengerInfo;
      const tierId = flightResultsList._selectedTiers[idx];
      const tier = FARE_TIERS.find((t) => t.id === tierId);
      const unitPrice = Math.round(flight.basePrice * tier.multiplier) * pInfo.total;

      openSeatSelector(flight, tier, pInfo, unitPrice);
    }
  });

  resultsFilters.addEventListener("click", (e) => {
    const pill = e.target.closest("[data-stop-filter]");
    if (!pill) return;
    resultsFilters.querySelectorAll("[data-stop-filter]").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    state.stopFilter = pill.dataset.stopFilter;
    if (state.lastSearchFlights.length > 0) {
      renderSearchResults(state.lastSearchFlights, state.lastPassengerInfo);
    }
  });

  sortFlightsSelect.addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    if (state.lastSearchFlights.length > 0) {
      renderSearchResults(state.lastSearchFlights, state.lastPassengerInfo);
    }
  });

  seatMap.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-seat]");
    if (!btn || btn.disabled || !state.pendingFlightSelection) return;

    const seatId = btn.dataset.seat;
    const maxSeats = state.pendingFlightSelection.passengerInfo.total;
    const existingIdx = state.selectedSeats.indexOf(seatId);

    if (existingIdx >= 0) {
      state.selectedSeats.splice(existingIdx, 1);
      btn.classList.remove("selected");
    } else {
      if (state.selectedSeats.length >= maxSeats) {
        showToast(`Solo puedes seleccionar ${maxSeats} ${maxSeats === 1 ? "asiento" : "asientos"}.`);
        return;
      }
      state.selectedSeats.push(seatId);
      btn.classList.add("selected");
    }

    selectedSeatsLabel.textContent =
      state.selectedSeats.length > 0 ? state.selectedSeats.join(", ") : "Ninguno";
  });

  confirmSeatsBtn.addEventListener("click", () => {
    if (!state.pendingFlightSelection) return;
    const { flight, tier, passengerInfo, unitPrice } = state.pendingFlightSelection;
    const maxSeats = passengerInfo.total;

    if (state.selectedSeats.length < maxSeats) {
      showToast(`Selecciona ${maxSeats} ${maxSeats === 1 ? "asiento" : "asientos"} para continuar.`);
      return;
    }

    const orig = getAirportByCode(flight.origin);
    const dest = getAirportByCode(flight.destination);
    const seatsText = state.selectedSeats.join(", ");

    addToCart({
      key: `${flight.code}-${flight.origin}-${flight.destination}-${flight.departDate}-${tier.id}-${seatsText}`,
      title: `Vuelo ${orig.city} (${flight.origin}) → ${dest.city} (${flight.destination})`,
      meta: `${flight.code} (${flight.stops}) · ${flight.departDate}${
        flight.returnDate ? ` / Regreso ${flight.returnDate}` : ""
      } · Tarifa ${tier.name} · ${flight.cabin} · ${passengerInfo.label} · Asientos: ${seatsText}`,
      unitPrice,
    });

    seatModal.classList.add("hidden");
    state.pendingFlightSelection = null;
    openCart();
  });

  closeSeatModal.addEventListener("click", () => {
    seatModal.classList.add("hidden");
    state.pendingFlightSelection = null;
  });

  dealsOriginSelect.addEventListener("change", (e) => {
    state.dealsOrigin = e.target.value;
    renderDestinations();
  });

  milesToggle.addEventListener("change", (e) => {
    state.showMiles = e.target.checked;
    renderDestinations();
  });

  document.getElementById("quickMilesBtn").addEventListener("click", () => {
    milesToggle.checked = !milesToggle.checked;
    state.showMiles = milesToggle.checked;
    renderDestinations();
    document.getElementById("destinos").scrollIntoView({ behavior: "smooth" });
  });

  categoryPills.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]");
    if (!btn) return;
    document.querySelectorAll(".cat-pill").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    state.activeCategory = btn.dataset.cat;
    renderDestinations();
  });

  destinationsGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add-dest]");
    if (!btn) return;
    const dest = DESTINATIONS.find((d) => d.id === btn.dataset.addDest);
    if (!dest) return;

    const orig = getAirportByCode(state.dealsOrigin);
    addToCart({
      key: `offer-${state.dealsOrigin}-${dest.destination}-${dest.departDate}`,
      title: `Vuelo Oferta ${orig.city} (${state.dealsOrigin}) → ${dest.city} (${dest.destination})`,
      meta: `Solo ida · ${dest.departDate} · Economy · 1 Adulto`,
      unitPrice: dest.price,
    });
    openCart();
  });

  lodgingGrid.addEventListener("click", (e) => {
    const hotelBtn = e.target.closest("[data-add-hotel]");
    if (hotelBtn) {
      const hotel = ACCOMMODATIONS.find((h) => h.id === hotelBtn.dataset.addHotel);
      if (!hotel) return;
      addToCart({
        key: hotel.id,
        title: `Alojamiento: ${hotel.city}`,
        meta: hotel.details,
        unitPrice: hotel.price,
      });
      openCart();
      return;
    }
    if (e.target.id === "openCartFromLodging") {
      openCart();
    }
  });

  document.querySelectorAll(".quick-card[data-extra]").forEach((card) => {
    card.addEventListener("click", () => {
      const name = card.dataset.extra;
      const price = parseInt(card.dataset.price, 10) || 50000;
      addToCart({
        key: `extra-${name}`,
        title: name,
        meta: "Servicio adicional de viaje",
        unitPrice: price,
      });
      openCart();
    });
  });

  cartItemsContainer.addEventListener("click", (e) => {
    const qtyBtn = e.target.closest("[data-qty-idx]");
    if (qtyBtn) {
      updateCartQuantity(parseInt(qtyBtn.dataset.qtyIdx, 10), parseInt(qtyBtn.dataset.delta, 10));
      return;
    }
    const remBtn = e.target.closest("[data-remove-idx]");
    if (remBtn) {
      removeCartItem(parseInt(remBtn.dataset.removeIdx, 10));
    }
  });

  [openCartBtn, floatingCartBtn, footerOpenCartBtn, supportOpenCartBtn, btnQuickWhatsapp].forEach((btn) => {
    if (btn) btn.addEventListener("click", openCart);
  });

  [closeCartBtn, cartBackdrop].forEach((el) => {
    el.addEventListener("click", closeCart);
  });

  clearCartBtn.addEventListener("click", () => {
    state.cart = [];
    saveCart();
    renderCart();
    showToast("Carrito vaciado.");
  });

  payOnlineBtn.addEventListener("click", () => {
    if (state.cart.length === 0) {
      showToast("Agrega al menos un vuelo o servicio al carrito.");
      return;
    }
    if (!clientNameInput.value.trim()) {
      clientNameInput.focus();
      showToast("Por favor ingresa tu nombre completo antes de pagar.");
      return;
    }

    const total = state.cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const refCode = `${APP_CONFIG.reservationPrefix}-${Math.floor(100000 + Math.random() * 900000)}`;
    const merchant = APP_CONFIG.merchantName || APP_CONFIG.brandName;
    const payUrl = (APP_CONFIG.paymentUrl || "").trim();

    paymentRefBox.innerHTML = `
      <div><strong>Comercio:</strong> ${merchant}</div>
      <div><strong>Referencia:</strong> ${refCode}</div>
      <div><strong>Cliente:</strong> ${clientNameInput.value.trim()}</div>
      <div><strong>Total a pagar:</strong> ${formatCOP(total)}</div>
    `;

    if (payUrl) {
      paymentModalDesc.textContent =
        "Se abrirá la pasarela de pago de nuestra agencia. Una vez verificado el pago, te notificaremos la confirmación por WhatsApp o correo.";
      paymentDirectLink.href = payUrl;
      paymentDirectLink.classList.remove("hidden");
      window.open(payUrl, "_blank", "noopener,noreferrer");
    } else {
      paymentModalDesc.textContent =
        "Aún no has configurado `paymentUrl` en config.js. Agrega el enlace de pago de tu comercio para habilitar el cobro directo, o notifica la solicitud por WhatsApp.";
      paymentDirectLink.classList.add("hidden");
    }

    paymentModal.classList.remove("hidden");
  });

  closePaymentModal.addEventListener("click", () => {
    paymentModal.classList.add("hidden");
  });

  notifyPaymentWaBtn.addEventListener("click", () => {
    paymentModal.classList.add("hidden");
    handleWhatsappCheckout();
  });

  checkoutWhatsappBtn.addEventListener("click", handleWhatsappCheckout);

  closeWaModal.addEventListener("click", () => {
    waModal.classList.add("hidden");
  });

  copyWaMsgBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(waMessagePreview.textContent);
      showToast("Mensaje copiado al portapapeles.");
    } catch {
      showToast("No se pudo copiar automáticamente.");
    }
  });

  // Inicialización
  initBrand();
  populateAirports();
  initDates();
  renderDestinations();
  renderLodging();
  renderCart();
})();
