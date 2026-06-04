import pandas as pd
import numpy as np

# Coordinates of known cities across India and globally
KNOWN_CITIES = {
    "delhi": (28.6139, 77.2090),
    "noida": (28.5700, 77.3200),
    "gurugram": (28.4595, 77.0266),
    "faridabad": (28.4089, 77.3178),
    "ghaziabad": (28.6692, 77.4538),
    "punjab fires": (30.9010, 75.8573),
    "haryana fires": (29.0588, 76.0856),
    "mumbai": (19.0760, 72.8777),
    "bengaluru": (12.9716, 77.5946),
    "bangalore": (12.9716, 77.5946),
    "kolkata": (22.5726, 88.3639),
    "chennai": (13.0827, 80.2707),
    "hyderabad": (17.3850, 78.4867),
    "pune": (18.5204, 73.8567),
    "ahmedabad": (23.0225, 72.5714),
    "jaipur": (26.9124, 75.7873),
    "lucknow": (26.8467, 80.9462),
    "new york": (40.7128, -74.0060),
    "london": (51.5074, -0.1278),
    "beijing": (39.9042, 116.4074),
}

def generate_spatial_graph(df: pd.DataFrame = None, column_mapping: dict = None, wind_speed: float = 12.0, wind_dir_deg: float = 315.0) -> dict:
    """
    Generates nodes and edge weights based on distance and wind influence.
    Wind Direction is specified in degrees (0 = North, 90 = East, 180 = South, 270 = West).
    Supports dynamic coordinates extraction from df.
    """
    station_coords = {}
    
    # Try to find a column containing station names
    station_col = None
    if df is not None:
        for col in df.columns:
            if col.lower() in ["station", "city", "location", "sensor", "place", "site"]:
                station_col = col
                break
                
    # Try to find coordinate columns
    lat_col = None
    lon_col = None
    if df is not None:
        for col in df.columns:
            col_l = col.lower()
            if col_l in ["latitude", "lat", "latitude_deg"]:
                lat_col = col
            elif col_l in ["longitude", "lon", "lng", "longitude_deg"]:
                lon_col = col

    # Check center coordinates
    center_lat, center_lon = 28.6139, 77.2090  # Default Delhi NCR
    if df is not None and lat_col and lon_col:
        mean_lat = df[lat_col].mean()
        mean_lon = df[lon_col].mean()
        if not np.isnan(mean_lat) and not np.isnan(mean_lon):
            center_lat, center_lon = float(mean_lat), float(mean_lon)

    # Resolve stations from categorical column
    if df is not None and station_col:
        unique_stations = [str(s).strip() for s in df[station_col].dropna().unique() if str(s).strip() != ""]
        if unique_stations:
            for i, station in enumerate(unique_stations):
                # Try coordinates from df
                if lat_col and lon_col:
                    s_df = df[df[station_col] == station]
                    s_lat = s_df[lat_col].mean()
                    s_lon = s_df[lon_col].mean()
                    if not np.isnan(s_lat) and not np.isnan(s_lon):
                        station_coords[station] = (float(s_lat), float(s_lon))
                        continue
                
                # Check known cities
                found_known = False
                for k_city, coords in KNOWN_CITIES.items():
                    if k_city in station.lower():
                        station_coords[station] = coords
                        found_known = True
                        break
                
                if not found_known:
                    # Polar project
                    angle = (2 * np.pi * i) / len(unique_stations)
                    lat = center_lat + 0.12 * np.cos(angle)
                    lon = center_lon + 0.12 * np.sin(angle)
                    station_coords[station] = (lat, lon)
    
    # If no station column is found, check if there are columns corresponding to stations
    # (e.g. columns named City_pm25, Noida_pm25, etc.)
    if not station_coords and df is not None:
        detected_stations = []
        for col in df.columns:
            for city in KNOWN_CITIES.keys():
                if city.lower() in col.lower() and city.lower() not in ["wind_speed", "wind_direction"]:
                    c_name = city.title()
                    if c_name not in detected_stations:
                        detected_stations.append(c_name)
                        station_coords[c_name] = KNOWN_CITIES[city]
                        
    # If we still have no stations or only 1 station, generate simulated radial nodes around the center
    if len(station_coords) <= 1:
        center_name = "Central Station"
        if df is not None:
            if station_col and len(df[station_col].dropna().unique()) > 0:
                center_name = str(df[station_col].dropna().iloc[0])
            elif "filename" in df.attrs:
                fname = df.attrs["filename"].lower()
                for city in KNOWN_CITIES.keys():
                    if city in fname:
                        center_name = city.title()
                        center_lat, center_lon = KNOWN_CITIES[city]
                        break
                        
        station_coords = {
            center_name: (center_lat, center_lon),
            f"North {center_name} Sensor": (center_lat + 0.08, center_lon),
            f"East {center_name} Sensor": (center_lat, center_lon + 0.09),
            f"South {center_name} Sensor": (center_lat - 0.08, center_lon),
            f"West {center_name} Sensor": (center_lat, center_lon - 0.09),
            "Regional Source A": (center_lat + 0.25, center_lon - 0.22),
            "Regional Source B": (center_lat + 0.15, center_lon - 0.18)
        }

    nodes = []
    for city, (lat, lon) in station_coords.items():
        nodes.append({
            "id": city,
            "label": city,
            "lat": lat,
            "lon": lon,
            "is_fire_source": "Source" in city or "Fires" in city or "Burning" in city
        })

    # Wind unit vector
    wind_rad = np.radians(wind_dir_deg)
    wind_dx = np.sin(wind_rad)
    wind_dy = np.cos(wind_rad)

    edges = []
    node_names = list(station_coords.keys())
    
    for i in range(len(node_names)):
        for j in range(len(node_names)):
            if i == j:
                continue
            
            city_a = node_names[i]
            city_b = node_names[j]
            lat_a, lon_a = station_coords[city_a]
            lat_b, lon_b = station_coords[city_b]

            # 1. Distance weight (Euclidean approximation)
            dist = np.sqrt((lat_b - lat_a)**2 + (lon_b - lon_a)**2)
            dist_km = dist * 111.0 # 1 degree ≈ 111 km
            
            # Gaussian kernel for distance: closer = stronger base connection
            sigma = 50.0 # scale factor in km
            w_dist = np.exp(-dist_km / sigma)

            # 2. Wind transport weight
            # Vector from A to B
            dy = lat_b - lat_a
            dx = lon_b - lon_a
            norm = np.sqrt(dx**2 + dy**2)
            
            w_wind = 0.0
            if norm > 0:
                dx_norm = dx / norm
                dy_norm = dy / norm
                
                # Dot product between wind vector and connection vector
                dot = (dx_norm * wind_dx) + (dy_norm * wind_dy)
                w_wind = max(0.0, dot) * (wind_speed / 20.0)

            # Final edge weight (Distance + Wind influence)
            edge_weight = w_dist * 0.4
            is_a_source = "Source" in city_a or "Fires" in city_a
            is_b_source = "Source" in city_b or "Fires" in city_b
            if is_a_source and not is_b_source:
                edge_weight += w_wind * 0.6
            else:
                edge_weight += w_wind * 0.3

            edge_weight = float(np.clip(edge_weight, 0.0, 1.0))

            if edge_weight > 0.05: # Threshold to keep graph sparse/clean
                edges.append({
                    "source": city_a,
                    "target": city_b,
                    "distance_km": float(round(dist_km, 1)),
                    "weight": float(round(edge_weight, 3)),
                    "wind_influence": float(round(w_wind, 3))
                })

    return {
        "nodes": nodes,
        "edges": edges,
        "wind_speed": wind_speed,
        "wind_dir_deg": wind_dir_deg
    }



