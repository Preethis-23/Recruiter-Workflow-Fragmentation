const API_BASE = '/api';

// ─── DOM Elements ────────────────────────────────────────────────────────────
const navLinks = document.querySelectorAll('.nav-links li');
const views = document.querySelectorAll('.view-section');
const jdGrid = document.getElementById('jd-grid');
const resumesTable = document.querySelector('#resumes-table tbody');
const candidatesTable = document.querySelector('#candidates-table tbody');
const jdFilterSelect = document.getElementById('jd-filter-select');
const chatHistory = document.getElementById('chat-history');
const agentInput = document.getElementById('agent-input');
const apiStatus = document.getElementById('api-status');
const uploadZone = document.getElementById('upload-zone');
const uploadInput = document.getElementById('resume-upload-input');
const uploadStatus = document.getElementById('upload-status');
const agentConsoleOutput = document.getElementById('agent-console-output');
const agentInstruction = document.getElementById('agent-instruction');

// Custom Select Wrapper
function createCustomDropdown(selectId) {
    const select = document.getElementById(selectId);
    if (!select) return;
    
    // Remove existing wrapper if it exists (for repopulating)
    if (select.parentElement && select.parentElement.classList.contains('custom-select-wrapper')) {
        const wrapper = select.parentElement;
        wrapper.replaceWith(select);
        select.style.display = '';
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'custom-select-wrapper custom-select-' + selectId;
    wrapper.id = 'custom-select-wrapper-' + selectId;
    
    const trigger = document.createElement('div');
    trigger.className = 'custom-select' + (select.classList.contains('glass-input') ? ' glass-input' : '');
    
    const selectedText = document.createElement('span');
    selectedText.className = 'custom-select-value';
    const selectedOpt = select.options[select.selectedIndex];
    selectedText.textContent = selectedOpt ? selectedOpt.textContent : (select.options[0]?.textContent || 'Select...');
    
    const arrow = document.createElement('i');
    arrow.className = 'fa-solid fa-chevron-down custom-arrow';
    
    trigger.appendChild(selectedText);
    trigger.appendChild(arrow);
    
    const optionsContainer = document.createElement('div');
    optionsContainer.className = 'custom-select-options';
    
    Array.from(select.options).forEach((opt) => {
        const optionDiv = document.createElement('div');
        optionDiv.className = 'custom-select-option' + (opt.selected ? ' selected' : '');
        optionDiv.textContent = opt.textContent;
        optionDiv.dataset.value = opt.value;
        optionDiv.addEventListener('click', (e) => {
            e.stopPropagation();
            select.value = opt.value;
            selectedText.textContent = opt.textContent;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            wrapper.classList.remove('open');
            Array.from(optionsContainer.children).forEach(c => c.classList.remove('selected'));
            optionDiv.classList.add('selected');
        });
        optionsContainer.appendChild(optionDiv);
    });
    
    trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = wrapper.classList.contains('open');
        // Close all other dropdowns
        document.querySelectorAll('.custom-select-wrapper').forEach(w => {
            if (w !== wrapper) w.classList.remove('open');
        });
        if (!isOpen) {
            wrapper.classList.add('open');
        } else {
            wrapper.classList.remove('open');
        }
    });
    
    // Hide real select
    select.style.display = 'none';
    
    // Assemble
    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);
    wrapper.appendChild(trigger);
    wrapper.appendChild(optionsContainer);
}

function syncCustomDropdown(selectId) {
    const select = document.getElementById(selectId);
    if (!select) return;
    const wrapper = document.getElementById('custom-select-wrapper-' + selectId) || select.closest('.custom-select-wrapper');
    if (!wrapper) return;
    const selectedText = wrapper.querySelector('.custom-select-value');
    const selectedOpt = select.options[select.selectedIndex];
    if (selectedText && selectedOpt) {
        selectedText.textContent = selectedOpt.textContent;
    }
    const options = wrapper.querySelectorAll('.custom-select-option');
    options.forEach(opt => {
        if (opt.dataset.value === select.value) {
            opt.classList.add('selected');
        } else {
            opt.classList.remove('selected');
        }
    });
}

document.addEventListener('click', () => {
    document.querySelectorAll('.custom-select-wrapper').forEach(w => w.classList.remove('open'));
});

navLinks.forEach(link => {
    link.addEventListener('click', () => {
        navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        const targetView = link.getAttribute('data-view');
        
        views.forEach(v => v.classList.remove('active'));
        const targetSection = document.getElementById(`view-${targetView}`);
        if (targetSection) targetSection.classList.add('active');
        
        if (targetView === 'dashboard') loadJDs();
        if (targetView === 'resumes') loadResumes();
        if (targetView === 'candidates') loadCandidates();
        if (targetView === 'calendar') loadCalendar();
        if (targetView === 'settings') loadSelectedDefaultTemplate();

        // Smoothly retract auto-hide taskbar upon item selection
        const sb = document.querySelector('.sidebar');
        if (sb) sb.classList.remove('taskbar-visible');
    });
});

// ─── Auto-Hide Left Taskbar Smooth Interactivity ────────────────────────────
const sidebarNav = document.querySelector('.sidebar');
if (sidebarNav) {
    let hideTaskbarTimer = null;
    let initialDismissDone = false;

    // Dismiss initial visible state once user moves cursor
    const dismissInitialPeek = (e) => {
        if (!initialDismissDone) {
            initialDismissDone = true;
            // If cursor started outside the sidebar, smoothly retract it
            if (e.clientX > 260 || (e.clientX > 30 && !sidebarNav.matches(':hover'))) {
                sidebarNav.classList.remove('initial-peek');
                sidebarNav.classList.remove('taskbar-visible');
            } else {
                // If cursor is on or near the sidebar, just swap class so standard hover logic takes over
                sidebarNav.classList.remove('initial-peek');
                sidebarNav.classList.add('taskbar-visible');
            }
        }
    };

    document.addEventListener('mousemove', (e) => {
        if (!initialDismissDone) {
            dismissInitialPeek(e);
        }

        // Trigger opening when mouse approaches left edge (<= 24px)
        if (e.clientX <= 24) {
            clearTimeout(hideTaskbarTimer);
            sidebarNav.classList.add('taskbar-visible');
        } else if (e.clientX > 260) {
            if (!sidebarNav.matches(':hover') && !sidebarNav.contains(document.activeElement)) {
                hideTaskbarTimer = setTimeout(() => {
                    sidebarNav.classList.remove('taskbar-visible');
                    sidebarNav.classList.remove('initial-peek');
                }, 160);
            }
        }
    });

    sidebarNav.addEventListener('mouseenter', () => {
        clearTimeout(hideTaskbarTimer);
        sidebarNav.classList.add('taskbar-visible');
    });

    sidebarNav.addEventListener('mouseleave', () => {
        hideTaskbarTimer = setTimeout(() => {
            sidebarNav.classList.remove('taskbar-visible');
            sidebarNav.classList.remove('initial-peek');
        }, 160);
    });
}

// ─── API Health ─────────────────────────────────────────────────────────────
async function checkHealth() {
    try {
        const res = await fetch('/health');
        if (res.ok) {
            if (apiStatus) apiStatus.textContent = '';
            const dot = document.querySelector('.dot');
            if (dot) {
                dot.style.background = 'var(--success)';
                dot.style.boxShadow = '0 0 8px var(--success)';
            }
        } else {
            throw new Error('API Offline');
        }
    } catch (e) {
        if (apiStatus) apiStatus.textContent = '';
        const dot = document.querySelector('.dot');
        if (dot) {
            dot.style.background = 'var(--danger)';
            dot.style.boxShadow = '0 0 8px var(--danger)';
        }
    }
}

// ─── Global State for Filtering ─────────────────────────────────────────────
let allJDsData = [];
let allResumesData = [];

const AVATAR_PALETTES = [
    { bg: '#fee2e2', text: '#991b1b' }, // Rose
    { bg: '#fef3c7', text: '#92400e' }, // Amber
    { bg: '#dcfce7', text: '#166534' }, // Emerald
    { bg: '#e0f2fe', text: '#075985' }, // Sky
    { bg: '#ede9fe', text: '#5b21b6' }, // Violet
    { bg: '#fae8ff', text: '#86198f' }, // Fuchsia
    { bg: '#f1f5f9', text: '#334155' }  // Slate
];

function getAvatarStyle(name) {
    if (!name) return AVATAR_PALETTES[0];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    const index = Math.abs(hash) % AVATAR_PALETTES.length;
    return AVATAR_PALETTES[index];
}

function getInitials(name) {
    if (!name || name === 'Unknown') return 'CD';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// ─── Job Descriptions ───────────────────────────────────────────────────────
async function loadJDs() {
    try {
        const [jdsRes, candsRes] = await Promise.all([
            fetch(API_BASE + '/jds/'),
            fetch(API_BASE + '/candidates/').catch(() => null)
        ]);
        
        const jds = await jdsRes.json();
        allJDsData = jds || [];
        
        let allCands = [];
        if (candsRes && candsRes.ok) {
            allCands = await candsRes.json() || [];
        }

        // Update stats
        const activeJdEl = document.getElementById('stats-active-jds');
        if (activeJdEl) activeJdEl.textContent = allJDsData.length;

        const activeJdPill = document.getElementById('stats-active-jds-pill');
        if (activeJdPill) activeJdPill.textContent = allJDsData.length + ' Roles';
        
        const totalCandEl = document.getElementById('stats-total-candidates');
        if (totalCandEl) totalCandEl.textContent = allCands.length;

        const highMatchEl = document.getElementById('stats-high-match-count');
        if (highMatchEl) {
            const highCount = allCands.filter(c => (c.similarity_score || 0) >= 0.75).length;
            highMatchEl.textContent = highCount;
        }

        // Update department filter
        const deptFilter = document.getElementById('jd-department-filter');
        if (deptFilter) {
            const currentDept = deptFilter.value;
            const depts = Array.from(new Set(allJDsData.map(j => j.department).filter(Boolean)));
            deptFilter.innerHTML = '<option value="">All Departments</option>';
            depts.forEach(d => {
                const opt = document.createElement('option');
                opt.value = d;
                opt.textContent = d;
                if (d === currentDept) opt.selected = true;
                deptFilter.appendChild(opt);
            });
            createCustomDropdown('jd-department-filter');
        }

        renderJDCards(allJDsData, allCands);
    } catch (e) {
        console.error('Failed to load JDs', e);
        if (jdGrid) jdGrid.innerHTML = '<p style="color: var(--danger); padding: 1.5rem;">Failed to load requisitions. Please refresh.</p>';
    }
    populateJdFilter();
}

function filterJDs() {
    const searchVal = (document.getElementById('jd-search-input')?.value || '').toLowerCase().trim();
    const deptVal = document.getElementById('jd-department-filter')?.value || '';

    const filtered = allJDsData.filter(jd => {
        const matchesSearch = !searchVal || 
            (jd.title && jd.title.toLowerCase().includes(searchVal)) ||
            (jd.department && jd.department.toLowerCase().includes(searchVal)) ||
            (jd.description && jd.description.toLowerCase().includes(searchVal)) ||
            (jd.required_skills && jd.required_skills.toLowerCase().includes(searchVal));
        const matchesDept = !deptVal || jd.department === deptVal;
        return matchesSearch && matchesDept;
    });

    renderJDCards(filtered, candidatesData);
}

function renderJDCards(jds, candsList = []) {
    if (!jdGrid) return;
    jdGrid.innerHTML = '';

    if (jds.length === 0) {
        jdGrid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 3rem 1.5rem; background: #FFFFFF; border: 1px dashed var(--border); border-radius: 10px;">
                <div style="width: 44px; height: 44px; border-radius: 8px; background: var(--surface); display: flex; align-items: center; justify-content: center; margin: 0 auto 0.75rem; color: var(--text-tertiary); font-size: 1.25rem;">
                    <i class="fa-solid fa-briefcase"></i>
                </div>
                <h3 style="margin-bottom: 0.25rem; font-size: 15px; font-weight: 600;">No Requisitions Found</h3>
                <p style="color: var(--text-muted); font-size: 13px; max-width: 380px; margin: 0 auto 1.25rem; line-height: 1.5;">Create a new role to define required skills and begin automatic AI candidate scoring.</p>
                <button class="btn-primary" onclick="showCreateJDModal()"><i class="fa-solid fa-plus"></i> Create First Role</button>
            </div>
        `;
        return;
    }

    jds.forEach(jd => {
        const el = document.createElement('div');
        el.className = 'role-card';

        // Candidate match counts for this JD
        const jdCands = (candsList || []).filter(c => (c.jd_id === jd.id) || (c.job_description && c.job_description.id === jd.id));
        const candCount = jdCands.length;
        const topFitCount = jdCands.filter(c => (c.similarity_score || 0) >= 0.75).length;

        // Skills pills
        let skillsHtml = '';
        if (jd.required_skills) {
            const skillList = jd.required_skills.split(',').map(s => s.trim()).filter(Boolean);
            skillsHtml = skillList.slice(0, 4).map(skill => `<span class="role-skill-pill">${escapeHtml(skill)}</span>`).join('');
            if (skillList.length > 4) {
                skillsHtml += `<span class="role-skill-pill" style="color: var(--text-muted);">+${skillList.length - 4}</span>`;
            }
        }

        const dept = jd.department || 'General';
        const loc = jd.location || 'Remote / Hybrid';

        el.innerHTML = `
            <div>
                <div class="role-card-top">
                    <div class="role-card-tags">
                        <span class="role-dept-tag">${escapeHtml(dept)}</span>
                        <span class="role-loc-text">${escapeHtml(loc)}</span>
                    </div>
                </div>
                
                <h3 class="role-title" onclick="viewCandidatesForRole(${jd.id})" title="Click to view candidate pipeline">${escapeHtml(jd.title)}</h3>
                
                ${skillsHtml ? `<div class="role-skills-row">${skillsHtml}</div>` : ''}
            </div>

            <div>
                <div class="role-divider"></div>
                <div class="role-card-footer">
                    <div class="role-metrics">
                        <span><i class="fa-solid fa-users" style="color: var(--text-tertiary); margin-right: 4px;"></i> <strong>${candCount}</strong> candidates</span>
                        ${topFitCount > 0 ? `<span style="color: var(--success); font-weight: 500; margin-left: 6px;">· ${topFitCount} strong</span>` : ''}
                    </div>
                    <div class="role-card-actions">
                        <button class="btn-role-pipeline" onclick="viewCandidatesForRole(${jd.id})" title="View auto-ranked pipeline">
                            Pipeline →
                        </button>
                        <button class="btn-role-icon" onclick="quickUploadForRole(${jd.id})" title="Upload CVs">
                            <i class="fa-solid fa-cloud-arrow-up"></i>
                        </button>
                        <button class="btn-role-icon-danger" onclick="deleteJD(${jd.id})" title="Delete Role">
                            <i class="fa-regular fa-trash-can"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
        jdGrid.appendChild(el);
    });

    // Add "New Role" dashed card at the end
    const addCard = document.createElement('div');
    addCard.className = 'role-add-card';
    addCard.onclick = showCreateJDModal;
    addCard.innerHTML = `
        <div class="role-add-icon"><i class="fa-solid fa-plus"></i></div>
        <div class="role-add-title">Add New Role</div>
        <div class="role-add-desc">Define requirements and AI scoring rubrics</div>
    `;
    jdGrid.appendChild(addCard);
}

function viewCandidatesForRole(jdId) {
    if (jdFilterSelect) {
        jdFilterSelect.value = jdId;
        syncCustomDropdown('jd-filter-select');
    }
    
    // Find role title
    const targetJd = (allJDsData || []).find(j => j.id == jdId);
    const jdTitle = targetJd ? targetJd.title : `Role #${jdId}`;
    
    // Show back banner on Candidates tab
    const banner = document.getElementById('candidates-role-filter-banner');
    const roleNameEl = document.getElementById('filter-banner-role-name');
    if (banner && roleNameEl) {
        roleNameEl.textContent = jdTitle;
        banner.style.display = 'flex';
    }

    const candNav = document.querySelector('[data-view="candidates"]');
    if (candNav) {
        navLinks.forEach(l => l.classList.remove('active'));
        candNav.classList.add('active');
        views.forEach(v => v.classList.remove('active'));
        document.getElementById('view-candidates').classList.add('active');
    }
    loadCandidates();
}

