// State variables
let allReleases = [];
let currentFilter = 'all';
let selectedNote = null;

// Progress circle variables
const circle = document.querySelector('.progress-ring__circle');
const radius = circle.r.baseVal.value;
const circumference = radius * 2 * Math.PI;

circle.style.strokeDasharray = `${circumference} ${circumference}`;
circle.style.strokeDashoffset = circumference;

// Elements
const btnRefresh = document.getElementById('btn-refresh');
const feedContainer = document.getElementById('feed-container');
const loadingState = document.getElementById('loading-state');
const emptyState = document.getElementById('empty-state');
const btnEmptyRetry = document.getElementById('btn-empty-retry');
const filterChips = document.querySelectorAll('.chip');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const btnCloseModal = document.getElementById('btn-close-modal');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCountText = document.getElementById('char-count-text');
const btnShareTweet = document.getElementById('btn-share-tweet');
const previewBadge = document.getElementById('preview-badge');
const previewDate = document.getElementById('preview-date');
const previewOriginalText = document.getElementById('preview-original-text');
const charCounterContainer = document.querySelector('.char-counter');

// Toast Element
const toast = document.getElementById('toast');

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

btnRefresh.addEventListener('click', () => {
    fetchReleases(true);
});

btnEmptyRetry.addEventListener('click', () => {
    fetchReleases(true);
});

btnCloseModal.addEventListener('click', closeModal);
tweetModal.addEventListener('click', (e) => {
    if (e.target === tweetModal) closeModal();
});

tweetTextarea.addEventListener('input', updateCharCount);

btnShareTweet.addEventListener('click', () => {
    const tweetText = tweetTextarea.value.trim();
    if (!tweetText) return;
    
    const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    window.open(xUrl, '_blank', 'noopener,noreferrer');
    closeModal();
});

// Setup filters
filterChips.forEach(chip => {
    chip.addEventListener('click', (e) => {
        // Toggle active class
        filterChips.forEach(c => c.classList.remove('active'));
        const targetChip = e.currentTarget;
        targetChip.classList.add('active');
        
        currentFilter = targetChip.dataset.filter;
        renderFeed();
    });
});

// Functions
function initApp() {
    fetchReleases(false);
}

async function fetchReleases(forceRefresh = false) {
    // Show loading state
    setLoading(true);
    
    try {
        const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success && result.notes.length > 0) {
            allReleases = result.notes;
            updateFilterCounts();
            renderFeed();
            setLoading(false);
            if (forceRefresh) {
                showToast("Feed refreshed successfully!");
            }
        } else {
            throw new Error(result.error || "No release notes available.");
        }
    } catch (error) {
        console.error("Error fetching release notes:", error);
        setLoading(false);
        showEmptyState(true);
        showToast("Failed to fetch release notes.");
    }
}

function setLoading(isLoading) {
    if (isLoading) {
        btnRefresh.classList.add('spinning');
        btnRefresh.disabled = true;
        
        feedContainer.classList.add('hidden');
        emptyState.classList.add('hidden');
        loadingState.classList.remove('hidden');
    } else {
        btnRefresh.classList.remove('spinning');
        btnRefresh.disabled = false;
        
        loadingState.classList.add('hidden');
    }
}

function showEmptyState(show) {
    if (show) {
        feedContainer.classList.add('hidden');
        loadingState.classList.add('hidden');
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
    }
}

function getMappedCategory(category) {
    const cat = category.toLowerCase();
    if (cat.includes('feature')) return 'Feature';
    if (cat.includes('announcement')) return 'Announcement';
    if (cat.includes('issue') || cat.includes('fix') || cat.includes('deprecated')) return 'Issue';
    return 'Other';
}

function updateFilterCounts() {
    let counts = {
        all: allReleases.length,
        Feature: 0,
        Announcement: 0,
        Issue: 0,
        Other: 0
    };
    
    allReleases.forEach(note => {
        const mappedCat = getMappedCategory(note.category);
        counts[mappedCat]++;
    });
    
    document.querySelector('.count-all').textContent = counts.all;
    document.querySelector('.count-feature').textContent = counts.Feature;
    document.querySelector('.count-announcement').textContent = counts.Announcement;
    document.querySelector('.count-issue').textContent = counts.Issue;
    document.querySelector('.count-other').textContent = counts.Other;
}

