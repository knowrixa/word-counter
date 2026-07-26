// Application State & Configuration
const DOM = {
  input: document.getElementById('text-input'),
  themeToggle: document.getElementById('theme-toggle'),
  saveStatus: document.getElementById('save-status'),
  stats: {
    words: document.getElementById('stat-words'),
    chars: document.getElementById('stat-chars'),
    sentences: document.getElementById('stat-sentences'),
    paragraphs: document.getElementById('stat-paragraphs'),
    readTime: document.getElementById('stat-read-time'),
    speakTime: document.getElementById('stat-speak-time'),
  },
  limits: {
    twitter: { val: document.getElementById('limit-twitter-val'), bar: document.getElementById('limit-twitter-bar'), max: 280 },
    google: { val: document.getElementById('limit-google-val'), bar: document.getElementById('limit-google-bar'), max: 160 },
    linkedin: { val: document.getElementById('limit-linkedin-val'), bar: document.getElementById('limit-linkedin-bar'), max: 3000 },
  },
  densityContainer: document.getElementById('density-container')
};

const STOP_WORDS = new Set(['the','be','to','of','and','a','in','that','have','i','it','for','not','on','with','he','as','you','do','at','this','but','his','by','from','they','we','say','her','she','or','an','will','my','one','all','would','there','their','what','so','up','out','if','about','who','get','which','go','me','when','make','can','like','time','no','just','him','know','take','people','into','year','your','good','some','could','them','see','other','than','then','now','look','only','come','its','over','think','also','back','after','use','two','how','our','work','first','well','way','even','new','want','because','any','these','give','day','most','us']);

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  loadTheme();
  loadSavedText();
  analyzeContent();

  // Event Listeners
  DOM.input.addEventListener('input', debounce(() => {
    analyzeContent();
    saveText();
  }, 150));

  DOM.themeToggle.addEventListener('click', toggleTheme);
});

// Core Analytics Engine
function analyzeContent() {
  const text = DOM.input.value;
  const trimmed = text.trim();

  // 1. Basic Metrics
  const wordsArray = trimmed ? trimmed.match(/\S+/g) || [] : [];
  const wordCount = wordsArray.length;
  const charCount = text.length;
  const sentenceCount = trimmed ? (trimmed.match(/[^.!?]+[.!?]+/g) || []).length || (trimmed.length > 0 ? 1 : 0) : 0;
  const paragraphCount = trimmed ? trimmed.split(/\n+/).filter(p => p.trim().length > 0).length : 0;

  // 2. Time Estimations
  const readMinutes = Math.ceil(wordCount / 200);
  const speakMinutes = Math.ceil(wordCount / 130);

  // Update UI Stats
  DOM.stats.words.textContent = wordCount.toLocaleString();
  DOM.stats.chars.textContent = charCount.toLocaleString();
  DOM.stats.sentences.textContent = sentenceCount.toLocaleString();
  DOM.stats.paragraphs.textContent = paragraphCount.toLocaleString();
  DOM.stats.readTime.textContent = wordCount > 0 ? `${readMinutes}m` : '0m';
  DOM.stats.speakTime.textContent = wordCount > 0 ? `${speakMinutes}m` : '0m';

  // Update Limits & Density
  updateLimits(charCount);
  calculateDensity(wordsArray, wordCount);
}

// Platform Limit Checkers
function updateLimits(charCount) {
  Object.keys(DOM.limits).forEach(key => {
    const item = DOM.limits[key];
    const percentage = Math.min((charCount / item.max) * 100, 100);
    
    item.val.textContent = `${charCount.toLocaleString()} / ${item.max}`;
    item.bar.style.width = `${percentage}%`;

    // Reset Classes
    item.bar.className = 'progress-fill';
    if (charCount > item.max) {
      item.bar.classList.add('danger');
      item.val.style.color = 'var(--danger)';
    } else if (percentage >= 80) {
      item.bar.classList.add('warning');
      item.val.style.color = 'var(--warning)';
    } else {
      item.val.style.color = 'var(--text-muted)';
    }
  });
}

