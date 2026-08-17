// ============================
// MindPulse — Frontend Script
// ============================

const API_URL = 'http://127.0.0.1:8000';

// ============================
// Particles
// ============================
function createParticles() {
    const container = document.getElementById('particles');
    if (!container) return;
    for (let i = 0; i < 40; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.top = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 6 + 's';
        particle.style.animationDuration = (4 + Math.random() * 4) + 's';
        const colors = ['#a78bfa', '#06b6d4', '#34d399', '#fb7185'];
        particle.style.background = colors[Math.floor(Math.random() * colors.length)];
        container.appendChild(particle);
    }
}

// ============================
// Navbar scroll effect
// ============================
function initNavbar() {
    const navbar = document.getElementById('navbar');
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    window.addEventListener('scroll', () => {
        // Shrink effect
        if (window.scrollY > 40) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }

        // Active link highlight
        let current = '';
        sections.forEach(section => {
            const top = section.offsetTop - 200;
            if (window.scrollY >= top) {
                current = section.getAttribute('id');
            }
        });
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === '#' + current) {
                link.classList.add('active');
            }
        });
    });
}

// ============================
// Counter animation
// ============================
function animateCounters() {
    const counters = document.querySelectorAll('.stat-number[data-count]');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const el = entry.target;
                const target = parseInt(el.dataset.count);
                const duration = 2000;
                const start = performance.now();

                function update(now) {
                    const elapsed = now - start;
                    const progress = Math.min(elapsed / duration, 1);
                    const eased = 1 - Math.pow(1 - progress, 3);
                    el.textContent = Math.round(target * eased);
                    if (progress < 1) requestAnimationFrame(update);
                }

                requestAnimationFrame(update);
                observer.unobserve(el);
            }
        });
    }, { threshold: 0.5 });

    counters.forEach(counter => observer.observe(counter));
}

// ============================
// Scroll animations
// ============================
function initScrollAnimations() {
    const elements = document.querySelectorAll('.animate-on-scroll');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -50px 0px' });

    elements.forEach(el => observer.observe(el));
}

// ============================
// Multi-step form
// ============================
let currentStep = 1;
const totalSteps = 3;

function initForm() {
    // Next buttons
    document.querySelectorAll('.btn-next').forEach(btn => {
        btn.addEventListener('click', () => {
            const nextStep = parseInt(btn.dataset.next);
            if (validateStep(currentStep)) {
                goToStep(nextStep);
            }
        });
    });

    // Previous buttons
    document.querySelectorAll('.btn-prev').forEach(btn => {
        btn.addEventListener('click', () => {
            const prevStep = parseInt(btn.dataset.prev);
            goToStep(prevStep);
        });
    });

    // Form submit
    document.getElementById('predictForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!validateStep(currentStep)) return;
        await submitPrediction();
    });

    // Close result
    document.getElementById('closeResult').addEventListener('click', () => {
        document.getElementById('resultContainer').style.display = 'none';
    });

    // Retry
    document.getElementById('retryBtn').addEventListener('click', () => {
        document.getElementById('resultContainer').style.display = 'none';
        document.getElementById('predictForm').reset();
        goToStep(1);
        window.scrollTo({ top: document.getElementById('predict').offsetTop - 80, behavior: 'smooth' });
    });

    // Live validation hints
    document.querySelectorAll('.form-group input, .form-group select').forEach(field => {
        field.addEventListener('input', () => field.classList.remove('error'));
        field.addEventListener('change', () => field.classList.remove('error'));
    });
}

function goToStep(step) {
    // Deactivate current
    document.querySelector(`.form-step[data-step="${currentStep}"]`).classList.remove('active');

    // Mark completed
    if (step > currentStep) {
        document.querySelector(`.progress-step[data-step="${currentStep}"]`).classList.add('completed');
        document.querySelector(`.progress-step[data-step="${currentStep}"]`).classList.remove('active');
    }

    // Activate new
    document.querySelector(`.form-step[data-step="${step}"]`).classList.remove('active');
    // Force reflow for animation
    void document.querySelector(`.form-step[data-step="${step}"]`).offsetWidth;
    document.querySelector(`.form-step[data-step="${step}"]`).classList.add('active');

    document.querySelector(`.progress-step[data-step="${step}"]`).classList.add('active');

    // Update step markers if going backwards
    if (step < currentStep) {
        for (let i = step; i <= totalSteps; i++) {
            document.querySelector(`.progress-step[data-step="${i}"]`).classList.remove('completed');
            if (i !== step) {
                document.querySelector(`.progress-step[data-step="${i}"]`).classList.remove('active');
            }
        }
    }

    // Update progress bar
    document.getElementById('progressFill').style.width = ((step / totalSteps) * 100) + '%';

    currentStep = step;
}

