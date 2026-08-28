/**
 * Surround Sound Audio Engine
 * Handles spatial audio processing, HRTF, and effects
 */

class SurroundSoundEngine {
    constructor() {
        this.audioContext = null;
        this.sourceNode = null;
        this.analyser = null;
        this.masterGain = null;
        this.pannerNode = null;
        this.convolver = null;
        this.bassBoost = null;
        this.splitter = null;
        this.merger = null;
        this.dryGain = null;
        this.wetGain = null;
        
        this.isPlaying = false;
        this.currentTime = 0;
        this.duration = 0;
        
        // Spatial parameters
        this.azimuth = 0;      // Horizontal angle (0-360)
        this.elevation = 0;    // Vertical angle (-90 to 90)
        this.distance = 1;     // Distance (0-1, where 1 is far)
        
        // Effect parameters
        this.intensity = 0.5;
        this.depth = 0.5;
        this.spread = 0.7;
        this.rotation = 0;
        this.rotationSpeed = 0;
        this.bassBoostLevel = 0;
        this.reverbAmount = 0.2;
        this.hrtfAmount = 0.8;
        
        // Animation frame ID
        this.animationFrameId = null;
        
        this.initAudioContext();
    }

    initAudioContext() {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.audioContext = new AudioContext();
            this.setupAudioGraph();
        } catch (e) {
            console.error('Web Audio API not supported:', e);
            alert('Your browser does not support Web Audio API. Please use a modern browser.');
        }
    }

    setupAudioGraph() {
        const ctx = this.audioContext;

        // Resume audio context on user interaction
        document.addEventListener('click', () => {
            if (ctx.state === 'suspended') {
                ctx.resume();
            }
        });

        // Create audio nodes
        this.masterGain = ctx.createGain();
        this.masterGain.gain.value = 0.7;

        // Splitter for processing multiple channels
        this.splitter = ctx.createChannelSplitter(2);
        this.merger = ctx.createChannelMerger(2);

        // Panner for 3D spatial audio
        this.pannerNode = ctx.createPanner();
        this.pannerNode.panningModel = 'HRTF';
        this.pannerNode.distanceModel = 'exponential';
        this.pannerNode.refDistance = 1;
        this.pannerNode.maxDistance = 10000;
        this.pannerNode.rolloffFactor = 1;

        // Bass boost filter
        this.bassBoost = ctx.createBiquadFilter();
        this.bassBoost.type = 'lowshelf';
        this.bassBoost.frequency.value = 100;
        this.bassBoost.gain.value = 0;

        // Reverb (using convolver)
        this.convolver = ctx.createConvolver();
        this.dryGain = ctx.createGain();
        this.dryGain.gain.value = 0.8;
        this.wetGain = ctx.createGain();
        this.wetGain.gain.value = 0.2;

        // Create impulse response for convolver (simulate reverb)
        this.createReverbImpulse();

        // Analyser for visualization
        this.analyser = ctx.createAnalyser();
        this.analyser.fftSize = 2048;
        this.analyser.smoothingTimeConstant = 0.8;

        // Connect audio graph
        this.masterGain.connect(this.bassBoost);
        this.bassBoost.connect(this.pannerNode);
        this.pannerNode.connect(this.dryGain);
        this.pannerNode.connect(this.convolver);
        this.convolver.connect(this.wetGain);
        this.dryGain.connect(this.merger);
        this.wetGain.connect(this.merger);
        this.merger.connect(this.analyser);
        this.analyser.connect(this.audioContext.destination);
    }

    createReverbImpulse() {
        const rate = this.audioContext.sampleRate;
        const length = rate * 2;
        const impulse = this.audioContext.createBuffer(2, length, rate);
        const left = impulse.getChannelData(0);
        const right = impulse.getChannelData(1);

        // Create exponential decay impulse response
        for (let i = 0; i < length; i++) {
            left[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
            right[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
        }
        this.convolver.buffer = impulse;
    }

    loadAudio(file) {
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            this.audioContext.decodeAudioData(
                event.target.result,
                (buffer) => {
                    this.playAudioBuffer(buffer);
                },
                (error) => {
                    console.error('Error decoding audio:', error);
                    alert('Error loading audio file');
                }
            );
        };
        reader.readAsArrayBuffer(file);
    }

    loadAudioFromUrl(url) {
        const audio = document.getElementById('audioElement');
        audio.crossOrigin = 'anonymous';
        audio.src = url;
        
        // Create media element audio source
        if (this.sourceNode) {
            this.sourceNode.disconnect();
        }

        try {
            this.sourceNode = this.audioContext.createMediaElementAudioSource(audio);
            this.sourceNode.connect(this.masterGain);
        } catch (e) {
            console.error('Error creating audio source:', e);
        }

        audio.onloadedmetadata = () => {
            this.duration = audio.duration;
            this.updateDurationDisplay();
        };
    }

    playAudioBuffer(buffer) {
        if (this.sourceNode) {
            this.sourceNode.stop();
        }

        this.sourceNode = this.audioContext.createBufferSource();
        this.sourceNode.buffer = buffer;
        this.sourceNode.connect(this.masterGain);
        this.sourceNode.start(0);
        this.isPlaying = true;
        this.duration = buffer.duration;
        this.updateDurationDisplay();
        this.startPlaybackAnimation();
    }

    play() {
        const audio = document.getElementById('audioElement');
        if (audio.src) {
            audio.play();
            this.isPlaying = true;
            this.startPlaybackAnimation();
        }
    }

    pause() {
        const audio = document.getElementById('audioElement');
        audio.pause();
        this.isPlaying = false;
    }

    stop() {
        const audio = document.getElementById('audioElement');
        audio.pause();
        audio.currentTime = 0;
        this.isPlaying = false;
        this.currentTime = 0;
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }
    }

    startPlaybackAnimation() {
        const audio = document.getElementById('audioElement');
        const update = () => {
            this.currentTime = audio.currentTime;
            document.getElementById('progressBar').value = 
                (this.currentTime / this.duration) * 100 || 0;
            this.updateTimeDisplay();
            
            // Apply rotation effect if enabled
            if (this.rotationSpeed > 0) {
                this.rotation += this.rotationSpeed * 0.5;
                if (this.rotation >= 360) this.rotation -= 360;
                this.setAzimuth(this.rotation);
            }
            
            if (this.isPlaying) {
                this.animationFrameId = requestAnimationFrame(update);
            }
        };
        update();
    }

    setSpatialPosition(azimuth, elevation, distance) {
        this.azimuth = azimuth;
        this.elevation = elevation;
        this.distance = Math.max(0.1, Math.min(1, distance));
        this.updatePannerPosition();
    }

    setAzimuth(angle) {
        this.azimuth = angle % 360;
        this.updatePannerPosition();
    }

    setElevation(angle) {
        this.elevation = Math.max(-90, Math.min(90, angle));
        this.updatePannerPosition();
    }

    setDistance(distance) {
        this.distance = Math.max(0.1, Math.min(1, distance));
        this.updatePannerPosition();
    }

    updatePannerPosition() {
        // Convert spherical coordinates to Cartesian
        const azRad = (this.azimuth * Math.PI) / 180;
        const elRad = (this.elevation * Math.PI) / 180;

        const x = this.distance * Math.cos(elRad) * Math.sin(azRad);
        const y = this.distance * Math.sin(elRad);
        const z = -this.distance * Math.cos(elRad) * Math.cos(azRad);

        this.pannerNode.setPosition(x, y, z);
    }

    setIntensity(value) {
        this.intensity = value / 100;
        // Adjust panner model intensity
        this.pannerNode.rolloffFactor = 0.5 + this.intensity * 1.5;
    }

    setDepth(value) {
        this.depth = value / 100;
        // Adjust distance based on depth
        this.distance = 0.1 + this.depth * 0.9;
        this.updatePannerPosition();
    }

    setSpread(value) {
        this.spread = value / 100;
        // Note: HRTF model automatically handles stereo spread
    }

    setRotationSpeed(value) {
        this.rotationSpeed = value / 100;
    }

    setBassBoost(value) {
        this.bassBoostLevel = value / 100;
        this.bassBoost.gain.value = this.bassBoostLevel * 20; // 0-20 dB
    }

    setReverbAmount(value) {
        this.reverbAmount = value / 100;
        this.dryGain.gain.value = 1 - this.reverbAmount * 0.3;
        this.wetGain.gain.value = this.reverbAmount * 0.5;
    }

    setHRTFAmount(value) {
        this.hrtfAmount = value / 100;
        // Blend between panning and HRTF
        this.pannerNode.panningModel = this.hrtfAmount > 0.5 ? 'HRTF' : 'equalpower';
    }

    setMasterVolume(value) {
        this.masterGain.gain.value = value / 100;
    }

    setProgress(value) {
        const audio = document.getElementById('audioElement');
        audio.currentTime = (value / 100) * this.duration;
    }

    updateDurationDisplay() {
        document.getElementById('duration').textContent = this.formatTime(this.duration);
    }

    updateTimeDisplay() {
        document.getElementById('currentTime').textContent = this.formatTime(this.currentTime);
    }

    formatTime(seconds) {
        if (!seconds || isNaN(seconds)) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    getAnalyser() {
        return this.analyser;
    }
}

// Initialize engine
const engine = new SurroundSoundEngine();