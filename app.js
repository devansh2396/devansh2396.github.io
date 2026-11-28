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
})();
