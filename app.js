const EMPTY_DATA = {
  personal: { name: '', location: '', phone: '', email: '', linkedinText: 'LinkedIn', linkedinUrl: '', githubText: 'GitHub', githubUrl: '' },
  summary: '',
  education: {
    graduation: { collegeName: '', degree: '', cgpa: '', duration: '', location: '' },
    intermediate: { collegeName: '', board: '', percentage: '', year: '', location: '' },
    school: { schoolName: '', board: '', percentage: '', year: '', location: '' }
  },
  experience: [],
  projects: [],
  skills: [],
  certifications: []
};

// Global State
let resumeData = {};

// ==========================================================================
// Initialization & Data Loading
// ==========================================================================

function init() {
  const savedData = localStorage.getItem('latex_resume_data_refined');
  if (savedData) {
    try {
      resumeData = JSON.parse(savedData);
    } catch (e) {
      console.error("Failed to parse saved local resume data, loading empty data instead.", e);
      resumeData = JSON.parse(JSON.stringify(EMPTY_DATA));
    }
  } else {
    resumeData = JSON.parse(JSON.stringify(EMPTY_DATA));
  }
  
  // Theme Toggle Setup
  const savedTheme = localStorage.getItem('app-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  
  // Pre-fill Forms
  populateFormFromState();
  
  // Bind Accordion Actions
  setupAccordions();
  
  // Bind Zoom Controller
  setupZoom();

  // Keep the document preview synced while users edit auto-filled data.
  setupAutoPreviewSync();
  
  // Render initial preview immediately (using sample/saved data)
  updatePreview();

  // Always initialize in Editor Mode (hide preview screen)
  document.body.classList.remove('show-preview');
}

function saveState() {
  localStorage.setItem('latex_resume_data_refined', JSON.stringify(resumeData));
}

// ==========================================================================
// Markdown & Link Parsing
// ==========================================================================

function parseMarkdown(text) {
  if (!text) return '';
  
  // Standard XSS prevention
  let escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
  
  // Parse **bold** into <strong>bold</strong>
  escaped = escaped.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  // Parse [text](url) into <a href="url" target="_blank">text</a>
  escaped = escaped.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank">$1</a>');
  
  return escaped;
}

// ==========================================================================
// Accordions Toggle Event Setup
// ==========================================================================

function setupAccordions() {
  document.querySelectorAll('.accordion-header').forEach(header => {
    const newHeader = header.cloneNode(true);
    header.parentNode.replaceChild(newHeader, header);
    
    newHeader.addEventListener('click', () => {
      const item = newHeader.closest('.accordion-item');
      item.classList.toggle('active');
    });
  });
}

// ==========================================================================
// Zoom Controller Setup
// ==========================================================================

function setupZoom() {
  const slider = document.getElementById('zoom-slider');
  const valueDisplay = document.getElementById('zoom-value');
  const pageWrapper = document.querySelector('.resume-page-wrapper');
  
  function applyZoom(val) {
    slider.value = val;
    valueDisplay.textContent = `${val}%`;
    pageWrapper.style.transform = `scale(${val / 100})`;
  }
  
  let zoomVal = parseInt(localStorage.getItem('zoom-factor')) || 100;
  applyZoom(zoomVal);
  
  slider.addEventListener('input', (e) => {
    zoomVal = parseInt(e.target.value);
    applyZoom(zoomVal);
    localStorage.setItem('zoom-factor', zoomVal);
  });
  
  document.getElementById('btn-zoom-in').addEventListener('click', () => {
    zoomVal = Math.min(150, zoomVal + 10);
    applyZoom(zoomVal);
    localStorage.setItem('zoom-factor', zoomVal);
  });
  
  document.getElementById('btn-zoom-out').addEventListener('click', () => {
    zoomVal = Math.max(50, zoomVal - 10);
    applyZoom(zoomVal);
    localStorage.setItem('zoom-factor', zoomVal);
  });
  
  document.getElementById('btn-zoom-reset').addEventListener('click', () => {
    zoomVal = 100;
    applyZoom(zoomVal);
    localStorage.setItem('zoom-factor', zoomVal);
  });
}

function setupAutoPreviewSync() {
  const form = document.getElementById('resume-form');
  let syncTimer = null;

  function schedulePreviewSync() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      harvestFormState();
      saveState();
      updatePreview();
    }, 200);
  }

  form.addEventListener('input', schedulePreviewSync);
  form.addEventListener('change', schedulePreviewSync);
}

// ==========================================================================
// MVC Data Flows: harvestFormState & populateFormFromState
// ==========================================================================

function harvestFormState() {
  // 1. Basic Details
  resumeData.personal = {
    name: document.getElementById('p-name').value,
    location: document.getElementById('p-location').value,
    phone: document.getElementById('p-phone').value,
    email: document.getElementById('p-email').value,
    linkedinText: document.getElementById('p-linkedin-text').value,
    linkedinUrl: document.getElementById('p-linkedin-url').value,
    githubText: document.getElementById('p-github-text').value,
    githubUrl: document.getElementById('p-github-url').value
  };
  
  // 2. Summary
  resumeData.summary = document.getElementById('p-summary').value;
  
  // 3. Education
  resumeData.education = {
    graduation: {
      collegeName: document.getElementById('edu-coll-name').value,
      degree: document.getElementById('edu-coll-degree').value,
      cgpa: document.getElementById('edu-coll-cgpa').value,
      duration: document.getElementById('edu-coll-duration').value,
      location: document.getElementById('edu-coll-location').value
    },
    intermediate: {
      collegeName: document.getElementById('edu-int-college').value,
      board: document.getElementById('edu-int-board').value,
      percentage: document.getElementById('edu-int-percentage').value,
      year: document.getElementById('edu-int-year').value,
      location: document.getElementById('edu-int-location').value
    },
    school: {
      schoolName: document.getElementById('edu-sch-name').value,
      board: document.getElementById('edu-sch-board').value,
      percentage: document.getElementById('edu-sch-percentage').value,
      year: document.getElementById('edu-sch-year').value,
      location: document.getElementById('edu-sch-location').value
    }
  };
  
  // 4. Experience (Harvest DOM inputs)
  resumeData.experience = [];
  document.querySelectorAll('#experience-list .dynamic-item-card').forEach(card => {
    const company = card.querySelector('.exp-company').value;
    const role = card.querySelector('.exp-role').value;
    const location = card.querySelector('.exp-location').value;
    const duration = card.querySelector('.exp-duration').value;
    
    const bulletsText = card.querySelector('.exp-bullets') ? card.querySelector('.exp-bullets').value : '';
    const bullets = splitTextareaLines(bulletsText);
    
    resumeData.experience.push({ company, role, location, duration, bullets });
  });
  
  // 5. Projects (Harvest DOM inputs)
  resumeData.projects = [];
  document.querySelectorAll('#projects-list .dynamic-item-card').forEach(card => {
    const title = card.querySelector('.proj-title').value;
    const description = card.querySelector('.proj-desc').value;
    const techUsed = card.querySelector('.proj-tech').value;
    const featuresText = card.querySelector('.proj-features') ? card.querySelector('.proj-features').value : '';
    const bullets = splitTextareaLines(featuresText);
    
    resumeData.projects.push({ title, description, techUsed, bullets });
  });
  
  // 6. Skills (Harvest DOM inputs)
  resumeData.skills = [];
  document.querySelectorAll('#skills-list .dynamic-item-card').forEach(card => {
    const category = card.querySelector('.skill-cat').value;
    const list = card.querySelector('.skill-list').value;
    resumeData.skills.push({ category, list });
  });
  
  // 7. Certifications (Harvest DOM inputs)
  resumeData.certifications = [];
  document.querySelectorAll('#certifications-list .dynamic-item-card').forEach(card => {
    const name = card.querySelector('.cert-name').value;
    resumeData.certifications.push({ name });
  });
}

function populateFormFromState() {
  // Basic Info
  const p = resumeData.personal || {};
  document.getElementById('p-name').value = p.name || '';
  document.getElementById('p-location').value = p.location || '';
  document.getElementById('p-phone').value = p.phone || '';
  document.getElementById('p-email').value = p.email || '';
  document.getElementById('p-linkedin-text').value = p.linkedinText || 'LinkedIn';
  document.getElementById('p-linkedin-url').value = p.linkedinUrl || '';
  document.getElementById('p-github-text').value = p.githubText || 'GitHub';
  document.getElementById('p-github-url').value = p.githubUrl || '';
  
  // Summary
  document.getElementById('p-summary').value = resumeData.summary || '';
  
  // Education
  const edu = resumeData.education || {};
  const grad = edu.graduation || {};
  document.getElementById('edu-coll-name').value = grad.collegeName || '';
  document.getElementById('edu-coll-degree').value = grad.degree || '';
  document.getElementById('edu-coll-cgpa').value = grad.cgpa || '';
  document.getElementById('edu-coll-duration').value = grad.duration || '';
  document.getElementById('edu-coll-location').value = grad.location || '';
  
  const inter = edu.intermediate || {};
  document.getElementById('edu-int-college').value = inter.collegeName || '';
  document.getElementById('edu-int-board').value = inter.board || '';
  document.getElementById('edu-int-percentage').value = inter.percentage || '';
  document.getElementById('edu-int-year').value = inter.year || '';
  document.getElementById('edu-int-location').value = inter.location || '';
  
  const sch = edu.school || {};
  document.getElementById('edu-sch-name').value = sch.schoolName || '';
  document.getElementById('edu-sch-board').value = sch.board || '';
  document.getElementById('edu-sch-percentage').value = sch.percentage || '';
  document.getElementById('edu-sch-year').value = sch.year || '';
  document.getElementById('edu-sch-location').value = sch.location || '';
  
  // Render Dynamic Editors
  renderExperienceListEditor();
  renderProjectsListEditor();
  renderSkillsListEditor();
  renderCertificationsListEditor();
}

// ==========================================================================
// Dynamic Section Editor Rendering & Modifiers (Add, Remove, Swap)
// ==========================================================================

function swapArrayElements(arr, iA, iB) {
  const temp = arr[iA];
  arr[iA] = arr[iB];
  arr[iB] = temp;
}