function backToJobDescriptions() {
    const dashNav = document.querySelector('[data-view="dashboard"]');
    if (dashNav) {
        navLinks.forEach(l => l.classList.remove('active'));
        dashNav.classList.add('active');
        views.forEach(v => v.classList.remove('active'));
        document.getElementById('view-dashboard').classList.add('active');
    }
    loadJDs();
    // Candidates tab remains filtered as requested!
}

function clearRoleFilter() {
    if (jdFilterSelect) {
        jdFilterSelect.value = '';
        syncCustomDropdown('jd-filter-select');
    }
    const banner = document.getElementById('candidates-role-filter-banner');
    if (banner) banner.style.display = 'none';
    loadCandidates();
}

function quickUploadForRole(jdId) {
    const resumeNav = document.querySelector('[data-view="resumes"]');
    if (resumeNav) {
        navLinks.forEach(l => l.classList.remove('active'));
        resumeNav.classList.add('active');
        views.forEach(v => v.classList.remove('active'));
        document.getElementById('view-resumes').classList.add('active');
    }
    
    setTimeout(() => {
        const uploadSelect = document.getElementById('upload-jd-select');
        if (uploadSelect) {
            uploadSelect.value = jdId;
            syncCustomDropdown('upload-jd-select');
        }
        loadResumes();
        document.getElementById('upload-zone')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
}

async function createJD(e) {
    e.preventDefault();
    const payload = {
        title: document.getElementById('jd-title').value,
        department: document.getElementById('jd-dept').value,
        description: document.getElementById('jd-desc').value,
        required_skills: document.getElementById('jd-skills').value,
    };
    
    try {
        const res = await fetch(API_BASE + '/jds/', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(payload)
        });
        
        if (res.ok) {
            closeModals();
            loadJDs();
            document.getElementById('create-jd-form').reset();
        } else {
            const err = await res.json();
            alert('Error creating JD: ' + (err.detail || 'Unknown error'));
        }
    } catch (e) {
        alert('Failed to create JD. Check the console.');
        console.error(e);
    }
}
document.getElementById('create-jd-form').addEventListener('submit', createJD);

async function deleteJD(id) {
    if (!confirm('Are you sure you want to delete this Job Description and all associated candidate evaluations?')) return;
    try {
        const res = await fetch(API_BASE + '/jds/' + id, { method: 'DELETE' });
        if (res.ok) {
            loadJDs();
            loadCandidates();
            loadResumes();
            loadDashboard();
        } else {
            alert('Failed to delete job description.');
        }
    } catch (e) {
        console.error('Error deleting JD:', e);
        alert('Network error deleting job description.');
    }
}

// ─── Resume Upload (Drag & Drop + File Picker) ─────────────────────────────
async function uploadFile(file) {
    const progressContainer = document.getElementById('upload-progress-container');
    const progressBar = document.getElementById('upload-progress-bar');
    
    if (progressContainer) progressContainer.style.display = 'block';
    if (progressBar) progressBar.style.width = '30%';
    
    uploadStatus.textContent = 'Uploading & parsing ' + file.name + '...';
    uploadStatus.style.color = 'var(--text-muted)';
    
    const formData = new FormData();
    formData.append('file', file);
    
    const jdSelect = document.getElementById('upload-jd-select');
    if (!jdSelect || !jdSelect.value) {
        uploadStatus.style.color = 'var(--danger)';
        uploadStatus.textContent = '✗ Error: A target job description is required for uploading resumes.';
        if (progressBar) progressBar.style.width = '0%';
        return;
    }
    formData.append('jd_id', jdSelect.value);
    
    try {
        if (progressBar) progressBar.style.width = '60%';
        const res = await fetch(API_BASE + '/resumes/upload', {
            method: 'POST',
            body: formData
        });
        
        if (progressBar) progressBar.style.width = '100%';
        
        if (res.ok) {
            const data = await res.json();
            uploadStatus.style.color = 'var(--success)';
            uploadStatus.textContent = '✓ Successfully parsed & auto-evaluated: ' + (data.candidate_name || file.name);
            
            // Auto sync filter dropdown to target JD and refresh candidate view
            if (jdSelect.value) {
                jdFilterSelect.value = jdSelect.value;
            }
            loadResumes();
            loadCandidates();
            loadJDs();
        } else {
            const err = await res.json();
            uploadStatus.style.color = 'var(--danger)';
            uploadStatus.textContent = '✗ ' + (err.detail || 'Upload failed');
        }
    } catch (e) {
        uploadStatus.style.color = 'var(--danger)';
        uploadStatus.textContent = '✗ Network error uploading file';
        console.error(e);
    }
    
    // Reset status and progress after 4 seconds
    setTimeout(() => {
        if (progressContainer) progressContainer.style.display = 'none';
        if (progressBar) progressBar.style.width = '0%';
        uploadStatus.textContent = '';
    }, 4000);
}

// File picker handler
uploadInput.addEventListener('change', async (e) => {
    const files = e.target.files;
    for (let i = 0; i < files.length; i++) {
        await uploadFile(files[i]);
    }
    uploadInput.value = '';  // Reset so same file can be re-selected
});

// Drag and drop handlers
uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadZone.classList.add('dragover');
});

uploadZone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('dragover');
});

uploadZone.addEventListener('drop', async (e) => {
    e.preventDefault();
    uploadZone.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    for (let i = 0; i < files.length; i++) {
        await uploadFile(files[i]);
    }
});

// Resume listing
async function loadResumes() {
    try {
        const res = await fetch(API_BASE + '/resumes/');
        const resumes = await res.json();
        allResumesData = resumes || [];
        
        const countBadge = document.getElementById('resumes-count-badge');
        if (countBadge) countBadge.textContent = allResumesData.length + ' Resumes';
        
        renderResumesTable(allResumesData);
    } catch (e) {
        console.error('Failed to load resumes', e);
        if (resumesTable) {
            resumesTable.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--danger); padding: 1.5rem;">Failed to load resume database.</td></tr>';
        }
    }
}

function filterResumes() {
    const searchVal = (document.getElementById('resume-search-input')?.value || '').toLowerCase().trim();
    const filtered = allResumesData.filter(r => {
        return !searchVal ||
            (r.candidate_name && r.candidate_name.toLowerCase().includes(searchVal)) ||
            (r.email && r.email.toLowerCase().includes(searchVal)) ||
            (r.applied_roles && r.applied_roles.some(role => role.toLowerCase().includes(searchVal)));
    });
    renderResumesTable(filtered);
}

function renderResumesTable(resumes) {
    if (!resumesTable) return;
    resumesTable.innerHTML = '';
    
    if (resumes.length === 0) {
        resumesTable.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 3rem 1.5rem;">
                    <i class="fa-solid fa-file-circle-question" style="font-size: 1.8rem; color: var(--text-tertiary); margin-bottom: 0.5rem; display: block;"></i>
                    <strong style="font-size: 14px; color: var(--text-main); display: block; margin-bottom: 0.25rem;">No resumes found in repository</strong>
                    <span style="font-size: 13px; color: var(--text-muted);">Drop resumes into the upload area above to parse and match them.</span>
                </td>
            </tr>
        `;
        return;
    }

    resumes.forEach(r => {
        const row = document.createElement('tr');
        const parsedDate = r.parsed_at ? new Date(r.parsed_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently Added';
        const name = r.candidate_name || 'Candidate #' + r.id;
        const email = r.email || 'No email parsed';
        const initials = getInitials(name);

        // A candidate will ONLY have one role: either applied role or General Pool
        const singleRole = r.target_role || (r.applied_roles && r.applied_roles.length > 0 ? r.applied_roles[0] : null);
        const roleHtml = singleRole
            ? `<span class="role-tag-pill"><i class="fa-solid fa-briefcase" style="font-size: 11px; margin-right: 5px; color: var(--text-muted);"></i>${escapeHtml(singleRole)}</span>`
            : `<span class="role-tag-pill role-pool-pill">General Pool</span>`;

        row.innerHTML = `
            <td>
                <div class="candidate-avatar-cell">
                    <div class="candidate-initials-box">
                        ${initials}
                    </div>
                    <div class="candidate-info-block">
                        <a class="candidate-name-link" onclick="openResumeViewerModal(${r.id})" title="Click to view candidate CV">${escapeHtml(name)}</a>
                    </div>
                </div>
            </td>
            <td>
                <a href="mailto:${escapeHtml(email)}" class="contact-email-link" title="Send email to candidate">
                    <i class="fa-regular fa-envelope"></i>
                    <span>${escapeHtml(email)}</span>
                </a>
            </td>
            <td>${roleHtml}</td>
            <td>
                <div class="date-cell">
                    <i class="fa-regular fa-clock"></i>
                    <span>${parsedDate}</span>
                </div>
            </td>
            <td style="text-align: right;">
                <div class="table-actions">
                    <button class="btn-table-profile" onclick="openResumeViewerModal(${r.id})" title="View Full Resume / CV">
                        <i class="fa-regular fa-file-lines"></i> View CV
                    </button>
                    <button class="btn-table-delete" onclick="deleteResume(${r.id})" title="Delete Resume from Repository">
                        <i class="fa-regular fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;
        resumesTable.appendChild(row);
    });
}

async function evaluateResumeCandidate(resumeId, candidateName) {
    // 1. Look in cached candidatesData
    let cand = candidatesData.find(c => c.resume_id === resumeId || (c.resume && c.resume.id === resumeId));
    if (cand) {
        viewCandidate(cand.id);
        return;
    }
    
    // 2. Query candidates by resume_id from API
    try {
        const res = await fetch(API_BASE + '/candidates/?resume_id=' + resumeId);
        const cands = await res.json();
        if (cands && cands.length > 0) {
            viewCandidate(cands[0].id);
            return;
        }
    } catch (e) {
        console.error('Error fetching candidate for resume:', e);
    }
    
    // 3. If no candidate evaluation exists yet for this resume, let recruiter pick role to rank/evaluate against
    try {
        const resJd = await fetch(API_BASE + '/jds/');
        const jds = await resJd.json();
        if (!jds || jds.length === 0) {
            alert('Please create at least one Job Description before running candidate evaluation.');
            return;
        }
        
        const listText = jds.map((j, idx) => `${idx + 1}. ${j.title} (ID #${j.id})`).join('\n');
        const choice = prompt(`Select target role to evaluate ${candidateName} against:\n\n${listText}\n\nEnter role number (1-${jds.length}):`);
        if (!choice) return;
        
        const choiceIdx = parseInt(choice) - 1;
        if (isNaN(choiceIdx) || choiceIdx < 0 || choiceIdx >= jds.length) {
            alert('Invalid role selection.');
            return;
        }
        
        const chosenJd = jds[choiceIdx];
        // Trigger auto-ranking for this JD
        await fetch(API_BASE + '/candidates/rank/' + chosenJd.id, { method: 'POST' });
        await loadCandidates();
        
        const newCand = candidatesData.find(c => c.resume_id === resumeId || (c.resume && c.resume.id === resumeId));
        if (newCand) {
            viewCandidate(newCand.id);
        } else {
            alert(`Candidate evaluated for "${chosenJd.title}"!`);
        }
    } catch (e) {
        console.error('Error auto-evaluating candidate:', e);
        alert('Failed to run candidate evaluation.');
    }
}

async function deleteResume(id) {
    if (!confirm('Are you sure you want to delete this resume and associated candidate evaluations?')) return;
    try {
        const res = await fetch(API_BASE + '/resumes/' + id, { method: 'DELETE' });
        if (res.ok) {
            loadResumes();
            loadCandidates();
            loadJDs();
            loadDashboard();
        } else {
            alert('Failed to delete resume.');
        }
    } catch (e) {
        console.error('Error deleting resume:', e);
        alert('Network error deleting resume.');
    }
}

// ─── Candidates ─────────────────────────────────────────────────────────────
async function populateJdFilter() {
    try {
        const res = await fetch(API_BASE + '/jds/');
        const jds = await res.json();
        const currentJdFilterVal = jdFilterSelect ? jdFilterSelect.value : '';
        const uploadSelect = document.getElementById('upload-jd-select');
        const currentUploadVal = uploadSelect ? uploadSelect.value : '';

        if (jdFilterSelect) {
            jdFilterSelect.innerHTML = '<option value="">All Job Descriptions</option>';
            jds.forEach(jd => {
                const opt = document.createElement('option');
                opt.value = jd.id;
                opt.textContent = jd.title;
                jdFilterSelect.appendChild(opt);
            });
            if (currentJdFilterVal) jdFilterSelect.value = currentJdFilterVal;
            createCustomDropdown('jd-filter-select');
        }
        
        // Also populate the upload target role select on Resume tab
        if (uploadSelect) {
            uploadSelect.innerHTML = '<option value="" disabled selected>Select Target Role to match...</option>';
            jds.forEach(jd => {
                const opt = document.createElement('option');
                opt.value = jd.id;
                opt.textContent = jd.title;
                uploadSelect.appendChild(opt);
            });
            if (currentUploadVal) uploadSelect.value = currentUploadVal;
            createCustomDropdown('upload-jd-select');
        }

        // Initialize candidate filter custom dropdowns
        createCustomDropdown('candidate-status-filter');
        createCustomDropdown('candidate-sort-select');
    } catch (e) {
        console.error('Failed to load JD filter', e);
    }
}

let selectedCandidates = new Set();
let candidatesData = [];
let currentSort = { col: 'score', dir: 'desc' };
let currentNotesCandidateId = null;

let currentQuickFilter = 'all';

function setCandidateQuickTab(tab, btn) {
    currentQuickFilter = tab;
    document.querySelectorAll('.segment-tab').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    filterAndRenderCandidates();
}

function toggleSelectAllCandidates(masterCheckbox) {
    const checkboxes = document.querySelectorAll('.candidate-checkbox');
    selectedCandidates.clear();
    checkboxes.forEach(cb => {
        cb.checked = masterCheckbox.checked;
        if (cb.checked) {
            selectedCandidates.add(parseInt(cb.dataset.id));
        }
    });
    updateBulkActionsState();
}

function onCandidateCheckboxChange(id, cb) {
    if (cb.checked) {
        selectedCandidates.add(id);
    } else {
        selectedCandidates.delete(id);
    }
    
    // Update master select checkbox status
    const master = document.getElementById('select-all-candidates');
    const totalCount = document.querySelectorAll('.candidate-checkbox').length;
    if (master) {
        master.checked = (selectedCandidates.size === totalCount && totalCount > 0);
        master.indeterminate = (selectedCandidates.size > 0 && selectedCandidates.size < totalCount);
    }
    
    updateBulkActionsState();
}

function updateBulkActionsState() {
    const countSpan = document.getElementById('selected-count');
    if (countSpan) {
        countSpan.textContent = selectedCandidates.size + ' candidates selected';
    }
    
    const tabSel = document.getElementById('tab-count-selected');
    if (tabSel) {
        tabSel.textContent = selectedCandidates.size;
    }

    const confirmBtn = document.getElementById('btn-confirm-batch');
    if (confirmBtn) {
        confirmBtn.disabled = selectedCandidates.size === 0;
    }
}

function selectTopMatches(threshold = 75) {
    selectedCandidates.clear();
    candidatesData.forEach(c => {
        let score = c.similarity_score;
        if (score !== null && score <= 1.0) score = score * 100;
        if (score !== null && score >= threshold) {
            selectedCandidates.add(c.id);
        }
    });

    const master = document.getElementById('select-all-candidates');
    if (master) {
        master.checked = (selectedCandidates.size === candidatesData.length && candidatesData.length > 0);
        master.indeterminate = (selectedCandidates.size > 0 && selectedCandidates.size < candidatesData.length);
    }

    updateBulkActionsState();
    filterAndRenderCandidates();
}

