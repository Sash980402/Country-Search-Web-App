let allCountries = [];
let filteredCountries = [];
let favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
let showingFavorites = false;
let mapView = false;
let map = null;
let markers = [];

const searchInput = document.getElementById('searchInput');
const clearBtn = document.getElementById('clearBtn');
const advancedSearchToggle = document.getElementById('advancedSearchToggle');
const advancedSearchPanel = document.getElementById('advancedSearchPanel');
const languageSearch = document.getElementById('languageSearch');
const currencySearch = document.getElementById('currencySearch');
const timezoneSearch = document.getElementById('timezoneSearch');
const regionFilter = document.getElementById('regionFilter');
const populationFilter = document.getElementById('populationFilter');
const sortBy = document.getElementById('sortBy');
const darkModeToggle = document.getElementById('darkModeToggle');
const favoritesToggle = document.getElementById('favoritesToggle');
const mapToggle = document.getElementById('mapToggle');
const mapContainer = document.getElementById('mapContainer');
const worldMap = document.getElementById('worldMap');
const resetMap = document.getElementById('resetMap');
const fullscreenMap = document.getElementById('fullscreenMap');
const countriesGrid = document.getElementById('countriesGrid');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const errorMessage = document.getElementById('errorMessage');
const noResults = document.getElementById('noResults');
const modal = document.getElementById('countryModal');
const modalContent = document.getElementById('modalContent');
const closeModal = document.querySelector('.close');

const API_URL = 'https://restcountries.com/v3.1/all?fields=name,cca3,capital,region,population,area,flags,currencies,languages,timezones';

document.addEventListener('DOMContentLoaded', () => {
    loadCountries();
    setupEventListeners();
    initializeDarkMode();
});

function setupEventListeners() {
    searchInput.addEventListener('input', debounce(handleSearch, 300));
    clearBtn.addEventListener('click', clearSearch);
    
    advancedSearchToggle.addEventListener('click', toggleAdvancedSearch);
    languageSearch.addEventListener('input', debounce(handleSearch, 300));
    currencySearch.addEventListener('input', debounce(handleSearch, 300));
    timezoneSearch.addEventListener('input', debounce(handleSearch, 300));
    
    regionFilter.addEventListener('change', handleFilter);
    populationFilter.addEventListener('change', handleFilter);
    sortBy.addEventListener('change', handleSort);
    
    darkModeToggle.addEventListener('click', toggleDarkMode);
    
    favoritesToggle.addEventListener('click', toggleFavorites);
    
    mapToggle.addEventListener('click', toggleMapView);
    resetMap.addEventListener('click', resetMapView);
    fullscreenMap.addEventListener('click', toggleFullscreen);
    
    closeModal.addEventListener('click', closeModalHandler);
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModalHandler();
        }
    });
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.style.display === 'block') {
            closeModalHandler();
        }
    });
}

async function loadCountries() {
    showLoading(true);
    hideError();
    
    try {
        const response = await fetch(API_URL);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        allCountries = data;
        filteredCountries = [...allCountries];
        
        displayCountries(filteredCountries);
        showLoading(false);
        
    } catch (err) {
        console.error('Error fetching countries:', err);
        showError('Failed to load countries. Please check your internet connection and try again.');
        showLoading(false);
    }
}