function createCardControlsHtml(section, idx, len) {
  return `
    <div class="card-header-actions">
      <span class="card-title">${section.toUpperCase()} #${idx + 1}</span>
      <div class="card-controls">
        <button type="button" class="btn-control-icon" onclick="moveItemUp('${section}', ${idx})" ${idx === 0 ? 'disabled' : ''} title="Move Up">
          <i class="fa-solid fa-arrow-up"></i>
        </button>
        <button type="button" class="btn-control-icon" onclick="moveItemDown('${section}', ${idx})" ${idx === len - 1 ? 'disabled' : ''} title="Move Down">
          <i class="fa-solid fa-arrow-down"></i>
        </button>
        <button type="button" class="btn-control-icon delete-btn" onclick="removeItem('${section}', ${idx})" title="Delete">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    </div>
  `;
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function splitTextareaLines(value) {
  return String(value || '')
    .split(/\r?\n/)
    .map(line => line.replace(/^\s*(?:[-*]|\d+[.)])\s+/, '').trim())
    .filter(Boolean);
}

// Global actions bound to window
window.moveItemUp = function(section, index) {
  harvestFormState();
  if (index > 0) {
    swapArrayElements(resumeData[section], index, index - 1);
    saveState();
    populateFormFromState();
  }
};

window.moveItemDown = function(section, index) {
  harvestFormState();
  if (index < resumeData[section].length - 1) {
    swapArrayElements(resumeData[section], index, index + 1);
    saveState();
    populateFormFromState();
  }
};

window.removeItem = function(section, index) {
  harvestFormState();
  resumeData[section].splice(index, 1);
  saveState();
  populateFormFromState();
};

/* --- 1. EXPERIENCE --- */
function renderExperienceListEditor() {
  const container = document.getElementById('experience-list');
  container.innerHTML = '';
  const list = resumeData.experience || [];
  
  list.forEach((item, idx) => {
    const bulletsText = (item.bullets || []).filter(Boolean).join('\n');
    
    const card = document.createElement('div');
    card.className = 'dynamic-item-card';
    card.innerHTML = `
      ${createCardControlsHtml('experience', idx, list.length)}
      <div class="grid-2">
        <div class="form-group">
          <label>Company Name <span class="required">*</span></label>
          <input type="text" class="exp-company" value="${escapeHtml(item.company)}" placeholder="Enter Company Name" required>
        </div>
        <div class="form-group">
          <label>Role <span class="required">*</span></label>
          <input type="text" class="exp-role" value="${escapeHtml(item.role)}" placeholder="Enter Role (e.g. Software Engineer)" required>
        </div>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label>Location <span class="required">*</span></label>
          <input type="text" class="exp-location" value="${escapeHtml(item.location)}" placeholder="Enter Location (City, State)" required>
        </div>
        <div class="form-group">
          <label>Duration <span class="required">*</span></label>
          <input type="text" class="exp-duration" value="${escapeHtml(item.duration)}" placeholder="Enter Duration (e.g. Jan 2026 - May 2026)" required>
        </div>
      </div>
      <div class="form-group">
        <label>Responsibilities <span class="required">*</span></label>
        <textarea rows="5" class="exp-bullets" placeholder="Enter one responsibility per line" required>${escapeHtml(bulletsText)}</textarea>
      </div>
    `;
    container.appendChild(card);
  });
}

document.getElementById('btn-add-experience').addEventListener('click', () => {
  harvestFormState();
  if (!resumeData.experience) resumeData.experience = [];
  resumeData.experience.push({ company: '', role: '', duration: '', location: '', bullets: [] });
  populateFormFromState();
});

/* --- 2. PROJECTS --- */
function renderProjectsListEditor() {
  const container = document.getElementById('projects-list');
  container.innerHTML = '';
  const list = resumeData.projects || [];
  
  list.forEach((item, idx) => {
    const featuresText = (item.bullets || []).filter(Boolean).join('\n');
    
    const card = document.createElement('div');
    card.className = 'dynamic-item-card';
    card.innerHTML = `
      ${createCardControlsHtml('projects', idx, list.length)}
      <div class="form-group">
        <label>Project Title <span class="required">*</span></label>
        <input type="text" class="proj-title" value="${escapeHtml(item.title)}" placeholder="Enter Project Title" required>
      </div>
      <div class="form-group">
        <label>Description <span class="required">*</span></label>
        <textarea rows="2" class="proj-desc" placeholder="Enter Project Description" required>${escapeHtml(item.description)}</textarea>
      </div>
      <div class="form-group">
        <label>Technologies Used <span class="required">*</span></label>
        <input type="text" class="proj-tech" value="${escapeHtml(item.techUsed)}" placeholder="Enter Technologies Used (e.g. React.js, Node.js, MongoDB)" required>
      </div>
      <div class="form-group">
        <label>Key Features <span class="required">*</span></label>
        <textarea rows="5" class="proj-features" placeholder="Enter one key feature per line" required>${escapeHtml(featuresText)}</textarea>
      </div>
    `;
    container.appendChild(card);
  });
}

window.addProjBullet = function(idx) {
  harvestFormState();
  if (!resumeData.projects[idx].bullets) resumeData.projects[idx].bullets = [];
  resumeData.projects[idx].bullets.push('');
  populateFormFromState();
};

window.removeProjBullet = function(idx, bulletIdx) {
  harvestFormState();
  resumeData.projects[idx].bullets.splice(bulletIdx, 1);
  if (resumeData.projects[idx].bullets.length === 0) {
    resumeData.projects[idx].bullets.push('');
  }
  populateFormFromState();
};

document.getElementById('btn-add-project').addEventListener('click', () => {
  harvestFormState();
  if (!resumeData.projects) resumeData.projects = [];
  resumeData.projects.push({ title: '', description: '', techUsed: '', bullets: [''] });
  populateFormFromState();
});

