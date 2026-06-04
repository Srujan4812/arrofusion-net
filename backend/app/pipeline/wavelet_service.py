import pywt
import numpy as np

def perform_wavelet_decomposition(signal: np.ndarray, wavelet_name: str = "db4", level: int = 3) -> dict:
    """
    Decomposes a 1D time-series signal into approximation (Low Frequency) 
    and detail coefficients (Mid & High Frequencies) using Discrete Wavelet Transform (DWT).
    
    Returns reconstructed signals for each level so they can be plotted matching the original length.
    """
    signal = np.array(signal, dtype=np.float32)
    
    # 1. Multi-level DWT decomposition
    # coeffs = [cA_n, cD_n, cD_n-1, ..., cD_1]
    coeffs = pywt.wavedec(signal, wavelet_name, level=level)
    
    # Extract approximation (low freq) and details (high freqs)
    cA3 = coeffs[0]
    cD3 = coeffs[1]
    cD2 = coeffs[2]
    cD1 = coeffs[3]
    
    # 2. Reconstruct each frequency band to match original signal shape
    # To reconstruct only a specific band, we set other coefficients to zero and run waverec
    
    # Reconstruct LF (Low Frequency) - keep only cA3, zero out others
    lf_coeffs = [cA3] + [np.zeros_like(c) for c in coeffs[1:]]
    lf_reconstructed = pywt.waverec(lf_coeffs, wavelet_name)[:len(signal)]
    
    # Reconstruct MF (Medium Frequency) - keep cD3 and cD2, zero others
    mf_coeffs = [np.zeros_like(cA3), cD3, cD2, np.zeros_like(cD1)]
    mf_reconstructed = pywt.waverec(mf_coeffs, wavelet_name)[:len(signal)]
    
    # Reconstruct HF (High Frequency) - keep only cD1 (detail at level 1)
    hf_coeffs = [np.zeros_like(cA3)] + [np.zeros_like(c) for c in coeffs[1:-1]] + [cD1]
    hf_reconstructed = pywt.waverec(hf_coeffs, wavelet_name)[:len(signal)]

    # Denoised signal using soft thresholding on detail coefficients
    # Universal threshold: lambda = sigma * sqrt(2 * ln(N))
    # We estimate noise level sigma using Median Absolute Deviation of highest detail coeffs cD1
    mad = np.median(np.abs(cD1 - np.median(cD1)))
    sigma = mad / 0.6745
    threshold = sigma * np.sqrt(2 * np.log(len(signal)))
    
    denoised_coeffs = [coeffs[0]] + [pywt.threshold(c, threshold, mode="soft") for c in coeffs[1:]]
    denoised_reconstructed = pywt.waverec(denoised_coeffs, wavelet_name)[:len(signal)]

    # Frequency Spectrum analysis using FFT
    fft_vals = np.fft.rfft(signal)
    fft_freqs = np.fft.rfftfreq(len(signal))
    spectrum = {
        "freqs": fft_freqs.tolist(),
        "amplitudes": np.abs(fft_vals).tolist()
    }

    return {
        "original": signal.tolist(),
        "low_frequency": lf_reconstructed.tolist(),
        "mid_frequency": mf_reconstructed.tolist(),
        "high_frequency": hf_reconstructed.tolist(),
        "denoised": denoised_reconstructed.tolist(),
        "spectrum": spectrum,
        # Raw coefficients shape for API inspection
        "coeff_shapes": [c.shape[0] for c in coeffs]
    }