def generate_grid_maps(df: pd.DataFrame, pm25_col: str, grid_size: int = 5) -> np.ndarray:
    """
    Simulates spatial grid heatmaps [GridSize x GridSize] for ConvLSTM.
    Based on central PM2.5 readings, we simulate spatial dispersion using a Gaussian kernel.
    """
    pm25_values = df[pm25_col].values
    num_timesteps = len(pm25_values)
    
    # Initialize grid sequence: (T, GridSize, GridSize)
    grids = np.zeros((num_timesteps, grid_size, grid_size))
    
    # Define a center of pollution (e.g. index [2, 2]) and diffuse outwards
    cx, cy = grid_size // 2, grid_size // 2
    
    for t in range(num_timesteps):
        base_val = pm25_values[t]
        for x in range(grid_size):
            for y in range(grid_size):
                dist = np.sqrt((x - cx)**2 + (y - cy)**2)
                # Gaussian drop-off with a minor random perturbation (wind turbulence simulation)
                turb = np.random.normal(0, 0.05)
                grids[t, x, y] = base_val * np.exp(-dist / 1.5) + turb
                grids[t, x, y] = max(0.0, grids[t, x, y])
                
    return grids

def generate_sequences(df: pd.DataFrame, grids: np.ndarray, column_mapping: dict, 
                       lookback: int = 24, horizon: int = 24) -> tuple:
    """
    Generates time sequences for training/inference.
    Inputs:
      - df: Preprocessed dataframe
      - grids: (T, H, W) spatial heatmaps
    Returns:
      - X_temp: (N, T, NumFeatures) temporal features for Transformer
      - X_spat: (N, T, 1, H, W) spatial grid sequences for ConvLSTM
      - y: (N, horizon) target predictions (PM2.5)
    """
    pm25_col = column_mapping.get("pm25")
    temp_cols = [
        column_mapping.get("temperature"),
        column_mapping.get("humidity"),
        column_mapping.get("wind_speed"),
        column_mapping.get("traffic"),
        column_mapping.get("fire_count"),
        column_mapping.get("festival")
    ]
    # Filter valid columns
    temp_cols = [c for c in temp_cols if c and c in df.columns]
    
    # Combine target and features
    features = [pm25_col] + temp_cols
    feat_data = df[features].values
    
    X_temp_list = []
    X_spat_list = []
    y_list = []
    
    total_len = len(df)
    for i in range(total_len - lookback - horizon + 1):
        # Slice input time window
        x_t = feat_data[i : i + lookback]
        x_s = grids[i : i + lookback] # (lookback, H, W)
        # Expand channel dimension for spatial grid: (lookback, 1, H, W)
        x_s = np.expand_dims(x_s, axis=1)
        
        # Target PM2.5 forecast sequence
        y_val = df[pm25_col].values[i + lookback : i + lookback + horizon]
        
        X_temp_list.append(x_t)
        X_spat_list.append(x_s)
        y_list.append(y_val)
        
    return (np.array(X_temp_list, dtype=np.float32), 
            np.array(X_spat_list, dtype=np.float32), 
            np.array(y_list, dtype=np.float32))