/* --- 3. TECHNICAL SKILLS --- */
function renderSkillsListEditor() {
  const container = document.getElementById('skills-list');
  container.innerHTML = '';
  const list = resumeData.skills || [];
  
  list.forEach((item, idx) => {
    const card = document.createElement('div');
    card.className = 'dynamic-item-card';
    card.innerHTML = `
      ${createCardControlsHtml('skills', idx, list.length)}
      <div class="grid-2">
        <div class="form-group">
          <label>Skill Category Name <span class="required">*</span></label>
          <input type="text" class="skill-cat" value="${item.category || ''}" placeholder="Enter Skill Category (e.g. Languages, Libraries)" required>
        </div>
        <div class="form-group">
          <label>Corresponding Skills <span class="required">*</span></label>
          <input type="text" class="skill-list" value="${item.list || ''}" placeholder="Enter skills separated by commas (e.g. Python, Git)" required>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

document.getElementById('btn-add-skill').addEventListener('click', () => {
  harvestFormState();
  if (!resumeData.skills) resumeData.skills = [];
  resumeData.skills.push({ category: '', list: '' });
  populateFormFromState();
});

/* --- 4. CERTIFICATIONS --- */
function renderCertificationsListEditor() {
  const container = document.getElementById('certifications-list');
  container.innerHTML = '';
  const list = resumeData.certifications || [];
  
  list.forEach((item, idx) => {
    const card = document.createElement('div');
    card.className = 'dynamic-item-card';
    card.innerHTML = `
      ${createCardControlsHtml('certifications', idx, list.length)}
      <div class="form-group">
        <label>Certification Name <span class="required">*</span></label>
        <input type="text" class="cert-name" value="${item.name || ''}" placeholder="Enter Certification Name (e.g. AWS Certified Solutions Architect)" required>
      </div>
    `;
    container.appendChild(card);
  });
}

document.getElementById('btn-add-certification').addEventListener('click', () => {
  harvestFormState();
  if (!resumeData.certifications) resumeData.certifications = [];
  resumeData.certifications.push({ name: '' });
  populateFormFromState();
});

// ==========================================================================
// Preview Rendering Engine
// ==========================================================================

function updatePreview() {
  // 1. Basic Details
  const p = resumeData.personal || {};
  document.getElementById('r-name').textContent = p.name || 'YOUR NAME';
  document.getElementById('r-location').textContent = p.location || 'City, State';
  
  // Phone
  if (p.phone) {
    document.getElementById('r-phone').textContent = p.phone;
    document.getElementById('r-phone-container').style.display = 'inline-flex';
  } else {
    document.getElementById('r-phone-container').style.display = 'none';
  }
  
  // Email
  if (p.email) {
    const emailEl = document.getElementById('r-email');
    emailEl.textContent = p.email;
    emailEl.href = `mailto:${p.email}`;
    document.getElementById('r-email-container').style.display = 'inline-flex';
  } else {
    document.getElementById('r-email-container').style.display = 'none';
  }
  
  // LinkedIn
  if (p.linkedinText && p.linkedinUrl) {
    const liEl = document.getElementById('r-linkedin');
    liEl.textContent = p.linkedinText;
    liEl.href = p.linkedinUrl;
    document.getElementById('r-linkedin-container').style.display = 'inline-flex';
  } else {
    document.getElementById('r-linkedin-container').style.display = 'none';
  }
  
  // GitHub
  if (p.githubText && p.githubUrl) {
    const ghEl = document.getElementById('r-github');
    ghEl.textContent = p.githubText;
    ghEl.href = p.githubUrl;
    document.getElementById('r-github-container').style.display = 'inline-flex';
  } else {
    document.getElementById('r-github-container').style.display = 'none';
  }
  
  // 2. Summary
  if (resumeData.summary) {
    document.getElementById('r-summary').innerHTML = parseMarkdown(resumeData.summary);
    document.getElementById('rs-summary').style.display = 'block';
  } else {
    document.getElementById('rs-summary').style.display = 'none';
  }
  
  // 3. Education
  const eduContainer = document.getElementById('r-education');
  eduContainer.innerHTML = '';
  const edu = resumeData.education || {};
  const grad = edu.graduation || {};
  const inter = edu.intermediate || {};
  const sch = edu.school || {};
  
  let hasEdu = false;
  
  if (grad.collegeName) {
    hasEdu = true;
    const entry = document.createElement('div');
    entry.className = 'r-entry';
    entry.innerHTML = `
      <div class="r-entry-row">
        <div class="r-entry-left-bold">${parseMarkdown(grad.collegeName)}</div>
        <div class="r-entry-right-bold">${parseMarkdown(grad.duration)}</div>
      </div>
      <div class="r-entry-row">
        <div class="r-entry-left-italic">${parseMarkdown(grad.degree)} - <strong>CGPA:</strong> ${grad.cgpa}</div>
        <div class="r-entry-right-italic">${parseMarkdown(grad.location)}</div>
      </div>
    `;
    eduContainer.appendChild(entry);
  }
  
  if (inter.collegeName) {
    hasEdu = true;
    const entry = document.createElement('div');
    entry.className = 'r-entry';
    entry.innerHTML = `
      <div class="r-entry-row">
        <div class="r-entry-left-bold">${parseMarkdown(inter.collegeName)}</div>
        <div class="r-entry-right-bold">${parseMarkdown(inter.year)}</div>
      </div>
      <div class="r-entry-row">
        <div class="r-entry-left-italic">${parseMarkdown(inter.board)} - <strong>${inter.percentage}</strong></div>
        <div class="r-entry-right-italic">${parseMarkdown(inter.location)}</div>
      </div>
    `;
    eduContainer.appendChild(entry);
  }
  
  if (sch.schoolName) {
    hasEdu = true;
    const entry = document.createElement('div');
    entry.className = 'r-entry';
    entry.innerHTML = `
      <div class="r-entry-row">
        <div class="r-entry-left-bold">${parseMarkdown(sch.schoolName)}</div>
        <div class="r-entry-right-bold">${parseMarkdown(sch.year)}</div>
      </div>
      <div class="r-entry-row">
        <div class="r-entry-left-italic">${parseMarkdown(sch.board)} - <strong>${sch.percentage}</strong></div>
        <div class="r-entry-right-italic">${parseMarkdown(sch.location)}</div>
      </div>
    `;
    eduContainer.appendChild(entry);
  }
  
  document.getElementById('rs-education').style.display = hasEdu ? 'block' : 'none';
  
  // 4. Experience
  const expContainer = document.getElementById('r-experience');
  expContainer.innerHTML = '';
  if (resumeData.experience && resumeData.experience.length > 0) {
    document.getElementById('rs-experience').style.display = 'block';
    resumeData.experience.forEach(item => {
      const entry = document.createElement('div');
      entry.className = 'r-entry';
      
      let bulletsHtml = '';
      if (item.bullets && item.bullets.length > 0) {
        bulletsHtml = '<ul class="r-bullets">';
        item.bullets.forEach(bullet => {
          if (bullet.trim() !== '') {
            bulletsHtml += `<li>${parseMarkdown(bullet)}</li>`;
          }
        });
        bulletsHtml += '</ul>';
      }
      
      entry.innerHTML = `
        <div class="r-entry-row">
          <div class="r-entry-left-bold">${parseMarkdown(item.company)}</div>
          <div class="r-entry-right-bold">${parseMarkdown(item.duration)}</div>
        </div>
        <div class="r-entry-row">
          <div class="r-entry-left-italic">${parseMarkdown(item.role)}</div>
          <div class="r-entry-right-italic">${parseMarkdown(item.location)}</div>
        </div>
        ${bulletsHtml}
      `;
      expContainer.appendChild(entry);
    });
  } else {
    document.getElementById('rs-experience').style.display = 'none';
  }
  
  // 5. Projects (Renders Description, Tech, and Features in bullet blocks)
  const projContainer = document.getElementById('r-projects');
  projContainer.innerHTML = '';
  if (resumeData.projects && resumeData.projects.length > 0) {
    document.getElementById('rs-projects').style.display = 'block';
    resumeData.projects.forEach(item => {
      const entry = document.createElement('div');
      entry.className = 'r-entry';
      
      let bulletsHtml = '';
      bulletsHtml += '<ul class="r-bullets">';
      
      if (item.description) {
        bulletsHtml += `<li>${parseMarkdown(item.description)}</li>`;
      }
      if (item.techUsed) {
        bulletsHtml += `<li><strong>Technologies:</strong> ${parseMarkdown(item.techUsed)}</li>`;
      }
      if (item.bullets && item.bullets.length > 0) {
        let featurePoints = [];
        item.bullets.forEach(b => {
          if (b.trim()) featurePoints.push(parseMarkdown(b));
        });
        if (featurePoints.length > 0) {
          bulletsHtml += `<li><strong>Key Features:</strong> ${featurePoints.join('; ')}</li>`;
        }
      }
      
      bulletsHtml += '</ul>';
      
      entry.innerHTML = `
        <div class="r-entry-row">
          <div class="r-project-title">${parseMarkdown(item.title)}</div>
        </div>
        ${bulletsHtml}
      `;
      projContainer.appendChild(entry);
    });
  } else {
    document.getElementById('rs-projects').style.display = 'none';
  }
  
  // 6. Technical Skills
  const skillsContainer = document.getElementById('r-skills');
  skillsContainer.innerHTML = '';
  if (resumeData.skills && resumeData.skills.length > 0) {
    document.getElementById('rs-skills').style.display = 'block';
    resumeData.skills.forEach(item => {
      if (item.category.trim() !== '' || item.list.trim() !== '') {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td class="r-skills-cat">${parseMarkdown(item.category)}:</td>
          <td class="r-skills-list">${parseMarkdown(item.list)}</td>
        `;
        skillsContainer.appendChild(row);
      }
    });
  } else {
    document.getElementById('rs-skills').style.display = 'none';
  }
  
  // 7. Certifications
  const certsContainer = document.getElementById('r-certifications');
  certsContainer.innerHTML = '';
  if (resumeData.certifications && resumeData.certifications.length > 0) {
    document.getElementById('rs-certifications').style.display = 'block';
    resumeData.certifications.forEach(item => {
      if (item.name.trim() !== '') {
        const li = document.createElement('li');
        li.innerHTML = parseMarkdown(item.name);
        certsContainer.appendChild(li);
      }
    });
  } else {
    document.getElementById('rs-certifications').style.display = 'none';
  }
}

// ==========================================================================
// Form Validation & Generation Controls
// ==========================================================================

function validateForm() {
  const form = document.getElementById('resume-form');
  const isValid = form.checkValidity();
  
  // Remove existing validation highlights
  document.querySelectorAll('.input-error').forEach(input => {
    input.classList.remove('input-error');
  });
  
  if (!isValid) {
    const invalidInputs = form.querySelectorAll(':invalid');
    invalidInputs.forEach(input => {
      input.classList.add('input-error');
    });
    
    // Trigger standard browser tooltip warning
    form.reportValidity();
    
    // Focus first invalid input, and automatically expand its parent accordion section
    if (invalidInputs.length > 0) {
      invalidInputs[0].focus();
      const accordion = invalidInputs[0].closest('.accordion-item');
      if (accordion && !accordion.classList.contains('active')) {
        accordion.classList.add('active');
      }
    }
  }
  
  return isValid;
}

// Trigger validation, harvest values, save data, render preview, and transition view
document.getElementById('btn-generate').addEventListener('click', () => {
  if (validateForm()) {
    harvestFormState();
    saveState();
    updatePreview();
    
    // Switch UI to Preview Page
    document.body.classList.add('show-preview');
    
    // Reset scroll of resume canvas container to top
    document.querySelector('.resume-scroll-container').scrollTop = 0;
    window.scrollTo({ top: 0 });
    
    // Visual indicator of successful generation
    const genButton = document.getElementById('btn-generate');
    const originalText = genButton.innerHTML;
    genButton.innerHTML = `<i class="fa-solid fa-circle-check"></i> Generated!`;
    genButton.style.backgroundColor = 'var(--success)';
    genButton.style.boxShadow = '0 4px 15px rgba(16, 185, 129, 0.4)';
    
    setTimeout(() => {
      genButton.innerHTML = originalText;
      genButton.style.backgroundColor = '';
      genButton.style.boxShadow = '';
    }, 2000);
  }
});

// ==========================================================================
// Toolbar Controls (Load Sample, Clear, Export/Import, Print PDF, Theme Toggle)
// ==========================================================================

// Back to Edit Button Listener
document.getElementById('btn-back').addEventListener('click', () => {
  document.body.classList.remove('show-preview');
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Clear Form Button
document.getElementById('btn-clear').addEventListener('click', () => {
  if (confirm("Reset the entire form? This action is permanent and cannot be undone.")) {
    resumeData = JSON.parse(JSON.stringify(EMPTY_DATA));
    saveState();
    populateFormFromState();
    updatePreview();
  }
});

// Print PDF via native browser print
document.getElementById('btn-print').addEventListener('click', () => {
  // Validate first before export to keep outputs robust
  if (validateForm()) {
    harvestFormState();
    saveState();
    updatePreview();
    
    // Dynamically change page title to suggest correct filename when saving as PDF
    const p = resumeData.personal || {};
    const nameStr = p.name ? p.name.toLowerCase().replace(/\s+/g, '_') : 'resume';
    const oldTitle = document.title;
    document.title = `${nameStr}_resume`;
    
    window.print();
    
    // Restore original document title
    document.title = oldTitle;
  }
});

// Theme toggle action
document.getElementById('btn-theme-toggle').addEventListener('click', () => {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', nextTheme);
  localStorage.setItem('app-theme', nextTheme);
});


// ==========================================================================
// Resume Parser & Heuristic Text Extraction Engine
// ==========================================================================

// Initialize PDF.js Worker
if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
}

const parserModal = document.getElementById('parser-modal');
const btnOpenParser = document.getElementById('btn-parse-resume');
const btnCloseParser = document.getElementById('btn-close-modal');

// Open Modal
btnOpenParser.addEventListener('click', () => {
  parserModal.classList.add('active');
  // Clear file uploads and paste texts
  document.getElementById('parser-file-input').value = '';
  document.getElementById('parser-file-info').textContent = 'No file selected';
  document.getElementById('btn-parse-file').disabled = true;
  document.getElementById('parser-text-input').value = '';
});

// Close Modal
btnCloseParser.addEventListener('click', () => {
  parserModal.classList.remove('active');
});

// Close Modal on Overlay Click
parserModal.addEventListener('click', (e) => {
  if (e.target === parserModal) {
    parserModal.classList.remove('active');
  }
});

// Modal Tabs Switch
const tabFile = document.getElementById('tab-file');
const tabText = document.getElementById('tab-text');
const contentFile = document.getElementById('content-file');
const contentText = document.getElementById('content-text');

tabFile.addEventListener('click', () => {
  tabFile.classList.add('active');
  tabText.classList.remove('active');
  contentFile.classList.add('active');
  contentText.classList.remove('active');
});

tabText.addEventListener('click', () => {
  tabText.classList.add('active');
  tabFile.classList.remove('active');
  contentText.classList.add('active');
  contentFile.classList.remove('active');
});

// File Upload zone trigger click
const fileZone = document.getElementById('file-upload-zone');
const fileInput = document.getElementById('parser-file-input');
const fileInfo = document.getElementById('parser-file-info');
const btnParseFile = document.getElementById('btn-parse-file');

fileZone.addEventListener('click', () => {
  fileInput.click();
});

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    fileInfo.textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
    btnParseFile.disabled = false;
  } else {
    fileInfo.textContent = 'No file selected';
    btnParseFile.disabled = true;
  }
});