async function loadCandidates() {
    try {
        const jdId = jdFilterSelect ? jdFilterSelect.value : '';
        const url = jdId ? (API_BASE + '/candidates/?jd_id=' + jdId) : (API_BASE + '/candidates/');
        const res = await fetch(url);
        const cands = await res.json();
        
        candidatesData = cands || [];

        // Show/hide role filter back banner
        const banner = document.getElementById('candidates-role-filter-banner');
        const roleNameEl = document.getElementById('filter-banner-role-name');
        if (jdId && banner && roleNameEl) {
            const targetJd = (allJDsData || []).find(j => j.id == jdId);
            roleNameEl.textContent = targetJd ? targetJd.title : (jdFilterSelect.options[jdFilterSelect.selectedIndex]?.textContent || `Role #${jdId}`);
            banner.style.display = 'flex';
        } else if (banner) {
            banner.style.display = 'none';
        }

        // Reset bulk selection
        selectedCandidates.clear();
        const master = document.getElementById('select-all-candidates');
        if (master) {
            master.checked = false;
            master.indeterminate = false;
        }
        updateBulkActionsState();
        
        // Update Candidate Quick Tab Counts & Header
        updateCandidateKPIs(candidatesData);
        
        filterAndRenderCandidates();
    } catch (e) {
        console.error('Failed to load candidates', e);
        if (candidatesTable) {
            candidatesTable.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--danger); padding: 2rem;">Failed to load candidate roster. Please retry.</td></tr>';
        }
    }
}

function updateCandidateKPIs(cands) {
    const candPill = document.getElementById('cand-stats-total-pill');
    if (candPill) candPill.textContent = cands.length + ' Candidates';

    const topCount = cands.filter(c => {
        let s = c.similarity_score;
        if (s !== null && s <= 1.0) s = s * 100;
        return s !== null && s >= 75;
    }).length;
    const tabStrong = document.getElementById('tab-count-strong');
    if (tabStrong) tabStrong.textContent = topCount;

    const intCount = cands.filter(c => c.status === 'Interview' || c.status === 'Screening' || c.status === 'Offer').length;
    const tabPipe = document.getElementById('tab-count-pipeline');
    if (tabPipe) tabPipe.textContent = intCount;

    const tabSel = document.getElementById('tab-count-selected');
    if (tabSel) tabSel.textContent = selectedCandidates.size;
}

function handleCandidateSortChange(sortVal) {
    if (sortVal === 'score-desc') {
        currentSort = { col: 'score', dir: 'desc' };
    } else if (sortVal === 'score-asc') {
        currentSort = { col: 'score', dir: 'asc' };
    } else if (sortVal === 'name-asc') {
        currentSort = { col: 'name', dir: 'asc' };
    } else if (sortVal === 'role-asc') {
        currentSort = { col: 'role', dir: 'asc' };
    }
    filterAndRenderCandidates();
}

function sortCandidates(col) {
    if (currentSort.col === col) {
        currentSort.dir = currentSort.dir === 'asc' ? 'desc' : 'asc';
    } else {
        currentSort.col = col;
        currentSort.dir = col === 'score' ? 'desc' : 'asc';
    }

    // Sync select dropdown if applicable
    const sortSelect = document.getElementById('candidate-sort-select');
    if (sortSelect) {
        const combined = `${col}-${currentSort.dir}`;
        if (sortSelect.querySelector(`option[value="${combined}"]`)) {
            sortSelect.value = combined;
        }
    }

    filterAndRenderCandidates();
}

function filterAndRenderCandidates() {
    const searchVal = (document.getElementById('candidate-search-input')?.value || '').toLowerCase().trim();
    const statusVal = document.getElementById('candidate-status-filter')?.value || '';

    let filtered = candidatesData.filter(c => {
        // Tab Quick Filter
        let score = c.similarity_score;
        if (score !== null && score !== undefined && score <= 1.0) score = score * 100;

        if (currentQuickFilter === 'strong') {
            if (score === null || score === undefined || score < 75) return false;
        } else if (currentQuickFilter === 'pipeline') {
            if (c.status !== 'Interview' && c.status !== 'Screening' && c.status !== 'Offer') return false;
        } else if (currentQuickFilter === 'selected') {
            if (!selectedCandidates.has(c.id)) return false;
        }

        const name = (c.resume?.candidate_name || '').toLowerCase();
        const email = (c.resume?.email || '').toLowerCase();
        const role = (c.job_description?.title || '').toLowerCase();

        const matchesSearch = !searchVal ||
            name.includes(searchVal) ||
            email.includes(searchVal) ||
            role.includes(searchVal);

        const matchesStatus = !statusVal || (c.status || 'New') === statusVal;

        return matchesSearch && matchesStatus;
    });

    // Apply Sorting
    filtered.sort((a, b) => {
        let valA, valB;
        if (currentSort.col === 'name') {
            valA = (a.resume?.candidate_name || '').toLowerCase();
            valB = (b.resume?.candidate_name || '').toLowerCase();
        } else if (currentSort.col === 'role') {
            valA = (a.job_description?.title || '').toLowerCase();
            valB = (b.job_description?.title || '').toLowerCase();
        } else { // 'score'
            valA = a.similarity_score !== null && a.similarity_score !== undefined ? a.similarity_score : -1;
            valB = b.similarity_score !== null && b.similarity_score !== undefined ? b.similarity_score : -1;
        }

        if (valA < valB) return currentSort.dir === 'asc' ? -1 : 1;
        if (valA > valB) return currentSort.dir === 'asc' ? 1 : -1;
        return 0;
    });

    renderCandidates(filtered);
}

function renderCandidates(candsToRender = candidatesData) {
    if (!candidatesTable) return;
    candidatesTable.innerHTML = '';

    if (candsToRender.length === 0) {
        candidatesTable.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 3rem 1.5rem;">
                    <i class="fa-solid fa-user-xmark" style="font-size: 1.8rem; color: var(--text-tertiary); margin-bottom: 0.5rem; display: block;"></i>
                    <strong style="font-size: 14px; color: var(--text-main); display: block; margin-bottom: 0.25rem;">No candidates matching criteria</strong>
                    <span style="font-size: 13px; color: var(--text-muted);">Try adjusting search terms, quick tabs, or upload resumes in the Resume tab.</span>
                </td>
            </tr>
        `;
        return;
    }

    candsToRender.forEach(c => {
        let scoreVal = c.similarity_score;
        if (scoreVal !== null && scoreVal !== undefined && scoreVal <= 1.0) {
            scoreVal = scoreVal * 100;
        }
        
        const scoreNum = scoreVal !== null && scoreVal !== undefined ? parseFloat(scoreVal) : null;
        const scoreDisplay = scoreNum !== null ? scoreNum.toFixed(1) + '%' : 'N/A';
        
        let scoreBadgeClass = 'fit-low';
        if (scoreNum !== null) {
            if (scoreNum >= 75) {
                scoreBadgeClass = 'fit-high';
            } else if (scoreNum >= 50) {
                scoreBadgeClass = 'fit-mid';
            } else {
                scoreBadgeClass = 'fit-low';
            }
        }

        const name = c.resume?.candidate_name || 'Candidate #' + c.id;
        const email = c.resume?.email || 'No email parsed';
        const role = c.job_description?.title || 'General Applicant';
        const st = c.status || 'New';
        const initials = getInitials(name);
        const isSelected = selectedCandidates.has(c.id);

        const row = document.createElement('tr');
        row.innerHTML = `
            <td style="text-align: center;">
                <input type="checkbox" class="candidate-checkbox custom-checkbox" data-id="${c.id}" ${isSelected ? 'checked' : ''} onchange="onCandidateCheckboxChange(${c.id}, this)">
            </td>
            <td>
                <div class="candidate-avatar-cell">
                    <div class="candidate-initials-box">
                        ${initials}
                    </div>
                    <div class="candidate-info-block">
                        <a class="candidate-name-link" onclick="viewCandidate(${c.id})" title="Click to view candidate profile">${escapeHtml(name)}</a>
                    </div>
                </div>
            </td>
            <td>
                <span style="font-weight: 500; color: var(--text-main); font-size: 13px;">${escapeHtml(role)}</span>
                ${c.suggested_role ? `
                    <div>
                        <span class="alt-role-recommendation-tag" onclick="suggestRole(${c.id})" title="AI recommendation for alternate opening">
                            <i class="fa-solid fa-wand-magic-sparkles"></i> Fit: ${escapeHtml(c.suggested_role)}
                        </span>
                    </div>
                ` : ''}
            </td>
            <td>
                <span class="fit-badge ${scoreBadgeClass}">${scoreDisplay} match</span>
            </td>
            <td>
                <select class="status-select-clean" onchange="updateCandidateStatus(${c.id}, this.value)">
                    <option value="New" ${st === 'New' ? 'selected' : ''}>New</option>
                    <option value="Screening" ${st === 'Screening' ? 'selected' : ''}>Screening</option>
                    <option value="Interview" ${st === 'Interview' ? 'selected' : ''}>Interview</option>
                    <option value="Offer" ${st === 'Offer' ? 'selected' : ''}>Offer</option>
                    <option value="Rejected" ${st === 'Rejected' ? 'selected' : ''}>Rejected</option>
                </select>
            </td>
            <td>
                <a href="mailto:${escapeHtml(email)}" class="contact-email-link" title="Send email to candidate">
                    <i class="fa-regular fa-envelope"></i>
                    <span>${escapeHtml(email)}</span>
                </a>
            </td>
            <td style="text-align: right;">
                <div class="table-actions">
                    <button class="btn-table-icon" onclick="openResumeViewerModal(${c.resume_id || (c.resume ? c.resume.id : null)}, ${c.id})" title="View Full Resume / CV">
                        <i class="fa-regular fa-file-lines"></i>
                    </button>
                    <button class="btn-table-profile" onclick="viewCandidate(${c.id})" title="View Candidate Profile & Pipeline Stages">
                        Profile
                    </button>
                    <button class="btn-table-icon" onclick="suggestRole(${c.id})" title="Suggest Alternative Role to Candidate">
                        <i class="fa-solid fa-wand-magic-sparkles text-warning"></i>
                    </button>
                    <button class="btn-table-delete" onclick="deleteCandidate(${c.id})" title="Delete Candidate">
                        <i class="fa-regular fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;
        candidatesTable.appendChild(row);
    });
}

function openNotesModal(candidateId, currentNotes = '') {
    currentNotesCandidateId = candidateId;
    const textarea = document.getElementById('candidate-notes-text');
    if (textarea) textarea.value = currentNotes;
    document.getElementById('notes-modal')?.classList.add('active');
}

function copyEmailToClipboard(email, el) {
    if (!email || email === 'No email parsed') return;
    navigator.clipboard.writeText(email).then(() => {
        const originalHtml = el.innerHTML;
        el.innerHTML = '<i class="fa-solid fa-check" style="color: var(--success);"></i> Copied!';
        setTimeout(() => {
            el.innerHTML = originalHtml;
        }, 1500);
    });
}

async function deleteCandidate(candidateId) {
    if (!confirm('Are you sure you want to delete this candidate?')) return;
    try {
        const res = await fetch(API_BASE + '/candidates/' + candidateId, { method: 'DELETE' });
        if (res.ok) {
            loadCandidates();
            loadJDs();
            loadDashboard();
            loadResumes();
        } else {
            alert('Failed to delete candidate.');
        }
    } catch (e) {
        console.error('Error deleting candidate:', e);
        alert('Network error deleting candidate.');
    }
}

async function updateCandidateStatus(candidateId, newStatus) {
    try {
        const res = await fetch(API_BASE + '/candidates/' + candidateId + '/status', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        if (res.ok) {
            loadCandidates(); // Refresh to update badge color and data
        } else {
            alert('Failed to update candidate status.');
        }
    } catch (e) {
        console.error('Error updating status:', e);
        alert('Network error updating status.');
    }
}

// ─── Batch Decision Confirmation & Processing ──────────────────────────────
async function openBatchDecisionModal() {
    const jdId = jdFilterSelect.value;
    if (!jdId) {
        alert('Please select a specific Job Description / Role from the top filter dropdown first to perform a batch decision.');
        return;
    }

    try {
        const res = await fetch(API_BASE + '/candidates/?jd_id=' + jdId);
        const cands = await res.json();
        
        if (cands.length === 0) {
            alert('No candidates found for this role. Upload resumes first.');
            return;
        }

        const roleTitle = cands[0].job_description ? cands[0].job_description.title : ('Job Description #' + jdId);
        document.getElementById('batch-role-title').innerHTML = '<i class="fa-solid fa-briefcase"></i> Role: ' + escapeHtml(roleTitle);

        const selectedCands = cands.filter(c => selectedCandidates.has(c.id));
        const rejectedCands = cands.filter(c => !selectedCandidates.has(c.id));

        document.getElementById('batch-selected-badge').innerHTML = `<i class="fa-solid fa-circle-check"></i> ${selectedCands.length} Selected (Next Round / Interview)`;
        document.getElementById('batch-rejected-badge').innerHTML = `<i class="fa-solid fa-circle-xmark"></i> ${rejectedCands.length} Remaining (Rejection Notice)`;

        const listContainer = document.getElementById('batch-candidate-list');
        listContainer.innerHTML = '';

        if (selectedCands.length > 0) {
            const hSel = document.createElement('div');
            hSel.style.fontWeight = '600';
            hSel.style.color = 'var(--success-color)';
            hSel.style.marginTop = '6px';
            hSel.innerHTML = 'Selected Candidates (Will receive Interview Invitation):';
            listContainer.appendChild(hSel);

            selectedCands.forEach(c => {
                const name = c.resume ? (c.resume.candidate_name || 'Candidate') : 'Candidate';
                const email = c.resume ? (c.resume.email || 'No email extracted') : 'No email';
                const item = document.createElement('div');
                item.style.padding = '4px 8px';
                item.style.color = 'var(--text-main)';
                item.innerHTML = `• <strong>${escapeHtml(name)}</strong> — <span style="font-family: monospace; color: var(--text-muted);">${escapeHtml(email)}</span>`;
                listContainer.appendChild(item);
            });
        }

        if (rejectedCands.length > 0) {
            const hRej = document.createElement('div');
            hRej.style.fontWeight = '600';
            hRej.style.color = 'var(--error-color)';
            hRej.style.marginTop = '12px';
            hRej.innerHTML = 'Remaining Candidates (Will receive Rejection Notice):';
            listContainer.appendChild(hRej);

            rejectedCands.forEach(c => {
                const name = c.resume ? (c.resume.candidate_name || 'Candidate') : 'Candidate';
                const email = c.resume ? (c.resume.email || 'No email extracted') : 'No email';
                const item = document.createElement('div');
                item.style.padding = '4px 8px';
                item.style.color = 'var(--text-main)';
                item.innerHTML = `• <strong>${escapeHtml(name)}</strong> — <span style="font-family: monospace; color: var(--text-muted);">${escapeHtml(email)}</span>`;
                listContainer.appendChild(item);
            });
        }

        document.getElementById('batch-status-msg').style.display = 'none';
        document.getElementById('batch-confirm-modal').classList.add('active');
    } catch (e) {
        console.error('Error preparing batch decision modal:', e);
        alert('Failed to prepare batch decision summary.');
    }
}

async function confirmBatchDecision() {
    const jdId = jdFilterSelect.value;
    if (!jdId) return;

    const btn = document.getElementById('btn-execute-batch');
    const msg = document.getElementById('batch-status-msg');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Dispatched Batch Emails...';

    msg.style.display = 'block';
    msg.style.background = 'rgba(59, 130, 246, 0.2)';
    msg.style.color = '#60a5fa';
    msg.innerHTML = '<i class="fa-solid fa-paper-plane fa-spin"></i> Sending Next Round and Rejection emails to all extracted candidate mailboxes...';

    try {
        const payload = {
            jd_id: parseInt(jdId),
            selected_candidate_ids: Array.from(selectedCandidates)
        };

        const res = await fetch(API_BASE + '/candidates/batch-decision', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await res.json();

        if (res.ok) {
            msg.style.background = 'rgba(16, 185, 129, 0.2)';
            msg.style.color = '#34d399';
            msg.innerHTML = `✅ <strong>Recruiter Decision Executed!</strong> Sent ${data.selected_count} Next Round emails and ${data.rejected_count} Rejection emails!`;
            
            setTimeout(() => {
                closeModals();
                loadCandidates();
            }, 2000);
        } else {
            msg.style.background = 'rgba(239, 68, 68, 0.2)';
            msg.style.color = '#f87171';
            msg.innerHTML = '❌ ' + (data.detail || 'Failed to execute batch decision.');
        }
    } catch (e) {
        console.error('Error confirming batch decision:', e);
        msg.style.background = 'rgba(239, 68, 68, 0.2)';
        msg.style.color = '#f87171';
        msg.innerHTML = '❌ Server error while sending emails.';
    }

    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Confirm & Send Mails Now';
}

async function saveNotesFromModal() {
    if (!currentNotesCandidateId) return;
    const val = document.getElementById('candidate-notes-text').value;
    const btn = document.getElementById('save-notes-btn');
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Saving...';
    
    try {
        const res = await fetch(API_BASE + '/candidates/' + currentNotesCandidateId + '/notes', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ notes: val })
        });
        if (!res.ok) {
            console.error('Failed to save notes');
            alert('Failed to save notes.');
        } else {
            closeModals();
            loadCandidates();
        }
    } catch (e) {
        console.error('Error saving candidate notes:', e);
    }
    btn.disabled = false;
    btn.innerHTML = originalText;
}