function displayCountries(countries) {
    if (countries.length === 0) {
        showNoResults();
        return;
    }
    
    hideNoResults();
    
    const countriesHTML = countries.map(country => {
        const isFavorite = favorites.includes(country.cca3);
        return `
            <div class="country-card" onclick="openCountryModal('${country.cca3}')">
                <button class="favorite-btn ${isFavorite ? 'active' : ''}" 
                        onclick="event.stopPropagation(); toggleFavorite('${country.cca3}')" 
                        title="${isFavorite ? 'Remove from favorites' : 'Add to favorites'}">
                    <i class="fas fa-heart"></i>
                </button>
                <img src="${country.flags.svg}" alt="${country.name.common} flag" class="country-flag" 
                     onerror="this.src='https://via.placeholder.com/300x200?text=Flag+Not+Available'">
                <div class="country-info">
                    <h3 class="country-name">${country.name.common}</h3>
                    <div class="country-details">
                        <div class="country-detail">
                            <span class="detail-label">Capital:</span>
                            <span class="detail-value">${country.capital?.[0] || 'N/A'}</span>
                        </div>
                        <div class="country-detail">
                            <span class="detail-label">Region:</span>
                            <span class="detail-value">${country.region}</span>
                        </div>
                        <div class="country-detail">
                            <span class="detail-label">Population:</span>
                            <span class="detail-value">${formatNumber(country.population)}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    countriesGrid.innerHTML = countriesHTML;
    
    if (mapView && map) {
        updateMapMarkers();
    }
}

function handleSearch() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    
    if (searchTerm.length > 0) {
        clearBtn.style.display = 'block';
    } else {
        clearBtn.style.display = 'none';
    }
    
    filteredCountries = allCountries.filter(country => {
        const matchesSearch = matchesAdvancedSearch(country, searchTerm);
        const matchesLanguage = languageSearch.value === '' || matchesLanguageSearch(country, languageSearch.value);
        const matchesCurrency = currencySearch.value === '' || matchesCurrencySearch(country, currencySearch.value);
        const matchesTimezone = timezoneSearch.value === '' || matchesTimezoneSearch(country, timezoneSearch.value);
        const matchesRegion = regionFilter.value === '' || country.region === regionFilter.value;
        const matchesPopulation = populationFilter.value === '' || matchesPopulationFilter(country.population, populationFilter.value);
        const matchesFavorites = !showingFavorites || favorites.includes(country.cca3);
        
        return matchesSearch && matchesLanguage && matchesCurrency && matchesTimezone && matchesRegion && matchesPopulation && matchesFavorites;
    });
    
    applySorting();
    
    displayCountries(filteredCountries);
}

function handleFilter() {
    const selectedRegion = regionFilter.value;
    const searchTerm = searchInput.value.toLowerCase().trim();
    
    filteredCountries = allCountries.filter(country => {
        const matchesSearch = searchTerm === '' || matchesAdvancedSearch(country, searchTerm);
        const matchesLanguage = languageSearch.value === '' || matchesLanguageSearch(country, languageSearch.value);
        const matchesCurrency = currencySearch.value === '' || matchesCurrencySearch(country, currencySearch.value);
        const matchesTimezone = timezoneSearch.value === '' || matchesTimezoneSearch(country, timezoneSearch.value);
        const matchesRegion = selectedRegion === '' || country.region === selectedRegion;
        const matchesPopulation = populationFilter.value === '' || matchesPopulationFilter(country.population, populationFilter.value);
        const matchesFavorites = !showingFavorites || favorites.includes(country.cca3);
        
        return matchesSearch && matchesLanguage && matchesCurrency && matchesTimezone && matchesRegion && matchesPopulation && matchesFavorites;
    });
    
    applySorting();
    displayCountries(filteredCountries);
}

function handleSort() {
    applySorting();
    displayCountries(filteredCountries);
}

function applySorting() {
    const sortValue = sortBy.value;
    
    filteredCountries.sort((a, b) => {
        switch (sortValue) {
            case 'name':
                return a.name.common.localeCompare(b.name.common);
            case 'population':
                return b.population - a.population;
            case 'area':
                return (b.area || 0) - (a.area || 0);
            default:
                return 0;
        }
    });
}

function clearSearch() {
    searchInput.value = '';
    clearBtn.style.display = 'none';
    handleSearch();
}

async function openCountryModal(countryCode) {
    const country = allCountries.find(c => c.cca3 === countryCode);
    if (!country) return;
    
    const modalHTML = `
        <img src="${country.flags.svg}" alt="${country.name.common} flag" class="modal-flag"
             onerror="this.src='https://via.placeholder.com/800x300?text=Flag+Not+Available'">
        <div class="modal-info">
            <h2 class="modal-title">${country.name.common}</h2>
            <div class="modal-details">
                <div class="modal-detail-group">
                    <h3>Basic Information</h3>
                    <div class="modal-detail-item">
                        <span class="modal-detail-label">Official Name:</span>
                        <span class="modal-detail-value">${country.name.official}</span>
                    </div>
                    <div class="modal-detail-item">
                        <span class="modal-detail-label">Capital:</span>
                        <span class="modal-detail-value">${country.capital?.[0] || 'N/A'}</span>
                    </div>
                    <div class="modal-detail-item">
                        <span class="modal-detail-label">Region:</span>
                        <span class="modal-detail-value">${country.region}</span>
                    </div>
                </div>
                
                <div class="modal-detail-group">
                    <h3>Demographics</h3>
                    <div class="modal-detail-item">
                        <span class="modal-detail-label">Population:</span>
                        <span class="modal-detail-value">${formatNumber(country.population)}</span>
                    </div>
                    <div class="modal-detail-item">
                        <span class="modal-detail-label">Area:</span>
                        <span class="modal-detail-value">${country.area ? `${formatNumber(country.area)} km²` : 'N/A'}</span>
                    </div>
                    <div class="modal-detail-item">
                        <span class="modal-detail-label">Languages:</span>
                        <span class="modal-detail-value">${formatLanguages(country.languages)}</span>
                    </div>
                                         <div class="modal-detail-item">
                         <span class="modal-detail-label">Currencies:</span>
                         <span class="modal-detail-value">${formatCurrencies(country.currencies)}</span>
                     </div>
                     <div class="modal-detail-item">
                         <span class="modal-detail-label">Timezones:</span>
                         <span class="modal-detail-value">${formatTimezones(country.timezones)}</span>
                     </div>
                 </div>
                 
                 <div class="modal-detail-group">
                     <h3>Additional Info</h3>
                     <div class="modal-detail-item">
                         <span class="modal-detail-label">Country Code:</span>
                         <span class="modal-detail-value">${country.cca3}</span>
                     </div>
                     <div class="modal-detail-item">
                         <span class="modal-detail-label">Flag:</span>
                         <span class="modal-detail-value">Available</span>
                     </div>
                 </div>
            </div>
        </div>
    `;
    
    modalContent.innerHTML = modalHTML;
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeModalHandler() {
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

function formatNumber(num) {
    return new Intl.NumberFormat().format(num);
}

function formatLanguages(languages) {
    if (!languages) return 'N/A';
    return Object.values(languages).join(', ');
}

function formatCurrencies(currencies) {
    if (!currencies) return 'N/A';
    return Object.values(currencies).map(curr => curr.name).join(', ');
}

function formatTimezones(timezones) {
    if (!timezones || timezones.length === 0) return 'N/A';
    return timezones.join(', ');
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function showLoading(show) {
    loading.style.display = show ? 'block' : 'none';
    if (show) {
        countriesGrid.style.display = 'none';
        error.style.display = 'none';
        noResults.style.display = 'none';
    } else {
        countriesGrid.style.display = 'grid';
    }
}

function showError(message) {
    errorMessage.textContent = message;
    error.style.display = 'block';
    countriesGrid.style.display = 'none';
    noResults.style.display = 'none';
}

function hideError() {
    error.style.display = 'none';
}

function showNoResults() {
    noResults.style.display = 'block';
    countriesGrid.style.display = 'none';
}

function hideNoResults() {
    noResults.style.display = 'none';
    countriesGrid.style.display = 'grid';
}

function initializeDarkMode() {
    const isDarkMode = localStorage.getItem('darkMode') === 'true';
    if (isDarkMode) {
        document.body.classList.add('dark-mode');
        updateDarkModeIcon(true);
    }
}

function toggleDarkMode() {
    const isDarkMode = document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', isDarkMode);
    updateDarkModeIcon(isDarkMode);
    
    if (mapView && map) {
        map.eachLayer((layer) => {
            if (layer instanceof L.TileLayer) {
                map.removeLayer(layer);
            }
        });
        
        if (isDarkMode) {
            L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
                attribution: '© OpenStreetMap contributors, © CARTO'
            }).addTo(map);
        } else {
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
            }).addTo(map);
        }
    }
}

function updateDarkModeIcon(isDarkMode) {
    const icon = darkModeToggle.querySelector('i');
    if (isDarkMode) {
        icon.className = 'fas fa-sun';
        darkModeToggle.title = 'Switch to Light Mode';
    } else {
        icon.className = 'fas fa-moon';
        darkModeToggle.title = 'Switch to Dark Mode';
    }
}

function toggleFavorites() {
    showingFavorites = !showingFavorites;
    favoritesToggle.classList.toggle('active', showingFavorites);
    favoritesToggle.title = showingFavorites ? 'Show All Countries' : 'Show Favorites';
    handleSearch();
}

function toggleFavorite(countryCode) {
    const index = favorites.indexOf(countryCode);
    if (index > -1) {
        favorites.splice(index, 1);
    } else {
        favorites.push(countryCode);
    }
    localStorage.setItem('favorites', JSON.stringify(favorites));
    displayCountries(filteredCountries);
}

function matchesPopulationFilter(population, filter) {
    switch (filter) {
        case 'small':
            return population < 1000000;
        case 'medium':
            return population >= 1000000 && population < 50000000;
        case 'large':
            return population >= 50000000 && population < 500000000;
        case 'huge':
            return population >= 500000000;
        default:
            return true;
    }
}

function toggleAdvancedSearch() {
    const isVisible = advancedSearchPanel.style.display === 'block';
    advancedSearchPanel.style.display = isVisible ? 'none' : 'block';
    advancedSearchToggle.classList.toggle('active', !isVisible);
}

function matchesAdvancedSearch(country, searchTerm) {
    if (!searchTerm) return true;
    
    const terms = searchTerm.toLowerCase().trim();
    
    if (terms.includes(' and ')) {
        const parts = terms.split(' and ');
        return parts.every(part => matchesAnyField(country, part.trim()));
    }
    
    if (terms.includes(' or ')) {
        const parts = terms.split(' or ');
        return parts.some(part => matchesAnyField(country, part.trim()));
    }
    
    if (terms.includes(' not ')) {
        const parts = terms.split(' not ');
        return matchesAnyField(country, parts[0].trim()) && !matchesAnyField(country, parts[1].trim());
    }
    
    return matchesAnyField(country, terms);
}

function matchesAnyField(country, term) {
    return country.name.common.toLowerCase().includes(term) ||
           country.name.official.toLowerCase().includes(term) ||
           (country.capital && country.capital[0] && country.capital[0].toLowerCase().includes(term)) ||
           country.region.toLowerCase().includes(term) ||
           (country.languages && Object.values(country.languages).some(lang => lang.toLowerCase().includes(term))) ||
           (country.currencies && Object.keys(country.currencies).some(curr => curr.toLowerCase().includes(term))) ||
           (country.timezones && country.timezones.some(tz => tz.toLowerCase().includes(term)));
}

function matchesLanguageSearch(country, languageTerm) {
    if (!languageTerm || !country.languages) return true;
    const term = languageTerm.toLowerCase().trim();
    return Object.values(country.languages).some(lang => lang.toLowerCase().includes(term));
}

function matchesCurrencySearch(country, currencyTerm) {
    if (!currencyTerm || !country.currencies) return true;
    const term = currencyTerm.toLowerCase().trim();
    return Object.keys(country.currencies).some(curr => curr.toLowerCase().includes(term)) ||
           Object.values(country.currencies).some(curr => curr.name && curr.name.toLowerCase().includes(term));
}

function matchesTimezoneSearch(country, timezoneTerm) {
    if (!timezoneTerm || !country.timezones) return true;
    const term = timezoneTerm.toLowerCase().trim();
    return country.timezones.some(tz => tz.toLowerCase().includes(term));
}

function toggleMapView() {
    mapView = !mapView;
    mapToggle.classList.toggle('active', mapView);
    
    if (mapView) {
        showMap();
    } else {
        hideMap();
    }
}

function showMap() {
    countriesGrid.style.display = 'none';
    mapContainer.style.display = 'block';
    
    if (!map) {
        initializeMap();
    }
    
    updateMapMarkers();
}

function hideMap() {
    mapContainer.style.display = 'none';
    countriesGrid.style.display = 'grid';
}

function initializeMap() {
    map = L.map('worldMap').setView([20, 0], 2);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    
    if (document.body.classList.contains('dark-mode')) {
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            attribution: '© OpenStreetMap contributors, © CARTO'
        }).addTo(map);
    }
    
    map.on('click', handleMapClick);
}

async function handleMapClick(e) {
    const { lat, lng } = e.latlng;
    
    const loadingPopup = L.popup()
        .setLatLng([lat, lng])
        .setContent('<div style="text-align: center;"><i class="fas fa-spinner fa-spin"></i><br>Finding country...</div>')
        .openOn(map);
    
    try {
        const country = await findCountryAtCoordinates(lat, lng);
        
        if (country) {
            map.closePopup(loadingPopup);
            
            const isFavorite = favorites.includes(country.cca3);
            const markerColor = isFavorite ? '#ff6b6b' : '#667eea';
            
            const popup = L.popup()
                .setLatLng([lat, lng])
                .setContent(`
                    <div style="text-align: center;">
                        <img src="${country.flags.svg}" alt="${country.name.common}" style="width: 50px; height: 30px; margin-bottom: 10px;">
                        <h3 style="margin: 0 0 5px 0;">${country.name.common}</h3>
                        <p style="margin: 0; color: #666;">${country.capital?.[0] || 'N/A'}</p>
                        <p style="margin: 5px 0; font-size: 12px; color: #888;">Population: ${formatNumber(country.population)}</p>
                        <button onclick="openCountryModal('${country.cca3}')" style="margin-top: 10px; padding: 5px 10px; background: #667eea; color: white; border: none; border-radius: 5px; cursor: pointer;">
                            View Details
                        </button>
                    </div>
                `)
                .openOn(map);
                
            const tempMarker = L.circleMarker([lat, lng], {
                radius: 6,
                fillColor: markerColor,
                color: '#fff',
                weight: 2,
                opacity: 1,
                fillOpacity: 0.8
            }).addTo(map);
            
            popup.on('remove', () => {
                map.removeLayer(tempMarker);
            });
            
        } else {
            map.closePopup(loadingPopup);
            L.popup()
                .setLatLng([lat, lng])
                .setContent('<div style="text-align: center;"><i class="fas fa-question-circle"></i><br>No country found at this location</div>')
                .openOn(map);
        }
    } catch (error) {
        console.error('Error finding country at coordinates:', error);
        map.closePopup(loadingPopup);
        L.popup()
            .setLatLng([lat, lng])
            .setContent('<div style="text-align: center;"><i class="fas fa-exclamation-triangle"></i><br>Error finding country</div>')
            .openOn(map);
    }
}

async function findCountryAtCoordinates(lat, lng) {
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=3&addressdetails=1`);
        const data = await response.json();
        
        if (data && data.address && data.address.country_code) {
            const countryCode = data.address.country_code.toUpperCase();
            
            const country = allCountries.find(c => 
                c.cca3 === countryCode || 
                c.cca2 === countryCode ||
                c.name.common.toLowerCase().includes(data.address.country?.toLowerCase()) ||
                c.name.official.toLowerCase().includes(data.address.country?.toLowerCase())
            );
            
            return country || null;
        }
        
        return null;
    } catch (error) {
        console.error('Reverse geocoding error:', error);
        return null;
    }
}