// Drag and drop styles on zone
fileZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  fileZone.classList.add('dragover');
});

fileZone.addEventListener('dragleave', () => {
  fileZone.classList.remove('dragover');
});

fileZone.addEventListener('drop', (e) => {
  e.preventDefault();
  fileZone.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file) {
    fileInput.files = e.dataTransfer.files;
    fileInfo.textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
    btnParseFile.disabled = false;
  }
});

// Parse Paste Text
document.getElementById('btn-parse-text').addEventListener('click', () => {
  const text = document.getElementById('parser-text-input').value;
  if (text.trim().length < 10) {
    alert("Please paste a valid length of resume text.");
    return;
  }
  
  parseResumeText(text);
  parserModal.classList.remove('active');
});

// Parse File Upload
btnParseFile.addEventListener('click', () => {
  const file = fileInput.files[0];
  if (!file) return;
  
  const originalText = btnParseFile.innerHTML;
  btnParseFile.disabled = true;
  btnParseFile.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Parsing...`;
  
  const ext = file.name.split('.').pop().toLowerCase();
  
  if (ext === 'json') {
    const reader = new FileReader();
    reader.onload = function(evt) {
      try {
        const importedData = JSON.parse(evt.target.result);
        if (importedData && (importedData.personal || importedData.education)) {
          resumeData = importedData;
          saveState();
          populateFormFromState();
          updatePreview();
          alert("Resume fields loaded!");
          parserModal.classList.remove('active');
        } else {
          alert("Invalid backup file structure.");
        }
      } catch (err) {
        alert("JSON parsing error: " + err.message);
      } finally {
        btnParseFile.disabled = false;
        btnParseFile.innerHTML = originalText;
      }
    };
    reader.readAsText(file);
  } else if (ext === 'txt') {
    const reader = new FileReader();
    reader.onload = function(evt) {
      parseResumeText(evt.target.result);
      btnParseFile.disabled = false;
      btnParseFile.innerHTML = originalText;
      parserModal.classList.remove('active');
    };
    reader.readAsText(file);
  } else if (ext === 'docx') {
    const reader = new FileReader();
    reader.onload = function(evt) {
      const arrayBuffer = evt.target.result;
      if (!window.mammoth) {
        alert("Mammoth.js library failed to load. Please try again or paste text instead.");
        btnParseFile.disabled = false;
        btnParseFile.innerHTML = originalText;
        return;
      }
      mammoth.extractRawText({ arrayBuffer: arrayBuffer })
        .then(function(result) {
          parseResumeText(result.value);
          parserModal.classList.remove('active');
        })
        .catch(function(err) {
          alert("DOCX Extraction Error: " + err.message + "\nFallback: Try copy-pasting your resume text inside the 'Paste Text' tab.");
        })
        .finally(function() {
          btnParseFile.disabled = false;
          btnParseFile.innerHTML = originalText;
        });
    };
    reader.readAsArrayBuffer(file);
  } else if (ext === 'pdf') {
    const reader = new FileReader();
    reader.onload = async function() {
      try {
        if (!window.pdfjsLib) {
          throw new Error("PDF.js library failed to load. Please paste text instead.");
        }
        
        const typedarray = new Uint8Array(this.result);
        const pdf = await pdfjsLib.getDocument(typedarray).promise;
        let fullText = '';
        
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();

          const rows = [];
          textContent.items.forEach(item => {
            if (!item.str || !item.str.trim()) return;
            const y = Math.round(item.transform[5]);
            const x = item.transform[4];
            let row = rows.find(existing => Math.abs(existing.y - y) <= 3);
            if (!row) {
              row = { y, items: [] };
              rows.push(row);
            }
            row.items.push({ x, text: item.str.trim() });
          });

          const pageText = rows
            .sort((a, b) => b.y - a.y)
            .map(row => row.items.sort((a, b) => a.x - b.x).map(item => item.text).join(' '))
            .join('\n');
          fullText += pageText + '\n';
        }
        
        parseResumeText(fullText);
        parserModal.classList.remove('active');
      } catch (err) {
        alert("PDF Extraction Error: " + err.message + "\nFallback: Try copy-pasting your resume text inside the 'Paste Text' tab.");
      } finally {
        btnParseFile.disabled = false;
        btnParseFile.innerHTML = originalText;
      }
    };
    reader.readAsArrayBuffer(file);
  } else {
    alert("Unsupported file format. Please upload PDF, DOCX, TXT or JSON.");
    btnParseFile.disabled = false;
    btnParseFile.innerHTML = originalText;
  }
});

// Heuristic Text Parser
function parseResumeText(text) {
  if (!text) return;
  
  // Normalize spacing and split line segments
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  const fullText = lines.join('\n');
  
  // Create blank structure
  const parsed = {
    personal: { name: '', location: '', phone: '', email: '', linkedinText: 'LinkedIn', linkedinUrl: '', githubText: 'GitHub', githubUrl: '' },
    summary: '',
    education: {
      graduation: { collegeName: '', degree: '', cgpa: '', duration: '', location: '' },
      intermediate: { collegeName: '', board: '', percentage: '', year: '', location: '' },
      school: { schoolName: '', board: '', percentage: '', year: '', location: '' }
    },
    experience: [],
    projects: [],
    skills: [],
    certifications: []
  };

  // Section splitting using headings list mapping
  const sections = {
    HEADER: [],
    SUMMARY: [],
    EDUCATION: [],
    EXPERIENCE: [],
    PROJECTS: [],
    SKILLS: [],
    CERTIFICATIONS: []
  };
  
  let currentSection = 'HEADER';
  
  const headingMappers = [
    { key: 'SUMMARY', regex: /^(summary|professional summary|about me|profile|career objective|professional profile)$/i },
    { key: 'EDUCATION', regex: /^(education|educational qualification|educational qualifications|education history|academic background|academic details|academics)$/i },
    { key: 'EXPERIENCE', regex: /^(experience|work experience|employment history|professional experience|work history|internships|professional background)$/i },
    { key: 'PROJECTS', regex: /^(projects|academic projects|key projects|personal projects|selected projects)$/i },
    { key: 'SKILLS', regex: /^(technical skills|skills|skills & technologies|areas of expertise|core competencies|technologies|key skills)$/i },
    { key: 'CERTIFICATIONS', regex: /^(certifications|licenses & certifications|achievements|courses|certifications & courses|extracurricular activities)$/i }
  ];
  
  lines.forEach(line => {
    const cleanLine = line.trim();
    if (cleanLine.length === 0) return;
    
    // Check if it matches any heading
    let matchedHeading = false;
    for (let mapper of headingMappers) {
      if (mapper.regex.test(cleanLine)) {
        currentSection = mapper.key;
        matchedHeading = true;
        break;
      }
    }
    if (!matchedHeading) {
      sections[currentSection].push(cleanLine);
    }
  });

  const headerText = sections.HEADER.join('\n');

  // 1. Email extraction
  const emailMatch = headerText.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
  if (emailMatch) parsed.personal.email = emailMatch[0];

  // 2. Phone extraction
  const phoneMatch = headerText.match(/(?:\+?\d{1,3}[- ]?)?\(?\d{3,4}\)?[- ]?\d{3,4}[- ]?\d{4}/);
  if (phoneMatch) parsed.personal.phone = phoneMatch[0];

  // 3. LinkedIn URL extraction
  const liMatch = headerText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-zA-Z0-9_\-\/]+)/i);
  if (liMatch) {
    parsed.personal.linkedinUrl = liMatch[0];
    parsed.personal.linkedinText = 'LinkedIn';
  }

  // 4. GitHub URL extraction
  const ghMatch = headerText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9_\-\/]+)/i);
  if (ghMatch) {
    parsed.personal.githubUrl = ghMatch[0];
    parsed.personal.githubText = 'GitHub';
  }

  // 5. Name extraction
  const ignoreKeywords = ['resume', 'curriculum', 'vitae', 'portfolio', 'page', 'profile', 'applicant', 'candidate'];
  for (let i = 0; i < Math.min(4, sections.HEADER.length); i++) {
    const line = sections.HEADER[i];
    const lowerLine = line.toLowerCase();
    const hasIgnoreWord = ignoreKeywords.some(kw => lowerLine.includes(kw));
    if (!hasIgnoreWord && !line.includes('@') && !line.includes('http') && !line.includes('/') && !line.match(/\d/) && line.split(/\s+/).length <= 4 && line.split(/\s+/).length >= 2) {
      parsed.personal.name = line;
      break;
    }
  }

  // 6. Location extraction
  const locRegex = /\b([A-Z][a-zA-Z\s]+),\s*([A-Z][a-zA-Z\s]+|[A-Z]{2})\b/;
  for (let i = 0; i < Math.min(10, sections.HEADER.length); i++) {
    const match = sections.HEADER[i].match(locRegex);
    if (match) {
      const fullLoc = match[0].trim();
      const lowerLoc = fullLoc.toLowerCase();
      if (!lowerLoc.includes('university') && !lowerLoc.includes('college') && !lowerLoc.includes('school') && !lowerLoc.includes('email') && !lowerLoc.includes('phone') && !lowerLoc.includes('github') && !lowerLoc.includes('linkedin')) {
        parsed.personal.location = fullLoc;
        break;
      }
    }
  }

  // Global fallbacks if headers did not capture details
  if (!parsed.personal.email) {
    const fallbackEmail = fullText.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
    if (fallbackEmail) parsed.personal.email = fallbackEmail[0];
  }
  if (!parsed.personal.phone) {
    const fallbackPhone = fullText.match(/(?:\+?\d{1,3}[- ]?)?\(?\d{3,4}\)?[- ]?\d{3,4}[- ]?\d{4}/);
    if (fallbackPhone) parsed.personal.phone = fallbackPhone[0];
  }
  if (!parsed.personal.linkedinUrl) {
    const fallbackLi = fullText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-zA-Z0-9_\-\/]+)/i);
    if (fallbackLi) {
      parsed.personal.linkedinUrl = fallbackLi[0];
      parsed.personal.linkedinText = 'LinkedIn';
    }
  }
  if (!parsed.personal.githubUrl) {
    const fallbackGh = fullText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9_\-\/]+)/i);
    if (fallbackGh) {
      parsed.personal.githubUrl = fallbackGh[0];
      parsed.personal.githubText = 'GitHub';
    }
  }
  if (!parsed.personal.location) {
    const fallbackLoc = fullText.match(locRegex);
    if (fallbackLoc) parsed.personal.location = fallbackLoc[0];
  }

  // 2. Summary parsing
  if (sections.SUMMARY.length > 0) {
    parsed.summary = sections.SUMMARY.join(' ');
  }

  // 3. Education parsing
  const eduLines = sections.EDUCATION;
  const gradKeywords = /(college|university|b\.e|b\.tech|bachelor|degree|grad|engineering|b\.s|b\.a|m\.tech|m\.s|m\.b\.a|diploma)/i;
  const gradLineIdx = eduLines.findIndex(l => gradKeywords.test(l));
  if (gradLineIdx !== -1) {
    parsed.education.graduation.collegeName = eduLines[gradLineIdx];
    
    let degreeFound = false, locFound = false, cgpaFound = false, durationFound = false;
    
    for (let k = 1; k <= 3; k++) {
      const idx = gradLineIdx + k;
      if (!eduLines[idx]) break;
      const line = eduLines[idx];
      
      const cgpaMatch = line.match(/(?:CGPA|GPA|Grade|Marks)?:?\s*([\d\.]+)\s*\/?\s*10?\b/i) || line.match(/\b([\d\.]+)\s*\/\s*10\b/);
      if (cgpaMatch && !cgpaFound) {
        parsed.education.graduation.cgpa = cgpaMatch[1];
        cgpaFound = true;
      }
      
      const durMatch = line.match(/\b(20\d{2})\s*[-–]\s*(20\d{2}|present|current)\b/i);
      if (durMatch && !durationFound) {
        parsed.education.graduation.duration = `${durMatch[1]} - ${durMatch[2]}`;
        durationFound = true;
      }
      
      const locMatch = line.match(/\b([A-Z][a-zA-Z\s]+),\s*([A-Z][a-zA-Z\s]+|[A-Z]{2})\b/);
      if (locMatch && !locFound) {
        parsed.education.graduation.location = locMatch[0];
        locFound = true;
      }
      
      const cleanLine = line.replace(/(?:CGPA|GPA|Grade|Marks)?:?\s*[\d\.]+.*$/i, '').trim();
      if (cleanLine.length > 3 && !line.match(/\b(20\d{2})\b/) && !degreeFound && !line.includes(',')) {
        parsed.education.graduation.degree = cleanLine;
        degreeFound = true;
      }
    }
    
    if (!parsed.education.graduation.location) {
      const locInName = eduLines[gradLineIdx].match(/\b([A-Z][a-zA-Z\s]+),\s*([A-Z][a-zA-Z\s]+|[A-Z]{2})\b/);
      parsed.education.graduation.location = locInName ? locInName[0] : "Bagalkot, Karnataka";
    }
    if (!parsed.education.graduation.degree) parsed.education.graduation.degree = "B.E / Degree";
    if (!parsed.education.graduation.duration) {
      const durMatch = eduLines.join('\n').match(/\b(20\d{2})\s*[-–]\s*(20\d{2})\b/);
      if (durMatch) parsed.education.graduation.duration = `${durMatch[1]} - ${durMatch[2]}`;
    }
  }

  // Intermediate XII search
  const interKeywords = /(intermediate|class xii|xii|12th|p\.c\. jabin|junior college|pre-university|puc|hsc)/i;
  const interLineIdx = eduLines.findIndex(l => interKeywords.test(l));
  if (interLineIdx !== -1) {
    parsed.education.intermediate.collegeName = eduLines[interLineIdx];
    
    let boardFound = false, percFound = false, locFound = false, yearFound = false;
    
    for (let k = 1; k <= 3; k++) {
      const idx = interLineIdx + k;
      if (!eduLines[idx]) break;
      const line = eduLines[idx];
      
      const percMatch = line.match(/(\d+(?:\.\d+)?\s*%)/);
      if (percMatch && !percFound) {
        parsed.education.intermediate.percentage = percMatch[1];
        percFound = true;
      }
      
      const yrMatch = line.match(/\b(20\d{2})\s*[-–]\s*(20\d{2})\b/) || line.match(/\b(20\d{2})\b/);
      if (yrMatch && !yearFound) {
        parsed.education.intermediate.year = yrMatch[0];
        yearFound = true;
      }
      
      const locMatch = line.match(/\b([A-Z][a-zA-Z\s]+),\s*([A-Z][a-zA-Z\s]+|[A-Z]{2})\b/);
      if (locMatch && !locFound) {
        parsed.education.intermediate.location = locMatch[0];
        locFound = true;
      }
      
      if (!percMatch && !yrMatch && !locMatch && line.length > 5 && !boardFound) {
        parsed.education.intermediate.board = line;
        boardFound = true;
      }
    }
    
    if (!parsed.education.intermediate.location) {
      const locInName = eduLines[interLineIdx].match(/\b([A-Z][a-zA-Z\s]+),\s*([A-Z][a-zA-Z\s]+|[A-Z]{2})\b/);
      parsed.education.intermediate.location = locInName ? locInName[0] : "Hubballi, Karnataka";
    }
    if (!parsed.education.intermediate.board) parsed.education.intermediate.board = "KSEEB (Class XII) - Science";
  }

  // School X search
  const schoolKeywords = /(school|class x|x|10th|high school|matriculation|secondary school|ssc)/i;
  const schoolLineIdx = eduLines.findIndex(l => schoolKeywords.test(l) && !interKeywords.test(l));
  if (schoolLineIdx !== -1) {
    parsed.education.school.schoolName = eduLines[schoolLineIdx];
    
    let boardFound = false, percFound = false, locFound = false, yearFound = false;
    
    for (let k = 1; k <= 3; k++) {
      const idx = schoolLineIdx + k;
      if (!eduLines[idx]) break;
      const line = eduLines[idx];
      
      const percMatch = line.match(/(\d+(?:\.\d+)?\s*%)/);
      if (percMatch && !percFound) {
        parsed.education.school.percentage = percMatch[1];
        percFound = true;
      }
      
      const yrMatch = line.match(/\b(20\d{2})\s*[-–]\s*(20\d{2})\b/) || line.match(/\b(20\d{2})\b/);
      if (yrMatch && !yearFound) {
        parsed.education.school.year = yrMatch[0];
        yearFound = true;
      }
      
      const locMatch = line.match(/\b([A-Z][a-zA-Z\s]+),\s*([A-Z][a-zA-Z\s]+|[A-Z]{2})\b/);
      if (locMatch && !locFound) {
        parsed.education.school.location = locMatch[0];
        locFound = true;
      }
      
      if (!percMatch && !yrMatch && !locMatch && line.length > 5 && !boardFound) {
        parsed.education.school.board = line;
        boardFound = true;
      }
    }
    
    if (!parsed.education.school.location) {
      const locInName = eduLines[schoolLineIdx].match(/\b([A-Z][a-zA-Z\s]+),\s*([A-Z][a-zA-Z\s]+|[A-Z]{2})\b/);
      parsed.education.school.location = locInName ? locInName[0] : "Hubballi, Karnataka";
    }
    if (!parsed.education.school.board) parsed.education.school.board = "KSEEB (Class X)";
  }

  // 4. Experience parsing
  let expItem = null;
  sections.EXPERIENCE.forEach(line => {
    const cleanLine = line.trim();
    if (cleanLine.length === 0) return;
    
    if (cleanLine.startsWith('•') || cleanLine.startsWith('-') || cleanLine.startsWith('*') || cleanLine.startsWith('o')) {
      if (!expItem) {
        expItem = { company: 'Experience Entry', role: 'Role/Title', duration: '', location: '', bullets: [] };
      }
      expItem.bullets.push(cleanLine.replace(/^[•\-\*\so]+/g, '').trim());
    } else {
      if (expItem && (expItem.company || expItem.bullets.length > 0)) {
        parsed.experience.push(expItem);
        expItem = null;
      }
      
      if (!expItem) {
        expItem = { company: '', role: '', duration: '', location: '', bullets: [] };
      }
      
      // 1. Duration check
      const durMatch = cleanLine.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|20\d{2})\b.*[-–].*\b(20\d{2}|Present|Current)\b/i) || cleanLine.match(/\b(20\d{2})\s*[-–]\s*(20\d{2}|Present|Current)\b/i);
      if (durMatch) {
        expItem.duration = durMatch[0];
      }
      
      // Clean line for role, company, location
      let lineLeft = cleanLine;
      if (durMatch) lineLeft = lineLeft.replace(durMatch[0], '');
      lineLeft = lineLeft.replace(/[\s|,\-–—]+$/g, '').trim(); // clean trailing dividers
      
      // Heuristic extraction of role, location, and company
      const roleKeywords = /\b(developer|intern|engineer|analyst|manager|consultant|designer|lead|admin|specialist|officer|programmer)\b/i;
      const roleMatch = lineLeft.match(roleKeywords);
      
      if (roleMatch) {
        // Find location pattern
        const locMatch = lineLeft.match(/\b([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?),\s*([A-Z][a-zA-Z]+|[A-Z]{2})\b/);
        if (locMatch) {
          expItem.location = locMatch[0];
          lineLeft = lineLeft.replace(locMatch[0], '');
        }
        
        lineLeft = lineLeft.replace(/[\s|,\-–—]+/g, ' ').trim();
        
        if (lineLeft.toLowerCase().includes(' at ')) {
          const parts = lineLeft.split(/\s+at\s+/i);
          expItem.role = parts[0].trim();
          expItem.company = parts[1].trim();
        } else {
          if (!expItem.role) {
            expItem.role = lineLeft;
          } else if (!expItem.company) {
            expItem.company = lineLeft;
          }
        }
      } else {
        // No role keyword: company and/or location
        const locMatch = lineLeft.match(/\b([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?),\s*([A-Z][a-zA-Z]+|[A-Z]{2})\b/);
        if (locMatch) {
          expItem.location = locMatch[0];
          lineLeft = lineLeft.replace(locMatch[0], '');
        }
        
        lineLeft = lineLeft.replace(/[\s|,\-–—]+/g, ' ').trim();
        // Clean any standalone date
        lineLeft = lineLeft.replace(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}\b/i, '');
        lineLeft = lineLeft.replace(/\b\d{4}\b/g, '');
        lineLeft = lineLeft.trim();
        
        if (lineLeft.length > 0) {
          if (!expItem.company) {
            expItem.company = lineLeft;
          } else if (!expItem.role) {
            expItem.role = lineLeft;
          }
        }
      }
    }
  });
  if (expItem && (expItem.company || expItem.bullets.length > 0)) {
    parsed.experience.push(expItem);
  }
  
  parsed.experience.forEach(item => {
    if (!item.company) item.company = "Company Name";
    if (!item.role) item.role = "Job Role/Title";
    if (!item.location) item.location = "Job Location (City, State)";
    if (!item.duration) item.duration = "Duration";
    if (item.bullets.length === 0) item.bullets.push("Describe your contributions and achievements.");
  });

  // 5. Projects parsing
  let projItem = null;
  sections.PROJECTS.forEach(line => {
    const cleanLine = line.trim();
    if (cleanLine.length === 0) return;
    
    if (cleanLine.startsWith('•') || cleanLine.startsWith('-') || cleanLine.startsWith('*') || cleanLine.startsWith('o')) {
      if (!projItem) {
        projItem = { title: 'Project Title', description: 'Project Description', techUsed: 'Technologies Used', bullets: [] };
      }
      projItem.bullets.push(cleanLine.replace(/^[•\-\*\so]+/, '').trim());
    } else {
      if (projItem && (projItem.title || projItem.bullets.length > 0)) {
        parsed.projects.push(projItem);
        projItem = null;
      }
      
      if (!projItem) {
        projItem = { title: '', description: '', techUsed: '', bullets: [] };
      }
      
      const techInParens = cleanLine.match(/\(([^)]+)\)/);
      if (techInParens) projItem.techUsed = techInParens[1];
      
      let titlePart = cleanLine;
      if (techInParens) titlePart = titlePart.replace(techInParens[0], '');
      
      const techLabelMatch = titlePart.match(/(?:Technologies|Tech|Tech Stack|Tools|Built with|Using):\s*(.+)$/i);
      if (techLabelMatch) {
        projItem.techUsed = techLabelMatch[1].trim();
        titlePart = titlePart.replace(techLabelMatch[0], '');
      }
      
      titlePart = titlePart.replace(/[\s|,\-–—]+$/g, '').trim();
      
      if (!projItem.title) {
        projItem.title = titlePart;
      } else if (!projItem.description) {
        projItem.description = cleanLine;
      }
    }
  });
  if (projItem && (projItem.title || projItem.bullets.length > 0)) {
    parsed.projects.push(projItem);
  }
  
  parsed.projects.forEach(item => {
    if (!item.title) item.title = "Project Title";
    if (!item.techUsed) item.techUsed = "Technologies Used (e.g. React, Node)";
    if (!item.description) {
      item.description = item.bullets.length > 0 ? item.bullets[0] : "Brief description of the project.";
    }
    if (item.bullets.length === 0) item.bullets.push("Detail key feature or engineering highlight.");
  });

  // 6. Skills parsing
  sections.SKILLS.forEach(line => {
    const parts = line.split(':');
    if (parts.length >= 2) {
      const category = parts[0].replace(/^[•\-\*\so\u2022]+/g, '').trim();
      const list = parts.slice(1).join(':').trim();
      if (category.length > 1 && list.length > 1) {
        parsed.skills.push({ category, list });
      }
    } else {
      const cleanLine = line.trim();
      if (cleanLine.includes(',') && cleanLine.length > 15) {
        if (parsed.skills.length === 0) {
          parsed.skills.push({ category: 'Technical Skills', list: cleanLine });
        } else {
          parsed.skills[parsed.skills.length - 1].list += ', ' + cleanLine;
        }
      }
    }
  });

  // 7. Certifications parsing
  sections.CERTIFICATIONS.forEach(line => {
    const cleaned = line.replace(/^[•\-\*\s]+/, '').trim();
    if (cleaned.length > 3) {
      parsed.certifications.push({ name: cleaned });
    }
  });

  // Fallbacks for name and details
  if (!parsed.personal.name) parsed.personal.name = resumeData.personal.name || "YOUR NAME";
  if (!parsed.personal.location) parsed.personal.location = resumeData.personal.location || "City, State";
  
  // Save, pre-populate and update preview
  resumeData = parsed;
  saveState();
  populateFormFromState();
  updatePreview();
  
  alert("Resume successfully parsed! Verify fields, then click 'Generate Resume' to see your new preview.");
}

// Improved resume parser override. The legacy parser above is kept intact, but
// this later declaration is the one used by the import actions.
const RESUME_SECTION_MAP_V2 = [
  { key: 'SUMMARY', regex: /^(summary|professional summary|about me|profile|career objective|objective|professional profile)$/i },
  { key: 'EDUCATION', regex: /^(education|educational qualification[s]?|education history|academic background|academic details|academics)$/i },
  { key: 'EXPERIENCE', regex: /^(experience|work experience|employment history|professional experience|work history|internships?|professional background)$/i },
  { key: 'PROJECTS', regex: /^(projects|academic projects|key projects|personal projects|selected projects|project experience)$/i },
  { key: 'SKILLS', regex: /^(technical skills|skills|skills & technologies|areas of expertise|core competencies|technologies|key skills|tools & technologies)$/i },
  { key: 'CERTIFICATIONS', regex: /^(certifications?|licenses & certifications|achievements|courses|certifications & courses|awards|activities)$/i }
];

const DATE_RANGE_REGEX_V2 = /\b(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+)?(?:19|20)\d{2}\s*(?:-|to)\s*(?:(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+)?(?:19|20)\d{2}|Present|Current|Now)\b/i;
const YEAR_REGEX_V2 = /\b(?:19|20)\d{2}\b/g;
const LOCATION_REGEX_V2 = /\b([A-Z][A-Za-z.' ]{1,40}),\s*([A-Z][A-Za-z.' ]{1,40}|[A-Z]{2,3})\b/;
const ROLE_REGEX_V2 = /(developer|engineer|intern|analyst|manager|consultant|designer|architect|lead|specialist|administrator|officer|associate|trainee|researcher|coordinator|director|product|software|frontend|backend|full stack|data scientist|devops|qa|tester)/i;
const INSTITUTION_REGEX_V2 = /(university|college|school|institute|academy|polytechnic|vidyalaya)/i;
const COMPANY_REGEX_V2 = /(pvt\.?|private|ltd\.?|limited|llp|inc\.?|corp\.?|corporation|company|solutions|systems|technologies|technology|software|labs|consulting|services|enterprise|enterprises)/i;

function normalizeResumeTextV2(text) {
  return String(text || '')
    .replace(/\r/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2022\u25cf\u25aa\u25a0]/g, '\n- ')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function cleanResumeLineV2(line) {
  return String(line || '')
    .replace(/^[\s\-*\u2022\u25cf\u25aa\u25a0]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isBulletLineV2(line) {
  return /^\s*(?:[-*\u2022\u25cf\u25aa\u25a0]|\d+[.)])\s+/.test(line);
}

function stripBulletV2(line) {
  return cleanResumeLineV2(String(line || '').replace(/^\s*(?:[-*\u2022\u25cf\u25aa\u25a0]|\d+[.)])\s+/, ''));
}

function sectionFromLineV2(line) {
  const normalized = cleanResumeLineV2(line).replace(/[:\-]+$/g, '').trim();
  return RESUME_SECTION_MAP_V2.find(mapper => mapper.regex.test(normalized));
}

function splitResumeSectionsV2(lines) {
  const sections = {
    HEADER: [],
    SUMMARY: [],
    EDUCATION: [],
    EXPERIENCE: [],
    PROJECTS: [],
    SKILLS: [],
    CERTIFICATIONS: []
  };
  let currentSection = 'HEADER';

  lines.forEach(rawLine => {
    const originalLine = String(rawLine || '').trim();
    const line = cleanResumeLineV2(originalLine);
    if (!line) return;

    const heading = sectionFromLineV2(line);
    if (heading) {
      currentSection = heading.key;
      return;
    }

    const inlineHeading = !isBulletLineV2(originalLine) && RESUME_SECTION_MAP_V2.find(mapper => {
      const match = line.match(/^([^:]{3,45}):\s*(.+)$/);
      return match && mapper.regex.test(match[1].trim());
    });

    if (inlineHeading) {
      currentSection = inlineHeading.key;
      const inlineContent = originalLine.replace(/^([^:]{3,45}):\s*/, '').trim();
      if (inlineContent && !sectionFromLineV2(inlineContent)) {
        sections[currentSection].push(inlineContent);
      }
      return;
    }

    sections[currentSection].push(originalLine);
  });

  return sections;
}

function canonicalUrlV2(url) {
  if (!url) return '';
  const trimmed = url.replace(/[),.;]+$/g, '').trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function normalizeContactTextV2(text) {
  return String(text || '')
    .replace(/\s*@\s*/g, '@')
    .replace(/\s*\.\s*/g, '.')
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s*:\s*/g, ': ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildProfileUrlV2(platform, value) {
  const cleaned = tidyParsedFieldV2(value)
    .replace(/^@/, '')
    .replace(/^(?:https?:\/\/)?(?:www\.)?/i, '')
    .replace(/^(linkedin\.com\/in\/|github\.com\/)/i, '')
    .replace(/[),.;]+$/g, '')
    .trim();

  if (!cleaned || /^(linkedin|github|profile|url)$/i.test(cleaned)) return '';
  return platform === 'linkedin'
    ? `https://linkedin.com/in/${cleaned}`
    : `https://github.com/${cleaned}`;
}

function extractEmailV2(rawText, normalizedText) {
  const labelledLine = String(rawText || '').match(/\b(?:email|e-mail|mail)\s*:\s*([^\n|]+)/i);
  if (labelledLine) {
    const compactEmail = labelledLine[1].replace(/\s+/g, '');
    const labelledEmail = compactEmail.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    if (labelledEmail) return labelledEmail[0];
  }

  const emailMatch = String(normalizedText || '').match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/);
  return emailMatch ? emailMatch[0] : '';
}

