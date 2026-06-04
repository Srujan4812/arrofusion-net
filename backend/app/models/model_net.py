import torch
import torch.nn as nn
import torch.nn.functional as F

class WaveletConv1D(nn.Module):
    """
    Processes decomposed wavelet frequency channels using 1D convolutions.
    """
    def __init__(self, in_channels: int, out_channels: int, seq_len: int):
        super().__init__()
        self.conv_lf = nn.Conv1d(in_channels, out_channels, kernel_size=3, padding=1)
        self.conv_mf = nn.Conv1d(in_channels, out_channels, kernel_size=3, padding=1)
        self.conv_hf = nn.Conv1d(in_channels, out_channels, kernel_size=3, padding=1)
        self.fc = nn.Linear(seq_len * out_channels * 3, out_channels)

    def forward(self, x_lf, x_mf, x_hf):
        # Shape: (Batch, SeqLen, InChannels) -> Permute to (Batch, InChannels, SeqLen)
        b, t, c = x_lf.shape
        x_lf = x_lf.permute(0, 2, 1)
        x_mf = x_mf.permute(0, 2, 1)
        x_hf = x_hf.permute(0, 2, 1)

        f_lf = F.relu(self.conv_lf(x_lf))
        f_mf = F.relu(self.conv_mf(x_mf))
        f_hf = F.relu(self.conv_hf(x_hf))

        # Flatten and merge
        f_lf = f_lf.reshape(b, -1)
        f_mf = f_mf.reshape(b, -1)
        f_hf = f_hf.reshape(b, -1)

        f_merged = torch.cat([f_lf, f_mf, f_hf], dim=-1)
        out = F.relu(self.fc(f_merged))
        return out # (Batch, OutChannels)

class AdaptiveDiffusionGraphConv(nn.Module):
    """
    Graph Convolutional Layer that propagates features across nodes
    using a base adjacency matrix and an adaptive learnable matrix.
    """
    def __init__(self, in_features: int, out_features: int, num_nodes: int, K: int = 3):
        super().__init__()
        self.num_nodes = num_nodes
        self.K = K # Diffusion steps
        self.weight = nn.Parameter(torch.FloatTensor(in_features * (K + 1), out_features))
        self.bias = nn.Parameter(torch.FloatTensor(out_features))
        
        # Adaptive learnable adjacency matrix offsets
        self.node_embeddings = nn.Parameter(torch.randn(num_nodes, 8))
        
        self.reset_parameters()

    def reset_parameters(self):
        nn.init.xavier_uniform_(self.weight)
        nn.init.zeros_(self.bias)

    def forward(self, x, adj_base):
        """
        x: (Batch, NumNodes, InFeatures)
        adj_base: (NumNodes, NumNodes) - base distance/wind adjacency
        """
        b, n, f = x.shape
        
        # Compute adaptive adjacency
        # A_ad = Softmax(E @ E^T)
        adj_ad = F.softmax(torch.mm(self.node_embeddings, self.node_embeddings.T), dim=-1)
        
        # Fuse base adjacency and adaptive adjacency
        # adj: (NumNodes, NumNodes)
        adj = 0.5 * adj_base + 0.5 * adj_ad
        
        # Symmetric normalization of adjacency
        d = torch.sum(adj, dim=-1)
        d_inv_sqrt = torch.pow(d + 1e-5, -0.5)
        d_inv_sqrt = torch.diag(d_inv_sqrt)
        adj_norm = torch.mm(torch.mm(d_inv_sqrt, adj), d_inv_sqrt)

        # Graph Diffusion: concatenate diffusion steps [x, P^1 x, P^2 x, ..., P^K x]
        # P = D^-1 A
        support = [x]
        x_k = x
        for _ in range(self.K):
            # Batch matrix multiply: P @ x_k
            # adj_norm is (n, n), x_k is (b, n, f) -> propagate spatially
            x_k = torch.matmul(adj_norm.unsqueeze(0), x_k)
            support.append(x_k)
            
        # Concatenate along feature dimension
        # (Batch, NumNodes, InFeatures * (K + 1))
        out_cat = torch.cat(support, dim=-1)
        
        # Linear projection
        # (Batch, NumNodes, OutFeatures)
        out = torch.matmul(out_cat, self.weight.unsqueeze(0)) + self.bias
        return out