def add_event_encodings(df: pd.DataFrame, ts_col: str) -> pd.DataFrame:
    """
    Adds calendar and event-based encodings to the dataframe.
    """
    df = df.copy()
    times = pd.to_datetime(df[ts_col])
    
    # Rush Hour Flag (morning 8-10, evening 17-20)
    df["rush_hour"] = times.dt.hour.apply(lambda h: 1.0 if (8 <= h <= 10 or 17 <= h <= 20) else 0.0)
    
    # Weekend Flag (Saturday/Sunday)
    df["is_weekend"] = times.dt.dayofweek.apply(lambda d: 1.0 if d >= 5 else 0.0)
    
    # Stubble Burning Season Flag (October - November)
    df["stubble_burning_season"] = times.dt.month.apply(lambda m: 1.0 if m in [10, 11] else 0.0)
    
    # Festival Flag (Simulated Diwali event around late October/early November or specific rows)
    # We will simulate high festival activity during late-evening hours in November
    df["festival_event"] = 0.0
    for idx, row in df.iterrows():
        t = times.iloc[idx]
        # Simulate Diwali peak on November 1st & 2nd after 6 PM
        if t.month == 11 and t.day in [1, 2] and t.hour >= 18:
            df.at[idx, "festival_event"] = 1.0
            
    return df
