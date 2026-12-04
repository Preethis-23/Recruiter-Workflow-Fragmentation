/* ═══════════════════════════════════════════════════════════
   Recruiter Workflow — interactive workspace (connected to Django backend)
   ═══════════════════════════════════════════════════════════ */
(() => {
  "use strict";

  const API_BASE = "/api";

  /* ── tiny helpers ─────────────────────────────────────── */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = (n) => String(n).padStart(2, "0");
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (n) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + n);
    return d;
  };
  const uid = (p) => `${p}_${Math.random().toString(36).slice(2, 8)}`;
  const initials = (name) =>
    name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  const esc = (s = "") =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const capWord = (w) =>
    w.split("/")
      .map((p) => (/^[A-Z0-9&.]{2,4}$/.test(p) ? p : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()))
      .join("/");
  const titleCase = (s) => s.replace(/\S+/g, capWord);
  const fmtDate = (iso) =>
    new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });

  const STAGES = ["New", "Screening", "Interview", "Offer", "Hired"];
  const STATUS_CLASS = {
    New: "st-new", Screening: "st-screening", Interview: "st-interview",
    Offer: "st-offer", Hired: "st-hired", Rejected: "st-rejected",
  };
  const AV_BG = ["#efe9df", "#e6ece7", "#ece7f0", "#f0e6e0", "#e4eaf0", "#efeada"];

  /* ── seed data ────────────────────────────────────────── */
  const seedRoles = () => [
    { id: "r1", title: "Senior ML Engineer", dept: "Platform", skills: ["Python", "PyTorch", "MLOps"], desc: "Own the ranking pipeline and model serving for the hiring platform." },
    { id: "r2", title: "Product Designer", dept: "Design", skills: ["Figma", "Design systems", "Prototyping"], desc: "Shape the recruiter-facing workspace end to end." },
    { id: "r3", title: "Data Scientist", dept: "Insights", skills: ["SQL", "Python", "Experimentation"], desc: "Turn hiring funnels into decisions with rigorous analysis." },
    { id: "r4", title: "Backend Engineer", dept: "Platform", skills: ["Go", "Postgres", "Queues"], desc: "Build the async job spine behind parsing and outreach." },
    { id: "r5", title: "People Ops Partner", dept: "People", skills: ["Onboarding", "Policy", "Coaching"], desc: "Own the candidate experience after the offer." },
    { id: "r6", title: "Growth Marketer", dept: "Marketing", skills: ["SEO", "Lifecycle", "Analytics"], desc: "Grow inbound candidate pipelines across channels." },
  ];

  const seedPeople = () => [
    ["Jordan Lee", "jordan.lee@mail.com", "r1", 94, "Interview", "PDF", -12],
    ["Riya Kapoor", "riya.k@mail.com", "r1", 88, "Screening", "DOCX", -11],
    ["Marco Testa", "marco.t@mail.com", "r3", 81, "Offer", "PDF", -10],
    ["Sana Ahmed", "sana.a@mail.com", "r1", 76, "New", "PDF", -9],
    ["Elena Rossi", "elena.r@mail.com", "r2", 92, "Interview", "DOCX", -9],
    ["Tomás Silva", "tomas.s@mail.com", "r2", 71, "New", "PDF", -8],
    ["Priya Nair", "priya.n@mail.com", "r3", 86, "Screening", "DOCX", -7],
    ["Daniel Okafor", "daniel.o@mail.com", "r4", 79, "Interview", "PDF", -6],
    ["Hana Sato", "hana.s@mail.com", "r2", 84, "Screening", "PDF", -5],
    ["Liam Byrne", "liam.b@mail.com", "r4", 68, "Rejected", "DOCX", -5],
    ["Noor Haddad", "noor.h@mail.com", "r5", 73, "New", "PDF", -4],
    ["Felix Braun", "felix.b@mail.com", "r1", 64, "New", "DOCX", -3],
    ["Ada Nowak", "ada.n@mail.com", "r6", 89, "New", "PDF", -2],
    ["Kwame Mensah", "kwame.m@mail.com", "r4", 85, "Offer", "PDF", -1],
  ].map(([name, email, roleId, score, status, source, day], i) => ({
    id: `c${i + 1}`, name, email, roleId, score, status, source,
    added: isoDate(addDays(day)), round: 0, notes: "", ai: null, questions: null,
  }));

  const seedSlots = () => [
    { id: "s1", candidateId: "c5", title: "Technical round", date: isoDate(addDays(0)), time: "10:00", link: "https://meet.google.com/abc-defg-hij" },
    { id: "s2", candidateId: "c1", title: "System design", date: isoDate(addDays(1)), time: "14:30", link: "https://meet.google.com/kjl-mnop-qrs" },
    { id: "s3", candidateId: "c7", title: "Screening call", date: isoDate(addDays(3)), time: "10:00", link: "" },
    { id: "s4", candidateId: "c8", title: "Technical round", date: isoDate(addDays(5)), time: "11:00", link: "https://meet.google.com/tuv-wxyz-123" },
    { id: "s5", candidateId: "c13", title: "Portfolio review", date: isoDate(addDays(8)), time: "09:30", link: "" },
  ];

  const seedTemplates = () => ({
    interview: {
      subject: "Interview invitation: #name — #position",
      body: "Hi #name,\n\nThanks for applying to the #position role. We'd like to invite you to a conversation on #date.\n\nLooking forward to it,\nAva Moreno\nTalent Lead",
    },
    offer: {
      subject: "Offer: #name — #position",
      body: "Hi #name,\n\nWe're delighted to offer you the #position role at #stage. Your start date and terms are attached.\n\nWelcome aboard,\nAva Moreno",
    },
    rejection: {
      subject: "Update on your application — #position",
      body: "Hi #name,\n\nThank you for the time you gave us for the #position role. We've decided to move forward with another candidate, and we'd be glad to stay in touch for future openings.\n\nAll the best,\nAva Moreno",
    },
    follow_up: {
      subject: "Following up: #position",
      body: "Hi #name,\n\nJust checking in on your #position application — you're currently at the #stage stage. Let me know if anything would help.\n\nBest,\nAva Moreno",
    },
  });

  const state = {
    debugMode: false,
    roles: [],
    resumes: [],
    candidates: [],
    slots: [],
    replies: [],
    templates: seedTemplates(),
    emails: 0,
    agent: [],
    agentSessionId: null,
    agentSessions: [],
    view: "roles",
    filters: {
      roleSearch: "", dept: "", resumeSearch: "", candSearch: "",
      candRole: "", candStatus: "", candSort: "score-desc", candTab: "all",
    },
    selected: new Set(),
    drawerId: null,
    drawerTab: "eval",
    cal: { cursor: new Date(), selected: isoDate(new Date()), mode: "month" },
    modal: null,
  };

  /* ── backend sync ─────────────────────────────────────── */
  const apiFetch = async (path, options = {}) => {
    const res = await fetch(`${API_BASE}${path}`, options);
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    if (!res.ok) {
      throw new Error((data && data.detail) || `Request failed (${res.status})`);
    }
    return data;
  };

  const loadFromBackend = async () => {
    try {
      const [jds, cands, resumes, meetings, health] = await Promise.all([
        apiFetch("/jds/"),
        apiFetch("/candidates/"),
        apiFetch("/resumes/"),
        apiFetch("/meetings/").catch(() => []),
        fetch("/health").then((r) => r.json()).catch(() => ({ debug: false })),
      ]);

      state.debugMode = Boolean(health && health.debug);

      state.roles = (jds || []).map((j) => ({
        id: String(j.id),
        rawId: j.id,
        title: j.title || "Untitled role",
        dept: j.department || "General",
        skills: (j.required_skills || "").split(",").map((s) => s.trim()).filter(Boolean),
        desc: j.description || "",
      }));

      state.candidates = (cands || []).map((c) => {
        const rawScore = c.similarity_score !== null && c.similarity_score !== undefined
          ? (c.similarity_score <= 1.0 ? c.similarity_score * 100 : c.similarity_score)
          : 0;
        const r = c.resume || {};
        const ext = (r.file_path || "").split(".").pop();
        return {
          id: String(c.id),
          rawId: c.id,
          resumeId: c.resume_id || r.id || null,
          name: r.candidate_name || `Candidate #${c.id}`,
          email: r.email || "No email",
          phone: r.phone || "",
          roleId: String(c.jd_id),
          score: Math.round(rawScore),
          status: c.status || "New",
          source: ext && ext.length <= 5 ? ext.toUpperCase() : "PDF",
          added: (c.created_at || isoDate(new Date())).slice(0, 10),
          round: 0,
          notes: c.notes || "",
          ai: c.summary || null,
          explanation: c.explanation || null,
          skills: (r.skills || "").split(/[,\n]/).map((s) => s.replace(/^[•\-*]\s*/, "").trim()).filter(Boolean),
          questions: c.interview_questions
            ? c.interview_questions.split("\n").map((q) => q.trim()).filter(Boolean)
            : null,
        };
      });

      state.resumes = (resumes || []).map((r) => {
        const linked = state.candidates.find((c) => c.resumeId === r.id);
        const ext = (r.file_path || "").split(".").pop();
        return {
          id: String(r.id),
          rawId: r.id,
          candidateId: linked ? linked.id : null,
          name: r.candidate_name || `Resume #${r.id}`,
          email: r.email || "No email",
          roleTitle: r.target_role || (linked ? roleTitle(linked.roleId) : "General pool"),
          source: ext && ext.length <= 5 ? ext.toUpperCase() : "PDF",
          added: (r.parsed_at || isoDate(new Date())).slice(0, 10),
        };
      });

      state.slots = (meetings || []).map((m) => ({
        id: String(m.id),
        rawId: m.id,
        candidateId: String(m.candidate_id),
        title: m.title || "Interview",
        date: (m.scheduled_at || isoDate(new Date())).slice(0, 10),
        time: (m.scheduled_at && m.scheduled_at.length >= 16) ? m.scheduled_at.slice(11, 16) : "10:00",
        link: m.meeting_link || "",
      }));

      const sentCount = (cands || []).filter((c) => c.email_status === "Sent").length;
      state.emails = sentCount;

      renderAll();
      if (state.drawerId && candById(state.drawerId)) {
        openDrawer(state.drawerId);
      }
    } catch (err) {
      console.error("Failed to load workspace data from backend:", err);
      toast(`Backend sync error: ${err.message}`, "warn");
    }
  };

  const roleById = (id) => state.roles.find((r) => r.id === id);
  const candById = (id) => state.candidates.find((c) => c.id === id);
  const roleTitle = (id) => (roleById(id) || {}).title || "Unassigned";
  const statusOf = (c) => (STAGES.includes(c.status) ? c.status : "New");
  const avgScore = () =>
    state.candidates.length
      ? Math.round(state.candidates.reduce((a, c) => a + c.score, 0) / state.candidates.length)
      : 0;

  /* ── toasts ───────────────────────────────────────────── */
  const toast = (msg, kind = "ok") => {
    const existing = Array.from($("#toasts").children).find((c) => c.textContent === msg && !c.classList.contains("out"));
    if (existing) return;
    const el = document.createElement("div");
    el.className = `toast ${kind === "warn" ? "warn" : ""}`;
    el.innerHTML = `<i></i><span>${esc(msg)}</span>`;
    $("#toasts").appendChild(el);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 380);
    }, 3200);
  };

  /* ── animated custom dropdowns ─────────────────────────── */
  const upgradeSelects = (root = document) => {
    $$("select.select", root).forEach((sel) => {
      if (sel.dataset.upgraded === "1") {
        // Sync options & label
        const wrap = sel.closest(".cselect-wrap");
        if (wrap) {
          const menu = $(".cselect-menu", wrap);
          const valEl = $(".cselect-val", wrap);
          const selOpt = sel.options[sel.selectedIndex] || sel.options[0];
          if (valEl) valEl.textContent = selOpt ? selOpt.textContent : "Select…";
          if (menu) {
            menu.innerHTML = Array.from(sel.options).map((o, idx) =>
              `<div class="cselect-opt${idx === sel.selectedIndex ? " is-sel" : ""}" data-val="${esc(o.value)}">${esc(o.textContent)}</div>`
            ).join("");
          }
        }
        return;
      }
      sel.dataset.upgraded = "1";
      const wrap = document.createElement("div");
      wrap.className = "cselect-wrap" + (sel.classList.contains("sm") ? " is-sm" : "");
      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(sel);
      sel.style.display = "none";

      const trigger = document.createElement("div");
      trigger.className = "cselect-trigger";
      trigger.tabIndex = 0;
      const selOpt = sel.options[sel.selectedIndex] || sel.options[0];
      trigger.innerHTML = `<span class="cselect-val">${esc(selOpt ? selOpt.textContent : "Select…")}</span><svg class="cselect-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m6 9 6 6 6-6"/></svg>`;

      const menu = document.createElement("div");
      menu.className = "cselect-menu";
      menu.innerHTML = Array.from(sel.options).map((o, idx) =>
        `<div class="cselect-opt${idx === sel.selectedIndex ? " is-sel" : ""}" data-val="${esc(o.value)}">${esc(o.textContent)}</div>`
      ).join("");

      wrap.appendChild(trigger);
      wrap.appendChild(menu);

      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        const wasOpen = wrap.classList.contains("is-open");
        $$(".cselect-wrap.is-open").forEach((w) => w.classList.remove("is-open"));
        if (!wasOpen) wrap.classList.add("is-open");
      });

      menu.addEventListener("click", (e) => {
        const optEl = e.target.closest(".cselect-opt");
        if (!optEl) return;
        e.stopPropagation();
        sel.value = optEl.dataset.val;
        $(".cselect-val", wrap).textContent = optEl.textContent;
        $$(".cselect-opt", menu).forEach((o) => o.classList.toggle("is-sel", o === optEl));
        wrap.classList.remove("is-open");
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });
  };

  /* ── modal ────────────────────────────────────────────── */
  const modalLayer = () => $("#modalLayer");
  const closeModal = () => {
    const layer = modalLayer();
    const modal = $(".modal", layer);
    if (modal) {
      modal.style.opacity = "0";
      modal.style.transform = "translate3d(0, 16px, 0) scale(0.97)";
    }
    const backdrop = $(".modal-backdrop", layer);
    if (backdrop) backdrop.style.opacity = "0";
    layer.setAttribute("aria-hidden", "true");
    setTimeout(() => {
      layer.classList.remove("is-on");
      layer.innerHTML = "";
    }, 380);
    state.modal = null;
  };
  const openModal = (html, onMount) => {
    const layer = modalLayer();
    layer.innerHTML = `<div class="modal-backdrop" data-act="modal-close"></div><div class="modal">${html}</div>`;
    upgradeSelects(layer);
    if (onMount) onMount(layer);
    void layer.offsetWidth;
    requestAnimationFrame(() => {
      layer.classList.add("is-on");
      layer.setAttribute("aria-hidden", "false");
    });
  };

  /* ── cover ⇄ workspace ────────────────────────────────── */
  const cover = () => $("#cover");
  const enterWorkspace = (view) => {
    document.body.classList.add("in-workspace");
    $("#workspace").classList.add("is-live");
    $("#workspace").setAttribute("aria-hidden", "false");
    cover().classList.add("is-out");
    document.body.style.overflow = "hidden";
    setTimeout(() => { cover().style.display = "none"; }, 950);
    if (view) showView(view);
    setTimeout(() => revealDrawerRail(), 400);
    renderReplyPopup(null);
  };
  const showCover = () => {
    document.body.classList.remove("in-workspace");
    const c = cover();
    c.style.display = "flex";
    requestAnimationFrame(() => c.classList.remove("is-out"));
    $("#workspace").classList.remove("is-live");
    $("#workspace").setAttribute("aria-hidden", "true");
    if (typeof clearRpAutoTimer === "function") clearRpAutoTimer();
  };

  /* ── router ───────────────────────────────────────────── */
  const VIEW_TITLES = {
    roles: "Job descriptions", resumes: "Résumés", candidates: "Candidates",
    calendar: "Calendar", agent: "Agent console", settings: "Settings",
  };

  const showView = (name) => {
    state.view = name;
    $$(".view").forEach((v) => v.classList.remove("is-active"));
    const view = $(`#v-${name}`);
    if (view) view.classList.add("is-active");
    $$(".nav-item").forEach((n) => n.classList.toggle("is-active", n.dataset.view === name));
    $("#crumbTitle").textContent = VIEW_TITLES[name] || name;
    revealDrawerRail();
    const workEl = $(".work");
    if (workEl) workEl.scrollTop = 0;
    else window.scrollTo(0, 0);
    if (name === "agent") setTimeout(() => $("#agentInput").focus(), 220);
  };

  const revealDrawerRail = () => {
    const active = $(".nav-item.is-active");
    const rail = $("#navRail");
    if (!active || !rail) return;
    const nav = $("#sideNav");
    const a = active.getBoundingClientRect();
    const n = nav.getBoundingClientRect();
    rail.style.transform = `translateY(${a.top - n.top}px)`;
    rail.style.height = `${a.height}px`;
    rail.classList.add("is-on");
  };

  /* ── counters anim ────────────────────────────────────── */
  const countTo = (el, to, suffix = "") => {
    if (!el) return;
    const final = Math.round(to) + suffix;
    if (document.hidden) { el.textContent = final; return; }
    const from = parseFloat(String(el.textContent).replace(/[^\d.]/g, "")) || 0;
    const start = performance.now();
    const dur = 620;
    const step = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const v = from + (to - from) * (1 - Math.pow(1 - p, 3));
      el.textContent = Math.round(v) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => { el.textContent = final; }, dur + 80);
  };

  /* ══════════ RENDER · ROLES ══════════ */
  const renderRoleOptions = () => {
    const opts = state.roles.map((r) => `<option value="${r.id}">${esc(r.title)}</option>`).join("");
    ["#uploadRole", "#candRoleFilter", "#drSlotRole"].forEach((sel) => {
      const el = $(sel);
      if (!el) return;
      const keep = el.value;
      el.innerHTML = (sel === "#candRoleFilter" ? '<option value="">All roles</option>' : "") + opts;
      if (keep) el.value = keep;
    });
    const dept = $("#deptFilter");
    if (dept) {
      const keep = dept.value;
      const depts = [...new Set(state.roles.map((r) => r.dept))].sort();
      dept.innerHTML = '<option value="">All departments</option>' + depts.map((d) => `<option>${esc(d)}</option>`).join("");
      dept.value = keep;
    }
    upgradeSelects();
  };

  const renderRoles = () => {
    const f = state.filters;
    const term = f.roleSearch.toLowerCase();
    const list = state.roles.filter((r) => {
      const hay = `${r.title} ${r.dept} ${r.skills.join(" ")}`.toLowerCase();
      return (!term || hay.includes(term)) && (!f.dept || r.dept === f.dept);
    });
    const grid = $("#roleGrid");
    if (!list.length) {
      grid.innerHTML = `<div class="table-empty" style="grid-column:1/-1">No roles match. <button class="btn btn-ghost btn-sm" data-act="new-role" style="margin-left:8px">Create one</button></div>`;
    } else {
      grid.innerHTML = list.map((r, i) => {
        const people = state.candidates.filter((c) => c.roleId === r.id);
        const strong = people.filter((c) => c.score >= 75).length;
        const pct = people.length ? Math.round((strong / people.length) * 100) : 0;
        return `
        <button class="role-card" data-role="${r.id}" style="--i:${i}">
          <div class="rc-top">
            <div>
              <span class="rc-dept">${esc(r.dept)}</span>
              <h3 class="rc-title">${esc(r.title)}</h3>
            </div>
            <span class="rc-dot" data-edit-role="${r.id}" title="Edit requirements or delete role"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M7 17 17 7M9 7h8v8"/></svg></span>
          </div>
          <div class="rc-skills">${r.skills.map((s) => `<span class="rc-skill">${esc(s)}</span>`).join("")}</div>
          <div class="rc-foot">
            <span class="rc-meta"><b>${people.length}</b> candidates · <b>${strong}</b> strong</span>
            <span class="rc-cta">Pipeline
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
            </span>
          </div>
          <i class="rc-progress" style="width:${pct}%"></i>
        </button>`;
      }).join("");
    }
    $("#rolesCount").textContent = `${state.roles.length} roles`;
    countTo($("#navCountRoles"), state.roles.length);
  };

  /* ══════════ RENDER · RÉSUMÉS ══════════ */
  const renderResumes = () => {
    const term = state.filters.resumeSearch.toLowerCase();
    const sourceList = state.resumes.length
      ? state.resumes
      : state.candidates.map((c) => ({
          id: c.id,
          candidateId: c.id,
          name: c.name,
          email: c.email,
          roleTitle: roleTitle(c.roleId),
          source: c.source,
          added: c.added,
        }));
    const list = sourceList.filter((r) => {
      if (!term) return true;
      return `${r.name} ${r.email} ${r.roleTitle}`.toLowerCase().includes(term);
    });
    const body = $("#resumeBody");
    body.innerHTML = list.map((r, i) => `
      <tr class="resume-row${r.candidateId ? ' is-clickable' : ''}"${r.candidateId ? ` data-open="${r.candidateId}"` : ''}>
        <td><div class="cell-person"><span class="avatar" style="background:${AV_BG[i % AV_BG.length]}">${initials(r.name)}</span><div class="cp-name"><b>${esc(r.name)}</b></div></div></td>
        <td class="muted-cell">${esc(r.email)}</td>
        <td>${esc(r.roleTitle)}</td>
        <td class="muted-cell">${fmtDate(r.added)}</td>
        <td><div class="row-actions">
          <button class="btn btn-ghost btn-xs" data-view-cv-resume="${r.rawId}" data-role-id="${r.candidateId ? esc((candById(r.candidateId) || {}).roleId || '') : ''}">View CV</button>
        </div></td>
      </tr>`).join("");
    $("#resumeEmpty").hidden = list.length > 0;
    $("#resumesCount").textContent = `${sourceList.length} résumés`;
    countTo($("#navCountResumes"), sourceList.length);
  };

  /* ══════════ RENDER · CANDIDATES ══════════ */
  const filteredCandidates = () => {
    const f = state.filters;
    const term = f.candSearch.toLowerCase();
    let list = state.candidates.filter((c) => {
      if (term && !`${c.name} ${c.email} ${roleTitle(c.roleId)}`.toLowerCase().includes(term)) return false;
      if (f.candRole && c.roleId !== f.candRole) return false;
      if (f.candStatus && c.status !== f.candStatus) return false;
      if (f.candTab === "strong" && c.score < 75) return false;
      if (f.candTab === "pipeline" && !["Screening", "Interview", "Offer"].includes(c.status)) return false;
      if (f.candTab === "selected" && c.status !== "Offer" && c.status !== "Hired") return false;
      return true;
    });
    const sort = f.candSort;
    list.sort((a, b) => {
      if (sort === "score-asc") return a.score - b.score;
      if (sort === "name-asc") return a.name.localeCompare(b.name);
      return b.score - a.score;
    });
    return list;
  };

  const renderCandidates = () => {
    const list = filteredCandidates();
    const body = $("#candBody");
    body.innerHTML = list.map((c, i) => {
      const role = roleTitle(c.roleId);
      const sel = state.selected.has(c.id);
      return `
      <tr data-open="${c.id}">
        <td class="col-check"><input type="checkbox" class="cbx" data-select="${c.id}" ${sel ? "checked" : ""}></td>
        <td><div class="cell-person"><span class="avatar" style="background:${AV_BG[i % AV_BG.length]}">${initials(c.name)}</span><div class="cp-name"><b>${esc(c.name)}</b><small>${esc(c.email)}</small></div></div></td>
        <td class="muted-cell">${esc(role)}</td>
        <td><div class="score-wrap"><div class="score-bar"><i style="--w:${c.score}%"></i></div><b>${c.score}%</b></div></td>
        <td><span class="status-badge ${STATUS_CLASS[c.status] || "st-new"}">${c.status}</span></td>
        <td class="muted-cell" style="font-size:.75rem">${esc(c.email)}</td>
        <td><div class="row-actions">
          ${c.resumeId ? `<button class="btn btn-ghost btn-xs" data-view-cv-cand="${c.id}">View CV</button>` : ""}
          <button class="btn btn-ghost btn-xs" data-open="${c.id}">Review</button>
        </div></td>
      </tr>`;
    }).join("");
    $("#candEmpty").hidden = list.length > 0;
    $("#candCount").textContent = `${list.length} of ${state.candidates.length}`;

    const strong = state.candidates.filter((c) => c.score >= 75).length;
    const pipeline = state.candidates.filter((c) => ["Screening", "Interview", "Offer"].includes(c.status)).length;
    const chosen = state.candidates.filter((c) => c.status === "Offer" || c.status === "Hired").length;
    $("#segStrong").textContent = strong;
    $("#segPipeline").textContent = pipeline;
    $("#segSelected").textContent = chosen;
    $$("#candTabs .seg").forEach((b) => b.classList.toggle("is-active", b.dataset.tab === state.filters.candTab));
    $("#clearRoleFilter").hidden = !state.filters.candRole;
    $("#tbPipeline").textContent = pipeline;

    countTo($("#navCountCands"), state.candidates.length);
    renderBatchBar();
    renderStats();
  };

  const renderBatchBar = () => {
    const n = state.selected.size;
    const bar = $("#batchBar");
    bar.classList.toggle("is-on", n > 0);
    $("#batchCount").textContent = `${n} selected`;
    const all = $("#selectAllCand");
    const visible = filteredCandidates();
    all.checked = visible.length > 0 && visible.every((c) => state.selected.has(c.id));
    all.indeterminate = !all.checked && visible.some((c) => state.selected.has(c.id));
  };

  /* ══════════ DRAWER ══════════ */
  const ROUNDS = ["Screen call", "Technical round", "System design", "Founder round"];

  const openDrawer = (id) => {
    const c = candById(id);
    if (!c) return;
    state.drawerId = id;
    state.drawerTab = "eval";
    const role = roleById(c.roleId) || { title: "Unassigned", skills: [] };
    $("#drAvatar").textContent = initials(c.name);
    $("#drName").textContent = c.name;
    $("#drScore").textContent = `${c.score}% fit`;
    $("#drStatus").className = `status-badge ${STATUS_CLASS[c.status] || "st-new"}`;
    $("#drStatus").textContent = c.status;
    $("#drRole").textContent = role.title;
    $("#drEmail").textContent = c.email;
    const phoneEl = $("#drPhone");
    if (phoneEl) phoneEl.textContent = c.phone || "No phone";
    $("#drNotes").value = c.notes || "";
    $("#drOutcome").value = c.status === "Rejected" ? "Failed" : c.status === "New" ? "Pending" : "Completed";
    $("#drRoundName").textContent = ROUNDS[c.round] || ROUNDS[0];
    $("#drDate").value = `${c.added}T10:00`;
    $("#drRingFill").style.strokeDashoffset = `${113 - (113 * c.score) / 100}`;
    $("#drRingTxt").textContent = c.score;
    $("#drExplain").textContent = c.explanation || `${c.score}% semantic overlap with ${role.title}.`;
    renderDrawerSkills(c, role);
    $("#drSummary").textContent = c.ai || "No summary yet — generate one for this candidate.";
    $("#drQuestions").innerHTML = (c.questions || []).map((q) => `<li>${esc(q)}</li>`).join("") || '<li style="color:var(--muted-2)">Generate a set of tailored questions.</li>';
    $("#drEmailSubject").value = "";
    $("#drEmailBody").value = "";
    $("#drSlotDate").value = isoDate(addDays(2));
    renderDrawerStages(c);
    renderDrawerMeetings(c);
    switchDrawerTab("eval");
    upgradeSelects($("#drawer"));

    const layer = $("#drawerLayer");
    requestAnimationFrame(() => {
      layer.classList.add("is-on");
      layer.setAttribute("aria-hidden", "false");
    });
  };

  const closeDrawer = () => {
    const layer = $("#drawerLayer");
    layer.classList.remove("is-on");
    layer.setAttribute("aria-hidden", "true");
    state.drawerId = null;
  };

  const switchDrawerTab = (tab) => {
    state.drawerTab = tab;
    $$(".dtab").forEach((b) => b.classList.toggle("is-active", b.dataset.dtab === tab));
    $$(".dpanel").forEach((p) => p.classList.toggle("is-active", p.id === `dr-panel-${tab}`));
    const c = candById(state.drawerId);
    if (tab === "ai" && c) {
      $("#drRingFill").style.strokeDashoffset = "113";
      requestAnimationFrame(() => {
        $("#drRingFill").style.strokeDashoffset = `${113 - (113 * c.score) / 100}`;
      });
    }
    if (tab === "outreach" && c) {
      renderDrawerMeetings(c);
      if (!$("#drEmailSubject").value.trim() && !$("#drEmailBody").value.trim()) {
        draftEmail(true);
      }
    }
  };

  const skillMatchesJd = (skill, role) => {
    if (!skill || !role) return false;
    const sk = skill.toLowerCase().trim();
    const fallbackByTitle = {
      sde: "python sql fastapi rest apis docker git linux postgresql",
      ml: "python pytorch tensorflow scikit-learn mlops nlp llms rag",
      ai: "python pytorch llms rag langchain nlp machine learning deep learning",
      frontend: "react typescript javascript html css next.js",
      devops: "docker kubernetes aws terraform ci/cd linux",
      data: "python sql pandas numpy scikit-learn experimentation",
      "full stack": "node.js react postgresql typescript python rest apis git",
    };
    const titleLow = (role.title || "").toLowerCase();
    const extra = Object.entries(fallbackByTitle)
      .filter(([k]) => titleLow.includes(k))
      .map(([, v]) => v)
      .join(" ");
    const jdHay = `${titleLow} ${(role.skills || []).join(" ")} ${role.desc || ""} ${extra}`.toLowerCase();
    if (!sk || !jdHay) return false;
    if (jdHay.includes(sk)) return true;
    const tokens = sk.split(/[\s/+-]+/).filter((t) => t.length > 2);
    return tokens.some((t) => jdHay.includes(t));
  };

  const renderDrawerSkills = (c, role) => {
    const wrap = $("#drSkills");
    const cntEl = $("#drSkillMatchCount");
    if (!wrap) return;
    const skills = c.skills || [];
    let matched = 0;
    wrap.innerHTML = skills.length
      ? skills.map((s) => {
          const hit = skillMatchesJd(s, role);
          if (hit) matched += 1;
          return `<span class="rc-skill${hit ? " is-match" : ""}">${esc(s)}</span>`;
        }).join("")
      : '<span class="muted-text" style="font-size:.76rem">No skills extracted yet.</span>';
    if (cntEl) cntEl.textContent = `${matched} matched with JD`;
  };

  const renderDrawerStages = (c) => {
    const idx = STAGES.indexOf(statusOf(c));
    $("#drStages").innerHTML = STAGES.map((s, i) => {
      const cls = i < idx ? "done" : i === idx ? "now" : "";
      return `<button class="stage-lg ${cls}" data-stage="${s}"><i></i>${s}</button>`;
    }).join("");
  };

  const renderDrawerMeetings = (c) => {
    const list = state.slots.filter((s) => s.candidateId === c.id);
    $("#drMeetings").innerHTML = list.length
      ? list.map((s) => `
        <div class="meeting-item">
          <span class="mi-dot"></span>
          <div><b>${esc(s.title)}</b><small>${fmtDate(s.date)} · ${s.time}</small></div>
          ${s.link ? `<a class="mi-link" href="${esc(s.link)}" target="_blank" rel="noopener noreferrer">Join Meet</a>` : ""}
        </div>`).join("")
      : '<p class="muted-text" style="font-size:.76rem">Nothing booked for this candidate yet.</p>';
  };

  /* ══════════ RENDER · CALENDAR ══════════ */
  const monthName = (d) => d.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const renderCalendar = () => {
    const cursor = state.cal.cursor;
    $("#calLabel").textContent = monthName(cursor);
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const startDow = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const prevDays = new Date(cursor.getFullYear(), cursor.getMonth(), 0).getDate();
    const cells = [];

    for (let i = startDow - 1; i >= 0; i--) cells.push({ d: prevDays - i, out: true, date: null });
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ d, out: false, date: isoDate(new Date(cursor.getFullYear(), cursor.getMonth(), d)) });
    }
    while (cells.length % 7 !== 0) cells.push({ d: cells.length, out: true, date: null });

    const todayIso = isoDate(new Date());
    $("#calDays").innerHTML = cells.map((cell) => {
      const dots = cell.date
        ? state.slots.filter((s) => s.date === cell.date).map((s) => `<i class="${/screen/i.test(s.title) ? "scr" : ""}"></i>`).join("")
        : "";
      const cls = [
        "cal-day", cell.out ? "is-out" : "",
        cell.date === todayIso ? "is-today" : "",
        cell.date && cell.date === state.cal.selected ? "is-sel" : "",
      ].join(" ");
      return `<button class="${cls}" ${cell.date ? `data-day="${cell.date}"` : "disabled"}>
        <span class="dnum">${cell.d}</span>
        <span class="cal-dots">${dots}</span>
      </button>`;
    }).join("");

    const sel = state.cal.selected;
    const dt = new Date(sel + "T00:00:00");
    $("#calPanelDow").textContent = dt.toLocaleDateString("en-US", { weekday: "long" });
    $("#calPanelDate").textContent = dt.toLocaleDateString("en-US", { month: "long", day: "numeric" });
    const daySlots = state.slots.filter((s) => s.date === sel).sort((a, b) => a.time.localeCompare(b.time));
    $("#calPanelCount").textContent = daySlots.length;
    const shiftBtn = $("#btnShiftDay");
    if (shiftBtn) shiftBtn.hidden = daySlots.length === 0;
    $("#calPanelList").innerHTML = daySlots.length
      ? daySlots.map((s) => {
          const c = candById(s.candidateId);
          return `<div class="cal-slot">
            <span class="cal-slot-time">${s.time}</span>
            <div class="cal-slot-body"><b>${esc(c ? c.name : "Candidate")}</b><small>${esc(s.title)} · ${esc(roleTitle(c ? c.roleId : ""))}</small></div>
          </div>`;
        }).join("")
      : '<div class="cal-empty">No interviews on this day.</div>';

    $("#calBooked").textContent = `${state.slots.length} booked`;
    $("#tbBooked").textContent = state.slots.length;
    $("#agendaCount").textContent = state.slots.length;
    countTo($("#navCountSlots"), state.slots.length);
    renderAgenda();
  };

  const renderAgenda = () => {
    const list = [...state.slots].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    $("#calAgendaBody").innerHTML = list.length
      ? list.map((s) => {
          const c = candById(s.candidateId);
          return `<tr>
            <td class="muted-cell">${fmtDate(s.date)} · ${s.time}</td>
            <td><b style="font-weight:500">${esc(c ? c.name : "—")}</b></td>
            <td class="muted-cell">${esc(c ? roleTitle(c.roleId) : "—")}</td>
            <td>${esc(s.title)}</td>
            <td class="muted-cell" style="font-size:.74rem">${s.link ? "Meet link" : "—"}</td>
            <td><div class="row-actions"><button class="btn btn-ghost btn-xs" data-open="${s.candidateId}">Candidate</button></div></td>
          </tr>`;
        }).join("")
      : '<tr><td colspan="6" class="table-empty">Nothing scheduled yet.</td></tr>';
  };

  /* ══════════ RENDER · SETTINGS ══════════ */
  const renderStats = () => {
    const set = (sel, v) => { const el = $(sel); if (el) el.textContent = v; };
    set("#stRoles", state.roles.length);
    set("#stCands", state.candidates.length);
    set("#stSlots", state.slots.length);
    set("#stAvg", `${avgScore()}%`);
    set("#stEmails", state.emails);
  };

  const renderTemplates = () => {
    const key = $("#tplSelect").value || "interview";
    const t = state.templates[key];
    $("#tplSubject").value = t.subject;
    $("#tplBody").value = t.body;
  };

  /* ══════════ MODALS ══════════ */
  const openNewRoleModal = () => {
    openModal(`
      <div class="modal-head">
        <div><h2>Create a role</h2><p>New requisitions join the pipeline immediately.</p></div>
        <button class="icon-btn" data-act="modal-close"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <form class="modal-body" id="roleForm">
        <label class="field"><span>Job title</span><input class="input" name="title" required placeholder="e.g. Staff Frontend Engineer" /></label>
        <div class="field-row">
          <label class="field"><span>Department</span><input class="input" name="dept" placeholder="Platform" /></label>
          <label class="field"><span>Required skills</span><input class="input" name="skills" placeholder="React, TypeScript" /></label>
        </div>
        <label class="field"><span>Description</span><textarea class="input" name="desc" rows="4" placeholder="What this person owns…"></textarea></label>
        <div class="modal-foot">
          <button type="button" class="btn btn-ghost" data-act="modal-close">Cancel</button>
          <button type="submit" class="btn btn-dark">Create role</button>
        </div>
      </form>`,
      (layer) => {
        $("#roleForm", layer).addEventListener("submit", async (e) => {
          e.preventDefault();
          const data = new FormData(e.target);
          const title = (data.get("title") || "Untitled role").toString().trim();
          const dept = (data.get("dept") || "General").toString().trim() || "General";
          const desc = (data.get("desc") || "").toString().trim() || `Job Description for ${title}`;
          const skillsStr = (data.get("skills") || "").toString().trim();
          try {
            await apiFetch("/jds/", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                title,
                department: dept,
                description: desc,
                required_skills: skillsStr,
              }),
            });
            closeModal();
            await loadFromBackend();
            toast(`“${title}” created`);
          } catch (err) {
            toast(`Failed to create role: ${err.message}`, "warn");
          }
        });
      });
  };

  const openEditRoleModal = (role) => {
    if (!role) return;
    let skillsList = [...(role.skills || [])];
    openModal(`
      <div class="modal-head">
        <div><h2>Edit job description</h2><p>Update requirements or required skills for ${esc(role.title)}.</p></div>
        <button class="icon-btn" data-act="modal-close"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <form class="modal-body" id="editRoleForm">
        <div class="field-row">
          <label class="field"><span>Job title</span><input class="input" name="title" required value="${esc(role.title)}" /></label>
          <label class="field"><span>Department</span><input class="input" name="dept" value="${esc(role.dept)}" /></label>
        </div>
        <div class="field">
          <span>Required skills</span>
          <div class="skills-editor" id="editSkillsWrap">
            <input class="skills-add-input" id="editSkillsInput" type="text" placeholder="Type skill & press Enter…" />
          </div>
          <input type="hidden" name="skills" id="editSkillsHidden" value="${esc(skillsList.join(", "))}" />
        </div>
        <label class="field"><span>Requirements &amp; description</span><textarea class="input" name="desc" rows="5" placeholder="Role requirements and responsibilities…">${esc(role.desc || "")}</textarea></label>
        <div class="modal-foot">
          ${state.debugMode ? `<button type="button" class="btn btn-ghost" style="color:var(--red);margin-right:auto" data-del-role="${esc(role.id)}">Delete role</button>` : ""}
          <button type="button" class="btn btn-ghost" data-act="modal-close">Cancel</button>
          <button type="submit" class="btn btn-dark">Save changes</button>
        </div>
      </form>`,
      (layer) => {
        const wrap = $("#editSkillsWrap", layer);
        const inp = $("#editSkillsInput", layer);
        const hid = $("#editSkillsHidden", layer);

        const renderChips = () => {
          $$(".skill-chip", wrap).forEach((el) => el.remove());
          skillsList.forEach((sk, idx) => {
            const chip = document.createElement("span");
            chip.className = "skill-chip";
            chip.innerHTML = `${esc(sk)}<button type="button" class="skill-chip-x" data-rm-skill="${idx}" title="Remove">×</button>`;
            wrap.insertBefore(chip, inp);
          });
          hid.value = skillsList.join(", ");
        };
        renderChips();

        wrap.addEventListener("click", (e) => {
          const rm = e.target.closest("[data-rm-skill]");
          if (rm) {
            e.preventDefault();
            skillsList.splice(Number(rm.dataset.rmSkill), 1);
            renderChips();
            return;
          }
          inp.focus();
        });

        const commitInput = () => {
          const raw = inp.value.trim();
          if (!raw) return;
          raw.split(",").map((s) => s.trim()).filter(Boolean).forEach((s) => {
            if (!skillsList.some((x) => x.toLowerCase() === s.toLowerCase())) skillsList.push(s);
          });
          inp.value = "";
          renderChips();
        };

        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            commitInput();
          } else if (e.key === "Backspace" && !inp.value && skillsList.length) {
            skillsList.pop();
            renderChips();
          }
        });
        inp.addEventListener("blur", commitInput);

        $("#editRoleForm", layer).addEventListener("submit", async (e) => {
          e.preventDefault();
          commitInput();
          const data = new FormData(e.target);
          const title = (data.get("title") || role.title).toString().trim();
          const dept = (data.get("dept") || "General").toString().trim() || "General";
          const desc = (data.get("desc") || "").toString().trim();
          const skillsStr = hid.value.trim();
          try {
            await apiFetch(`/jds/${role.id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                title,
                department: dept,
                description: desc,
                required_skills: skillsStr,
              }),
            });
            closeModal();
            await loadFromBackend();
            toast(`“${title}” updated`);
          } catch (err) {
            toast(`Update failed: ${err.message}`, "warn");
          }
        });
      });
  };

  const openBatchModal = () => {
    if (!state.selected.size) return toast("Select candidates first", "warn");
    const chosen = state.candidates.filter((c) => state.selected.has(c.id));
    const others = filteredCandidates().filter((c) => !state.selected.has(c.id));
    openModal(`
      <div class="modal-head">
        <div><h2>Confirm recruiter decision</h2><p>${chosen.length} candidate${chosen.length > 1 ? "s" : ""} move forward; ${others.length} receive a considered reply.</p></div>
        <button class="icon-btn" data-act="modal-close"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <div class="modal-body">
        <div class="modal-summary">
          <span class="pill-ok">${chosen.length} advancing to interview</span>
          <span class="pill-no">${others.length} rejection notices</span>
        </div>
        <div class="modal-list">
          ${chosen.map((c) => `<div class="modal-row"><span class="avatar" style="background:#ecfdf5;color:#047857">${initials(c.name)}</span><b>${esc(c.name)}</b><small>${esc(roleTitle(c.roleId))}</small><span class="spacer"></span><span class="status-badge st-hired">advance</span></div>`).join("")}
        </div>
        <p class="panel-note">Templated emails are drafted from Settings and “sent” through the simulated queue. Nothing leaves this page.</p>
        <div class="modal-foot">
          <button class="btn btn-ghost" data-act="modal-close">Cancel</button>
          <button class="btn btn-dark" data-act="confirm-batch">Confirm &amp; send notifications</button>
        </div>
      </div>`);
  };

  const confirmBatch = async () => {
    const selectedIds = Array.from(state.selected).map((id) => Number(id));
    const jdId = state.filters.candRole ? Number(state.filters.candRole) : null;
    try {
      await apiFetch("/candidates/batch-decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jd_id: jdId,
          selected_candidate_ids: selectedIds,
        }),
      });
      state.selected.clear();
      closeModal();
      await loadFromBackend();
      toast("Batch decisions saved & notifications dispatched");
    } catch (err) {
      toast(`Batch decision failed: ${err.message}`, "warn");
    }
  };

  const openBookSlotModal = (defaultCandId = null) => {
    const candOpts = state.candidates.map((c) => `<option value="${c.id}" ${String(c.id) === String(defaultCandId) ? "selected" : ""}>${esc(c.name)} · ${esc(roleTitle(c.roleId))}</option>`).join("");
    openModal(`
      <div class="modal-head">
        <div><h2>Book an interview slot</h2><p>The slot appears on the calendar immediately.</p></div>
        <button class="icon-btn" data-act="modal-close"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <form class="modal-body" id="slotForm">
        <label class="field"><span>Candidate</span><select class="select" name="candidateId">${candOpts}</select></label>
        <label class="field"><span>Round</span><input class="input" name="title" value="Technical round" /></label>
        <div class="field-row">
          <label class="field"><span>Date</span><input class="input" name="date" type="date" value="${state.cal.selected}" required /></label>
          <label class="field"><span>Time</span><input class="input" name="time" type="time" value="10:00" required /></label>
        </div>
        <label class="field"><span>Meeting link</span><input class="input" name="link" type="url" placeholder="https://meet.google.com/…" /></label>
        <div class="modal-foot">
          <button type="button" class="btn btn-ghost" data-act="modal-close">Cancel</button>
          <button type="submit" class="btn btn-dark">Book slot</button>
        </div>
      </form>`,
      (layer) => {
        $("#slotForm", layer).addEventListener("submit", async (e) => {
          e.preventDefault();
          const d = new FormData(e.target);
          const candidateId = d.get("candidateId");
          const date = d.get("date").toString();
          const time = d.get("time").toString();
          const title = (d.get("title") || "Interview").toString();
          const link = (d.get("link") || "").toString();
          try {
            await apiFetch(`/meetings/candidate/${candidateId}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                title,
                scheduled_at: `${date}T${time}:00`,
                meeting_link: link,
                duration_minutes: 45,
              }),
            });
            state.cal.selected = date;
            closeModal();
            await loadFromBackend();
            toast(`Interview booked · ${fmtDate(date)} ${time}`);
          } catch (err) {
            toast(`Booking failed: ${err.message}`, "warn");
          }
        });
      });
  };

  const openResetModal = () => {
    openModal(`
      <div class="modal-head">
        <div><h2>Reset demo data</h2><p>Restores the seeded bench and clears every change you made.</p></div>
        <button class="icon-btn" data-act="modal-close"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <div class="modal-body">
        <p class="panel-note">Roles, candidates, interviews, templates and sent mail all return to their initial state. This cannot be undone.</p>
        <div class="modal-foot">
          <button class="btn btn-ghost" data-act="modal-close">Keep my changes</button>
          <button class="btn btn-dark" data-act="do-reset">Reset workspace</button>
        </div>
      </div>`);
  };

  const resetWorkspace = () => {
    state.roles = seedRoles();
    state.candidates = seedPeople();
    state.slots = seedSlots();
    state.templates = seedTemplates();
    state.emails = 0;
    state.agent = [];
    state.selected.clear();
    state.filters = { roleSearch: "", dept: "", resumeSearch: "", candSearch: "", candRole: "", candStatus: "", candSort: "score-desc", candTab: "all" };
    state.cal.selected = isoDate(new Date());
    closeModal();
    closeDrawer();
    renderAll();
    renderAgent();
  };

  /* ══════════ AGENT (Live Backend NLP Chatbox) ══════════ */
  const findCandidateMatch = (name, sub = "", candId = "") => {
    if (candId) {
      const byId = candById(String(candId));
      if (byId) return byId;
    }
    const cleanName = String(name || "").trim().toLowerCase();
    const cleanSub = String(sub || "").trim().toLowerCase();
    if (!cleanName) return null;
    if (cleanSub) {
      const exactWithSub = state.candidates.find((c) =>
        c.name.toLowerCase() === cleanName &&
        ((c.email && cleanSub.includes(c.email.toLowerCase())) ||
         (roleTitle(c.roleId) && cleanSub.includes(roleTitle(c.roleId).toLowerCase())))
      );
      if (exactWithSub) return exactWithSub;
    }
    return (
      state.candidates.find((c) => c.name.toLowerCase() === cleanName) ||
      state.candidates.find((c) => c.name.toLowerCase().includes(cleanName) || cleanName.includes(c.name.toLowerCase())) ||
      null
    );
  };

  const formatAgentHtml = (text = "") => {
    const lines = String(text).split(/\r?\n/);
    const html = [];
    let inList = false;
    let cards = [];

    const closeList = () => { if (inList) { html.push("</ul>"); inList = false; } };
    const openList = () => { if (!inList) { html.push("<ul>"); inList = true; } };
    const flushCards = () => {
      if (!cards.length) return;
      html.push(
        `<div class="agent-cand-list">${cards.map((c, idx) => {
          const matched = findCandidateMatch(c.name, c.sub, c.candId);
          const openAttr = matched ? ` data-open="${esc(matched.id)}" title="Click to view ${esc(matched.name)}'s profile"` : "";
          const clickCls = matched ? " is-clickable" : "";
          return `
          <div class="agent-cand-card${clickCls}" style="--ci:${idx}"${openAttr}>
            <div class="agent-cand-head">
              <div class="agent-cand-title">
                <b>${esc(c.name)}</b>
                ${c.sub ? `<span class="agent-cand-sub">${esc(c.sub)}</span>` : ""}
              </div>
              <div class="agent-cand-badges">
                ${c.score ? `<span class="agent-cand-score">${esc(c.score)} match</span>` : ""}
                ${c.status ? `<span class="agent-cand-status">${esc(c.status)}</span>` : ""}
              </div>
            </div>
            ${c.extras.length ? `<div class="agent-cand-extra">${c.extras.map((x) => `<div class="agent-cand-line">${inlineFmt(x, false)}</div>`).join("")}</div>` : ""}
          </div>`;
        }).join("")}</div>`
      );
      cards = [];
    };

    const inlineFmt = (s, linkNames = true) => esc(s)
      .replace(/\*\*([^*]+)\*\*/g, (_, inner) => {
        if (linkNames) {
          const matched = findCandidateMatch(inner);
          if (matched) {
            return `<button type="button" class="agent-cand-link" data-open="${esc(matched.id)}" title="Open ${esc(matched.name)}'s profile">${inner}</button>`;
          }
        }
        return `<b>${inner}</b>`;
      })
      .replace(/\*([^*]+)\*/g, "<em>$1</em>");

    const parseCandidateLine = (raw) => {
      const plain = raw.replace(/\*/g, "").replace(/^(?:[•*-]|#\d+)\s+/, "").replace(/\[ID:\d+\]\s*/gi, "").trim();
      const matchScore = plain.match(/\bMatch(?:\s+Score)?:\s*(\d+(?:\.\d+)?%)/i);
      const matchStatus = plain.match(/\bStatus:\s*([A-Za-z ]+)/i);
      if (!matchScore && !matchStatus) return null;
      const headPart = plain.split(/\s*[—\-|]\s*Match(?:\s+Score)?:/i)[0].trim();
      let name = headPart;
      let sub = "";
      let candId = "";
      const paren = headPart.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      if (paren) {
        name = paren[1].trim();
        const inner = paren[2].trim();
        const cidMatch = inner.match(/^Candidate #(\d+)$/i);
        if (cidMatch) candId = cidMatch[1];
        else sub = inner;
      }
      return {
        name: name || "Candidate",
        sub,
        candId,
        score: matchScore ? matchScore[1] : "",
        status: matchStatus ? matchStatus[1].trim() : "",
        extras: [],
      };
    };

    const stripToolNoise = (s) => String(s || "")
      .replace(/`?(?:send_candidate_email|generate_email|list_candidates|list_resumes|list_job_descriptions|hire_for_role|schedule_and_email_candidates|batch_decision_on_candidates|process_candidate|rank_candidates_for_jd|get_ranked_candidates|generate_candidate_summary|generate_interview_questions|update_candidate_status|create_job_description)`?/gi, "")
      .replace(/\s*\(?\s*(?:using|via|with)\s+\.?\)?/gi, "")
      .replace(/\(\s*\)/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();

    let inQuote = false;
    const closeQuote = () => { if (inQuote) { html.push("</div>"); inQuote = false; } };
    const openQuote = () => { if (!inQuote) { html.push('<div class="agent-quote">'); inQuote = true; } };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        closeList();
        closeQuote();
        continue;
      }
      if (/^(?:---+|\*\*\*+)$/.test(line)) {
        closeList();
        closeQuote();
        flushCards();
        html.push('<hr class="agent-rule" />');
        continue;
      }
      if (/^>\s*/.test(line)) {
        closeList();
        flushCards();
        openQuote();
        const qText = line.replace(/^>\s*/, "").trim();
        if (qText) html.push(`<p>${inlineFmt(stripToolNoise(qText))}</p>`);
        continue;
      }
      closeQuote();
      const cand = parseCandidateLine(line);
      if (cand) {
        closeList();
        cards.push(cand);
        continue;
      }
      if (/^(?:Extracted Skills|Summary|Key Competencies):/i.test(line.replace(/\*/g, ""))) {
        if (cards.length) {
          cards[cards.length - 1].extras.push(line);
          continue;
        }
        flushCards();
        openList();
        html.push(`<li><span>${inlineFmt(line)}</span></li>`);
        continue;
      }
      flushCards();
      if (/^(?:[•*-]\s+)/.test(line)) {
        openList();
        const cleaned = stripToolNoise(line.replace(/^[•*-]\s+/, ""));
        if (cleaned) html.push(`<li><span>${inlineFmt(cleaned)}</span></li>`);
        continue;
      }
      closeList();
      const cleanLine = stripToolNoise(line);
      if (cleanLine) html.push(`<p>${inlineFmt(cleanLine)}</p>`);
    }
    closeList();
    closeQuote();
    flushCards();
    return html.join("");
  };

  const buildAgentMsgHtml = (m, isEntering = false, msgIdx = null) => {
    const enterCls = isEntering ? " is-entering" : "";
    if (m.role === "user") return `<div class="msg msg-user${enterCls}">${esc(m.text)}</div>`;
    const actions = m.actions.length
      ? `<div class="agent-actions">${m.actions.map((a) => `<span><i></i>${esc(a)}</span>`).join("")}</div>`
      : "";
    const list = m.list.length ? `<ul>${m.list.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : "";
    const options = (m.options && m.options.length)
      ? `<div class="agent-options">${m.options.map((o) => `<button class="agent-opt-btn" data-cmd="${esc(o.command)}"${o.rocket ? ' data-rocket="1"' : ""}>${esc(o.label)}</button>`).join("")}</div>`
      : "";
    const idxVal = msgIdx !== null ? msgIdx : Math.max(0, state.agent.indexOf(m));
    const reportBtn = m.reported
      ? `<div class="agent-msg-foot"><button type="button" class="agent-report-btn is-reported" title="Reported to developer log"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 6 9 17l-5-5"/></svg>Reported</button></div>`
      : `<div class="agent-msg-foot"><button type="button" class="agent-report-btn" data-agent-report="${idxVal}" title="Report an issue with this reply"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>Report</button></div>`;
    return `<div class="msg msg-agent${enterCls}"><span class="msg-av">AI</span><div class="msg-bubble">${formatAgentHtml(m.text)}${list}${options}${actions}${reportBtn}</div></div>`;
  };

  const renderAgentHistory = () => {
    const listEl = $("#agentHistList");
    if (!listEl) return;
    if (!state.agentSessions.length) {
      listEl.innerHTML = `<div class="agent-hist-empty">No past chats yet.</div>`;
      return;
    }
    listEl.innerHTML = state.agentSessions.map((s) => `
      <div class="agent-hist-item${String(state.agentSessionId) === String(s.id) ? " is-active" : ""}" data-agent-session="${s.id}" title="${esc(s.title)}">
        <span class="agent-hist-title">${esc(s.title)}</span>
        <button type="button" class="agent-hist-del" data-agent-del="${s.id}" title="Delete chat">×</button>
      </div>`).join("");
  };

  const saveAgentSession = async () => {
    if (!state.agent.length) return;
    try {
      const saved = await apiFetch("/agent/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: state.agentSessionId,
          messages: state.agent,
        }),
      });
      state.agentSessionId = saved.id;
      try { localStorage.setItem("rw_agent_session_id", String(saved.id)); } catch {}
      const listRes = await apiFetch("/agent/sessions");
      state.agentSessions = listRes.sessions || [];
      renderAgentHistory();
    } catch {
      // silent background save
    }
  };

  const loadAgentHistory = async () => {
    try {
      const listRes = await apiFetch("/agent/sessions");
      state.agentSessions = listRes.sessions || [];
      let savedId = null;
      try { savedId = localStorage.getItem("rw_agent_session_id"); } catch {}
      const targetId = savedId && state.agentSessions.some((s) => String(s.id) === String(savedId))
        ? savedId
        : (state.agentSessions[0] ? state.agentSessions[0].id : null);
      if (targetId) {
        const detail = await apiFetch(`/agent/sessions/${targetId}`);
        state.agentSessionId = detail.id;
        state.agent = detail.messages || [];
        renderAgent();
      }
      renderAgentHistory();
    } catch {
      renderAgentHistory();
    }
  };

  const scrollAgentToBottom = () => {
    const log = $("#agentLog");
    if (!log) return;
    requestAnimationFrame(() => {
      log.scrollTo({ top: log.scrollHeight, behavior: "smooth" });
    });
  };

  const agentMsg = (role, text, extra = {}) => {
    const item = {
      role,
      text,
      actions: extra.actions || [],
      list: extra.list || [],
      options: extra.options || [],
    };
    const wasEmpty = state.agent.length === 0;
    state.agent.push(item);

    const idx = state.agent.length - 1;

    const log = $("#agentLog");
    if (log) {
      if (wasEmpty) log.innerHTML = "";
      log.insertAdjacentHTML("beforeend", buildAgentMsgHtml(item, true, idx));
      scrollAgentToBottom();
    }
    countTo($("#agentCount"), state.agent.filter((m) => m.role === "agent").length);
  };

  const renderAgent = () => {
    const log = $("#agentLog");
    if (!state.agent.length) {
      log.innerHTML = `
        <div class="msg msg-agent">
          <span class="msg-av">AI</span>
          <div class="msg-bubble">
            <p>Connected to the live AI recruitment assistant. Choose a quick question below or ask me to shortlist, rank, or schedule candidates for any open role.</p>
          </div>
        </div>`;
    } else {
      log.innerHTML = state.agent.map((m, i) => buildAgentMsgHtml(m, false, i)).join("");
    }
    countTo($("#agentCount"), state.agent.filter((m) => m.role === "agent").length);
    if (log) log.scrollTop = log.scrollHeight;
  };

  const showAgentTyping = () => {
    const el = document.createElement("div");
    el.className = "msg msg-agent is-entering";
    el.innerHTML = `<span class="msg-av">AI</span><div class="msg-bubble"><div class="typing"><i></i><i></i><i></i></div></div>`;
    $("#agentLog").appendChild(el);
    scrollAgentToBottom();
    return el;
  };

  const runAgent = async (raw, displayText = null) => {
    const cmd = raw.trim();
    if (!cmd) return;
    const historySnapshot = state.agent.slice(-6).map((m) => ({ role: m.role, text: m.text }));
    agentMsg("user", displayText || cmd);
    $("#agentInput").value = "";
    const typingEl = showAgentTyping();
    try {
      const data = await apiFetch("/agent/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instruction: cmd, history: historySnapshot }),
      });
      typingEl.remove();
      const TOOL_LABELS = {
        hire_for_role: "Shortlisted role pool",
        list_candidates: "Searched candidate pool",
        list_resumes: "Checked résumé repository",
        list_job_descriptions: "Reviewed open roles",
        generate_email: "Drafted email",
        send_candidate_email: "Dispatched email",
        schedule_and_email_candidates: "Scheduled & notified",
        rank_candidates_for_jd: "Ranked candidates",
        get_ranked_candidates: "Fetched ranked matches",
        generate_candidate_summary: "Generated AI summary",
        generate_interview_questions: "Prepared interview questions",
        update_candidate_status: "Updated pipeline stage",
        process_candidate: "Processed candidate pipeline",
        create_job_description: "Created job role",
      };
      const actionLabels = (data.actions || [])
        .filter((a) => a.result && a.result.success !== false)
        .map((a) => TOOL_LABELS[a.tool] || String(a.tool).replace(/_/g, " "))
        .filter((v, i, arr) => arr.indexOf(v) === i);
      agentMsg("agent", data.summary || "Task completed.", {
        actions: actionLabels,
        options: data.options || [],
      });
      await saveAgentSession();
      await loadFromBackend();
      toast("Agent execution complete");
    } catch (err) {
      typingEl.remove();
      agentMsg("agent", `Error: ${err.message}`);
      await saveAgentSession();
      toast(`Agent error: ${err.message}`, "warn");
    }
  };

  /* ══════════ DRAWER ACTIONS ══════════ */
  const saveEval = async () => {
    const c = candById(state.drawerId);
    if (!c) return;
    const outcome = $("#drOutcome").value;
    const notes = $("#drNotes").value;
    let newStatus = c.status;
    if (outcome === "Completed") newStatus = c.status === "New" ? "Screening" : STAGES[Math.min(STAGES.indexOf(c.status) + 1, 4)];
    if (outcome === "Failed") newStatus = "Rejected";
    try {
      await Promise.all([
        apiFetch(`/candidates/${c.id}/status`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        }),
        apiFetch(`/candidates/${c.id}/notes`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notes }),
        }),
      ]);
      c.notes = notes;
      c.status = newStatus;
      if ($("#drDate").value) c.added = $("#drDate").value.slice(0, 10);
      $("#drStatus").className = `status-badge ${STATUS_CLASS[c.status] || "st-new"}`;
      $("#drStatus").textContent = c.status;
      renderDrawerStages(c);
      renderCandidates();
      renderRoles();
      toast(outcome === "Failed" ? "Marked as rejected" : "Evaluation saved to database");
    } catch (err) {
      toast(`Save failed: ${err.message}`, "warn");
    }
  };

  const stepRound = (dir) => {
    const c = candById(state.drawerId);
    if (!c) return;
    c.round = Math.max(0, Math.min(ROUNDS.length - 1, c.round + dir));
    $("#drRoundName").textContent = ROUNDS[c.round];
    toast(`Round: ${ROUNDS[c.round]}`, "warn");
  };

  const genSummary = async () => {
    const c = candById(state.drawerId);
    if (!c) return;
    $("#drSummary").textContent = "Generating AI summary…";
    try {
      const data = await apiFetch(`/candidates/${c.id}/summary`, { method: "POST" });
      c.ai = data.summary || c.ai;
      $("#drSummary").textContent = c.ai || "No summary generated.";
      toast("Summary generated");
    } catch (err) {
      $("#drSummary").textContent = c.ai || "Failed to generate summary.";
      toast(`Summary error: ${err.message}`, "warn");
    }
  };

  const genQuestions = async () => {
    const c = candById(state.drawerId);
    if (!c) return;
    $("#drQuestions").innerHTML = '<li style="color:var(--muted-2)">Generating tailored questions…</li>';
    try {
      const data = await apiFetch(`/interview/questions/${c.id}`, { method: "POST" });
      c.questions = Array.isArray(data.questions)
        ? data.questions
        : String(data.questions || "").split("\n").filter(Boolean);
      $("#drQuestions").innerHTML = c.questions.map((q, i) => `<li style="--i:${i}">${esc(q)}</li>`).join("");
      toast(`${c.questions.length} questions generated`);
    } catch (err) {
      toast(`Questions error: ${err.message}`, "warn");
    }
  };

  const fillTemplate = (key, c) => {
    const t = state.templates[key] || state.templates.interview;
    const role = roleTitle(c.roleId);
    const slot = state.slots.find((s) => s.candidateId === c.id);
    const date = slot ? `${fmtDate(slot.date)} at ${slot.time}` : "a time that suits you";
    const apply = (str) => str
      .replace(/#name/g, c.name.split(" ")[0])
      .replace(/#position/g, role)
      .replace(/#stage/g, c.status)
      .replace(/#date/g, date);
    return { subject: apply(t.subject), body: apply(t.body) };
  };

  const draftEmail = async (silent = false) => {
    const c = candById(state.drawerId);
    if (!c) return;
    const tpl = $("#drTplSelect").value || "interview_scheduling";
    try {
      const data = await apiFetch("/email/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_id: Number(c.id),
          template_type: tpl,
        }),
      });
      $("#drEmailSubject").value = data.subject || "";
      $("#drEmailBody").value = data.body || "";
      if (!silent) toast("Email auto-drafted from backend");
    } catch (err) {
      const fallbackKey = (tpl === "interview_invitation" || tpl === "interview_scheduling") ? "interview" : tpl;
      const draft = fillTemplate(fallbackKey, c);
      $("#drEmailSubject").value = draft.subject;
      $("#drEmailBody").value = draft.body;
      if (!silent) toast("Email drafted from template");
    }
  };

  const sendEmail = async () => {
    const c = candById(state.drawerId);
    if (!c) return;
    const tpl = $("#drTplSelect").value || "interview_scheduling";
    const subject = $("#drEmailSubject").value.trim();
    const body = $("#drEmailBody").value.trim();
    try {
      const res = await apiFetch("/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_id: Number(c.id),
          template_type: tpl,
          to_email: c.email,
          subject,
          body,
        }),
      });
      if (res.success === false) throw new Error(res.error || "Email dispatch failed");
      state.emails += 1;
      renderStats();
      toast(`Email sent to ${c.email}`);
    } catch (err) {
      toast(`Email failed: ${err.message}`, "warn");
    }
  };

  const formatProjectsHtml = (raw) => {
    if (!raw || !raw.trim()) return '<p class="muted-text" style="font-size:.8rem">No project details parsed.</p>';
    // Join wrapped PDF continuation lines (lines not starting with bullet or title)
    const rawLines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const merged = [];
    for (const ln of rawLines) {
      const isBullet = /^[•\-*]/.test(ln);
      const isTitle = /—| - |GitHub$/i.test(ln) || (/^[A-Z]/.test(ln) && ln.length < 65 && !ln.endsWith("."));
      if (!isBullet && !isTitle && merged.length && /^[•\-*]/.test(merged[merged.length - 1])) {
        merged[merged.length - 1] += " " + ln;
      } else {
        merged.push(ln);
      }
    }
    const cards = [];
    let cur = null;
    for (const ln of merged) {
      const isHeader = !/^[•\-*]/.test(ln) && (/—| - /.test(ln) || (/GitHub$/i.test(ln) && ln.length < 90));
      const isTech = !/^[•\-*]/.test(ln) && cur && !cur.tech.length && (ln.includes(",") && ln.length < 110);
      if (isHeader) {
        cur = { title: ln.replace(/\s*GitHub\s*$/i, "").trim(), tech: [], bullets: [] };
        cards.push(cur);
      } else if (isTech) {
        cur.tech = ln.split(",").map((t) => t.trim()).filter(Boolean);
      } else {
        if (!cur) { cur = { title: "Project Highlights", tech: [], bullets: [] }; cards.push(cur); }
        cur.bullets.push(ln.replace(/^[•\-*]\s*/, ""));
      }
    }
    return `<div class="cv-proj-list">${cards.map((c) => `
      <div class="cv-proj-card">
        <div class="cv-proj-head">${esc(c.title)}</div>
        ${c.tech.length ? `<div class="cv-proj-tech">${c.tech.map((t) => `<span>${esc(t)}</span>`).join("")}</div>` : ""}
        ${c.bullets.length ? `<ul class="cv-bullets">${c.bullets.map((b) => `<li><span>${esc(b)}</span></li>`).join("")}</ul>` : ""}
      </div>`).join("")}</div>`;
  };

  const formatLinesBlock = (txt, emptyMsg) => {
    if (!txt || !txt.trim()) return `<p class="muted-text" style="font-size:.8rem">${emptyMsg}</p>`;
    const items = txt.split(/\r?\n/).map((l) => l.replace(/^[•\-*]\s*/, "").trim()).filter(Boolean);
    return `<ul class="cv-bullets">${items.map((i) => `<li><span>${esc(i)}</span></li>`).join("")}</ul>`;
  };

  const openCvModal = async (resumeId, roleId = null) => {
    if (!resumeId) return toast("No resume file linked", "warn");
    try {
      const r = await apiFetch(`/resumes/${resumeId}`);
      const role = roleId ? roleById(roleId) : (state.drawerId ? roleById((candById(state.drawerId) || {}).roleId) : null);
      const skills = (r.skills || "").split(/[,\n]/).map((s) => s.replace(/^[•\-*]\s*/, "").trim()).filter(Boolean);
      openModal(`
        <div class="modal-head">
          <div>
            <h2>${esc(r.candidate_name || "Candidate CV")}</h2>
            <p>${esc(r.email || "No email")} · ${esc(r.phone || "No phone")}${role ? ` · ${esc(role.title)}` : ""}</p>
          </div>
          <div class="row-gap">
            <a class="btn btn-ghost btn-xs" href="${API_BASE}/resumes/${resumeId}/file" target="_blank" rel="noopener noreferrer">Open File</a>
            <button class="icon-btn" data-act="modal-close"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
          </div>
        </div>
        <div class="modal-body cv-grid" style="max-height:74vh;overflow-y:auto">
          <div class="cv-block">
            <div class="cv-block-title">Extracted Skills${role ? " · Highlighted = matches JD" : ""}</div>
            <div class="rc-skills">${skills.length ? skills.map((s) => {
              const hit = skillMatchesJd(s, role);
              return `<span class="rc-skill${hit ? " is-match" : ""}">${esc(s)}</span>`;
            }).join("") : '<span class="muted-text">No skills extracted</span>'}</div>
          </div>
          <div class="cv-block">
            <div class="cv-block-title">Experience</div>
            ${formatLinesBlock(r.experience, "No experience details parsed.")}
          </div>
          <div class="cv-block">
            <div class="cv-block-title">Projects</div>
            ${formatProjectsHtml(r.projects)}
          </div>
          <div class="cv-block">
            <div class="cv-block-title">Education</div>
            ${formatLinesBlock(r.education, "No education details parsed.")}
          </div>
          <div class="cv-block">
            <details class="cv-raw-details">
              <summary>▸ Full Extracted Resume Text (click to expand)</summary>
              <pre>${esc(r.raw_text || "No raw text available.")}</pre>
            </details>
          </div>
        </div>`);
    } catch (err) {
      toast(`Failed to load CV: ${err.message}`, "warn");
    }
  };

  const copyEmail = async () => {
    const text = `${$("#drEmailSubject").value}\n\n${$("#drEmailBody").value}`;
    if (!text.trim()) return toast("Draft an email first", "warn");
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied to clipboard");
    } catch {
      toast("Clipboard blocked — select and copy manually", "warn");
    }
  };

  const bookDrawerSlot = async () => {
    const c = candById(state.drawerId);
    if (!c) return;
    const date = $("#drSlotDate").value;
    const time = $("#drSlotTime").value;
    if (!date || !time) return toast("Pick a date and time", "warn");
    try {
      await apiFetch(`/meetings/candidate/${c.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: $("#drSlotTitle").value || "Interview",
          scheduled_at: `${date}T${time}:00`,
          meeting_link: $("#drSlotLink").value || "",
          duration_minutes: 45,
        }),
      });
      // Automatically dispatch interview invitation email
      apiFetch("/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_id: Number(c.id),
          template_type: "interview_scheduling",
        }),
      }).catch(() => {});
      state.cal.selected = date;
      await loadFromBackend();
      toast(`Booked ${fmtDate(date)} at ${time} & invite sent`);
    } catch (err) {
      toast(`Booking failed: ${err.message}`, "warn");
    }
  };

  /* ══════════ SHIFT DAY MEETINGS MODAL ══════════ */
  const openShiftDayModal = () => {
    const fromDate = state.cal.selected;
    const daySlots = state.slots.filter((s) => s.date === fromDate);
    if (!daySlots.length) return toast("No meetings booked on this date", "warn");
    const nextDay = isoDate(addDays(1));
    openModal(`
      <div class="modal-head">
        <div><h2>Shift all booked meets</h2><p>Move all ${daySlots.length} meeting${daySlots.length > 1 ? "s" : ""} on ${fmtDate(fromDate)} to a new date and notify candidates.</p></div>
        <button class="icon-btn" data-act="modal-close"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <form class="modal-body" id="shiftDayForm">
        <div class="modal-list">
          ${daySlots.map((s) => {
            const c = candById(s.candidateId);
            return `<div class="modal-row"><b>${esc(c ? c.name : "Candidate")}</b><small>${esc(s.title)} · ${esc(s.time)}</small></div>`;
          }).join("")}
        </div>
        <label class="field"><span>New date</span><input class="input" name="to_date" type="date" value="${nextDay}" required /></label>
        <label style="display:flex;align-items:center;gap:8px;font-size:.8rem;color:var(--ink-2);cursor:pointer">
          <input type="checkbox" name="send_email" checked class="cbx" />
          Automatically email all affected candidates about the rescheduled date
        </label>
        <div class="modal-foot">
          <button type="button" class="btn btn-ghost" data-act="modal-close">Cancel</button>
          <button type="submit" class="btn btn-dark">Shift &amp; notify candidates</button>
        </div>
      </form>`,
      (layer) => {
        $("#shiftDayForm", layer).addEventListener("submit", async (e) => {
          e.preventDefault();
          const btn = $('button[type="submit"]', e.target);
          if (btn && btn.disabled) return;
          if (btn) { btn.disabled = true; btn.textContent = "Queuing…"; }
          const fd = new FormData(e.target);
          const toDate = fd.get("to_date").toString();
          const sendEmailFlag = fd.get("send_email") === "on";
          try {
            const res = await apiFetch("/meetings/reschedule-day", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ from_date: fromDate, to_date: toDate, send_email: sendEmailFlag }),
            });
            state.cal.selected = toDate;
            closeModal();
            await loadFromBackend();
            toast(`Shifted ${res.moved_count} meet(s) · ${res.emails_sent} email(s) queued`);
          } catch (err) {
            if (btn) { btn.disabled = false; btn.textContent = "Shift & notify candidates"; }
            toast(`Reschedule failed: ${err.message}`, "warn");
          }
        });
      });
  };

  /* ══════════ CANDIDATE REPLY POPUP & 5-DAY CONVERSATION HISTORY ══════════ */
  let popupHiddenIds = new Set();
  let rpAutoTimer = null;
  let rpFadeStartTimer = null;
  let rpActiveId = null;
  let rpHovering = false;
  let rpTouched = false;

  const clearRpAutoTimer = () => {
    if (rpFadeStartTimer) {
      clearTimeout(rpFadeStartTimer);
      rpFadeStartTimer = null;
    }
    if (rpAutoTimer) {
      clearTimeout(rpAutoTimer);
      rpAutoTimer = null;
    }
    const pop = $("#replyPopup");
    if (pop) pop.classList.remove("is-fading");
  };

  const scheduleRpAutoVanish = (itemId) => {
    clearRpAutoTimer();
    const pop = $("#replyPopup");
    if (!pop || !itemId) return;
    if (!$("#workspace")?.classList.contains("is-live")) return;
    if (rpHovering || rpTouched) return;
    const inp = $("#rpQuickInput");
    if (inp && (document.activeElement === inp || inp.value.trim())) return;

    rpFadeStartTimer = setTimeout(() => {
      rpFadeStartTimer = null;
      if (!rpHovering && !rpTouched && pop.classList.contains("is-on")) {
        pop.classList.add("is-fading");
      }
    }, 3000);

    rpAutoTimer = setTimeout(() => {
      rpAutoTimer = null;
      if (rpHovering || rpTouched) return;
      const curInp = $("#rpQuickInput");
      if (curInp && (document.activeElement === curInp || curInp.value.trim())) return;
      popupHiddenIds.add(String(itemId));
      state.replies.filter((r) => !r.is_read).forEach((r) => popupHiddenIds.add(String(r.id)));
      rpActiveId = null;
      rpTouched = false;
      pop.classList.remove("is-fading");
      pop.classList.remove("is-on");
      pop.setAttribute("aria-hidden", "true");
      setTimeout(() => { if (!pop.classList.contains("is-on")) pop.innerHTML = ""; }, 340);
    }, 12000);
  };

  const renderReplyHistoryMenu = () => {
    const menu = $("#replyHistoryMenu");
    if (!menu) return;
    if (!state.replies.length) {
      menu.innerHTML = `<div class="rh-head"><span>Notifications (5-day history)</span></div><p class="muted-text" style="font-size:.75rem;padding:8px 4px">No candidate replies in the last 5 days.</p>`;
      return;
    }
    menu.innerHTML = `
      <div class="rh-head"><span>Recent conversations</span><small>kept for 5 days</small></div>
      ${state.replies.map((r) => `
        <div class="rh-item${r.is_read ? "" : " is-unread"}" data-rh-open="${r.id}">
          <div class="rh-item-top"><b>${esc(r.candidate_name)}</b><small>${esc(r.role_title)}</small></div>
          <div class="rh-item-msg">${esc(r.body)}</div>
          ${r.recruiter_reply ? `<div class="rh-item-reply">You: ${esc(r.recruiter_reply)}</div>` : ""}
        </div>`).join("")}`;
  };

  const renderReplyPopup = (focusId = null) => {
    const unread = state.replies.filter((r) => !r.is_read);
    const badge = $("#tbReplyCount");
    if (badge) {
      badge.textContent = unread.length;
      badge.classList.toggle("has-unread", unread.length > 0);
    }
    renderReplyHistoryMenu();

    const pop = $("#replyPopup");
    if (!pop) return;
    const item = focusId
      ? state.replies.find((r) => String(r.id) === String(focusId))
      : unread.find((r) => !popupHiddenIds.has(String(r.id)));

    if (!item) {
      clearRpAutoTimer();
      rpActiveId = null;
      rpTouched = false;
      pop.classList.remove("is-on");
      pop.setAttribute("aria-hidden", "true");
      setTimeout(() => { if (!pop.classList.contains("is-on")) pop.innerHTML = ""; }, 340);
      return;
    }

    const alreadyShowingSame = pop.classList.contains("is-on") && String(rpActiveId) === String(item.id);
    if (alreadyShowingSame && !focusId) {
      // Do not restart an active fade/countdown when background polling refreshes
      return;
    }
    clearRpAutoTimer();
    if (!alreadyShowingSame && !focusId) rpTouched = false;
    if (focusId) rpTouched = true;
    rpActiveId = String(item.id);
    if (!alreadyShowingSame || focusId) {
      pop.innerHTML = `
        <div class="rp-card">
          <div class="rp-resize" id="rpResizeHandle" title="Drag corner to resize"></div>
          <div class="rp-head">
            <div>
              <div class="rp-tag"><i></i>${item.is_read ? "Conversation" : "New reply"}</div>
              <div class="rp-title">${esc(item.candidate_name)} · ${esc(item.role_title)}</div>
            </div>
            <button class="icon-btn" data-rp-hide="${item.id}" title="Minimize (stays unread in history)"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
          </div>
          <div class="rp-body">${esc(item.body)}</div>
          ${item.recruiter_reply ? `<div class="rh-item-reply">You: ${esc(item.recruiter_reply)}</div>` : ""}
          <div class="rp-reply-box">
            <textarea class="input" id="rpQuickInput" rows="2" placeholder="Quick reply…"></textarea>
          </div>
          <div class="rp-actions">
            <div class="row-gap">
              ${item.candidate_id ? `<button class="btn btn-ghost btn-xs" data-open="${item.candidate_id}">Profile</button>` : ""}
              ${item.candidate_id ? `<button class="btn btn-ghost btn-xs" data-rp-book="${item.candidate_id}">Book</button>` : ""}
              ${!item.is_read ? `<button class="btn btn-ghost btn-xs" data-rp-dismiss="${item.id}">Mark read</button>` : ""}
            </div>
            <button class="btn btn-dark btn-xs rp-send-btn" data-rp-send="${item.id}">Reply</button>
          </div>
        </div>`;
    }
    requestAnimationFrame(() => {
      pop.classList.add("is-on");
      pop.setAttribute("aria-hidden", "false");
    });
    scheduleRpAutoVanish(item.id);
  };

  const fetchReplies = async (sync = false, focusId = null) => {
    try {
      const data = await apiFetch(`/email/replies${sync ? "?sync=1" : ""}`);
      state.replies = data.replies || [];
      if (!focusId && rpActiveId && (rpTouched || $("#rpQuickInput")?.value.trim())) {
        // Keep the active popup & user's typed text intact while updating bell count/history
        const unread = state.replies.filter((r) => !r.is_read);
        const badge = $("#tbReplyCount");
        if (badge) {
          badge.textContent = unread.length;
          badge.classList.toggle("has-unread", unread.length > 0);
        }
        renderReplyHistoryMenu();
        return;
      }
      renderReplyPopup(focusId);
    } catch (err) {
      // silent background polling
    }
  };

  /* ══════════ UPLOAD (Single, Multiple & Folder Batch) ══════════ */
  const collectDroppedFiles = async (dataTransfer) => {
    const items = Array.from(dataTransfer?.items || []);
    const collected = [];
    const readEntry = (entry) => new Promise((resolve) => {
      if (entry.isFile) {
        entry.file((f) => { collected.push(f); resolve(); }, () => resolve());
      } else if (entry.isDirectory) {
        const reader = entry.createReader();
        const readAll = () => {
          reader.readEntries(async (entries) => {
            if (!entries.length) return resolve();
            await Promise.all(entries.map(readEntry));
            readAll();
          }, () => resolve());
        };
        readAll();
      } else {
        resolve();
      }
    });
    const entries = items.map((it) => it.webkitGetAsEntry && it.webkitGetAsEntry()).filter(Boolean);
    if (entries.length) {
      await Promise.all(entries.map(readEntry));
      return collected;
    }
    return Array.from(dataTransfer?.files || []);
  };

  const handleFiles = async (files) => {
    const list = Array.from(files || []).filter((f) => /\.(pdf|docx)$/i.test(f.name));
    if (!list.length) return toast("Only PDF or DOCX files are parsed", "warn");
    const roleId = $("#uploadRole").value || (state.roles[0] && state.roles[0].id);
    const progress = $("#uploadProgress");
    const fill = $("#uploadFill");
    const pct = $("#uploadPct");
    const label = $("#uploadLabel");
    progress.classList.add("is-on");

    let uploaded = 0;
    let skipped = 0;
    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      const basePct = Math.round(((i + 0.35) / list.length) * 100);
      label.textContent = `Uploading (${i + 1}/${list.length}): ${file.name}…`;
      fill.style.width = `${basePct}%`;
      pct.textContent = `${basePct}%`;

      const formData = new FormData();
      formData.append("file", file);
      if (roleId) formData.append("jd_id", roleId);
      try {
        const res = await fetch(`${API_BASE}/resumes/upload`, { method: "POST", body: formData });
        if (res.ok) uploaded += 1;
        else skipped += 1;
      } catch {
        skipped += 1;
      }
    }

    fill.style.width = "100%";
    pct.textContent = "100%";
    label.textContent = `Processed ${list.length} file(s): ${uploaded} uploaded${skipped ? `, ${skipped} skipped/existing` : ""}`;
    state.filters.resumeSearch = "";
    $("#resumeSearch").value = "";
    await loadFromBackend();
    toast(`${uploaded} résumé(s) uploaded & ranked` + (skipped ? ` (${skipped} already existed)` : ""));
    setTimeout(() => progress.classList.remove("is-on"), 1800);
  };

  /* ══════════ RENDER ALL ══════════ */
  const renderAll = () => {
    renderRoleOptions();
    renderRoles();
    renderResumes();
    renderCandidates();
    renderCalendar();
    renderStats();
    renderTemplates();
    $("#selectAllCand").checked = false;
  };

  /* ══════════ EVENTS ══════════ */
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!t.closest(".cselect-wrap")) {
      $$(".cselect-wrap.is-open").forEach((w) => w.classList.remove("is-open"));
    }
    if (!t.closest("#browseWrap")) $("#browseWrap")?.classList.remove("is-open");
    if (!t.closest("#replyBellWrap")) $("#replyBellWrap")?.classList.remove("is-open");

    const editRoleBtn = t.closest("[data-edit-role]");
    if (editRoleBtn) {
      e.stopPropagation();
      const role = roleById(editRoleBtn.dataset.editRole);
      if (role) openEditRoleModal(role);
      return;
    }

    const viewCvResBtn = t.closest("[data-view-cv-resume]");
    if (viewCvResBtn) {
      e.stopPropagation();
      openCvModal(viewCvResBtn.dataset.viewCvResume, viewCvResBtn.dataset.roleId || null);
      return;
    }

    const viewCvCandBtn = t.closest("[data-view-cv-cand]");
    if (viewCvCandBtn) {
      e.stopPropagation();
      const c = candById(viewCvCandBtn.dataset.viewCvCand);
      if (c) openCvModal(c.resumeId, c.roleId);
      return;
    }

    const delRoleBtn = t.closest("[data-del-role]");
    if (delRoleBtn) {
      e.stopPropagation();
      const id = delRoleBtn.dataset.delRole;
      if (!state.debugMode) return;
      apiFetch(`/jds/${id}`, { method: "DELETE" })
        .then(() => { closeModal(); return loadFromBackend(); })
        .then(() => toast("Job description deleted"))
        .catch((err) => toast(`Delete failed: ${err.message}`, "warn"));
      return;
    }

    const agentDelBtn = t.closest("[data-agent-del]");
    if (agentDelBtn) {
      e.stopPropagation();
      const sid = agentDelBtn.dataset.agentDel;
      apiFetch(`/agent/sessions/${sid}`, { method: "DELETE" })
        .then(() => {
          state.agentSessions = state.agentSessions.filter((s) => String(s.id) !== String(sid));
          if (String(state.agentSessionId) === String(sid)) {
            state.agentSessionId = null;
            state.agent = [];
            try { localStorage.removeItem("rw_agent_session_id"); } catch {}
            renderAgent();
          }
          renderAgentHistory();
          toast("Chat deleted");
        })
        .catch(() => {});
      return;
    }

    const agentSessBtn = t.closest("[data-agent-session]");
    if (agentSessBtn) {
      const sid = agentSessBtn.dataset.agentSession;
      apiFetch(`/agent/sessions/${sid}`)
        .then((detail) => {
          state.agentSessionId = detail.id;
          state.agent = detail.messages || [];
          try { localStorage.setItem("rw_agent_session_id", String(detail.id)); } catch {}
          renderAgent();
          renderAgentHistory();
        })
        .catch((err) => toast(`Could not load chat: ${err.message}`, "warn"));
      return;
    }

    const agentRepBtn = t.closest("[data-agent-report]");
    if (agentRepBtn) {
      const idx = Number(agentRepBtn.dataset.agentReport);
      const msg = state.agent[idx];
      if (!msg || msg.reported) return;
      apiFetch("/agent/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: state.agentSessionId,
          reported_message: msg.text || "",
          chat_history: state.agent,
        }),
      })
        .then((res) => {
          msg.reported = true;
          saveAgentSession();
          agentRepBtn.classList.add("is-reported");
          agentRepBtn.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 6 9 17l-5-5"/></svg>Reported`;
          toast(`Reported to developer log (#${res.report_id})`);
        })
        .catch((err) => toast(`Report failed: ${err.message}`, "warn"));
      return;
    }

    const rpHideBtn = t.closest("[data-rp-hide]");
    if (rpHideBtn) {
      popupHiddenIds.add(String(rpHideBtn.dataset.rpHide));
      renderReplyPopup(null);
      return;
    }

    const rhOpenBtn = t.closest("[data-rh-open]");
    if (rhOpenBtn) {
      const rid = String(rhOpenBtn.dataset.rhOpen);
      popupHiddenIds.delete(rid);
      $("#replyBellWrap")?.classList.remove("is-open");
      renderReplyPopup(rid);
      return;
    }

    const rpDismissBtn = t.closest("[data-rp-dismiss]");
    if (rpDismissBtn) {
      const rid = rpDismissBtn.dataset.rpDismiss;
      apiFetch(`/email/replies/${rid}/dismiss`, { method: "POST" })
        .then(() => fetchReplies(false, null))
        .catch(() => {});
      return;
    }

    const launchReplyRocket = (btn) => {
      const bell = $("#tbReplies");
      if (!btn || !bell) return;
      const from = btn.getBoundingClientRect();
      const to = bell.getBoundingClientRect();
      const p0 = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
      const p3 = { x: to.left + to.width / 2, y: to.top + to.height / 2 };
      const p1 = { x: Math.max(40, p0.x - 260), y: p0.y - 70 };
      const p2 = { x: Math.max(60, p3.x - 210), y: Math.max(36, p3.y - 110) };

      const rocket = document.createElement("div");
      rocket.className = "rp-rocket";
      rocket.innerHTML = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>`;
      document.body.appendChild(rocket);

      const spawnSpark = (x, y, burst = false) => {
        const sp = document.createElement("span");
        sp.className = "rp-spark";
        const size = burst ? 4 + Math.random() * 4 : 3 + Math.random() * 3.5;
        sp.style.width = `${size}px`;
        sp.style.height = `${size}px`;
        sp.style.left = `${x - size / 2}px`;
        sp.style.top = `${y - size / 2}px`;
        document.body.appendChild(sp);
        const angle = Math.random() * Math.PI * 2;
        const dist = burst ? (14 + Math.random() * 20) : (6 + Math.random() * 12);
        const tx = Math.cos(angle) * dist;
        const ty = Math.sin(angle) * dist + (burst ? 0 : 4);
        const anim = sp.animate(
          [
            { transform: "translate3d(0,0,0) scale(1)", opacity: 1 },
            { transform: `translate3d(${tx}px, ${ty}px, 0) scale(0.1)`, opacity: 0 },
          ],
          { duration: burst ? 480 : 380, easing: "ease-out", fill: "forwards" }
        );
        anim.onfinish = () => sp.remove();
      };

      const cubicAt = (t) => {
        const u = 1 - t;
        const x = u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x;
        const y = u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y;
        const dx = 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
        const dy = 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);
        return { x, y, dx, dy };
      };

      const duration = 1450;
      const startTime = performance.now();
      let lastSpark = 0;

      const step = (now) => {
        const raw = Math.min(1, (now - startTime) / duration);
        // Smooth ease-in-out medium travel pace
        const t = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
        const { x, y, dx, dy } = cubicAt(t);
        const deg = (Math.atan2(dy, dx) * 180) / Math.PI + 45;
        const scale = raw < 0.12 ? 0.7 + raw * 3.5 : raw > 0.85 ? Math.max(0.32, 1.12 - (raw - 0.85) * 5.2) : 1.12;
        const opacity = raw > 0.9 ? Math.max(0, 1 - (raw - 0.9) * 10) : 1;

        rocket.style.transform = `translate3d(${x - 16}px, ${y - 16}px, 0) rotate(${deg}deg) scale(${scale})`;
        rocket.style.opacity = String(opacity);

        if (now - lastSpark >= 28 && raw < 0.94) {
          lastSpark = now;
          spawnSpark(x, y, false);
        }

        if (raw < 1) {
          requestAnimationFrame(step);
        } else {
          rocket.remove();
          for (let i = 0; i < 6; i++) spawnSpark(p3.x, p3.y, true);
          bell.classList.remove("is-pinged");
          void bell.offsetWidth;
          bell.classList.add("is-pinged");
          setTimeout(() => bell.classList.remove("is-pinged"), 560);
        }
      };

      requestAnimationFrame(step);
    };

    const rpSendBtn = t.closest("[data-rp-send]");
    if (rpSendBtn) {
      if (rpSendBtn.disabled) return;
      const rid = rpSendBtn.dataset.rpSend;
      const msg = ($("#rpQuickInput")?.value || "").trim();
      if (!msg) return toast("Type a quick reply message first", "warn");
      rpSendBtn.disabled = true;
      rpSendBtn.classList.add("is-launching");
      launchReplyRocket(rpSendBtn);
      apiFetch(`/email/replies/${rid}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg }),
      })
        .then(() => {
          toast("Reply queued in background");
          setTimeout(() => fetchReplies(false, rid), 1100);
        })
        .catch((err) => {
          rpSendBtn.disabled = false;
          rpSendBtn.classList.remove("is-launching");
          toast(`Reply failed: ${err.message}`, "warn");
        });
      return;
    }

    const rpBookBtn = t.closest("[data-rp-book]");
    if (rpBookBtn) {
      openBookSlotModal(rpBookBtn.dataset.rpBook);
      return;
    }

    const enterBtn = t.closest('[data-act="enter"], [data-act="enter-agent"]');
    if (enterBtn) {
      enterWorkspace(enterBtn.dataset.act === "enter-agent" ? "agent" : null);
      return;
    }
    if (t.closest('[data-act="cover"]')) return showCover();

    const viewBtn = t.closest("[data-view]");
    if (viewBtn) {
      if (state.filters.candRole) {
        state.filters.candRole = "";
        const rf = $("#candRoleFilter");
        if (rf) rf.value = "";
        upgradeSelects();
        renderCandidates();
      }
      showView(viewBtn.dataset.view);
      return;
    }

    if (t.closest("#drawerLayer .drawer-backdrop") || t.closest('[data-act="close-drawer"]')) return closeDrawer();

    const roleCard = t.closest("[data-role]");
    if (roleCard) {
      state.filters.candRole = roleCard.dataset.role;
      $("#candRoleFilter").value = state.filters.candRole;
      upgradeSelects();
      showView("candidates");
      renderCandidates();
      return;
    }

    const openBtn = t.closest("[data-open]");
    if (openBtn) {
      if (t.closest("[data-select]")) return;
      openDrawer(openBtn.dataset.open);
      return;
    }

    const tabBtn = t.closest("#candTabs [data-tab]");
    if (tabBtn) { state.filters.candTab = tabBtn.dataset.tab; renderCandidates(); return; }

    const calTab = t.closest("#calTabs [data-cal]");
    if (calTab) {
      state.cal.mode = calTab.dataset.cal;
      $$("#calTabs .seg").forEach((b) => b.classList.toggle("is-active", b === calTab));
      $("#calWorkspace").hidden = state.cal.mode !== "month";
      $("#calMonthTools").style.display = state.cal.mode === "month" ? "" : "none";
      $("#calAgenda").hidden = state.cal.mode !== "agenda";
      return;
    }

    const dayBtn = t.closest("[data-day]");
    if (dayBtn) { state.cal.selected = dayBtn.dataset.day; renderCalendar(); return; }

    const dtab = t.closest("[data-dtab]");
    if (dtab) { switchDrawerTab(dtab.dataset.dtab); return; }

    const stageBtn = t.closest("[data-stage]");
    if (stageBtn && state.drawerId) {
      const c = candById(state.drawerId);
      const nextStage = stageBtn.dataset.stage;
      apiFetch(`/candidates/${c.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStage }),
      })
        .then(() => {
          c.status = nextStage;
          $("#drStatus").className = `status-badge ${STATUS_CLASS[c.status] || "st-new"}`;
          $("#drStatus").textContent = c.status;
          renderDrawerStages(c);
          renderCandidates();
          renderRoles();
          toast(`Stage set to ${c.status}`);
        })
        .catch((err) => toast(`Stage update failed: ${err.message}`, "warn"));
      return;
    }

    const chip = t.closest("[data-cmd]");
    if (chip) {
      const cmd = chip.dataset.cmd || "";
      const isRocket = chip.dataset.rocket === "1" || /^Confirm\s+(?:send\s+drafted\s+email|and\s+send\s+emails)/i.test(cmd);
      const optsWrap = chip.closest(".agent-options");
      // Clear options on that message in state so saved/reloaded history doesn't show stale buttons
      state.agent.forEach((m) => { if (m.options && m.options.length) m.options = []; });
      if (isRocket) {
        chip.disabled = true;
        chip.classList.add("is-launching");
        launchReplyRocket(chip);
        if (optsWrap) {
          Array.from(optsWrap.querySelectorAll(".agent-opt-btn")).forEach((b) => {
            if (b !== chip) b.style.display = "none";
          });
          setTimeout(() => optsWrap.remove(), 180);
        }
        runAgent(cmd, chip.textContent.trim());
      } else {
        if (optsWrap) optsWrap.remove();
        runAgent(cmd);
      }
      return;
    }

    const sortTh = t.closest("th[data-sort]");
    if (sortTh) {
      const key = sortTh.dataset.sort;
      state.filters.candSort = key === "name" ? "name-asc" : state.filters.candSort === "score-desc" ? "score-asc" : "score-desc";
      $("#candSort").value = state.filters.candSort;
      renderCandidates();
      return;
    }

    const act = t.closest("[data-act]")?.dataset.act;
    if (!act) {
      const row = t.closest("tr[data-open]");
      if (row && !t.closest("[data-select]")) openDrawer(row.dataset.open);
      return;
    }

    switch (act) {
      case "modal-close": closeModal(); break;
      case "clear-role-filter":
        state.filters.candRole = "";
        if ($("#candRoleFilter")) $("#candRoleFilter").value = "";
        upgradeSelects();
        renderCandidates();
        toast("Showing all candidates");
        break;
      case "new-role": openNewRoleModal(); break;
      case "new-slot": openBookSlotModal(); break;
      case "batch-decide": openBatchModal(); break;
      case "confirm-batch": confirmBatch(); break;
      case "select-strong":
        state.selected.clear();
        filteredCandidates().filter((c) => c.score >= 75).forEach((c) => state.selected.add(c.id));
        renderCandidates();
        if (!state.selected.size) toast("No strong fits in this view", "warn");
        break;
      case "browse":
        e.stopPropagation();
        $("#browseWrap")?.classList.toggle("is-open");
        break;
      case "pick-files":
        $("#browseWrap")?.classList.remove("is-open");
        $("#fileInput").click();
        break;
      case "pick-folder":
        $("#browseWrap")?.classList.remove("is-open");
        $("#folderInput").click();
        break;
      case "shift-day": openShiftDayModal(); break;
      case "toggle-reply-history":
        e.stopPropagation();
        $("#replyBellWrap")?.classList.toggle("is-open");
        fetchReplies(true, null);
        break;
      case "refresh-resumes": loadFromBackend(); toast("Repository refreshed"); break;
      case "rerank": {
        const targetJd = state.filters.candRole || (state.roles[0] && state.roles[0].id);
        if (!targetJd) { toast("No roles available to rank", "warn"); break; }
        toast("Re-ranking candidates…");
        apiFetch(`/candidates/rank/${targetJd}`, { method: "POST" })
          .then(() => loadFromBackend())
          .then(() => toast("Bench re-ranked by semantic similarity"))
          .catch((err) => toast(`Rank error: ${err.message}`, "warn"));
        break;
      }
      case "cal-prev": state.cal.cursor = new Date(state.cal.cursor.getFullYear(), state.cal.cursor.getMonth() - 1, 1); renderCalendar(); break;
      case "cal-next": state.cal.cursor = new Date(state.cal.cursor.getFullYear(), state.cal.cursor.getMonth() + 1, 1); renderCalendar(); break;
      case "cal-today": state.cal.cursor = new Date(); state.cal.selected = isoDate(new Date()); renderCalendar(); break;
      case "agent-send": runAgent($("#agentInput").value); break;
      case "agent-new":
      case "agent-clear":
        state.agent = [];
        state.agentSessionId = null;
        try { localStorage.removeItem("rw_agent_session_id"); } catch {}
        renderAgent();
        renderAgentHistory();
        toast(act === "agent-new" ? "Started new chat" : "Conversation cleared");
        break;
      case "dr-prev": stepRound(-1); break;
      case "dr-next": stepRound(1); break;
      case "dr-save-eval": saveEval(); break;
      case "dr-gen-summary": genSummary(); break;
      case "dr-gen-questions": genQuestions(); break;
      case "dr-draft": draftEmail(false); break;
      case "dr-send": sendEmail(); break;
      case "dr-view-cv": {
        const c = candById(state.drawerId);
        if (c) openCvModal(c.resumeId);
        break;
      }
      case "dr-copy": copyEmail(); break;
      case "dr-slot": bookDrawerSlot(); break;
      case "save-tpl": {
        const key = $("#tplSelect").value;
        state.templates[key] = { subject: $("#tplSubject").value, body: $("#tplBody").value };
        toast(`“${key.replace("_", " ")}” template saved`);
        break;
      }
      case "reset": openResetModal(); break;
      case "do-reset": resetWorkspace(); break;
      default: break;
    }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.matches("[data-select]")) {
      if (t.checked) state.selected.add(t.dataset.select);
      else state.selected.delete(t.dataset.select);
      renderBatchBar();
      return;
    }
    if (t.id === "selectAllCand") {
      const visible = filteredCandidates();
      if (t.checked) visible.forEach((c) => state.selected.add(c.id));
      else observedClear(visible);
      renderCandidates();
      return;
    }
    if (t.id === "tplSelect") return renderTemplates();
    if (t.id === "drTplSelect") return draftEmail(true);
    if (t.id === "deptFilter") { state.filters.dept = t.value; return renderRoles(); }
    if (t.id === "candRoleFilter") { state.filters.candRole = t.value; return renderCandidates(); }
    if (t.id === "candStatusFilter") { state.filters.candStatus = t.value; return renderCandidates(); }
    if (t.id === "candSort") { state.filters.candSort = t.value; return renderCandidates(); }
    if (t.id === "fileInput" || t.id === "folderInput") { handleFiles(t.files); t.value = ""; return; }
  });

  const observedClear = (visible) => visible.forEach((c) => state.selected.delete(c.id));

  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "roleSearch") { state.filters.roleSearch = t.value; renderRoles(); }
    if (t.id === "resumeSearch") { state.filters.resumeSearch = t.value; renderResumes(); }
    if (t.id === "candSearch") { state.filters.candSearch = t.value; renderCandidates(); }
  });

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (!$("#workspace").classList.contains("is-live")) enterWorkspace("agent");
      else { showView("agent"); }
      setTimeout(() => $("#agentInput").focus(), 260);
    }
    if (e.key === "Escape") {
      if ($("#modalLayer").classList.contains("is-on")) closeModal();
      else if ($("#drawerLayer").classList.contains("is-on")) closeDrawer();
    }
    if (e.key === "Enter" && e.target.id === "agentInput") {
      e.preventDefault();
      runAgent(e.target.value);
    }
  });

  /* dropzone — entire block clickable + folder drag-and-drop */
  const dz = $("#dropzone");
  dz.addEventListener("click", (e) => {
    if (e.target.closest("#dzTargetWrap") || e.target.closest("#browseWrap")) return;
    $("#fileInput").click();
  });
  ["dragenter", "dragover"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("is-over"); }));
  ["dragleave", "dragend"].forEach((ev) => dz.addEventListener(ev, () => dz.classList.remove("is-over")));
  dz.addEventListener("drop", async (e) => {
    e.preventDefault();
    dz.classList.remove("is-over");
    const files = await collectDroppedFiles(e.dataTransfer);
    handleFiles(files);
  });
  dz.addEventListener("keydown", (e) => { if (e.key === "Enter") $("#fileInput").click(); });

  /* cover preview parallax & GPU cursor orb (single RAF loop, zero repaints) */
  const cp = $(".cp-window");
  const cursorGlow = $("#cursorGlow");
  if (window.matchMedia("(hover: hover)").matches) {
    let mouseRaf = null;
    let lastX = -999;
    let lastY = -999;
    const isCover = () => !document.body.classList.contains("in-workspace");

    document.addEventListener("mousemove", (e) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (mouseRaf) return;
      mouseRaf = requestAnimationFrame(() => {
        mouseRaf = null;
        if (cursorGlow) {
          const half = isCover() ? 220 : 55;
          cursorGlow.style.transform = `translate3d(${lastX - half}px, ${lastY - half}px, 0)`;
          cursorGlow.style.setProperty("--glow-on", "1");
        }
        if (cp && isCover()) {
          const x = lastX / window.innerWidth - 0.5;
          const y = lastY / window.innerHeight - 0.5;
          cp.style.transform = `rotateY(${x * 4}deg) rotateX(${-y * 3}deg) translate3d(0, ${-y * 5}px, 0)`;
        }
      });
    }, { passive: true });

    document.addEventListener("mouseleave", () => {
      if (cursorGlow) cursorGlow.style.setProperty("--glow-on", "0");
      if (cp) cp.style.transform = "none";
    });
  }

  /* reply popup hover/focus/input pause -> once touched, never auto-vanish */
  const rpBox = $("#replyPopup");
  if (rpBox) {
    rpBox.addEventListener("mouseenter", () => { rpHovering = true; clearRpAutoTimer(); });
    rpBox.addEventListener("mouseleave", () => {
      rpHovering = false;
      if (rpActiveId && !rpTouched) scheduleRpAutoVanish(rpActiveId);
    });
    rpBox.addEventListener("mousedown", () => { rpTouched = true; clearRpAutoTimer(); });
    rpBox.addEventListener("focusin", () => { rpTouched = true; clearRpAutoTimer(); });
    rpBox.addEventListener("input", () => { rpTouched = true; clearRpAutoTimer(); });
    rpBox.addEventListener("keydown", (e) => {
      if (e.target.id === "rpQuickInput" && e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        $("[data-rp-send]", rpBox)?.click();
      }
    });

    /* Top-left corner drag-to-resize for reply popup */
    let rpResizing = false;
    let startX = 0, startY = 0, startW = 0, startH = 0;
    rpBox.addEventListener("mousedown", (e) => {
      if (!e.target.closest("#rpResizeHandle")) return;
      const card = $(".rp-card", rpBox);
      if (!card) return;
      e.preventDefault();
      rpResizing = true;
      rpHovering = true;
      clearRpAutoTimer();
      startX = e.clientX;
      startY = e.clientY;
      startW = rpBox.getBoundingClientRect().width;
      startH = card.getBoundingClientRect().height;
      document.body.style.userSelect = "none";
    });
    document.addEventListener("mousemove", (e) => {
      if (!rpResizing) return;
      const card = $(".rp-card", rpBox);
      if (!card) return;
      const newW = Math.min(Math.max(270, startW + (startX - e.clientX)), Math.min(620, window.innerWidth - 32));
      const newH = Math.min(Math.max(195, startH + (startY - e.clientY)), window.innerHeight - 48);
      rpBox.style.width = `${newW}px`;
      card.style.height = `${newH}px`;
    }, { passive: true });
    document.addEventListener("mouseup", () => {
      if (!rpResizing) return;
      rpResizing = false;
      document.body.style.userSelect = "";
    });
  }

  window.addEventListener("resize", revealDrawerRail);

  /* ══════════ INIT ══════════ */
  document.body.style.overflow = "hidden";
  renderAll();
  renderAgent();
  renderAgentHistory();
  upgradeSelects();
  loadFromBackend();
  loadAgentHistory();
  fetchReplies(true, null);
  setInterval(() => fetchReplies(true, null), 25000);
  $("#drSlotDate").value = isoDate(addDays(2));
  $("#tplSelect").addEventListener("change", renderTemplates);
  setTimeout(revealDrawerRail, 100);
})();