async function triggerRanking() {
    const jdId = jdFilterSelect.value;
    if (!jdId) {
        alert('Select a Job Description from the dropdown first to rank candidates.');
        return;
    }
    
    const btn = document.querySelector('[onclick="triggerRanking()"]');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Ranking...';
    
    try {
        const res = await fetch(API_BASE + '/candidates/rank/' + jdId, { method: 'POST' });
        const data = await res.json();
        
        if (res.ok) {
            alert('Ranked ' + (data.results ? data.results.length : 0) + ' candidates successfully!');
        } else {
            alert('Error: ' + (data.detail || 'Ranking failed'));
        }
    } catch (e) {
        alert('Network error during ranking. Check console.');
        console.error(e);
    }
    
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-ranking-star"></i> Rank Candidates';
    loadCandidates();
}

let suggestCandidateId = null;

function suggestRole(candidateId) {
    suggestCandidateId = candidateId;
    const select = document.getElementById('suggest-role-jd');
    select.innerHTML = '<option value="" disabled selected>Select a role...</option>';
    
    // Copy options from jdFilterSelect, skipping the "All" option
    Array.from(jdFilterSelect.options).forEach(opt => {
        if(opt.value) {
            select.appendChild(opt.cloneNode(true));
        }
    });
    
    document.getElementById('suggest-role-modal').classList.add('active');
}

async function sendRoleSuggestion() {
    const jdId = document.getElementById('suggest-role-jd').value;
    if (!jdId) { alert("Please select a role"); return; }
    
    const btn = document.getElementById('btn-send-suggest');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Sending...';
    
    try {
        const res = await fetch(API_BASE + '/candidates/suggest-role', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                candidate_id: suggestCandidateId,
                jd_id: parseInt(jdId)
            })
        });
        
        if (res.ok) {
            alert('Suggestion email sent successfully!');
            closeModals();
        } else {
            const data = await res.json();
            alert('Failed: ' + (data.detail || 'Unknown error'));
        }
    } catch (e) {
        console.error(e);
        alert('Network error while sending suggestion.');
    }
    btn.disabled = false;
    btn.innerHTML = 'Suggest Role';
}

// ─── Modals & Candidate Profile ─────────────────────────────────────────────
function showCreateJDModal() {
    document.getElementById('jd-modal').classList.add('active');
}

function closeModals() {
    document.querySelectorAll('.modal-overlay, .modal').forEach(m => m.classList.remove('active'));
    document.querySelectorAll('.custom-select-wrapper').forEach(w => w.classList.remove('open'));
}

function closeResumeViewerModal() {
    const modal = document.getElementById('resume-viewer-modal');
    if (modal) modal.classList.remove('active');
}

// Global backdrop click listener to dismiss active modals
document.addEventListener('click', (e) => {
    if (e.target && e.target.classList && e.target.classList.contains('modal-overlay')) {
        e.target.classList.remove('active');
    }
});

// Escape key listener to close modals gracefully (capture phase ensures it intercepts all elements)
window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27) {
        closeModals();
        closeResumeViewerModal();
    }
}, true);

// Currently viewed candidate ID and cached resume data
let currentCandidateId = null;
let currentCandidateResumeId = null;
let currentResumeViewerData = null;

async function openResumeViewerModal(resumeId, candidateId) {
    if (!resumeId && candidateId) {
        const cand = candidatesData.find(c => c.id === candidateId);
        if (cand && (cand.resume_id || (cand.resume && cand.resume.id))) {
            resumeId = cand.resume_id || cand.resume.id;
        }
    }
    if (!resumeId && currentCandidateResumeId) {
        resumeId = currentCandidateResumeId;
    }
    if (!resumeId) {
        alert('Resume not linked to this candidate profile.');
        return;
    }

    try {
        const res = await fetch(API_BASE + '/resumes/' + resumeId);
        if (!res.ok) {
            alert('Failed to load resume details.');
            return;
        }
        const data = await res.json();
        currentResumeViewerData = data;

        const name = data.candidate_name || 'Candidate';
        const filename = data.filename || (data.file_path ? data.file_path.split(/[\\/]/).pop() : 'resume.pdf');
        document.getElementById('resume-viewer-candidate-name').textContent = name;
        document.getElementById('resume-viewer-filename').textContent = filename;
        document.getElementById('resume-viewer-email').innerHTML = '<i class="fa-regular fa-envelope"></i> ' + escapeHtml(data.email || 'No email');
        document.getElementById('resume-viewer-phone').innerHTML = '<i class="fa-solid fa-phone"></i> ' + escapeHtml(data.phone || 'No phone');

        // Download link
        const dl = document.getElementById('resume-viewer-download-link');
        if (dl) {
            dl.href = API_BASE + '/resumes/' + resumeId + '/file';
            dl.title = 'Open or download ' + filename;
        }

        // Skills pills
        const skillsWrap = document.getElementById('resume-viewer-skills');
        skillsWrap.innerHTML = '';
        const skills = Array.isArray(data.skills) ? data.skills : (data.skills ? data.skills.split(',').map(s => s.trim()) : []);
        if (skills.length > 0) {
            skills.forEach(s => {
                const sp = document.createElement('span');
                sp.className = 'role-skill-pill';
                sp.textContent = s;
                skillsWrap.appendChild(sp);
            });
        } else {
            skillsWrap.innerHTML = '<span style="color: var(--text-muted); font-size: 0.825rem; font-style: italic;">No specific skills extracted.</span>';
        }

        // Experience, Projects, Education, Certifications
        const expEl = document.getElementById('resume-viewer-experience');
        if (expEl) {
            expEl.textContent = data.experience || 'No distinct experience details specified.';
        }

        const projContainer = document.getElementById('resume-viewer-projects');
        if (projContainer) {
            projContainer.innerHTML = '';
            if (data.projects && data.projects.trim()) {
                // Split projects into distinct chunks by double-newline or clear headings
                const lines = data.projects.split(/\n+/).map(l => l.trim()).filter(Boolean);
                let currentCard = null;

                lines.forEach((line) => {
                    const isHeader = line.includes('—') || line.includes(' - ') || line.toLowerCase().startsWith('project:') || (!line.startsWith('•') && !line.startsWith('-') && line.length < 70 && !line.includes(','));
                    const isTech = !line.startsWith('•') && !line.startsWith('-') && (line.includes(',') || line.toLowerCase().includes('python') || line.toLowerCase().includes('react') || line.toLowerCase().includes('fastapi') || line.toLowerCase().includes('sql'));

                    if (isHeader) {
                        currentCard = document.createElement('div');
                        currentCard.className = 'resume-project-card';
                        
                        const titleEl = document.createElement('div');
                        titleEl.className = 'resume-project-title';
                        titleEl.textContent = line.replace(/GitHub/gi, '').trim();
                        currentCard.appendChild(titleEl);
                        projContainer.appendChild(currentCard);
                    } else if (currentCard && isTech && !currentCard.querySelector('.resume-project-tech')) {
                        const techEl = document.createElement('div');
                        techEl.className = 'resume-project-tech';
                        line.split(',').map(t => t.trim()).filter(Boolean).forEach(t => {
                            const badge = document.createElement('span');
                            badge.className = 'resume-tech-badge';
                            badge.textContent = t;
                            techEl.appendChild(badge);
                        });
                        currentCard.appendChild(techEl);
                    } else {
                        if (!currentCard) {
                            currentCard = document.createElement('div');
                            currentCard.className = 'resume-project-card';
                            projContainer.appendChild(currentCard);
                        }
                        const bulletEl = document.createElement('div');
                        bulletEl.className = 'resume-project-bullet';
                        bulletEl.textContent = line.replace(/^[•\-*]\s*/, '');
                        currentCard.appendChild(bulletEl);
                    }
                });
            } else {
                projContainer.innerHTML = '<span style="color: var(--text-muted); font-size: 0.85rem; font-style: italic;">No project details specified.</span>';
            }
        }

        document.getElementById('resume-viewer-education').textContent = data.education || 'No education details specified.';
        document.getElementById('resume-viewer-certifications').textContent = data.certifications || 'No certifications specified.';

        // Raw text view
        document.getElementById('resume-viewer-raw-text').textContent = data.raw_text || 'No raw text stored for this resume.';

        // Switch to structured by default
        switchResumeTab('structured');

        document.getElementById('resume-viewer-modal').classList.add('active');
    } catch (e) {
        console.error('Failed to open resume viewer modal', e);
        alert('Network error loading candidate resume.');
    }
}

function switchResumeTab(tab) {
    const structEl = document.getElementById('resume-tab-structured');
    const rawEl = document.getElementById('resume-tab-raw');
    const btnStruct = document.getElementById('tab-btn-resume-structured');
    const btnRaw = document.getElementById('tab-btn-resume-raw');

    if (tab === 'raw') {
        if (structEl) structEl.style.display = 'none';
        if (rawEl) rawEl.style.display = 'block';
        if (btnStruct) btnStruct.classList.remove('active');
        if (btnRaw) btnRaw.classList.add('active');
    } else {
        if (structEl) structEl.style.display = 'block';
        if (rawEl) rawEl.style.display = 'none';
        if (btnStruct) btnStruct.classList.add('active');
        if (btnRaw) btnRaw.classList.remove('active');
    }
}

function openCandidateResumeFromModal() {
    if (!currentCandidateId) return;
    openResumeViewerModal(currentCandidateResumeId, currentCandidateId);
}

function switchCandidateModalTab(tabKey, btn) {
    document.querySelectorAll('.cand-modal-tabs .cand-tab-btn').forEach(b => b.classList.remove('active'));
    if (btn) {
        btn.classList.add('active');
    } else {
        const target = document.getElementById(`cand-tab-${tabKey}`);
        if (target) target.classList.add('active');
    }

    document.querySelectorAll('.candidate-details-body .cand-tab-panel').forEach(p => {
        p.style.display = 'none';
        p.classList.remove('active');
    });

    const activePanel = document.getElementById(`cand-panel-${tabKey}`);
    if (activePanel) {
        activePanel.style.display = 'block';
        activePanel.classList.add('active');
    }
}

async function viewCandidate(id) {
    currentCandidateId = id;
    document.getElementById('candidate-modal').classList.add('active');
    switchCandidateModalTab('rounds');
    
    // Reset sections
    document.getElementById('candidate-summary').textContent = 'Loading candidate analysis...';
    document.getElementById('candidate-questions').innerHTML = '';
    document.getElementById('email-preview').style.display = 'none';
    
    try {
        const res = await fetch(API_BASE + '/candidates/' + id);
        const data = await res.json();
        
        currentCandidateResumeId = data.resume_id || (data.resume ? data.resume.id : null);
        const name = data.resume ? (data.resume.candidate_name || `Candidate #${id}`) : `Candidate #${id}`;
        const email = data.resume ? (data.resume.email || 'No email on file') : 'No email on file';
        const roleTitle = data.job_description ? (data.job_description.title || 'Open Requisition') : 'Open Requisition';
        
        let numericScore = data.similarity_score !== null && data.similarity_score !== undefined
            ? (data.similarity_score <= 1.0 ? data.similarity_score * 100 : data.similarity_score)
            : null;
        const scoreText = numericScore !== null ? numericScore.toFixed(1) + '%' : 'N/A';
        const initials = getInitials(name);
        const avatarStyle = getAvatarStyle(name);

        // Update Hero Bar
        const avatarEl = document.getElementById('candidate-modal-avatar');
        if (avatarEl) {
            avatarEl.textContent = initials;
            avatarEl.style.background = avatarStyle.bg;
            avatarEl.style.color = avatarStyle.text;
        }

        const titleEl = document.getElementById('candidate-modal-title');
        if (titleEl) titleEl.textContent = name;

        const scorePill = document.getElementById('candidate-modal-score-pill');
        if (scorePill) {
            scorePill.textContent = scoreText + ' Fit';
            if (numericScore !== null) {
                scorePill.className = `match-pill-badge ${numericScore >= 75 ? 'match-pill-high' : (numericScore >= 50 ? 'match-pill-medium' : 'match-pill-low')}`;
            } else {
                scorePill.className = 'match-pill-badge';
            }
        }

        const statusBadge = document.getElementById('candidate-modal-status-badge');
        if (statusBadge) {
            const st = data.status || 'New';
            statusBadge.textContent = st;
            statusBadge.className = `status-badge status-${st.toLowerCase()}`;
        }

        const roleEl = document.getElementById('candidate-modal-role');
        if (roleEl) roleEl.innerHTML = `<i class="fa-solid fa-briefcase"></i> ${escapeHtml(roleTitle)}`;

        const emailEl = document.getElementById('candidate-modal-email');
        if (emailEl) emailEl.innerHTML = `<i class="fa-regular fa-envelope"></i> ${escapeHtml(email)}`;

        const idEl = document.getElementById('candidate-modal-id');
        if (idEl) idEl.innerHTML = `<i class="fa-regular fa-id-badge"></i> Candidate #${id}`;

        document.getElementById('candidate-summary').textContent = data.summary || 'No AI summary generated yet. Click "Regenerate" below.';
        
        // Render Match Details & Automation Status
        const subScore = document.getElementById('cand-match-score-sub');
        if (subScore) subScore.textContent = scoreText;

        const matchScore = document.getElementById('cand-match-score');
        if (matchScore) matchScore.textContent = scoreText;
        
        // Email Status Badge
        const emailStatusEl = document.getElementById('cand-email-status');
        if (emailStatusEl) {
            emailStatusEl.textContent = data.email_status || 'Pending';
            if (data.email_status === 'Sent') {
                emailStatusEl.className = 'status-badge status-offer';
            } else if (data.email_status === 'Failed') {
                emailStatusEl.className = 'status-badge status-rejected';
                emailStatusEl.title = data.email_error_reason || 'Unknown error';
            } else {
                emailStatusEl.className = 'status-badge status-screening';
            }
        }
        
        const linkEl = document.getElementById('cand-meeting-link');
        if (linkEl) {
            if (data.meeting_link) {
                linkEl.innerHTML = '<a href="' + escapeHtml(data.meeting_link) + '" target="_blank" rel="noopener noreferrer" style="color: var(--accent); text-decoration: underline; font-weight: 600;"><i class="fa-solid fa-video"></i> Join Meet</a>';
            } else {
                linkEl.textContent = 'None';
            }
        }
        
        const explainEl = document.getElementById('cand-match-explanation');
        if (explainEl) {
            explainEl.textContent = data.explanation || 'Semantic qualification rationale ready. Candidate matches key domain skill profiles.';
        }
        
        // Render existing questions if stored
        const questionsList = document.getElementById('candidate-questions');
        questionsList.innerHTML = '';
        if (data.interview_questions) {
            const questions = data.interview_questions.split('\n');
            questions.forEach(q => {
                if (q.trim()) {
                    const li = document.createElement('li');
                    li.textContent = q;
                    questionsList.appendChild(li);
                }
            });
        }
    } catch (e) {
        document.getElementById('candidate-summary').textContent = 'Failed to load candidate.';
        console.error(e);
    }
    
    // Load pipeline stages
    loadPipeline(id);
    
    // Load meetings
    loadMeetings(id);
    
    // Wire AI buttons
    document.getElementById('btn-gen-summary').onclick = async () => {
        const sumEl = document.getElementById('candidate-summary');
        sumEl.textContent = 'Generating executive AI summary...';
        try {
            const sRes = await fetch(API_BASE + '/candidates/' + id + '/summary', { method: 'POST' });
            const sData = await sRes.json();
            if (sRes.ok && sData.summary) {
                sumEl.textContent = sData.summary;
            } else {
                sumEl.textContent = sData.summary || sData.detail || 'Could not generate summary.';
            }
            loadCandidates();
        } catch (e) {
            sumEl.textContent = 'Error generating summary.';
        }
    };
    
    document.getElementById('btn-gen-questions').onclick = async () => {
        const list = document.getElementById('candidate-questions');
        list.innerHTML = '<li><i class="fa-solid fa-spinner fa-spin"></i> Generating 5 tailored questions...</li>';
        try {
            const qRes = await fetch(API_BASE + '/interview/questions/' + id, { method: 'POST' });
            const qData = await qRes.json();
            list.innerHTML = '';
            if (qData.questions && qData.questions.length > 0) {
                qData.questions.forEach(q => {
                    const li = document.createElement('li');
                    li.textContent = q;
                    list.appendChild(li);
                });
            } else {
                list.innerHTML = '<li>No questions generated. ' + (qData.detail || '') + '</li>';
            }
            loadCandidates();
        } catch (e) {
            list.innerHTML = '<li>Error generating questions.</li>';
        }
    };
}

