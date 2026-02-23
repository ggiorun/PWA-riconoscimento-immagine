let model = null;

const loadingIndicator = document.getElementById('loading-indicator');
const mainContent = document.getElementById('main-content');
const imageInput = document.getElementById('image-input');
const previewImage = document.getElementById('preview-image');
const previewContainer = document.getElementById('preview-container');
const resultsContainer = document.getElementById('results-container');
const predictionsDiv = document.getElementById('predictions');
const analyzingDiv = document.getElementById('analyzing');

async function loadModel() {
    try {
        model = await mobilenet.load({
            version: 2,
            alpha: 1.0
        });
        
        loadingIndicator.classList.add('hidden');
        mainContent.classList.remove('hidden');
        
        console.log('Modello MobileNet caricato con successo');
    } catch (error) {
        console.error('Errore caricamento modello:', error);
        loadingIndicator.innerHTML = `
            <p style="color: #e74c3c;">Errore nel caricamento del modello</p>
            <p style="font-size: 0.9rem; margin-top: 0.5rem;">Riavvia l'app o controlla la connessione</p>
        `;
    }
}

function formatClassName(className) {
    return className
        .split(',')[0]
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

function displayPredictions(predictions) {
    predictionsDiv.innerHTML = '';
    
    const top3 = predictions.slice(0, 3);
    
    top3.forEach(prediction => {
        const item = document.createElement('div');
        item.className = 'prediction-item';
        
        const confidence = (prediction.probability * 100).toFixed(1);
        
        item.innerHTML = `
            <span class="prediction-label">${formatClassName(prediction.className)}</span>
            <span class="prediction-confidence">${confidence}%</span>
        `;
        
        predictionsDiv.appendChild(item);
    });
    
    resultsContainer.classList.remove('hidden');
}

async function classifyImage(imgElement) {
    if (!model) {
        console.error('Modello non caricato');
        return;
    }
    
    analyzingDiv.classList.remove('hidden');
    resultsContainer.classList.add('hidden');
    
    try {
        const predictions = await model.classify(imgElement);
        displayPredictions(predictions);
    } catch (error) {
        console.error('Errore classificazione:', error);
        predictionsDiv.innerHTML = '<p style="color: #e74c3c;">Errore durante l\'analisi</p>';
        resultsContainer.classList.remove('hidden');
    } finally {
        analyzingDiv.classList.add('hidden');
    }
}

function handleImageSelect(event) {
    const file = event.target.files[0];
    
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        alert('Seleziona un\'immagine valida');
        return;
    }
    
    const reader = new FileReader();
    
    reader.onload = function(e) {
        previewImage.src = e.target.result;
        previewContainer.classList.remove('hidden');
        
        previewImage.onload = function() {
            classifyImage(previewImage);
        };
    };
    
    reader.onerror = function() {
        alert('Errore nella lettura del file');
    };
    
    reader.readAsDataURL(file);
}

imageInput.addEventListener('change', handleImageSelect);

document.addEventListener('DOMContentLoaded', loadModel);

if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
        try {
            const registration = await navigator.serviceWorker.register('sw.js');
            console.log('Service Worker registrato:', registration.scope);
        } catch (error) {
            console.error('Errore registrazione Service Worker:', error);
        }
    });
}