class ConvLSTMCell(nn.Module):
    """
    ConvLSTM Cell to model spatial grid sequences.
    Replaces dense matrix multiplication with 2D convolutions.
    """
    def __init__(self, in_channels: int, hidden_channels: int, kernel_size: int = 3):
        super().__init__()
        self.in_channels = in_channels
        self.hidden_channels = hidden_channels
        self.padding = kernel_size // 2
        
        # Gates: input, forget, cell state, output (combined into a single conv)
        self.conv = nn.Conv2d(
            in_channels + hidden_channels, 
            4 * hidden_channels, 
            kernel_size=kernel_size, 
            padding=self.padding
        )

    def forward(self, x, h_prev, c_prev):
        """
        x: (Batch, InChannels, Height, Width)
        h_prev: (Batch, HiddenChannels, Height, Width)
        c_prev: (Batch, HiddenChannels, Height, Width)
        """
        combined = torch.cat([x, h_prev], dim=1) # Concat along channel
        gates = self.conv(combined)
        
        ingate, forgetgate, cellgate, outgate = torch.chunk(gates, 4, dim=1)
        
        ingate = torch.sigmoid(ingate)
        forgetgate = torch.sigmoid(forgetgate)
        cellgate = torch.tanh(cellgate)
        outgate = torch.sigmoid(outgate)
        
        c_next = forgetgate * c_prev + ingate * cellgate
        h_next = outgate * torch.tanh(c_next)
        
        return h_next, c_next

class ConvLSTMEngine(nn.Module):
    def __init__(self, in_channels: int, hidden_channels: int, grid_size: int = 5):
        super().__init__()
        self.cell = ConvLSTMCell(in_channels, hidden_channels)
        self.hidden_channels = hidden_channels
        self.grid_size = grid_size

    def forward(self, x_seq):
        """
        x_seq: (Batch, SeqLen, InChannels, Height, Width)
        """
        b, seq_len, c, h, w = x_seq.shape
        
        # Initialize cell states
        h_state = torch.zeros(b, self.hidden_channels, h, w, device=x_seq.device)
        c_state = torch.zeros(b, self.hidden_channels, h, w, device=x_seq.device)
        
        for t in range(seq_len):
            h_state, c_state = self.cell(x_seq[:, t], h_state, c_state)
            
        return h_state # Final hidden state: (Batch, HiddenChannels, Height, Width)

class CausalAttentionFusion(nn.Module):
    """
    Computes importance scores for target factors (e.g. traffic, weather, fire, festival).
    """
    def __init__(self, in_dim: int, num_factors: int):
        super().__init__()
        self.query = nn.Linear(in_dim, in_dim)
        self.key = nn.Linear(in_dim, in_dim)
        self.value = nn.Linear(in_dim, in_dim)
        self.factor_embeds = nn.Parameter(torch.randn(num_factors, in_dim))
        self.scale = in_dim ** 0.5

    def forward(self, x):
        """
        x: (Batch, InDim) - concatenated neural representation
        Returns:
          - fused_representation: (Batch, InDim)
          - attention_weights: (Batch, NumFactors)
        """
        # x is Query: (Batch, InDim)
        q = self.query(x).unsqueeze(1) # (Batch, 1, InDim)
        
        # Factors are Keys and Values: (NumFactors, InDim) -> (Batch, NumFactors, InDim)
        b = x.shape[0]
        k = self.key(self.factor_embeds).unsqueeze(0).expand(b, -1, -1)
        v = self.value(self.factor_embeds).unsqueeze(0).expand(b, -1, -1)
        
        # Compute attention scores: Q @ K^T
        scores = torch.bmm(q, k.transpose(1, 2)) / self.scale # (Batch, 1, NumFactors)
        attn_weights = F.softmax(scores, dim=-1).squeeze(1) # (Batch, NumFactors)
        
        # Weighted sum: attn @ V
        context = torch.bmm(attn_weights.unsqueeze(1), v).squeeze(1) # (Batch, InDim)
        
        # Fuse context back with input representation
        fused = x + context
        return fused, attn_weights

