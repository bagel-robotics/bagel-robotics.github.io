window.HELP_IMPROVE_VIDEOJS = false;

// Touch devices and narrow screens: no hover, stacked cards, step buttons (keep in sync with index.css)
const COMPACT_QUERY = '(hover: none), (max-width: 768px)';

// More Works Dropdown Functionality
function toggleMoreWorks() {
    const dropdown = document.getElementById('moreWorksDropdown');
    const button = document.querySelector('.more-works-btn');
    
    if (dropdown.classList.contains('show')) {
        dropdown.classList.remove('show');
        button.classList.remove('active');
    } else {
        dropdown.classList.add('show');
        button.classList.add('active');
    }
}

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const container = document.querySelector('.more-works-container');
    const dropdown = document.getElementById('moreWorksDropdown');
    const button = document.querySelector('.more-works-btn');
    
    if (container && !container.contains(event.target)) {
        dropdown.classList.remove('show');
        button.classList.remove('active');
    }
});

// Close dropdown on escape key
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        const dropdown = document.getElementById('moreWorksDropdown');
        const button = document.querySelector('.more-works-btn');
        dropdown.classList.remove('show');
        button.classList.remove('active');
    }
});

// Copy BibTeX to clipboard
function copyBibTeX() {
    const bibtexElement = document.getElementById('bibtex-code');
    const button = document.querySelector('.copy-bibtex-btn');
    const copyText = button.querySelector('.copy-text');
    
    if (bibtexElement) {
        navigator.clipboard.writeText(bibtexElement.textContent).then(function() {
            // Success feedback
            button.classList.add('copied');
            copyText.textContent = 'Cop';
            
            setTimeout(function() {
                button.classList.remove('copied');
                copyText.textContent = 'Copy';
            }, 2000);
        }).catch(function(err) {
            console.error('Failed to copy: ', err);
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = bibtexElement.textContent;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            
            button.classList.add('copied');
            copyText.textContent = 'Cop';
            setTimeout(function() {
                button.classList.remove('copied');
                copyText.textContent = 'Copy';
            }, 2000);
        });
    }
}

// Scroll to top functionality
function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// Show/hide scroll to top button
window.addEventListener('scroll', function() {
    const scrollButton = document.querySelector('.scroll-to-top');
    if (window.pageYOffset > 300) {
        scrollButton.classList.add('visible');
    } else {
        scrollButton.classList.remove('visible');
    }
});

// Video carousel autoplay when in view
function setupVideoCarouselAutoplay() {
    const carouselVideos = document.querySelectorAll('.results-carousel video');
    
    if (carouselVideos.length === 0) return;
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            const video = entry.target;
            if (entry.isIntersecting) {
                // Video is in view, play it
                video.play().catch(e => {
                    // Autoplay failed, probably due to browser policy
                    console.log('Autoplay prevented:', e);
                });
            } else {
                // Video is out of view, pause it
                video.pause();
            }
        });
    }, {
        threshold: 0.5 // Trigger when 50% of the video is visible
    });
    
    carouselVideos.forEach(video => {
        observer.observe(video);
    });
}

// On phones the overview figure is too small to read: tapping it opens the full image
function setupOverviewFigure() {
    const figure = document.querySelector('.overview-figure');
    if (!figure) return;
    figure.addEventListener('click', () => {
        if (window.matchMedia(COMPACT_QUERY).matches) window.open(figure.querySelector('img').src, '_blank');
    });
}

