import pandas as pd
import numpy as np
import io
import json

def validate_and_profile_dataset(file_content: bytes, filename: str) -> dict:
    """
    Validates uploaded file (CSV, Parquet or Excel) and returns a detailed data profile.
    """
    try:
        if filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(file_content))
        elif filename.endswith((".xlsx", ".xls")):
            df = pd.read_excel(io.BytesIO(file_content))
        elif filename.endswith(".parquet"):
            df = pd.read_parquet(io.BytesIO(file_content))
        else:
            raise ValueError("Unsupported file format. Please upload CSV, Excel, or Parquet.")
    except Exception as e:
        return {
            "success": False,
            "error": f"Failed to parse file: {str(e)}",
            "stats": {}
        }

    row_count, col_count = df.shape
    if row_count == 0 or col_count == 0:
        return {
            "success": False,
            "error": "Dataset is empty.",
            "stats": {}
        }

    # Identify potential columns
    cols = df.columns.tolist()
    column_mapping = detect_columns(cols)
    
    # Analyze missing values
    missing_counts = df.isnull().sum().to_dict()
    missing_percentages = (df.isnull().sum() / row_count * 100).to_dict()
    
    # Analyze duplicates
    duplicate_count = int(df.duplicated().sum())
    duplicate_percent = float(duplicate_count / row_count * 100)
    
    # Analyze outliers using IQR (for numerical columns)
    outlier_counts = {}
    numerical_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    
    for col in numerical_cols:
        q1 = df[col].quantile(0.25)
        q3 = df[col].quantile(0.75)
        iqr = q3 - q1
        lower_bound = q1 - 1.5 * iqr
        upper_bound = q3 + 1.5 * iqr
        outliers = df[(df[col] < lower_bound) | (df[col] > upper_bound)]
        outlier_counts[col] = int(len(outliers))

    # Calculate overall data quality score (starts at 100, drops with issues)
    avg_missing_pct = np.mean(list(missing_percentages.values())) if missing_percentages else 0
    total_outliers = sum(outlier_counts.values())
    outlier_pct = float(total_outliers / (row_count * len(numerical_cols)) * 100) if numerical_cols else 0
    
    quality_score = 100.0 - (avg_missing_pct * 0.8) - (duplicate_percent * 1.5) - (outlier_pct * 0.5)
    quality_score = max(0.0, min(100.0, quality_score))

    # Feature statistics
    stats = {}
    for col in cols:
        col_data = df[col]
        dtype = str(col_data.dtype)
        if col_data.dtype.kind in 'iufc':
            stats[col] = {
                "type": "numeric",
                "mean": float(col_data.mean()) if not col_data.isnull().all() else 0,
                "min": float(col_data.min()) if not col_data.isnull().all() else 0,
                "max": float(col_data.max()) if not col_data.isnull().all() else 0,
                "std": float(col_data.std()) if not col_data.isnull().all() else 0,
                "missing_pct": missing_percentages[col],
                "outliers": outlier_counts.get(col, 0)
            }
        else:
            stats[col] = {
                "type": "categorical/temporal",
                "unique_values": int(col_data.nunique()),
                "missing_pct": missing_percentages[col],
                "outliers": 0
            }

    # Data preview (first 10 rows)
    preview = df.head(10).replace({np.nan: None}).to_dict(orient="records")

    return {
        "success": True,
        "filename": filename,
        "row_count": row_count,
        "col_count": col_count,
        "duplicate_count": duplicate_count,
        "quality_score": round(quality_score, 2),
        "column_mapping": column_mapping,
        "statistics": stats,
        "preview": preview
    }

def detect_columns(columns: list) -> dict:
    """
    Tries to map columns to domain concepts.
    """
    mapping = {
        "timestamp": "",
        "pm25": "",
        "pm10": "",
        "temperature": "",
        "humidity": "",
        "wind_speed": "",
        "wind_direction": "",
        "traffic": "",
        "fire_count": "",
        "festival": ""
    }
    
    col_lower = [c.lower() for c in columns]
    
    for i, col in enumerate(columns):
        cl = col_lower[i]
        if "time" in cl or "date" in cl or cl == "ts":
            mapping["timestamp"] = col
        elif "pm2.5" in cl or "pm25" in cl or cl == "pm2_5":
            mapping["pm25"] = col
        elif "pm10" in cl or cl == "pm10":
            mapping["pm10"] = col
        elif "temp" in cl or "t" == cl:
            mapping["temperature"] = col
        elif "humid" in cl or "rh" in cl:
            mapping["humidity"] = col
        elif "wind" in cl and ("speed" in cl or "ws" in cl):
            mapping["wind_speed"] = col
        elif "wind" in cl and ("dir" in cl or "wd" in cl):
            mapping["wind_direction"] = col
        elif "traffic" in cl or "vehic" in cl or "rush" in cl:
            mapping["traffic"] = col
        elif "fire" in cl or "stubble" in cl or "count" in cl:
            mapping["fire_count"] = col
        elif "fest" in cl or "diwali" in cl or "holiday" in cl:
            mapping["festival"] = col

    # Fallbacks: search first match
    for key, val in mapping.items():
        if not val:
            for col in columns:
                cl = col.lower()
                if key in cl:
                    mapping[key] = col
                    break
                    
    return mapping