function validateStep(step) {
    const stepEl = document.querySelector(`.form-step[data-step="${step}"]`);
    const fields = stepEl.querySelectorAll('input[required], select[required]');
    let valid = true;

    fields.forEach(field => {
        if (!field.value || field.value === '') {
            field.classList.add('error');
            valid = false;
            // Shake animation
            field.style.animation = 'none';
            void field.offsetWidth;
            field.style.animation = 'shake 0.4s ease-in-out';
        } else {
            field.classList.remove('error');
        }
    });

    // Add shake keyframes if not already there
    if (!document.getElementById('shakeStyle')) {
        const style = document.createElement('style');
        style.id = 'shakeStyle';
        style.textContent = `
            @keyframes shake {
                0%, 100% { transform: translateX(0); }
                20% { transform: translateX(-6px); }
                40% { transform: translateX(6px); }
                60% { transform: translateX(-4px); }
                80% { transform: translateX(4px); }
            }
        `;
        document.head.appendChild(style);
    }

    return valid;
}

// ============================
// API Integration
// ============================
async function submitPrediction() {
    const submitBtn = document.getElementById('submitBtn');
    const btnText = submitBtn.querySelector('.btn-text');
    const btnLoader = submitBtn.querySelector('.btn-loader');
    const btnIcon = submitBtn.querySelector('.btn-icon');

    // Show loader
    btnText.style.display = 'none';
    btnIcon.style.display = 'none';
    btnLoader.style.display = 'flex';
    submitBtn.disabled = true;

    // Collect data
    const form = document.getElementById('predictForm');
    const formData = new FormData(form);
    const payload = {};

    for (const [key, value] of formData.entries()) {
        if (['Age', 'Daily_Unlocks'].includes(key)) {
            payload[key] = parseInt(value);
        } else if (['Avg_Daily_Usage_Hours', 'Study_Hours', 'Physical_Activity_Hours', 'Sleep_Hours_Per_Night'].includes(key)) {
            payload[key] = parseFloat(value);
        } else {
            payload[key] = value;
        }
    }

    try {
        const response = await fetch(`${API_URL}/predict`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.detail || 'Prediction failed');
        }

        const result = await response.json();
        displayResult(result.predicted_mental_health_score);

    } catch (error) {
        console.error('Prediction error:', error);
        alert('Something went wrong: ' + error.message);
    } finally {
        btnText.style.display = 'inline';
        btnIcon.style.display = 'inline';
        btnLoader.style.display = 'none';
        submitBtn.disabled = false;
    }
}