// ─── Pipeline Stepper ───────────────────────────────────────────────────────
const ALL_ROUNDS = ["Screening", "Technical Interview", "HR Interview", "Offer"];
let currentRoundIndex = 0;
let candidateStages = [];

async function loadPipeline(candidateId) {
    candidateStages = [];
    try {
        const res = await fetch(API_BASE + '/stages/candidate/' + candidateId);
        candidateStages = await res.json();
    } catch (e) {
        console.error('Failed to load rounds history', e);
    }
    
    if (candidateStages.length > 0) {
        const latestStage = candidateStages[candidateStages.length - 1].stage;
        const idx = ALL_ROUNDS.indexOf(latestStage);
        currentRoundIndex = idx >= 0 ? idx : 0;
    } else {
        currentRoundIndex = 0;
    }
    
    renderRoundDetails();
}

function renderPipelineStagesTrack() {
    const track = document.getElementById('pipeline-stages-track');
    if (!track) return;

    // Find the furthest stage the candidate has reached
    let furthestActiveIndex = 0;
    ALL_ROUNDS.forEach((roundName, idx) => {
        const stageEntry = candidateStages.find(s => s.stage === roundName);
        if (stageEntry && (stageEntry.status === 'Completed' || stageEntry.status === 'Pending' || stageEntry.status === 'Failed')) {
            if (idx > furthestActiveIndex) furthestActiveIndex = idx;
        }
    });

    let html = '';
    ALL_ROUNDS.forEach((roundName, idx) => {
        const stageEntry = candidateStages.find(s => s.stage === roundName);
        const isActive = idx === currentRoundIndex;
        let iconHtml = '';
        let extraClass = '';

        if (stageEntry && stageEntry.status === 'Failed') {
            // Explicitly failed
            extraClass = 'failed';
            iconHtml = '<i class="fa-solid fa-xmark" style="font-size: 11px;"></i>';
        } else if (stageEntry && stageEntry.status === 'Completed') {
            // Explicitly completed
            extraClass = 'completed';
            iconHtml = '<i class="fa-solid fa-check" style="font-size: 11px;"></i>';
        } else if (idx < furthestActiveIndex) {
            // Previous stages before the current active one → treat as completed (green)
            extraClass = 'completed';
            iconHtml = '<i class="fa-solid fa-check" style="font-size: 11px;"></i>';
        } else if (stageEntry && stageEntry.status === 'Pending') {
            extraClass = 'in-progress';
            iconHtml = '<i class="fa-solid fa-circle" style="font-size: 6px;"></i>';
        } else if (idx === furthestActiveIndex) {
            extraClass = 'in-progress';
            iconHtml = '<i class="fa-solid fa-circle" style="font-size: 6px;"></i>';
        } else {
            // Future stage with no data
            extraClass = 'upcoming';
            iconHtml = '<i class="fa-regular fa-circle" style="font-size: 6px; opacity: 0.5;"></i>';
        }

        html += `
            <button type="button" class="stage-pill-btn ${extraClass} ${isActive ? 'active' : ''}" onclick="selectRound(${idx})">
                ${iconHtml} <span>${escapeHtml(roundName)}</span>
            </button>
        `;
    });

    track.innerHTML = html;
}

function selectRound(idx) {
    if (idx < 0 || idx >= ALL_ROUNDS.length) return;
    currentRoundIndex = idx;
    renderRoundDetails();
}

function prevRound() {
    if (currentRoundIndex > 0) {
        currentRoundIndex--;
        renderRoundDetails();
    }
}

function nextRound() {
    if (currentRoundIndex < ALL_ROUNDS.length - 1) {
        currentRoundIndex++;
        renderRoundDetails();
    }
}

function renderRoundDetails() {
    const roundName = ALL_ROUNDS[currentRoundIndex];
    const displayEl = document.getElementById('current-round-display');
    if (displayEl) displayEl.textContent = roundName;
    
    renderPipelineStagesTrack();

    const prevBtn = document.getElementById('btn-prev-round');
    if (prevBtn) prevBtn.disabled = (currentRoundIndex <= 0);

    const nextBtn = document.getElementById('btn-next-round');
    if (nextBtn) nextBtn.disabled = (currentRoundIndex >= ALL_ROUNDS.length - 1);

    const stageEntry = candidateStages.find(s => s.stage === roundName);
    const badge = document.getElementById('round-status-badge');
    
    if (stageEntry) {
        if (badge) {
            badge.textContent = stageEntry.status || 'Pending';
            badge.className = 'status-badge ' + (stageEntry.status === 'Completed' ? 'status-offer' : (stageEntry.status === 'Failed' ? 'status-rejected' : 'status-screening'));
        }
        
        document.getElementById('round-status').value = stageEntry.status || 'Pending';
        document.getElementById('round-feedback').value = stageEntry.feedback_notes || '';
        
        if (stageEntry.scheduled_date) {
            const date = new Date(stageEntry.scheduled_date);
            const tzOffset = date.getTimezoneOffset() * 60000;
            const localISOTime = (new Date(date - tzOffset)).toISOString().slice(0, 16);
            document.getElementById('round-scheduled-date').value = localISOTime;
        } else {
            document.getElementById('round-scheduled-date').value = '';
        }
    } else {
        if (badge) {
            badge.textContent = 'Not Started';
            badge.className = 'status-badge status-new';
        }
        
        document.getElementById('round-status').value = 'Pending';
        document.getElementById('round-feedback').value = '';
        document.getElementById('round-scheduled-date').value = '';
    }
}

async function saveRoundDetails() {
    if (!currentCandidateId) return;
    const roundName = ALL_ROUNDS[currentRoundIndex];
    const status = document.getElementById('round-status').value;
    const feedback = document.getElementById('round-feedback').value;
    const scheduledDateVal = document.getElementById('round-scheduled-date').value;
    
    const btn = document.getElementById('btn-save-round');
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Saving...';
    
    const payload = {
        stage: roundName,
        status: status,
        feedback_notes: feedback
    };
    if (scheduledDateVal) {
        payload.scheduled_date = new Date(scheduledDateVal).toISOString();
    }
    
    try {
        const res = await fetch(API_BASE + '/stages/candidate/' + currentCandidateId, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        if (res.ok) {
            alert('Round details saved successfully!');
            await loadPipeline(currentCandidateId);
            loadCandidates();
        } else {
            const err = await res.json();
            alert('Error saving round details: ' + (err.detail || 'Unknown error'));
        }
    } catch (e) {
        alert('Network error saving round details.');
        console.error(e);
    }
    btn.disabled = false;
    btn.innerHTML = originalText;
}

// ─── Email Generation ───────────────────────────────────────────────────────
async function generateEmail() {
    if (!currentCandidateId) return;
    const templateType = document.getElementById('email-template-select').value;
    
    const subjectPattern = localStorage.getItem(`template_${templateType}_subject`);
    const bodyPattern = localStorage.getItem(`template_${templateType}_body`);
    
    const customData = {};
    if (subjectPattern) customData.subject_pattern = subjectPattern;
    if (bodyPattern) customData.body_pattern = bodyPattern;
    
    try {
        const res = await fetch(API_BASE + '/email/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                candidate_id: currentCandidateId,
                template_type: templateType,
                custom_data: customData
            })
        });
        const data = await res.json();
        
        if (res.ok) {
            document.getElementById('email-subject').value = data.subject || '';
            document.getElementById('email-body').value = data.body || '';
            document.getElementById('email-preview').style.display = 'block';
        } else {
            alert('Error: ' + (data.detail || 'Failed to generate email'));
        }
    } catch (e) {
        alert('Network error generating email.');
        console.error(e);
    }
}

async function sendDraftedEmail() {
    if (!currentCandidateId) return;
    
    const subject = document.getElementById('email-subject').value;
    const body = document.getElementById('email-body').value;
    const type = document.getElementById('email-template-select').value;
    
    const btn = document.querySelector('[onclick="sendDraftedEmail()"]');
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Sending...';
    
    try {
        const res = await fetch(API_BASE + '/email/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                candidate_id: currentCandidateId,
                template_type: type,
                custom_data: {
                    subject_override: subject,
                    body_override: body
                }
            })
        });
        const data = await res.json();
        if (res.ok && data.success) {
            let msg = 'Email processed!';
            if (data.message && data.message.includes('[SIMULATED]')) {
                msg += '\n\n⚠️ NOTE: SMTP settings (SMTP_HOST/USERNAME/PASSWORD) are not set in your .env file, so this email was SIMULATED.\nTo send actual emails to real inboxes, configure your SMTP credentials in .env.';
            } else {
                msg = 'Email sent successfully to inbox!';
            }
            alert(msg);
            viewCandidate(currentCandidateId);
        } else {
            alert('Failed to send email: ' + (data.error || 'Unknown error'));
        }
    } catch (e) {
        alert('Network error sending email.');
    }
    btn.disabled = false;
    btn.innerHTML = originalText;
}

function copyEmail() {
    const subject = document.getElementById('email-subject').value;
    const body = document.getElementById('email-body').value;
    const full = 'Subject: ' + subject + '\n\n' + body;
    navigator.clipboard.writeText(full).then(() => {
        alert('Email copied to clipboard!');
    }).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = full;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        alert('Email copied to clipboard!');
    });
}

// ─── Meeting Scheduling ────────────────────────────────────────────────────
async function loadMeetings(candidateId) {
    const container = document.getElementById('meetings-list');
    container.innerHTML = '<p style="color: var(--text-muted); font-size: 0.85rem;"><i class="fa-solid fa-spinner fa-spin"></i> Loading...</p>';
    
    try {
        const res = await fetch(API_BASE + '/meetings/candidate/' + candidateId);
        const meetings = await res.json();
        
        if (meetings.length === 0) {
            container.innerHTML = '<p style="color: var(--text-muted); font-size: 0.9rem;">No meetings scheduled yet.</p>';
            return;
        }
        
        container.innerHTML = '';
        meetings.forEach(m => {
            const dateStr = m.scheduled_at ? new Date(m.scheduled_at).toLocaleString() : 'TBD';
            const durStr = m.duration_minutes ? m.duration_minutes + ' min' : '';
            
            const card = document.createElement('div');
            card.className = 'meeting-card';
            card.innerHTML = `
                <div class="meeting-info">
                    <span class="meeting-title-text">${escapeHtml(m.title)}</span>
                    <span class="meeting-meta"><i class="fa-regular fa-clock"></i> ${dateStr} ${durStr ? '&middot; ' + durStr : ''}</span>
                    ${m.attendees ? '<span class="meeting-meta"><i class="fa-regular fa-user"></i> ' + escapeHtml(m.attendees) + '</span>' : ''}
                </div>
                <div class="meeting-actions">
                    ${m.meeting_link ? '<a href="' + escapeHtml(m.meeting_link) + '" target="_blank" class="meeting-link-btn"><i class="fa-solid fa-video"></i> Join</a>' : ''}
                    <button class="icon-btn" onclick="deleteMeeting(${m.id})"><i class="fa-solid fa-trash" style="color: var(--danger); font-size: 0.8rem;"></i></button>
                </div>
            `;
            container.appendChild(card);
        });
    } catch (e) {
        container.innerHTML = '<p style="color: var(--danger); font-size: 0.9rem;">Failed to load meetings.</p>';
        console.error(e);
    }
}

async function scheduleMeeting() {
    if (!currentCandidateId) return;
    
    const title = document.getElementById('meeting-title').value.trim();
    if (!title) { alert('Meeting title is required.'); return; }
    
    const payload = {
        title: title,
        meeting_link: document.getElementById('meeting-link').value.trim() || null,
        duration_minutes: parseInt(document.getElementById('meeting-duration').value) || 30,
        attendees: document.getElementById('meeting-attendees').value.trim() || null,
        notes: document.getElementById('meeting-notes').value.trim() || null,
    };
    
    const dateVal = document.getElementById('meeting-datetime').value;
    if (dateVal) payload.scheduled_at = new Date(dateVal).toISOString();
    
    try {
        const res = await fetch(API_BASE + '/meetings/candidate/' + currentCandidateId, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        if (res.ok) {
            // Clear form
            document.getElementById('meeting-title').value = '';
            document.getElementById('meeting-link').value = '';
            document.getElementById('meeting-datetime').value = '';
            document.getElementById('meeting-duration').value = '30';
            document.getElementById('meeting-attendees').value = '';
            document.getElementById('meeting-notes').value = '';
            
            loadMeetings(currentCandidateId);
        } else {
            const err = await res.json();
            alert('Error: ' + (err.detail || 'Failed to schedule meeting'));
        }
    } catch (e) {
        alert('Network error scheduling meeting.');
        console.error(e);
    }
}

async function deleteMeeting(meetingId) {
    if (!confirm('Delete this scheduled meeting?')) return;
    try {
        await fetch(API_BASE + '/meetings/' + meetingId, { method: 'DELETE' });
        if (currentCandidateId) loadMeetings(currentCandidateId);
        loadCalendar();
    } catch (e) {
        alert('Failed to delete meeting.');
    }
}

// ─── Full Pipeline Automation ───────────────────────────────────────────────
async function runFullPipeline() {
    const jdId = jdFilterSelect.value;
    if (!jdId) {
        alert('Select a Job Description from the dropdown first to run the full pipeline.');
        return;
    }
    
    const btn = document.querySelector('[onclick="runFullPipeline()"]');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Running Pipeline...';
    
    try {
        const res = await fetch(API_BASE + '/agent/pipeline/' + jdId, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await res.json();
        
        if (res.ok) {
            alert('Full pipeline completed successfully! ' + (data.summary || ''));
        } else {
            alert('Pipeline error: ' + (data.detail || 'Unknown error'));
        }
    } catch (e) {
        alert('Network error running pipeline.');
        console.error(e);
    }
    
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-rocket"></i> Run Full Pipeline';
    loadCandidates();
}

// ─── AI Agent Console ───────────────────────────────────────────────────────
agentInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendAgentMessage();
});

