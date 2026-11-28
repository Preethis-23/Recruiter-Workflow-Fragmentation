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
    roles: [],
    resumes: [],
    candidates: [],
    slots: [],
    templates: seedTemplates(),
    emails: 0,
    agent: [],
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
      const [jds, cands, resumes, meetings] = await Promise.all([
        apiFetch("/jds/"),
        apiFetch("/candidates/"),
        apiFetch("/resumes/"),
        apiFetch("/meetings/").catch(() => []),
      ]);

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

      const eyebrow = $("#cover .eyebrow");
      if (eyebrow) {
        eyebrow.innerHTML = `<span class="dot-live"></span> ${state.resumes.length} résumés · ${state.roles.length} roles · ${state.candidates.length} candidates loaded`;
      }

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
    const el = document.createElement("div");
    el.className = `toast ${kind === "warn" ? "warn" : ""}`;
    el.innerHTML = `<i></i><span>${esc(msg)}</span>`;
    $("#toasts").appendChild(el);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 380);
    }, 3200);
  };

  /* ── modal ────────────────────────────────────────────── */
  const modalLayer = () => $("#modalLayer");
  const closeModal = () => {
    const layer = modalLayer();
    layer.classList.remove("is-on");
    layer.setAttribute("aria-hidden", "true");
    setTimeout(() => { layer.innerHTML = ""; }, 360);
    state.modal = null;
  };
  const openModal = (html, onMount) => {
    const layer = modalLayer();
    layer.innerHTML = `<div class="modal-backdrop" data-act="modal-close"></div><div class="modal">${html}</div>`;
    layer.classList.add("is-on");
    layer.setAttribute("aria-hidden", "false");
    if (onMount) onMount(layer);
  };

  /* ── cover ⇄ workspace ────────────────────────────────── */
  const cover = () => $("#cover");
  const enterWorkspace = (view) => {
    $("#workspace").classList.add("is-live");
    $("#workspace").setAttribute("aria-hidden", "false");
    cover().classList.add("is-out");
    document.body.style.overflow = "";
    setTimeout(() => { cover().style.display = "none"; }, 950);
    if (view) showView(view);
    setTimeout(() => revealDrawerRail(), 400);
  };
  const showCover = () => {
    const c = cover();
    c.style.display = "flex";
    requestAnimationFrame(() => c.classList.remove("is-out"));
    $("#workspace").classList.remove("is-live");
    $("#workspace").setAttribute("aria-hidden", "true");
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
            <span class="rc-dot"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M7 17 17 7M9 7h8v8"/></svg></span>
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
      <tr style="animation:viewIn .45s var(--ease) both;animation-delay:${i * 28}ms">
        <td><div class="cell-person"><span class="avatar" style="background:${AV_BG[i % AV_BG.length]}">${initials(r.name)}</span><div class="cp-name"><b>${esc(r.name)}</b><small>${esc(r.candidateId ? `C${r.candidateId}` : `R${r.id}`)}</small></div></div></td>
        <td class="muted-cell">${esc(r.email)}</td>
        <td>${esc(r.roleTitle)}</td>
        <td><span class="mono">${esc(r.source)}</span></td>
        <td class="muted-cell">${fmtDate(r.added)}</td>
        <td><div class="row-actions">${r.candidateId ? `<button class="btn btn-ghost btn-xs" data-open="${r.candidateId}">Open</button>` : `<span class="muted-cell" style="font-size:.72rem">General pool</span>`}</div></td>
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
      <tr data-open="${c.id}" style="animation:viewIn .4s var(--ease) both;animation-delay:${Math.min(i * 24, 240)}ms">
        <td class="col-check"><input type="checkbox" class="cbx" data-select="${c.id}" ${sel ? "checked" : ""}></td>
        <td><div class="cell-person"><span class="avatar" style="background:${AV_BG[i % AV_BG.length]}">${initials(c.name)}</span><div class="cp-name"><b>${esc(c.name)}</b><small>${esc(c.email)}</small></div></div></td>
        <td class="muted-cell">${esc(role)}</td>
        <td><div class="score-wrap"><div class="score-bar"><i style="--w:${c.score}%"></i></div><b>${c.score}%</b></div></td>
        <td><span class="status-badge ${STATUS_CLASS[c.status] || "st-new"}">${c.status}</span></td>
        <td class="muted-cell" style="font-size:.75rem">${esc(c.email)}</td>
        <td><div class="row-actions"><button class="btn btn-ghost btn-xs" data-open="${c.id}">Review</button></div></td>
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
    $("#drId").textContent = `C${c.id}`;
    $("#drNotes").value = c.notes || "";
    $("#drOutcome").value = c.status === "Rejected" ? "Failed" : c.status === "New" ? "Pending" : "Completed";
    $("#drRoundName").textContent = ROUNDS[c.round] || ROUNDS[0];
    $("#drDate").value = `${c.added}T10:00`;
    $("#drRingFill").style.strokeDashoffset = `${113 - (113 * c.score) / 100}`;
    $("#drRingTxt").textContent = c.score;
    $("#drExplain").textContent = c.explanation || `${c.score}% semantic overlap with ${role.title}.`;
    $("#drSummary").textContent = c.ai || "No summary yet — generate one for this candidate.";
    $("#drQuestions").innerHTML = (c.questions || []).map((q) => `<li>${esc(q)}</li>`).join("") || '<li style="color:var(--muted-2)">Generate a set of tailored questions.</li>';
    $("#drEmailSubject").value = "";
    $("#drEmailBody").value = "";
    $("#drSlotDate").value = isoDate(addDays(2));
    renderDrawerStages(c);
    renderDrawerMeetings(c);
    switchDrawerTab("eval");

    const layer = $("#drawerLayer");
    layer.classList.add("is-on");
    layer.setAttribute("aria-hidden", "false");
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

  const openBookSlotModal = () => {
    const candOpts = state.candidates.map((c) => `<option value="${c.id}">${esc(c.name)} · ${esc(roleTitle(c.roleId))}</option>`).join("");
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
  const formatAgentHtml = (text = "") => {
    let safe = esc(text);
    safe = safe.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
    safe = safe.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    safe = safe.replace(/\n/g, "<br>");
    return safe;
  };

  const agentMsg = (role, text, extra = {}) => {
    state.agent.push({ role, text, actions: extra.actions || [], list: extra.list || [] });
    renderAgent();
  };

  const renderAgent = () => {
    const log = $("#agentLog");
    if (!state.agent.length) {
      log.innerHTML = `
        <div class="msg msg-agent">
          <span class="msg-av">AI</span>
          <div class="msg-bubble">
            Connected to the live AI recruitment backend. I can create requisitions, shortlist &amp; rank candidates, and book rounds.<br>
            <ul><li>“Hire a Python ML Engineer”</li><li>“Shortlist candidates for SDE Intern”</li><li>“List open roles”</li><li>“Schedule the top candidate for Thursday 10:00”</li></ul>
          </div>
        </div>`;
    } else {
      log.innerHTML = state.agent.map((m) => {
        if (m.role === "user") return `<div class="msg msg-user">${esc(m.text)}</div>`;
        const actions = m.actions.length
          ? `<div class="agent-actions">${m.actions.map((a) => `<span><i></i>${esc(a)}</span>`).join("")}</div>`
          : "";
        const list = m.list.length ? `<ul>${m.list.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : "";
        return `<div class="msg msg-agent"><span class="msg-av">AI</span><div class="msg-bubble">${formatAgentHtml(m.text)}${list}${actions}</div></div>`;
      }).join("");
    }
    countTo($("#agentCount"), state.agent.filter((m) => m.role === "agent").length);
    log.scrollTop = log.scrollHeight;
  };

  const showAgentTyping = () => {
    const el = document.createElement("div");
    el.className = "msg msg-agent";
    el.innerHTML = `<span class="msg-av">AI</span><div class="msg-bubble"><div class="typing"><i></i><i></i><i></i></div></div>`;
    $("#agentLog").appendChild(el);
    $("#agentLog").scrollTop = 1e6;
    return el;
  };

  const runAgent = async (raw) => {
    const cmd = raw.trim();
    if (!cmd) return;
    const historySnapshot = state.agent.slice(-6).map((m) => ({ role: m.role, text: m.text }));
    agentMsg("user", cmd);
    $("#agentInput").value = "";
    const typingEl = showAgentTyping();
    try {
      const data = await apiFetch("/agent/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instruction: cmd, history: historySnapshot }),
      });
      typingEl.remove();
      const actionLabels = (data.actions || []).map((a) => {
        const ok = a.result && a.result.success !== false;
        return `${a.tool}${ok ? "" : " (failed)"}`;
      });
      agentMsg("agent", data.summary || "Task completed.", { actions: actionLabels });
      await loadFromBackend();
      toast("Agent execution complete");
    } catch (err) {
      typingEl.remove();
      agentMsg("agent", `Error: ${err.message}`);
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

  const openCvModal = async (resumeId) => {
    if (!resumeId) return toast("No resume file linked", "warn");
    try {
      const r = await apiFetch(`/resumes/${resumeId}`);
      const skills = (r.skills || "").split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
      const formatBlock = (txt, emptyMsg) =>
        txt ? `<div style="white-space:pre-line;font-size:.82rem;line-height:1.55;color:var(--ink)">${esc(txt)}</div>`
            : `<p class="muted-text" style="font-size:.8rem">${emptyMsg}</p>`;
      openModal(`
        <div class="modal-head">
          <div>
            <h2>${esc(r.candidate_name || "Candidate CV")}</h2>
            <p>${esc(r.email || "No email")} · ${esc(r.phone || "No phone")}</p>
          </div>
          <div class="row-gap">
            <a class="btn btn-ghost btn-xs" href="${API_BASE}/resumes/${resumeId}/file" target="_blank" rel="noopener noreferrer">Open File</a>
            <button class="icon-btn" data-act="modal-close"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
          </div>
        </div>
        <div class="modal-body" style="max-height:70vh;overflow-y:auto">
          <div>
            <div style="font-size:.72rem;font-weight:600;text-transform:uppercase;color:var(--muted);margin-bottom:6px">Skills</div>
            <div class="rc-skills">${skills.length ? skills.map((s) => `<span class="rc-skill">${esc(s)}</span>`).join("") : '<span class="muted-text">No skills extracted</span>'}</div>
          </div>
          <div class="panel inset" style="padding:12px">
            <div style="font-size:.72rem;font-weight:600;text-transform:uppercase;color:var(--muted);margin-bottom:6px">Experience</div>
            ${formatBlock(r.experience, "No experience details parsed.")}
          </div>
          <div class="panel inset" style="padding:12px">
            <div style="font-size:.72rem;font-weight:600;text-transform:uppercase;color:var(--muted);margin-bottom:6px">Projects</div>
            ${formatBlock(r.projects, "No project details parsed.")}
          </div>
          <div class="panel inset" style="padding:12px">
            <div style="font-size:.72rem;font-weight:600;text-transform:uppercase;color:var(--muted);margin-bottom:6px">Education</div>
            ${formatBlock(r.education, "No education details parsed.")}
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

  /* ══════════ UPLOAD ══════════ */
  const handleFiles = async (files) => {
    const list = Array.from(files || []).filter((f) => /\.(pdf|docx)$/i.test(f.name));
    if (!list.length) return toast("Only PDF or DOCX files are parsed", "warn");
    const roleId = $("#uploadRole").value || (state.roles[0] && state.roles[0].id);
    const progress = $("#uploadProgress");
    const fill = $("#uploadFill");
    const pct = $("#uploadPct");
    const label = $("#uploadLabel");
    progress.classList.add("is-on");
    const file = list[0];
    label.textContent = `Uploading & parsing ${file.name}…`;
    fill.style.width = "35%";
    pct.textContent = "35%";

    const formData = new FormData();
    formData.append("file", file);
    if (roleId) formData.append("jd_id", roleId);

    try {
      const res = await fetch(`${API_BASE}/resumes/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `Upload failed (${res.status})`);
      fill.style.width = "100%";
      pct.textContent = "100%";
      label.textContent = `${file.name} parsed and saved`;
      state.filters.resumeSearch = "";
      $("#resumeSearch").value = "";
      await loadFromBackend();
      toast(`${data.candidate_name || file.name} uploaded & evaluated`);
      setTimeout(() => progress.classList.remove("is-on"), 1400);
    } catch (err) {
      progress.classList.remove("is-on");
      toast(`Upload error: ${err.message}`, "warn");
    }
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

    const enterBtn = t.closest('[data-act="enter"], [data-act="enter-agent"]');
    if (enterBtn) {
      enterWorkspace(enterBtn.dataset.act === "enter-agent" ? "agent" : null);
      return;
    }
    if (t.closest('[data-act="cover"]')) return showCover();

    const viewBtn = t.closest("[data-view]");
    if (viewBtn) { showView(viewBtn.dataset.view); return; }

    if (t.closest("#drawerLayer .drawer-backdrop") || t.closest('[data-act="close-drawer"]')) return closeDrawer();

    const roleCard = t.closest("[data-role]");
    if (roleCard) {
      state.filters.candRole = roleCard.dataset.role;
      $("#candRoleFilter").value = state.filters.candRole;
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
    if (chip) { runAgent(chip.dataset.cmd); return; }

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
      case "browse": $("#fileInput").click(); break;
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
      case "agent-clear": state.agent = []; renderAgent(); toast("Conversation cleared"); break;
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
    if (t.id === "fileInput") { handleFiles(t.files); t.value = ""; return; }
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

  /* dropzone */
  const dz = $("#dropzone");
  ["dragenter", "dragover"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("is-over"); }));
  ["dragleave", "dragend"].forEach((ev) => dz.addEventListener(ev, () => dz.classList.remove("is-over")));
  dz.addEventListener("drop", (e) => {
    e.preventDefault();
    dz.classList.remove("is-over");
    handleFiles(e.dataTransfer.files);
  });
  dz.addEventListener("keydown", (e) => { if (e.key === "Enter") $("#fileInput").click(); });

  /* role-card spotlight (smooth 60fps RAF throttle) */
  let roleGridRaf = null;
  $("#roleGrid").addEventListener("mousemove", (e) => {
    if (roleGridRaf) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    const target = e.target;
    roleGridRaf = requestAnimationFrame(() => {
      roleGridRaf = null;
      const card = target.closest(".role-card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${((clientX - r.left) / r.width) * 100}%`);
      card.style.setProperty("--my", `${((clientY - r.top) / r.height) * 100}%`);
    });
  });

  /* cover preview parallax */
  const cp = $(".cp-window");
  if (cp && window.matchMedia("(hover: hover)").matches) {
    $("#cover").addEventListener("mousemove", (e) => {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      cp.style.transform = `rotateY(${x * 5}deg) rotateX(${-y * 4}deg) translateY(${-y * 6}px)`;
    });
    $("#cover").addEventListener("mouseleave", () => { cp.style.transform = "none"; });
  }

  window.addEventListener("resize", revealDrawerRail);

  /* ══════════ INIT ══════════ */
  document.body.style.overflow = "hidden";
  renderAll();
  renderAgent();
  loadFromBackend();
  $("#drSlotDate").value = isoDate(addDays(2));
  $("#tplSelect").addEventListener("change", renderTemplates);
  setTimeout(revealDrawerRail, 100);
})();
