/**
 * UI Controls and Event Handlers
 */

// Audio input handlers
document.getElementById('audioInput').addEventListener('change', (e) => {
    engine.loadAudio(e.target.files[0]);
});

document.getElementById('loadUrlBtn').addEventListener('click', () => {
    const url = document.getElementById('audioUrl').value;
    if (url) {
        engine.loadAudioFromUrl(url);
    }
});

// Playback controls
document.getElementById('playBtn').addEventListener('click', () => {
    engine.play();
});

document.getElementById('pauseBtn').addEventListener('click', () => {
    engine.pause();
});

document.getElementById('stopBtn').addEventListener('click', () => {
    engine.stop();
});

// Progress bar
document.getElementById('progressBar').addEventListener('input', (e) => {
    engine.setProgress(e.target.value);
});

// Master volume
const masterVolumeSlider = document.getElementById('masterVolume');
masterVolumeSlider.addEventListener('input', (e) => {
    engine.setMasterVolume(e.target.value);
    document.getElementById('volumeValue').textContent = e.target.value + '%';
    updateSliderBackground(e.target);
});

// Spatial position canvas
const spatialCanvas = document.getElementById('spatialCanvas');
const canvasCtx = spatialCanvas.getContext('2d');
let isDragging = false;

function drawSpatialVisualizer() {
    const rect = spatialCanvas.getBoundingClientRect();
    const centerX = spatialCanvas.width / 2;
    const centerY = spatialCanvas.height / 2;
    const radius = Math.min(centerX, centerY) - 20;

    // Clear canvas
    canvasCtx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    canvasCtx.fillRect(0, 0, spatialCanvas.width, spatialCanvas.height);

    // Draw circles
    canvasCtx.strokeStyle = 'rgba(99, 102, 241, 0.3)';
    canvasCtx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
        canvasCtx.beginPath();
        canvasCtx.arc(centerX, centerY, (radius / 3) * i, 0, Math.PI * 2);
        canvasCtx.stroke();
    }

    // Draw axes
    canvasCtx.strokeStyle = 'rgba(99, 102, 241, 0.5)';
    canvasCtx.lineWidth = 2;
    canvasCtx.beginPath();
    canvasCtx.moveTo(centerX - radius, centerY);
    canvasCtx.lineTo(centerX + radius, centerY);
    canvasCtx.stroke();
    canvasCtx.beginPath();
    canvasCtx.moveTo(centerX, centerY - radius);
    canvasCtx.lineTo(centerX, centerY + radius);
    canvasCtx.stroke();

    // Draw labels
    canvasCtx.fillStyle = 'rgba(203, 213, 225, 0.6)';
    canvasCtx.font = '12px Arial';
    canvasCtx.textAlign = 'center';
    canvasCtx.fillText('Front (0°)', centerX, centerY - radius - 10);
    canvasCtx.fillText('Back (180°)', centerX, centerY + radius + 20);
    canvasCtx.textAlign = 'right';
    canvasCtx.fillText('Left (270°)', centerX - radius - 10, centerY + 4);
    canvasCtx.textAlign = 'left';
    canvasCtx.fillText('Right (90°)', centerX + radius + 10, centerY + 4);

    // Draw sound source position
    const azRad = (engine.azimuth * Math.PI) / 180;
    const distScale = engine.distance;
    const posX = centerX + radius * distScale * Math.cos(azRad - Math.PI / 2);
    const posY = centerY + radius * distScale * Math.sin(azRad - Math.PI / 2);

    // Draw glow effect
    canvasCtx.fillStyle = 'rgba(236, 72, 153, 0.2)';
    canvasCtx.beginPath();
    canvasCtx.arc(posX, posY, 25, 0, Math.PI * 2);
    canvasCtx.fill();

    // Draw sound source
    canvasCtx.fillStyle = '#ec4899';
    canvasCtx.beginPath();
    canvasCtx.arc(posX, posY, 10, 0, Math.PI * 2);
    canvasCtx.fill();

    // Draw connection line
    canvasCtx.strokeStyle = 'rgba(236, 72, 153, 0.5)';
    canvasCtx.lineWidth = 2;
    canvasCtx.beginPath();
    canvasCtx.moveTo(centerX, centerY);
    canvasCtx.lineTo(posX, posY);
    canvasCtx.stroke();
}

function updateSpatialPosition(e) {
    if (!isDragging && e.type !== 'click') return;

    const rect = spatialCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left - spatialCanvas.width / 2;
    const y = e.clientY - rect.top - spatialCanvas.height / 2;

    let azimuth = Math.atan2(y, x) * (180 / Math.PI) + 90;
    if (azimuth < 0) azimuth += 360;

    const distance = Math.sqrt(x * x + y * y) / (Math.min(spatialCanvas.width, spatialCanvas.height) / 2);

    engine.setSpatialPosition(azimuth, 0, Math.min(distance, 1));
    updateSpatialInfo();
    drawSpatialVisualizer();
}

