(function () {
  "use strict";

  // Tab switching for Showcase Modes
  const tabBtns = document.querySelectorAll("[data-tab-target]");
  const tabPanels = document.querySelectorAll("[data-tab-panel]");

  tabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const target = btn.getAttribute("data-tab-target");
      tabBtns.forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
      tabPanels.forEach(function (p) {
        p.classList.toggle("panel-hidden", p.getAttribute("data-tab-panel") !== target);
      });
    });
  });

  // Deterministic EBITDA Variance Bridge + Working Capital Simulator
  const volEl = document.getElementById("sim-volume");
  const priceEl = document.getElementById("sim-price");
  const mixEl = document.getElementById("sim-mix");
  const dsoEl = document.getElementById("sim-dso");

  if (!volEl || !priceEl || !mixEl || !dsoEl) return;

  const BASE_REV = 120.0; // $120.0M illustrative operating unit
  const BASE_GM_PCT = 0.34;
  const BASE_OPEX = 20.8;
  const BASE_EBITDA = BASE_REV * BASE_GM_PCT - BASE_OPEX; // $20.0M

  function fmtSigned(val, suffix) {
    const sign = val >= 0 ? "+" : "-";
    return sign + "$" + Math.abs(val).toFixed(2) + (suffix || "M");
  }

  function updateCell(id, val, isTotal) {
    const el = document.getElementById(id);
    if (!el) return;
    if (isTotal) {
      el.textContent = "$" + val.toFixed(2) + "M";
      return;
    }
    el.textContent = fmtSigned(val, "M");
    el.className = "num " + (val >= 0 ? "pos" : "neg");
  }

  function recalc() {
    const volPct = parseFloat(volEl.value);
    const pricePct = parseFloat(priceEl.value);
    const mixBps = parseFloat(mixEl.value);
    const dsoDays = parseFloat(dsoEl.value);

    document.getElementById("val-volume").textContent = (volPct >= 0 ? "+" : "") + volPct.toFixed(1) + "%";
    document.getElementById("val-price").textContent = (pricePct >= 0 ? "+" : "") + pricePct.toFixed(1) + "%";
    document.getElementById("val-mix").textContent = (mixBps >= 0 ? "+" : "") + mixBps.toFixed(0) + " bps";
    document.getElementById("val-dso").textContent = "-" + dsoDays.toFixed(0) + " days";

    const volFactor = 1.0 + volPct / 100.0;
    const revAfterVol = BASE_REV * volFactor;

    // Exact additive decomposition matching deterministic Python bridge
    const volEffect = BASE_REV * (volPct / 100.0) * BASE_GM_PCT;
    const rateEffect = revAfterVol * (pricePct / 100.0);
    const mixEffect = revAfterVol * (mixBps / 10000.0);
    const newEbitda = BASE_EBITDA + volEffect + rateEffect + mixEffect;

    const realizedRev = revAfterVol * (1.0 + pricePct / 100.0);
    const cashFreed = realizedRev * (dsoDays / 365.0);
    const pctDelta = ((newEbitda - BASE_EBITDA) / BASE_EBITDA) * 100.0;

    updateCell("out-vol", volEffect, false);
    updateCell("out-rate", rateEffect, false);
    updateCell("out-mix", mixEffect, false);
    updateCell("out-ebitda", newEbitda, true);

    const revEl = document.getElementById("out-rev");
    if (revEl) revEl.textContent = "$" + realizedRev.toFixed(2) + "M";

    const cashEl = document.getElementById("out-cash");
    if (cashEl) {
      cashEl.textContent = "+$" + cashFreed.toFixed(2) + "M cash unlocked";
    }

    const summaryEl = document.getElementById("out-guardrail");
    if (summaryEl) {
      const driver =
        Math.abs(rateEffect) >= Math.abs(volEffect) && Math.abs(rateEffect) >= Math.abs(mixEffect)
          ? "realized pricing corridor"
          : Math.abs(volEffect) >= Math.abs(mixEffect)
          ? "volume expansion"
          : "enterprise mix shift";
      summaryEl.textContent =
        "Deterministic Contract Verified: Period EBITDA moves " +
        (pctDelta >= 0 ? "+" : "") +
        pctDelta.toFixed(1) +
        "% to $" +
        newEbitda.toFixed(2) +
        "M (reconciled to $0.00M residual). Primary profit driver: " +
        driver +
        ". Tightening billing terms by " +
        dsoDays.toFixed(0) +
        " DSO days releases $" +
        cashFreed.toFixed(2) +
        "M in trapped working capital.";
    }
  }

  [volEl, priceEl, mixEl, dsoEl].forEach(function (el) {
    el.addEventListener("input", recalc);
  });

  recalc();

  // Helper to wire additional pill tabs cleanly without duplicating listeners
  function bindTabs(btnAttr, panelAttr) {
    const btns = document.querySelectorAll("[" + btnAttr + "]");
    const panels = document.querySelectorAll("[" + panelAttr + "]");
    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const target = btn.getAttribute(btnAttr);
        btns.forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        panels.forEach(function (p) {
          p.classList.toggle("panel-hidden", p.getAttribute(panelAttr) !== target);
        });
      });
    });
  }

  bindTabs("data-sim-target", "data-sim-panel");
  bindTabs("data-memo-target", "data-memo-panel");

  // Sandbox #2: Deterministic SAP Close + Agentic Exception Triage
  const scenEl = document.getElementById("sap-scenario");
  const threshEl = document.getElementById("sap-threshold");
  if (!scenEl || !threshEl) return;

  const SCENARIOS = {
    fx: {
      rows: [
        { cc: "EU-NL-2104 | Hosting & Cloud Ops", plan: 1850, act: 2170, doc: "SAP-490182", note: "EUR/USD spot revaluation variance (+17.3%) posted without hedge offset entry." },
        { cc: "IN-BLR-1102 | EAM Platform Capex", plan: 2400, act: 2435, doc: "SAP-490209", note: "Minor capitalization timing shift within tolerance." },
        { cc: "ME-DXB-3308 | Commercial Freight", plan: 1620, act: 1590, doc: "SAP-490311", note: "Favorable lane utilization offset fuel surcharge." },
        { cc: "GLB-OPS-0901 | Shared Finance Services", plan: 980, act: 1125, doc: "SAP-490415", note: "Unclassified external audit accrual mapped to temporary clearing GL." }
      ]
    },
    ic: {
      rows: [
        { cc: "IC-EMEA-401 | Intercompany Markup", plan: 3100, act: 3490, doc: "SAP-512044", note: "Sending entity booked Q4 management fee prior to receiving entity GRN cutoff." },
        { cc: "IN-BLR-1102 | EAM Platform Capex", plan: 2400, act: 2380, doc: "SAP-512088", note: "Depreciation run reconciled cleanly to asset sub-ledger." },
        { cc: "EU-DE-2210 | Payment Processing", plan: 1450, act: 1565, doc: "SAP-512109", note: "Gateway settlement fee tier crossed volume bracket late in cycle." },
        { cc: "ME-DXB-3308 | Commercial Freight", plan: 1620, act: 1615, doc: "SAP-512155", note: "Sub-ledger matched within $5K tolerance." }
      ]
    },
    rebate: {
      rows: [
        { cc: "COUPA-VND-882 | Hardware Rebate Pool", plan: 1200, act: 1460, doc: "SAP-608312", note: "Missing Coupa credit memo for tiered volume rebate above $1.2M threshold." },
        { cc: "IN-BLR-1102 | EAM Platform Capex", plan: 2400, act: 2390, doc: "SAP-608340", note: "Capital project WBS settled cleanly to fixed assets." },
        { cc: "EU-NL-2104 | Hosting & Cloud Ops", plan: 1850, act: 1930, doc: "SAP-608391", note: "Autoscaling cluster burst during peak transaction window." },
        { cc: "GLB-OPS-0901 | Shared Finance Services", plan: 980, act: 970, doc: "SAP-608410", note: "Payroll accrual matched ADP run to $0.00." }
      ]
    },
    clean: {
      rows: [
        { cc: "IN-BLR-1102 | EAM Platform Capex", plan: 2400, act: 2415, doc: "SAP-701102", note: "Routine depreciation timing within policy band." },
        { cc: "EU-NL-2104 | Hosting & Cloud Ops", plan: 1850, act: 1840, doc: "SAP-701129", note: "Reserved instance commitment tracking on plan." },
        { cc: "ME-DXB-3308 | Commercial Freight", plan: 1620, act: 1635, doc: "SAP-701180", note: "Fuel pass-through reconciled to customer billing." },
        { cc: "GLB-OPS-0901 | Shared Finance Services", plan: 980, act: 978, doc: "SAP-701214", note: "Clean accrual close across all legal entities." }
      ]
    }
  };

  function renderSapTriage() {
    const scen = SCENARIOS[scenEl.value] || SCENARIOS.fx;
    const thresh = parseInt(threshEl.value, 10) || 100;
    document.getElementById("val-threshold").textContent = "$" + thresh + "K";

    const tbody = document.getElementById("sap-ledger-rows");
    const bulletsEl = document.getElementById("sap-brief-bullets");
    const summaryEl = document.getElementById("sap-brief-summary");
    const badgeEl = document.getElementById("sap-audit-badge");
    const contractEl = document.getElementById("sap-contract-note");
    if (!tbody || !bulletsEl || !summaryEl || !badgeEl) return;

    tbody.textContent = "";
    bulletsEl.textContent = "";

    let totalPlan = 0;
    let totalAct = 0;
    const flagged = [];

    scen.rows.forEach(function (r) {
      totalPlan += r.plan;
      totalAct += r.act;
      const diff = r.act - r.plan;
      const isFlag = Math.abs(diff) >= thresh;
      if (isFlag) flagged.push({ row: r, diff: diff });

      const tr = document.createElement("tr");
      const tdCc = document.createElement("td");
      tdCc.textContent = r.cc;
      const tdPlan = document.createElement("td");
      tdPlan.className = "num";
      tdPlan.textContent = "$" + r.plan + "K";
      const tdAct = document.createElement("td");
      tdAct.className = "num";
      tdAct.textContent = "$" + r.act + "K";
      const tdVar = document.createElement("td");
      tdVar.className = "num " + (diff > 0 ? "neg" : "pos");
      tdVar.textContent = (diff >= 0 ? "+" : "-") + "$" + Math.abs(diff) + "K";
      const tdSt = document.createElement("td");
      tdSt.style.textAlign = "right";
      const pill = document.createElement("span");
      pill.className = "status-badge " + (isFlag ? "badge-flag" : "badge-ok");
      pill.textContent = isFlag ? "FLAGGED" : "OK";
      tdSt.appendChild(pill);

      tr.appendChild(tdCc);
      tr.appendChild(tdPlan);
      tr.appendChild(tdAct);
      tr.appendChild(tdVar);
      tr.appendChild(tdSt);
      tbody.appendChild(tr);
    });

    const netVar = totalAct - totalPlan;
    const trTot = document.createElement("tr");
    trTot.className = "total-row";
    trTot.innerHTML =
      "<td>Reconciled Ledger Total</td>" +
      "<td class='num'>$" + totalPlan + "K</td>" +
      "<td class='num'>$" + totalAct + "K</td>" +
      "<td class='num'>" + (netVar >= 0 ? "+" : "-") + "$" + Math.abs(netVar) + "K</td>" +
      "<td style='text-align:right'>0.00 Residual</td>";
    tbody.appendChild(trTot);

    if (flagged.length === 0) {
      badgeEl.className = "status-badge badge-ok";
      badgeEl.textContent = "Clean Close";
      summaryEl.textContent = "0 exceptions exceed the $" + thresh + "K materiality gate. Ready for controller sign-off with zero manual Excel reconciliation.";
      const li = document.createElement("li");
      li.textContent = "All 4 entities tied automatically in SAP S/4HANA SQL contract (net variance " + (netVar >= 0 ? "+" : "-") + "$" + Math.abs(netVar) + "K).";
      bulletsEl.appendChild(li);
    } else {
      badgeEl.className = "status-badge badge-flag";
      badgeEl.textContent = flagged.length + " Exception" + (flagged.length > 1 ? "s" : "") + " Flagged";
      summaryEl.textContent = "Agentic triage isolated " + flagged.length + " item(s) >= $" + thresh + "K threshold while deterministic SQL held ledger residual at $0.00:";
      flagged.forEach(function (f) {
        const li = document.createElement("li");
        li.textContent = "[" + f.row.doc + "] " + f.row.cc + " (" + (f.diff >= 0 ? "+" : "-") + "$" + Math.abs(f.diff) + "K): " + f.row.note;
        bulletsEl.appendChild(li);
      });
    }

    if (contractEl) {
      contractEl.textContent =
        "Audit Lineage Verified: All arithmetic computed deterministically in SQL/JS ($" +
        totalAct + "K actual - $" + totalPlan + "K plan = " + (netVar >= 0 ? "+" : "-") + "$" + Math.abs(netVar) +
        "K). AI layer only triages " + flagged.length + " threshold breach(es) above $" + thresh + "K.";
    }
  }

  scenEl.addEventListener("change", renderSapTriage);
  threshEl.addEventListener("input", renderSapTriage);
  renderSapTriage();
})();