class MWAeroFusionNet(nn.Module):
    """
    Complete MW-AeroFusion-Net Core Network
    """
    def __init__(self, num_nodes: int = 7, num_factors: int = 5, lookback: int = 24, horizon: int = 24):
        super().__init__()
        self.lookback = lookback
        self.horizon = horizon
        self.num_nodes = num_nodes
        
        # 1. Wavelet Block
        # Temporal features are: target PM2.5, temp, humidity, wind_speed, traffic, fire_count, festival (7 features)
        self.wavelet_net = WaveletConv1D(in_channels=7, out_channels=32, seq_len=lookback)
        
        # 2. Adaptive GCN
        self.gcn = AdaptiveDiffusionGraphConv(in_features=7, out_features=32, num_nodes=num_nodes)
        self.gcn_fc = nn.Linear(num_nodes * 32, 64)
        
        # 3. ConvLSTM
        self.conv_lstm = ConvLSTMEngine(in_channels=1, hidden_channels=16)
        self.lstm_fc = nn.Linear(16 * 5 * 5, 64)
        
        # 4. Transformer Encoder
        encoder_layer = nn.TransformerEncoderLayer(d_model=7, nhead=1, dim_feedforward=32, batch_first=True)
        self.transformer = nn.TransformerEncoder(encoder_layer, num_layers=2)
        self.trans_fc = nn.Linear(lookback * 7, 64)
        
        # 5. Causal Attention Fusion
        # Fusing: Wavelet (32) + GCN (64) + ConvLSTM (64) + Transformer (64) = 224 dims
        self.fusion_fc = nn.Linear(224, 128)
        self.causal_attention = CausalAttentionFusion(in_dim=128, num_factors=num_factors)
        
        # 6. Prediction Head (outputs PM2.5 sequence forecast)
        self.predict_head = nn.Sequential(
            nn.Linear(128, 64),
            nn.ReLU(),
            nn.Linear(64, horizon)
        )

    def forward(self, x_temp_lf, x_temp_mf, x_temp_hf, x_node_feat, adj_base, x_spat_grid):
        """
        x_temp_lf/mf/hf: (Batch, Lookback, 7) - Decomposed temporal features
        x_node_feat: (Batch, NumNodes, 7) - Node feature snapshots
        adj_base: (NumNodes, NumNodes) - base adjacency
        x_spat_grid: (Batch, Lookback, 1, 5, 5) - Spatial grid sequence
        """
        # 1. Wavelet feature extraction
        f_wavelet = self.wavelet_net(x_temp_lf, x_temp_mf, x_temp_hf) # (Batch, 32)
        
        # 2. Graph Neural spatial propagation
        f_gcn = F.relu(self.gcn(x_node_feat, adj_base)) # (Batch, NumNodes, 32)
        f_gcn = f_gcn.reshape(f_gcn.shape[0], -1)
        f_gcn = F.relu(self.gcn_fc(f_gcn)) # (Batch, 64)
        
        # 3. Spatial Grid propagation
        f_lstm = self.conv_lstm(x_spat_grid) # (Batch, 16, 5, 5)
        f_lstm = f_lstm.reshape(f_lstm.shape[0], -1)
        f_lstm = F.relu(self.lstm_fc(f_lstm)) # (Batch, 64)
        
        # 4. Long-range temporal sequence encoding
        # Concatenate original (lf+mf+hf) or pass raw temporal sequence
        x_raw = x_temp_lf + x_temp_mf + x_temp_hf # reconstruct clean baseline approximation
        f_trans = self.transformer(x_raw) # (Batch, Lookback, 7)
        f_trans = f_trans.reshape(f_trans.shape[0], -1)
        f_trans = F.relu(self.trans_fc(f_trans)) # (Batch, 64)
        
        # 5. Feature Fusion
        f_all = torch.cat([f_wavelet, f_gcn, f_lstm, f_trans], dim=-1) # (Batch, 224)
        f_fused = F.relu(self.fusion_fc(f_all)) # (Batch, 128)
        
        # 6. Causal Attention Layer
        f_causal, attn_weights = self.causal_attention(f_fused) # (Batch, 128), (Batch, NumFactors)
        
        # 7. Prediction Head
        out_forecast = self.predict_head(f_causal) # (Batch, Horizon)
        
        return out_forecast, attn_weights
