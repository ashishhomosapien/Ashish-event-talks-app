document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const refreshBtn = document.getElementById('refreshBtn');
    const refreshIcon = document.getElementById('refreshIcon');
    const loader = document.getElementById('loader');
    const errorState = document.getElementById('errorState');
    const errorMessage = document.getElementById('errorMessage');
    const retryBtn = document.getElementById('retryBtn');
    const feedSection = document.getElementById('feedSection');
    const feedTimeline = document.getElementById('feedTimeline');
    const filterChips = document.querySelectorAll('.chip');
    
    // Tweet Drawer Elements
    const tweetDrawer = document.getElementById('tweetDrawer');
    const closeDrawerBtn = document.getElementById('closeDrawerBtn');
    const previewBadge = document.getElementById('previewBadge');
    const previewDate = document.getElementById('previewDate');
    const previewBody = document.getElementById('previewBody');
    const tweetTextArea = document.getElementById('tweetTextArea');
    const charCount = document.getElementById('charCount');
    const progressRing = document.getElementById('progressRing');
    const xPreviewText = document.getElementById('xPreviewText');
    const xPreviewDate = document.getElementById('xPreviewDate');
    const xPreviewTime = document.getElementById('xPreviewTime');
    const tweetSubmitBtn = document.getElementById('tweetSubmitBtn');

    // Global state
    let releaseNotesData = [];
    let activeFilter = 'all';
    let selectedUpdate = null;

    // Progress Ring configurations
    const strokeCircumference = 2 * Math.PI * 9; // radius = 9
    progressRing.style.strokeDasharray = strokeCircumference;

    // Initialize Drawer as collapsed
    tweetDrawer.classList.add('collapsed');

    // API fetching function
    async function fetchReleaseNotes() {
        showLoader();
        try {
            const response = await fetch('/api/release-notes');
            const result = await response.json();
            if (result.success) {
                releaseNotesData = result.data;
                renderFeed();
                showFeed();
            } else {
                showError(result.error || 'Server error while parsing release notes.');
            }
        } catch (error) {
            showError('Network error. Failed to reach the Flask server.');
        } finally {
            hideRefreshSpinning();
        }
    }

    // UI State Helpers
    function showLoader() {
        loader.classList.remove('hide');
        errorState.classList.add('hide');
        feedSection.classList.add('hide');
        refreshIcon.classList.add('spin');
        refreshBtn.disabled = true;
    }

    function showFeed() {
        loader.classList.add('hide');
        errorState.classList.add('hide');
        feedSection.classList.remove('hide');
        refreshBtn.disabled = false;
    }

    function showError(msg) {
        loader.classList.add('hide');
        errorState.classList.remove('hide');
        feedSection.classList.add('hide');
        errorMessage.textContent = msg;
        refreshBtn.disabled = false;
    }

    function hideRefreshSpinning() {
        refreshIcon.classList.remove('spin');
    }

    // Render Timeline & Cards
    function renderFeed() {
        feedTimeline.innerHTML = '';
        
        let hasVisibleUpdates = false;

        releaseNotesData.forEach(day => {
            // Filter updates within the day
            const filteredUpdates = day.updates.filter(update => {
                return activeFilter === 'all' || update.category.toLowerCase() === activeFilter.toLowerCase();
            });

            if (filteredUpdates.length > 0) {
                hasVisibleUpdates = true;
                
                const dayGroup = document.createElement('div');
                dayGroup.className = 'day-group';
                
                // Day node (Timeline Dot)
                const dayNode = document.createElement('div');
                dayNode.className = 'day-node';
                dayGroup.appendChild(dayNode);

                // Day header
                const dayHeader = document.createElement('div');
                dayHeader.className = 'day-header';
                
                const formattedDate = day.date;
                dayHeader.innerHTML = `
                    <div class="day-date">
                        ${formattedDate} 
                        <span>(${filteredUpdates.length} update${filteredUpdates.length > 1 ? 's' : ''})</span>
                    </div>
                `;
                dayGroup.appendChild(dayHeader);

                // Updates Grid
                const grid = document.createElement('div');
                grid.className = 'updates-grid';

                filteredUpdates.forEach(update => {
                    const card = document.createElement('div');
                    card.className = `update-card ${selectedUpdate && selectedUpdate.id === update.id ? 'selected' : ''}`;
                    card.id = `card-${update.id}`;
                    
                    // Category Badge Style
                    const catClass = `badge-${update.category.toLowerCase()}`;

                    card.innerHTML = `
                        <div class="card-top">
                            <span class="category-badge ${catClass}">${update.category}</span>
                        </div>
                        <div class="card-body">
                            ${update.html}
                        </div>
                        <div class="card-footer">
                            <button class="card-copy-btn" data-text="${update.text.replace(/"/g, '&quot;')}" data-category="${update.category}" data-date="${formattedDate}">
                                <i class="fa-regular fa-copy"></i> Copy Note
                            </button>
                            <button class="card-tweet-btn ${selectedUpdate && selectedUpdate.id === update.id ? 'selected' : ''}" data-date="${formattedDate}">
                                <i class="fa-brands fa-x-twitter"></i> Select to Tweet
                            </button>
                        </div>
                    `;

                    // Handle card click and tweet selection
                    const selectBtn = card.querySelector('.card-tweet-btn');
                    selectBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        selectUpdateForTweet(update, formattedDate);
                    });

                    // Handle copy to clipboard click
                    const copyBtn = card.querySelector('.card-copy-btn');
                    copyBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const date = copyBtn.getAttribute('data-date');
                        const category = copyBtn.getAttribute('data-category');
                        const text = copyBtn.getAttribute('data-text');
                        const copyPayload = `BigQuery ${category} Update (${date})\n\n${text}\n\nSource: https://docs.google.com/bigquery/docs/release-notes`;
                        
                        navigator.clipboard.writeText(copyPayload).then(() => {
                            const originalHTML = copyBtn.innerHTML;
                            copyBtn.innerHTML = `<i class="fa-solid fa-check"></i> Copied!`;
                            copyBtn.classList.add('copied');
                            setTimeout(() => {
                                copyBtn.innerHTML = originalHTML;
                                copyBtn.classList.remove('copied');
                            }, 2000);
                        });
                    });

                    grid.appendChild(card);
                });

                dayGroup.appendChild(grid);
                feedTimeline.appendChild(dayGroup);
            }
        });

        if (!hasVisibleUpdates) {
            feedTimeline.innerHTML = `
                <div class="loader-container">
                    <i class="fa-solid fa-folder-open" style="font-size: 3rem; color: var(--text-muted);"></i>
                    <p>No release notes found matching "${activeFilter}" filter.</p>
                </div>
            `;
        }
    }

    // Select Update for Tweet
    function selectUpdateForTweet(update, date) {
        // Toggle off if clicking the same one again
        if (selectedUpdate && selectedUpdate.id === update.id) {
            closeDrawer();
            return;
        }

        // Highlight card in UI
        if (selectedUpdate) {
            const oldCard = document.getElementById(`card-${selectedUpdate.id}`);
            if (oldCard) {
                oldCard.classList.remove('selected');
                oldCard.querySelector('.card-tweet-btn').classList.remove('selected');
            }
        }

        selectedUpdate = update;
        const newCard = document.getElementById(`card-${update.id}`);
        if (newCard) {
            newCard.classList.add('selected');
            newCard.querySelector('.card-tweet-btn').classList.add('selected');
        }

        // Update Drawer content
        previewBadge.className = `preview-badge badge-${update.category.toLowerCase()}`;
        previewBadge.textContent = update.category;
        previewDate.textContent = date;
        previewBody.textContent = update.text;

        // Build Twitter Intent default text template
        // Ensure tweet fits cleanly under 280 limits
        const introText = `🚀 BigQuery ${update.category} (${date}):\n\n`;
        const tags = `\n\n#BigQuery #GoogleCloud`;
        const link = `\nSource: https://docs.google.com/bigquery/docs/release-notes`;
        const maxDescriptionLength = 280 - (introText.length + tags.length + link.length);

        let finalDescription = update.text;
        if (finalDescription.length > maxDescriptionLength) {
            finalDescription = finalDescription.substring(0, maxDescriptionLength - 3) + "...";
        }

        const prefilledTweet = `${introText}${finalDescription}${link}${tags}`;
        tweetTextArea.value = prefilledTweet;

        // Sync Preview & character counter
        updateTweetPreview(prefilledTweet);
        openDrawer();
    }

    // Open/Close Tweet Panel Drawer
    function openDrawer() {
        tweetDrawer.classList.remove('collapsed');
    }

    function closeDrawer() {
        tweetDrawer.classList.add('collapsed');
        if (selectedUpdate) {
            const card = document.getElementById(`card-${selectedUpdate.id}`);
            if (card) {
                card.classList.remove('selected');
                card.querySelector('.card-tweet-btn').classList.remove('selected');
            }
            selectedUpdate = null;
        }
    }

    // Sync Live Twitter Card Preview & Character ring
    function updateTweetPreview(text) {
        xPreviewText.textContent = text;
        const length = text.length;
        charCount.textContent = length;

        // Color based on limits
        if (length >= 280) {
            charCount.style.color = 'var(--color-breaking)';
            tweetTextArea.value = text.substring(0, 280);
            setProgressPercent(100, '#EF4444');
        } else if (length >= 250) {
            charCount.style.color = 'var(--color-issue)';
            setProgressPercent((length / 280) * 100, '#F59E0B');
        } else {
            charCount.style.color = 'var(--text-secondary)';
            setProgressPercent((length / 280) * 100, '#00A3FF');
        }

        // Set simulated post date/time
        const now = new Date();
        xPreviewTime.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        xPreviewDate.textContent = now.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
    }

    function setProgressPercent(percent, color) {
        const offset = strokeCircumference - (percent / 100) * strokeCircumference;
        progressRing.style.strokeDashoffset = offset;
        progressRing.style.stroke = color;
    }

    // Event listener for Composer Text Area
    tweetTextArea.addEventListener('input', (e) => {
        updateTweetPreview(e.target.value);
    });

    // Submit Tweet Action (Twitter Web Intent)
    tweetSubmitBtn.addEventListener('click', () => {
        const text = encodeURIComponent(tweetTextArea.value);
        const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${text}`;
        window.open(twitterIntentUrl, '_blank', 'width=550,height=420');
    });

    // Close Drawer Button Click
    closeDrawerBtn.addEventListener('click', closeDrawer);

    // Filter Chips click handler
    filterChips.forEach(chip => {
        chip.addEventListener('click', () => {
            filterChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            activeFilter = chip.getAttribute('data-filter');
            renderFeed();
        });
    });

    // Export to CSV helper
    function escapeCSV(val) {
        if (val === null || val === undefined) return "";
        let str = String(val);
        str = str.replace(/"/g, '""');
        if (str.includes(',') || str.includes('\n') || str.includes('\r') || str.includes('"')) {
            return `"${str}"`;
        }
        return str;
    }

    function exportVisibleNotesToCSV() {
        let csvRows = [];
        csvRows.push(['Date', 'Category', 'Update Content', 'Source Link'].map(escapeCSV).join(','));
        
        releaseNotesData.forEach(day => {
            const filteredUpdates = day.updates.filter(update => {
                return activeFilter === 'all' || update.category.toLowerCase() === activeFilter.toLowerCase();
            });
            
            filteredUpdates.forEach(update => {
                csvRows.push([
                    day.date,
                    update.category,
                    update.text,
                    day.link
                ].map(escapeCSV).join(','));
            });
        });
        
        const csvString = csvRows.join('\n');
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `bigquery_release_notes_${activeFilter}_export.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // Theme Toggle Handler
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    const themeIcon = document.getElementById('themeIcon');
    
    // Load persisted theme
    const currentTheme = localStorage.getItem('theme') || 'dark';
    if (currentTheme === 'light') {
        document.body.classList.add('light-theme');
        themeIcon.className = 'fa-solid fa-sun';
    } else {
        document.body.classList.remove('light-theme');
        themeIcon.className = 'fa-solid fa-moon';
    }

    function toggleTheme() {
        if (document.body.classList.contains('light-theme')) {
            document.body.classList.remove('light-theme');
            themeIcon.className = 'fa-solid fa-moon';
            localStorage.setItem('theme', 'dark');
        } else {
            document.body.classList.add('light-theme');
            themeIcon.className = 'fa-solid fa-sun';
            localStorage.setItem('theme', 'light');
        }
    }

    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', toggleTheme);
    }

    // Export Action
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportVisibleNotesToCSV);
    }

    // Refresh Action
    refreshBtn.addEventListener('click', fetchReleaseNotes);
    retryBtn.addEventListener('click', fetchReleaseNotes);

    // Fetch initial notes on page load
    fetchReleaseNotes();
});
