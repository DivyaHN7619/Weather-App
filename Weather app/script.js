const apiKey = "8f789556b580966d03ef94d0191f24a8";
let currentUnit = localStorage.getItem("unit") || "metric"; // "metric" = Celsius, "imperial" = Fahrenheit
const unitSymbol = currentUnit === "metric" ? "°C" : "°F";

function getWeather() {
  const city = document.getElementById("cityInput").value.trim();
  if (!city) return;

  const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=${currentUnit}`;
  const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${apiKey}&units=${currentUnit}`;


  fetch(currentUrl)
    .then(currentRes => {
      if (!currentRes.ok) {
        return currentRes.json().then(err => {
          alert(`❌ ${err.message}`);
          throw new Error(err.message);
        });
      }
      return currentRes.json();
    })
    .then(currentData => {
      return fetch(forecastUrl)
        .then(forecastRes => {
          if (!forecastRes.ok) {
            return forecastRes.json().then(err => {
              alert(`❌ ${err.message}`);
              throw new Error(err.message);
            });
          }
          return forecastRes.json().then(forecastData => {
            // === Update current weather ===
            document.getElementById("cityName").textContent = currentData.name;
            document.getElementById("temperature").textContent = Math.round(currentData.main.temp) + "°";
            document.getElementById("weatherIcon").src = `https://openweathermap.org/img/wn/${currentData.weather[0].icon}@2x.png`;
            document.getElementById("weatherIcon").style.display = "block";
            document.getElementById("realFeel").textContent = Math.round(currentData.main.feels_like) + "°";
            document.getElementById("wind").textContent = currentData.wind.speed + " km/h";
            document.getElementById("uvIndex").textContent = "3"; // Static, or you can use UV API

            console.log("Forecast data preview:", forecastData.list.slice(0, 6));

            forecastData.list.slice(0, 6).forEach((item, index) => {
            console.log(`Hour ${index + 1}:`, item.weather[0].main, item.pop, item.rain);
            });

            // === Rain Chance based on forecast descriptions ===
            let rainChances = forecastData.list.slice(0, 6).map(item => {
            // Prefer "pop" if available
            if (typeof item.pop !== "undefined") {
                return item.pop;
            }
            // Else estimate based on rain volume
            else if (item.rain && item.rain["3h"]) {
                return Math.min(item.rain["3h"] / 3, 1); // crude conversion
            }
            return 0;
            });

            let maxRainChance = Math.max(...rainChances);
            let rainPercent = Math.round(maxRainChance * 100);

            document.getElementById("rainChance").textContent = "Chance of rain: " + rainPercent + "%";
            document.getElementById("rain").textContent = rainPercent + "%";



            // === Hourly Forecast ===
            const hourlyContainer = document.getElementById("hourlyForecast");
            hourlyContainer.innerHTML = "";
            forecastData.list.slice(0, 6).forEach(item => {
              const time = new Date(item.dt * 1000).getHours();
              hourlyContainer.innerHTML += `
                <div>
                  <p>${time}:00</p>
                  <img src="https://openweathermap.org/img/wn/${item.weather[0].icon}.png" alt="icon" />
                  <p>${Math.round(item.main.temp)}°</p>
                </div>`;
            });

            // === Weekly Forecast ===
            const weeklyContainer = document.getElementById("weeklyForecast");
            weeklyContainer.innerHTML = "";
            const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
            for (let i = 0; i < 7; i++) {
              const item = forecastData.list[i * 8]; // 8 intervals = 24 hrs
              if (!item) continue;
              const date = new Date(item.dt * 1000);
              const day = days[date.getDay()];
              weeklyContainer.innerHTML += `
                <div>
                  <p>${day}</p>
                  <img src="https://openweathermap.org/img/wn/${item.weather[0].icon}.png" alt="icon" />
                  <p>${Math.round(item.main.temp_max)}° / ${Math.round(item.main.temp_min)}°</p>
                </div>`;
            }
          });
        });
    })
    .catch(err => {
      console.error("Network/API error:", err.message);
      if (err.message.includes("NetworkError") || err.message.includes("TypeError")) {
        alert("⚠️ Could not reach weather servers. Check your internet connection.");
      }
    });
}

const citiesPanel = document.querySelector(".cities-panel");
const weatherSummary = document.querySelector(".weather-summary");
const weeklyForecast = document.querySelector(".weekly-forecast");

const nearbyCities = ["Mumbai", "Delhi", "Bengaluru", "Chennai", "Hyderabad"];

document.querySelectorAll(".menu-item").forEach(item => {
  item.addEventListener("click", () => {
    document.querySelectorAll(".menu-item").forEach(i => i.classList.remove("active"));
    item.classList.add("active");

    const label = item.querySelector("p").textContent;

    if (label === "Cities") {
      weatherSummary.style.display = "none";
      weeklyForecast.style.display = "none";
      citiesPanel.style.display = "block";
      loadNearbyCitiesWeather();
    } else {
      weatherSummary.style.display = "block";
      weeklyForecast.style.display = "block";
      citiesPanel.style.display = "none";
    }
  });
});