// Keyword Density Analyzer
function calculateDensity(wordsArray, totalWords) {
  if (totalWords === 0) {
    DOM.densityContainer.innerHTML = '<p class="empty-state">Enter text to generate real-time keyword density distributions.</p>';
    return;
  }

  const freq = {};
  wordsArray.forEach(word => {
    const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (clean.length > 2 && !STOP_WORDS.has(clean)) {
      freq[clean] = (freq[clean] || 0) + 1;
    }
  });

  const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 5);

  if (sorted.length === 0) {
    DOM.densityContainer.innerHTML = '<p class="empty-state">No significant keywords identified yet.</p>';
    return;
  }

  const maxCount = sorted[0][1];
  let html = '<div class="density-list">';
  
  sorted.forEach(([word, count]) => {
    const percent = ((count / totalWords) * 100).toFixed(1);
    const barWidth = (count / maxCount) * 100;
    html += `
      <div class="density-row">
        <span class="density-word" title="${word}">${word}</span>
        <div class="density-bar-wrap">
          <div class="density-bar" style="width: ${barWidth}%"></div>
        </div>
        <span class="density-stat">${count} (${percent}%)</span>
      </div>
    `;
  });
  
  html += '</div>';
  DOM.densityContainer.innerHTML = html;
}

// Text Transformations & Cleaning
function transformText(type) {
  if (!DOM.input.value) return;
  let text = DOM.input.value;

  if (type === 'upper') text = text.toUpperCase();
  if (type === 'lower') text = text.toLowerCase();
  if (type === 'title') {
    text = text.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  }
  if (type === 'sentence') {
    text = text.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, c => c.toUpperCase());
  }

  DOM.input.value = text;
  analyzeContent();
  saveText();
}

function cleanText(type) {
  if (!DOM.input.value) return;
  let text = DOM.input.value;

  if (type === 'spaces') text = text.replace(/[ \t]+/g, ' ').trim();
  if (type === 'lines') text = text.replace(/\n+/g, '\n').trim();

  DOM.input.value = text;
  analyzeContent();
  saveText();
}

// Exporting & Actions
function exportFile(format) {
  const text = DOM.input.value;
  if (!text.trim()) {
    alert('Cannot export an empty document.');
    return;
  }

  let content = text;
  let filename = `lexicon-export-${new Date().toISOString().slice(0,10)}.${format}`;
  let mimeType = 'text/plain;charset=utf-8';

  if (format === 'json') {
    const stats = {
      timestamp: new Date().toISOString(),
      metrics: {
        words: DOM.stats.words.textContent,
        characters: DOM.stats.chars.textContent,
        sentences: DOM.stats.sentences.textContent,
        paragraphs: DOM.stats.paragraphs.textContent,
      },
      content: text
    };
    content = JSON.stringify(stats, null, 2);
    mimeType = 'application/json;charset=utf-8';
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function copyToClipboard() {
  if (!DOM.input.value) return;
  navigator.clipboard.writeText(DOM.input.value).then(() => {
    alert('Document copied to clipboard!');
  });
}

function clearText() {
  if (confirm('Are you sure you want to clear your document?')) {
    DOM.input.value = '';
    analyzeContent();
    saveText();
  }
}

// Theme & Storage Management
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const target = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', target);
  DOM.themeToggle.textContent = target === 'dark' ? '☀️' : '🌙';
  localStorage.setItem('lexicon_theme', target);
}

function loadTheme() {
  const saved = localStorage.getItem('lexicon_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  DOM.themeToggle.textContent = saved === 'dark' ? '☀️' : '🌙';
}

function saveText() {
  localStorage.setItem('lexicon_saved_text', DOM.input.value);
  showSaveStatus();
}

function loadSavedText() {
  const saved = localStorage.getItem('lexicon_saved_text');
  if (saved) {
    DOM.input.value = saved;
  }
}

function showSaveStatus() {
  DOM.saveStatus.classList.add('visible');
  clearTimeout(window.saveTimer);
  window.saveTimer = setTimeout(() => {
    DOM.saveStatus.classList.remove('visible');
  }, 2000);
}

// Utility: Debounce for performance optimization
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}
