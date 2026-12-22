/**
 * TripMate AI — Frontend Interactivity
 * Handles:
 * - Mobile navbar toggle
 * - Homepage contact form feedback
 * - Travel planning form, preference chips, and example prompt chips
 * - Animated 6-agent progress indicator during POST /api/plan
 * - Safe DOM rendering (no innerHTML injection) for all travel results
 * - Download (Markdown summary) & Print travel plan features
 * - Follow-up conversation chat using POST /api/chat + thread_id
 */

(function () {
  "use strict";

  let activeThreadId = null;
  let lastPlanData = null;
  let progressTimer = null;

  // Format numbers in Indian Rupee style (e.g., ₹25,000)
  function formatINR(value) {
    if (value === null || value === undefined || Number.isNaN(Number(value))) {
      return "N/A";
    }
    return "₹" + Math.round(Number(value)).toLocaleString("en-IN");
  }

  // Safely escape text if inserting into textContent or building nodes
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  // Mobile menu toggle
  function initNavbar() {
    const toggle = document.getElementById("navToggle");
    const links = document.getElementById("navLinks");
    if (!toggle || !links) return;

    toggle.addEventListener("click", () => {
      const isOpen = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });

    links.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Homepage contact form (client-side confirmation)
  function initContactForm() {
    const form = document.getElementById("contactForm");
    const feedback = document.getElementById("contactFeedback");
    if (!form || !feedback) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = (document.getElementById("contactName")?.value || "Traveler").trim();
      feedback.textContent = `Thanks, ${name}! Your message has been noted for this demo project.`;
      form.reset();
    });
  }

  // Start animated 6-agent progress tracker
  function startLoadingAnimation() {
    const panel = document.getElementById("loadingPanel");
    const items = Array.from(document.querySelectorAll("#agentProgressList .progress-item"));
    if (!panel) return;
    panel.classList.remove("hidden");

    let step = 0;
    items.forEach((item) => {
      item.classList.remove("active", "done");
    });
    if (items[0]) items[0].classList.add("active");

    progressTimer = setInterval(() => {
      if (items[step]) {
        items[step].classList.remove("active");
        items[step].classList.add("done");
      }
      step = Math.min(step + 1, items.length - 1);
      if (items[step]) items[step].classList.add("active");
    }, 850);
  }

  function stopLoadingAnimation() {
    if (progressTimer) {
      clearInterval(progressTimer);
      progressTimer = null;
    }
    const items = document.querySelectorAll("#agentProgressList .progress-item");
    items.forEach((item) => {
      item.classList.remove("active");
      item.classList.add("done");
    });
    const panel = document.getElementById("loadingPanel");
    if (panel) panel.classList.add("hidden");
  }

  function showFormError(message) {
    const banner = document.getElementById("formErrorBanner");
    const text = document.getElementById("formErrorText");
    if (!banner || !text) return;
    text.textContent = message;
    banner.classList.remove("hidden");
    banner.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function hideFormError() {
    const banner = document.getElementById("formErrorBanner");
    if (banner) banner.classList.add("hidden");
  }

  function applyStatusTag(tagEl, status, okLabel, warnLabel, errLabel) {
    if (!tagEl) return;
    tagEl.classList.remove("tag-ok", "tag-warn", "tag-err");
    if (status === "available" || status === "researched" || status === "completed") {
      tagEl.classList.add("tag-ok");
      tagEl.textContent = okLabel;
    } else if (status === "error") {
      tagEl.classList.add("tag-err");
      tagEl.textContent = errLabel;
    } else {
      tagEl.classList.add("tag-warn");
      tagEl.textContent = warnLabel;
    }
  }

  // Render complete Travel Results Dashboard safely
  function renderTravelPlan(data) {
    lastPlanData = data;
    activeThreadId = data.thread_id;

    const dashboard = document.getElementById("resultsDashboard");
    if (!dashboard) return;

    const req = data.request_summary || {};
    const badges = document.getElementById("resultBadges");
    badges.innerHTML = "";
    const metaItems = [
      req.destination || "Destination",
      `${req.num_days || 1} Day${(req.num_days || 1) > 1 ? "s" : ""}`,
      `${req.travelers || 1} Traveller${(req.travelers || 1) > 1 ? "s" : ""}`,
      req.budget_inr ? `Budget ${formatINR(req.budget_inr)}` : "Flexible Budget",
    ];
    if (req.departure_city) metaItems.unshift(`From ${req.departure_city}`);
    metaItems.forEach((label) => badges.appendChild(el("span", "meta-badge", label)));

    document.getElementById("resultHeading").textContent = req.destination
      ? `Your ${req.num_days || ""}-Day Trip to ${req.destination}`
      : "Your Personalised Travel Plan";
    document.getElementById("resultSubheading").textContent =
      req.preferences && req.preferences.length
        ? `Tailored for: ${req.preferences.join(" · ")}`
        : "Crafted by TripMate AI's 6-agent LangGraph workflow.";

    // Warnings banner
    const warnBox = document.getElementById("resultWarnings");
    const warnings = [...(req.warnings || []), ...(data.errors || [])];
    if (warnings.length > 0) {
      warnBox.innerHTML = "";
      warnBox.appendChild(el("strong", "", "Heads up: "));
      warnBox.appendChild(document.createTextNode(warnings.join(" • ")));
      warnBox.classList.remove("hidden");
    } else {
      warnBox.classList.add("hidden");
    }

    // 1. Final Recommendation & Tips
    document.getElementById("finalRecommendationText").textContent =
      data.final_recommendation || "";
    const tipsEl = document.getElementById("travelTipsList");
    tipsEl.innerHTML = "";
    (data.travel_tips || []).forEach((tip) => {
      tipsEl.appendChild(el("div", "tip-item", tip));
    });

    // 2. Budget Breakdown
    const budget = data.budget || {};
    document.getElementById("budgetNote").textContent = budget.note || "";
    const budgetWarn = document.getElementById("budgetWarningBanner");
    if (budget.warning_message) {
      budgetWarn.textContent = "⚠ " + budget.warning_message;
      budgetWarn.classList.remove("hidden");
    } else {
      budgetWarn.classList.add("hidden");
    }

    const statsEl = document.getElementById("budgetSummaryStats");
    statsEl.innerHTML = "";
    const statDefs = [
      { label: "Total Estimated", value: formatINR(budget.total_estimated_inr), cls: budget.within_budget ? "ok" : "over" },
      { label: "Your Budget", value: budget.user_budget_inr ? formatINR(budget.user_budget_inr) : "Not specified", cls: "" },
      { label: "Per Person", value: formatINR(budget.per_person_inr), cls: "" },
      { label: "Per Day", value: formatINR(budget.per_day_inr), cls: "" },
    ];
    statDefs.forEach((s) => {
      const box = el("div", `budget-stat ${s.cls}`.trim());
      box.appendChild(el("span", "", s.label));
      box.appendChild(el("strong", "", s.value));
      statsEl.appendChild(box);
    });

    const barsEl = document.getElementById("budgetBars");
    barsEl.innerHTML = "";
    (budget.categories || []).forEach((cat) => {
      const row = el("div", "budget-bar-row");
      const top = el("div", "budget-bar-top");
      top.appendChild(el("strong", "", cat.category));
      top.appendChild(el("span", "", `${formatINR(cat.estimated_inr)} (${cat.share_percent}%)`));
      const track = el("div", "bar-track");
      const fill = el("div", "bar-fill");
      fill.style.width = `${Math.min(100, Math.max(4, Number(cat.share_percent || 0)))}%`;
      track.appendChild(fill);
      row.appendChild(top);
      row.appendChild(track);
      row.appendChild(el("p", "budget-bar-note", cat.notes || ""));
      barsEl.appendChild(row);
    });

    // 3. Flight Recommendations
    const flightsData = data.flights || {};
    applyStatusTag(
      document.getElementById("flightStatusTag"),
      flightsData.status,
      "Verified Data",
      "Unavailable / Partial",
      "API Error"
    );
    document.getElementById("flightMessage").textContent = flightsData.message || "";
    document.getElementById("flightPricingNote").textContent = flightsData.pricing_note || "";

    const flightsContainer = document.getElementById("flightsContainer");
    flightsContainer.innerHTML = "";
    (flightsData.flights || []).forEach((f) => {
      const card = el("div", "item-card");
      const top = el("div", "item-card-top");
      top.appendChild(el("h4", "", `${f.airline}${f.flight_number ? " · " + f.flight_number : ""}`));
      top.appendChild(el("span", "chip-soft chip-verified", "Verified Schedule"));
      card.appendChild(top);

      const route = `${f.departure_iata || f.departure_airport || "DEP"} → ${f.arrival_iata || f.arrival_airport || "ARR"}`;
      card.appendChild(el("p", "", route));

      const meta = el("div", "item-meta");
      if (f.departure_time) meta.appendChild(el("span", "", `Dep: ${f.departure_time.replace("T", " ").slice(0, 16)}`));
      if (f.arrival_time) meta.appendChild(el("span", "", `Arr: ${f.arrival_time.replace("T", " ").slice(0, 16)}`));
      if (f.status) meta.appendChild(el("span", "", `Status: ${f.status}`));
      meta.appendChild(el("span", "", f.price_inr ? `Fare: ${f.price_inr}` : "Fare: Not provided by API"));
      card.appendChild(meta);
      flightsContainer.appendChild(card);
    });

    // 4. Hotel Suggestions
    const hotelsData = data.hotels || {};
    applyStatusTag(
      document.getElementById("hotelStatusTag"),
      hotelsData.status,
      "Web Researched",
      "Unavailable",
      "Search Error"
    );
    document.getElementById("hotelMessage").textContent = hotelsData.message || "";
    document.getElementById("hotelDisclaimer").textContent = hotelsData.disclaimer || "";

    const hotelsContainer = document.getElementById("hotelsContainer");
    hotelsContainer.innerHTML = "";
    (hotelsData.hotels || []).forEach((h) => {
      const card = el("div", "item-card");
      const top = el("div", "item-card-top");
      top.appendChild(el("h4", "", h.name));
      top.appendChild(el("span", "chip-soft chip-unverified", "Availability Unverified"));
      card.appendChild(top);
      card.appendChild(el("p", "", h.description || ""));

      const meta = el("div", "item-meta");
      if (h.location) meta.appendChild(el("span", "", `📍 ${h.location}`));
      if (h.category) meta.appendChild(el("span", "chip-soft", h.category));
      if (h.estimated_price_note) meta.appendChild(el("span", "", h.estimated_price_note));
      if (h.source_url) {
        const link = el("a", "", "View Source ↗");
        link.href = h.source_url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        meta.appendChild(link);
      }
      card.appendChild(meta);
      hotelsContainer.appendChild(card);
    });

    // 5. Day-by-Day Itinerary
    const itSrc = (data.metadata || {}).itinerary_source;
    document.getElementById("itinerarySourceNote").textContent =
      itSrc === "groq_llm"
        ? "Personalised by Groq LLM via LangChain"
        : "Structural planning template (add GROQ_API_KEY in .env for AI personalisation)";

    const itinEl = document.getElementById("itineraryContainer");
    itinEl.innerHTML = "";
    (data.itinerary || []).forEach((day) => {
      const card = el("div", "day-card");
      const header = el("div", "day-header");
      const left = el("div", "");
      left.style.display = "flex";
      left.style.alignItems = "center";
      left.style.gap = "0.65rem";
      left.appendChild(el("span", "day-pill", `Day ${day.day}`));
      left.appendChild(el("h4", "", day.title));
      header.appendChild(left);
      if (day.estimated_day_cost_inr) {
        header.appendChild(el("span", "chip-soft", `Est. ${formatINR(day.estimated_day_cost_inr)}`));
      }
      card.appendChild(header);

      const slots = el("div", "day-slots");
      [
        ["Morning", day.morning],
        ["Afternoon", day.afternoon],
        ["Evening", day.evening],
      ].forEach(([label, content]) => {
        const box = el("div", "slot-box");
        box.appendChild(el("strong", "", label));
        box.appendChild(document.createTextNode(content || ""));
        slots.appendChild(box);
      });
      card.appendChild(slots);

      if (day.food_highlight) {
        card.appendChild(el("div", "day-food", `🍽 Food Highlight: ${day.food_highlight}`));
      }
      itinEl.appendChild(card);
    });

    // 6. Attractions
    const attrEl = document.getElementById("attractionsContainer");
    attrEl.innerHTML = "";
    (data.attractions || []).forEach((a) => {
      const card = el("div", "item-card");
      const top = el("div", "item-card-top");
      top.appendChild(el("h4", "", a.name));
      if (a.category) top.appendChild(el("span", "chip-soft", a.category));
      card.appendChild(top);
      card.appendChild(el("p", "", a.description || ""));
      if (a.best_time) {
        const meta = el("div", "item-meta");
        meta.appendChild(el("span", "", `Best time: ${a.best_time}`));
        card.appendChild(meta);
      }
      attrEl.appendChild(card);
    });

    // 7. Food Recommendations
    const foodEl = document.getElementById("foodContainer");
    foodEl.innerHTML = "";
    (data.food_recommendations || []).forEach((f) => {
      const card = el("div", "item-card");
      const top = el("div", "item-card-top");
      top.appendChild(el("h4", "", f.name));
      if (f.type) top.appendChild(el("span", "chip-soft", f.type));
      card.appendChild(top);
      card.appendChild(el("p", "", f.specialty || ""));
      if (f.budget_note) {
        const meta = el("div", "item-meta");
        meta.appendChild(el("span", "", f.budget_note));
        card.appendChild(meta);
      }
      foodEl.appendChild(card);
    });

    // Trace list
    const traceEl = document.getElementById("agentTraceList");
    traceEl.innerHTML = "";
    (data.agent_trace || []).forEach((t) => {
      const row = el("div", "trace-row");
      row.appendChild(el("strong", "", t.agent));
      row.appendChild(el("span", "", t.summary));
      const tag = el("span", "chip-soft", t.status);
      row.appendChild(tag);
      traceEl.appendChild(row);
    });

    // Chat metadata
    document.getElementById("threadIdBadge").textContent = data.thread_id || "—";
    document.getElementById("storageModeBadge").textContent =
      data.storage_mode === "postgresql" ? "PostgreSQL Checkpointer" : "MemorySaver Fallback";

    dashboard.classList.remove("hidden");
    dashboard.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Build downloadable Markdown travel plan summary
  function buildMarkdownSummary(data) {
    const req = data.request_summary || {};
    const lines = [
      `# TripMate AI Travel Plan — ${req.destination || "Trip"}`,
      "",
      `- **Thread ID:** ${data.thread_id}`,
      `- **Departure:** ${req.departure_city || "Not specified"}`,
      `- **Destination:** ${req.destination || "Not specified"}`,
      `- **Duration:** ${req.num_days || 1} day(s)`,
      `- **Travellers:** ${req.travelers || 1}`,
      `- **Budget:** ${req.budget_inr ? formatINR(req.budget_inr) : "Flexible"}`,
      `- **Preferences:** ${(req.preferences || []).join(", ") || "General"}`,
      "",
      "## Final Recommendation",
      data.final_recommendation || "",
      "",
      "## Budget Breakdown (Estimated Planning Ranges)",
      `- **Total Estimated:** ${formatINR((data.budget || {}).total_estimated_inr)}`,
      `- **Per Person:** ${formatINR((data.budget || {}).per_person_inr)}`,
      `- **Within Budget:** ${(data.budget || {}).within_budget ? "Yes" : "No"}`,
      "",
    ];

    if ((data.budget || {}).warning_message) {
      lines.push(`> **Budget Warning:** ${data.budget.warning_message}`, "");
    }

    ((data.budget || {}).categories || []).forEach((c) => {
      lines.push(`- **${c.category}:** ${formatINR(c.estimated_inr)} (${c.share_percent}%) — ${c.notes}`);
    });

    lines.push("", "## Flights", data.flights?.message || "");
    (data.flights?.flights || []).forEach((f) => {
      lines.push(`- ${f.airline} ${f.flight_number || ""}: ${f.departure_iata || ""} → ${f.arrival_iata || ""} (Fare: ${f.price_inr || "Not provided by API"})`);
    });

    lines.push("", "## Hotels (Researched — Unverified Availability)", data.hotels?.message || "");
    (data.hotels?.hotels || []).forEach((h) => {
      lines.push(`- **${h.name}** — ${h.description}${h.source_url ? ` (${h.source_url})` : ""}`);
    });

    lines.push("", "## Day-by-Day Itinerary");
    (data.itinerary || []).forEach((d) => {
      lines.push(
        "",
        `### Day ${d.day}: ${d.title}`,
        `- **Morning:** ${d.morning}`,
        `- **Afternoon:** ${d.afternoon}`,
        `- **Evening:** ${d.evening}`,
        d.food_highlight ? `- **Food Highlight:** ${d.food_highlight}` : ""
      );
    });

    lines.push("", "## Travel Tips");
    (data.travel_tips || []).forEach((t) => lines.push(`- ${t}`));
    lines.push("", "---", "_Generated by TripMate AI. Always verify live flight fares and hotel availability before booking._");
    return lines.filter((line) => line !== null && line !== undefined).join("\n");
  }

  function initPlannerPage() {
    const form = document.getElementById("travelPlanForm");
    if (!form) return;

    const selectedPrefs = new Set();

    // Preference chips toggle
    document.querySelectorAll(".pref-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const pref = chip.dataset.pref;
        const active = chip.classList.toggle("active");
        chip.setAttribute("aria-pressed", String(active));
        if (active) selectedPrefs.add(pref);
        else selectedPrefs.delete(pref);
      });
    });

    // Example prompt quick-fill
    document.querySelectorAll(".example-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const nl = document.getElementById("naturalLanguageInput");
        if (nl) {
          nl.value = chip.dataset.prompt || "";
          nl.focus();
        }
      });
    });

    // Clear form button
    const clearBtn = document.getElementById("clearFormBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        form.reset();
        selectedPrefs.clear();
        document.querySelectorAll(".pref-chip").forEach((c) => {
          c.classList.remove("active");
          c.setAttribute("aria-pressed", "false");
        });
        hideFormError();
      });
    }

    // Print & Download buttons
    const printBtn = document.getElementById("printPlanBtn");
    if (printBtn) {
      printBtn.addEventListener("click", () => window.print());
    }

    const downloadBtn = document.getElementById("downloadPlanBtn");
    if (downloadBtn) {
      downloadBtn.addEventListener("click", () => {
        if (!lastPlanData) return;
        const md = buildMarkdownSummary(lastPlanData);
        const dest = (lastPlanData.request_summary?.destination || "trip")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-");
        const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `tripmate-${dest}-plan.md`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      });
    }

    // Form submit -> POST /api/plan
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      hideFormError();

      const nlValue = (document.getElementById("naturalLanguageInput")?.value || "").trim();
      const depValue = (document.getElementById("departureCity")?.value || "").trim();
      const destValue = (document.getElementById("destination")?.value || "").trim();
      const startDate = document.getElementById("startDate")?.value || "";
      const endDate = document.getElementById("endDate")?.value || "";
      const travelersRaw = document.getElementById("travelers")?.value || "";
      const budgetRaw = document.getElementById("budgetInr")?.value || "";
      const additional = (document.getElementById("additionalRequirements")?.value || "").trim();

      if (!nlValue && !destValue) {
        showFormError("Please enter a destination or describe your trip in the natural-language box.");
        return;
      }
      if (startDate && endDate && endDate < startDate) {
        showFormError("Ending date cannot be earlier than starting date.");
        return;
      }

      const payload = {
        natural_language_request: nlValue || null,
        departure_city: depValue || null,
        destination: destValue || null,
        start_date: startDate || null,
        end_date: endDate || null,
        travelers: travelersRaw ? parseInt(travelersRaw, 10) : null,
        budget_inr: budgetRaw ? parseFloat(budgetRaw) : null,
        preferences: Array.from(selectedPrefs),
        additional_requirements: additional || null,
      };

      const generateBtn = document.getElementById("generateBtn");
      generateBtn.disabled = true;
      generateBtn.querySelector(".btn-label").textContent = "Generating Plan…";
      document.getElementById("resultsDashboard")?.classList.add("hidden");
      startLoadingAnimation();

      try {
        const response = await fetch("/api/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await response.json();

        if (!response.ok) {
          showFormError(data.message || data.detail || "Could not generate travel plan. Please check your inputs.");
          return;
        }

        if (data.status === "validation_error") {
          const msg = (data.errors && data.errors.join(" ")) || "Please check your travel details.";
          showFormError(msg);
          return;
        }

        renderTravelPlan(data);
      } catch (err) {
        showFormError("Network error while reaching the TripMate AI backend. Ensure the FastAPI server is running.");
      } finally {
        stopLoadingAnimation();
        generateBtn.disabled = false;
        generateBtn.querySelector(".btn-label").textContent = "Generate My Travel Plan";
      }
    });

    // Follow-up chat -> POST /api/chat
    const chatForm = document.getElementById("chatForm");
    if (chatForm) {
      chatForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const input = document.getElementById("chatInput");
        const messagesEl = document.getElementById("chatMessages");
        const sendBtn = document.getElementById("chatSendBtn");
        const text = (input?.value || "").trim();

        if (!text) return;
        if (!activeThreadId) {
          messagesEl.appendChild(
            el("div", "chat-bubble assistant", "Generate a travel plan first so I have a saved thread to continue.")
          );
          return;
        }

        messagesEl.appendChild(el("div", "chat-bubble user", text));
        input.value = "";
        sendBtn.disabled = true;
        messagesEl.scrollTop = messagesEl.scrollHeight;

        const thinking = el("div", "chat-bubble assistant", "Thinking…");
        messagesEl.appendChild(thinking);
        messagesEl.scrollTop = messagesEl.scrollHeight;

        try {
          const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ thread_id: activeThreadId, message: text }),
          });
          const data = await response.json();
          if (!response.ok) {
            thinking.textContent = data.detail || "Could not process your message right now.";
          } else {
            thinking.textContent = data.reply || "No reply returned.";
          }
        } catch (err) {
          thinking.textContent = "Connection error while sending your follow-up question.";
        } finally {
          sendBtn.disabled = false;
          messagesEl.scrollTop = messagesEl.scrollHeight;
        }
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initNavbar();
    initContactForm();
    initPlannerPage();
  });
})();