// ============================
// Display Result
// ============================
function displayResult(score) {
    const container = document.getElementById('resultContainer');
    const scoreNumber = document.getElementById('scoreNumber');
    const scoreProgress = document.getElementById('scoreProgress');
    const scoreLabel = document.getElementById('scoreLabel');
    const scoreDesc = document.getElementById('scoreDescription');
    const tipsEl = document.getElementById('resultTips');

    // Add SVG gradient definition if not present
    const svg = document.querySelector('.score-svg');
    if (!svg.querySelector('#scoreGradient')) {
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const grad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
        grad.setAttribute('id', 'scoreGradient');
        grad.setAttribute('x1', '0%');
        grad.setAttribute('y1', '0%');
        grad.setAttribute('x2', '100%');
        grad.setAttribute('y2', '100%');
        const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop1.setAttribute('offset', '0%');
        stop1.setAttribute('style', 'stop-color:#a78bfa');
        const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop2.setAttribute('offset', '100%');
        stop2.setAttribute('style', 'stop-color:#06b6d4');
        grad.appendChild(stop1);
        grad.appendChild(stop2);
        defs.appendChild(grad);
        svg.insertBefore(defs, svg.firstChild);
    }

    // Show container
    container.style.display = 'block';
    container.scrollIntoView({ behavior: 'smooth', block: 'center' });

    // Animate score number
    const duration = 1800;
    const start = performance.now();
    const clampedScore = Math.max(0, Math.min(10, score));

    function animateScore(now) {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = (clampedScore * eased).toFixed(2);
        scoreNumber.textContent = current;

        if (progress < 1) {
            requestAnimationFrame(animateScore);
        } else {
            scoreNumber.textContent = clampedScore.toFixed(2);
        }
    }
    requestAnimationFrame(animateScore);

    // Animate ring (534 is circumference of r=85)
    const circumference = 534;
    const offset = circumference - (clampedScore / 10) * circumference;
    scoreProgress.style.strokeDashoffset = circumference;
    requestAnimationFrame(() => {
        scoreProgress.style.strokeDashoffset = offset;
    });

    // Score label and description
    scoreLabel.className = 'score-label';
    if (clampedScore >= 7.5) {
        scoreLabel.textContent = '🌟 Excellent';
        scoreLabel.classList.add('excellent');
        scoreDesc.textContent = 'Your mental health score is excellent! Your lifestyle habits are well-balanced and support positive mental wellness.';
    } else if (clampedScore >= 5) {
        scoreLabel.textContent = '✅ Good';
        scoreLabel.classList.add('good');
        scoreDesc.textContent = 'Your mental health score is in the good range. There are some areas you can optimize for even better wellbeing.';
    } else if (clampedScore >= 3) {
        scoreLabel.textContent = '⚠️ Moderate';
        scoreLabel.classList.add('moderate');
        scoreDesc.textContent = 'Your score indicates moderate mental health. Consider adjusting your daily habits to improve your overall wellbeing.';
    } else {
        scoreLabel.textContent = '🚨 Needs Attention';
        scoreLabel.classList.add('concerning');
        scoreDesc.textContent = 'Your score suggests your mental health may need attention. Consider reaching out to a counselor or making lifestyle changes.';
    }

    // Tips
    const tips = getTips(clampedScore);
    tipsEl.innerHTML = tips.map(tip =>
        `<div class="tip"><span class="tip-icon">${tip.icon}</span><span>${tip.text}</span></div>`
    ).join('');
}

function getTips(score) {
    if (score >= 7.5) {
        return [
            { icon: '💪', text: 'Keep maintaining your balanced routine — consistency is key to sustained wellness.' },
            { icon: '🧘', text: 'Consider adding mindfulness or meditation to further enhance your mental resilience.' },
            { icon: '🤝', text: 'Share your healthy habits with friends — social support amplifies wellbeing.' },
        ];
    } else if (score >= 5) {
        return [
            { icon: '📱', text: 'Try reducing screen time by 30 minutes daily and replacing it with a walk or reading.' },
            { icon: '😴', text: 'Aim for 7–8 hours of sleep consistently — it\'s the foundation of mental health.' },
            { icon: '🏃', text: 'Even 20 minutes of light exercise can significantly boost your mood and focus.' },
        ];
    } else if (score >= 3) {
        return [
            { icon: '🌙', text: 'Prioritize sleep hygiene: set a bedtime, avoid screens 1hr before sleep.' },
            { icon: '📵', text: 'Consider a digital detox — limit social media to specific time windows.' },
            { icon: '🗣️', text: 'Talk to someone you trust about how you\'re feeling. Connection matters.' },
        ];
    } else {
        return [
            { icon: '🆘', text: 'Please consider reaching out to a mental health professional or counselor.' },
            { icon: '💤', text: 'Focus on sleep and physical activity first — these are the strongest levers for recovery.' },
            { icon: '📞', text: 'Helplines are available 24/7. You are not alone — help is just a call away.' },
        ];
    }
}

// ============================
// Init
// ============================
document.addEventListener('DOMContentLoaded', () => {
    createParticles();
    initNavbar();
    animateCounters();
    initScrollAnimations();
    initForm();
});