function extractDateRangeV2(text) {
  const range = String(text || '').match(DATE_RANGE_REGEX_V2);
  if (range) return range[0].replace(/\s+/g, ' ');
  const years = String(text || '').match(YEAR_REGEX_V2);
  if (!years || years.length === 0) return '';
  const uniqueYears = [...new Set(years)];
  return uniqueYears.length > 1 ? `${uniqueYears[0]} - ${uniqueYears[1]}` : uniqueYears[0];
}

function extractLocationV2(text) {
  const candidate = String(text || '')
    .split('|')
    .map(part => part.trim())
    .find(part => LOCATION_REGEX_V2.test(part) && !INSTITUTION_REGEX_V2.test(part));
  if (candidate) return candidate.match(LOCATION_REGEX_V2)[0];

  const commaParts = String(text || '').split(',').map(part => part.trim()).filter(Boolean);
  if (commaParts.length >= 2) {
    const lastTwo = commaParts.slice(-2).join(', ');
    if (LOCATION_REGEX_V2.test(lastTwo)) return lastTwo.match(LOCATION_REGEX_V2)[0];
  }

  const match = String(text || '').match(LOCATION_REGEX_V2);
  return match ? match[0] : '';
}

function removeKnownFragmentsV2(text, fragments) {
  let result = String(text || '');
  fragments.filter(Boolean).forEach(fragment => {
    result = result.replace(fragment, ' ');
  });
  return result.replace(/\s*[|,;-]\s*/g, ' | ').replace(/\s+/g, ' ').trim();
}