async function sendAgentMessage() {
    const text = agentInput.value.trim();
    if (!text) return;
    
    // Add user message
    const userMsg = document.createElement('div');
    userMsg.className = 'message user';
    userMsg.innerHTML = '<div class="message-content">' + escapeHtml(text) + '</div>';
    chatHistory.appendChild(userMsg);
    
    agentInput.value = '';
    
    // Show typing indicator
    const typingEl = document.createElement('div');
    typingEl.className = 'message system';
    typingEl.innerHTML = '<div class="message-content"><span class="typing-dots"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></span> Live AI analyzing roles & resumes...</div>';
    chatHistory.appendChild(typingEl);
    chatHistory.scrollTo({ top: chatHistory.scrollHeight, behavior: 'smooth' });
    
    try {
        const res = await fetch(API_BASE + '/agent/execute', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ instruction: text })
        });
        
        const data = await res.json();
        
        // Remove typing indicator
        typingEl.remove();
        
        // Handle error responses from FastAPI / Django (non-200)
        if (!res.ok) {
            const errMsg = data.detail || data.message || 'Agent returned an error (status ' + res.status + ')';
            appendSystemMessage('⚠️ ' + errMsg);
            return;
        }
        
        // Render Summary text with rich Markdown
        const summaryText = sanitizeAgentSummary(data.summary || 'Task completed.');
        const summaryHtml = renderMarkdown(summaryText);
        
        // Check if any candidate tool was executed
        let relevantJdId = null;
        if (data.actions && data.actions.length > 0) {
            for (const a of data.actions) {
                if (a.tool === 'hire_for_role' && a.result && a.result.jd_id) {
                    relevantJdId = a.result.jd_id;
                } else if (a.arguments && a.arguments.jd_id) {
                    relevantJdId = a.arguments.jd_id;
                }
            }
        }
        
        let extraHtml = '';
        
        // If candidate-related task was performed or requested, attach candidate decision card with ONLY shortlisted candidates
        const isCandidateQuery = /shortlist|list|rank|candidate|pick|hire|recruit|process/i.test(text);
        if (isCandidateQuery || relevantJdId || (data.shortlisted_candidates && data.shortlisted_candidates.length > 0)) {
            try {
                let displayCandidates = [];
                // 1. If backend LLM workflow returned shortlisted candidates explicitly, use only those!
                if (data.shortlisted_candidates && Array.isArray(data.shortlisted_candidates)) {
                    displayCandidates = data.shortlisted_candidates;
                } else {
                    const cUrl = relevantJdId ? (API_BASE + '/candidates/?jd_id=' + relevantJdId) : (API_BASE + '/candidates/');
                    const cRes = await fetch(cUrl);
                    const candidates = await cRes.json();
                    
                    if (candidates && candidates.length > 0) {
                        // Strict qualification bar: Only return candidates with similarity_score >= 65% and NOT Rejected
                        displayCandidates = candidates.filter(c => {
                            let score = c.similarity_score;
                            if (score !== null && score !== undefined && score <= 1.0) score = score * 100;
                            const isPassing = score !== null && score !== undefined && score >= 65;
                            const isNotRejected = (c.status || '').toLowerCase() !== 'rejected';
                            return isPassing && isNotRejected;
                        });
                        displayCandidates.sort((a, b) => (b.similarity_score || 0) - (a.similarity_score || 0));
                    }
                }
                
                // Show card if there are shortlisted candidates OR if user specifically asked to hire/shortlist
                if (displayCandidates.length > 0 || /hire|recruit|shortlist/i.test(text)) {
                    extraHtml += createChatCandidateCard(displayCandidates, relevantJdId ? `Role #${relevantJdId}` : null);
                }
            } catch (err) {
                console.error('Failed to attach candidate decision card to chat', err);
            }
        }
        
        // Tool actions trace
        if (data.actions && data.actions.length > 0) {
            extraHtml += '<div class="tool-trace" style="margin-top: 15px; padding: 15px; background: rgba(0,0,0,0.03); border-radius: 8px; border: 1px solid var(--glass-border);">';
            extraHtml += '<h4 style="margin: 0 0 10px 0; font-size: 0.9rem; color: var(--text-muted);"><i class="fa-solid fa-list-check"></i> Execution Log (' + data.actions.length + ' steps):</h4>';
            extraHtml += '<ul style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px;">';
            data.actions.forEach((a, i) => {
                const success = a.result && a.result.success;
                const icon = success ? '<i class="fa-solid fa-circle-check" style="color: var(--success-color);"></i>' : '<i class="fa-solid fa-circle-xmark" style="color: var(--error-color);"></i>';
                
                let detail = '';
                if (a.result && a.result.detail) detail = a.result.detail;
                else if (a.result && a.result.note) detail = a.result.note;
                else if (a.result && a.result.error) detail = a.result.error;
                else detail = Object.keys(a.result).filter(k => k !== 'success').map(k => `${k}: ${a.result[k]}`).join(', ').substring(0, 100);
                
                extraHtml += `<li style="font-size: 0.85rem; padding: 8px 12px; background: #ffffff; border-radius: 6px; border-left: 3px solid ${success ? 'var(--success-color)' : 'var(--error-color)'}; border: 1px solid var(--glass-border);">`;
                extraHtml += `  <div style="display: flex; align-items: center; gap: 8px; font-weight: 500; color: var(--text-main);">${icon} Step ${i+1}: <code>${escapeHtml(a.tool)}</code></div>`;
                extraHtml += `  <div style="margin-top: 4px; color: var(--text-muted); padding-left: 22px;">${escapeHtml(detail)}</div>`;
                extraHtml += `</li>`;
            });
            extraHtml += '</ul></div>';
        }
        
        appendSystemMessage(extraHtml, true, summaryHtml);
        
        // Refresh data views
        loadJDs();
        loadResumes();
        loadCandidates();
    } catch (e) {
        typingEl.remove();
        appendSystemMessage('⚠️ Error communicating with agent. Make sure the server is running.');
        console.error('Agent error:', e);
    }
}

// ─── Agent Output Sanitizer ─────────────────────────────────────────────────
function sanitizeAgentSummary(text) {
    if (!text) return '';
    
    // Fix over-multiplied percentages (> 100%), e.g., 8640% -> 86.4%, 8770% -> 87.7%
    let cleaned = text.replace(/\b(\d{3,5})%/g, (match, digits) => {
        const val = parseFloat(digits);
        if (val > 100) {
            const corrected = (val / 100).toFixed(1);
            return corrected.endsWith('.0') ? parseInt(corrected) + '%' : corrected + '%';
        }
        return match;
    });

    // Fix single-letter tokenization noise like "( P, y, t, h, o, n )" or "P, y, t, h, o, n"
    cleaned = cleaned.replace(/\(\s*[A-Za-z](?:,\s*[A-Za-z]){2,}\s*\)/g, '');
    cleaned = cleaned.replace(/\b([A-Za-z]),\s*([A-Za-z]),\s*([A-Za-z]),\s*([A-Za-z])(?:,\s*([A-Za-z]))*(?:,\s*([A-Za-z]))*\b/g, (match) => {
        return match.replace(/,\s*/g, '');
    });

    // Clean up double spaces or trailing punctuation
    cleaned = cleaned.replace(/[ \t]{2,}/g, ' ');

    return cleaned;
}

// ─── Markdown Renderer ───────────────────────────────────────────────────────
function renderMarkdown(text) {
    if (!text) return '';
    
    // First, process markdown tables
    const tableRegex = /((?:\|[^\n]+\|\r?\n)+)/g;
    text = text.replace(tableRegex, (match) => {
        const lines = match.trim().split('\n').map(l => l.trim()).filter(Boolean);
        if (lines.length < 2) return match;
        
        const headerLine = lines[0];
        const dataLines = lines.slice(1).filter(l => !l.includes('---'));
        
        const parseRow = row => row.split('|').slice(1, -1).map(c => c.trim());
        
        const headers = parseRow(headerLine);
        let tableHtml = '<div style="overflow-x:auto;"><table class="chat-table"><thead><tr>';
        headers.forEach(h => {
            tableHtml += `<th>${renderMarkdownInline(h)}</th>`;
        });
        tableHtml += '</tr></thead><tbody>';
        
        dataLines.forEach(line => {
            const cells = parseRow(line);
            tableHtml += '<tr>';
            cells.forEach(c => {
                tableHtml += `<td>${renderMarkdownInline(c)}</td>`;
            });
            tableHtml += '</tr>';
        });
        tableHtml += '</tbody></table></div>';
        return tableHtml;
    });
    
    // Process line-based elements
    const lines = text.split('\n');
    let out = [];
    let inList = false;
    
    lines.forEach(line => {
        if (line.includes('<div') || line.includes('<table')) {
            if (inList) { out.push('</ul>'); inList = false; }
            out.push(line);
            return;
        }
        
        if (line.startsWith('### ')) {
            if (inList) { out.push('</ul>'); inList = false; }
            out.push(`<h3 style="margin: 10px 0 4px 0; color: var(--primary); font-size: 1rem;">${renderMarkdownInline(line.slice(4))}</h3>`);
        } else if (line.startsWith('## ')) {
            if (inList) { out.push('</ul>'); inList = false; }
            out.push(`<h2 style="margin: 12px 0 6px 0; color: var(--primary); font-size: 1.1rem;">${renderMarkdownInline(line.slice(3))}</h2>`);
        } else if (line.startsWith('# ')) {
            if (inList) { out.push('</ul>'); inList = false; }
            out.push(`<h1 style="margin: 14px 0 8px 0; color: var(--primary); font-size: 1.2rem;">${renderMarkdownInline(line.slice(2))}</h1>`);
        } else if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
            if (!inList) { out.push('<ul style="margin: 6px 0; padding-left: 20px;">'); inList = true; }
            out.push(`<li>${renderMarkdownInline(line.trim().slice(2))}</li>`);
        } else {
            if (inList) { out.push('</ul>'); inList = false; }
            if (line.trim()) {
                out.push(`<p style="margin: 4px 0;">${renderMarkdownInline(line)}</p>`);
            }
        }
    });
    
    if (inList) out.push('</ul>');
    return out.join('');
}

function renderMarkdownInline(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code style="background: rgba(99, 102, 241, 0.1); padding: 2px 6px; border-radius: 4px; font-size: 0.85em;">$1</code>');
}

// ─── Interactive Chat Candidate Decision Cards ──────────────────────────────
let chatCardCounter = 0;

function createChatCandidateCard(candidates, jdTitle) {
    chatCardCounter++;
    const cardId = 'chat-card-' + chatCardCounter;
    
    if (!candidates || candidates.length === 0) {
        return `
        <div class="chat-candidate-card" id="${cardId}">
            <h4><i class="fa-solid fa-users-viewfinder"></i> Candidate Evaluation & Decision Control ${jdTitle ? '(' + escapeHtml(jdTitle) + ')' : ''}</h4>
            <div style="font-size: 0.85rem; color: var(--text-muted); padding: 12px 0;">
                <i class="fa-solid fa-circle-exclamation" style="color: var(--warning); margin-right: 6px;"></i>
                No candidate profiles met the qualification threshold (≥ 65%). Direct rejection emails were sent.
            </div>
        </div>`;
    }

    let cardHtml = `
    <div class="chat-candidate-card" id="${cardId}">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <h4><i class="fa-solid fa-users-viewfinder"></i> Candidate Evaluation & Decision Control ${jdTitle ? '<span class="role-dept-tag" style="margin-left: 8px;">' + escapeHtml(jdTitle) + '</span>' : ''}</h4>
        </div>
        <div style="font-size: 0.825rem; color: var(--text-muted); margin-bottom: 10px;">Select shortlisted candidates below to review resumes or execute next-round decisions:</div>
        
        <div style="overflow-x: auto;">
            <table class="chat-table" style="margin: 0;">
                <thead>
                    <tr>
                        <th style="width: 32px;"><input type="checkbox" onchange="toggleChatCardSelectAll('${cardId}', this.checked)" checked style="cursor: pointer;"></th>
                        <th>Candidate</th>
                        <th>Contact</th>
                        <th>AI Fit</th>
                        <th>Status</th>
                        <th style="text-align: right;">Resume / Actions</th>
                    </tr>
                </thead>
                <tbody>`;
                
    candidates.forEach(c => {
        let scoreVal = c.similarity_score;
        if (scoreVal !== null && scoreVal <= 1.0) scoreVal = scoreVal * 100;
        const scoreDisplay = scoreVal !== null ? scoreVal.toFixed(1) + '%' : 'N/A';
        const name = c.candidate_name || (c.resume ? c.resume.candidate_name : null) || 'Unknown Candidate';
        const email = c.email || (c.resume ? c.resume.email : null) || 'No Email';
        const st = c.status || 'New';
        const initials = getInitials(name);
        const palette = getAvatarStyle(name);
        const resumeId = c.resume_id || (c.resume ? c.resume.id : null);

        let fitPillClass = 'match-pill-high';
        if (scoreVal === null || scoreVal < 60) fitPillClass = 'match-pill-low';
        else if (scoreVal < 75) fitPillClass = 'match-pill-mid';

        cardHtml += `
            <tr>
                <td><input type="checkbox" class="chat-cand-cb" data-id="${c.id}" data-name="${escapeHtml(name)}" data-email="${escapeHtml(email)}" checked style="cursor: pointer;"></td>
                <td>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <div class="avatar-circle" style="width: 26px; height: 26px; font-size: 0.7rem; background: ${palette.bg}; color: ${palette.text}; flex-shrink: 0;">
                            ${initials}
                        </div>
                        <strong style="font-size: 0.875rem;">${escapeHtml(name)}</strong>
                    </div>
                </td>
                <td><span style="font-family: monospace; font-size: 0.8rem; color: var(--text-muted);">${escapeHtml(email)}</span></td>
                <td><span class="match-pill-badge ${fitPillClass}">${scoreDisplay}</span></td>
                <td><span class="status-badge status-${st.toLowerCase()}">${escapeHtml(st)}</span></td>
                <td style="text-align: right;">
                    <div style="display: flex; gap: 6px; justify-content: flex-end;">
                        <button class="btn btn-sm btn-outline" style="padding: 3px 8px; font-size: 0.75rem;" onclick="openResumeViewerModal(${resumeId}, ${c.id})" title="View Candidate CV">
                            <i class="fa-regular fa-file-lines"></i> View CV
                        </button>
                        <button class="btn btn-sm btn-outline" style="padding: 3px 8px; font-size: 0.75rem;" onclick="viewCandidate(${c.id})" title="Candidate Profile & Automation">
                            <i class="fa-regular fa-id-badge"></i> Profile
                        </button>
                    </div>
                </td>
            </tr>`;
    });
    
    cardHtml += `
                </tbody>
            </table>
        </div>
        
        <div class="chat-card-actions">
            <label style="font-size: 0.8125rem; font-weight: 600; color: var(--text-main);">Recruiter Action:</label>
            <select class="select-clean chat-card-action-select" style="min-width: 260px;">
                <option value="schedule_and_email">📅 Schedule Technical Interview & Send Invite Email</option>
                <option value="send_rejection">❌ Send Rejection Email</option>
                <option value="send_offer">🎉 Send Job Offer Email</option>
                <option value="status_screening">🔍 Move to Screening</option>
                <option value="status_interview">💼 Move to Interview Stage</option>
            </select>
            <button class="btn btn-primary btn-sm" onclick="executeChatCardAction('${cardId}')" style="box-shadow: 0 2px 8px rgba(12, 10, 9, 0.15);">
                <i class="fa-solid fa-paper-plane"></i> Execute Action
            </button>
        </div>
        <div class="chat-card-status-msg" style="display: none; margin-top: 10px; padding: 8px 12px; border-radius: 6px; font-size: 0.85rem;"></div>
    </div>`;
    
    return cardHtml;
}