function renderFeed() {
    feedContainer.innerHTML = '';
    
    const filteredNotes = allReleases.filter(note => {
        if (currentFilter === 'all') return true;
        return getMappedCategory(note.category) === currentFilter;
    });
    
    if (filteredNotes.length === 0) {
        showEmptyState(true);
        return;
    }
    
    showEmptyState(false);
    feedContainer.classList.remove('hidden');
    
    filteredNotes.forEach(note => {
        const card = createCardElement(note);
        feedContainer.appendChild(card);
    });
}

function createCardElement(note) {
    const card = document.createElement('div');
    card.className = 'note-card';
    card.dataset.id = note.id;
    
    const mappedCat = getMappedCategory(note.category);
    const badgeClass = `badge-${mappedCat.toLowerCase()}`;
    
    card.innerHTML = `
        <div class="card-header">
            <span class="card-badge ${badgeClass}">${note.category}</span>
            <span class="card-date">${note.date}</span>
        </div>
        <div class="card-body">
            ${note.html}
        </div>
        <div class="card-actions">
            <button class="btn-action btn-copy" title="Copy link to clipboard">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                <span>Copy Link</span>
            </button>
            <a href="${note.link}" target="_blank" rel="noopener" class="btn-action btn-read" title="Read on Google Cloud documentation">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                    <polyline points="15 3 21 3 21 9"></polyline>
                    <line x1="10" y1="14" x2="21" y2="3"></line>
                </svg>
                <span>Docs</span>
            </a>
            <button class="btn-action btn-tweet" title="Compose a Tweet about this update">
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
                <span>Tweet</span>
            </button>
        </div>
    `;
    
    // Add copy listener
    card.querySelector('.btn-copy').addEventListener('click', () => {
        copyToClipboard(note.link);
    });
    
    // Add tweet listener
    card.querySelector('.btn-tweet').addEventListener('click', () => {
        openTweetModal(note);
    });
    
    return card;
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast("Link copied to clipboard!");
    }).catch(err => {
        console.error("Failed to copy link: ", err);
        showToast("Failed to copy link.");
    });
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.remove('hidden');
    toast.classList.add('visible');
    
    setTimeout(() => {
        toast.classList.remove('visible');
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 300);
    }, 2500);
}

// Modal logic
function openTweetModal(note) {
    selectedNote = note;
    
    // Pre-populate details
    const mappedCat = getMappedCategory(note.category);
    previewBadge.textContent = note.category;
    previewBadge.className = `preview-badge badge-${mappedCat.toLowerCase()}`;
    previewDate.textContent = note.date;
    previewOriginalText.textContent = note.text;
    
    // Auto-draft tweet
    // Limit note text to leave room for URL, Date and hashtags
    let cleanText = note.text;
    if (cleanText.length > 150) {
        cleanText = cleanText.substring(0, 147) + '...';
    }
    
    // Draft template
    const draftText = `BigQuery Update [${note.date}]: ${cleanText}\n\nRead more: ${note.link} #BigQuery #GoogleCloud`;
    
    tweetTextarea.value = draftText;
    updateCharCount();
    
    // Show Modal
    tweetModal.classList.remove('hidden');
    tweetTextarea.focus();
}

function closeModal() {
    tweetModal.classList.add('hidden');
    selectedNote = null;
}

// X/Twitter link representation (links count as 23 characters)
function getTweetLength(text) {
    const urlRegex = /https?:\/\/[^\s]+/g;
    const textWithoutUrls = text.replace(urlRegex, "");
    const urls = text.match(urlRegex) || [];
    return textWithoutUrls.length + (urls.length * 23);
}

function updateCharCount() {
    const text = tweetTextarea.value;
    const length = getTweetLength(text);
    const maxChars = 280;
    const charsRemaining = maxChars - length;
    
    charCountText.textContent = charsRemaining;
    
    // Calculate progress ratio
    const ratio = Math.min(length / maxChars, 1);
    const strokeDashoffset = circumference - (ratio * circumference);
    circle.style.strokeDashoffset = strokeDashoffset;
    
    // Classes for color indicators
    charCounterContainer.classList.remove('char-warning', 'char-danger');
    
    if (charsRemaining <= 0) {
        charCounterContainer.classList.add('char-danger');
        btnShareTweet.disabled = true;
    } else if (charsRemaining <= 40) {
        charCounterContainer.classList.add('char-warning');
        btnShareTweet.disabled = false;
    } else {
        btnShareTweet.disabled = false;
    }
    
    if (length === 0) {
        btnShareTweet.disabled = true;
    }
}
