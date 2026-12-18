/*
 * OrlandoVacationsHome.com — behaviour, calculator math, home-finder quiz.
 * Pure functions exported for Node tests; DOM code only runs in a browser.
 * No dependencies, works offline, graceful with JS off (content is in HTML).
 */
(function () {
  'use strict';

  /* ---------- Pure calculator math (unit-tested) ---------- */
  function num(v) { var n = parseFloat(v); return isFinite(n) && n > 0 ? Math.min(n, 1e9) : 0; }
  function clampNum(v, max) { return Math.min(num(v), max); }

  function tripCost(input) {
    input = input || {};
    var nightly = clampNum(input.nightlyRate, 1e6);
    var nights = Math.min(365, Math.max(0, Math.round(num(input.nights))));
    var cleaning = clampNum(input.cleaningFee, 1e6);
    var poolPerDay = clampNum(input.poolHeatPerDay, 1e5);
    var servicePct = clampNum(input.serviceFeePct, 100);
    var taxPct = clampNum(input.taxPct, 100);
    var guests = Math.min(100, Math.max(1, Math.round(num(input.guests)) || 1));
    var lodging = nightly * nights;
    var pool = poolPerDay * nights;
    var subtotal = lodging + cleaning + pool;
    var service = subtotal * servicePct / 100;
    var taxes = (subtotal + service) * taxPct / 100;
    var total = subtotal + service + taxes;
    return { lodging: lodging, cleaning: cleaning, pool: pool, subtotal: subtotal,
      service: service, taxes: taxes, total: total, perPerson: total / guests,
      perPersonPerNight: nights > 0 ? total / guests / nights : 0,
      effectiveNightly: nights > 0 ? total / nights : 0 };
  }

  function groupSplit(total, shares) {
    var t = num(total);
    var weights = (shares || []).map(function (s) { return num(s); });
    var sum = weights.reduce(function (a, b) { return a + b; }, 0);
    if (sum <= 0) return weights.map(function () { return 0; });
    return weights.map(function (w) { return t * w / sum; });
  }

  function breakEven(homeAllInNightly, hotelRoomAllInNightly, roomsNeeded) {
    var home = num(homeAllInNightly), room = num(hotelRoomAllInNightly);
    var rooms = Math.max(1, Math.round(num(roomsNeeded)) || 1);
    var hotelTotal = room * rooms;
    return { hotelTotalNightly: hotelTotal, homeNightly: home,
      differenceNightly: hotelTotal - home,
      cheaper: home === hotelTotal ? 'equal' : (home < hotelTotal ? 'home' : 'hotel'),
      breakEvenRooms: room > 0 ? home / room : 0 };
  }

  function money(n) {
    var v = isFinite(n) ? Math.max(-1e12, Math.min(1e12, n)) : 0;
    return '$' + (Math.round(v * 100) / 100).toLocaleString('en-US',
      { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  /* ---------- Home-finder quiz (pure scoring, unit-tested) ---------- */
  // park: disney/universal scores 0-5 (closeness/supply fit, editorial planning
  // guidance — not measured data). budget: value/balanced/premium fit 0-3.
  var AREAS = [
    { slug: 'kissimmee', name: 'Kissimmee', disney: 5, universal: 2, pool: 5, kitchen: 5,
      largeGroup: 5, smallGroup: 3, carFree: 2, value: 3, balanced: 3, premium: 2,
      vibe: 'classic vacation-home belt', homeType: 'pool homes & townhomes' , parkFocus:'Disney-leaning', bestFor:'families & multi-household groups', tradeoffs:'car-dependent; quality varies street to street', driveDisney:'~15–30 min est.', driveUniversal:'~30–45 min est.' },
    { slug: 'lake-buena-vista', name: 'Lake Buena Vista', disney: 5, universal: 3, pool: 2, kitchen: 2,
      largeGroup: 2, smallGroup: 5, carFree: 4, value: 1, balanced: 2, premium: 3,
      vibe: 'hotel & resort doorstep', homeType: 'hotels, aparthotels & condos' , parkFocus:'Disney doorstep', bestFor:'couples & small groups, short stays', tradeoffs:'fewer whole homes; hotel-style fees possible', driveDisney:'~5–15 min est.', driveUniversal:'~20–30 min est.' },
    { slug: 'championsgate', name: 'ChampionsGate', disney: 3, universal: 1, pool: 5, kitchen: 5,
      largeGroup: 5, smallGroup: 2, carFree: 1, value: 2, balanced: 3, premium: 3,
      vibe: 'resort-community amenities', homeType: 'large newer resort homes' , parkFocus:'Disney + resort days', bestFor:'large groups wanting resort amenities', tradeoffs:'further out; car essential; community fees vary', driveDisney:'~20–35 min est.', driveUniversal:'~35–50 min est.' },
    { slug: 'davenport', name: 'Davenport', disney: 3, universal: 1, pool: 5, kitchen: 5,
      largeGroup: 5, smallGroup: 2, carFree: 1, value: 3, balanced: 3, premium: 1,
      vibe: 'space, quiet, longer stays', homeType: 'large pool & golf-community homes' , parkFocus:'Disney, longer stays', bestFor:'big groups, quiet, space per dollar', tradeoffs:'longest park drives; car essential', driveDisney:'~25–40 min est.', driveUniversal:'~40–55 min est.' },
    { slug: 'winter-garden', name: 'Winter Garden', disney: 4, universal: 3, pool: 3, kitchen: 4,
      largeGroup: 3, smallGroup: 4, carFree: 3, value: 2, balanced: 3, premium: 2,
      vibe: 'small-town main street', homeType: 'residential single-family homes' , parkFocus:'Disney + local life', bestFor:'mixed park/local trips, small-town feel', tradeoffs:'thinner vacation-home supply; check HOA rules', driveDisney:'~15–25 min est.', driveUniversal:'~25–35 min est.' },
    { slug: 'clermont', name: 'Clermont', disney: 3, universal: 2, pool: 4, kitchen: 4,
      largeGroup: 4, smallGroup: 3, carFree: 1, value: 3, balanced: 2, premium: 1,
      vibe: 'hills, lakes, residential pace', homeType: 'subdivision pool homes' , parkFocus:'Disney, residential pace', bestFor:'value-seeking groups who drive', tradeoffs:'spread out; car essential; fewer resort amenities', driveDisney:'~25–40 min est.', driveUniversal:'~35–50 min est.' },
    { slug: 'lake-nona', name: 'Lake Nona', disney: 2, universal: 2, pool: 3, kitchen: 4,
      largeGroup: 3, smallGroup: 4, carFree: 2, value: 2, balanced: 3, premium: 3,
      vibe: 'modern, airport side', homeType: 'newer homes & townhomes' , parkFocus:'Airport side, modern', bestFor:'airport arrivals, newer homes, work trips', tradeoffs:'furthest from Disney; thinner rental supply', driveDisney:'~30–45 min est.', driveUniversal:'~25–40 min est.' },
    { slug: 'international-drive', name: 'International Drive', disney: 3, universal: 5, pool: 2, kitchen: 2,
      largeGroup: 2, smallGroup: 5, carFree: 5, value: 2, balanced: 3, premium: 2,
      vibe: 'Universal, dining, conventions', homeType: 'hotels, condos & aparthotels' , parkFocus:'Universal-leaning', bestFor:'couples, conventions, no-car trips', tradeoffs:'busy strip; fewer private-pool whole homes', driveDisney:'~20–30 min est.', driveUniversal:'~5–15 min est.' }
  ];

  function scoreQuiz(input) {
    input = input || {};
    var group = Math.max(1, Math.round(num(input.groupSize)) || 2);
    var bedrooms = Math.max(1, Math.round(num(input.bedrooms)) || 1);
    var park = ['disney', 'universal', 'both', 'none'].indexOf(input.parkFocus) >= 0 ? input.parkFocus : 'both';
    var budget = ['value', 'balanced', 'premium'].indexOf(input.budgetStyle) >= 0 ? input.budgetStyle : 'balanced';
    var wantPool = !!input.pool, wantKitchen = !!input.kitchen, hasCar = input.car !== false;

    var ranked = AREAS.map(function (a) {
      var score = 0, reasons = [];
      if (park === 'disney') { score += a.disney * 3; if (a.disney >= 5) reasons.push('among the closest, deepest-supply bases for Disney days'); }
      else if (park === 'universal') { score += a.universal * 3; if (a.universal >= 5) reasons.push('the closest base for Universal-first trips'); }
      else if (park === 'both') { score += (a.disney + a.universal) * 1.6; if (a.disney >= 4 && a.universal >= 3) reasons.push('a workable middle base for both park resorts'); }
      else { score += 6; reasons.push('works as a home base even without a park-first plan'); }
      if (wantPool) { score += a.pool * 2; if (a.pool >= 5) reasons.push('private-pool homes are the norm here'); }
      if (wantKitchen) { score += a.kitchen * 1.6; if (a.kitchen >= 5) reasons.push('full kitchens and laundry are standard in whole homes here'); }
      score += a[budget] * 2;
      if (a[budget] >= 3) reasons.push('fits a ' + budget + ' budget style well');
      if (group >= 7 || bedrooms >= 4) { score += a.largeGroup * 2.2; if (a.largeGroup >= 5) reasons.push('large homes for big groups are plentiful'); }
      else if (group <= 3 && bedrooms <= 2) { score += a.smallGroup * 1.6; if (a.smallGroup >= 5) reasons.push('right-sized options for a small group, no paying for empty bedrooms'); }
      else { score += 4; }
      if (!hasCar) { score += a.carFree * 2.4; if (a.carFree >= 4) reasons.push('one of the more workable bases without a car'); if (a.carFree <= 1) reasons.push('note: a car is close to essential here'); }
      else { score += 3; }
      return { slug: a.slug, name: a.name, vibe: a.vibe, homeType: a.homeType,
        score: Math.round(score * 10) / 10, reasons: reasons.slice(0, 3) };
    }).sort(function (x, y) { return y.score - x.score; });

    var route, routeReason;
    if (group >= 5 || bedrooms >= 3 || (wantPool && wantKitchen)) {
      route = 'vrbo';
      routeReason = 'A whole home fits your group: bedrooms with doors, one bill to split, and (where listed) a private pool and kitchen. Vrbo specialises in exactly that inventory.';
    } else if (group <= 3 && bedrooms <= 2 && !wantPool) {
      route = 'booking';
      routeReason = 'For a small group without a must-have private pool, hotels, aparthotels, and condos often beat a whole home once cleaning fees land. Booking.com compares them side by side, many with free cancellation.';
    } else {
      route = 'both';
      routeReason = 'You sit near the break-even: price the same dates as a whole home and as hotel/aparthotel rooms, all-in with fees, before deciding.';
    }
    return { ranked: ranked, top: ranked.slice(0, 3), route: route, routeReason: routeReason };
  }


  /* ---------- Round 2 pure helpers (unit-tested) ---------- */
  function compareAreas(slugs) {
    var picked = [];
    (slugs || []).forEach(function (slug) {
      var a = AREAS.filter(function (x) { return x.slug === slug; })[0];
      if (a && picked.length < 3 && picked.indexOf(a) === -1) picked.push(a);
    });
    return picked.map(function (a) {
      return { slug: a.slug, name: a.name, parkFocus: a.parkFocus, vibe: a.vibe,
        homeType: a.homeType, bestFor: a.bestFor, tradeoffs: a.tradeoffs,
        driveDisney: a.driveDisney, driveUniversal: a.driveUniversal,
        pool: a.pool, kitchen: a.kitchen, carFree: a.carFree };
    });
  }
  function compareSummary(rows) {
    if (!rows || !rows.length) return 'No areas selected.';
    return rows.map(function (r) {
      return r.name + ' — ' + r.parkFocus + '; ' + r.vibe + '; ' + r.homeType +
        '; best for ' + r.bestFor + '; trade-offs: ' + r.tradeoffs +
        '; drive estimates: Disney ' + r.driveDisney + ', Universal ' + r.driveUniversal + '.';
    }).join('\n') + '\nDrive times are planning estimates — check your exact address on a maps app. Via OrlandoVacationsHome.com';
  }
  var GUIDE_INDEX = [
    { id: 'home-vs-hotel', title: 'Whole home or hotel?', topics: ['costs','groups'], keywords: 'hotel break even cleaning fee resort fee rooms' },
    { id: 'pool-heat', title: 'Pool heat', topics: ['costs','seasons'], keywords: 'pool heater spa winter warm swimming' },
    { id: 'fees', title: 'Fees decoded', topics: ['costs'], keywords: 'cleaning service tax resort parking total price' },
    { id: 'bedrooms', title: 'Bedrooms and bathrooms', topics: ['groups'], keywords: 'bedrooms bathrooms sleeps sofa bed bunks group' },
    { id: 'base-camp', title: 'Disney and Universal base camp', topics: ['areas'], keywords: 'disney universal kissimmee international drive distance' },
    { id: 'arrival', title: 'Arrival day', topics: ['arrival'], keywords: 'check-in parking trash host contact damage photos' },
    { id: 'questions', title: 'Questions to ask before booking', topics: ['arrival','costs'], keywords: 'host questions cancellation deposit rules' },
    { id: 'seasonal', title: 'Seasons and timing', topics: ['seasons','areas'], keywords: 'season crowds school holidays summer winter timing' },
    { id: 'accessibility', title: 'Accessibility', topics: ['groups','arrival'], keywords: 'accessible wheelchair step-free shower mobility' },
    { id: 'multigen', title: 'Multi-generational trips', topics: ['groups'], keywords: 'grandparents kids family generations naps' },
    { id: 'workation', title: 'Working from a vacation home', topics: ['arrival','groups'], keywords: 'wifi desk work remote office calls' },
    { id: 'hurricane', title: 'Hurricane-season planning', topics: ['seasons'], keywords: 'hurricane storm weather insurance forecast' }
  ];
  function filterGuides(query, topic) {
    var q = String(query || '').toLowerCase().trim();
    return GUIDE_INDEX.filter(function (g) {
      var topicOk = !topic || g.topics.indexOf(topic) >= 0;
      var hay = (g.title + ' ' + g.keywords + ' ' + g.topics.join(' ')).toLowerCase();
      var qOk = !q || q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
      return topicOk && qOk;
    }).map(function (g) { return g.id; });
  }
  function buildTripPlan(state) {
    state = state || {};
    var lines = ['My Orlando trip plan — OrlandoVacationsHome.com', ''];
    if (state.quiz) {
      var q = state.quiz;
      lines.push('Group: ' + q.groupSize + ' people · ' + q.bedrooms + ' bedrooms · parks: ' +
        q.parkFocus + ' · pool: ' + (q.pool ? 'must-have' : 'optional') +
        ' · kitchen: ' + (q.kitchen ? 'yes' : 'eating out') + ' · budget style: ' +
        q.budgetStyle + ' · car: ' + (q.car ? 'yes' : 'no'));
    }
    if (state.topAreas && state.topAreas.length)
      lines.push('Top areas: ' + state.topAreas.join(', '));
    if (state.route) lines.push('Booking route: ' + state.route);
    if (state.calcSummary) lines.push('Cost estimate: ' + state.calcSummary);
    if (state.checklist) lines.push('Arrival checklist: ' + state.checklist.done + ' of ' + state.checklist.total + ' done');
    lines.push('', 'Drive times and costs are planning estimates — confirm live totals on the booking platform.',
      'Saved only on this device. Nothing was sent anywhere.');
    return lines.join('\n');
  }


  /* ---------- Round 3: search pass-through + articles (pure, unit-tested) ---------- */
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isoDate(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') +
      '-' + String(d.getDate()).padStart(2, '0');
  }
  function parseIsoDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return (d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3]) ? d : null;
  }
  /* Vrbo counts children ONLY from comma-separated ages (verified live
     2026-12-13: children=2 is silently dropped; children=10,10 shows
     6 guests for 4 adults + 2 children). Normalize form childAges
     (array or "10,7" string) to one age 0-17 per child, padding any
     missing age with the default 10 and flagging that it defaulted. */
  function normalizeChildAges(form, children) {
    form = form || {};
    var raw = form.childAges;
    var list = Array.isArray(raw) ? raw.slice()
      : (raw == null || raw === '' ? [] : String(raw).split(','));
    var ages = [], defaulted = !!form.childAgesDefaulted, valid = true;
    for (var i = 0; i < children; i++) {
      var v = list[i];
      if (v == null || String(v).trim() === '') { ages.push(10); defaulted = true; continue; }
      var age = Number(v);
      if (!Number.isInteger(age) || age < 0 || age > 17) { valid = false; ages.push(10); continue; }
      ages.push(age);
    }
    return { childAges: ages, childAgesDefaulted: children > 0 && defaulted, valid: valid };
  }
  /* Validate search form data. `today` injectable for tests (ISO string). */
  function validateSearch(form, today) {
    form = form || {};
    var errors = [];
    var destination = String(form.destinationText || '').trim() || String(form.destination || '').trim();
    if (!destination) errors.push('destination');
    var ci = parseIsoDate(form.checkin), co = parseIsoDate(form.checkout);
    if (!ci) errors.push('checkin');
    if (!co) errors.push('checkout');
    if (ci && co && co <= ci) errors.push('checkout-after-checkin');
    var todayD = parseIsoDate(today) || new Date();
    todayD = new Date(todayD.getFullYear(), todayD.getMonth(), todayD.getDate());
    if (ci && ci < todayD) errors.push('checkin-past');
    var adults = Math.round(num(form.adults)), children = Math.round(num(form.children));
    var bedrooms = Math.round(num(form.bedrooms));
    if (!(adults >= 1 && adults <= 16)) errors.push('adults');
    if (!(children >= 0 && children <= 10)) errors.push('children');
    if (adults + children > 20) errors.push('guests-max');
    if (!(bedrooms >= 0 && bedrooms <= 10)) errors.push('bedrooms');
    var ages = normalizeChildAges(form,
      (children >= 0 && children <= 10) ? children : 0);
    if (!ages.valid) errors.push('child-ages');
    return { ok: errors.length === 0, errors: errors, destination: destination,
      adults: adults, children: children, bedrooms: bedrooms,
      childAges: ages.childAges, childAgesDefaulted: ages.childAgesDefaulted };
  }
  /* Build Vrbo + Booking.com search URLs from form data.
     config: { templates:{vrbo,booking}, links:{vrbo,booking}, today }
     Approved deep-link templates win; otherwise public fallback search URLs.
     Plain tracking links are NEVER given extra parameters (attribution risk).
     Bedrooms/pool are not forced into unverified params — returned as
     `filters` for the "set on results page" summary line. */
  function buildSearchUrls(form, config) {
    form = form || {}; config = config || {};
    var v = validateSearch(form, config.today);
    if (!v.ok) return { ok: false, errors: v.errors };
    var enc = encodeURIComponent;
    var vals = { destination: v.destination, checkin: form.checkin, checkout: form.checkout,
      adults: v.adults, children: v.children, bedrooms: v.bedrooms,
      childAges: v.childAges.join(',') };
    function fromTemplate(tpl) {
      return tpl.replace(/\{(destination|checkin|checkout|adults|children|childAges|bedrooms)\}/g,
        function (m, k) {
          /* {childAges} keeps literal commas (verified Vrbo format
             children=10,10); every other value is encodeURIComponent'd. */
          return k === 'childAges' ? vals.childAges : enc(String(vals[k]));
        });
    }
    var templates = config.templates || {};
    var vrbo = templates.vrbo ? fromTemplate(templates.vrbo)
      : 'https://www.vrbo.com/search?destination=' + enc(v.destination) +
        '&startDate=' + enc(form.checkin) + '&endDate=' + enc(form.checkout) +
        '&adults=' + v.adults +
        (v.children > 0 ? '&children=' + v.childAges.join(',') : '');
    var booking = templates.booking ? fromTemplate(templates.booking)
      : 'https://www.booking.com/searchresults.html?ss=' + enc(v.destination) +
        '&checkin=' + enc(form.checkin) + '&checkout=' + enc(form.checkout) +
        '&group_adults=' + v.adults + '&group_children=' + v.children + '&no_rooms=1';
    var filters = [];
    if (v.bedrooms > 0) filters.push(v.bedrooms + '+ bedrooms');
    if (form.pool) filters.push('private pool');
    var pref = ['whole-home', 'hotel', 'either'].indexOf(form.preference) >= 0 ? form.preference : 'either';
    return { ok: true, vrbo: vrbo, booking: booking, filters: filters,
      recommended: pref === 'whole-home' ? 'vrbo' : (pref === 'hotel' ? 'booking' : null),
      destination: v.destination, checkin: form.checkin, checkout: form.checkout,
      adults: v.adults, children: v.children, bedrooms: v.bedrooms, pool: !!form.pool,
      childAges: v.childAges, childAgesDefaulted: v.childAgesDefaulted };
  }
  var ARTICLE_INDEX = [
    { slug: 'vacation-home-fees-explained', title: 'Vacation-home fees explained', topic: 'costs', keywords: 'cleaning service tax resort parking pool heat total' },
    { slug: 'pool-heat-decision-guide', title: 'Pool heat decision guide', topic: 'seasons', keywords: 'pool heater spa winter screened swimming' },
    { slug: 'disney-vs-universal-base-camp', title: 'Disney vs Universal base camp', topic: 'areas', keywords: 'disney universal kissimmee international drive split stay' },
    { slug: 'multi-generational-orlando-trip', title: 'Multi-generational Orlando trip', topic: 'groups', keywords: 'grandparents kids generations naps accessibility split' },
    { slug: 'grocery-arrival-day-playbook', title: 'Grocery and arrival day playbook', topic: 'arrival', keywords: 'grocery arrival check-in first shop damage photos' },
    { slug: 'hurricane-season-booking-flexibility', title: 'Hurricane-season booking flexibility', topic: 'seasons', keywords: 'hurricane storm cancellation insurance forecast' }
  ];
  function filterArticles(query, topic) {
    var q = String(query || '').toLowerCase().trim();
    return ARTICLE_INDEX.filter(function (a) {
      var topicOk = !topic || a.topic === topic;
      var hay = (a.title + ' ' + a.keywords + ' ' + a.topic).toLowerCase();
      var qOk = !q || q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
      return topicOk && qOk;
    }).map(function (a) { return a.slug; });
  }


  /* ---------- Round 4: decision tool, budget planner, analytics gate (pure) ---------- */
  function moneyLocale(n, locale) {
    var raw = parseFloat(n); var v = Math.round((isFinite(raw) ? Math.max(-1e12, Math.min(1e12, raw)) : 0) * 100) / 100;
    try {
      return new Intl.NumberFormat(locale || 'en-US',
        { style: 'currency', currency: 'USD' }).format(v);
    } catch (e) { return money(v); }
  }
  function decideRoute(input) {
    input = input || {};
    var group = Math.max(1, Math.round(num(input.groupSize)) || 1);
    var bedrooms = Math.max(0, Math.round(num(input.bedrooms)));
    var bathrooms = Math.max(0, Math.round(num(input.bathrooms)));
    var nights = Math.max(1, Math.round(num(input.nights)) || 1);
    var vrbo = 0, booking = 0, reasons = [];
    if (group >= 5) { vrbo += 3; reasons.push('large-group'); }
    else if (group <= 2) { booking += 3; reasons.push('small-group'); }
    else { vrbo += 1; booking += 1; reasons.push('mid-group'); }
    if (bedrooms >= 3) { vrbo += 3; reasons.push('many-bedrooms'); }
    else if (bedrooms <= 1) { booking += 2; reasons.push('few-bedrooms'); }
    if (bathrooms >= 2) { vrbo += 1; reasons.push('multiple-bathrooms'); }
    if (input.pool) { vrbo += 3; reasons.push('private-pool'); }
    if (input.kitchen) { vrbo += 2; reasons.push('kitchen-laundry'); }
    if (nights >= 4) { vrbo += 2; reasons.push('longer-stay'); }
    else if (nights <= 2) { booking += 3; reasons.push('short-stay'); }
    if (input.hotelServices) { booking += 3; reasons.push('hotel-services'); }
    var route = vrbo === booking ? 'either' : (vrbo > booking ? 'vrbo' : 'booking');
    return { route: route, vrboScore: vrbo, bookingScore: booking, reasons: reasons };
  }
  function budgetPlan(input) {
    input = input || {};
    var defs = [['lodging','Lodging'],['tickets','Tickets & attractions'],
      ['food','Food & groceries'],['transport','Transport'],['extras','Extras & souvenirs']];
    var rows = defs.map(function (d) {
      return { key: d[0], label: d[1], amount: clampNum(input[d[0]], 1e7), pct: 0 };
    });
    var total = rows.reduce(function (a, r) { return a + r.amount; }, 0);
    rows.forEach(function (r) { r.pct = total > 0 ? r.amount / total * 100 : 0; });
    var people = Math.min(100, Math.max(1, Math.round(num(input.people)) || 1));
    var days = Math.min(365, Math.max(1, Math.round(num(input.days)) || 1));
    return { rows: rows, total: total, people: people, days: days,
      perPerson: total / people, perDay: total / days,
      perPersonPerDay: total / people / days };
  }
  function analyticsAllowed(config, consent) {
    return !!((config || {}).analyticsId && String(config.analyticsId).trim() &&
      consent === 'granted');
  }
  function maskUrl(u) {
    if (!u) return '';
    try {
      var url = new URL(u);
      return url.origin + url.pathname + (url.search ? '?…' : '');
    } catch (e) { return String(u).slice(0, 40) + '…'; }
  }

  /* ---------- Round 5: share links (pure, unit-tested) ----------
     User-initiated sharing only. No tracking parameters are invented or
     appended; text and URL are encodeURIComponent-escaped. */
  function buildShareLinks(text, url) {
    var t = String(text == null ? '' : text).trim();
    var u = String(url == null ? '' : url).trim();
    var full = (t + ' ' + u).trim();
    return {
      whatsapp: 'https://wa.me/?text=' + encodeURIComponent(full),
      email: 'mailto:?subject=' + encodeURIComponent('Our Orlando trip plan') +
        '&body=' + encodeURIComponent(full),
      copyText: full, url: u, text: t
    };
  }
  function shareTextForPlan(areaName) {
    var a = String(areaName == null ? '' : areaName).trim();
    return a ? 'Our Orlando plan so far: ' + a +
      ' looks like our base. Help us decide — quiz, costs and areas here:'
      : 'Planning an Orlando whole-home trip? Quiz, area compare and honest cost calculators here:';
  }
  function voteMailto(areas) {
    var list = (areas || []).map(function (a) { return String(a).trim(); })
      .filter(Boolean).slice(0, 3);
    var body = 'Vote by replying with your pick:\n' +
      list.map(function (a, i) { return (i + 1) + '. ' + a; }).join('\n') +
      '\n\nCompare them here: https://orlandovacationshome.com/areas.html#compare-tool';
    return 'mailto:?subject=' + encodeURIComponent('Vote: our Orlando base area') +
      '&body=' + encodeURIComponent(body);
  }

  var Calc = { tripCost: tripCost, groupSplit: groupSplit, breakEven: breakEven,
    money: money, scoreQuiz: scoreQuiz, AREAS: AREAS, compareAreas: compareAreas,
    compareSummary: compareSummary, GUIDE_INDEX: GUIDE_INDEX, filterGuides: filterGuides,
    buildTripPlan: buildTripPlan, escapeHtml: escapeHtml, validateSearch: validateSearch,
    buildSearchUrls: buildSearchUrls, normalizeChildAges: normalizeChildAges, ARTICLE_INDEX: ARTICLE_INDEX, filterArticles: filterArticles,
    moneyLocale: moneyLocale, decideRoute: decideRoute, budgetPlan: budgetPlan,
    analyticsAllowed: analyticsAllowed, maskUrl: maskUrl,
    buildShareLinks: buildShareLinks, shareTextForPlan: shareTextForPlan, voteMailto: voteMailto };
  if (typeof module !== 'undefined' && module.exports) { module.exports = Calc; }
  if (typeof window !== 'undefined') { window.Calc = Calc; }
  if (typeof document === 'undefined') { return; }

  /* ---------- Theme (persisted) ---------- */
  var root = document.documentElement;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    var saved = localStorage.getItem('ovh:v2:theme') || localStorage.getItem('ovh-theme');
    if (saved === 'dark' || saved === 'light') root.setAttribute('data-theme', saved);
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
      root.setAttribute('data-theme', 'dark');
  } catch (e) {}
  var LS_PREFIX = 'ovh:v2:';
  function store(k, v) { try { localStorage.setItem(LS_PREFIX + k, v); } catch (e) {} }
  function read(k) {
    try {
      var v = localStorage.getItem(LS_PREFIX + k);
      if (v === null) v = localStorage.getItem('ovh-' + k); /* legacy v1 keys */
      return v;
    } catch (e) { return null; }
  }

  document.addEventListener('DOMContentLoaded', function () {
    /* Theme toggle */
    var toggles = document.querySelectorAll('.theme-toggle');
    var toggle = toggles[0];
    function paintToggle() {
      var dark = root.getAttribute('data-theme') === 'dark';
      var lang = document.documentElement.lang;
      var label = dark ? (lang === 'pt-BR' ? '☀ Claro' : lang === 'es' ? '☀ Claro' : '☀ Light')
                       : (lang === 'pt-BR' ? '☾ Escuro' : lang === 'es' ? '☾ Oscuro' : '☾ Dark');
      toggles.forEach(function (t) {
        t.textContent = label;
        t.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
        t.setAttribute('aria-pressed', dark ? 'true' : 'false');
      });
    }
    paintToggle();
    toggles.forEach(function (t) { t.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next); store('theme', next); paintToggle();
    }); });
    /* Mobile menu sheet */
    var menuBtn = document.querySelector('.menu-btn');
    var navSheet = document.getElementById('nav-sheet');
    if (menuBtn && navSheet) {
      menuBtn.addEventListener('click', function () {
        var open = navSheet.hidden;
        navSheet.hidden = !open;
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        menuBtn.querySelector('span').textContent = open ? '✕' : '☰';
      });
      navSheet.addEventListener('click', function (ev) {
        if (ev.target.closest && ev.target.closest('a')) {
          navSheet.hidden = true; menuBtn.setAttribute('aria-expanded', 'false');
          menuBtn.querySelector('span').textContent = '☰';
        }
      });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && !navSheet.hidden) {
          navSheet.hidden = true; menuBtn.setAttribute('aria-expanded', 'false');
          menuBtn.querySelector('span').textContent = '☰'; menuBtn.focus();
        }
      });
    }

    /* Affiliate buttons: registry links, plain fallbacks until approved */
    var links = window.AFFILIATE_LINKS || {}, fallbacks = window.AFFILIATE_FALLBACKS || {};
    document.querySelectorAll('[data-aff]:not([data-search-result])').forEach(function (el) {
      var key = el.getAttribute('data-aff');
      var href = links[key] || fallbacks[key] || el.getAttribute('href');
      if (href) el.setAttribute('href', href);
      el.setAttribute('rel', 'sponsored nofollow noopener');
      el.setAttribute('target', '_blank');
    });

    /* Toast */
    var toast = document.querySelector('.toast'), toastTimer;
    function showToast(msg) {
      if (!toast) return;
      toast.textContent = msg; toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2600);
    }

    /* Single-file preview guard: packager may set window.__OVH_PREVIEW__.
       Internal page links cannot resolve in that preview, so explain
       instead of dead-navigating. No effect on the real site. */
    if (window.__OVH_PREVIEW__) {
      var previewBanner = document.createElement('div');
      previewBanner.className = 'preview-banner';
      previewBanner.setAttribute('role', 'note');
      previewBanner.textContent = 'Preview: homepage only — full site navigation is in the zip / live site.';
      document.body.insertBefore(previewBanner, document.body.firstChild);
      document.addEventListener('click', function (ev) {
        var a = ev.target.closest ? ev.target.closest('a[href]') : null;
        if (!a) return;
        var href = a.getAttribute('href') || '';
        if (/^(https?:|mailto:|tel:|#)/.test(href)) return;
        ev.preventDefault();
        showToast('Preview is homepage-only — open the zip or live site for full navigation');
      });
    }
    function copyText(text, okMsg) {
      if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(text).then(
          function () { showToast(okMsg); },
          function () { showToast('Copy failed — select the text manually'); });
      else showToast('Clipboard unavailable in this browser');
    }

    /* Button ripple (reduced-motion safe) */
    if (!reduced) document.querySelectorAll('.btn').forEach(function (b) {
      b.addEventListener('pointerdown', function (ev) {
        var r = b.getBoundingClientRect(), s = document.createElement('span');
        s.className = 'ripple';
        var d = Math.max(r.width, r.height);
        s.style.width = s.style.height = d + 'px';
        s.style.left = (ev.clientX - r.left - d / 2) + 'px';
        s.style.top = (ev.clientY - r.top - d / 2) + 'px';
        b.appendChild(s); setTimeout(function () { s.remove(); }, 600);
      });
    });

    /* Reveal on scroll — content visible if JS/IO unavailable */
    if ('IntersectionObserver' in window && !reduced) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('revealed'); io.unobserve(en.target); }
        });
      }, { threshold: 0.08 });
      document.querySelectorAll('.card,.stat,.calc,.quiz,.strip,.notice').forEach(function (el) {
        /* Never hide above-fold content: hero/first viewport stays full opacity. */
        if (el.getBoundingClientRect().top > window.innerHeight * 0.85) {
          el.classList.add('will-reveal'); io.observe(el);
        }
      });
    }

    /* Reading progress + back to top */
    var bar = document.querySelector('.reading-progress');
    var topBtn = document.querySelector('.back-top');
    function onScroll() {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      if (bar) bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
      if (topBtn) topBtn.classList.toggle('show', h.scrollTop > 600);
    }
    document.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    if (topBtn) topBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });

    /* FAQ accordion: smooth height, native <details> keyboard support kept */
    document.querySelectorAll('details').forEach(function (d) {
      var body = d.querySelector('.faq-body');
      var summary = d.querySelector('summary');
      if (!body || !summary || reduced) return;
      var animating = false;
      summary.addEventListener('click', function (ev) {
        ev.preventDefault();
        if (animating) return;
        animating = true;
        if (d.open) {
          body.style.height = body.scrollHeight + 'px';
          requestAnimationFrame(function () { body.style.height = '0px'; });
          setTimeout(function () { d.open = false; body.style.height = ''; animating = false; }, 300);
        } else {
          d.open = true;
          var target = body.scrollHeight;
          body.style.height = '0px';
          requestAnimationFrame(function () { body.style.height = target + 'px'; });
          setTimeout(function () { body.style.height = ''; animating = false; }, 320);
        }
      });
    });

    /* ---------- Home-finder quiz ---------- */
    var quizForm = document.getElementById('quiz-form');
    if (quizForm) {
      quizForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        function pick(name) {
          var el = quizForm.querySelector('input[name="' + name + '"]:checked');
          return el ? el.value : '';
        }
        var groupEl = document.getElementById('q-group');
        var bedEl = document.getElementById('q-bedrooms');
        var input = {
          groupSize: groupEl ? groupEl.value : 2,
          bedrooms: bedEl ? bedEl.value : 1,
          parkFocus: pick('q-park') || 'both',
          pool: pick('q-pool') === 'yes',
          kitchen: pick('q-kitchen') === 'yes',
          budgetStyle: pick('q-budget') || 'balanced',
          car: pick('q-car') !== 'no'
        };
        store('quiz', JSON.stringify(input));
        var r = scoreQuiz(input);
        var out = document.getElementById('quiz-result');
        if (!out) return;
        var routeBtns = '';
        if (r.route === 'vrbo' || r.route === 'both')
          routeBtns += '<a class="btn btn-primary" data-aff="vrbo" href="https://www.vrbo.com/" rel="sponsored nofollow noopener" target="_blank">Search whole homes on Vrbo ↗</a> ';
        if (r.route === 'booking' || r.route === 'both')
          routeBtns += '<a class="btn btn-teal" data-aff="booking" href="https://www.booking.com/" rel="sponsored nofollow noopener" target="_blank">Search homes &amp; hotels on Booking.com ↗</a>';
        out.innerHTML = '<h3>Your best-fit areas</h3><div class="rank">' +
          r.top.map(function (a, i) {
            return '<div class="rank-item"><span class="score">' + a.score + '</span>' +
              '<strong>' + (i + 1) + '. <a href="areas/' + a.slug + '.html">' + a.name + '</a></strong> — ' + a.vibe +
              '<br><span class="micro">' + a.homeType + ' · ' + a.reasons.join('; ') + '.</span></div>';
          }).join('') + '</div>' +
          '<p><strong>Booking route:</strong> ' + r.routeReason + '</p>' +
          '<div class="btn-row">' + routeBtns + '</div>' +
          '<p class="micro">Planning guidance from your answers, not a price quote. ' +
          'Affiliate links — <a href="disclosure.html">disclosure</a>. ' +
          'Compare areas in detail on the <a href="areas.html">areas page</a>.</p>';
        /* re-wire freshly inserted affiliate buttons */
        out.querySelectorAll('[data-aff]').forEach(function (el) {
          var key = el.getAttribute('data-aff');
          var href = links[key] || fallbacks[key] || el.getAttribute('href');
          if (href) el.setAttribute('href', href);
        });
        out.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
        showToast('Your best-fit areas are ready');
      });
    }

    /* ---------- Area filter / sort ---------- */
    var areaCards = Array.prototype.slice.call(document.querySelectorAll('[data-area]'));
    if (areaCards.length) {
      var fPark = document.getElementById('f-park'), fVibe = document.getElementById('f-vibe'),
          fType = document.getElementById('f-type'), fSort = document.getElementById('f-sort'),
          fCount = document.getElementById('filter-count'), fEmpty = document.getElementById('filter-empty'),
          grid = document.getElementById('area-grid');
      function applyFilter() {
        if (!fPark || !fVibe || !fType || !fSort) return;
        var shown = 0;
        areaCards.forEach(function (c) {
          var ok = (!fPark.value || (c.getAttribute('data-park') || '').split(' ').indexOf(fPark.value) >= 0) &&
                   (!fVibe.value || c.getAttribute('data-vibe') === fVibe.value) &&
                   (!fType.value || (c.getAttribute('data-type') || '').split(' ').indexOf(fType.value) >= 0);
          c.hidden = !ok; if (ok) shown++;
        });
        if (fSort.value && grid) {
          areaCards.slice().sort(function (a, b) {
            if (fSort.value === 'name') return a.getAttribute('data-area').localeCompare(b.getAttribute('data-area'));
            return (+b.getAttribute('data-' + fSort.value) || 0) - (+a.getAttribute('data-' + fSort.value) || 0);
          }).forEach(function (c) { grid.appendChild(c); });
        }
        if (fCount) fCount.textContent = 'Showing ' + shown + ' of ' + areaCards.length + ' areas';
        if (fEmpty) fEmpty.hidden = shown !== 0;
      }
      [fPark, fVibe, fType, fSort].forEach(function (el) {
        if (el) el.addEventListener('change', applyFilter);
      });
      var reset = document.getElementById('filter-reset');
      if (reset) reset.addEventListener('click', function () {
        [fPark, fVibe, fType, fSort].forEach(function (el) { if (el) el.value = ''; });
        applyFilter();
      });
      applyFilter();
    }

    /* ---------- Calculators: steppers, persistence, copy/share, count-up ---------- */
    function val(id) { var el = document.getElementById(id); return el ? el.value : 0; }
    function setText(id, text) { var el = document.getElementById(id); if (el) el.textContent = text; }
    var calcIds = ['in-nightly','in-nights','in-cleaning','in-service','in-tax','in-pool','in-guests',
      'in-split-total','in-share-a','in-share-b','in-share-c','in-home-nightly','in-hotel-nightly','in-rooms'];
    calcIds.forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      var savedVal = read('calc-' + id);
      if (savedVal !== null && savedVal !== '') el.value = savedVal;
      /* wrap with - / + steppers */
      var wrap = document.createElement('span'); wrap.className = 'stepper';
      el.parentNode.insertBefore(wrap, el); wrap.appendChild(el);
      var step = parseFloat(el.getAttribute('step')) || 1;
      [['−', -step, 'Decrease'], ['+', step, 'Increase']].forEach(function (cfg, idx) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'step-btn'; b.textContent = cfg[0];
        b.setAttribute('aria-label', cfg[2]);
        b.addEventListener('click', function () {
          var next = Math.max(parseFloat(el.getAttribute('min')) || 0,
            (parseFloat(el.value) || 0) + cfg[1]);
          el.value = Math.round(next * 10) / 10;
          el.dispatchEvent(new Event('input', { bubbles: true }));
        });
        if (idx === 0) wrap.insertBefore(b, el); else wrap.appendChild(b);
      });
      el.addEventListener('input', function () { store('calc-' + id, el.value); });
    });

    var lastTrip = null;
    var pageLang = document.documentElement.lang || 'en';
    function fmtMoney(n) { return pageLang === 'pt-BR' ? moneyLocale(n, 'pt-BR') : money(n); }
    function countUp(id, target) {
      var el = document.getElementById(id); if (!el) return;
      if (reduced || !target) { el.textContent = fmtMoney(target); return; }
      var from = parseFloat((el.textContent || '').replace(/[^0-9.]/g, '')) || 0;
      var start = null;
      function frame(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / 450);
        el.textContent = fmtMoney(from + (target - from) * p);
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }
    function runTrip() {
      if (!document.getElementById('trip-total')) return;
      var r = tripCost({ nightlyRate: val('in-nightly'), nights: val('in-nights'),
        cleaningFee: val('in-cleaning'), serviceFeePct: val('in-service'),
        taxPct: val('in-tax'), poolHeatPerDay: val('in-pool'), guests: val('in-guests') });
      lastTrip = r;
      countUp('trip-total', r.total);
      setText('trip-lodging', fmtMoney(r.lodging)); setText('trip-cleaning', fmtMoney(r.cleaning));
      setText('trip-pool', fmtMoney(r.pool)); setText('trip-service', fmtMoney(r.service));
      setText('trip-taxes', fmtMoney(r.taxes)); setText('trip-effective', fmtMoney(r.effectiveNightly));
      setText('trip-per-person', fmtMoney(r.perPerson)); setText('trip-ppn', fmtMoney(r.perPersonPerNight));
    }
    function runSplit() {
      if (!document.getElementById('split-a')) return;
      var parts = groupSplit(val('in-split-total'), [val('in-share-a'), val('in-share-b'), val('in-share-c')]);
      setText('split-a', fmtMoney(parts[0])); setText('split-b', fmtMoney(parts[1])); setText('split-c', fmtMoney(parts[2]));
    }
    function runBreakEven() {
      if (!document.getElementById('be-verdict')) return;
      var r = breakEven(val('in-home-nightly'), val('in-hotel-nightly'), val('in-rooms'));
      setText('be-hotel-total', fmtMoney(r.hotelTotalNightly));
      setText('be-home-total', fmtMoney(r.homeNightly));
      setText('be-diff', fmtMoney(Math.abs(r.differenceNightly)));
      setText('be-rooms', r.breakEvenRooms ? pageLang === 'pt-BR' ? r.breakEvenRooms.toFixed(2).replace('.', ',') : r.breakEvenRooms.toFixed(2) : '—');
      var pt = pageLang === 'pt-BR';
      setText('be-verdict', r.cheaper === 'home'
        ? (pt ? 'A casa sai mais barata por noite com estes valores.' : 'The home is cheaper per night at these inputs.')
        : r.cheaper === 'hotel'
        ? (pt ? 'Os quartos de hotel saem mais baratos por noite com estes valores.' : 'The hotel rooms are cheaper per night at these inputs.')
        : (pt ? 'Empate exato com estes valores.' : 'Exactly even at these inputs.'));
    }
    ['in-nightly','in-nights','in-cleaning','in-service','in-tax','in-pool','in-guests']
      .forEach(function (id) { var el = document.getElementById(id); if (el) el.addEventListener('input', runTrip); });
    ['in-split-total','in-share-a','in-share-b','in-share-c']
      .forEach(function (id) { var el = document.getElementById(id); if (el) el.addEventListener('input', runSplit); });
    ['in-home-nightly','in-hotel-nightly','in-rooms']
      .forEach(function (id) { var el = document.getElementById(id); if (el) el.addEventListener('input', runBreakEven); });
    runTrip(); runSplit(); runBreakEven();

    function summaryText() {
      if (!lastTrip) return 'Orlando vacation-home cost estimate — orlandovacationshome.com/calculators.html';
      var text = 'Orlando vacation-home estimate: total ' + fmtMoney(lastTrip.total) +
        ' (' + fmtMoney(lastTrip.perPersonPerNight) + ' per person per night, ' +
        fmtMoney(lastTrip.effectiveNightly) + ' effective per night incl. fees & taxes). ' +
        'Calculated at orlandovacationshome.com/calculators.html — confirm the final total on the booking platform.';
      store('calc-summary', text);
      return text;
    }
    var copyBtn = document.getElementById('calc-copy'), shareBtn = document.getElementById('calc-share');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var text = summaryText();
      if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(text).then(function () { showToast('Summary copied'); },
          function () { showToast('Copy failed — select the result text manually'); });
      else showToast('Clipboard unavailable in this browser');
    });
    if (shareBtn) shareBtn.addEventListener('click', function () {
      var text = summaryText();
      if (navigator.share) navigator.share({ title: 'Orlando vacation-home estimate', text: text })
        .catch(function () {});
      else if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(text).then(function () { showToast('Summary copied — paste it anywhere'); });
      else showToast('Sharing unavailable in this browser');
    });

    /* ---------- Arrival checklist (persisted) ---------- */
    var checks = document.querySelectorAll('.checklist input[type="checkbox"][data-check]');
    if (checks.length) {
      var barEl = document.getElementById('checklist-bar'),
          labelEl = document.getElementById('checklist-label');
      var wasComplete = false;
      function paintChecks(announce) {
        var done = 0;
        checks.forEach(function (c) { if (c.checked) done++; });
        var pct = Math.round(done / checks.length * 100);
        if (barEl) barEl.style.width = pct + '%';
        if (labelEl) labelEl.textContent = done + ' of ' + checks.length + ' done (' + pct + '%)';
        if (announce && done === checks.length && !wasComplete)
          showToast('Checklist complete — have a great trip');
        wasComplete = done === checks.length;
      }
      checks.forEach(function (c) {
        c.checked = read('check-' + c.getAttribute('data-check')) === '1';
        c.addEventListener('change', function () {
          store('check-' + c.getAttribute('data-check'), c.checked ? '1' : '0');
          paintChecks(true);
        });
      });
      paintChecks();
      var printBtn = document.getElementById('checklist-print');
      if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
    }

    /* ---------- Round 2: compare tool ---------- */
    var compareChips = document.querySelectorAll('[data-compare]');
    if (compareChips.length) {
      var selected = [];
      var grid = document.getElementById('compare-grid');
      var countEl = document.getElementById('compare-count');
      function esc(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
      function paintCompare() {
        var rows = compareAreas(selected);
        if (!countEl || !grid) return;
        countEl.textContent = rows.length ? rows.length + ' of 3 selected: ' + rows.map(function(r){return r.name;}).join(', ')
          : 'No areas selected yet — pick up to 3.';
        grid.innerHTML = rows.map(function (r) {
          return '<article class="compare-card"><h3>' + esc(r.name) + '</h3><dl>' +
            '<dt>Park focus</dt><dd>' + esc(r.parkFocus) + '</dd>' +
            '<dt>Vibe</dt><dd>' + esc(r.vibe) + '</dd>' +
            '<dt>Home types</dt><dd>' + esc(r.homeType) + '</dd>' +
            '<dt>Best for</dt><dd>' + esc(r.bestFor) + '</dd>' +
            '<dt>Trade-offs</dt><dd>' + esc(r.tradeoffs) + '</dd>' +
            '<dt>Drive estimates</dt><dd>Disney ' + esc(r.driveDisney) + ' · Universal ' + esc(r.driveUniversal) + ' (planning estimates)</dd>' +
            '</dl></article>';
        }).join('');
        compareChips.forEach(function (c) {
          c.setAttribute('aria-pressed', selected.indexOf(c.getAttribute('data-compare')) >= 0 ? 'true' : 'false');
        });
      }
      compareChips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          var slug = chip.getAttribute('data-compare'), i = selected.indexOf(slug);
          if (i >= 0) selected.splice(i, 1);
          else if (selected.length < 3) selected.push(slug);
          else { showToast('Compare holds up to 3 areas — remove one first'); return; }
          paintCompare();
        });
      });
      var copyCompare = document.getElementById('compare-copy');
      if (copyCompare) copyCompare.addEventListener('click', function () {
        if (!selected.length) { showToast('Pick at least one area to compare first'); return; }
        copyText(compareSummary(compareAreas(selected)), 'Comparison copied');
      });
      var clearCompare = document.getElementById('compare-clear');
      if (clearCompare) clearCompare.addEventListener('click', function () { selected = []; paintCompare(); });
      paintCompare();
    }

    /* ---------- Round 2: guides search/filter (wraps flat guide blocks) ---------- */
    var guideSearch = document.getElementById('guide-search');
    if (guideSearch) {
      var heads = Array.prototype.slice.call(document.querySelectorAll('.guide-head'));
      var items = heads.map(function (head) {
        var wrap = document.createElement('article');
        wrap.className = 'guide-item';
        head.parentNode.insertBefore(wrap, head);
        var node = head, next;
        while (node && !(node !== head && node.classList && node.classList.contains('guide-head')) &&
               !(node.classList && (node.classList.contains('inline-disclosure') || node.classList.contains('strip')))) {
          next = node.nextSibling; wrap.appendChild(node); node = next;
          if (node && node.nodeType === 1 && node.querySelector && node.querySelector('.guide-head')) break;
        }
        var h2 = wrap.querySelector('h2[id]');
        wrap.setAttribute('data-guide-id', h2 ? h2.id : '');
        return wrap;
      });
      var activeTopic = '';
      var guideCount = document.getElementById('guide-count');
      var guideEmpty = document.getElementById('guide-empty');
      function paintGuides() {
        var visible = filterGuides(guideSearch.value, activeTopic);
        var shown = 0;
        items.forEach(function (item) {
          var show = visible.indexOf(item.getAttribute('data-guide-id')) >= 0;
          item.hidden = !show; if (show) shown++;
        });
        if (guideCount) guideCount.textContent = shown + ' of ' + items.length + ' guides shown';
        if (guideEmpty) guideEmpty.hidden = shown !== 0;
      }
      guideSearch.addEventListener('input', paintGuides);
      document.querySelectorAll('[data-topic]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          activeTopic = chip.getAttribute('data-topic');
          document.querySelectorAll('[data-topic]').forEach(function (c) {
            c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
          });
          paintGuides();
        });
      });
      paintGuides();
    }

    /* ---------- Round 2: trip plan (quiz result -> save/copy/print) ---------- */
    var lastQuiz = null, lastResult = null;
    var quizForm2 = document.getElementById('quiz-form');
    if (quizForm2) {
      quizForm2.addEventListener('submit', function () {
        setTimeout(function () {
          try { lastQuiz = JSON.parse(read('quiz') || 'null'); } catch (e) { lastQuiz = null; }
          if (lastQuiz) lastResult = scoreQuiz(lastQuiz);
          var out = document.getElementById('quiz-result');
          if (out && lastResult && !document.getElementById('save-plan')) {
            var row = document.createElement('div'); row.className = 'btn-row';
            row.innerHTML = '<button class="btn btn-ghost btn-small" type="button" id="save-plan">Save my plan</button>' +
            '<span class="share-row" id="plan-share"></span>' +
              '<span class="micro">Stored only on this device — nothing is sent anywhere.</span>';
            out.appendChild(row);
            document.getElementById('save-plan').addEventListener('click', openPlan);
          }
        }, 60);
      });
    }
    function planText() {
      var calcSummary = null;
      try { calcSummary = read('calc-summary'); } catch (e) {}
      var checksAll = document.querySelectorAll('.checklist input[type="checkbox"][data-check]');
      var checklist = null;
      if (checksAll.length) {
        var done = 0; checksAll.forEach(function (c) { if (c.checked) done++; });
        checklist = { done: done, total: checksAll.length };
      }
      return buildTripPlan({
        quiz: lastQuiz,
        topAreas: lastResult ? lastResult.top.map(function (a) { return a.name + ' — https://orlandovacationshome.com/areas/' + a.slug + '.html'; }) : [],
        route: lastResult ? lastResult.route : null,
        calcSummary: calcSummary, checklist: checklist
      });
    }
    function openPlan() {
      var text = planText();
      store('trip-plan', text);
        var shareHost = document.getElementById('plan-share');
        var topNames = lastResult ? lastResult.top.map(function (a) { return a.name; }) : [];
        if (shareHost) { var sl = buildShareLinks(shareTextForPlan(topNames[0] || ''), 'https://orlandovacationshome.com/planner.html');
          shareHost.innerHTML = '<strong>Planning with a group? Share this plan</strong> ' +
            '<a class="btn btn-ghost btn-small" data-share="whatsapp" target="_blank" rel="noopener" href="' + escapeHtml(sl.whatsapp) + '">WhatsApp</a> ' +
            '<a class="btn btn-ghost btn-small" data-share="email" href="' + escapeHtml(sl.email) + '">Email</a> ' +
            '<a class="btn btn-ghost btn-small" data-share="vote" href="' + escapeHtml(voteMailto(topNames)) + '">Vote by email</a>'; }
      var dlg = document.getElementById('plan-modal');
      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'plan-modal'; dlg.className = 'plan-modal';
        dlg.setAttribute('aria-labelledby', 'plan-title');
        dlg.innerHTML = '<h2 id="plan-title">My Orlando trip plan</h2><pre id="plan-text"></pre>' +
          '<p class="micro">Saved only on this device (localStorage). No account, nothing sent anywhere.</p>' +
          '<div class="btn-row"><button class="btn btn-primary btn-small" type="button" id="plan-copy">Copy plan</button>' +
          '<button class="btn btn-ghost btn-small" type="button" id="plan-print">Print</button>' +
          '<button class="btn btn-ghost btn-small" type="button" id="plan-close">Close</button></div>';
        document.body.appendChild(dlg);
        dlg.querySelector('#plan-close').addEventListener('click', function () { dlg.close(); });
        dlg.querySelector('#plan-print').addEventListener('click', function () { window.print(); });
        dlg.querySelector('#plan-copy').addEventListener('click', function () {
          copyText(dlg.querySelector('#plan-text').textContent, 'Plan copied');
        });
      }
      dlg.querySelector('#plan-text').textContent = text;
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    }


    /* ---------- Round 3: search pass-through form ---------- */
    document.querySelectorAll('[data-search-form]').forEach(function (form) {
      var es = document.documentElement.lang === 'es';
      var pt = document.documentElement.lang === 'pt-BR';
      var L3 = function (en, esT, ptT) { return pt ? ptT : (es ? esT : en); };
      var q = function (sel) { return form.querySelector(sel); };
      var destSel = q('[data-search-destination]'), destText = q('[data-search-destination-text]'),
          ciEl = q('[data-search-checkin]'), coEl = q('[data-search-checkout]'),
          adEl = q('[data-search-adults]'), chEl = q('[data-search-children]'),
          bdEl = q('[data-search-bedrooms]'), poolEl = q('[data-search-pool]'),
          agesHost = q('[data-search-child-ages]'), agesList = q('[data-search-child-age-list]'),
          errEl = q('[data-search-error]'), outEl = q('[data-search-result]');
      /* Child-age selects (Vrbo counts children by age, not by count).
         State survives count changes so entered ages are preserved. */
      var childAgeState = []; /* [{age, defaulted}] */
      function ageLabel(i) {
        return L3('Child ' + (i + 1) + ' age', 'Edad del niño ' + (i + 1),
          'Idade da criança ' + (i + 1));
      }
      function renderChildAges() {
        if (!agesHost || !agesList) return;
        var count = Math.max(0, Math.min(10, Math.round(num(chEl ? chEl.value : 0)) || 0));
        while (childAgeState.length < count) childAgeState.push({ age: 10, defaulted: true });
        agesHost.hidden = count === 0;
        agesList.innerHTML = '';
        for (var i = 0; i < count; i++) {
          (function (idx) {
            var label = document.createElement('label');
            label.textContent = ageLabel(idx);
            var sel = document.createElement('select');
            sel.name = 'child_age_' + (idx + 1);
            sel.setAttribute('data-search-child-age', '');
            sel.setAttribute('aria-label', ageLabel(idx));
            for (var a = 0; a <= 17; a++) {
              var opt = document.createElement('option');
              opt.value = a; opt.textContent = a;
              if (a === childAgeState[idx].age) opt.selected = true;
              sel.appendChild(opt);
            }
            sel.addEventListener('change', function () {
              childAgeState[idx] = { age: Number(sel.value), defaulted: false };
            });
            label.appendChild(sel);
            agesList.appendChild(label);
          })(i);
        }
      }
      if (chEl) {
        chEl.addEventListener('input', renderChildAges);
        chEl.addEventListener('change', renderChildAges);
      }
      function defaults() {
        var now = new Date();
        var ci = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30);
        var co = new Date(ci.getFullYear(), ci.getMonth(), ci.getDate() + 5);
        return { checkin: isoDate(ci), checkout: isoDate(co), adults: 2, children: 0,
          childAges: [], childAgesDefaulted: false,
          bedrooms: 0, pool: false, preference: 'whole-home', destinationText: '' };
      }
      function apply(data) {
        if (!data) return;
        if (data.destination && destSel) {
          var found = false;
          Array.prototype.forEach.call(destSel.options, function (o) { if (o.value === data.destination) found = true; });
          if (found) destSel.value = data.destination;
          else if (destText && !data.destinationText) destText.value = data.destination;
        }
        if (destText && data.destinationText) destText.value = data.destinationText;
        if (ciEl && data.checkin) ciEl.value = data.checkin;
        if (coEl && data.checkout) coEl.value = data.checkout;
        if (adEl && data.adults != null) adEl.value = data.adults;
        if (chEl && data.children != null) chEl.value = data.children;
        if (bdEl && data.bedrooms != null) bdEl.value = data.bedrooms;
        if (poolEl) poolEl.checked = !!data.pool;
        if (data.childAges != null) {
          var rawAges = Array.isArray(data.childAges) ? data.childAges
            : String(data.childAges).split(',');
          childAgeState = rawAges.filter(function (x) { return String(x).trim() !== ''; })
            .map(function (x) {
              var n = Number(x);
              return { age: (Number.isInteger(n) && n >= 0 && n <= 17) ? n : 10,
                defaulted: !!data.childAgesDefaulted };
            });
        }
        renderChildAges();
        if (data.preference) {
          var r = form.querySelector('input[name="preference"][value="' + data.preference + '"]');
          if (r) r.checked = true;
        }
      }
      function collect() {
        var pref = form.querySelector('input[name="preference"]:checked');
        var count = Math.max(0, Math.min(10, Math.round(num(chEl ? chEl.value : 0)) || 0));
        var ages = childAgeState.slice(0, count);
        return { destination: destSel ? destSel.value : '',
          destinationText: destText ? destText.value.trim() : '',
          checkin: ciEl ? ciEl.value : '', checkout: coEl ? coEl.value : '',
          adults: adEl ? adEl.value : 2, children: chEl ? chEl.value : 0,
          childAges: ages.map(function (x) { return x.age; }),
          childAgesDefaulted: ages.some(function (x) { return x.defaulted; }),
          bedrooms: bdEl ? bdEl.value : 0, pool: poolEl ? poolEl.checked : false,
          preference: pref ? pref.value : 'either' };
      }
      var ERR = pt ? {
        'destination': 'Escolha ou digite um destino.', 'checkin': 'Escolha uma data de chegada válida.',
        'checkout': 'Escolha uma data de saída válida.', 'checkout-after-checkin': 'A saída deve ser depois da chegada.',
        'checkin-past': 'A chegada não pode ser no passado.', 'adults': 'Adultos: entre 1 e 16.',
        'children': 'Crianças: entre 0 e 10.', 'child-ages': 'Idade de cada criança: entre 0 e 17.', 'guests-max': 'Máximo de 20 hóspedes no total.', 'bedrooms': 'Quartos: entre 0 e 10.'
      } : es ? {
        'destination': 'Elige o escribe un destino.', 'checkin': 'Elige una fecha de llegada válida.',
        'checkout': 'Elige una fecha de salida válida.', 'checkout-after-checkin': 'La salida debe ser después de la llegada.',
        'checkin-past': 'La llegada no puede ser en el pasado.', 'adults': 'Adultos: entre 1 y 16.',
        'children': 'Niños: entre 0 y 10.', 'child-ages': 'Edad de cada niño: entre 0 y 17.', 'guests-max': 'Máximo 20 huéspedes en total.', 'bedrooms': 'Dormitorios: entre 0 y 10.'
      } : {
        'destination': 'Choose or type a destination.', 'checkin': 'Choose a valid check-in date.',
        'checkout': 'Choose a valid check-out date.', 'checkout-after-checkin': 'Check-out must be after check-in.',
        'checkin-past': 'Check-in cannot be in the past.', 'adults': 'Adults: between 1 and 16.',
        'children': 'Children: between 0 and 10.', 'child-ages': 'Each child age: between 0 and 17.', 'guests-max': 'Maximum 20 guests in total.', 'bedrooms': 'Bedrooms: between 0 and 10.'
      };
      function render(data) {
        var res = buildSearchUrls(data, { templates: window.AFFILIATE_SEARCH_TEMPLATES || {},
          links: window.AFFILIATE_LINKS || {} });
        if (!res.ok) {
          if (errEl) {
            errEl.textContent = res.errors.map(function (e) { return ERR[e] || e; }).join(' ');
            errEl.hidden = false;
          }
          if (outEl) outEl.innerHTML = '';
          return false;
        }
        if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
        if (!outEl) return true;
        var rec = function (k) { return res.recommended === k
          ? '<span class="rec">' + L3('Recommended for you','Recomendado para ti','Recomendado para você') + '</span>' : ''; };
        var agesLine = res.children > 0
          ? '<p class="micro">' + L3('Child ages sent to Vrbo: ', 'Edades enviadas a Vrbo: ',
              'Idades enviadas ao Vrbo: ') + escapeHtml(res.childAges.join(', ')) + '.' +
            (res.childAgesDefaulted
              ? ' ' + L3('Adjust exact ages on Vrbo if needed.',
                  'Ajusta las edades exactas en Vrbo si hace falta.',
                  'Ajuste as idades exatas no Vrbo, se necessário.')
              : '') + '</p>' : '';
        var filt = res.filters.length
          ? '<p class="micro">' + L3('Filters to set on the results page: ','Filtros para activar en la página de resultados: ','Filtros para ativar na página de resultados: ') +
            escapeHtml(res.filters.join(', ')) + '.</p>' : '';
        outEl.innerHTML = '<div class="search-summary"><p><strong>' +
          escapeHtml(res.destination) + '</strong> · ' + escapeHtml(res.checkin) + ' → ' +
          escapeHtml(res.checkout) + ' · ' + res.adults + L3(' adults',' adultos',' adultos') +
          (res.children ? ' · ' + res.children + L3(' children',' niños',' crianças') : '') + '</p>' + agesLine + filt +
          '<div class="btn-row">' +
          '<a class="btn btn-primary" data-aff="vrbo" data-search-result href="' + escapeHtml(res.vrbo) +
            '" rel="sponsored nofollow noopener" target="_blank">' + rec('vrbo') +
            L3('Search Vrbo with these dates ↗','Buscar en Vrbo con estas fechas ↗','Buscar no Vrbo com estas datas ↗') + '</a> ' +
          '<a class="btn btn-teal" data-aff="booking" data-search-result href="' + escapeHtml(res.booking) +
            '" rel="sponsored nofollow noopener" target="_blank">' + rec('booking') +
            L3('Search Booking.com with these dates ↗','Buscar en Booking.com con estas fechas ↗','Buscar no Booking.com com estas datas ↗') + '</a></div>' +
          '<div class="btn-row">' +
          '<button class="btn btn-ghost btn-small" type="button" data-copy-search="vrbo">' + L3('Copy Vrbo link','Copiar enlace Vrbo','Copiar link do Vrbo') + '</button>' +
          '<button class="btn btn-ghost btn-small" type="button" data-copy-search="booking">' + L3('Copy Booking.com link','Copiar enlace Booking.com','Copiar link do Booking.com') + '</button></div>' +
          '<p class="micro">' + L3('Affiliate links — we may earn a commission at no extra cost to you.','Enlaces de afiliado — podemos ganar una comisión sin coste extra para ti.','Links de afiliado — podemos ganhar uma comissão sem custo extra para você.') + '</p></div>';
        outEl.querySelectorAll('[data-copy-search]').forEach(function (b) {
          b.addEventListener('click', function () {
            var url = b.getAttribute('data-copy-search') === 'vrbo' ? res.vrbo : res.booking;
            copyText(url, L3('Search link copied','Enlace copiado','Link copiado'));
          });
        });
        return true;
      }
      /* restore: query params (SearchAction / GET fallback) > saved > defaults */
      var params = new URLSearchParams(window.location.search);
      var fromQuery = null;
      if (params.has('destination') || params.has('checkin')) {
        var queryAges = params.get('child_ages') || params.get('childAges') || '';
        if (!queryAges) {
          var parts = [];
          for (var qi = 1; qi <= 10; qi++) {
            var qv = params.get('child_age_' + qi);
            if (qv == null) break;
            parts.push(qv);
          }
          queryAges = parts.join(',');
        }
        fromQuery = { destination: params.get('destination') || '',
          destinationText: params.get('destination_text') || '',
          checkin: params.get('checkin') || '', checkout: params.get('checkout') || '',
          adults: params.get('adults') || 2, children: params.get('children') || 0,
          childAges: queryAges ? queryAges.split(',') : [],
          bedrooms: params.get('bedrooms') || 0, pool: params.get('pool') === '1',
          preference: params.get('preference') || 'whole-home' };
      }
      var savedSearch = null;
      try { savedSearch = JSON.parse(read('search') || 'null'); } catch (e) { savedSearch = null; }
      apply(defaults());
      if (savedSearch) {
        /* Expired saved dates would greet returning visitors with an
           error; roll them forward to the computed defaults instead. */
        var savedCi = parseIsoDate(savedSearch.checkin);
        var today0 = new Date(); today0 = new Date(today0.getFullYear(), today0.getMonth(), today0.getDate());
        if (!savedCi || savedCi < today0) {
          var dfl = defaults();
          savedSearch.checkin = dfl.checkin; savedSearch.checkout = dfl.checkout;
        }
        apply(savedSearch);
      }
      if (fromQuery) { apply(fromQuery); render(collect()); }
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var data = collect();
        if (render(data)) {
          store('search', JSON.stringify(data));
          showToast(L3('Your search links are ready','Enlaces de búsqueda listos','Seus links de busca estão prontos'));
        }
      });
      var clearBtn = q('[data-search-clear]');
      if (clearBtn) clearBtn.addEventListener('click', function () {
        try { localStorage.removeItem(LS_PREFIX + 'search'); } catch (e) {}
        childAgeState = [];
        if (destText) destText.value = '';
        apply(defaults());
        if (outEl) outEl.innerHTML = '';
        if (errEl) errEl.hidden = true;
        showToast(L3('Search cleared','Búsqueda borrada','Busca apagada'));
      });
    });

    /* ---------- Round 3: articles hub search/filter ---------- */
    var articleSearch = document.getElementById('article-search');
    if (articleSearch) {
      var cards = Array.prototype.slice.call(document.querySelectorAll('[data-article]'));
      var activeArticleTopic = '';
      var articleCount = document.getElementById('article-count');
      var articleEmpty = document.getElementById('article-empty');
      function paintArticles() {
        var visible = filterArticles(articleSearch.value, activeArticleTopic);
        var shown = 0;
        cards.forEach(function (c) {
          var show = visible.indexOf(c.getAttribute('data-article')) >= 0;
          c.hidden = !show; if (show) shown++;
        });
        if (articleCount) articleCount.textContent = shown + ' of ' + cards.length + ' articles shown';
        if (articleEmpty) articleEmpty.hidden = shown !== 0;
      }
      articleSearch.addEventListener('input', paintArticles);
      document.querySelectorAll('[data-article-topic]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          activeArticleTopic = chip.getAttribute('data-article-topic');
          document.querySelectorAll('[data-article-topic]').forEach(function (c) {
            c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
          });
          paintArticles();
        });
      });
      paintArticles();
    }


    /* ---------- Round 4: Vrbo vs Booking.com decision tool ---------- */
    document.querySelectorAll('[data-decision-form]').forEach(function (form) {
      var out = form.querySelector('[data-decision-result]');
      if (!out) return;
      var REASONS = {
        'large-group': 'a group of five or more spreads one whole-home bill',
        'small-group': 'a small group rarely needs a whole house',
        'mid-group': 'a mid-size group can work either way — compare totals',
        'many-bedrooms': 'three or more bedrooms with doors favour a house',
        'few-bedrooms': 'one bedroom or less suits a hotel room or condo',
        'multiple-bathrooms': 'two or more bathrooms are easier in a house',
        'private-pool': 'a private pool points to a whole home',
        'kitchen-laundry': 'a full kitchen and laundry favour a house',
        'longer-stay': 'four-plus nights spread the cleaning fee',
        'short-stay': 'a one-to-two-night stay makes cleaning fees heavy',
        'hotel-services': 'daily housekeeping/front-desk services favour a hotel'
      };
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        function v(name) { var el = form.querySelector('[name="' + name + '"]'); return el ? el.value : ''; }
        function c(name) { var el = form.querySelector('[name="' + name + '"]'); return !!(el && el.checked); }
        var r = decideRoute({ groupSize: v('d-group'), bedrooms: v('d-bedrooms'),
          bathrooms: v('d-bathrooms'), nights: v('d-nights'), pool: c('d-pool'),
          kitchen: c('d-kitchen'), hotelServices: c('d-services') });
        var saved = null;
        try { saved = JSON.parse(read('search') || 'null'); } catch (e) {}
        var urls = null;
        if (saved && saved.checkin && saved.checkout) {
          var built = buildSearchUrls(saved, { templates: window.AFFILIATE_SEARCH_TEMPLATES || {},
            links: window.AFFILIATE_LINKS || {} });
          if (built.ok) urls = built;
        }
        var fb = window.AFFILIATE_FALLBACKS || {};
        var vrboUrl = urls ? urls.vrbo : (links.vrbo || fb.vrbo || 'https://www.vrbo.com/');
        var bookingUrl = urls ? urls.booking : (links.booking || fb.booking || 'https://www.booking.com/');
        var head = r.route === 'vrbo' ? 'Start with a whole home on Vrbo'
          : r.route === 'booking' ? 'Start with Booking.com (hotel, condo, or aparthotel)'
          : 'It is close — compare the all-in total on both';
        out.innerHTML = '<div class="search-summary"><p><strong>' + head + '</strong> ' +
          '(Vrbo ' + r.vrboScore + ' · Booking.com ' + r.bookingScore + ')</p><ul class="tick">' +
          r.reasons.map(function (k) { return '<li>' + escapeHtml(REASONS[k] || k) + '</li>'; }).join('') +
          '</ul><div class="btn-row">' +
          '<a class="btn btn-primary" data-aff="vrbo" data-search-result href="' + escapeHtml(vrboUrl) +
          '" rel="sponsored nofollow noopener" target="_blank">Search Vrbo' + (urls ? ' with your saved dates' : '') + ' ↗</a>' +
          '<a class="btn btn-teal" data-aff="booking" data-search-result href="' + escapeHtml(bookingUrl) +
          '" rel="sponsored nofollow noopener" target="_blank">Search Booking.com' + (urls ? ' with your saved dates' : '') + ' ↗</a></div>' +
          '<p class="micro">Affiliate links — we may earn a commission at no extra cost to you.' +
          (urls ? ' Dates come from your saved search on this device.' : ' Tip: run the search form first and these buttons will carry your dates.') +
          '</p></div>';
      });
    });

    /* ---------- Round 4: budget planner ---------- */
    var bpForm = document.getElementById('budget-planner');
    if (bpForm) {
      var BP_IDS = ['bp-lodging','bp-tickets','bp-food','bp-transport','bp-extras','bp-people','bp-days'];
      var BP_COLORS = ['#0e7c86','#e76f51','#e9c46a','#2d6a4f','#7b5ea7'];
      function bpVal(id) { var el = document.getElementById(id); return el ? el.value : 0; }
      function bpPlan() {
        return budgetPlan({ lodging: bpVal('bp-lodging'), tickets: bpVal('bp-tickets'),
          food: bpVal('bp-food'), transport: bpVal('bp-transport'), extras: bpVal('bp-extras'),
          people: bpVal('bp-people'), days: bpVal('bp-days') });
      }
      function paintBudget() {
        var plan = bpPlan();
        BP_IDS.forEach(function (id) { store('budget-' + id, bpVal(id)); });
        var totalEl = document.getElementById('bp-total');
        if (totalEl) totalEl.textContent = fmtMoney(plan.total);
        setText('bp-per-person', fmtMoney(plan.perPerson));
        setText('bp-per-day', fmtMoney(plan.perDay));
        setText('bp-per-person-day', fmtMoney(plan.perPersonPerDay));
        var tbody = document.getElementById('bp-table-body');
        if (tbody) tbody.innerHTML = plan.rows.map(function (r, i) {
          return '<tr><th scope="row"><span class="bp-dot" style="background:' + BP_COLORS[i] +
            '" aria-hidden="true"></span>' + r.label + '</th><td>' + fmtMoney(r.amount) +
            '</td><td>' + r.pct.toFixed(1) + '%</td></tr>';
        }).join('');
        var donut = document.getElementById('bp-donut');
        if (donut) {
          var C = 2 * Math.PI * 52, offset = 0, segs = '';
          plan.rows.forEach(function (r, i) {
            var len = plan.total > 0 ? r.amount / plan.total * C : 0;
            segs += '<circle cx="70" cy="70" r="52" fill="none" stroke="' + BP_COLORS[i] +
              '" stroke-width="22" stroke-dasharray="' + len.toFixed(1) + ' ' + (C - len).toFixed(1) +
              '" stroke-dashoffset="' + (-offset).toFixed(1) + '"/>';
            offset += len;
          });
          donut.innerHTML = '<svg viewBox="0 0 140 140" role="img" aria-label="Budget breakdown chart. ' +
            escapeHtml(plan.rows.map(function (r) { return r.label + ' ' + r.pct.toFixed(0) + '%'; }).join(', ')) +
            '. Full numbers are in the table beside the chart.">' +
            '<circle cx="70" cy="70" r="52" fill="none" stroke="var(--surface2)" stroke-width="22"/>' +
            '<g transform="rotate(-90 70 70)">' + segs + '</g>' +
            '<text x="70" y="66" text-anchor="middle" class="bp-center">' + escapeHtml(fmtMoney(plan.total)) + '</text>' +
            '<text x="70" y="86" text-anchor="middle" class="bp-center-sub">total</text></svg>';
        }
        return plan;
      }
      BP_IDS.forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        var savedBp = read('budget-' + id);
        if (savedBp !== null && savedBp !== '') el.value = savedBp;
        el.addEventListener('input', paintBudget);
      });
      var useTrip = document.getElementById('bp-use-trip');
      if (useTrip) useTrip.addEventListener('click', function () {
        var lodgingEl = document.getElementById('bp-lodging');
        if (lastTrip && lastTrip.total > 0 && lodgingEl) {
          lodgingEl.value = Math.round(lastTrip.total);
          paintBudget(); showToast('Lodging total copied from the trip-cost estimator');
        } else showToast('Run the trip-cost estimator first');
      });
      var bpCopy = document.getElementById('bp-copy');
      if (bpCopy) bpCopy.addEventListener('click', function () {
        var plan = bpPlan();
        var text = 'Orlando trip budget: ' + fmtMoney(plan.total) + ' total (' +
          fmtMoney(plan.perPerson) + ' per person, ' + fmtMoney(plan.perPersonPerDay) +
          ' per person per day). ' + plan.rows.map(function (r) {
            return r.label + ' ' + fmtMoney(r.amount); }).join(' · ') +
          '. Planned at orlandovacationshome.com/calculators.html — your own numbers, confirm live prices on the platforms.';
        copyText(text, 'Budget summary copied');
      });
      var bpPrint = document.getElementById('bp-print');
      if (bpPrint) bpPrint.addEventListener('click', function () { window.print(); });
      paintBudget();
    }

    /* ---------- Round 4: owner dashboard slots (owner.html only) ---------- */
    var slotList = document.getElementById('owner-slots');
    if (slotList) {
      var reg = window.AFFILIATE_LINKS || {}, tpl = window.AFFILIATE_SEARCH_TEMPLATES || {};
      var rows = Object.keys(reg).map(function (k) {
        return { key: 'AFFILIATE_LINKS.' + k, value: reg[k] };
      }).concat(Object.keys(tpl).map(function (k) {
        return { key: 'AFFILIATE_SEARCH_TEMPLATES.' + k, value: tpl[k] };
      })).concat([{ key: 'SITE_CONFIG.analyticsId',
        value: (window.SITE_CONFIG || {}).analyticsId || '' }]);
      slotList.innerHTML = rows.map(function (r) {
        var set = !!(r.value && String(r.value).trim());
        return '<tr><th scope="row"><code>' + escapeHtml(r.key) + '</code></th><td>' +
          (set ? '<strong>Set</strong> · ' + escapeHtml(maskUrl(r.value)) : 'Empty — fallback in use') +
          '</td></tr>';
      }).join('');
    }

    /* ---------- Round 4: analytics consent gate (dormant, tracker-free) ---------- */
    (function analyticsGate() {
      var cfg = window.SITE_CONFIG || {};
      if (!cfg.analyticsId || !String(cfg.analyticsId).trim()) return; /* empty = load nothing, show nothing */
      var consent = read('analytics-consent');
      if (analyticsAllowed(cfg, consent)) {
        /* Activation hook: owner adds the chosen provider snippet here ONLY
           after setting analyticsId + updating privacy.html. No tracker URL
           is invented or loaded by default. */
        document.documentElement.setAttribute('data-analytics', 'allowed');
        return;
      }
      if (consent === 'denied') return;
      var banner = document.createElement('div');
      banner.className = 'consent-banner';
      banner.setAttribute('role', 'region');
      banner.setAttribute('aria-label', 'Analytics consent');
      banner.innerHTML = '<p>We would like to use privacy-respecting analytics to ' +
        'improve this guide. Nothing loads unless you accept. See <a href="' +
        (window.location.pathname.indexOf('/pt/') >= 0 || /\/(areas|articles)\//.test(window.location.pathname) ? '../' : '') +
        'privacy.html">Privacy</a>.</p><div class="btn-row">' +
        '<button class="btn btn-primary btn-small" type="button" data-consent="granted">Accept analytics</button>' +
        '<button class="btn btn-ghost btn-small" type="button" data-consent="denied">Decline</button></div>';
      document.body.appendChild(banner);
      banner.querySelectorAll('[data-consent]').forEach(function (b) {
        b.addEventListener('click', function () {
          store('analytics-consent', b.getAttribute('data-consent'));
          banner.remove();
          if (analyticsAllowed(cfg, b.getAttribute('data-consent')))
            document.documentElement.setAttribute('data-analytics', 'allowed');
        });
      });
    })();

    /* ---------- PWA: install prompt + iOS fallback ---------- */
    var deferredPrompt = null;
    var installBtns = document.querySelectorAll('[data-install]');
    var isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    var isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    var dismissedAt = parseInt(read('install-dismissed') || '0', 10);
    var dismissFresh = dismissedAt && (Date.now() - dismissedAt) < 30 * 24 * 3600 * 1000;
    function showInstallBtns() {
      if (isStandalone || dismissFresh) return;
      installBtns.forEach(function (b) { b.hidden = false; });
    }
    window.addEventListener('beforeinstallprompt', function (ev) {
      ev.preventDefault(); deferredPrompt = ev; showInstallBtns();
    });
    window.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      installBtns.forEach(function (b) { b.hidden = true; });
      showToast(document.documentElement.lang === 'pt-BR' ? 'App instalado' : document.documentElement.lang === 'es' ? 'App instalada' : 'App installed');
    });
    /* Always offer install (unless standalone/dismissed): Chrome's
       beforeinstallprompt is engagement-gated and may never fire on a
       first visit; the click handler falls back to menu instructions. */
    showInstallBtns();
    installBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          deferredPrompt.userChoice.then(function (choice) {
            if (choice.outcome !== 'accepted') store('install-dismissed', String(Date.now()));
            deferredPrompt = null;
          });
        } else if (isIOS) {
          var es = document.documentElement.lang === 'es';
          var pt = document.documentElement.lang === 'pt-BR';
          var old = document.getElementById('install-dialog');
          if (old) old.remove();
          var dlg = document.createElement('dialog');
          dlg.id = 'install-dialog';
          dlg.className = 'plan-modal';
          dlg.setAttribute('aria-labelledby', 'install-dialog-title');
          dlg.innerHTML = '<h2 id="install-dialog-title">' + (pt ? 'Instalar o app' : es ? 'Instalar la app' : 'Install the app') + '</h2><p>' +
            (pt ? 'No Safari: toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.'
                : es ? 'En Safari: toca <strong>Compartir</strong> y luego <strong>Añadir a pantalla de inicio</strong>.'
                : 'In Safari: tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.') +
            '</p><div class="btn-row"><button class="btn btn-primary btn-small" type="button">OK</button></div>';
          document.body.appendChild(dlg);
          dlg.querySelector('button').addEventListener('click', function () {
            store('install-dismissed', String(Date.now())); dlg.close(); dlg.remove();
          });
          if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
        } else {
          showToast(document.documentElement.lang === 'pt-BR'
            ? 'Use o menu do navegador: Instalar app / Adicionar à tela inicial'
            : document.documentElement.lang === 'es'
            ? 'Usa el menú del navegador: Instalar app / Añadir a pantalla de inicio'
            : 'Use your browser menu: Install app / Add to Home Screen');
        }
      });
    });

    /* ---------- PWA: service worker (network-first shell) ---------- */
    if (!window.__OVH_PREVIEW__ && 'serviceWorker' in navigator &&
        (window.location.protocol === 'https:' || window.location.hostname === 'localhost' ||
         window.location.hostname === '127.0.0.1')) {
      var refreshing = false;
      var hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        /* First install claims the page too — reloading then races the
           user's first navigation and wipes form state. Only reload
           when an existing controller is replaced (real update). */
        if (!hadController || refreshing) return;
        refreshing = true; window.location.reload();
      });
      navigator.serviceWorker.register((function(){var s=document.querySelector('script[src$="assets/app.js"]');return s?s.getAttribute('src').replace('assets/app.js','sw.js'):'sw.js';})()).then(function (reg) {
        reg.addEventListener('updatefound', function () {
          var worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', function () {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              showToast(document.documentElement.lang === 'pt-BR'
                ? 'Atualização pronta — toque para atualizar'
                : document.documentElement.lang === 'es'
                ? 'Actualización lista — toca para actualizar'
                : 'Update ready — tap to refresh');
              var toast = document.querySelector('.toast');
              if (toast) {
                toast.style.cursor = 'pointer';
                toast.onclick = function () {
                  if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                };
              }
            }
          });
        });
      }).catch(function () { /* offline support is progressive enhancement */ });
    }
    /* ---------- Round 5: share buttons (sticky CTA removed in visual fix pass) ---------- */
    document.querySelectorAll('[data-share="native"]').forEach(function (b) {
      if (navigator.share) b.hidden = false;
    });
    document.querySelectorAll('[data-share]').forEach(function (el) {
      el.addEventListener('click', function () {
        var kind = el.getAttribute('data-share');
        var url = el.getAttribute('data-share-url') || location.href;
        var text = el.getAttribute('data-share-text') || document.title;
        var links = buildShareLinks(text, url);
        if (kind === 'copy') {
          copyText(links.copyText, 'Link copied — share it with your group');
        } else if (kind === 'native' && navigator.share) {
          navigator.share({ title: document.title, text: text, url: url }).catch(function () {});
        }
      });
    });

  });
})();

/* VoiceFlow chat widget loader (2026-12-18) */
(function(){if(window.__vfChatLoader)return;window.__vfChatLoader=true;var s=document.createElement("script");s.src="/assets/chat-widget.js?v=1";s.defer=true;(document.body||document.documentElement).appendChild(s);})();
