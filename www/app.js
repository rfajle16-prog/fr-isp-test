(() => {
  "use strict";

  const STORAGE_KEYS = {
    LANG: "fr_isp_lang",
    LOGO: "fr_isp_logo_data_url",
    PKG: "fr_isp_package_mbps",
    ISP: "fr_isp_manual_name",
    MODE: "fr_isp_server_mode",
  };

  const ENDPOINTS = {
    apac: {
      ping: "https://dynamodb.ap-southeast-1.amazonaws.com/",
      download: "https://speed.cloudflare.com/__down",
      upload: "https://speed.cloudflare.com/__up",
    },
    local: {
      ping: "/ping",
      download: "/download",
      upload: "/upload",
    },
  };

  const I18N = {
    bn: {
      subtitle: "নেটওয়ার্ক স্পিড ও ডায়াগনস্টিক",
      dhakaBadge: "ঢাকা",
      changeLogo: "লোগো পরিবর্তন করুন",
      serverModeLabel: "টেস্ট সার্ভার",
      modeApac: "APAC / Singapore (ফ্রি)",
      modeLocal: "Local Termux (server.py)",
      modeCustom: "কাস্টম URL",
      packageLabel: "প্যাকেজ (Mbps)",
      customPingLabel: "Ping URL",
      customDownLabel: "Download URL",
      customUpLabel: "Upload URL",
      startTest: "টেস্ট শুরু করুন",
      stopTest: "বাতিল",
      statusReady: "প্রস্তুত",
      statusPing: "পিং ও লস মাপা হচ্ছে...",
      statusDown: "ডাউনলোড মাপা হচ্ছে...",
      statusUp: "আপলোড মাপা হচ্ছে...",
      statusDone: "সম্পন্ন",
      statusAborted: "বাতিল হয়েছে",
      statusError: "ত্রুটি হয়েছে",
      downloadLabel: "ডাউনলোড",
      uploadLabel: "আপলোড",
      pingLabel: "পিং (Min / Avg)",
      jitterLabel: "জিটার",
      lossLabel: "পিং লস",
      packageCheckTitle: "প্যাকেজ ও লস চেক",
      packageCheckWait: "টেস্ট চালান।",
      diag1Title: "রাউটার",
      diag2Title: "লোকাল লাইন",
      diag3Title: "অনু (ONU)",
      diag4Title: "ব্যান্ডউইথ",
      tagPending: "--",
      tagMeasured: "Measured",
      tagInferred: "Inferred",
      diagWait: "টেস্টের পর দেখাবে",
      reportTitle: "শর্টকাট রিপোর্ট",
      detectIspBtn: "ISP খুঁজুন",
      detectingIsp: "খোঁজা হচ্ছে...",
      ispOverrideLabel: "ISP / ASN",
      repIsp: "ISP/ASN:",
      repDl: "ডাউনলোড:",
      repUl: "আপলোড:",
      repPingLoss: "পিং / লস:",
      repVerdictLabel: "ফলাফল:",
      verdictWait: "অপেক্ষমাণ",
      copyReport: "কপি রিপোর্ট",
      fullRefresh: "ফুল রিফ্রেশ",
      logoSaved: "লোগো সেভ হয়েছে।",
      copiedToast: "রিপোর্ট কপি হয়েছে!",
      copyFailedToast: "কপি করা যায়নি।",
      ispDetectedToast: "ISP পাওয়া গেছে।",
      ispFailedToast: "ISP পাওয়া যায়নি, নিজে লিখুন।",
      abortedToast: "টেস্ট বাতিল করা হয়েছে।",
    },
    en: {
      subtitle: "Network Speed & Diagnostics",
      dhakaBadge: "DHAKA",
      changeLogo: "Change Logo",
      serverModeLabel: "Test Server",
      modeApac: "APAC / Singapore (Free)",
      modeLocal: "Local Termux (server.py)",
      modeCustom: "Custom URLs",
      packageLabel: "Package (Mbps)",
      customPingLabel: "Ping URL",
      customDownLabel: "Download URL",
      customUpLabel: "Upload URL",
      startTest: "Start Test",
      stopTest: "Abort",
      statusReady: "Ready",
      statusPing: "Measuring Ping...",
      statusDown: "Measuring Download...",
      statusUp: "Measuring Upload...",
      statusDone: "Done",
      statusAborted: "Aborted",
      statusError: "Error",
      downloadLabel: "Download",
      uploadLabel: "Upload",
      pingLabel: "Ping (Min / Avg)",
      jitterLabel: "Jitter",
      lossLabel: "Ping Loss",
      packageCheckTitle: "Package / Loss Check",
      packageCheckWait: "Run test.",
      diag1Title: "Router",
      diag2Title: "Local Line",
      diag3Title: "ONU",
      diag4Title: "Bandwidth",
      tagPending: "--",
      tagMeasured: "Measured",
      tagInferred: "Inferred",
      diagWait: "Waiting for test",
      reportTitle: "Shortcut Report",
      detectIspBtn: "Detect ISP",
      detectingIsp: "Detecting...",
      ispOverrideLabel: "ISP / ASN",
      repIsp: "ISP/ASN:",
      repDl: "Download:",
      repUl: "Upload:",
      repPingLoss: "Ping / Loss:",
      repVerdictLabel: "Verdict:",
      verdictWait: "Pending",
      copyReport: "Copy Report",
      fullRefresh: "Full Refresh",
      logoSaved: "Logo saved.",
      copiedToast: "Report copied!",
      copyFailedToast: "Copy failed.",
      ispDetectedToast: "ISP detected.",
      ispFailedToast: "Auto-detect failed; type manually.",
      abortedToast: "Test aborted.",
    },
  };

  let currentLang = localStorage.getItem(STORAGE_KEYS.LANG) === "en" ? "en" : "bn";
  let activeController = null;
  let lastResult = null;
  let currentStatusKey = "statusReady";

  function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.add("hidden"), 2200);
  }

  function withNonce(url, extraParams = {}) {
    const sep = url.includes("?") ? "&" : "?";
    const nonce = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const pairs = Object.entries(extraParams)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .concat(`nc=${nonce}`);
    return `${url}${sep}${pairs.join("&")}`;
  }

  function resolveEndpoints() {
    const mode = document.getElementById("serverModeSelect").value;
    if (mode === "local") {
      const sameLocal =
        location.protocol.startsWith("http") &&
        (location.port === "8080" || location.hostname === "127.0.0.1");
      const base = sameLocal ? "" : "http://127.0.0.1:8080";
      return {
        mode,
        ping: base + ENDPOINTS.local.ping,
        download: base + ENDPOINTS.local.download,
        upload: base + ENDPOINTS.local.upload,
      };
    }
    if (mode === "custom") {
      return {
        mode,
        ping: document.getElementById("customPingUrl").value.trim() || ENDPOINTS.apac.ping,
        download: document.getElementById("customDownUrl").value.trim() || ENDPOINTS.apac.download,
        upload: document.getElementById("customUpUrl").value.trim() || ENDPOINTS.apac.upload,
      };
    }
    return { mode: "apac", ...ENDPOINTS.apac };
  }

  function setStatus(statusKey) {
    currentStatusKey = statusKey;
    document.getElementById("testStatusBadge").textContent = I18N[currentLang][statusKey] || statusKey;
  }

  function setGauge(arcId, valueId, mbps, maxScale = 120) {
    const val = Math.max(0, Number(mbps) || 0);
    document.getElementById(valueId).textContent = val.toFixed(1);
    const pct = Math.min(1, val / Math.max(20, maxScale));
    document.getElementById(arcId).style.strokeDashoffset = (220 * (1 - pct)).toFixed(1);
  }

  function getDhakaFormatted() {
    const now = new Date();
    const locale = currentLang === "bn" ? "bn-BD" : "en-GB";
    return {
      timeStr: new Intl.DateTimeFormat(locale, {
        timeZone: "Asia/Dhaka",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(now),
      dateStr: new Intl.DateTimeFormat(locale, {
        timeZone: "Asia/Dhaka",
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(now),
    };
  }

  function updateDhakaClock() {
    const { timeStr, dateStr } = getDhakaFormatted();
    document.getElementById("dhakaTimeValue").textContent = timeStr;
    document.getElementById("dhakaDateValue").textContent = dateStr;
  }

  function loadBrandLogo() {
    const img = document.getElementById("brandLogoImg");
    const fallback = document.getElementById("brandLogoFallback");
    const uploadBtn = document.getElementById("logoUploadBtn");
    const fileInput = document.getElementById("logoFileInput");

    const showImg = (src) => {
      img.src = src;
      img.classList.remove("hidden");
      fallback.classList.add("hidden");
    };
    const showFallback = () => {
      img.classList.add("hidden");
      fallback.classList.remove("hidden");
    };
    const tryPaths = (paths, idx = 0) => {
      if (idx >= paths.length) return showFallback();
      const probe = new Image();
      probe.onload = () => showImg(paths[idx]);
      probe.onerror = () => tryPaths(paths, idx + 1);
      probe.src = paths[idx];
    };

    uploadBtn.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          try { localStorage.setItem(STORAGE_KEYS.LOGO, reader.result); } catch (_) {}
          showImg(reader.result);
          showToast(I18N[currentLang].logoSaved);
        }
      };
      reader.readAsDataURL(file);
    });

    const saved = localStorage.getItem(STORAGE_KEYS.LOGO);
    if (saved && saved.startsWith("data:image/")) showImg(saved);
    else tryPaths(["./assets/fr-isp-test.png", "./fr-isp-test.png"]);
  }

  async function fetchIspOnDemand(silent = false) {
    const btn = document.getElementById("detectIspBtn");
    const input = document.getElementById("ispInput");
    btn.disabled = true;
    btn.textContent = I18N[currentLang].detectingIsp;

    const mode = document.getElementById("serverModeSelect").value;
    const sources =
      mode === "local"
        ? ["/isp", "https://ipwho.is/", "https://ipinfo.io/json"]
        : ["https://ipwho.is/", "https://ipinfo.io/json"];

    let detected = "";
    for (const url of sources) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      try {
        const res = await fetch(withNonce(url), { cache: "no-store", signal: ctrl.signal });
        if (!res.ok) continue;
        const data = await res.json();
        if (url.includes("/isp") && data.ok && data.isp) {
          detected = data.asn ? `${data.isp} (${data.asn})` : data.isp;
          break;
        }
        if (url.includes("ipwho.is") && data.success !== false && data.connection) {
          const isp = data.connection.isp || data.connection.org || "";
          const asn = data.connection.asn ? `AS${data.connection.asn}` : "";
          if (isp) {
            detected = asn ? `${isp} (${asn})` : isp;
            break;
          }
        }
        if (url.includes("ipinfo.io") && data.org) {
          const parts = String(data.org).split(" ");
          const asn = parts[0].startsWith("AS") ? parts.shift() : "";
          const isp = parts.join(" ");
          detected = asn ? `${isp || asn} (${asn})` : isp;
          break;
        }
      } catch (_) {} finally {
        clearTimeout(timer);
      }
    }

    btn.disabled = false;
    btn.textContent = I18N[currentLang].detectIspBtn;

    if (detected) {
      input.value = detected;
      localStorage.setItem(STORAGE_KEYS.ISP, detected);
      if (!silent) showToast(I18N[currentLang].ispDetectedToast);
    } else if (!silent) {
      showToast(I18N[currentLang].ispFailedToast);
    }
    renderReport();
    return detected;
  }

  async function timedFetchWithTimeout(url, options, timeoutMs, masterSignal) {
    const localCtrl = new AbortController();
    const onMasterAbort = () => localCtrl.abort();
    if (masterSignal) {
      if (masterSignal.aborted) throw new DOMException("Aborted", "AbortError");
      masterSignal.addEventListener("abort", onMasterAbort, { once: true });
    }
    const timer = setTimeout(() => localCtrl.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, cache: "no-store", signal: localCtrl.signal });
    } finally {
      clearTimeout(timer);
      if (masterSignal) masterSignal.removeEventListener("abort", onMasterAbort);
    }
  }

  async function measurePingJitterLoss(pingUrl, signal) {
    try {
      await timedFetchWithTimeout(withNonce(pingUrl), { method: "GET" }, 3000, signal);
    } catch (_) {
      if (signal.aborted) throw new DOMException("Aborted", "AbortError");
    }

    const totalProbes = 8;
    const rtts = [];
    let failed = 0;

    for (let i = 0; i < totalProbes; i++) {
      if (signal.aborted) throw new DOMException("Aborted", "AbortError");
      const t0 = performance.now();
      try {
        await timedFetchWithTimeout(withNonce(pingUrl), { method: "GET" }, 2500, signal);
        rtts.push(performance.now() - t0);
      } catch (_) {
        if (signal.aborted) throw new DOMException("Aborted", "AbortError");
        failed++;
      }
    }

    const lossPct = (failed / totalProbes) * 100;
    if (rtts.length === 0) {
      return { pingMin: null, pingAvg: null, jitter: null, lossPct, timeouts: failed };
    }
    const pingMin = Math.min(...rtts);
    const pingAvg = rtts.reduce((a, b) => a + b, 0) / rtts.length;
    let jitterSum = 0;
    for (let i = 1; i < rtts.length; i++) jitterSum += Math.abs(rtts[i] - rtts[i - 1]);
    const jitter = rtts.length > 1 ? jitterSum / (rtts.length - 1) : 0;
    return { pingMin, pingAvg, jitter, lossPct, timeouts: failed };
  }

  async function measureDownloadMbps(downUrl, pkgMbps, signal) {
    const warmRes = await timedFetchWithTimeout(
      withNonce(downUrl, { bytes: 250000 }),
      { method: "GET" },
      6000,
      signal
    );
    await warmRes.arrayBuffer();

    const tStart = performance.now();
    const res = await timedFetchWithTimeout(
      withNonce(downUrl, { bytes: 6000000 }),
      { method: "GET" },
      12000,
      signal
    );

    if (!res.body || !res.body.getReader) {
      const buf = await res.arrayBuffer();
      const secs = Math.max(0.05, (performance.now() - tStart) / 1000);
      return (buf.byteLength * 8) / secs / 1_000_000;
    }

    const reader = res.body.getReader();
    const warmupMs = 500;
    let totalBytes = 0;
    let steadyBytes = 0;
    let steadyStart = null;

    while (true) {
      if (signal.aborted) {
        try { await reader.cancel(); } catch (_) {}
        throw new DOMException("Aborted", "AbortError");
      }
      const { done, value } = await reader.read();
      if (done) break;
      const now = performance.now();
      totalBytes += value.byteLength;
      if (now - tStart >= warmupMs) {
        if (steadyStart === null) {
          steadyStart = now;
        } else {
          steadyBytes += value.byteLength;
          const liveMbps = (steadyBytes * 8) / Math.max(0.1, (now - steadyStart) / 1000) / 1_000_000;
          setGauge("dlGaugeArc", "dlValue", liveMbps, pkgMbps || 120);
        }
      }
      if (now - tStart > 7500) {
        try { await reader.cancel(); } catch (_) {}
        break;
      }
    }

    if (steadyStart !== null && steadyBytes > 200000) {
      return (steadyBytes * 8) / Math.max(0.1, (performance.now() - steadyStart) / 1000) / 1_000_000;
    }
    return (totalBytes * 8) / Math.max(0.1, (performance.now() - tStart) / 1000) / 1_000_000;
  }

  async function measureUploadMbps(upUrl, pkgMbps, signal) {
    await timedFetchWithTimeout(
      withNonce(upUrl),
      { method: "POST", body: new Uint8Array(65536) },
      6000,
      signal
    );

    const chunkPayload = new Uint8Array(524288);
    let steadyBytes = 0;
    let steadyMs = 0;
    const tAll = performance.now();

    for (let i = 0; i < 6; i++) {
      if (signal.aborted) throw new DOMException("Aborted", "AbortError");
      if (performance.now() - tAll > 6000) break;
      const t0 = performance.now();
      const res = await timedFetchWithTimeout(
        withNonce(upUrl),
        { method: "POST", body: chunkPayload },
        8000,
        signal
      );
      if (!res.ok) throw new Error(`Upload HTTP ${res.status}`);
      steadyBytes += chunkPayload.byteLength;
      steadyMs += performance.now() - t0;
      const liveMbps = (steadyBytes * 8) / Math.max(0.1, steadyMs / 1000) / 1_000_000;
      setGauge("ulGaugeArc", "ulValue", liveMbps, pkgMbps || 120);
    }
    return (steadyBytes * 8) / Math.max(0.1, steadyMs / 1000) / 1_000_000;
  }

  // --- Concise 4-Box Diagnostics ---
  function checkRouterAndChargerHealth(t) {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const weakWifi = conn && (conn.effectiveType === "2g" || conn.effectiveType === "3g" || (conn.downlink && conn.downlink < 4));
    const spikeRatio = t.pingMin ? t.pingAvg / t.pingMin : 1;

    if (spikeRatio > 2.5 && t.jitter > 35) {
      return {
        ok: false,
        tag: "inferred",
        text: {
          bn: "সমস্যা: রাউটার অ্যাডাপ্টার সমস্যা হতে পারে",
          en: "Issue: Possible router adapter issue",
        },
      };
    }
    if (weakWifi || (t.jitter !== null && t.jitter > 25)) {
      return {
        ok: false,
        tag: "inferred",
        text: {
          bn: "সমস্যা: রাউটার সিগন্যাল দুর্বল",
          en: "Issue: Weak router signal",
        },
      };
    }
    return {
      ok: true,
      tag: "measured",
      text: {
        bn: "সমস্যা নাই • ভালো",
        en: "No problem • Good",
      },
    };
  }

  function checkLocalCableAndPingLoss(t) {
    if (t.lossPct > 0) {
      return {
        ok: false,
        tag: "measured",
        text: {
          bn: `সমস্যা: লোকাল লাইনে পিং লস (${t.lossPct.toFixed(0)}%)`,
          en: `Issue: Local line ping loss (${t.lossPct.toFixed(0)}%)`,
        },
      };
    }
    if (t.jitter !== null && t.jitter > 25) {
      return {
        ok: false,
        tag: "inferred",
        text: {
          bn: "সমস্যা: লোকাল লাইন অস্থিতিশীল",
          en: "Issue: Local line unstable",
        },
      };
    }
    return {
      ok: true,
      tag: "measured",
      text: {
        bn: "সমস্যা নাই • ভালো",
        en: "No problem • Good",
      },
    };
  }

  function checkOnuAndChargerClues(t) {
    if (t.lossPct >= 15 || (t.pingMin !== null && t.pingMin > 160)) {
      return {
        ok: false,
        tag: "inferred",
        text: {
          bn: "সমস্যা: হাই ডিবি / পিং লস",
          en: "Issue: High dBm / ping loss",
        },
      };
    }
    if (t.dlMbps > 10 && t.ulMbps < t.dlMbps * 0.12) {
      return {
        ok: false,
        tag: "inferred",
        text: {
          bn: "সমস্যা: অনু চার্জার / লিংক সমস্যা",
          en: "Issue: ONU charger / link issue",
        },
      };
    }
    return {
      ok: true,
      tag: "measured",
      text: {
        bn: "সমস্যা নাই • ভালো",
        en: "No problem • Good",
      },
    };
  }

  function checkBandwidthAndRouting(t) {
    if (t.pkgMbps > 0 && t.dlMbps < t.pkgMbps * 0.6) {
      return {
        ok: false,
        tag: "measured",
        text: {
          bn: `সমস্যা: ব্যান্ডউইথ কম (${t.dlMbps.toFixed(1)}/${t.pkgMbps} Mbps)`,
          en: `Issue: Low bandwidth (${t.dlMbps.toFixed(1)}/${t.pkgMbps} Mbps)`,
        },
      };
    }
    if (t.dlMbps < 5) {
      return {
        ok: false,
        tag: "measured",
        text: {
          bn: `সমস্যা: ব্যান্ডউইথ খুব কম (${t.dlMbps.toFixed(1)} Mbps)`,
          en: `Issue: Very low bandwidth (${t.dlMbps.toFixed(1)} Mbps)`,
        },
      };
    }
    return {
      ok: true,
      tag: "measured",
      text: {
        bn: "সমস্যা নাই • ভালো",
        en: "No problem • Good",
      },
    };
  }

  function computeVerdict(t) {
    const issuesBn = [];
    const issuesEn = [];

    if (t.lossPct > 0) {
      issuesBn.push(`পিং লস (${t.lossPct.toFixed(0)}%)`);
      issuesEn.push(`Ping loss (${t.lossPct.toFixed(0)}%)`);
    }
    if (t.jitter !== null && t.jitter > 28) {
      issuesBn.push("রাউটার/লাইন জিটার");
      issuesEn.push("Router/line jitter");
    }
    if (t.pingMin !== null && t.pingMin > 160) {
      issuesBn.push("হাই পিং/ডিবি");
      issuesEn.push("High ping/dBm");
    }
    if (t.pkgMbps > 0 && t.dlMbps < t.pkgMbps * 0.6) {
      issuesBn.push(`ব্যান্ডউইথ কম (${t.dlMbps.toFixed(1)}/${t.pkgMbps} Mbps)`);
      issuesEn.push(`Low bandwidth (${t.dlMbps.toFixed(1)}/${t.pkgMbps} Mbps)`);
    } else if (t.dlMbps < 5) {
      issuesBn.push(`স্পিড কম (${t.dlMbps.toFixed(1)} Mbps)`);
      issuesEn.push(`Low speed (${t.dlMbps.toFixed(1)} Mbps)`);
    }

    if (issuesBn.length === 0) {
      return { ok: true, bn: "কোনো সমস্যা নেই", en: "No issues detected" };
    }
    return { ok: false, bn: `সমস্যা: ${issuesBn.join(", ")}`, en: `Issue: ${issuesEn.join(", ")}` };
  }

  function renderDiagnostics(t) {
    const items = [
      ["diagRouter", checkRouterAndChargerHealth(t)],
      ["diagCable", checkLocalCableAndPingLoss(t)],
      ["diagOnu", checkOnuAndChargerClues(t)],
      ["diagRouting", checkBandwidthAndRouting(t)],
    ];
    for (const [cardId, res] of items) {
      const card = document.getElementById(cardId);
      card.classList.toggle("is-ok", res.ok);
      card.classList.toggle("is-issue", !res.ok);
      const tag = card.querySelector(".tag");
      const body = card.querySelector(".diag-body");
      tag.className = `tag ${res.tag === "measured" ? "tag-measured" : "tag-inferred"}`;
      tag.textContent = res.tag === "measured" ? I18N[currentLang].tagMeasured : I18N[currentLang].tagInferred;
      body.textContent = res.text[currentLang];
    }
  }

  function renderPackageBar(t) {
    const fill = document.getElementById("packageCheckFill");
    const pctEl = document.getElementById("packageCheckPct");
    const noteEl = document.getElementById("packageCheckText");

    if (t.pkgMbps > 0) {
      const pct = (t.dlMbps / t.pkgMbps) * 100;
      fill.style.width = `${Math.min(100, Math.max(4, pct)).toFixed(0)}%`;
      pctEl.textContent = `${pct.toFixed(0)}% (${t.dlMbps.toFixed(1)}/${t.pkgMbps} Mbps)`;
      if (t.lossPct > 0) {
        noteEl.textContent = currentLang === "bn" ? `লস ${t.lossPct.toFixed(0)}% পাওয়া গেছে` : `${t.lossPct.toFixed(0)}% ping loss detected`;
      } else if (pct >= 75) {
        noteEl.textContent = currentLang === "bn" ? "প্যাকেজ অনুযায়ী ভালো" : "Good vs package";
      } else {
        noteEl.textContent = currentLang === "bn" ? "প্যাকেজের চেয়ে স্পিড কম" : "Below package speed";
      }
    } else {
      fill.style.width = `${Math.max(10, 100 - t.lossPct * 4).toFixed(0)}%`;
      pctEl.textContent = `Loss: ${t.lossPct.toFixed(0)}%`;
      noteEl.textContent =
        currentLang === "bn"
          ? `${t.dlMbps.toFixed(1)} Mbps | লস ${t.lossPct.toFixed(0)}%`
          : `${t.dlMbps.toFixed(1)} Mbps | Loss ${t.lossPct.toFixed(0)}%`;
    }
  }

  function renderReport() {
    const ispVal = document.getElementById("ispInput").value.trim() || "--";
    document.getElementById("reportIsp").textContent = ispVal;

    if (!lastResult) {
      document.getElementById("reportDl").textContent = "-- Mbps";
      document.getElementById("reportUl").textContent = "-- Mbps";
      document.getElementById("reportPingLoss").textContent = "-- ms / --%";
      const vEl = document.getElementById("reportVerdict");
      vEl.textContent = I18N[currentLang].verdictWait;
      vEl.style.color = "#93C5FD";
      return;
    }

    const t = lastResult;
    const pingText = t.pingMin !== null ? `${t.pingMin.toFixed(0)}/${t.pingAvg.toFixed(0)} ms` : "-- ms";
    document.getElementById("reportDl").textContent = `${t.dlMbps.toFixed(1)} Mbps`;
    document.getElementById("reportUl").textContent = `${t.ulMbps.toFixed(1)} Mbps`;
    document.getElementById("reportPingLoss").textContent = `${pingText} | ${t.lossPct.toFixed(0)}%`;

    const verdict = computeVerdict(t);
    const vEl = document.getElementById("reportVerdict");
    vEl.textContent = verdict[currentLang];
    vEl.style.color = verdict.ok ? "#86EFAC" : "#FCA5A5";
  }

  function renderAllResults() {
    if (!lastResult) return renderReport();
    const t = lastResult;
    setGauge("dlGaugeArc", "dlValue", t.dlMbps, t.pkgMbps || 120);
    setGauge("ulGaugeArc", "ulValue", t.ulMbps, t.pkgMbps || 120);
    document.getElementById("pingMinAvgValue").textContent =
      t.pingMin !== null ? `${t.pingMin.toFixed(0)} / ${t.pingAvg.toFixed(0)} ms` : "-- / -- ms";
    document.getElementById("jitterValue").textContent =
      t.jitter !== null ? `${t.jitter.toFixed(1)} ms` : "-- ms";
    document.getElementById("lossValue").textContent = `${t.lossPct.toFixed(0)} %`;
    renderPackageBar(t);
    renderDiagnostics(t);
    renderReport();
  }

  function applyLanguage(lang) {
    currentLang = lang === "en" ? "en" : "bn";
    localStorage.setItem(STORAGE_KEYS.LANG, currentLang);
    document.documentElement.lang = currentLang;

    const dict = I18N[currentLang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const key = el.getAttribute("data-i18n-title");
      if (dict[key]) el.title = dict[key];
    });

    const btnBn = document.getElementById("langBtnBn");
    const btnEn = document.getElementById("langBtnEn");
    btnBn.classList.toggle("active", currentLang === "bn");
    btnEn.classList.toggle("active", currentLang === "en");
    btnBn.setAttribute("aria-pressed", String(currentLang === "bn"));
    btnEn.setAttribute("aria-pressed", String(currentLang === "en"));

    document.getElementById("ispInput").placeholder =
      currentLang === "bn" ? "যেমন: Gmax (AS150748)" : "e.g. Gmax (AS150748)";

    setStatus(currentStatusKey);
    updateDhakaClock();
    renderAllResults();
  }

  async function runSpeedTest() {
    if (activeController) return;
    activeController = new AbortController();
    const signal = activeController.signal;

    const startBtn = document.getElementById("startTestBtn");
    const stopBtn = document.getElementById("stopTestBtn");
    startBtn.disabled = true;
    stopBtn.disabled = false;

    const pkgRaw = parseFloat(document.getElementById("packageMbpsInput").value);
    const pkgMbps = Number.isFinite(pkgRaw) && pkgRaw > 0 ? pkgRaw : 0;
    const ep = resolveEndpoints();

    setGauge("dlGaugeArc", "dlValue", 0, pkgMbps || 120);
    setGauge("ulGaugeArc", "ulValue", 0, pkgMbps || 120);
    document.getElementById("pingMinAvgValue").textContent = "-- / -- ms";
    document.getElementById("jitterValue").textContent = "-- ms";
    document.getElementById("lossValue").textContent = "-- %";

    if (!document.getElementById("ispInput").value.trim()) {
      fetchIspOnDemand(true);
    }

    try {
      setStatus("statusPing");
      const pingStats = await measurePingJitterLoss(ep.ping, signal);
      document.getElementById("pingMinAvgValue").textContent =
        pingStats.pingMin !== null
          ? `${pingStats.pingMin.toFixed(0)} / ${pingStats.pingAvg.toFixed(0)} ms`
          : "-- / -- ms";
      document.getElementById("jitterValue").textContent =
        pingStats.jitter !== null ? `${pingStats.jitter.toFixed(1)} ms` : "-- ms";
      document.getElementById("lossValue").textContent = `${pingStats.lossPct.toFixed(0)} %`;

      setStatus("statusDown");
      const dlMbps = await measureDownloadMbps(ep.download, pkgMbps, signal);
      setGauge("dlGaugeArc", "dlValue", dlMbps, pkgMbps || 120);

      setStatus("statusUp");
      const ulMbps = await measureUploadMbps(ep.upload, pkgMbps, signal);
      setGauge("ulGaugeArc", "ulValue", ulMbps, pkgMbps || 120);

      lastResult = { ...pingStats, dlMbps, ulMbps, pkgMbps };
      setStatus("statusDone");
      renderAllResults();
    } catch (err) {
      if (err && err.name === "AbortError") {
        setStatus("statusAborted");
        showToast(I18N[currentLang].abortedToast);
      } else {
        setStatus("statusError");
        showToast(err && err.message ? err.message : "Test failed");
      }
    } finally {
      activeController = null;
      startBtn.disabled = false;
      stopBtn.disabled = true;
    }
  }

  async function copyShortcutReport() {
    const { timeStr, dateStr } = getDhakaFormatted();
    const isp = document.getElementById("ispInput").value.trim() || "--";
    const dl = document.getElementById("reportDl").textContent;
    const ul = document.getElementById("reportUl").textContent;
    const pl = document.getElementById("reportPingLoss").textContent;
    const verdict = document.getElementById("reportVerdict").textContent;

    const lines =
      currentLang === "bn"
        ? [
            `FR ISP Test (${dateStr}, ${timeStr} ঢাকা)`,
            `ISP/ASN: ${isp}`,
            `ডাউনলোড: ${dl} | আপলোড: ${ul}`,
            `পিং / লস: ${pl}`,
            `ফলাফল: ${verdict}`,
          ]
        : [
            `FR ISP Test (${dateStr}, ${timeStr} Dhaka)`,
            `ISP/ASN: ${isp}`,
            `Download: ${dl} | Upload: ${ul}`,
            `Ping / Loss: ${pl}`,
            `Verdict: ${verdict}`,
          ];
    const text = lines.join("\n");

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return showToast(I18N[currentLang].copiedToast);
      }
      throw new Error("no clipboard");
    } catch (_) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        showToast(ok ? I18N[currentLang].copiedToast : I18N[currentLang].copyFailedToast);
      } catch (__) {
        showToast(I18N[currentLang].copyFailedToast);
      }
    }
  }

  function fullRefreshApp() {
    if (activeController) {
      activeController.abort();
      activeController = null;
    }
    lastResult = null;
    try { sessionStorage.clear(); } catch (_) {}
    location.reload();
  }

  function initApp() {
    loadBrandLogo();

    const savedPkg = localStorage.getItem(STORAGE_KEYS.PKG);
    if (savedPkg) document.getElementById("packageMbpsInput").value = savedPkg;
    const savedIsp = localStorage.getItem(STORAGE_KEYS.ISP);
    if (savedIsp) document.getElementById("ispInput").value = savedIsp;
    const savedMode = localStorage.getItem(STORAGE_KEYS.MODE);
    if (savedMode) document.getElementById("serverModeSelect").value = savedMode;

    const modeSelect = document.getElementById("serverModeSelect");
    const customBox = document.getElementById("customEndpointsBox");
    customBox.classList.toggle("hidden", modeSelect.value !== "custom");

    modeSelect.addEventListener("change", () => {
      localStorage.setItem(STORAGE_KEYS.MODE, modeSelect.value);
      customBox.classList.toggle("hidden", modeSelect.value !== "custom");
    });

    document.getElementById("packageMbpsInput").addEventListener("input", (e) => {
      localStorage.setItem(STORAGE_KEYS.PKG, e.target.value);
      if (lastResult) {
        const v = parseFloat(e.target.value);
        lastResult.pkgMbps = Number.isFinite(v) && v > 0 ? v : 0;
        renderAllResults();
      }
    });

    document.getElementById("ispInput").addEventListener("input", (e) => {
      localStorage.setItem(STORAGE_KEYS.ISP, e.target.value);
      renderReport();
    });

    document.getElementById("langBtnBn").addEventListener("click", () => applyLanguage("bn"));
    document.getElementById("langBtnEn").addEventListener("click", () => applyLanguage("en"));
    document.getElementById("startTestBtn").addEventListener("click", runSpeedTest);
    document.getElementById("stopTestBtn").addEventListener("click", () => {
      if (activeController) activeController.abort();
    });
    document.getElementById("detectIspBtn").addEventListener("click", () => fetchIspOnDemand(false));
    document.getElementById("copyReportBtn").addEventListener("click", copyShortcutReport);
    document.getElementById("fullRefreshBtn").addEventListener("click", fullRefreshApp);

    applyLanguage(currentLang);
    updateDhakaClock();
    setInterval(updateDhakaClock, 1000);
  }

  window.FRDiagnostics = {
    checkRouterAndChargerHealth,
    checkLocalCableAndPingLoss,
    checkOnuAndChargerClues,
    checkBandwidthAndRouting,
  };

  document.addEventListener("DOMContentLoaded", initApp);
})();