function updateMapMarkers() {
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];
    
    filteredCountries.forEach(country => {
        const coords = getCountryCoordinates(country.cca3);
        if (coords) {
            const isFavorite = favorites.includes(country.cca3);
            const markerColor = isFavorite ? '#ff6b6b' : '#667eea';
            
            const marker = L.circleMarker(coords, {
                radius: 8,
                fillColor: markerColor,
                color: '#fff',
                weight: 2,
                opacity: 1,
                fillOpacity: 0.8
            }).addTo(map);
            
            marker.bindPopup(`
                <div style="text-align: center;">
                    <img src="${country.flags.svg}" alt="${country.name.common}" style="width: 50px; height: 30px; margin-bottom: 10px;">
                    <h3 style="margin: 0 0 5px 0;">${country.name.common}</h3>
                    <p style="margin: 0; color: #666;">${country.capital?.[0] || 'N/A'}</p>
                    <button onclick="openCountryModal('${country.cca3}')" style="margin-top: 10px; padding: 5px 10px; background: #667eea; color: white; border: none; border-radius: 5px; cursor: pointer;">
                        View Details
                    </button>
                </div>
            `);
            
            markers.push(marker);
        }
    });
}

function getCountryCoordinates(countryCode) {
    const coordinates = {
        'USA': [39.8283, -98.5795],
        'CAN': [56.1304, -106.3468],
        'GBR': [55.3781, -3.4360],
        'FRA': [46.2276, 2.2137],
        'DEU': [51.1657, 10.4515],
        'ITA': [41.8719, 12.5674],
        'ESP': [40.4637, -3.7492],
        'JPN': [36.2048, 138.2529],
        'CHN': [35.8617, 104.1954],
        'IND': [20.5937, 78.9629],
        'BRA': [14.2350, -51.9253],
        'AUS': [-25.2744, 133.7751],
        'RUS': [61.5240, 105.3188],
        'ZAF': [-30.5595, 22.9375],
        'MEX': [23.6345, -102.5528],
        'ARG': [-38.4161, -63.6167],
        'CHL': [-35.6751, -71.5430],
        'PER': [-9.1900, -75.0152],
        'COL': [4.5709, -74.2973],
        'VEN': [6.4238, -66.5897]
    };
    
    return coordinates[countryCode] || null;
}

function resetMapView() {
    if (map) {
        map.setView([20, 0], 2);
    }
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        mapContainer.requestFullscreen();
        fullscreenMap.innerHTML = '<i class="fas fa-compress"></i>';
    } else {
        document.exitFullscreen();
        fullscreenMap.innerHTML = '<i class="fas fa-expand"></i>';
    }
}