function tidyParsedFieldV2(value) {
  return String(value || '')
    .replace(/\s+\|\s+/g, ' ')
    .replace(/^[\s|,;-]+|[\s|,;-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function looksLikeContactLineV2(line) {
  return /@|linkedin|github|https?:\/\/|www\.|(?:\+?\d[\d\s().-]{7,}\d)/i.test(line);
}

function parsePersonalDetailsV2(parsed, sections, fullText) {
  const headerText = sections.HEADER.join('\n');
  const searchableText = `${headerText}\n${fullText}`;
  const normalizedContactText = normalizeContactTextV2(searchableText);
  const email = extractEmailV2(searchableText, normalizedContactText);
  const phoneMatch = searchableText.match(/(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?){2,4}\d{2,5}\b/);
  const linkedinMatch = normalizedContactText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_%./-]+/i);
  const githubMatch = normalizedContactText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_.-]+/i);
  const labelledLinkedin = normalizedContactText.match(/\blinkedin(?:\s+profile|\s+url)?\s*:\s*([A-Za-z0-9_.%/-]+)/i);
  const labelledGithub = normalizedContactText.match(/\bgithub(?:\s+profile|\s+url)?\s*:\s*([A-Za-z0-9_.-]+)/i);

  if (email) parsed.personal.email = email;
  if (phoneMatch) parsed.personal.phone = phoneMatch[0].trim();
  if (linkedinMatch) parsed.personal.linkedinUrl = canonicalUrlV2(linkedinMatch[0]);
  if (githubMatch) parsed.personal.githubUrl = canonicalUrlV2(githubMatch[0]);
  if (!parsed.personal.linkedinUrl && labelledLinkedin) parsed.personal.linkedinUrl = buildProfileUrlV2('linkedin', labelledLinkedin[1]);
  if (!parsed.personal.githubUrl && labelledGithub) parsed.personal.githubUrl = buildProfileUrlV2('github', labelledGithub[1]);

  const headerCandidates = sections.HEADER
    .flatMap(line => line.split(/\s+[|]\s+| {2,}/))
    .map(cleanResumeLineV2)
    .filter(Boolean);

  const ignoreWords = /(resume|curriculum|vitae|portfolio|page|profile|applicant|candidate|email|phone|mobile|contact)/i;
  const nameCandidate = headerCandidates.find(line => {
    const words = line.split(/\s+/);
    return words.length >= 2
      && words.length <= 5
      && !looksLikeContactLineV2(line)
      && !ignoreWords.test(line)
      && !/\d/.test(line)
      && /^[A-Za-z][A-Za-z.' -]+$/.test(line);
  });
  if (nameCandidate) parsed.personal.name = nameCandidate;

  parsed.personal.location = extractLocationV2(headerCandidates.join(' | ')) || extractLocationV2(searchableText);
}