function loadNearbyCitiesWeather() {
  const container = document.getElementById("citiesList");
  container.innerHTML = "";

  nearbyCities.forEach(city => {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=${currentUnit}`;

    fetch(url)
      .then(res => res.json())
      .then(data => {
        const card = document.createElement("div");
        card.className = "city-card";
        card.innerHTML = `
          <h4>${data.name}</h4>
          <img src="https://openweathermap.org/img/wn/${data.weather[0].icon}.png" />
          <p>${Math.round(data.main.temp)}°C</p>
        `;
        card.onclick = () => {
        // Update input and fetch weather
        document.getElementById("cityInput").value = city;
        getWeather();

        // Switch tab UI to "Weather"
        document.querySelectorAll(".menu-item").forEach(i => i.classList.remove("active"));
        document.querySelector(".menu-item:first-child").classList.add("active"); // First item = Weather

        // Show Weather panel, hide Cities panel
        citiesPanel.style.display = "none";
        weatherSummary.style.display = "block";
        weeklyForecast.style.display = "block";
        };

        container.appendChild(card);
      })
      .catch(err => console.error("Error loading city:", city, err));
  });
}

const cityCoords = [
  { name: "Delhi", lat: 28.6139, lon: 77.2090 },
  { name: "Mumbai", lat: 19.0760, lon: 72.8777 },
  { name: "Bangalore", lat: 12.9716, lon: 77.5946 },
  { name: "Hyderabad", lat: 17.3850, lon: 78.4867 }
];


let map;

function initMap() {
  if (map) return; // Prevent reinitialization

  map = new google.maps.Map(document.getElementById("map"), {
    center: { lat: 20.5937, lng: 78.9629 }, // India center
    zoom: 4,
  });

  // Sample cities
  const cities = [
    { name: "Delhi", lat: 28.6139, lng: 77.2090 },
    { name: "Mumbai", lat: 19.0760, lng: 72.8777 },
    { name: "Bangalore", lat: 12.9716, lng: 77.5946 },
    { name: "Chennai", lat: 13.0827, lng: 80.2707 },
  ];

  cities.forEach(city => {
    const marker = new google.maps.Marker({
      position: { lat: city.lat, lng: city.lng },
      map,
      title: city.name,
    });

    marker.addListener('click', () => {
      loadCityWeather(city.name); // Reuse weather function
      document.querySelector('.menu-item:nth-child(1)').click(); // Switch to Weather tab
    });
  });
}

document.querySelectorAll('.menu-item').forEach((item, index) => {
  item.addEventListener('click', () => {
    document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
    item.classList.add('active');

    // Toggle panels
    document.querySelector('.weather-summary').style.display = index === 0 ? 'block' : 'none';
    document.querySelector('.weekly-forecast').style.display = index === 0 ? 'block' : 'none';
    document.querySelector('.search-bar').style.display = (index === 0 || index === 1) ? 'flex' : 'none';
    document.getElementById('citiesTab').style.display = index === 1 ? 'block' : 'none';
    document.getElementById('mapTab').style.display = index === 2 ? 'block' : 'none';
    document.getElementById('settingsTab').style.display = index === 3 ? 'block' : 'none';
    document.getElementById("temperature").textContent = Math.round(currentData.main.temp) + unitSymbol;


    if (index === 2) initMap();
  });
});
function loadCityWeather(city) {
  document.getElementById("cityInput").value = city;
  getWeather();

  // Switch to weather tab
  document.querySelectorAll(".menu-item").forEach(i => i.classList.remove("active"));
  document.querySelector(".menu-item:first-child").classList.add("active");

  document.querySelector('.weather-summary').style.display = 'block';
  document.querySelector('.weekly-forecast').style.display = 'block';
  document.getElementById('citiesTab').style.display = 'none';
  document.getElementById('mapTab').style.display = 'none';
}

// === Dark Mode Toggle ===
const themeToggleBtn = document.getElementById("themeToggle");
const body = document.body;

// Load saved theme from localStorage
if (localStorage.getItem("theme") === "dark") {
  body.classList.add("dark");
  themeToggleBtn.textContent = "☀️ Light Mode";
} else {
  themeToggleBtn.textContent = "🌙 Dark Mode";
}

themeToggleBtn.addEventListener("click", () => {
  body.classList.toggle("dark");
  const isDark = body.classList.contains("dark");

  // Save to localStorage
  localStorage.setItem("theme", isDark ? "dark" : "light");

  // Update button text
  themeToggleBtn.textContent = isDark ? "☀️ Light Mode" : "🌙 Dark Mode";
});

const unitToggle = document.getElementById("unitToggle");

unitToggle.addEventListener("click", () => {
  currentUnit = currentUnit === "metric" ? "imperial" : "metric";
  localStorage.setItem("unit", currentUnit);

  unitToggle.textContent = currentUnit === "metric" ? "🌡️ Switch to °F" : "🌡️ Switch to °C";

  // Reload current city if one exists
  const city = document.getElementById("cityInput").value.trim();
  if (city) getWeather();
  loadNearbyCitiesWeather(); // Refresh city list too
});