/**
 * Voice Features for Medical Assistant Chatbot
 * Implements Speech-to-Text and Text-to-Speech capabilities
 */

class VoiceAssistant {
    constructor() {
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.isListening = false;
        this.lastResponse = '';
        this.currentUtterance = null;
        // Enable auto-speak by default if not explicitly set
        const savedSetting = localStorage.getItem('autoSpeakEnabled');
        this.autoSpeakEnabled = savedSetting === null ? true : savedSetting === 'true';
        
        this.initializeSpeechRecognition();
        this.initializeVoices();
        this.bindEvents();
        this.loadAutoSpeakPreference();
    }

    /**
     * Initialize Speech Recognition API
     */
    initializeSpeechRecognition() {
        // Check for browser support
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            console.warn('Speech Recognition not supported in this browser');
            this.hideVoiceFeatures();
            return;
        }

        // Create recognition instance
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        this.recognition = new SpeechRecognition();
        
        // Configure recognition settings
        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.lang = 'en-US';
        this.recognition.maxAlternatives = 1;

        // Set up event handlers
        this.setupRecognitionEvents();
    }

    /**
     * Initialize speech synthesis voices
     */
    initializeVoices() {
        // Ensure voices are loaded
        if (this.synthesis.getVoices().length === 0) {
            this.synthesis.addEventListener('voiceschanged', () => {
                console.log('🎤 Voices loaded:', this.synthesis.getVoices().length, 'voices available');
                this.logAvailableVoices();
            });
        } else {
            this.logAvailableVoices();
        }
    }

    /**
     * Log available voices for debugging
     */
    logAvailableVoices() {
        const voices = this.synthesis.getVoices();
        const englishVoices = voices.filter(voice => voice.lang.startsWith('en'));
        console.log('🗣️ Available English voices:', englishVoices.map(v => `${v.name} (${v.lang})`));
    }

    /**
     * Set up speech recognition event handlers
     */
    setupRecognitionEvents() {
        if (!this.recognition) return;

        this.recognition.onstart = () => {
            this.isListening = true;
            this.updateVoiceUI(true);
            console.log('Voice recognition started');
        };

        this.recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            console.log('Speech recognized:', transcript);
            
            // Insert the recognized text into the appropriate input field
            const inputs = [
                document.getElementById('reportQuestionInput'),
                document.getElementById('messageInput')
            ];
            
            const activeInput = inputs.find(input => input && !input.disabled);
            if (activeInput) {
                activeInput.value = transcript;
                activeInput.focus();
            }
        };

        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            this.showVoiceError(event.error);
            this.stopListening();
        };

        this.recognition.onend = () => {
            this.stopListening();
        };
    }

    /**
     * Bind event handlers to UI elements
     */
    bindEvents() {
        // Voice input buttons
        const voiceBtns = [
            document.getElementById('voiceInputBtn'),
            document.getElementById('voiceInputBtnMain')
        ];
        voiceBtns.forEach(btn => {
            if (btn) {
                btn.addEventListener('click', () => this.toggleListening());
            }
        });

        // Speak response buttons
        const speakBtns = [
            document.getElementById('speakResponseBtn'),
            document.getElementById('speakResponseBtnMain')
        ];
        speakBtns.forEach(btn => {
            if (btn) {
                btn.addEventListener('click', () => this.speakLastResponse());
            }
        });

        // Stop speaking buttons
        const stopBtns = [
            document.getElementById('stopSpeakBtn'),
            document.getElementById('stopSpeakBtnMain')
        ];
        stopBtns.forEach(btn => {
            if (btn) {
                btn.addEventListener('click', () => this.stopSpeaking());
            }
        });

        // Auto-speak toggle buttons
        const autoSpeakBtns = [
            document.getElementById('autoSpeakToggle'),
            document.getElementById('autoSpeakToggleMain')
        ];
        autoSpeakBtns.forEach(btn => {
            if (btn) {
                btn.addEventListener('click', () => this.toggleAutoSpeak());
            }
        });

        // Stop speaking when user starts typing
        const inputs = [
            document.getElementById('reportQuestionInput'),
            document.getElementById('messageInput')
        ];
        inputs.forEach(input => {
            if (input) {
                input.addEventListener('input', () => {
                    if (this.synthesis.speaking) {
                        this.synthesis.cancel();
                    }
                });
            }
        });
    }

    /**
     * Load auto-speak preference and update UI
     */
    loadAutoSpeakPreference() {
        // Save the default setting if it's the first time
        if (localStorage.getItem('autoSpeakEnabled') === null) {
            localStorage.setItem('autoSpeakEnabled', 'true');
        }
        
        // Initialize auto-speak toggle buttons
        setTimeout(() => {
            const toggleBtns = [
                document.getElementById('autoSpeakToggle'),
                document.getElementById('autoSpeakToggleMain')
            ];

            toggleBtns.forEach(btn => {
                if (btn) {
                    if (this.autoSpeakEnabled) {
                        btn.classList.remove('btn-outline-secondary');
                        btn.classList.add('btn-success');
                        btn.innerHTML = '<i class="fas fa-volume-up"></i>';
                        btn.title = 'Auto-speak enabled - AI will speak responses aloud. Click to disable';
                    } else {
                        btn.classList.remove('btn-success');
                        btn.classList.add('btn-outline-secondary');
                        btn.innerHTML = '<i class="fas fa-volume-mute"></i>';
                        btn.title = 'Auto-speak disabled - Click to enable automatic speech for AI responses';
                    }
                }
            });
            
            console.log('Voice Assistant initialized - Auto-speak:', this.autoSpeakEnabled ? 'ENABLED' : 'DISABLED');
        }, 100);
    }

    /**
     * Toggle speech recognition on/off
     */
    toggleListening() {
        if (!this.recognition) {
            this.showVoiceError('Speech recognition not available');
            return;
        }

        if (this.isListening) {
            this.stopListening();
        } else {
            this.startListening();
        }
    }

    /**
     * Start listening for voice input
     */
    startListening() {
        if (!this.recognition || this.isListening) return;

        try {
            this.recognition.start();
        } catch (error) {
            console.error('Error starting speech recognition:', error);
            this.showVoiceError('Could not start voice recognition');
        }
    }

    /**
     * Stop listening for voice input
     */
    stopListening() {
        this.isListening = false;
        this.updateVoiceUI(false);
        
        if (this.recognition) {
            this.recognition.stop();
        }
    }

    /**
     * Speak the given text using text-to-speech
     */
    speakText(text, autoSpeak = false) {
        if (!this.synthesis) {
            console.warn('Speech synthesis not supported');
            return;
        }

        // Cancel any ongoing speech
        this.synthesis.cancel();

        // Clean up the text for better speech
        const cleanText = this.cleanTextForSpeech(text);
        
        const utterance = new SpeechSynthesisUtterance(cleanText);
        this.currentUtterance = utterance;
        
        // Improved voice settings for clarity
        utterance.rate = 0.85;           // Slightly slower for clarity
        utterance.pitch = 1.0;           // Natural pitch
        utterance.volume = 0.9;          // Higher volume for clarity

        // Try to use the best available voice
        const voices = this.synthesis.getVoices();
        
        // Priority order for voice selection (best to good)
        const voicePreferences = [
            // Google voices (best quality)
            voice => voice.name.includes('Google') && voice.lang.startsWith('en-US'),
            voice => voice.name.includes('Google') && voice.lang.startsWith('en'),
            // Microsoft/Windows voices
            voice => (voice.name.includes('Microsoft') || voice.name.includes('Zira') || voice.name.includes('David')) && voice.lang.startsWith('en-US'),
            // Natural/Neural voices
            voice => (voice.name.includes('Natural') || voice.name.includes('Neural')) && voice.lang.startsWith('en-US'),
            voice => (voice.name.includes('Natural') || voice.name.includes('Neural')) && voice.lang.startsWith('en'),
            // Premium/Enhanced voices
            voice => (voice.name.includes('Premium') || voice.name.includes('Enhanced')) && voice.lang.startsWith('en-US'),
            // Any good US English voice
            voice => voice.lang === 'en-US' && voice.localService,
            voice => voice.lang === 'en-US',
            // Fallback to any English voice
            voice => voice.lang.startsWith('en') && voice.localService,
            voice => voice.lang.startsWith('en')
        ];

        let selectedVoice = null;
        for (const preference of voicePreferences) {
            selectedVoice = voices.find(preference);
            if (selectedVoice) break;
        }
        
        if (selectedVoice) {
            utterance.voice = selectedVoice;
            console.log('🗣️ Using voice:', selectedVoice.name, '| Language:', selectedVoice.lang);
        } else {
            console.warn('⚠️ No preferred voice found, using default');
        }

        utterance.onstart = () => {
            console.log('🔊 Speech synthesis started:', cleanText.substring(0, 50) + '...');
            this.updateSpeakingStatus(true);
            
            // Show stop button if this is auto-speak
            if (autoSpeak) {
                this.showAutoSpeakControls(true);
            }
        };

        utterance.onend = () => {
            console.log('🔇 Speech synthesis ended');
            this.updateSpeakingStatus(false);
            this.showAutoSpeakControls(false);
            this.currentUtterance = null;
        };

        utterance.onerror = (event) => {
            console.error('Speech synthesis error:', event);
            this.updateSpeakingStatus(false);
            this.showAutoSpeakControls(false);
            this.currentUtterance = null;
        };

        // Small delay to ensure voice is loaded
        setTimeout(() => {
            this.synthesis.speak(utterance);
        }, 100);
    }

    /**
     * Speak the last AI response
     */
    speakLastResponse() {
        if (this.lastResponse) {
            console.log('🔊 Speaking last response manually');
            this.speakText(this.lastResponse, false);
        } else {
            console.log('No response to speak');
        }
    }

    /**
     * Stop current speech synthesis
     */
    stopSpeaking() {
        if (this.synthesis.speaking) {
            console.log('⏹️ Stopping speech synthesis');
            this.synthesis.cancel();
            this.updateSpeakingStatus(false);
            this.showAutoSpeakControls(false);
            this.currentUtterance = null;
        }
    }

    /**
     * Update speaking status indicators
     */
    updateSpeakingStatus(isSpeaking) {
        const speakBtns = [
            document.getElementById('speakResponseBtn'),
            document.getElementById('speakResponseBtnMain')
        ];

        speakBtns.forEach(btn => {
            if (btn) {
                if (isSpeaking) {
                    btn.classList.add('speaking-animation');
                    btn.innerHTML = '<i class="fas fa-stop-circle"></i> Stop';
                    btn.classList.remove('btn-outline-secondary');
                    btn.classList.add('btn-danger');
                } else {
                    btn.classList.remove('speaking-animation');
                    btn.innerHTML = '<i class="fas fa-volume-up"></i> Speak';
                    btn.classList.remove('btn-danger');
                    btn.classList.add('btn-outline-secondary');
                }
            }
        });
    }

    /**
     * Show/hide auto-speak controls (stop button)
     */
    showAutoSpeakControls(show) {
        const stopBtns = [
            document.getElementById('stopSpeakBtn'),
            document.getElementById('stopSpeakBtnMain')
        ];

        stopBtns.forEach(btn => {
            if (btn) {
                btn.style.display = show ? 'inline-block' : 'none';
            }
        });
    }

    /**
     * Update the last response for text-to-speech
     */
    updateLastResponse(response) {
        console.log('📝 Updating last response for voice:', response.substring(0, 50) + '...');
        this.lastResponse = response;
        
        // Show the speak button
        const speakBtns = [
            document.getElementById('speakResponseBtn'),
            document.getElementById('speakResponseBtnMain')
        ];
        
        speakBtns.forEach(btn => {
            if (btn && response) {
                btn.style.display = 'inline-block';
            }
        });

        // Auto-speak the response if enabled
        if (this.autoSpeakEnabled && response) {
            console.log('🤖 Auto-speak ENABLED: Speaking AI response automatically...');
            // Small delay to ensure the UI is updated
            setTimeout(() => {
                this.speakText(response, true);
            }, 800);
        } else if (response) {
            console.log('🔇 Auto-speak DISABLED. Click the speak button to hear the response.');
        }
    }

    /**
     * Toggle auto-speak feature
     */
    toggleAutoSpeak() {
        this.autoSpeakEnabled = !this.autoSpeakEnabled;
        
        // Update toggle button state
        const toggleBtns = [
            document.getElementById('autoSpeakToggle'),
            document.getElementById('autoSpeakToggleMain')
        ];

        toggleBtns.forEach(btn => {
            if (btn) {
                if (this.autoSpeakEnabled) {
                    btn.classList.remove('btn-outline-secondary');
                    btn.classList.add('btn-success');
                    btn.innerHTML = '<i class="fas fa-volume-up"></i>';
                    btn.title = 'Auto-speak enabled - AI will speak responses aloud. Click to disable';
                } else {
                    btn.classList.remove('btn-success');
                    btn.classList.add('btn-outline-secondary');
                    btn.innerHTML = '<i class="fas fa-volume-mute"></i>';
                    btn.title = 'Auto-speak disabled - Click to enable automatic speech for AI responses';
                }
            }
        });

        // Save preference to localStorage
        localStorage.setItem('autoSpeakEnabled', this.autoSpeakEnabled);
        
        // Provide feedback to user
        const statusMessage = this.autoSpeakEnabled ? 
            '🔊 Auto-speak ENABLED! AI responses will be spoken aloud.' : 
            '🔇 Auto-speak DISABLED.';
        console.log(statusMessage);
    }

    /**
     * Clean text for better speech synthesis
     */
    cleanTextForSpeech(text) {
        return text
            // Remove markdown formatting
            .replace(/\*\*(.*?)\*\*/g, '$1')     // Remove bold markdown
            .replace(/\*(.*?)\*/g, '$1')         // Remove italic markdown
            .replace(/`(.*?)`/g, '$1')           // Remove inline code markdown
            .replace(/```[\s\S]*?```/g, 'Code block.')  // Replace code blocks
            .replace(/#+\s/g, '')                // Remove heading markers
            
            // Handle medical terms and abbreviations
            .replace(/\b(mg|ML|ml)\b/g, (match) => match.toLowerCase() === 'mg' ? 'milligrams' : 'milliliters')
            .replace(/\b(mcg|μg)\b/g, 'micrograms')
            .replace(/\b(kg)\b/g, 'kilograms')
            .replace(/\b(lb|lbs)\b/g, 'pounds')
            .replace(/\b(cm)\b/g, 'centimeters')
            .replace(/\b(mm)\b/g, 'millimeters')
            .replace(/\b(°C)\b/g, 'degrees Celsius')
            .replace(/\b(°F)\b/g, 'degrees Fahrenheit')
            
            // Handle numbers and ranges
            .replace(/(\d+)-(\d+)/g, '$1 to $2')    // Convert ranges like "20-30" to "20 to 30"
            .replace(/(\d+)\/(\d+)/g, '$1 over $2')  // Convert fractions like "120/80" to "120 over 80"
            
            // Handle punctuation for better speech flow
            .replace(/\n\n+/g, '. ')             // Replace multiple newlines with periods
            .replace(/\n/g, ', ')                // Replace single newlines with commas for better flow
            .replace(/\s+/g, ' ')                // Normalize whitespace
            .replace(/<[^>]*>/g, '')             // Remove HTML tags
            .replace(/[^\w\s.,!?;:-]/g, '')      // Remove special characters except common punctuation
            
            // Add natural pauses
            .replace(/\. /g, '. ')               // Ensure space after periods
            .replace(/\, /g, ', ')               // Ensure space after commas
            .replace(/(\w)([.!?])/g, '$1$2 ')    // Add space after sentence endings
            
            .trim();
    }

    /**
     * Update voice UI elements
     */
    updateVoiceUI(isListening) {
        const voiceBtns = [
            document.getElementById('voiceInputBtn'),
            document.getElementById('voiceInputBtnMain')
        ];
        const voiceStatus = document.getElementById('voiceStatus');

        voiceBtns.forEach(btn => {
            if (btn) {
                if (isListening) {
                    btn.classList.remove('btn-outline-secondary');
                    btn.classList.add('btn-danger');
                    btn.innerHTML = '<i class="fas fa-stop"></i>';
                    btn.title = 'Stop Listening';
                } else {
                    btn.classList.remove('btn-danger');
                    btn.classList.add('btn-outline-secondary');
                    btn.innerHTML = '<i class="fas fa-microphone"></i>';
                    btn.title = 'Voice Input';
                }
            }
        });

        if (voiceStatus) {
            if (isListening) {
                voiceStatus.classList.remove('d-none');
            } else {
                voiceStatus.classList.add('d-none');
            }
        }
    }

    /**
     * Show voice error message
     */
    showVoiceError(error) {
        let message = 'Voice feature error';
        
        switch (error) {
            case 'not-allowed':
                message = 'Microphone access denied. Please allow microphone permissions.';
                break;
            case 'no-speech':
                message = 'No speech detected. Please try again.';
                break;
            case 'network':
                message = 'Network error. Please check your connection.';
                break;
            default:
                message = `Voice error: ${error}`;
        }

        console.error(message);
        
        if (error !== 'aborted') {
            setTimeout(() => alert(message), 100);
        }
    }

    /**
     * Hide voice features if not supported
     */
    hideVoiceFeatures() {
        const voiceElements = [
            document.getElementById('voiceInputBtn'),
            document.getElementById('voiceInputBtnMain'),
            document.getElementById('speakResponseBtn'),
            document.getElementById('speakResponseBtnMain')
        ];
        
        voiceElements.forEach(el => {
            if (el) el.style.display = 'none';
        });
    }

    /**
     * Check if voice features are supported
     */
    isVoiceSupported() {
        return !!(this.recognition && this.synthesis);
    }
}