// Hovering (or tapping, on phones) a method card highlights it and its parts of the overview figure
function setupMethodHighlight() {
    const figure = document.querySelector('.overview-figure');
    const cards = document.querySelectorAll('.key-idea');
    const regions = document.querySelectorAll('.overview-region');

    // Align each region's background with the figure so the region shows its own crop at full strength
    regions.forEach(region => {
        const l = parseFloat(region.style.left), t = parseFloat(region.style.top);
        const w = parseFloat(region.style.width), h = parseFloat(region.style.height);
        region.style.backgroundSize = `${10000 / w}% ${10000 / h}%`;
        region.style.backgroundPosition = `${l / (100 - w) * 100}% ${t / (100 - h) * 100}%`;
    });

    let active = null;
    function highlight(part) {
        active = part;
        cards.forEach(el => el.classList.toggle('is-active', el.dataset.part === part));
        regions.forEach(el => el.classList.toggle('is-active', el.dataset.part === part));
        if (figure) figure.classList.toggle('has-active', part !== null);
    }

    // While nobody interacts, cycle through the four cards. Hovering (or tapping on
    // touch screens) pauses the cycle; it then resumes after the card that was selected.
    const compact = window.matchMedia(COMPACT_QUERY);
    const row = document.querySelector('.key-ideas');
    const cycle = [...cards].map(card => card.dataset.part);
    const DWELL = 5500;
    const RESUME = compact.matches ? 12000 : 2000;
    let next = 0, timer = null, paused = false, visible = false;

    function schedule(delay) {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (!paused && visible) {
                const part = cycle[next];
                highlight(part);
                // On phones the cards sit in a swipe row: bring the active one into view without scrolling the page
                if (compact.matches && row) {
                    const card = row.querySelector(`.key-idea[data-part="${part}"]`);
                    row.scrollTo({left: card.parentElement.offsetLeft - row.offsetLeft, behavior: 'smooth'});
                }
                next = (next + 1) % cycle.length;
            }
            schedule(DWELL);
        }, delay);
    }

    function select(part) {
        paused = true;
        clearTimeout(timer);
        highlight(part);
        if (part !== null) next = (cycle.indexOf(part) + 1) % cycle.length;
    }

    function release(clear) {
        if (clear) highlight(null);
        paused = false;
        schedule(RESUME);
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (figure && !reducedMotion && 'IntersectionObserver' in window) {
        new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }, {threshold: 0.3}).observe(figure);
        schedule(DWELL);
    }

    cards.forEach(card => {
        const part = card.dataset.part;
        if (compact.matches) {
            // Touch screens have no hover: a tap selects the card, and the cycle resumes after a while
            card.addEventListener('click', () => { select(part); release(false); });
            return;
        }
        card.addEventListener('mouseenter', () => select(part));
        card.addEventListener('mouseleave', () => release(true));
        card.addEventListener('focus', () => select(part));
        card.addEventListener('blur', () => release(true));
    });
}

// Point-mass failure modes: R2/SE(2) switch for the L-Obstacle comparison
function setupToyRollouts() {
    const videos = document.querySelectorAll('.toy-fail-grid video[data-toy]');
    if (videos.length === 0) return;

    function show(space) {
        videos.forEach(video => {
            video.src = `static/videos/toy/${space}_${video.dataset.toy}.mp4`;
            // Only play while the task detail panel is open
            if (video.offsetParent !== null) video.play().catch(() => {});
        });
    }

    document.querySelectorAll('.rollout-controls [data-control="space"] button').forEach(button => {
        button.addEventListener('click', () => {
            button.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('is-selected', b === button));
            show(button.dataset.value);
        });
    });

    show('r2');
}

// Experiment cards: hover flips to the per-method outcomes, click opens the task's detail panel.
// In the compact layout both faces are shown stacked instead of flipping.
function setupTaskCards() {
    const cards = document.querySelectorAll('.task-card');
    const details = document.querySelectorAll('.task-detail');

    function playVisible(panel) {
        panel.querySelectorAll('video:not([data-manual])').forEach(video => {
            if (video.offsetParent !== null && video.getAttribute('src')) video.play().catch(() => {});
        });
    }

    function close(panel) {
        panel.hidden = true;
        panel.querySelectorAll('video').forEach(video => video.pause());
    }

    function open(task) {
        const panel = document.getElementById(`detail-${task}`);
        const wasOpen = !panel.hidden;
        details.forEach(close);
        cards.forEach(card => {
            const active = card.dataset.task === task && !wasOpen;
            card.classList.toggle('is-active', active);
            card.setAttribute('aria-expanded', active);
        });
        if (wasOpen) return;
        panel.hidden = false;
        playVisible(panel);
        panel.scrollIntoView({behavior: 'smooth', block: 'start'});
    }

    cards.forEach(card => {
        card.addEventListener('click', () => {
            open(card.dataset.task);
        });
        card.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                open(card.dataset.task);
            }
        });
    });

    details.forEach(panel => {
        panel.querySelector('.task-detail-close').addEventListener('click', () => {
            const task = panel.id.replace('detail-', '');
            close(panel);
            cards.forEach(card => {
                card.classList.remove('is-active');
                card.setAttribute('aria-expanded', false);
            });
            document.querySelector(`.task-card[data-task="${task}"]`).scrollIntoView({behavior: 'smooth', block: 'center'});
        });
    });
}

