document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('shorten-form');
    const urlInput = document.getElementById('long-url');
    const submitBtn = document.getElementById('submit-btn');
    
    const resultCard = document.getElementById('result-card');
    const shortUrlLink = document.getElementById('short-url');
    const copyBtn = document.getElementById('copy-btn');
    const clickCount = document.getElementById('click-count');
    const refreshStatsBtn = document.getElementById('refresh-stats');
    
    const errorMessage = document.getElementById('error-message');

    let currentShortCode = null;

    // Handle incoming error from redirect
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('error') === 'notfound') {
        showError('The requested short link does not exist or has expired.');
        // Clean URL
        window.history.replaceState({}, document.title, '/');
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const longUrl = urlInput.value.trim();
        if (!longUrl) return;

        // Reset UI
        hideError();
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span style="opacity: 0.7">Shortening...</span>';

        try {
            const response = await fetch('/api/shorten', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ longUrl })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Something went wrong');
            }

            // Show result
            currentShortCode = data.shortCode;
            shortUrlLink.href = data.shortUrl;
            shortUrlLink.textContent = data.shortUrl.replace(/^https?:\/\//, '');
            
            // Reset stats
            clickCount.textContent = '0';
            
            resultCard.classList.remove('hidden');
            urlInput.value = '';
            
            // Auto-refresh stats every 2 seconds
            if (window.pollingInterval) clearInterval(window.pollingInterval);
            window.pollingInterval = setInterval(() => {
                refreshStatsBtn.click();
            }, 2000);

        } catch (err) {
            showError(err.message);
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Shorten';
        }
    });

    copyBtn.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(shortUrlLink.href);
            
            // Visual feedback
            const originalIcon = copyBtn.innerHTML;
            copyBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
            
            setTimeout(() => {
                copyBtn.innerHTML = originalIcon;
            }, 2000);
        } catch (err) {
            console.error('Failed to copy', err);
        }
    });

    refreshStatsBtn.addEventListener('click', async () => {
        if (!currentShortCode) return;

        // Visual feedback
        refreshStatsBtn.style.transform = 'rotate(180deg)';
        refreshStatsBtn.style.transition = 'transform 0.5s ease';

        try {
            const response = await fetch(`/api/stats/${currentShortCode}`);
            const data = await response.json();

            if (response.ok) {
                // Animate count update if it changed
                const currentClicks = parseInt(clickCount.textContent, 10);
                if (currentClicks !== data.clicks) {
                    animateValue(clickCount, currentClicks, data.clicks, 500);
                }
            }
        } catch (err) {
            console.error('Failed to fetch stats', err);
        } finally {
            setTimeout(() => {
                refreshStatsBtn.style.transform = 'none';
                refreshStatsBtn.style.transition = 'none';
            }, 500);
        }
    });

    function showError(msg) {
        errorMessage.textContent = msg;
        errorMessage.classList.remove('hidden');
    }

    function hideError() {
        errorMessage.classList.add('hidden');
        errorMessage.textContent = '';
    }

    // Utility to animate numbers counting up
    function animateValue(obj, start, end, duration) {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            obj.innerHTML = Math.floor(progress * (end - start) + start);
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    }
});
