import React, { useState, useEffect } from 'react';
import { 
  useCreditClaimer, 
  formatGen 
} from './useCreditClaimer';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Coins, 
  Lock, 
  User, 
  ExternalLink, 
  FileText, 
  Sparkles, 
  RefreshCw, 
  Clock,
  Search,
  AlertTriangle
} from 'lucide-react';

function App() {
  const {
    address,
    claims,
    contractBalance,
    loading,
    error,
    txHash,
    txStatus,
    connectWallet,
    fetchClaimsState,
    fileClaim,
    contractAddress
  } = useCreditClaimer();

  // Selected Claim index
  const [selectedClaimId, setSelectedClaimId] = useState(null);

  // Form states
  const [newSuspect, setNewSuspect] = useState('');
  const [newOriginalUrl, setNewOriginalUrl] = useState('');
  const [newStolenUrl, setNewStolenUrl] = useState('');
  const [newDeposit, setNewDeposit] = useState('5');

  // Selected Claim helper
  const selectedClaim = claims.find(c => Number(c.id) === selectedClaimId) || claims[0];

  useEffect(() => {
    if (claims.length > 0 && selectedClaimId === null) {
      setSelectedClaimId(Number(claims[0].id));
    }
  }, [claims, selectedClaimId]);

  const handleFileClaim = async (e) => {
    e.preventDefault();
    if (!newSuspect || !newOriginalUrl || !newStolenUrl || !newDeposit) return;
    try {
      await fileClaim(newSuspect, newOriginalUrl, newStolenUrl, newDeposit);
      // Reset form
      setNewSuspect('');
      setNewOriginalUrl('');
      setNewStolenUrl('');
      setNewDeposit('5');
    } catch (err) {
      console.error(err);
    }
  };

  // Radar metrics
  const score = selectedClaim ? Number(selectedClaim.similarity_score) : 0;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="sleuth-terminal terminal-grid">
      
      {/* Header Panel */}
      <header className="terminal-header">
        <div className="brand-wrapper">
          <div className="brand-icon">CC</div>
          <div className="header-title-wrapper">
            <h1 className="header-title">
              CreditClaimer <span className="header-tag">ARBITRATOR</span>
            </h1>
            <p className="header-subtitle">Decentralized Social Plagiarism Adjudicator</p>
          </div>
        </div>

        {/* Contract Address & Network Status */}
        <div className="header-meta">
          <div className="meta-badge">
            <span className="pulse-light" style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--matrix-green)', display: 'inline-block', boxShadow: '0 0 6px var(--matrix-green)' }} />
            <span>ARBITRATOR NODE:</span>
            <strong>
              {contractAddress ? `${contractAddress.slice(0, 8)}...${contractAddress.slice(-6)}` : 'OFFLINE'}
            </strong>
          </div>

          <div className="meta-badge">
            <Coins style={{ width: '12px', height: '12px', color: 'var(--matrix-green)' }} />
            <span>RESERVE POOL:</span>
            <strong>{formatGen(contractBalance)} GEN</strong>
          </div>
        </div>

        {/* Wallet Connection */}
        <div>
          {address ? (
            <div className="wallet-badge">
              <User style={{ width: '12px', height: '12px', color: 'var(--matrix-green)' }} />
              <span style={{ fontFamily: 'monospace' }}>
                {address.slice(0, 6)}...{address.slice(-4)}
              </span>
            </div>
          ) : (
            <button 
              onClick={connectWallet}
              className="sleuth-btn btn-green"
              style={{ width: 'auto', padding: '6px 14px', borderRadius: '2px' }}
            >
              <Sparkles style={{ width: '12px', height: '12px' }} />
              CONNECT TERMINAL
            </button>
          )}
        </div>
      </header>

      {/* Main Evidence Board split-screen view */}
      <main className="evidence-board">
        
        {/* PANEL 1: ORIGINAL CONTENT PANEL (Left) */}
        <section className="evidence-pane">
          <div className="pane-header">
            <span className="pane-title green-theme">
              <ShieldCheck style={{ width: '16px', height: '16px' }} /> Evidence 01: Original Content
            </span>
            <span className="form-hint">CLAIM REGISTRY</span>
          </div>

          <div className="pane-content">
            
            {/* File claim Form */}
            <div className="sleuth-card original-active">
              <h3 className="card-title" style={{ color: 'var(--matrix-green)' }}>
                <Lock style={{ width: '12px', height: '12px' }} /> File Copyright Claim
              </h3>

              <form onSubmit={handleFileClaim} className="sleuth-form">
                <div className="sleuth-group">
                  <label className="sleuth-label">Aggregator / Suspect Address</label>
                  <input 
                    type="text" 
                    placeholder="0x..." 
                    className="sleuth-input"
                    value={newSuspect}
                    onChange={e => setNewSuspect(e.target.value)}
                    required
                  />
                </div>

                <div className="sleuth-group">
                  <label className="sleuth-label">Original Post URL (Your Work)</label>
                  <input 
                    type="url" 
                    placeholder="https://twitter.com/creator/status/123" 
                    className="sleuth-input"
                    value={newOriginalUrl}
                    onChange={e => setNewOriginalUrl(e.target.value)}
                    required
                  />
                </div>

                <div className="sleuth-group">
                  <label className="sleuth-label">Suspected Stolen URL (Thief's Work)</label>
                  <input 
                    type="url" 
                    placeholder="https://twitter.com/aggregator/status/456" 
                    className="sleuth-input"
                    value={newStolenUrl}
                    onChange={e => setNewStolenUrl(e.target.value)}
                    required
                  />
                </div>

                <div className="sleuth-group">
                  <label className="sleuth-label">Redirection Escrow Deposit</label>
                  <div className="sleuth-input-wrapper">
                    <input 
                      type="number" 
                      step="any"
                      placeholder="5" 
                      className="sleuth-input pr-12"
                      value={newDeposit}
                      onChange={e => setNewDeposit(e.target.value)}
                      required
                    />
                    <span className="input-suffix">GEN</span>
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={loading || !address}
                  className={`sleuth-btn ${(loading || !address) ? 'btn-disabled' : 'btn-green'}`}
                >
                  {loading ? 'ANALYZING THREADS...' : 'RUN FORENSIC SCAN'}
                </button>
              </form>
            </div>

            {/* Display Selected Claim Original Specs */}
            {selectedClaim ? (
              <div className="sleuth-card">
                <div className="card-header-row">
                  <h4 className="card-title" style={{ color: 'var(--matrix-green)' }}>
                    Original Document Specs
                  </h4>
                  <span className={`status-tag ${
                    selectedClaim.status === 'PLAGIARIZED' ? 'tag-plagiarized' :
                    selectedClaim.status === 'CLEAN' ? 'tag-clean' :
                    selectedClaim.status === 'PENDING' ? 'tag-pending' : 'tag-failed'
                  }`}>
                    {selectedClaim.status}
                  </span>
                </div>

                <div className="post-preview">
                  <div className="preview-tag green-theme">// SOURCE ORIGINAL LINK preview</div>
                  <p className="preview-text">{selectedClaim.original_url}</p>
                </div>

                <div className="telemetry-tx-row" style={{ marginTop: '4px' }}>
                  <span>CREATOR: {selectedClaim.creator.slice(0, 14)}...</span>
                  <span style={{ color: 'var(--matrix-green)' }}>DEPOSIT: {formatGen(selectedClaim.deposit)} GEN</span>
                </div>
              </div>
            ) : (
              <div className="ledger-empty">
                No active claims under review. Enter urls above.
              </div>
            )}
          </div>
        </section>

        {/* PANEL 2: THE FORENSIC ADJUDICATOR (Center) */}
        <section className="evidence-pane" style={{ backgroundColor: '#090a0d' }}>
          <div className="pane-header" style={{ backgroundColor: '#050608' }}>
            <span className="pane-title" style={{ color: 'var(--text-primary)' }}>
              <Clock style={{ width: '16px', height: '16px', color: 'var(--matrix-green)' }} /> Forensic Radar Hub
            </span>
            <span className="form-hint">ANALYSIS HUD</span>
          </div>

          <div className="pane-content">
            
            {/* Plagiarism Match Radar Sweep */}
            <div className="radar-container">
              <div className="radar-sweep-box">
                <svg className="radar-svg">
                  <circle className="radar-bg-circle" cx="80" cy="80" r={radius} />
                  <circle 
                    className="radar-progress-circle" 
                    cx="80" 
                    cy="80" 
                    r={radius} 
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
                <div className="radar-value">
                  <span className="radar-score">{score}%</span>
                  <span className="radar-lbl">Match</span>
                </div>
              </div>
            </div>

            {/* Warning Lock Stamps */}
            {selectedClaim && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                {selectedClaim.status === 'PLAGIARIZED' && (
                  <div className="stamp stamp-danger">
                    [ CONTENT THEFT DETECTED - REROUTING FUNDS ]
                  </div>
                )}
                {selectedClaim.status === 'CLEAN' && (
                  <div className="stamp stamp-clean">
                    [ ORIGINALITY VERIFIED - CLAIM DISMISSED ]
                  </div>
                )}
                {selectedClaim.status === 'PENDING' && (
                  <div style={{ border: '1px solid var(--border-muted)', padding: '6px 12px', fontSize: '0.65rem', color: 'var(--text-muted)', textAlign: 'center', backgroundColor: '#050507' }}>
                    SECURE ARBITRATION ACTIVE. TIMESTAMP COMPARISON RUNNING.
                  </div>
                )}
              </div>
            )}

            {/* Decrypted Forensic Report Log */}
            {selectedClaim ? (
              <div className="forensic-log-box">
                <h4 className="log-box-title">
                  <Search style={{ width: '12px', height: '12px', marginRight: '4px', verticalAlign: 'middle' }} /> Decrypted Forensic Log:
                </h4>
                <p style={{ fontFamily: 'monospace' }}>
                  {selectedClaim.forensic_analysis || 'Awaiting adjudication consensus receipt.'}
                </p>
              </div>
            ) : (
              <div className="forensic-log-box" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                System Idle. Awaiting claims feed.
              </div>
            )}

            {/* Telemetry log terminal feed */}
            {(txStatus || error) && (
              <div className="telemetry-feed">
                <div className="telemetry-tag">
                  ARBITRATION FEEDBACK PORT LOG
                </div>
                {txStatus && <p className="telemetry-output">{txStatus}</p>}
                {error && <p className="telemetry-output telemetry-error">SYSTEM_ERR: {error}</p>}
                {txHash && (
                  <div className="telemetry-tx-row">
                    <span>TRANSACTION HASH:</span>
                    <a 
                      href={`https://studio.genlayer.com/explorer/transaction/${txHash}`}
                      target="_blank" 
                      rel="noreferrer"
                      className="telemetry-link"
                    >
                      {txHash.slice(0, 16)}...
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* PANEL 3: SUSPECT CONTENT & LEDGER (Right) */}
        <section className="evidence-pane">
          <div className="pane-header">
            <span className="pane-title pink-theme">
              <ShieldAlert style={{ width: '16px', height: '16px' }} /> Evidence 02: Suspect Post
            </span>
            <span className="form-hint">EVIDENCE DECK</span>
          </div>

          <div className="pane-content">
            
            {/* Suspect details */}
            {selectedClaim ? (
              <div className="sleuth-card suspect-active">
                <h4 className="card-title" style={{ color: 'var(--alert-pink)' }}>
                  Aggregator suspect specs
                </h4>
                
                <div className="post-preview">
                  <div className="preview-tag pink-theme">// SUSPECT PIRATED SOURCE LINK preview</div>
                  <p className="preview-text">{selectedClaim.stolen_url}</p>
                </div>

                <div className="telemetry-tx-row">
                  <span>SUSPECT: {selectedClaim.suspect.slice(0, 14)}...</span>
                </div>
              </div>
            ) : (
              <div className="ledger-empty">
                No suspect specs loaded.
              </div>
            )}

            {/* Claims Ledger */}
            <div className="ledger-container">
              <div className="ledger-title-bar">
                <h3 className="ledger-title">Copyright Claim Ledger</h3>
                <button 
                  onClick={fetchClaimsState} 
                  disabled={loading}
                  className="ledger-reload"
                  title="Reload Ledger"
                >
                  <RefreshCw className={loading ? 'spin-anim' : ''} style={{ width: '12px', height: '12px' }} />
                </button>
              </div>

              <div className="ledger-scroller">
                {claims.map((claim) => (
                  <div 
                    key={claim.id}
                    onClick={() => setSelectedClaimId(Number(claim.id))}
                    className={`ledger-item-card ${
                      selectedClaimId === Number(claim.id) 
                        ? (claim.status === 'PLAGIARIZED' ? 'active' : 'active-clean') 
                        : ''
                    }`}
                  >
                    <div className="ledger-item-top">
                      <span className="ledger-item-id">CLAIM #{claim.id}</span>
                      <span className={`status-tag ${
                        claim.status === 'PLAGIARIZED' ? 'tag-plagiarized' :
                        claim.status === 'CLEAN' ? 'tag-clean' :
                        claim.status === 'PENDING' ? 'tag-pending' : 'tag-failed'
                      }`}>
                        {claim.status}
                      </span>
                    </div>

                    <div className="ledger-item-bottom">
                      <span>Suspect: {claim.suspect.slice(0, 6)}...{claim.suspect.slice(-4)}</span>
                      <span className="deposit-val">{formatGen(claim.deposit)} GEN</span>
                    </div>
                  </div>
                ))}

                {claims.length === 0 && (
                  <div className="ledger-empty">
                    No claim records registered.
                  </div>
                )}
              </div>
            </div>
            
            {/* Instructions box */}
            <div className="sleuth-card" style={{ fontSize: '0.65rem', borderStyle: 'dashed', color: 'var(--text-secondary)' }}>
              <div className="card-title" style={{ fontSize: '0.65rem' }}>
                <AlertTriangle style={{ width: '12px', height: '12px', color: 'var(--alert-pink)' }} /> Adjudication Rules
              </div>
              <p>1. Original timestamps must be older than the aggregator suspects.</p>
              <p>2. If plagiarism is verified, the creator receives their deposit back.</p>
              <p>3. False claims result in deposit slashing (funds sent to suspect aggregator).</p>
            </div>

          </div>
        </section>

      </main>

      {/* Footer info bar */}
      <footer className="sleuth-footer">
        <span>[SYSTEM STATUS: ONLINE]</span>
        <span>CREDITCLAIMER DECISION CORES © 2026</span>
      </footer>
    </div>
  );
}

export default App;