function assignEducationEntryV2(parsed, group) {
  const joined = group.join(' | ');
  const lower = joined.toLowerCase();
  const isIntermediate = /\b(class\s*xii|12th|twelfth|hsc|puc|pre-university|intermediate|junior college)\b/.test(lower);
  const isSchool = !isIntermediate && (/\b(class\s*x|10th|tenth|ssc|secondary|matriculation)\b/.test(lower) || /\bschool\b/.test(lower));
  const target = isSchool ? 'school' : isIntermediate ? 'intermediate' : 'graduation';
  const location = extractLocationV2(joined);
  const duration = extractDateRangeV2(joined);
  const cgpaMatch = joined.match(/\b(?:CGPA|GPA)\s*[:\-]?\s*([0-9.]+(?:\s*\/\s*10)?)/i) || joined.match(/\b([0-9.]+\s*\/\s*10)\b/);
  const percentageMatch = joined.match(/\b([0-9.]+\s*%)/);
  const scoreMatch = target === 'graduation' ? (cgpaMatch || percentageMatch) : (percentageMatch || cgpaMatch);
  const institutionLine = group.find(line => INSTITUTION_REGEX_V2.test(line)) || group[0] || '';
  const detailLine = group.find(line => /(b\.?e\.?|b\.?tech|bachelor|master|m\.?tech|m\.?s\.?|m\.?b\.?a\.?|degree|diploma|class\s*x|class\s*xii|12th|10th|cbse|icse|state board|hsc|ssc|puc)/i.test(line) && line !== institutionLine) || '';
  const cleanedInstitution = tidyParsedFieldV2(removeKnownFragmentsV2(institutionLine, [location, duration, scoreMatch && scoreMatch[0]]));
  const detail = tidyParsedFieldV2(removeKnownFragmentsV2(detailLine || joined, [cleanedInstitution, location, duration, scoreMatch && scoreMatch[0]]));

  if (target === 'school') {
    parsed.education.school.schoolName = cleanedInstitution;
    parsed.education.school.location = location;
    parsed.education.school.year = duration;
    parsed.education.school.percentage = scoreMatch ? scoreMatch[1] : '';
    parsed.education.school.board = detail;
  } else if (target === 'intermediate') {
    parsed.education.intermediate.collegeName = cleanedInstitution;
    parsed.education.intermediate.location = location;
    parsed.education.intermediate.year = duration;
    parsed.education.intermediate.percentage = scoreMatch ? scoreMatch[1] : '';
    parsed.education.intermediate.board = detail;
  } else {
    parsed.education.graduation.collegeName = cleanedInstitution;
    parsed.education.graduation.location = location;
    parsed.education.graduation.duration = duration;
    parsed.education.graduation.cgpa = scoreMatch ? scoreMatch[1] : '';
    parsed.education.graduation.degree = detail;
  }
}

function parseEducationV2(parsed, lines) {
  const groups = [];
  let current = [];

  lines.forEach(line => {
    const startsEntry = INSTITUTION_REGEX_V2.test(line);
    if (startsEntry && current.length > 0) {
      groups.push(current);
      current = [];
    }
    current.push(line);
  });
  if (current.length > 0) groups.push(current);

  groups.forEach(group => assignEducationEntryV2(parsed, group));
}

function parseExperienceHeaderV2(lines) {
  const originalParts = lines.map(tidyParsedFieldV2).filter(Boolean);
  const joined = originalParts.join(' | ');
  const duration = extractDateRangeV2(joined);
  const location = extractLocationV2(joined);
  const cleaned = removeKnownFragmentsV2(joined, [duration, location]);
  const parts = cleaned.split(/\s+\|\s+|\s+-\s+|\s+,\s+/).map(tidyParsedFieldV2).filter(Boolean);
  let role = '';
  let company = '';
  const atMatch = cleaned.match(/^(.+?)\s+at\s+(.+)$/i);

  if (atMatch) {
    role = tidyParsedFieldV2(atMatch[1]);
    company = tidyParsedFieldV2(atMatch[2]);
  } else {
    const companyLine = originalParts.find(part => COMPANY_REGEX_V2.test(part));
    const roleLine = originalParts.find(part => ROLE_REGEX_V2.test(part) && part !== companyLine && !COMPANY_REGEX_V2.test(part));
    if (companyLine || roleLine) {
      company = tidyParsedFieldV2(companyLine || parts.find(part => part !== roleLine) || '');
      role = tidyParsedFieldV2(roleLine || parts.find(part => part !== company) || '');
      return { company, role, location, duration };
    }

    const rolePart = parts.find(part => ROLE_REGEX_V2.test(part));
    if (rolePart) {
      role = tidyParsedFieldV2(rolePart);
      company = tidyParsedFieldV2(parts.find(part => part !== rolePart) || '');
    } else {
      company = tidyParsedFieldV2(parts[0] || '');
      role = tidyParsedFieldV2(parts[1] || '');
    }
  }

  return { company, role, location, duration };
}

function parseEntrySectionV2(lines, type) {
  const entries = [];
  let current = null;

  function ensureCurrent() {
    if (!current) current = { headerLines: [], bullets: [] };
    return current;
  }

  function commitCurrent() {
    if (!current) return;
    if (current.headerLines.length || current.bullets.length) entries.push(current);
    current = null;
  }

  lines.forEach(rawLine => {
    const line = cleanResumeLineV2(rawLine);
    if (!line) return;

    if (isBulletLineV2(rawLine)) {
      ensureCurrent().bullets.push(stripBulletV2(rawLine));
      return;
    }

    const startsNewExperience = type === 'experience' && current && current.bullets.length > 0 && (DATE_RANGE_REGEX_V2.test(line) || ROLE_REGEX_V2.test(line));
    const startsNewProject = type === 'project' && current && current.bullets.length > 0 && !/^(tech|technologies|tools|built with|using)\s*:/i.test(line);

    if (startsNewExperience || startsNewProject) commitCurrent();
    ensureCurrent().headerLines.push(line);
  });
  commitCurrent();

  return entries;
}

