/**
 * Audio Visualization and Analysis
 */

const canvas = document.getElementById('visualizer');
const canvasCtx = canvas.getContext('2d');
const analyser = engine.getAnalyser();

let animationId = null;
let dataArray = new Uint8Array(analyser.frequencyBinCount);
let waveformData = new Uint8Array(analyser.fftSize);

function draw() {
    animationId = requestAnimationFrame(draw);

    // Get frequency data
    analyser.getByteFrequencyData(dataArray);
    analyser.getByteTimeDomainData(waveformData);

    // Clear canvas
    canvasCtx.fillStyle = 'rgb(15, 23, 42)';
    canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw frequency bars
    const barWidth = (canvas.width / dataArray.length) * 2.5;
    let barHeight;
    let x = 0;

    for (let i = 0; i < dataArray.length; i++) {
        barHeight = (dataArray[i] / 255) * canvas.height;

        // Create gradient for bars
        const hue = (i / dataArray.length) * 360;
        canvasCtx.fillStyle = `hsl(${hue}, 100%, 50%)`;
        canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

        x += barWidth + 1;
    }

    // Draw waveform overlay
    canvasCtx.lineWidth = 2;
    canvasCtx.strokeStyle = 'rgba(236, 72, 153, 0.5)';
    canvasCtx.beginPath();

    const sliceWidth = canvas.width / waveformData.length;
    let drawX = 0;

    for (let i = 0; i < waveformData.length; i++) {
        const v = waveformData[i] / 128.0;
        const y = (v * canvas.height) / 2;

        if (i === 0) {
            canvasCtx.moveTo(drawX, y);
        } else {
            canvasCtx.lineTo(drawX, y);
        }

        drawX += sliceWidth;
    }

    canvasCtx.lineTo(canvas.width, canvas.height / 2);
    canvasCtx.stroke();

    // Update analyzer info
    updateAnalyzerInfo();
}

function updateAnalyzerInfo() {
    // Find peak frequency
    let maxValue = 0;
    let maxIndex = 0;
    for (let i = 0; i < dataArray.length; i++) {
        if (dataArray[i] > maxValue) {
            maxValue = dataArray[i];
            maxIndex = i;
        }
    }

    // Calculate frequency from bin index
    const nyquistFrequency = engine.audioContext.sampleRate / 2;
    const frequency = (maxIndex / analyser.frequencyBinCount) * nyquistFrequency;

    // Calculate RMS level (approximation of peak level)
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i] * dataArray[i];
    }
    const rms = Math.sqrt(sum / dataArray.length);
    const peakLevel = 20 * Math.log10(rms / 255);

    document.getElementById('freqInfo').textContent = frequency.toFixed(0) + ' Hz';
    document.getElementById('peakInfo').textContent = peakLevel.toFixed(1) + ' dB';
}

// Start visualization
draw();

// Alternative visualization: Circular waveform
const spatialCanvas = document.getElementById('spatialCanvas');
let showCircularWaveform = false;

function drawCircularWaveform() {
    const ctx = spatialCanvas.getContext('2d');
    const centerX = spatialCanvas.width / 2;
    const centerY = spatialCanvas.height / 2;
    const radius = Math.min(centerX, centerY) - 30;

    // Get waveform data
    analyser.getByteTimeDomainData(waveformData);

    // Draw circular waveform
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();

    for (let i = 0; i < waveformData.length; i++) {
        const angle = (i / waveformData.length) * Math.PI * 2;
        const amplitude = (waveformData[i] / 128) * 20;
        const x = centerX + (radius + amplitude) * Math.cos(angle);
        const y = centerY + (radius + amplitude) * Math.sin(angle);

        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }

    ctx.closePath();
    ctx.stroke();
}

// Optional: Add keyboard shortcuts
document.addEventListener('keydown', (e) => {
    switch (e.code) {
        case 'Space':
            e.preventDefault();
            if (engine.isPlaying) {
                engine.pause();
            } else {
                engine.play();
            }
            break;
        case 'KeyV':
            showCircularWaveform = !showCircularWaveform;
            break;
    }
});

// Responsive canvas sizing
function resizeCanvas() {
    const container = canvas.parentElement;
    canvas.width = container.offsetWidth - 20;
    canvas.height = 200;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();