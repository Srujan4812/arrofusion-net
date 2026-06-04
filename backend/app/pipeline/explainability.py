import torch
import numpy as np

def compute_gradient_shap(model, inputs: tuple, factor_names: list) -> dict:
    """
    Computes gradient-based feature attribution (Saliency/Integrated Gradients approximation)
    representing the contribution percentage of external causal factors.
    """
    model.eval()
    
    # Enable gradients
    x_lf, x_mf, x_hf, x_node_feat, adj_base, x_spat_grid = inputs
    
    x_lf.requires_grad_()
    x_mf.requires_grad_()
    x_hf.requires_grad_()
    x_node_feat.requires_grad_()
    x_spat_grid.requires_grad_()
    
    # Forward pass
    forecast, attn_weights = model(x_lf, x_mf, x_hf, x_node_feat, adj_base, x_spat_grid)
    
    # Target: sum of predicted PM2.5 values over the horizon
    target = forecast.sum()
    
    # Backpropagate to inputs
    target.backward()
    
    # Collect gradients
    grad_lf = x_lf.grad.abs().mean(dim=(0, 1)).detach().cpu().numpy() # (7 features)
    grad_mf = x_mf.grad.abs().mean(dim=(0, 1)).detach().cpu().numpy()
    grad_hf = x_hf.grad.abs().mean(dim=(0, 1)).detach().cpu().numpy()
    
    # Average across frequency bands
    total_grad = (grad_lf + grad_mf + grad_hf) / 3.0
    
    # Map features to our factors:
    # 7 features in order: PM2.5 (autoregressive), Temperature, Humidity, Wind Speed, Traffic, Fire Count, Festival
    raw_scores = {
        "PM2.5 Baseline": float(total_grad[0]),
        "Meteorology (Temp/Hum)": float(total_grad[1] + total_grad[2]),
        "Wind Transport": float(total_grad[3]),
        "Traffic Emissions": float(total_grad[4]),
        "Agricultural Stubble Fires": float(total_grad[5]),
        "Festival / Fireworks": float(total_grad[6])
    }
    
    # Normalize scores to sum to 100%
    total_val = sum(raw_scores.values()) + 1e-6
    percentage_attribution = {}
    for factor, score in raw_scores.items():
        percentage_attribution[factor] = round((score / total_val) * 100, 2)
        
    return {
        "attributions": percentage_attribution,
        "causal_attention_weights": attn_weights[0].detach().cpu().tolist() if len(attn_weights) > 0 else []
    }
