import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler, StandardScaler

def preprocess_dataset(file_content: bytes, filename: str, column_mapping: dict, config: dict = None) -> dict:
    """
    Cleans, imputes, and normalizes the dataset.
    Returns:
      - Cleaned data (dict)
      - Metrics showing improvement (missing reduced, outliers capped)
      - Original vs Cleaned comparison samples
    """
    if config is None:
        config = {
            "impute_method": "interpolate",  # interpolate, mean, drop
            "handle_outliers": "clip",       # clip, drop, none
            "scaling_method": "minmax"       # minmax, standard, none
        }

    try:
        if filename.endswith(".csv"):
            df = pd.read_csv(io_BytesIO_if_import(file_content))
        elif filename.endswith((".xlsx", ".xls")):
            df = pd.read_excel(io_BytesIO_if_import(file_content))
        elif filename.endswith(".parquet"):
            df = pd.read_parquet(io_BytesIO_if_import(file_content))
        else:
            raise ValueError("Unsupported format")
    except Exception as e:
        # Fallback if raw bytes already parsed
        if isinstance(file_content, pd.DataFrame):
            df = file_content.copy()
        else:
            return {"success": False, "error": str(e)}

    # 1. Duplicate Removal
    initial_rows = len(df)
    df = df.drop_duplicates()
    dedup_rows = len(df)
    duplicates_removed = initial_rows - dedup_rows

    # Ensure timestamp column is parsed
    ts_col = column_mapping.get("timestamp")
    if ts_col in df.columns:
        df[ts_col] = pd.to_datetime(df[ts_col])
        df = df.sort_values(by=ts_col).reset_index(drop=True)

    # 2. Missing Value Imputation
    missing_before = df.isnull().sum().sum()
    
    # Impute numeric columns
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    for col in numeric_cols:
        if df[col].isnull().any():
            if config["impute_method"] == "interpolate":
                df[col] = df[col].interpolate(method="linear").bfill().ffill()
            elif config["impute_method"] == "mean":
                df[col] = df[col].fillna(df[col].mean())
            elif config["impute_method"] == "drop":
                df = df.dropna(subset=[col])
                
    missing_after = df.isnull().sum().sum()
    imputed_count = int(missing_before - missing_after)

    # 3. Outlier Handling (IQR Capping)
    outliers_capped = 0
    df_before_outlier = df.copy()
    
    if config["handle_outliers"] == "clip":
        for col in numeric_cols:
            q1 = df[col].quantile(0.25)
            q3 = df[col].quantile(0.75)
            iqr = q3 - q1
            lower_bound = q1 - 1.5 * iqr
            upper_bound = q3 + 1.5 * iqr
            
            # Count outliers
            outliers_mask = (df[col] < lower_bound) | (df[col] > upper_bound)
            outliers_capped += int(outliers_mask.sum())
            
            # Clip
            df[col] = np.clip(df[col], lower_bound, upper_bound)

    # 4. Feature Scaling (only on target and features we'll feed to model)
    # We will normalize numeric variables
    scaled_params = {}
    df_scaled = df.copy()
    
    # Let's scale PM2.5 specifically
    target_col = column_mapping.get("pm25")
    if target_col in df.columns:
        if config["scaling_method"] == "minmax":
            scaler = MinMaxScaler()
            df_scaled[target_col] = scaler.fit_transform(df[[target_col]])
            scaled_params[target_col] = {
                "method": "minmax",
                "min": float(scaler.data_min_[0]),
                "max": float(scaler.data_max_[0])
            }
        elif config["scaling_method"] == "standard":
            scaler = StandardScaler()
            df_scaled[target_col] = scaler.fit_transform(df[[target_col]])
            scaled_params[target_col] = {
                "method": "standard",
                "mean": float(scaler.mean_[0]),
                "var": float(scaler.var_[0])
            }

    # Prepare comparison datasets for visualization
    # We'll select a small slice (first 50 records) to display side-by-side
    slice_len = min(50, len(df))
    original_slice = df_before_outlier.head(slice_len).replace({np.nan: None}).to_dict(orient="records")
    cleaned_slice = df.head(slice_len).replace({np.nan: None}).to_dict(orient="records")

    return {
        "success": True,
        "metrics": {
            "duplicates_removed": duplicates_removed,
            "missing_before": int(missing_before),
            "missing_after": int(missing_after),
            "imputed_count": imputed_count,
            "outliers_capped": outliers_capped,
            "final_row_count": len(df)
        },
        "scaling_parameters": scaled_params,
        "original_slice": original_slice,
        "cleaned_slice": cleaned_slice,
        "cleaned_dataframe": df # Hold reference to use in subsequent pipeline steps
    }

def io_BytesIO_if_import(content):
    import io
    if isinstance(content, bytes):
        return io.BytesIO(content)
    return content