function toggleChatCardSelectAll(cardId, isChecked) {
    const card = document.getElementById(cardId);
    if (!card) return;
    card.querySelectorAll('.chat-cand-cb').forEach(cb => cb.checked = isChecked);
}

async function executeChatCardAction(cardId) {
    const card = document.getElementById(cardId);
    if (!card) return;
    
    const checkboxes = Array.from(card.querySelectorAll('.chat-cand-cb:checked'));
    if (checkboxes.length === 0) {
        alert('Please select at least one candidate from the list.');
        return;
    }
    
    const actionSelect = card.querySelector('.chat-card-action-select');
    const action = actionSelect.value;
    const actionText = actionSelect.options[actionSelect.selectedIndex].text;
    
    const statusMsg = card.querySelector('.chat-card-status-msg');
    const btn = card.querySelector('button');
    const originalBtnHtml = btn.innerHTML;
    
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Executing...';
    
    statusMsg.style.display = 'block';
    statusMsg.style.background = 'rgba(59, 130, 246, 0.15)';
    statusMsg.style.color = 'var(--primary)';
    statusMsg.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Processing ${actionText} for ${checkboxes.length} candidate(s)...`;
    
    const selectedIds = checkboxes.map(cb => parseInt(cb.dataset.id));
    const selectedNames = checkboxes.map(cb => cb.dataset.name).join(', ');
    
    let successCount = 0;
    let failCount = 0;
    let feedback = '';
    
    try {
        if (action === 'schedule_and_email') {
            for (let i = 0; i < selectedIds.length; i++) {
                const cid = selectedIds[i];
                await fetch(API_BASE + '/candidates/' + cid + '/status', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: 'Interview' })
                });
                // Book slot on calendar
                const slotDate = new Date();
                slotDate.setDate(slotDate.getDate() + 1 + (i % 2));
                slotDate.setHours(10 + (i * 2) % 6, 0, 0, 0);
                await fetch(API_BASE + '/meetings/candidate/' + cid, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        title: 'Technical Interview',
                        scheduled_at: slotDate.toISOString(),
                        duration_minutes: 45,
                        meeting_link: 'https://meet.google.com/int-' + cid + '-' + Math.random().toString(36).substring(2, 6)
                    })
                });
                const emailRes = await fetch(API_BASE + '/email/send', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ candidate_id: cid, template_type: 'interview_scheduling' })
                });
                const emailData = await emailRes.json();
                if (emailRes.ok && emailData.success) successCount++;
                else failCount++;
            }
            feedback = `Scheduled Technical Interview & Dispatched Invites to ${successCount} candidate(s) (${selectedNames}).`;
            if (typeof loadCalendar === 'function') loadCalendar();
        } else if (action === 'send_rejection') {
            for (const cid of selectedIds) {
                await fetch(API_BASE + '/candidates/' + cid + '/status', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: 'Rejected' })
                });
                const emailRes = await fetch(API_BASE + '/email/send', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ template_type: 'rejection', candidate_id: cid })
                });
                if (emailRes.ok) successCount++;
                else failCount++;
            }
            feedback = `Sent Rejection notices and updated status to Rejected for ${successCount} candidate(s) (${selectedNames}).`;
        } else if (action === 'send_offer') {
            for (const cid of selectedIds) {
                await fetch(API_BASE + '/candidates/' + cid + '/status', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: 'Offer' })
                });
                const emailRes = await fetch(API_BASE + '/email/send', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ candidate_id: cid, template_type: 'offer' })
                });
                if (emailRes.ok) successCount++;
                else failCount++;
            }
            feedback = `Sent Job Offer emails and updated status to Offer for ${successCount} candidate(s) (${selectedNames}).`;
        } else if (action === 'status_screening' || action === 'status_interview') {
            const targetStatus = action === 'status_screening' ? 'Screening' : 'Interview';
            for (const cid of selectedIds) {
                const res = await fetch(API_BASE + '/candidates/' + cid + '/status', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: targetStatus })
                });
                if (res.ok) successCount++;
                else failCount++;
            }
            feedback = `Updated pipeline status to '${targetStatus}' for ${successCount} candidate(s) (${selectedNames}).`;
        }
        
        statusMsg.style.background = 'rgba(16, 185, 129, 0.15)';
        statusMsg.style.color = 'var(--success-color)';
        statusMsg.innerHTML = `✅ <strong>Operation Completed!</strong> ${feedback}`;
        
        appendSystemMessage(`✅ <strong>Recruiter Action Executed Automatically!</strong><br>${feedback}`);
        
        loadCandidates();
    } catch (e) {
        console.error('Error executing chat card action:', e);
        statusMsg.style.background = 'rgba(239, 68, 68, 0.15)';
        statusMsg.style.color = 'var(--error-color)';
        statusMsg.innerHTML = `❌ Failed to execute action: ${e.message}`;
    }
    
    btn.disabled = false;
    btn.innerHTML = originalBtnHtml;
}

function appendSystemMessage(extraHtml, isRaw, streamHtml = '') {
    const msgEl = document.createElement('div');
    msgEl.className = 'message system';
    const contentEl = document.createElement('div');
    contentEl.className = 'message-content';
    msgEl.appendChild(contentEl);
    chatHistory.appendChild(msgEl);

    if (streamHtml) {
        // Smooth progressive typing effect
        const words = streamHtml.split(' ');
        let wordIdx = 0;
        contentEl.innerHTML = '';

        function typeStream() {
            if (wordIdx < words.length) {
                const chunk = words.slice(wordIdx, wordIdx + 4).join(' ') + ' ';
                contentEl.innerHTML += chunk;
                wordIdx += 4;
                chatHistory.scrollTop = chatHistory.scrollHeight;
                setTimeout(typeStream, 14);
            } else {
                contentEl.innerHTML = streamHtml; // Ensure complete valid HTML
                if (extraHtml) {
                    const extraBox = document.createElement('div');
                    extraBox.style.opacity = '0';
                    extraBox.style.transition = 'opacity 0.3s ease';
                    extraBox.innerHTML = extraHtml;
                    contentEl.appendChild(extraBox);
                    setTimeout(() => { extraBox.style.opacity = '1'; }, 30);
                }
                chatHistory.scrollTo({ top: chatHistory.scrollHeight, behavior: 'smooth' });
            }
        }
        typeStream();
    } else {
        contentEl.innerHTML = extraHtml;
        chatHistory.scrollTo({ top: chatHistory.scrollHeight, behavior: 'smooth' });
    }
}

// ─── Bulk Actions ───────────────────────────────────────────────────────────
async function bulkSendEmail() {
    if (selectedCandidates.size === 0) return;
    
    const btn = document.getElementById('btn-bulk-email');
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Sending...';
    
    let successCount = 0;
    let failCount = 0;
    
    try {
        const jdId = jdFilterSelect.value;
        const url = jdId ? (API_BASE + '/candidates/?jd_id=' + jdId) : (API_BASE + '/candidates/');
        const res = await fetch(url);
        const cands = await res.json();
        
        for (const candId of selectedCandidates) {
            const cand = cands.find(c => c.id === candId);
            if (!cand) continue;
            
            let templateType = 'follow_up';
            const st = (cand.status || '').toLowerCase();
            if (st.includes('reject')) {
                templateType = 'rejection';
            } else if (st.includes('interview')) {
                templateType = 'interview_scheduling';
            } else if (st.includes('offer') || st.includes('hire')) {
                templateType = 'offer';
            }
            
            
            const subjectPattern = localStorage.getItem(`template_${templateType}_subject`);
            const bodyPattern = localStorage.getItem(`template_${templateType}_body`);
            
            const customData = {};
            if (subjectPattern) customData.subject_pattern = subjectPattern;
            if (bodyPattern) customData.body_pattern = bodyPattern;
            
            try {
                const sendRes = await fetch(API_BASE + '/email/send', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        candidate_id: candId,
                        template_type: templateType,
                        custom_data: customData
                    })
                });
                const sendData = await sendRes.json();
                if (sendRes.ok && sendData.success) {
                    successCount++;
                } else {
                    failCount++;
                }
            } catch (err) {
                failCount++;
            }
        }
        
        alert(`Status Emails Sent!\nSuccessful: ${successCount}\nFailed: ${failCount}`);
    } catch (e) {
        alert('Error processing bulk emails.');
        console.error(e);
    }
    
    btn.disabled = false;
    btn.innerHTML = originalText;
    loadCandidates();
}

function openBulkScheduleModal() {
    if (selectedCandidates.size === 0) return;
    document.getElementById('bulk-schedule-modal').classList.add('active');
}

async function bulkScheduleMeetings(e) {
    e.preventDefault();
    if (selectedCandidates.size === 0) return;
    
    const title = document.getElementById('bulk-meeting-title').value.trim();
    const datetime = document.getElementById('bulk-meeting-datetime').value;
    const duration = parseInt(document.getElementById('bulk-meeting-duration').value) || 30;
    const notes = document.getElementById('bulk-meeting-notes').value.trim();
    
    const submitBtn = document.querySelector('#bulk-schedule-form button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Scheduling...';
    
    let successCount = 0;
    let failCount = 0;
    
    for (const candId of selectedCandidates) {
        const code = Math.random().toString(36).substring(2, 5) + '-' + Math.random().toString(36).substring(2, 6) + '-' + Math.random().toString(36).substring(2, 5);
        const link = `https://meet.google.com/${code}`;
        
        const payload = {
            title: title,
            meeting_link: link,
            scheduled_at: new Date(datetime).toISOString(),
            duration_minutes: duration,
            notes: notes
        };
        
        try {
            const res = await fetch(API_BASE + '/meetings/candidate/' + candId, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                await fetch(API_BASE + '/stages/candidate/' + candId, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        stage: 'Technical Interview',
                        scheduled_date: new Date(datetime).toISOString()
                    })
                });
                successCount++;
            } else {
                failCount++;
            }
        } catch (err) {
            failCount++;
        }
    }
    
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalText;
    
    closeModals();
    document.getElementById('bulk-schedule-form').reset();
    
    alert(`Interviews Scheduled!\nSuccessful: ${successCount}\nFailed: ${failCount}`);
    loadCandidates();
}

// ─── Settings Default Templates ─────────────────────────────────────────────
const DEFAULT_TEMPLATES_MAPPING = {
    interview_scheduling: {
        subject: "Interview Invitation: #name - #position",
        body: "Dear #name,\n\nWe are pleased to invite you to schedule your Technical Interview for the #position role.\n\nDate: #date\n\nBest regards,\nRecruitment Team"
    },
    offer: {
        subject: "Job Offer: #name - #position",
        body: "Dear #name,\n\nWe are thrilled to offer you the #position position at our company.\n\nStage reached: #stage\n\nBest regards,\nRecruitment Team"
    },
    rejection: {
        subject: "Application Update: #name - #position",
        body: "Dear #name,\n\nThank you for interest in the #position role. Unfortunately, we will not be moving forward with your application at this time.\n\nBest regards,\nRecruitment Team"
    },
    follow_up: {
        subject: "Follow-up: #name - #position",
        body: "Dear #name,\n\nWe are writing to follow up on your recent application status for the #position role.\n\nBest regards,\nRecruitment Team"
    }
};

function initializeDefaultTemplates() {
    Object.keys(DEFAULT_TEMPLATES_MAPPING).forEach(type => {
        if (!localStorage.getItem(`template_${type}_subject`)) {
            localStorage.setItem(`template_${type}_subject`, DEFAULT_TEMPLATES_MAPPING[type].subject);
        }
        if (!localStorage.getItem(`template_${type}_body`)) {
            localStorage.setItem(`template_${type}_body`, DEFAULT_TEMPLATES_MAPPING[type].body);
        }
    });
}

function loadSelectedDefaultTemplate() {
    createCustomDropdown('settings-template-type');
    const type = document.getElementById('settings-template-type').value;
    const subject = localStorage.getItem(`template_${type}_subject`);
    const body = localStorage.getItem(`template_${type}_body`);
    
    document.getElementById('settings-template-subject').value = subject || '';
    document.getElementById('settings-template-body').value = body || '';
}

function saveDefaultTemplate() {
    const type = document.getElementById('settings-template-type').value;
    const subject = document.getElementById('settings-template-subject').value;
    const body = document.getElementById('settings-template-body').value;
    
    localStorage.setItem(`template_${type}_subject`, subject);
    localStorage.setItem(`template_${type}_body`, body);
    
    alert('Default template pattern saved!');
}

// ─── Professional Calendar System ───────────────────────────────────────────
let calendarCurrentYear = 2026;
let calendarCurrentMonth = 9; // 0-indexed: 9 = October
let calendarMeetingsData = [];
let calendarSelectedDateStr = '2026-10-09';
let currentCalendarViewMode = 'month';

function switchCalendarViewMode(mode, btn) {
    currentCalendarViewMode = mode;

    document.querySelectorAll('.segmented-control .segment-tab').forEach(b => {
        if (b.id === 'cal-tab-month' || b.id === 'cal-tab-agenda') {
            b.classList.remove('active');
        }
    });

    if (btn) {
        btn.classList.add('active');
    } else {
        const target = document.getElementById(mode === 'agenda' ? 'cal-tab-agenda' : 'cal-tab-month');
        if (target) target.classList.add('active');
    }

    const monthToolbar = document.getElementById('calendar-month-toolbar');
    const workspaceView = document.getElementById('calendar-workspace-view');
    const agendaView = document.getElementById('calendar-agenda-view');

    if (mode === 'agenda') {
        if (monthToolbar) monthToolbar.style.display = 'none';
        if (workspaceView) workspaceView.style.display = 'none';
        if (agendaView) agendaView.style.display = 'block';
        renderCalendarAgendaTable();
    } else {
        if (monthToolbar) monthToolbar.style.display = 'flex';
        if (workspaceView) workspaceView.style.display = 'grid';
        if (agendaView) agendaView.style.display = 'none';
        renderCalendarGrid();
        renderCalendarDayPanel(calendarSelectedDateStr);
    }
}

async function loadCalendar(year = null, month = null) {
    if (year !== null) calendarCurrentYear = year;
    if (month !== null) calendarCurrentMonth = month;

    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    const labelEl = document.getElementById('calendar-current-month-label');
    if (labelEl) {
        labelEl.textContent = `${monthNames[calendarCurrentMonth]} ${calendarCurrentYear}`;
    }

    try {
        const res = await fetch(API_BASE + '/meetings/');
        if (res.ok) {
            calendarMeetingsData = await res.json();
        } else {
            calendarMeetingsData = [];
        }
    } catch (e) {
        console.error('Failed to load meetings:', e);
        calendarMeetingsData = [];
    }

    // Update total slots count badges
    const totalPill = document.getElementById('calendar-total-slots-pill');
    if (totalPill) {
        totalPill.textContent = `${calendarMeetingsData.length} Booked Slot${calendarMeetingsData.length === 1 ? '' : 's'}`;
    }
    const tabSlots = document.getElementById('tab-count-cal-slots');
    if (tabSlots) {
        tabSlots.textContent = calendarMeetingsData.length;
    }

    if (currentCalendarViewMode === 'agenda') {
        renderCalendarAgendaTable();
    } else {
        renderCalendarGrid();
        renderCalendarDayPanel(calendarSelectedDateStr);
    }
}

function openScheduleMeetingForSelectedDate() {
    const dtInput = document.getElementById('meeting-datetime-input');
    if (dtInput) {
        const dStr = calendarSelectedDateStr || '2026-10-09';
        dtInput.value = `${dStr}T10:00`;
    }
    openScheduleMeetingModal();
}

