const readline = require("node:readline/promises");

async function fetchJson(url, apiName) {
  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  } catch {
    throw new Error(`Network error: could not reach the ${apiName}. Check your internet connection.`);
  }

  if (response.status === 401) {
    throw new Error(`${apiName}: invalid or inactive API key.`);
  }
  if (!response.ok) {
    throw new Error(`${apiName} is unavailable (HTTP ${response.status}).`);
  }

  try {
    return await response.json();
  } catch {
    throw new Error(`${apiName}: could not read the response.`);
  }
}

// 1) Geocoding API: من اسم الدولة نجيب خط الطول والعرض
async function getCountry(name) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=10&language=en`;
  const data = await fetchJson(url, "Geocoding API");

  // الكود اللي بيبدأ بـ PCL معناه دولة مش مدينة
  const country = data.results?.find((place) => place.feature_code?.startsWith("PCL"));

  if (!country) {
    throw new Error(`Country "${name}" was not found.`);
  }
  return country;
}

// 2) Open-Meteo: درجة الحرارة الحالية مجانًا للاستخدام غير التجاري، بدون API key
async function getTemperature(latitude, longitude) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m&temperature_unit=celsius`;
  const data = await fetchJson(url, "Weather API");
  const temperature = data.current?.temperature_2m;
  if (!Number.isFinite(temperature)) {
    throw new Error("Weather API: temperature is unavailable.");
  }
  return temperature;
}

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  try {
    const name = (await rl.question("Enter a country name: ")).trim();
    if (!name) {
      throw new Error("Please enter a country name.");
    }

    const country = await getCountry(name);
    const temperature = await getTemperature(country.latitude, country.longitude);

    console.log("\n==============================");
    console.log(`Country     : ${country.name}`);
    console.log(`Temperature : ${temperature} °C`);
    console.log(`Latitude    : ${country.latitude}`);
    console.log(`Longitude   : ${country.longitude}`);
    console.log("Weather data: Open-Meteo (https://open-meteo.com/)");
    console.log("==============================");
  } catch (error) {
    console.error(`\nError: ${error.message}`);
  } finally {
    rl.close();
  }
}

main();