// Initialize voice assistant when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('🎤 Initializing Voice Assistant...');
    window.voiceAssistant = new VoiceAssistant();
    
    // Integrate with existing chat functionality
    setTimeout(() => {
        integrateVoiceWithChat();
    }, 500);
});

/**
 * Integrate voice features with existing chat functionality
 */
function integrateVoiceWithChat() {
    console.log('🔗 Integrating voice with chat functionality...');
    
    // Monitor for new messages being added to chat using MutationObserver
    observeChatMessages();
    
    // Hook into existing functions if they exist
    if (typeof window.sendMessage === 'function') {
        const originalSendMessage = window.sendMessage;
        window.sendMessage = function(...args) {
            // Stop any ongoing speech when sending a new message
            if (window.voiceAssistant && window.voiceAssistant.synthesis.speaking) {
                window.voiceAssistant.synthesis.cancel();
            }
            return originalSendMessage.apply(this, args);
        };
        console.log('✅ Hooked into sendMessage function');
    }

    // Hook into report question function
    if (typeof window.sendReportQuestion === 'function') {
        const originalSendReportQuestion = window.sendReportQuestion;
        window.sendReportQuestion = function(...args) {
            // Stop any ongoing speech when sending a new question
            if (window.voiceAssistant && window.voiceAssistant.synthesis.speaking) {
                window.voiceAssistant.synthesis.cancel();
            }
            return originalSendReportQuestion.apply(this, args);
        };
        console.log('✅ Hooked into sendReportQuestion function');
    }
}