// User study: the all-participants tile flips to a grid per method for each evaluation trial.
// Per method and evaluation trial: [timeouts, trials not recorded]; the timeouts match the paper.
const TRIAL_INFO = {
    bagel:       {1: [0, 1], 2: [0, 0], 3: [0, 0]},
    bagel_fixed: {1: [1, 0], 2: [0, 1], 3: [1, 1]},
    teleop:      {1: [0, 0], 2: [0, 1], 3: [2, 0]},
};
const TRIAL_NAMES = {bagel: 'BAGEL', bagel_fixed: 'BAGEL-Fixed', teleop: 'Teleop'};

function setupTrialTile() {
    const tile = document.getElementById('trials-tile');
    if (!tile) return;
    const front = tile.querySelector('.flip-tile-front');
    const back = tile.querySelector('.flip-tile-back');
    const videos = [...back.querySelectorAll('video[data-key]')];
    const buttons = [...back.querySelectorAll('.trial-seg button')];

    function label(key, n) {
        const [timeouts, missing] = TRIAL_INFO[key][n];
        const badge = timeouts
            ? `<span class="tsr-badge is-failed">${timeouts} timeout${timeouts > 1 ? 's' : ''}</span>`
            : '<span class="tsr-badge">0 timeouts</span>';
        const gap = missing ? ` <span class="tsr-badge is-gap">${missing} not recorded</span>` : '';
        return `<span class="trial-label-left">${TRIAL_NAMES[key]} ${badge}${gap}</span>` +
               `<span class="speed-note">evaluation trial ${n} &middot; 3&times;</span>`;
    }

    function setTrial(n) {
        buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.trial === String(n))));
        videos.forEach(video => {
            video.pause();
            video.src = `static/videos/user_study/grids/grid_${video.dataset.key}_t${n}.mp4`;
            back.querySelector(`[data-cap="${video.dataset.key}"]`).innerHTML = label(video.dataset.key, n);
        });
    }

    function flip(open) {
        tile.classList.toggle('is-flipped', open);
        front.setAttribute('aria-expanded', String(open));
        back.setAttribute('aria-hidden', String(!open));
        const teaser = front.querySelector('video');
        if (open) {
            teaser.pause();
            if (!videos[0].getAttribute('src')) setTrial(1);
            tile.scrollIntoView({behavior: 'smooth', block: 'start'});
        } else {
            videos.forEach(video => video.pause());
            teaser.play().catch(() => {});
        }
    }

    front.addEventListener('click', () => flip(true));
    front.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            flip(true);
        }
    });
    back.querySelector('.flip-tile-close').addEventListener('click', () => {
        flip(false);
        front.focus({preventScroll: true});
    });
    buttons.forEach(b => b.addEventListener('click', () => setTrial(Number(b.dataset.trial))));
    document.getElementById('trials-play').addEventListener('click', () => {
        videos.forEach(video => { video.currentTime = 0; });
        videos.forEach(video => video.play().catch(() => {}));
    });
    document.getElementById('trials-restart').addEventListener('click', () => {
        videos.forEach(video => { video.pause(); video.currentTime = 0; });
    });
}

$(document).ready(function() {
    // Check for click events on the navbar burger icon

    var options = {
		slidesToScroll: 1,
		slidesToShow: 1,
		loop: true,
		infinite: true,
		autoplay: true,
		autoplaySpeed: 5000,
    }

	// Initialize all div with carousel class
    var carousels = bulmaCarousel.attach('.carousel', options);
	
    bulmaSlider.attach();
    
    // Setup video autoplay for carousel
    setupVideoCarouselAutoplay();

    setupOverviewFigure();
    setupMethodHighlight();

    setupToyRollouts();

    setupTaskCards();
    setupTrialTile();

})