spatialCanvas.addEventListener('mousedown', () => {
    isDragging = true;
});

spatialCanvas.addEventListener('mousemove', updateSpatialPosition);
spatialCanvas.addEventListener('mouseup', () => {
    isDragging = false;
});

spatialCanvas.addEventListener('click', updateSpatialPosition);

function updateSpatialInfo() {
    document.getElementById('azimuthValue').textContent = engine.azimuth.toFixed(1) + '°';
    document.getElementById('elevationValue').textContent = engine.elevation.toFixed(1) + '°';
    document.getElementById('distanceValue').textContent = engine.distance.toFixed(2);
}

// Intensity controls
const intensitySlider = document.getElementById('intensitySlider');
intensitySlider.addEventListener('input', (e) => {
    engine.setIntensity(e.target.value);
    document.getElementById('intensityValue').textContent = e.target.value + '%';
    updateSliderBackground(e.target);
});

const depthSlider = document.getElementById('depthSlider');
depthSlider.addEventListener('input', (e) => {
    engine.setDepth(e.target.value);
    document.getElementById('depthValue').textContent = e.target.value + '%';
    updateSliderBackground(e.target);
});

const spreadSlider = document.getElementById('spreadSlider');
spreadSlider.addEventListener('input', (e) => {
    engine.setSpread(e.target.value);
    document.getElementById('spreadValue').textContent = e.target.value + '%';
    updateSliderBackground(e.target);
});

const rotationSlider = document.getElementById('rotationSlider');
rotationSlider.addEventListener('input', (e) => {
    engine.setRotationSpeed(e.target.value);
    document.getElementById('rotationValue').textContent = e.target.value + '%';
    updateSliderBackground(e.target);
});

// Advanced settings
const bassBoostSlider = document.getElementById('bassBoost');
bassBoostSlider.addEventListener('input', (e) => {
    engine.setBassBoost(e.target.value);
    document.getElementById('bassBoostValue').textContent = e.target.value + '%';
    updateSliderBackground(e.target);
});

const reverbSlider = document.getElementById('reverbAmount');
reverbSlider.addEventListener('input', (e) => {
    engine.setReverbAmount(e.target.value);
    document.getElementById('reverbAmountValue').textContent = e.target.value + '%';
    updateSliderBackground(e.target);
});

const hrtfSlider = document.getElementById('hrtfAmount');
hrtfSlider.addEventListener('input', (e) => {
    engine.setHRTFAmount(e.target.value);
    document.getElementById('hrtfAmountValue').textContent = e.target.value + '%';
    updateSliderBackground(e.target);
});

// Preset buttons
const presetButtons = document.querySelectorAll('.preset-btn');
presetButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        presetButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        loadPreset(btn.dataset.preset);
    });
});

function loadPreset(preset) {
    switch (preset) {
        case 'mono':
            engine.setSpatialPosition(0, 0, 0);
            engine.setSpread(0);
            engine.setIntensity(0);
            engine.setRotationSpeed(0);
            break;
        case 'stereo':
            engine.setSpread(100);
            engine.setIntensity(30);
            engine.setSpatialPosition(90, 0, 1);
            engine.setRotationSpeed(0);
            break;
        case 'surround-front':
            engine.setSpatialPosition(0, 45, 0.7);
            engine.setIntensity(70);
            engine.setSpread(80);
            engine.setRotationSpeed(0);
            break;
        case 'surround-rear':
            engine.setSpatialPosition(180, -45, 0.7);
            engine.setIntensity(70);
            engine.setSpread(80);
            engine.setRotationSpeed(0);
            break;
        case 'surround-full':
            engine.setSpatialPosition(90, 0, 0.8);
            engine.setIntensity(100);
            engine.setSpread(100);
            engine.setRotationSpeed(0);
            break;
        case 'rotating':
            engine.setIntensity(75);
            engine.setSpread(90);
            engine.setRotationSpeed(30);
            engine.setDepth(70);
            break;
        case 'pulsing':
            engine.setSpatialPosition(0, 0, 0.5);
            engine.setIntensity(50);
            engine.setSpread(50);
            engine.setRotationSpeed(5);
            break;
        case 'immersive':
            engine.setIntensity(100);
            engine.setSpread(100);
            engine.setDepth(100);
            engine.setReverbAmount(40);
            engine.setRotationSpeed(10);
            break;
    }
}

// Helper function to update slider background gradient
function updateSliderBackground(slider) {
    const value = (slider.value - slider.min) / (slider.max - slider.min) * 100;
    slider.style.setProperty('--slider-value', value + '%');
}

// Initialize slider backgrounds
document.querySelectorAll('input[type="range"]').forEach(slider => {
    updateSliderBackground(slider);
});

// Redraw spatial visualizer on interval
setInterval(() => {
    drawSpatialVisualizer();
}, 100);

// Initial draw
drawSpatialVisualizer();