/**
 * Monitor chat for new AI responses using MutationObserver
 */
function observeChatMessages() {
    const chatContainers = [
        document.getElementById('chatMessages'),
        document.getElementById('reportChatMessages'),
        document.querySelector('.chat-messages'),
        document.querySelector('#chat-messages')
    ];

    chatContainers.forEach((container, index) => {
        if (container) {
            console.log(`👀 Monitoring chat container ${index + 1} for new messages`);
            
            const observer = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            // Check if this is an AI response
                            if (node.classList && (
                                node.classList.contains('assistant-message') ||
                                node.classList.contains('ai-message') ||
                                node.classList.contains('bot-message') ||
                                node.querySelector('.assistant-message') ||
                                node.querySelector('.ai-message') ||
                                node.querySelector('.bot-message')
                            )) {
                                // Extract text content and trigger speech
                                const messageText = node.textContent || node.innerText;
                                if (messageText && messageText.trim() && window.voiceAssistant) {
                                    console.log('🆕 New AI message detected:', messageText.substring(0, 50) + '...');
                                    window.voiceAssistant.updateLastResponse(messageText.trim());
                                }
                            }
                        }
                    });
                });
            });

            observer.observe(container, {
                childList: true,
                subtree: true
            });
        }
    });
}

// Export for use in other scripts
window.VoiceAssistant = VoiceAssistant;

// Global function to manually trigger voice response (for debugging)
window.triggerVoiceResponse = function(text) {
    if (window.voiceAssistant) {
        console.log('🎯 Manually triggering voice response:', text.substring(0, 50) + '...');
        window.voiceAssistant.updateLastResponse(text);
    }
};