function renderCalendarAgendaTable() {
    const tbody = document.getElementById('calendar-agenda-tbody');
    if (!tbody) return;

    if (!calendarMeetingsData || calendarMeetingsData.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 3.5rem 1.5rem;">
                    <i class="fa-regular fa-calendar-xmark" style="font-size: 2rem; color: var(--text-tertiary); margin-bottom: 0.75rem; display: block;"></i>
                    <strong style="font-size: 15px; color: var(--text-main); display: block; margin-bottom: 0.25rem;">No interview slots scheduled</strong>
                    <span style="font-size: 13px; color: var(--text-muted);">Click "Book Slot" in the upper right to schedule interviews with your candidates.</span>
                </td>
            </tr>
        `;
        return;
    }

    // Sort meetings chronologically
    const sorted = [...calendarMeetingsData].sort((a, b) => {
        const timeA = a.scheduled_at ? new Date(a.scheduled_at).getTime() : 0;
        const timeB = b.scheduled_at ? new Date(b.scheduled_at).getTime() : 0;
        return timeA - timeB;
    });

    let html = '';
    sorted.forEach(m => {
        let dtFormatted = 'TBD';
        let timeStr = '';
        if (m.scheduled_at) {
            const dt = new Date(m.scheduled_at);
            dtFormatted = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            timeStr = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        const dur = m.duration_minutes || 45;
        const initials = getInitials(m.candidate_name || 'Candidate');
        const avatarStyle = getAvatarStyle(m.candidate_name || 'Candidate');
        const candName = m.candidate_name || `Candidate #${m.candidate_id || ''}`;
        const candEmail = m.candidate_email || '';
        const role = m.candidate_role || 'Open Requisition';
        const rawScore = m.candidate_score;
        let score = null;
        if (rawScore !== null && rawScore !== undefined) {
            score = rawScore <= 1.0 ? Math.round(rawScore * 100) : Math.round(rawScore);
        }
        const meetLink = m.meeting_link;

        html += `
            <tr>
                <td>
                    <div style="font-weight: 600; color: var(--text-main); font-size: 13.5px;">${escapeHtml(dtFormatted)}</div>
                    <div style="font-size: 12px; color: var(--text-muted); display: flex; align-items: center; gap: 4px; margin-top: 2px;">
                        <i class="fa-regular fa-clock" style="font-size: 11px;"></i> ${escapeHtml(timeStr)}
                        <span style="font-size: 11px; background: var(--surface); padding: 1px 5px; border-radius: 4px; border: 1px solid var(--border);">${dur}m</span>
                    </div>
                </td>
                <td>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <div class="avatar-circle" style="width: 32px; height: 32px; font-size: 0.75rem; background: ${avatarStyle.bg}; color: ${avatarStyle.text}; flex-shrink: 0;">
                            ${initials}
                        </div>
                        <div style="min-width: 0;">
                            <div style="font-weight: 600; color: var(--text-main); font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                ${escapeHtml(candName)}
                            </div>
                            ${candEmail ? `<div style="font-size: 12px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(candEmail)}</div>` : ''}
                        </div>
                    </div>
                </td>
                <td>
                    <span style="font-weight: 500; font-size: 13px; color: var(--text-main);">${escapeHtml(role)}</span>
                </td>
                <td>
                    ${score !== null
                        ? `<span class="match-pill-badge ${score >= 75 ? 'match-pill-high' : (score >= 50 ? 'match-pill-medium' : 'match-pill-low')}">${score}%</span>`
                        : `<span style="color: var(--text-tertiary); font-size: 12px;">—</span>`
                    }
                </td>
                <td>
                    ${meetLink ? `
                        <a href="${escapeHtml(meetLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-subtle" style="display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; font-size: 12px; border-radius: 6px;" title="Open meeting link">
                            <i class="fa-solid fa-video" style="color: var(--accent);"></i> Join Meet
                        </a>
                    ` : `<span style="color: var(--text-tertiary); font-size: 12px;">No link</span>`}
                </td>
                <td style="text-align: right;">
                    <div style="display: inline-flex; gap: 6px; align-items: center; justify-content: flex-end;">
                        ${m.resume_id ? `
                            <button class="btn btn-sm btn-outline" style="padding: 4px 8px; font-size: 12px;" onclick="openResumeViewerModal(${m.resume_id}, ${m.candidate_id || ''})" title="View CV">
                                <i class="fa-regular fa-file-lines"></i> CV
                            </button>
                        ` : ''}
                        ${m.candidate_id ? `
                            <button class="btn btn-sm btn-outline" style="padding: 4px 8px; font-size: 12px;" onclick="viewCandidate(${m.candidate_id})" title="View Candidate Profile">
                                <i class="fa-regular fa-id-badge"></i> Profile
                            </button>
                        ` : ''}
                        <button class="btn btn-sm btn-outline" style="padding: 4px 8px; font-size: 12px; color: var(--danger); border-color: rgba(220, 38, 38, 0.25);" onclick="deleteMeeting(${m.id})" title="Cancel & delete meeting slot">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

function navigateCalendarMonth(delta) {
    calendarCurrentMonth += delta;
    if (calendarCurrentMonth < 0) {
        calendarCurrentMonth = 11;
        calendarCurrentYear--;
    } else if (calendarCurrentMonth > 11) {
        calendarCurrentMonth = 0;
        calendarCurrentYear++;
    }
    loadCalendar(calendarCurrentYear, calendarCurrentMonth);
}

function navigateCalendarToday() {
    calendarCurrentYear = 2026;
    calendarCurrentMonth = 9; // October 2026
    calendarSelectedDateStr = '2026-10-09';
    loadCalendar(calendarCurrentYear, calendarCurrentMonth);
}

function renderCalendarGrid() {
    const container = document.getElementById('calendar-days-container');
    if (!container) return;
    container.innerHTML = '';

    const firstDayIndex = new Date(calendarCurrentYear, calendarCurrentMonth, 1).getDay();
    // Convert Sunday=0 to Monday=0 format
    const startOffset = (firstDayIndex + 6) % 7;
    const daysInMonth = new Date(calendarCurrentYear, calendarCurrentMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(calendarCurrentYear, calendarCurrentMonth, 0).getDate();

    // Map meetings by date string 'YYYY-MM-DD'
    const meetingsByDate = {};
    calendarMeetingsData.forEach(m => {
        if (!m.scheduled_at) return;
        const dStr = m.scheduled_at.split('T')[0];
        if (!meetingsByDate[dStr]) meetingsByDate[dStr] = [];
        meetingsByDate[dStr].push(m);
    });

    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
    const todayStr = '2026-10-09'; // system anchor date

    for (let i = 0; i < totalCells; i++) {
        const cell = document.createElement('div');
        cell.className = 'cal-day-cell';

        let dayNum;
        let dateStr;
        let isCurrentMonth = true;

        if (i < startOffset) {
            // Previous month
            dayNum = daysInPrevMonth - startOffset + i + 1;
            const prevM = calendarCurrentMonth === 0 ? 12 : calendarCurrentMonth;
            const prevY = calendarCurrentMonth === 0 ? calendarCurrentYear - 1 : calendarCurrentYear;
            dateStr = `${prevY}-${String(prevM).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            cell.classList.add('outside-month');
            isCurrentMonth = false;
        } else if (i >= startOffset + daysInMonth) {
            // Next month
            dayNum = i - (startOffset + daysInMonth) + 1;
            const nextM = calendarCurrentMonth === 11 ? 1 : calendarCurrentMonth + 2;
            const nextY = calendarCurrentMonth === 11 ? calendarCurrentYear + 1 : calendarCurrentYear;
            dateStr = `${nextY}-${String(nextM).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            cell.classList.add('outside-month');
            isCurrentMonth = false;
        } else {
            // Current month
            dayNum = i - startOffset + 1;
            dateStr = `${calendarCurrentYear}-${String(calendarCurrentMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
        }

        if (dateStr === todayStr) {
            cell.classList.add('is-today');
        }
        if (dateStr === calendarSelectedDateStr) {
            cell.classList.add('is-selected');
        }

        const dayMeetings = meetingsByDate[dateStr] || [];

        // Header inside cell
        let headerHtml = `
            <div class="cal-day-header">
                <span class="cal-day-num">${dayNum}</span>
                ${dayMeetings.length > 0 ? `<span class="cal-day-badge">${dayMeetings.length} slot${dayMeetings.length > 1 ? 's' : ''}</span>` : ''}
            </div>
        `;

        // Slots inside cell
        let slotsHtml = '<div class="cal-slots-container">';
        const maxDisplay = 2;
        dayMeetings.slice(0, maxDisplay).forEach((m, idx) => {
            const timeStr = m.scheduled_at ? new Date(m.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBD';
            const multiClass = dayMeetings.length > 1 ? (idx === 0 ? 'slot-multi-2' : 'slot-multi-3') : '';
            slotsHtml += `
                <div class="cal-slot-pill ${multiClass}" title="${escapeHtml(m.candidate_name)}: ${escapeHtml(m.title)} (${timeStr})">
                    <span class="cal-slot-time">${timeStr}</span>
                    <span class="cal-slot-name">${escapeHtml(m.candidate_name)}</span>
                </div>
            `;
        });

        if (dayMeetings.length > maxDisplay) {
            slotsHtml += `<div class="cal-more-pill">+${dayMeetings.length - maxDisplay} more candidates</div>`;
        }
        slotsHtml += '</div>';

        cell.innerHTML = headerHtml + slotsHtml;

        // Click to view day schedule
        cell.addEventListener('click', () => {
            document.querySelectorAll('.cal-day-cell').forEach(c => c.classList.remove('is-selected'));
            cell.classList.add('is-selected');
            calendarSelectedDateStr = dateStr;
            renderCalendarDayPanel(dateStr);
        });

        container.appendChild(cell);
    }
}

function renderCalendarDayPanel(dateStr) {
    const listEl = document.getElementById('calendar-slots-list');
    const titleEl = document.getElementById('cal-panel-date');
    const weekdayEl = document.getElementById('cal-panel-weekday');
    const countEl = document.getElementById('cal-panel-count');
    if (!listEl) return;

    if (!dateStr) dateStr = '2026-10-09';
    const dateObj = new Date(dateStr + 'T00:00:00');
    
    if (titleEl) {
        titleEl.textContent = dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    }
    if (weekdayEl) {
        weekdayEl.textContent = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
    }

    const dayMeetings = calendarMeetingsData.filter(m => m.scheduled_at && m.scheduled_at.startsWith(dateStr));
    
    if (countEl) {
        countEl.textContent = `${dayMeetings.length} Candidate${dayMeetings.length === 1 ? '' : 's'}`;
    }

    // Trigger smooth fluid animation
    listEl.classList.remove('cal-animating');
    void listEl.offsetWidth; // Force DOM reflow
    listEl.classList.add('cal-animating');

    if (dayMeetings.length === 0) {
        listEl.innerHTML = `
            <div style="text-align: center; padding: 32px 16px; color: var(--text-muted); animation: calFadeIn 0.25s ease;">
                <i class="fa-regular fa-calendar-xmark" style="font-size: 2rem; color: var(--text-tertiary); margin-bottom: 8px; display: block;"></i>
                <div style="font-weight: 500; font-size: 0.875rem; color: var(--text-main); margin-bottom: 4px;">No interviews scheduled</div>
                <div style="font-size: 0.8rem;">Click 'Book Slot' above to schedule candidates for this date.</div>
            </div>
        `;
        return;
    }

    let html = '';
    dayMeetings.forEach(m => {
        const timeStart = m.scheduled_at ? new Date(m.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBD';
        const dur = m.duration_minutes || 45;
        const initials = getInitials(m.candidate_name || 'Candidate');
        const avatarStyle = getAvatarStyle(m.candidate_name || 'Candidate');
        const role = m.candidate_role || 'Open Position';
        const meetLink = m.meeting_link || '#';
        const score = m.candidate_score ? (m.candidate_score <= 1.0 ? Math.round(m.candidate_score * 100) : Math.round(m.candidate_score)) : null;

        html += `
            <div class="cal-detail-card">
                <div class="cal-detail-top">
                    <span class="cal-time-badge">
                        <i class="fa-regular fa-clock"></i> ${timeStart} (${dur}m)
                    </span>
                    ${score !== null ? `<span class="match-pill-badge match-pill-high">${score}% Fit</span>` : ''}
                </div>
                
                <div class="cal-detail-candidate">
                    <div class="avatar-circle" style="width: 34px; height: 34px; font-size: 0.8rem; background: ${avatarStyle.bg}; color: ${avatarStyle.text}; flex-shrink: 0;">
                        ${initials}
                    </div>
                    <div class="cal-cand-info">
                        <div class="cal-cand-name">${escapeHtml(m.candidate_name)}</div>
                        <div class="cal-cand-role">${escapeHtml(role)}</div>
                    </div>
                </div>

                ${m.notes ? `<div style="font-size: 0.775rem; color: var(--text-muted); background: var(--surface); padding: 6px 10px; border-radius: 6px; margin-bottom: 10px; border-left: 2px solid var(--border-hover);">${escapeHtml(m.notes)}</div>` : ''}

                <div style="display: flex; gap: 8px; align-items: center; justify-content: space-between; margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--border);">
                    <a href="${escapeHtml(meetLink)}" target="_blank" rel="noopener noreferrer" class="cal-meet-link-btn" title="Open Google Meet link">
                        <i class="fa-solid fa-video"></i> Join Meet
                    </a>
                    <div style="display: flex; gap: 6px;">
                        ${m.resume_id ? `<button class="btn btn-sm btn-outline" style="padding: 4px 8px; font-size: 0.75rem;" onclick="openResumeViewerModal(${m.resume_id}, ${m.candidate_id})"><i class="fa-regular fa-file-lines"></i> CV</button>` : ''}
                        ${m.candidate_id ? `<button class="btn btn-sm btn-outline" style="padding: 4px 8px; font-size: 0.75rem;" onclick="viewCandidate(${m.candidate_id})"><i class="fa-regular fa-id-badge"></i> Profile</button>` : ''}
                    </div>
                </div>
            </div>
        `;
    });

    listEl.innerHTML = html;
}

function openScheduleMeetingModal() {
    const select = document.getElementById('meeting-candidate-select');
    if (select) {
        select.innerHTML = '<option value="">Select candidate...</option>';
        candidatesData.forEach(c => {
            const name = c.resume?.candidate_name || `Candidate #${c.id}`;
            const role = c.job_description?.title || 'Applicant';
            select.innerHTML += `<option value="${c.id}">${escapeHtml(name)} — ${escapeHtml(role)}</option>`;
        });
    }

    const dtInput = document.getElementById('meeting-datetime-input');
    if (dtInput) {
        const dStr = calendarSelectedDateStr || '2026-10-09';
        dtInput.value = `${dStr}T10:00`;
    }

    const modal = document.getElementById('schedule-meeting-modal');
    if (modal) modal.classList.add('active');
}

async function handleScheduleMeetingSubmit(e) {
    e.preventDefault();
    const candidateId = parseInt(document.getElementById('meeting-candidate-select').value);
    const title = document.getElementById('meeting-title-input').value.trim();
    const dt = document.getElementById('meeting-datetime-input').value;
    const dur = parseInt(document.getElementById('meeting-duration-select').value) || 45;
    const link = document.getElementById('meeting-link-input').value.trim();
    const notes = document.getElementById('meeting-notes-input').value.trim();

    if (!candidateId || !dt) {
        alert('Please select candidate and scheduled date & time.');
        return;
    }

    try {
        const res = await fetch(API_BASE + '/meetings/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                candidate_id: candidateId,
                title: title || 'Technical Interview',
                scheduled_at: new Date(dt).toISOString(),
                duration_minutes: dur,
                meeting_link: link || undefined,
                notes: notes || undefined
            })
        });

        if (res.ok) {
            closeModals();
            await loadCalendar();
            alert('Interview slot successfully booked and added to calendar!');
        } else {
            const data = await res.json();
            alert('Failed to schedule slot: ' + (data.detail || 'Unknown error'));
        }
    } catch (err) {
        console.error('Error booking meeting:', err);
        alert('Network error booking interview slot.');
    }
}

// ─── Helpers ────────────────────────────────────────────────────────────────
function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ─── Initialize ─────────────────────────────────────────────────────────────
initializeDefaultTemplates();
checkHealth();
loadJDs();
loadCandidates();
loadCalendar();