function parseExperienceV2(parsed, lines) {
  const normalizedLines = [];
  let readingResponsibilities = false;
  let seenExperienceDate = false;
  let headerLineCount = 0;

  lines.forEach(rawLine => {
    const line = stripBulletV2(rawLine);
    if (!line) return;

    const responsibilityLine = line.match(/^(?:responsibilities|responsibility|key responsibilities|achievements|accomplishments|work done)\s*:\s*(.*)$/i);
    if (responsibilityLine) {
      splitFeatureTextV2(responsibilityLine[1]).forEach(item => normalizedLines.push(`- ${item}`));
      readingResponsibilities = true;
      return;
    }

    if (!readingResponsibilities && DATE_RANGE_REGEX_V2.test(line)) {
      seenExperienceDate = true;
      normalizedLines.push(rawLine);
      return;
    }

    if (!readingResponsibilities && !seenExperienceDate && !isBulletLineV2(rawLine)) {
      headerLineCount += 1;
      normalizedLines.push(rawLine);
      if (headerLineCount >= 4 && (extractLocationV2(normalizedLines.join(' | ')) || normalizedLines.some(item => ROLE_REGEX_V2.test(item)))) {
        seenExperienceDate = true;
      }
      return;
    }

    if (!readingResponsibilities && seenExperienceDate && !isBulletLineV2(rawLine)) {
      const looksLikeNewExperience = (COMPANY_REGEX_V2.test(line) || ROLE_REGEX_V2.test(line)) && !/^(performed|handled|assisted|supported|developed|built|created|implemented|managed|analyzed|cleaned|processed|worked|collaborated|improved|optimized)\b/i.test(line);
      if (!looksLikeNewExperience) {
        normalizedLines.push(`- ${line}`);
        return;
      }
      seenExperienceDate = false;
      headerLineCount = 1;
    }

    const looksLikeNextRole = !isBulletLineV2(rawLine) && readingResponsibilities && (DATE_RANGE_REGEX_V2.test(line) || ROLE_REGEX_V2.test(line));
    if (readingResponsibilities && !looksLikeNextRole && !isBulletLineV2(rawLine)) {
      normalizedLines.push(`- ${line}`);
      return;
    }

    if (looksLikeNextRole) readingResponsibilities = false;
    normalizedLines.push(rawLine);
  });

  parseEntrySectionV2(normalizedLines, 'experience').forEach(entry => {
    const header = parseExperienceHeaderV2(entry.headerLines);
    const bullets = entry.bullets.map(tidyParsedFieldV2).filter(Boolean);
    if (!header.company && !header.role && bullets.length === 0) return;
    parsed.experience.push({
      company: header.company,
      role: header.role,
      location: header.location,
      duration: header.duration,
      bullets
    });
  });
}

function splitFeatureTextV2(text) {
  return String(text || '')
    .split(/\s*(?:;|\u2022|\n|\s+-\s+)\s*/)
    .map(cleanResumeLineV2)
    .filter(feature => feature.length > 2);
}

function isProjectDetailLabelV2(line) {
  return /^(?:key features?|features?|highlights?|responsibilities|technologies used|technologies|tech stack|tech|tools|built with|using)\s*:?\s*$/i.test(cleanResumeLineV2(line));
}

function inferProjectTechV2(project) {
  const text = [project.title, project.description, project.techUsed, ...(project.bullets || [])].join(' ');
  const found = [];
  const knownTech = [
    ['Machine Learning', /\bmachine learning\b/i],
    ['Deep Learning', /\bdeep learning\b/i],
    ['Artificial Intelligence', /\bartificial intelligence|\bAI\b/i],
    ['Data Science', /\bdata science\b/i],
    ['Python', /\bpython\b/i],
    ['JavaScript', /\bjavascript\b/i],
    ['TypeScript', /\btypescript\b/i],
    ['Java', /\bjava\b/i],
    ['React.js', /\breact(?:\.js)?\b/i],
    ['Node.js', /\bnode(?:\.js)?\b/i],
    ['Express.js', /\bexpress(?:\.js)?\b/i],
    ['MongoDB', /\bmongodb\b/i],
    ['MySQL', /\bmysql\b/i],
    ['PostgreSQL', /\bpostgresql\b/i],
    ['SQL', /\bsql\b/i],
    ['HTML', /\bhtml\b/i],
    ['CSS', /\bcss\b/i],
    ['Tailwind CSS', /\btailwind(?: css)?\b/i],
    ['Flask', /\bflask\b/i],
    ['Django', /\bdjango\b/i],
    ['TensorFlow', /\btensorflow\b/i],
    ['PyTorch', /\bpytorch\b/i],
    ['Scikit-learn', /\bscikit[- ]learn|sklearn\b/i],
    ['Pandas', /\bpandas\b/i],
    ['NumPy', /\bnumpy\b/i],
    ['AWS', /\baws\b/i],
    ['Docker', /\bdocker\b/i],
    ['Firebase', /\bfirebase\b/i]
  ];

  knownTech.forEach(([label, regex]) => {
    if (regex.test(text) && !found.includes(label)) found.push(label);
  });

  const usingMatch = text.match(/\busing\s+([A-Z][A-Za-z0-9 .+#-]{2,60}?)(?:\s+(?:algorithms?|models?|frameworks?|libraries?|technology|technologies|to|for|and)\b|[,.]|$)/i);
  if (usingMatch) {
    const inferred = tidyParsedFieldV2(usingMatch[1]);
    if (inferred && inferred.length <= 40 && !found.some(item => item.toLowerCase() === inferred.toLowerCase())) {
      found.unshift(inferred);
    }
  }

  return found.join(', ');
}

function parseProjectsV2(parsed, lines) {
  let current = null;
  let readingFeatures = false;

  function ensureProject() {
    if (!current) {
      current = { title: '', description: '', techUsed: '', bullets: [] };
    }
    return current;
  }

  function commitProject() {
    if (!current) return;
    if (current.title || current.description || current.techUsed || current.bullets.length) {
      if (!current.description && current.bullets.length) current.description = current.bullets[0];
      if (!current.techUsed) current.techUsed = inferProjectTechV2(current);
      parsed.projects.push(current);
    }
    current = null;
    readingFeatures = false;
  }

  lines.forEach(rawLine => {
    const line = stripBulletV2(rawLine);
    if (!line) return;

    const techLine = line.match(/^(?:technologies used|technologies|tech stack|tech|tools|built with|using)\s*:\s*(.+)$/i);
    if (techLine) {
      const project = ensureProject();
      project.techUsed = tidyParsedFieldV2(techLine[1]);
      readingFeatures = false;
      return;
    }

    const featuresLine = line.match(/^(?:key features|features|highlights|responsibilities)\s*:\s*(.*)$/i);
    if (featuresLine) {
      const project = ensureProject();
      project.bullets.push(...splitFeatureTextV2(featuresLine[1]));
      readingFeatures = true;
      return;
    }

    if (isBulletLineV2(rawLine)) {
      ensureProject().bullets.push(line);
      return;
    }

    const techParen = line.match(/\(([^)]*(?:react|node|python|java|javascript|typescript|mongodb|sql|html|css|aws|docker|firebase|django|flask|express|next|postgresql|mysql|tailwind|spring)[^)]*)\)/i);
    const looksLikeProjectTitle = Boolean(techParen);

    if (readingFeatures && current && !looksLikeProjectTitle) {
      current.bullets.push(line);
      return;
    }

    const looksLikeNewProject = !current
      || (current.title && (current.techUsed || current.bullets.length > 0 || techParen));

    if (looksLikeNewProject) {
      if (current) commitProject();
      const project = ensureProject();
      project.techUsed = techParen ? tidyParsedFieldV2(techParen[1]) : '';
      project.title = cleanResumeLineV2(line.replace(/\([^)]*\)/g, ''));
      readingFeatures = false;
      return;
    }

    if (!current.title) {
      current.title = cleanResumeLineV2(line.replace(/\([^)]*\)/g, ''));
      current.techUsed = techParen ? tidyParsedFieldV2(techParen[1]) : current.techUsed;
    } else if (!current.description) {
      current.description = line;
    } else {
      current.bullets.push(line);
    }
  });

  commitProject();
}

function parseSkillsV2(parsed, lines, fullText) {
  const looseSkills = [];

  lines.forEach(rawLine => {
    const line = stripBulletV2(rawLine);
    const labelled = line.match(/^([^:]{2,45}):\s*(.+)$/);
    const label = labelled ? cleanResumeLineV2(labelled[1]) : '';
    const list = labelled ? cleanResumeLineV2(labelled[2]) : '';

    if (!line || sectionFromLineV2(line) || isProjectDetailLabelV2(line)) {
      return;
    }

    if (labelled && !sectionFromLineV2(label) && !isProjectDetailLabelV2(label) && !sectionFromLineV2(list) && !isProjectDetailLabelV2(list)) {
      parsed.skills.push({ category: cleanResumeLineV2(labelled[1]), list: cleanResumeLineV2(labelled[2]) });
    } else if (!labelled && (line.includes(',') || /javascript|typescript|python|java|react|node|sql|aws|docker|git|html|css/i.test(line))) {
      looseSkills.push(line);
    }
  });

  if (looseSkills.length) {
    parsed.skills.push({ category: 'Skills', list: looseSkills.join(', ').replace(/\s*,\s*/g, ', ') });
  }

  if (parsed.skills.length === 0) {
    const knownSkillMatch = fullText.match(/\b(JavaScript|TypeScript|Python|Java|C\+\+|React|Angular|Vue|Node\.?js|Express|MongoDB|MySQL|PostgreSQL|AWS|Azure|Docker|Kubernetes|Git|HTML|CSS|Tailwind|Django|Flask|Spring Boot)\b(?:[,; ]+\b(JavaScript|TypeScript|Python|Java|C\+\+|React|Angular|Vue|Node\.?js|Express|MongoDB|MySQL|PostgreSQL|AWS|Azure|Docker|Kubernetes|Git|HTML|CSS|Tailwind|Django|Flask|Spring Boot)\b)+/i);
    if (knownSkillMatch) parsed.skills.push({ category: 'Skills', list: knownSkillMatch[0].replace(/\s+/g, ' ') });
  }
}

function parseCertificationsV2(parsed, lines) {
  lines.forEach(line => {
    const cleaned = stripBulletV2(line);
    if (cleaned.length > 3) parsed.certifications.push({ name: cleaned });
  });
}

function parseResumeText(text) {
  const normalizedText = normalizeResumeTextV2(text);
  if (!normalizedText) return;

  const rawLines = normalizedText.split(/\n/).map(line => line.trim()).filter(Boolean);
  const sections = splitResumeSectionsV2(rawLines);
  const fullText = rawLines.join('\n');
  const parsed = JSON.parse(JSON.stringify(EMPTY_DATA));

  parsePersonalDetailsV2(parsed, sections, fullText);

  if (sections.SUMMARY.length > 0) {
    parsed.summary = sections.SUMMARY.map(stripBulletV2).join(' ').trim();
  }

  parseEducationV2(parsed, sections.EDUCATION);
  parseExperienceV2(parsed, sections.EXPERIENCE);
  parseProjectsV2(parsed, sections.PROJECTS);
  parseSkillsV2(parsed, sections.SKILLS, fullText);
  parseCertificationsV2(parsed, sections.CERTIFICATIONS);

  resumeData = parsed;
  saveState();
  populateFormFromState();
  updatePreview();

  alert("Resume parsed and the preview has been updated. Review the auto-filled fields and edit anything the source format could not expose cleanly.");
}


// Load App on startup
window.onload = init;
