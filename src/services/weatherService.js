const https = require('https');

const fetchWeather = (lat, lon) => {
    return new Promise((resolve, reject) => {
        const apiKey = process.env.OPENWEATHER_API_KEY;
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;

        https.get(url, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    if (parsed.cod !== 200) {
                        return reject(new Error(`Weather API error: ${parsed.message}`));
                    }
                    resolve({
                        tempC: parsed.main.temp,
                        condition: parsed.weather[0].description,
                        humidity: parsed.main.humidity,
                        windSpeed: parsed.wind.speed
                    });
                } catch (err) {
                    reject(err);
                }
            });
        }).on('error', reject);
    });
};

module.exports = { fetchWeather };