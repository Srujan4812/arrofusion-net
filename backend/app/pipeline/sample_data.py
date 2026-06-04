import pandas as pd
import numpy as np
import datetime
import os

def generate_sample_ncr_dataset(output_path: str = "backend/data/sample_ncr_pm25.csv") -> str:
    """
    Generates a highly realistic spatiotemporal air quality dataset for Delhi NCR
    with weather, traffic, crop burning, and Diwali festival simulation.
    """
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    # 30 days of hourly data = 720 hours
    start_date = datetime.datetime(2025, 10, 15, 0, 0)
    timestamps = [start_date + datetime.timedelta(hours=i) for i in range(720)]
    
    np.random.seed(42)
    
    data = []
    for t in timestamps:
        hour = t.hour
        dayofweek = t.weekday()
        month = t.month
        
        # 1. Base meteorology
        # Temperature: diurnal cycle (min at 5 AM, max at 3 PM)
        temp_base = 25.0 - 5.0 * np.cos(2 * np.pi * (hour - 5) / 24)
        temperature = temp_base + np.random.normal(0, 1.0)
        
        # Humidity: inverse to temperature
        humidity = 60.0 + 20.0 * np.cos(2 * np.pi * (hour - 5) / 24) + np.random.normal(0, 2.0)
        humidity = np.clip(humidity, 10.0, 95.0)
        
        # Wind: speed and direction
        wind_speed = max(1.5, 8.0 - 4.0 * np.sin(2 * np.pi * hour / 24) + np.random.normal(0, 1.0))
        # Wind direction: oscillates around 315 deg (NW wind carrying stubble smoke)
        wind_direction = (315.0 + np.random.normal(0, 15.0)) % 360.0
        
        # 2. External pollution drivers
        # Traffic index: spikes at 9 AM and 6 PM
        is_weekend = 1.0 if dayofweek >= 5 else 0.0
        traffic_base = 0.2 if is_weekend else 0.4
        if 8 <= hour <= 10 or 17 <= hour <= 19:
            traffic_base += 0.5
        traffic = max(0.1, traffic_base + np.random.normal(0, 0.05))
        
        # Fire count (Punjab crop burning): high in late October / November
        fire_active = 1.0 if (month == 10 and t.day >= 25) or month == 11 else 0.0
        fire_base = 150.0 if fire_active else 10.0
        fire_count = max(0, int(fire_base + np.random.poisson(20) if fire_active else np.random.poisson(2)))
        
        # Festival event (Diwali): November 1st after 6 PM (hour 18)
        festival = 0.0
        if month == 11 and t.day == 1 and hour >= 18:
            festival = 1.0
            
        # 3. Target PM2.5 calculation based on physics and drivers
        # Inversion effect: cold temp & high humidity traps pollution
        inversion = (100.0 - temperature) * (humidity / 100.0) * 1.5
        
        # Dispersion: high wind speed reduces PM2.5
        dispersion = 1.0 / (wind_speed + 0.5)
        
        # Emitted pollution components
        traffic_emission = traffic * 120.0
        fire_emission = fire_count * 0.8
        festival_emission = festival * 800.0 # fireworks cause massive spike
        
        pm25 = (50.0 + inversion + traffic_emission + fire_emission + festival_emission) * dispersion * 1.8
        pm25 = max(5.0, pm25 + np.random.normal(0, 8.0))
        
        # Correlated PM10
        pm10 = pm25 * 1.6 + np.random.normal(0, 12.0)
        pm10 = max(10.0, pm10)
        
        # Inject occasional null values (2%) to test preprocessing interpolation
        if np.random.random() < 0.02:
            pm25 = np.nan
        if np.random.random() < 0.01:
            temperature = np.nan

        data.append({
            "timestamp": t.strftime("%Y-%m-%d %H:%M:%S"),
            "pm25": pm25 if not np.isnan(pm25) else None,
            "pm10": pm10,
            "temperature": temperature if not np.isnan(temperature) else None,
            "humidity": humidity,
            "wind_speed": wind_speed,
            "wind_direction": wind_direction,
            "traffic": traffic,
            "fire_count": fire_count,
            "festival": festival
        })
        
    df = pd.DataFrame(data)
    df.to_csv(output_path, index=False)
    print(f"Sample dataset generated at: {output_path} ({len(df)} rows)")
    return output_path

if __name__ == "__main__":
    generate_sample_ncr_dataset()
